# Payment notifications

A phone automation sends each card payment to MZ Budget, which notifies that
phone. The payment waits on the server until it is approved in the app; the
app then writes it into the budget. The server never writes into a budget, so
this also works with encrypted budgets.

## 1. Cloudflare Access (once)

The automation cannot pass the email code, so give it a service token:

1. Zero Trust → Access → Service auth → **Service Tokens** → create one per
   phone. Copy the Client ID and Client Secret.
2. Add an Access application for `<your hostname>/mz-push/ingest` with one
   policy, action **Service Auth**, including those tokens.

## 2. In MZ Budget, on each phone

1. Android: install the web app. iPhone (iOS 16.4+): Share → Add to Home
   Screen, and open it from there.
2. Settings → Experimental → **Payment notifications** → Pair this phone →
   Turn on notifications.
3. Open your own budget and choose **My account**; open the shared budget and
   choose **Shared account**.
4. Note the address and the `Bearer …` key shown there.

## 3. The automation

Every request is a `POST` to `https://<your hostname>/mz-push/ingest` with:

| Header                    | Value              |
| ------------------------- | ------------------ |
| `Authorization`           | `Bearer <key>`     |
| `CF-Access-Client-Id`     | service token id   |
| `CF-Access-Client-Secret` | service secret     |
| `Content-Type`            | `application/json` |

### iPhone: Shortcuts

One automation per card (Revolut personal, Revolut shared), both in Apple
Wallet: Automation → **Transaction** (called **Wallet** on newer iOS) → pick
the card → Run Immediately → **Get Contents of URL**, method POST, the headers
above, JSON body:

```json
{ "amount": "<Amount>", "merchant": "<Merchant>", "account": "personal" }
```

Use `"account": "shared"` in the shared card's automation.

### Android: MacroDroid

Trigger **Notification received** from Revolut → action **HTTP request**
(POST, the headers above), body:

```json
{ "title": "[not_title]", "text": "[notification]", "account": "personal" }
```

Telling the shared card apart needs a real notification of each kind: then add
a second macro filtered on that text, sending `"account": "shared"`.

## How it works (for developers and AI agents)

```
phone automation --POST /mz-push/ingest--> sync-server --Web Push--> phone
                                            (mz-push.sqlite)          |
budget <--transactions-batch-update-- app, page /pending <---tap-------+
```

On a phone, `/pending` writes each payment of the open budget as not yet
approved and moves on to the swipe review (`/review`). Payments for another
budget or in another currency, and wide screens, stay on `/pending`.

| Piece                            | File                                                              |
| -------------------------------- | ----------------------------------------------------------------- |
| Routes and Web Push sending      | `packages/sync-server/src/app-mz-push/app-mz-push.ts`             |
| Parsing amount, payee, currency  | `…/app-mz-push/payment.ts`                                        |
| Database, keys, VAPID keys       | `…/app-mz-push/store.ts` (`<serverFiles>/mz-push.sqlite`)         |
| Server tests                     | `…/app-mz-push/app-mz-push.test.ts`                               |
| Authenticated calls from the app | `packages/loot-core/src/server/mz-push/app.ts`                    |
| Pairing stored on the device     | `packages/desktop-client/src/mz/push.ts` (localStorage `mz.push`) |
| Approval page and settings       | `packages/desktop-client/src/components/mz/push/`                 |
| Push events                      | `packages/desktop-client/public/mz-push-sw.js`                    |

Decisions and why:

- **The phone is the source.** Bank sync (PSD2) is often limited to a few
  unattended fetches a day, so it cannot be immediate.
- **The server holds an inbox, not transactions.** Budgets may be end-to-end
  encrypted and belong to different people.
- **Two keys per device.** The ingest key (in the automation) can only add;
  the app key reads and removes. Only their hashes are stored.
- **The card decides the account:** the automation sends `account`
  (`personal` or `shared`); each device maps both to a budget and account.
- **No Approve button in the notification:** the app has to write the
  transaction.

`POST /ingest` body: `amount` (number or text), `merchant`, or the raw
notification as `title` and `text`; `account`. Replies `ok`, `duplicate`
(same payment within a minute) or `ignored` (declined, or no amount).

Test: `yarn workspace @actual-app/sync-server run test app-mz-push`. Also
start the built Docker image after dependency changes: `web-push` has named
exports only, which tests do not catch.

Not verified yet: delivery on real phones, the two automations, and how the
later bank import merges with an approved payment.
