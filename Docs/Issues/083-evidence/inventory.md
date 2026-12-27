# Issue 083 - Inventory pre-migration

Waktu inspeksi: 14 Desember 2026.

Metode: pemeriksaan read-only melalui SSH dengan StrictHostKeyChecking aktif.
Tidak ada container, database, file, DNS, firewall, CI, atau secret yang diubah.
Environment dan isi `.env` tidak dicetak. Hanya nama environment, mount, image ID,
digest, dan fingerprint publik signer yang dicatat.

## Stage A - identities

| Item | SOURCE | TARGET candidate |
| --- | --- | --- |
| SSH | `outletpulsa@103.186.1.114:2222` | `serverpulsa@103.55.37.12:2222` |
| Hostname | `outletpulsa` | `ServerPulsa` |
| OS / kernel | Ubuntu 24.04 / Linux 6.8.0-155 | Ubuntu 26.04 / Linux 7.0.0-48 |
| Docker | 29.6.0; Compose 5.1.4 | 29.8.2; Compose 5.6.0 |
| Host key ED25519 | `SHA256:eMv0dmI+dRbiTx5kE2w+uhgBE8UYcKS6ShzHazgILdM` | `SHA256:RwnQz8KLZhkZxiP14Slt4GBdiHorftVJypmLiTPxmo4` |
| sudo noninteractive | available | available |
| Time | UTC, NTP synchronized | Asia/Jakarta, NTP synchronized |

SOURCE dan TARGET adalah host berbeda. Pemilik layanan telah mengonfirmasi
`serverpulsa@103.55.37.12` sebagai TARGET final.

## Stage B - SOURCE runtime

- Compose project: `selanga`.
- Working directory: `/home/outletpulsa/selanga`.
- Main compose file: `/home/outletpulsa/selanga/docker-compose.yml`.
- Frontend override: `/home/outletpulsa/selanga/.selanga-frontend-release.yml`.
- Builder override: `/home/outletpulsa/selanga/.selanga-builder-release.yml`.
- Release revision: `e67f623c823a899d1d54798701918fe12602375e`.

| Service | Image ID | Repo digest | Restart | Published port |
| --- | --- | --- | --- | --- |
| backend | `sha256:7a8b1b1e962ec80b9c0a46b83e8a43b0303ccbc2eb63f5efb2cb2c4b9babec21` | `muammar88/selanga-backend@sha256:7a8b1b1e962ec80b9c0a46b83e8a43b0303ccbc2eb63f5efb2cb2c4b9babec21` | always | `0.0.0.0:3000` |
| frontend | `sha256:1302be928f471fd539b933698f2555708505ca704a78f134c07dd956bc4e17c5` | `muammar88/selanga-frontend@sha256:1302be928f471fd539b933698f2555708505ca704a78f134c07dd956bc4e17c5` | always | `0.0.0.0:8089` |
| builder | `sha256:30b561cb210cba09f7983ad067add26222d838ac1b3af9c8d7b7dbb344c30db6` | `muammar88/selanga-flutter-builder@sha256:30b561cb210cba09f7983ad067add26222d838ac1b3af9c8d7b7dbb344c30db6` | unless-stopped | none |
| database | `sha256:c2ca90969ca293925ab474466e837689cc712321afdd9e4640bd0cf942fdca3a` | `postgres:15` | always | none |

Builder limits: 2 CPU, 4 GiB memory, 512 PIDs, unprivileged.
Backend and database have no explicit CPU/memory/PID limits.

### Persistent mounts

| Data | Type | Source | Container path | RW |
| --- | --- | --- | --- | --- |
| Public user files | bind | `/home/outletpulsa/selanga/uploads` | `/app/uploads` | yes |
| PPDB private files | bind | `/home/outletpulsa/selanga/private-uploads` | `/app/private-uploads` | yes |
| APK/work/build data | named volume | `selanga_private_build_data` | `/app/private-storage` | yes |
| Gradle cache | named volume | `selanga_gradle_cache` | `/app/cache/gradle` | yes |
| Pub cache | named volume | `selanga_pub_cache` | `/app/cache/pub` | yes |
| Builder home | named volume | `selanga_builder_home` | `/home/selanga` | yes |
| Keystore | bind | `/etc/selanga/secrets/selanga-release.jks` | `/run/secrets/selanga_release_keystore` | read-only |

The keystore is mode `440`, owned `root:UNKNOWN`, and remains private. Its
contents and passwords were not printed.

`docker diff` found application logs in the backend writable layer under
`/app/logs`, but no user storage or build artifact located only in a writable
layer. Application logs should be archived separately if operational history is
required; they are not part of the user-data restore set.

### Source storage and capacity

| Item | Size |
| --- | --- |
| PostgreSQL logical database | 14 MB |
| Uploads | 1.2 MB, 15 files, 1,133,329 bytes |
| Private PPDB uploads | 8 KB, 0 files |
| Private build volume | 19 MB, 873 files, 14,958,951 bytes |
| `.selanga-releases` | 138 MB |
| `.selanga-builds` | 6.7 MB |
| PostgreSQL logs | 2.6 GB; excluded from application migration |
| Host disk | 96 GB total, 29 GB available |
| Host memory | 3.8 GiB total, 3.0 GiB available |

The mandatory database and file payload is small. The main transfer cost is the
builder image and rebuild headroom, not user data.

### Database inventory

