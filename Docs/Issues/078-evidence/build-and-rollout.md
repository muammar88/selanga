# Issue 078 — Build and Rollout

Status: **build native final PASS; image/APK BLOCKED**.

## Mode yang direncanakan

Mode final yang dipilih dan dijalankan adalah **B — native final, runtime
tertahan** karena CI/image/signing/capacity production tidak tersedia.

Target T9:

| Target | Invocation final | Invocation aktual |
| --- | ---: | --- |
| Backend `npm run build` | 6 total | build awal + lima retry koreksi review, semuanya sukses |
| Frontend `npm run build` | 5 total | build awal + empat retry koreksi review, semuanya sukses |
| Image backend/frontend/builder | CI, tidak lokal | BLOCKED |
| APK sekolah uji | container existing | BLOCKED |

Tidak ada Docker lokal yang dijalankan. Build image tidak dijalankan sebelum
audit selesai.

## Ledger build final

| Field | Backend | Frontend |
| --- | --- | --- |
| Mode | B native | B native |
| Source HEAD | `ce64702c5e57ab08973ff66827fb466824e2ab41` | sama |
| Status-path manifest hash | `985a9b291b11f4140303a1fbc45039c9732d86e6` | sama |
| Invocation | `npm.cmd run build` | `npm.cmd run build` |
| Exit | 0 | 0 |
| Output files | 1533 | 364 |
| Output bytes | 4,071,439 | 16,957,049 |
| Manifest SHA-256 | `d505f6d8f660176ff364e9401ff0017a342beb9266c79ef928259fed70bba146` | `e5259a1fb87f4764f32de94c99257a4a7a48c7847aca149c2a944c9a0c1d1155` |
| Anchor checksum | `Backend/dist/main.js` `8DB9734675765540BC698C91EC72F95F8431FF96979A056F937F93547B029C5D` | `Frontend/dist/index.html` `F60873718E21D27B9763EFB9A7EED85F96475C88EA7B705E946A773FDEAF6148` |

Retry build: backend lima retry dan frontend empat retry setelah rangkaian
koreksi review. Seluruh sebelas invocation selesai sukses. Build tidak dijalankan
selama audit 1–3.
Warning Vite mengenai chunk besar dan asset pattern runtime dicatat, bukan
kegagalan build.

Pasca-retry build terakhir, hanya evidence dokumentasi yang diubah. Image dan APK
tetap belum dibangun/dijalankan dan berstatus BLOCKED.

## Rilis CI

- Backend/builder memakai root context.
- Builder berubah pada worker/backend/schema/dependency/pubspec contract;
  `force_builder` tersedia untuk bootstrap.
- Backend image menyediakan:
  `dist-navigation/scripts/sync-production-navigation.js`, Prisma CLI runtime,
  source Mobile, worker entry `dist/mobile-build/worker`.
- Workflow memakai revision SHA, digest/state builder, dan frontend image ID.
- Deploy memperoleh satu lock, menjalankan preflight, menolak job aktif,
  menghentikan penulis secara terkoordinasi, backup DB/storage, migrate pending,
  sync navigasi satu kali, API, builder, lalu frontend.

## Backup dan rollback yang harus tersedia saat rollout

1. State Compose/override/.env/image ID/digest tanpa menyalin secret ke Git.
2. PostgreSQL dump + manifest.
3. Upload publik/privat dan seluruh `/app/private-storage`.
4. UID/mount private storage, cache terpisah, signer public metadata.
5. Image rollback backend/frontend/builder yang kompatibel schema.
6. Healthcheck API/frontend/worker dan checksum log/APK setelah recreate.

Rollback tidak menghapus DB, upload, private storage, key, antrean, APK sukses,
atau menurunkan versionCode. Bootstrap rollback boleh berakhir tanpa builder,
tetapi data tetap dipertahankan.

## Syarat untuk menjadi DONE

- Capacity disk/RAM aktual memenuhi preflight.
- Signer/package sekolah existing disetujui.
- DB PostgreSQL uji terisolasi tersedia untuk migration dan race test.
- Satu build backend/frontend final selesai.
- CI membangun image immutable bila runtime image disetujui.
- Satu sekolah uji menghasilkan APK `COMPLETED`, checksum/fingerprint valid.
- Recreate worker mempertahankan APK/log.
- Navigation sync preview dan apply terotorisasi diverifikasi.

Tanpa butir tersebut, status tetap PARTIAL meskipun kode, unit test, schema,
YAML, dan shell syntax lulus.
