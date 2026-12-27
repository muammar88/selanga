# Issue 083 - Isolated TARGET staging result

Waktu: 14 Desember 2026, setelah konfirmasi TARGET dan ingress Cloudflare.

## Access and capacity

- TARGET: `serverpulsa@103.55.37.12:2222`, hostname `ServerPulsa`.
- TARGET base: `/home/serverpulsa/host/selanga`.
- Public IP: `103.55.37.12`.
- The VM disk was resized online from 19 GB to 96 GB.
- Available disk after images and initial copy: approximately 69 GB.
- Inodes after resize: approximately 11.77 million free.
- Memory: approximately 5.8 GiB total, 4.7 GiB available.
- UFW remains default-deny with only TCP 2222 allowed. No public app port was
  opened.

## Image identity

The TARGET pulled the same release images used by SOURCE:

| Image | Revision | Image ID |
| --- | --- | --- |
| backend | `e67f623c823a899d1d54798701918fe12602375e` | `sha256:7a8b1b1e962ec80b9c0a46b83e8a43b0303ccbc2eb63f5efb2cb2c4b9babec21` |
| frontend | `e67f623c823a899d1d54798701918fe12602375e` | `sha256:1302be928f471fd539b933698f2555708505ca704a78f134c07dd956bc4e17c5` |
| builder | `e67f623c823a899d1d54798701918fe12602375e` | `sha256:30b561cb210cba09f7983ad067add26222d838ac1b3af9c8d7b7dbb344c30db6` |
| PostgreSQL | `postgres:15` | `sha256:7e2070cf6ad06fb3cbbd141b1bafbb7fd5bb63e2b6001e6daf34448eb555e4b3` |

## Initial backup and transfer

The initial backup was taken while SOURCE was still accepting writes. It is for
restore training only and must not be used as the final cutover backup.

- SOURCE private staging path:
  `/home/outletpulsa/.selanga-083-transfer-20261214T082020Z`.
- TARGET private staging path:
  `/home/serverpulsa/.selanga-083-transfer-20261214T082020Z`.
- PostgreSQL custom dump size: `290050` bytes.
- PostgreSQL dump SHA-256:
  `59a4b2df8a01b9842c8c638521dcd79ce2cc2694781ed40bb3ce1c36c0fe5ab3`.
- Config/storage archives, dump manifest, migrations, row estimates, sequences,
  and checksums passed transfer verification on both sides.
- The temporary unencrypted-at-rest workstation copy under `.temp` was deleted.

Transferred storage:

| Item | Initial state |
| --- | --- |
| Public uploads | 15 files, 1,133,329 bytes |
| Private PPDB uploads | 0 files |
| Private build storage | 873 files, 14,958,951 bytes |
| Keystore | SHA-256 `f3a648f298281e4cb0e00e96a247030aa34966bdea8c0705548e34d8599246fb` |

The file-content fingerprint for uploads, private uploads, and private build
storage matched between SOURCE and TARGET after path normalization.

Recommended Gradle/build caches were not copied because they are rebuildable.
The private storage directory is used directly as a bind mount on TARGET.

## Training restore

The initial dump was restored to `selanga_db_restore_training` with
`pg_restore --exit-on-error --single-transaction`.

- Restore duration: 2 seconds.
- Target database size: 13 MB.
- Public tables: 74.
- Completed migrations: 18.
- Incomplete migrations: 0.
- Public constraints: 211.
- Unvalidated foreign keys: 0.
- Sequences: 59.
- Large objects: 0.
- Build jobs: 6 `FAILED`, no queued/running jobs.
- Deletion jobs: 5 `COMPLETED`.
- Sites: 9.

SOURCE and training TARGET matched exactly on three data fingerprints:

| Fingerprint | SHA/result |
| --- | --- |
| Exact row counts across all 74 tables | both `969629b88bc3308581bceef805a7024e` |
| All sequence values | both `718fda05c5fdaae8aa905566d6e4d927` |
| Applied migration names | both `441319f9b5988f4d2924b6362bd169a4` |

## Secret and signer continuity

- The concatenated JWT/encryption/signer environment fingerprint matched SOURCE
  exactly without printing values.
- The builder `SELANGA_*` environment fingerprint matched SOURCE exactly.
- The keystore content SHA-256 matched exactly.
- A one-off builder container ran as UID `10001`, read the keystore, connected to
  the training database, and wrote/removed a probe in shared private storage.
- Keytool certificate SHA-256 fingerprint matched
  `SELANGA_SIGNING_FINGERPRINT`.
- The long-running builder worker was not started.

## Isolated runtime and ingress

RUNNING TARGET services:

- `selanga_postgres`: healthy.
- `selanga_backend`: image revision matches SOURCE, restart 0, bound only to
  `127.0.0.1:3001`.
- `selanga_frontend`: image revision matches SOURCE, restart 0, bound only to
  `127.0.0.1:8089`.
- Backend points to `selanga_db_restore_training`.

Nginx `1.28.3` is installed and listens only on `127.0.0.1:8090`.
Configuration: `/etc/nginx/sites-available/selanga-tunnel`.

Local Host-header tests:

| Check | Result |
| --- | --- |
| `selanga.com`, `www.selanga.com`, `demo.selanga.com` `/` | 200 |
| SPA `/dashboard` | 200 |
| `/api/.../profil` without session | 401 `application/json` |
| `/api` | 308 |
| `api.selanga.com/.../profil` | 401 |
| Public landing API | 200 `application/json` |
| Frontend entry JavaScript asset | 200 |
| Legacy root API landing | 200 |

The Cloudflare override is active at
`/home/serverpulsa/host/selanga/docker-compose.cloudflare.yml`. It uses a
pinned target cloudflared image, host networking, no capabilities, read-only
root filesystem, a catch-all origin `http://127.0.0.1:8090`, and
`/etc/selanga/secrets/cloudflare-tunnel-token`.

- Token mode is `640` with owner `root:65532`; it is readable only by root and
  the non-root cloudflared GID.
- `selanga_cloudflared` runs with restart 0 and has four registered Cloudflare
  edge connections.
- DNS still points to SOURCE. Public ingress has not been switched and therefore
  has not been claimed as verified through Cloudflare yet.

## Existing TARGET applications

The unrelated `serverpulsa` and `dayahmahyalulum` applications remain running
with restart count 0. Local baseline endpoints on ports `3005`, `3006`, `8088`,
and `8091` still returned 200 after disk resize, image pull, Nginx install, and
Selanga staging.

## Deployment-script correction and tests

- `production-preflight.sh` and `verify-production.sh` now honor
  `SELANGA_DEPLOY_BASE`.
- Backend deploy retains every active Compose file instead of reverting to only
  `docker-compose.yml`.
- Backend health checks derive the live host port, supporting TARGET port 3001.
- CI upload/deploy actions accept `SSH_PORT_DATABASE_MACHINE`, falling back to
  22 for the old host.
- Offline deployment tests: 13 passed.
- Navigation/CI workflow tests: 51 passed.
- Bash syntax and `git diff --check`: passed.

No cutover, DNS change, CI secret change, or builder worker start was performed.
