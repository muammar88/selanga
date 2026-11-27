# Issue 074 — Requirement Matrix

Tanggal: 27 November 2026
Root: `D:\PROJECT\Selanga`

Status: **PARTIAL** — konfigurasi container dan regresi native tersedia; image container serta APK nyata belum dapat dijalankan pada lingkungan lokal yang melarang Docker.

| ID | Requirement | Implementasi | Bukti | Status |
| --- | --- | --- | --- | --- |
| D074-01 | Folder `Flutter_builder` berisi image, ignore, env, dan runbook | `Flutter_builder/Dockerfile`, `.env.example`, `README.md` | static deployment tests + review | PASS |
| D074-02 | Service Compose terpisah tanpa port/socket, memakai resource limit yang selaras dengan Gradle dan graceful stop | `docker-compose.yml`, `Mobile/android/gradle.properties` | deployment-config test menghitung JVM budget dan headroom | PASS (config) |
| D074-03 | API tidak menjalankan builder dan tidak memerlukan secret keystore untuk enqueue | API wiring, public signer metadata service/UI | API enqueue test tanpa keystore | PASS |
| D074-04 | Source Mobile tersedia untuk snapshot API; path runtime upload existing dipertahankan | image API `COPY Mobile`, `MOBILE_SOURCE_ROOT=/app/Mobile`, `WORKDIR /app`, volume `/app/uploads` | static Dockerfile/Compose test | PASS (config) |
| D074-05 | Builder memakai PostgreSQL same-host dan private storage persisten konsisten | Compose volume/services | static parse | PASS (config); runtime pending |
| D074-06 | Snapshot/hash diverifikasi sebelum compile | `SourceSnapshotService.copyToWorkspace`, worker preflight | valid/changed snapshot tests | PASS |
| D074-07 | Keystore/password hanya builder; signer/fingerprint diverifikasi | signing runtime helper, worker snapshot check | signing runtime tests | PASS (unit) |
| D074-08 | Asset tenant diverifikasi berdasarkan hash snapshot dan workspace read-only dinormalisasi sebelum ditimpa | `assertFileContentHash`, `makeWorkspaceWritable`, `prepareAssets` | school A/B byte mismatch + `copyFile()` mode `0444` regression di Windows dan Linux non-root | PASS (native filesystem) |
| D074-09 | Toolchain ter-pin dan image worker mendukung aapt/apksigner | builder Dockerfile | static deployment test | PASS (config) |
| D074-10 | Graceful shutdown, advisory lock, recovery existing dipertahankan | worker/toolchain existing plus container stop config | process lifecycle tests | PASS (native/unit) |
| D074-11 | Logs/artifacts private dan tetap dapat dibaca API setelah recreate | shared volume + existing private endpoints | config/review | BELUM DIVERIFIKASI runtime |
| D074-12 | Satu APK uji melalui container builder | pipeline final | image/APK/signing/database uji unavailable | BLOCKED |
| D074-13 | Tiga audit dengan temuan diperbaiki dan temuan review lanjutan ditindaklanjuti | `audit-1.md`, `audit-2.md`, `audit-3.md`, `review-corrections.md` | audit + review evidence | PASS |
| D074-14 | Runbook rollout, backup/checksum, rollback, troubleshooting | `Flutter_builder/README.md` | operator review | PASS |

## Blocker runtime

- Docker lokal dilarang.
- Belum ada lingkungan nonlokal terotorisasi untuk build image.
- Belum ada keystore uji yang dipasang sebagai runtime secret di environment container.
- Belum ada PostgreSQL uji native/container eksternal untuk claim job dan smoke test download.
- APK besar tidak disimpan di repository.
