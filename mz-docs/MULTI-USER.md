# More than one person on one MZ Budget server

Each person keeps **their own budget file** on the same server. Files are
separate budgets (accounts, categories, targets): nothing is shared.

## Level 1 — separate budgets, each with its own encryption password (now)

Works today, no server change.

1. Cloudflare Access → your MZ Budget application → policy → add the other
   person's email to **Include → Emails**.
2. They open the MZ Budget address, pass Cloudflare's email code, and enter
   the **server password** (you give it to them).
3. On the budget list: **Create new file**.
4. In their budget: **Settings → Encryption → Enable encryption**, with a
   password only they know.

Result: both budgets are on the server, but each can only be opened with its
own encryption password. The other person sees the file name in the list,
not its contents. Switch budgets from the budget name menu (top left) →
**Switch file**.

## Level 2 — a separate login per person (optional, later)

Actual's server supports several users with OpenID: each person signs in as
themselves, sees only their own files and can share a file with the other.
Cloudflare Access can be the OpenID provider, so the login stays "email
code from Cloudflare".

1. Cloudflare Zero Trust → **Access → Applications → Add → SaaS** →
   application type **OIDC**. Redirect URL:
   `https://<your MZ Budget address>/openid/callback`. Scopes: openid,
   email, profile. Note the client ID, client secret and the issuer /
   discovery URL Cloudflare shows. Policy: allow both emails.
2. On the server, put the values in a file **outside the repo** (e.g.
   `~/mz-budget-private/openid.env`, `chmod 600`):

   ```
   ACTUAL_OPENID_DISCOVERY_URL=…
   ACTUAL_OPENID_CLIENT_ID=…
   ACTUAL_OPENID_CLIENT_SECRET=…
   ACTUAL_OPENID_SERVER_HOSTNAME=https://<your MZ Budget address>
   ```

3. Ask Claude to wire that file into `deploy/docker-compose.yml`
   (`env_file`) and redeploy. Then, logged in with the server password:
   **Settings → Authentication → Start using OpenID**. The first person to
   sign in becomes the admin; add the second user under **User Directory**.

Budget files created before the switch stay owned by the admin; the admin
can transfer or share them from the budget list.
