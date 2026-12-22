import * as asyncStorage from '#platform/server/asyncStorage';
import { fetch } from '#platform/server/fetch';
import { createApp } from '#server/app';
import { getServer } from '#server/server-config';

export type MzPushHandlers = {
  'mz-push/request': typeof request;
};

export const app = createApp<MzPushHandlers>();
app.method('mz-push/request', request);

/** Calls the server's `/mz-push` routes with the signed-in user's token. */
async function request({
  path,
  method = 'GET',
  body,
  key,
}: {
  path: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  key?: string;
}): Promise<{ data: unknown } | { error: string }> {
  const server = getServer();
  const token = await asyncStorage.getItem('user-token');
  if (!server || !token) return { error: 'not-logged-in' };
  try {
    const response = await fetch(`${server.BASE_SERVER}/mz-push${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-ACTUAL-TOKEN': token,
        ...(key ? { 'X-MZ-PUSH-KEY': key } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const result = await response.json();
    return result.status === 'ok'
      ? { data: result.data }
      : { error: String(result.reason) };
  } catch {
    return { error: 'network-failure' };
  }
}
