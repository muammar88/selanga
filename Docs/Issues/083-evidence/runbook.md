# Issue 083 - Cutover runbook

This runbook uses verified paths and ports from the 14 December 2026 inventory.
It is not executed until the owner records the maintenance window, rollback
deadline, retention period, and authorized test scope. No secret is placed in
this file.

## Fixed locations

- **LOCAL** repository: `D:\PROJECT\Selanga`.
- **SOURCE** SSH: `outletpulsa@103.186.1.114:2222`.
- **SOURCE_BASE**: `/home/outletpulsa/selanga`.
- **TARGET** SSH: `serverpulsa@103.55.37.12:2222`.
- **TARGET_BASE**: `/home/serverpulsa/host/selanga`.
- Target backend loopback port: `3001`.
- Target frontend loopback port: `8089`.
- Target Cloudflare origin: `http://localhost:8090`.
- Target private staging: `/home/serverpulsa/.selanga-083-transfer-20261214T082020Z`.
- Cloudflare token file: `/etc/selanga/secrets/cloudflare-tunnel-token`.

Always verify `hostname`, `whoami`, and the target path before a write.

## C1. Preconditions

1. Token file exists on TARGET with mode `640 root:65532`; do not print it.
2. The dedicated Cloudflare catch-all connector targets
   `http://127.0.0.1:8090`; Nginx selects the hostname vhost.
3. The owner has recorded the maintenance window and rollback deadline.
4. The owner has authorized test tenants and any reversible write test.
5. CI is disabled/frozen for Selanga and no deployment run is active.
6. SOURCE has no APK job in `QUEUED` or `RUNNING`.

On TARGET:

```bash
sudo test -s /etc/selanga/secrets/cloudflare-tunnel-token
sudo stat -c '%a %U:%G' /etc/selanga/secrets/cloudflare-tunnel-token
```

On SOURCE:

```bash
docker exec selanga_postgres psql -U postgres -d selanga_db -Atc \
  "SELECT count(*) FROM \"SchoolAppBuild\" WHERE status IN ('QUEUED','RUNNING');"
```

The expected count is zero. Add a read-only capability/session drain check before
proceeding.

## G1. Freeze SOURCE writers

Create a UTC run identifier and private backup directory:

```bash
run_id=$(date -u +%Y%m%dT%H%M%SZ)
backup_dir="/home/outletpulsa/.selanga-083-final-$run_id"
install -d -m 700 "$backup_dir"
```

Stop the single backend writer and builder worker only after the maintenance
decision is active:

```bash
docker stop -t 120 selanga_flutter_builder
docker stop -t 60 selanga_backend
```

Do not stop PostgreSQL before the dump. Recheck that no application session is
writing:

```bash
docker exec selanga_postgres psql -U postgres -d selanga_db -Atc \
  "SELECT usename, state, count(*) FROM pg_stat_activity WHERE datname='selanga_db' GROUP BY usename,state;"
```

If an unexplained writer remains, stop and investigate.

## G2. Final consistent backup

On SOURCE:

```bash
docker exec selanga_postgres pg_dump -U postgres -d selanga_db -Fc \
  > "$backup_dir/database.final.dump"
docker exec -i selanga_postgres pg_restore -l \
  < "$backup_dir/database.final.dump" > "$backup_dir/database.final.manifest"
sudo tar -C /home/outletpulsa/selanga -czf \
  "$backup_dir/config-and-public-files.final.tar.gz" \
  docker-compose.yml .env .env.mobile .selanga-frontend-release.yml \
  .selanga-builder-release.yml uploads private-uploads .selanga-builds
sudo tar -C /var/lib/docker/volumes/selanga_private_build_data/_data -czf \
  "$backup_dir/private-storage.final.tar.gz" .
sudo tar -C /etc/selanga -czf "$backup_dir/etc-selanga.final.tar.gz" \
  builder.env secrets/selanga-release.jks
```

Record exact database counts, sequence values, migration names, file counts,
file checksums, archive checksums, dump size, and UTC freeze time in the private
backup directory.

## G3. Transfer and verify

Use SSH/SCP with host-key verification. Keep intermediate secrets only in a
private `.temp` directory, verify SHA-256 at every hop, and remove the local
copy immediately after TARGET verification.

On TARGET, verify:

```bash
cd /home/serverpulsa/.selanga-083-transfer-20261214T082020Z
sha256sum -c <final-checksum-file>
for archive in *.final.tar.gz; do tar -tzf "$archive" >/dev/null; done
```

Do not continue if checksum, restore listing, or archive listing fails.

## H1. Replace TARGET training data

Stop TARGET application containers and tunnel first:

```bash
docker stop -t 60 selanga_backend selanga_frontend selanga_cloudflared 2>/dev/null || true
```

Keep PostgreSQL running. Rename, rather than delete, the initial TARGET data:

```bash
cd /home/serverpulsa/host/selanga
stamp=$(date -u +%Y%m%dT%H%M%SZ)
sudo mv uploads ".uploads.initial-$stamp"
sudo mv private-uploads ".private-uploads.initial-$stamp"
sudo mv private-storage ".private-storage.initial-$stamp"
sudo install -d -m 755 -o root -g root uploads
sudo install -d -m 700 -o root -g root private-uploads private-storage
```

Restore final DB into a clean `selanga_db`:

