import express from 'express';
import type { Request, Response } from 'express';
import { sendNotification } from 'web-push';

import {
  requestLoggerMiddleware,
  validateSessionMiddleware,
} from '#util/middlewares';

import { parsePayment } from './payment';
import * as store from './store';
import type { Item, Profile } from './store';

const app = express();

export { app as handlers };
app.use(express.json({ limit: '10kb' }));
app.use(requestLoggerMiddleware);

function bearer(req: Request) {
  return req.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '';
}

async function notify(profile: Profile, item: Item) {
  if (!profile.subscription) return;
  const money = new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: /^[A-Z]{3}$/.test(item.currency) ? item.currency : 'EUR',
  }).format(item.amount / 100);
  try {
    await sendNotification(
      JSON.parse(profile.subscription),
      JSON.stringify({
        title: `${money}${item.payee ? ` · ${item.payee}` : ''}`,
        body: 'Tap to approve or edit',
        url: '/pending',
        tag: item.id,
      }),
      {
        vapidDetails: {
          subject: 'https://github.com/actualbudget/actual',
          ...store.vapidKeys(),
        },
        urgency: 'high',
        TTL: 24 * 60 * 60,
      },
    );
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    // The browser dropped the subscription.
    if (status === 404 || status === 410) {
      store.setSubscription(profile.id, null);
    }
    console.log('MZ push failed', status ?? '');
  }
}

/** Called by the phone automation: the ingest key can only add payments. */
app.post('/ingest', async (req, res) => {
  const profile = store.findProfile('ingest', bearer(req));
  if (!profile) {
    res.status(401).send({ status: 'error', reason: 'unauthorized' });
    return;
  }
  const payment = parsePayment(req.body ?? {});
  if (!payment) {
    res.status(200).send({ status: 'ignored' });
    return;
  }
  const item = store.addItem(profile.id, payment);
  res.status(200).send({ status: item ? 'ok' : 'duplicate' });
  if (item) await notify(profile, item);
});

// Everything below needs a logged-in MZ Budget.
app.use(validateSessionMiddleware);

app.post('/profiles', (req, res) => {
  const name = String(req.body?.name ?? '').slice(0, 60);
  res.send({ status: 'ok', data: store.createProfile(name) });
});

function withProfile(
  handler: (profile: Profile, req: Request, res: Response) => void,
) {
  return (req: Request, res: Response) => {
    const profile = store.findProfile(
      'app',
      String(req.get('x-mz-push-key') ?? ''),
    );
    if (!profile) {
      res.status(404).send({ status: 'error', reason: 'unknown-phone' });
      return;
    }
    handler(profile, req, res);
  };
}

app.get('/vapid', (_req, res) => {
  res.send({ status: 'ok', data: store.vapidKeys().publicKey });
});

app.put(
  '/subscription',
  withProfile((profile, req, res) => {
    const subscription = req.body?.subscription;
    if (!String(subscription?.endpoint ?? '').startsWith('https://')) {
      res.status(400).send({ status: 'error', reason: 'bad-subscription' });
      return;
    }
    store.setSubscription(profile.id, JSON.stringify(subscription));
    res.send({ status: 'ok', data: null });
  }),
);

app.get(
  '/items',
  withProfile((profile, _req, res) => {
    res.send({ status: 'ok', data: store.listItems(profile.id) });
  }),
);

app.delete(
  '/items/:id',
  withProfile((profile, req, res) => {
    store.removeItem(profile.id, String(req.params.id));
    res.send({ status: 'ok', data: null });
  }),
);
