# Deploying MZ Budget

MZ Budget runs as one Docker container (Actual's sync server plus the MZ web
app) behind an existing Cloudflare Tunnel. No router ports, no public
container ports.

## Pieces

| File                 | What it does                                                                                                                                                  |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docker-compose.yml` | The `mz-budget` container on the external `maggio_default` network, data in `$MZ_BUDGET_DATA` (default `~/mz-budget-data`), `127.0.0.1:5006` for local checks |
| `deploy.sh`          | Builds `mz-budget:<git sha>` from the checkout with `sync-server.Dockerfile`, starts it, waits for the health check                                           |
| `backup.sh`          | Consistent copy of the data directory (`sqlite3 .backup`) to a tar.gz on a second disk; keeps 30 days                                                         |

## First deploy

1. `git switch mz-main && deploy/deploy.sh`
2. In the Cloudflare Zero Trust dashboard, add a public hostname to the
   tunnel: service `http://mz-budget:5006`.
3. Protect that hostname with a Cloudflare Access application (allow only
   your email).
4. Open the hostname, set the server password, create or import a budget.
5. Turn on end-to-end encryption: Settings → Encryption → Enable (keep the
   password somewhere safe: without it the budget cannot be opened).

## Upgrading

```bash
git switch mz-main
git pull                      # MZ changes; for Actual releases see UPSTREAM-PATCHES.md
deploy/backup.sh              # backup before every upgrade
deploy/deploy.sh              # builds the new image, restarts, checks health
```

Rollback: `MZ_BUDGET_TAG=<previous sha> docker compose -f deploy/docker-compose.yml up -d`
(old images stay until `docker image prune`; `docker images mz-budget` lists them).

## Backups

`deploy/backup.sh` is run daily by the user crontab. Restore:

```bash
docker stop mz-budget
mv ~/mz-budget-data ~/mz-budget-data.old
mkdir ~/mz-budget-data && tar -xzf <backup>.tar.gz -C ~/mz-budget-data
docker start mz-budget
```

Budget files are end-to-end encrypted once encryption is on, so backups are
too; the server password and the encryption password are not in them.
