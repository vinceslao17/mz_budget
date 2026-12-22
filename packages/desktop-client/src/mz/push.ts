import { send } from '@actual-app/core/platform/client/connection';

/**
 * Pairing of this device for payment notifications. It stays in this
 * browser: each phone only sees the payments its own automation sent.
 */
export type PushTarget = {
  budgetId: string;
  budgetName: string;
  accountId: string;
  accountName: string;
};

export type PushDevice = {
  appKey: string;
  ingestKey: string;
  personal?: PushTarget;
  shared?: PushTarget;
};

export type PendingPayment = {
  id: string;
  created: number;
  amount: number;
  payee: string;
  currency: string;
  account: 'personal' | 'shared';
};

const STORAGE_KEY = 'mz.push';

export function loadDevice(): PushDevice | null {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  return saved ? (JSON.parse(saved) as PushDevice) : null;
}

export function saveDevice(device: PushDevice) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(device));
}

async function call<T>(args: {
  path: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  key?: string;
}): Promise<T> {
  const result = await send('mz-push/request', args);
  if ('error' in result) throw new Error(result.error);
  return result.data as T;
}

export function pairDevice(name: string) {
  return call<PushDevice>({
    path: '/profiles',
    method: 'POST',
    body: { name },
  });
}

export function listPending(device: PushDevice) {
  return call<PendingPayment[]>({ path: '/items', key: device.appKey });
}

export function removePending(device: PushDevice, id: string) {
  return call<null>({
    path: `/items/${id}`,
    method: 'DELETE',
    key: device.appKey,
  });
}

/** Asks for permission and registers this browser for Web Push. */
export async function enableNotifications(device: PushDevice) {
  if ((await Notification.requestPermission()) !== 'granted') {
    throw new Error('permission-denied');
  }
  const publicKey = await call<string>({ path: '/vapid' });
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  });
  await call<null>({
    path: '/subscription',
    method: 'PUT',
    body: { subscription: subscription.toJSON() },
    key: device.appKey,
  });
}