- PostgreSQL `15.18`.
- Database `selanga_db`, size 14 MB, owner/application role `postgres`.
- Extension: `plpgsql 1.0`.
- 74 public application/Prisma tables plus `_prisma_migrations`.
- 18 migrations completed and none rolled back.
- No large objects.
- Public `Site` data contains three production origins:
  `selanga.com`, `demo.selanga.com`, and the implied `api.selanga.com` legacy
  endpoint; other rows are local-development origins.
- `SchoolAppBuild`: six records, all `FAILED`; no `QUEUED` or `RUNNING`.
- `SchoolDeletionJob`: five records, all `COMPLETED`.
- There are only read/health connections at inspection time and no application
  migration currently pending.

The counts above are inventory estimates/facts, not the final freeze baseline.
Final exact row counts, sequence values, file counts, and checksums must be
recreated after writers are stopped.

### Identity and secrets

- Signer identity: `selanga-release`.
- Certificate fingerprint:
  `0FD0E5231EC16206D2BBBF5CA2642D11419AF1751D7439BCCB654123AF11762D`.
- Backend and builder use `postgres:5432`.
- Source `.env` has mode `600`, owner `root:root`, and contains a key for
  `SETTINGS_ENCRYPTION_KEY`; values were not read into evidence.
- JWT, encryption, signer, and tunnel/credential material must be moved through
  an encrypted channel and must not be committed.

### Source writers and scheduling

- Backend runs `node dist/main`.
- Builder runs one `node dist/mobile-build/worker`.
- Frontend runs Apache.
- No application-specific cron entry was found for `outletpulsa` or `root`.
- Certbot timer is active.
- No queued/running APK job was found at inspection time.
- Nginx still serves other applications and must remain untouched.

## Current domains, DNS, and TLS

| Domain | Current DNS | Current edge |
| --- | --- | --- |
| `selanga.com` | A `103.186.1.114`, no AAAA | SOURCE Nginx |
| `www.selanga.com` | CNAME `selanga.com`, no AAAA | SOURCE Nginx |
| `demo.selanga.com` | A `103.186.1.114`, no AAAA | SOURCE Nginx |
| `api.selanga.com` | A `103.186.1.114`, no AAAA | SOURCE Nginx / legacy API |

Observed propagated TTL was about 7,200 seconds. The DNS provider's original TTL
and any proxy/CDN setting have not yet been captured from the authoritative
owner console.

The current certificate is valid until `2027-01-23 05:10:05 UTC`, SHA-256
fingerprint:

`C1:EA:B1:88:44:BA:B6:2A:F6:BD:DC:13:62:B6:68:7F:FB:D7:3C:99:86:9E:E5:09:23:D6:9A:8E:31:1F:13:73`

SOURCE contract checks passed:

- `selanga.com`, `www.selanga.com`, and `demo.selanga.com` root: HTTP 200.
- SPA route `/dashboard`: HTTP 200.
- `/api/.../profil` without a session: HTTP 401 `application/json`.
- Public `api.selanga.com/.../profil`: HTTP 401.

## Target inventory and blockers

The target candidate already runs two unrelated production applications:

- `serverpulsa`: OutletPulsa frontend/backend/PostgreSQL/Redis/WhatsApp gateway.
- `dayahmahyalulum`: frontend/backend/PostgreSQL and a Cloudflare tunnel.

At baseline, all nine application containers were running with restart count 0.
Local probes for `127.0.0.1:8088`, `8091`, `3005`, and `3006` returned HTTP 200.

| Target item | Finding |
| --- | --- |
| Selanga containers/images/networks/volumes | initial inventory had none; isolated TARGET staging was added and verified later in `target-staging.md` |
| Existing Postgres image | `postgres:15`, ID `7e2070cf6ad0` |
| Disk | expanded online to 96 GB; about 69 GB available after staging |
| Inodes | about 11.77 million free after resize |
| Memory | expanded to 5.8 GiB total, about 4.7 GiB available |
| CPU | 2 cores |
| Public ingress | UFW default deny; only TCP 2222 allowed |
| Nginx | installed for loopback-only `127.0.0.1:8090`; no public listen |
| Existing public routing | Cloudflare Tunnel for existing applications |
| Free Selanga port candidates | backend `127.0.0.1:3001`, frontend `127.0.0.1:8089` |
| Existing conflicting ports | `3005`, `8088`, `8091`, `3006` |

The owner expanded the VM disk. The partition and ext4 filesystem were grown
online after the first reboot did not grow them automatically. The resulting
space is sufficient for the release images, retained source data, restore
staging, and an initial APK build allowance. No shared image/cache cleanup was
performed.

## Gate status

| Stage | Status | Reason |
| --- | --- | --- |
| A | PARTIAL | TARGET and Cloudflare Tunnel are confirmed; maintenance window, rollback deadline, retention, and test authorization still need owner confirmation |
| B | PASS | Runtime/storage inventory completed; TARGET capacity and baseline checks pass |
| C | PARTIAL | Concrete runbook exists; Cloudflare token/routes and maintenance decisions are pending |
| D | PASS | Isolated TARGET, same images, secrets, signer, storage, and loopback-only ingress prepared |
| E | PASS | Initial dump restored to isolated training DB; hashes and signer matched |
| F | PARTIAL | Local routing/data/asset/build-readiness checks pass; authorized login, tenant-isolation, private-file, and reversible-write tests remain blocked without accounts |
| G-L | NOT STARTED | Cutover requires the remaining owner decisions |

No production write, migration, DNS change, CI change, firewall change, deploy,
or backup deletion was performed.
