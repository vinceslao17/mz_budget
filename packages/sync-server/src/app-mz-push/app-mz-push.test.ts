import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { handlers as app } from './app-mz-push';
import { parsePayment, toCents } from './payment';

describe('parsePayment', () => {
  it('reads amounts in both notations', () => {
    expect(toCents('1.234,56')).toBe(123456);
    expect(toCents('1,234.56')).toBe(123456);
    expect(toCents('12,5')).toBe(1250);
    expect(toCents('12')).toBe(1200);
    expect(toCents('abc')).toBeNull();
  });

  it('reads Wallet fields and notification text', () => {
    expect(
      parsePayment({ amount: '€ 4,20', merchant: 'Bar', account: 'shared' }),
    ).toEqual({
      amount: -420,
      payee: 'Bar',
      currency: 'EUR',
      account: 'shared',
    });
    expect(
      parsePayment({ title: 'Esselunga', text: 'Hai pagato 31,90 €' }),
    ).toMatchObject({ amount: -3190, payee: 'Esselunga' });
  });

  it('skips declined payments and marks money received', () => {
    expect(parsePayment({ text: 'Payment of €5 declined' })).toBeNull();
    expect(parsePayment({ text: 'Hai ricevuto 5 €' })?.amount).toBe(500);
  });
});

describe('/mz-push', () => {
  it('keeps the two keys and the two phones apart', async () => {
    const create = async (name: string) =>
      (
        await request(app)
          .post('/profiles')
          .set('x-actual-token', 'valid-token')
          .send({ name })
      ).body.data;
    const mine = await create('me');
    const other = await create('other');
    const items = async (key: string) =>
      request(app)
        .get('/items')
        .set('x-actual-token', 'valid-token')
        .set('x-mz-push-key', key);
    const ingest = (key: string) =>
      request(app)
        .post('/ingest')
        .set('authorization', `Bearer ${key}`)
        .send({ amount: '3,00', merchant: 'Bar' });

    expect((await ingest(mine.appKey)).status).toBe(401);
    expect((await ingest(mine.ingestKey)).body.status).toBe('ok');
    expect((await ingest(mine.ingestKey)).body.status).toBe('duplicate');
    expect((await items(mine.ingestKey)).status).toBe(404);
    expect((await items(other.appKey)).body.data).toEqual([]);

    const [item] = (await items(mine.appKey)).body.data;
    await request(app)
      .delete(`/items/${item.id}`)
      .set('x-actual-token', 'valid-token')
      .set('x-mz-push-key', mine.appKey);
    expect((await items(mine.appKey)).body.data).toEqual([]);
  });
});
