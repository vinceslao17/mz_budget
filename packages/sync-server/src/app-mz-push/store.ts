import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';

import Database from 'better-sqlite3';
import { generateVAPIDKeys } from 'web-push';

import { config } from '#load-config';

import type { Payment } from './payment';

/**
 * MZ Budget's own database, so no upstream migration is touched. It only
 * holds payments waiting for approval; budgets are never read or written.
 */
let db: Database.Database | null = null;

function open() {
  if (!db) {
    db = new Database(join(config.get('serverFiles'), 'mz-push.sqlite'));
    db.exec(`
      CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
      CREATE TABLE IF NOT EXISTS profiles (
        id TEXT PRIMARY KEY, name TEXT, app_hash TEXT, ingest_hash TEXT,
        subscription TEXT);
      CREATE TABLE IF NOT EXISTS items (
        id TEXT PRIMARY KEY, profile_id TEXT, payload TEXT, created INTEGER);
    `);
  }
  return db;
}

const hash = (key: string) => createHash('sha256').update(key).digest('hex');
const newKey = () => randomBytes(24).toString('base64url');

export type Profile = { id: string; name: string; subscription: string | null };
export type Item = Payment & { id: string; created: number };

export function createProfile(name: string) {
  const id = randomUUID();
  const appKey = newKey();
  const ingestKey = newKey();
  open()
    .prepare('INSERT INTO profiles VALUES (?, ?, ?, ?, NULL)')
    .run(id, name, hash(appKey), hash(ingestKey));
  return { appKey, ingestKey };
}

export function findProfile(kind: 'app' | 'ingest', key: string) {
  const column = kind === 'app' ? 'app_hash' : 'ingest_hash';
  return open()
    .prepare<[string], Profile>(
      `SELECT id, name, subscription FROM profiles WHERE ${column} = ?`,
    )
    .get(hash(key));
}

export function setSubscription(
  profileId: string,
  subscription: string | null,
) {
  open()
    .prepare('UPDATE profiles SET subscription = ? WHERE id = ?')
    .run(subscription, profileId);
}

/** Returns null when the same payment arrived less than a minute ago. */
export function addItem(profileId: string, payment: Payment): Item | null {
  const created = Date.now();
  const payload = JSON.stringify(payment);
  const repeated = open()
    .prepare(
      'SELECT 1 FROM items WHERE profile_id = ? AND payload = ? AND created > ?',
    )
    .get(profileId, payload, created - 60_000);
  if (repeated) return null;
  const id = randomUUID();
  open()
    .prepare('INSERT INTO items VALUES (?, ?, ?, ?)')
    .run(id, profileId, payload, created);
  return { ...payment, id, created };
}

export function listItems(profileId: string): Item[] {
  return open()
    .prepare<[string], { id: string; payload: string; created: number }>(
      'SELECT id, payload, created FROM items WHERE profile_id = ? ORDER BY created DESC',
    )
    .all(profileId)
    .map(row => ({
      ...(JSON.parse(row.payload) as Payment),
      id: row.id,
      created: row.created,
    }));
}

export function removeItem(profileId: string, id: string) {
  open()
    .prepare('DELETE FROM items WHERE profile_id = ? AND id = ?')
    .run(profileId, id);
}

export function vapidKeys(): { publicKey: string; privateKey: string } {
  const select = open().prepare<[], { value: string }>(
    "SELECT value FROM meta WHERE key = 'vapid'",
  );
  const row = select.get();
  if (row) return JSON.parse(row.value);
  const keys = generateVAPIDKeys();
  open()
    .prepare("INSERT INTO meta VALUES ('vapid', ?)")
    .run(JSON.stringify(keys));
  return keys;
}