```bash
docker exec selanga_postgres dropdb -U postgres --if-exists selanga_db
docker exec selanga_postgres createdb -U postgres selanga_db
docker exec -i selanga_postgres pg_restore -U postgres -d selanga_db \
  --exit-on-error --single-transaction < database.final.dump
```

Extract final files and keystore with preserved ownership:

```bash
sudo tar -C /home/serverpulsa/host/selanga -xzpf config-and-public-files.final.tar.gz
sudo tar -C /home/serverpulsa/host/selanga/private-storage -xzpf private-storage.final.tar.gz
sudo tar -C /etc/selanga -xzpf etc-selanga.final.tar.gz
sudo chmod 440 /etc/selanga/secrets/selanga-release.jks
sudo chmod 600 /etc/selanga/builder.env /home/serverpulsa/host/selanga/.env.mobile
```

## H2. Final verification gate

Run the same exact-count hash, sequence hash, migration hash, and file-content
fingerprint checks recorded during the successful training restore. They must
match the final SOURCE baseline. Confirm signer fingerprint and all JWT/encryption
environment hashes match SOURCE.

Do not open traffic on an unexplained mismatch.

## H3. Start isolated final stack

Create a helper environment for the complete Compose file list:

```bash
base=/home/serverpulsa/host/selanga
compose_files=docker-compose.yml:.selanga-frontend-release.yml:.selanga-builder-release.yml:docker-compose.serverpulsa.yml:docker-compose.cloudflare.yml
```

Start database, backend, and frontend without tunnel or builder:

```bash
sudo env COMPOSE_PROJECT_NAME=selanga COMPOSE_PATH_SEPARATOR=: \
  COMPOSE_FILE="$compose_files" \
  docker compose up -d --no-deps postgres backEnd frontEnd
```

Run local routing checks through Nginx on `127.0.0.1:8090`. Then start the
single builder worker and verify its image, health, UID 10001, private storage,
database connection, and signer fingerprint:

```bash
sudo env COMPOSE_PROJECT_NAME=selanga COMPOSE_PATH_SEPARATOR=: \
  COMPOSE_FILE="$compose_files" \
  docker compose up -d --no-deps flutter_builder
```

The dedicated tunnel may be kept connected while DNS still points to SOURCE.
Confirm its container is running without restarts and remove it from maintenance
only after this gate:

```bash
sudo env COMPOSE_PROJECT_NAME=selanga COMPOSE_PATH_SEPARATOR=: \
  COMPOSE_FILE="$compose_files" \
  docker compose up -d --no-deps cloudflared
```

## I. DNS and public verification

From the Cloudflare owner console, preserve the old records first:

| Host | Current SOURCE record |
| --- | --- |
| `selanga.com` | A `103.186.1.114` |
| `www.selanga.com` | CNAME `selanga.com` |
| `demo.selanga.com` | A `103.186.1.114` |
| `api.selanga.com` | A `103.186.1.114` |

No AAAA records were observed. Record the provider's authoritative TTL before
change. Point all four hostnames to the dedicated Cloudflare Tunnel with proxying
enabled. Confirm authoritative and recursive DNS before declaring propagation.

Test from outside both hosts with normal certificate verification:

```bash
curl -fsS https://selanga.com/dashboard
curl -fsS https://demo.selanga.com/
curl -sS -o /dev/null -w '%{http_code}\n' \
  https://selanga.com/api/mobile/550e8400-e29b-41d4-a716-446655440000/profil
curl -sS -o /dev/null -w '%{http_code}\n' \
  https://api.selanga.com/mobile/550e8400-e29b-41d4-a716-446655440000/profil
```

Expected statuses are 200 for pages and 401 JSON for protected API checks.
Perform authorized login, tenant isolation, public/private file, dashboard, and
reversible-write tests only with the approved test accounts.

## J. Move CI and routine operation

After TARGET serves production:

1. Set `IP_SERVER_DATABASE_MACHINE=103.55.37.12`.
2. Set `SSH_USER_DATABASE_MACHINE=serverpulsa`.
3. Set `SSH_PORT_DATABASE_MACHINE=2222`.
4. Set the private-key secret to the least-privilege deploy key.
5. Verify image registry access from TARGET.
6. Re-enable the workflow only after the final container labels include all
   TARGET Compose files.
7. Do not run a real deploy solely to test a secret rename.

Install and prove TARGET backup recovery, monitoring, log rotation, TLS/edge
monitoring, and credential expiry before closing the migration.

## K. Rollback before TARGET writes

1. Keep TARGET and tunnel stopped/closed.
2. Restore original DNS records from the captured values.
3. Start SOURCE `selanga_backend` and `selanga_flutter_builder`.
4. Verify SOURCE health, API, signer, files, and CI state.
5. Keep TARGET copies for investigation; do not run `docker compose down -v`.

Rollback after any TARGET write must first freeze TARGET, capture a consistent
TARGET database/storage pair, reverse-restore it into SOURCE, and verify it.
Never merge two databases that were both writable.

## L. Evidence and retention

Record the actual UTC timestamps, exit codes, digests, test results, DNS TTLs,
public statuses, existing-app baseline, tunnel ID (non-secret), and rollback
decision. Keep dumps, archives, `.env`, builder secrets, and keystore out of Git.
Do not delete SOURCE or rollback images before the owner-approved retention date.
