# Test Results — Issue 073

Tanggal: 27 November 2026
Base revision sebelum perubahan: `c59be36688d2827be6decf089bb2d33f1faea931`

## Backend

Working directory: `D:\PROJECT\Selanga\Backend`

| Command | Hasil | Exit |
| --- | --- | --- |
| `npx.cmd prisma validate` | Schema valid | 0 |
| `npx.cmd prisma generate` | Prisma Client 6.19.2 dihasilkan | 0 |
| `npx.cmd tsc --noEmit -p tsconfig.build.json` | Type-check Backend termasuk worker lulus | 0 |
| Full Backend tanpa process-runner suite | **174 suite PASS**, 2 suite skip; **1.334 tes PASS**, 12 skip | 0 |
| Process-runner suite terpisah | **1 suite / 4 tes PASS** | 0 |
| Total kombinasi | **175 suite PASS**, 2 suite skip; **1.338 tes PASS**, 12 skip | 0 |
| `npx.cmd jest --config test/jest-seeds.json --runInBand ...` | **4 suite / 36 tes seed+navigation PASS** | 0 |

Tes tambahan paling relevan:

- TOTP RFC 6238 vector dan matched-step.
- Enable 2FA hanya setelah TOTP valid, recovery hash dibuat di transaksi.
- Access/refresh token berbeda secret/type; legacy token ditolak.
- Challenge 2FA tidak dapat dipakai sebagai access/refresh.
- Masking password/OTP/URI/recovery/signing credential.
- Audit scope ADMINISTRATOR pada target sekolah.
- Payment amount string precison, durasi/preset periode, akhir bulan.
- Source snapshot menyalin perubahan lokal dan mengecualikan `.git`, config lokal, dan key.
- Frontend auth tidak menulis penanda sukses sebelum 2FA.
- Proof upload tidak melakukan pembacaan pasca-commit yang dapat menghapus file referenced.
- Asset APK stale tidak menghapus file hash yang sudah ada.
- JWT numeric duration menggunakan detik.
- Timeout/lock-loss worker menunggu process tree benar-benar berhenti.
- Kalender langganan dan status expired memakai zona platform.
- Timeout menit dikonversi benar ke milidetik.
- Shutdown worker menghentikan process tree aktif sebelum keluar.
- Query bulan pendaftaran menafsirkan timestamp sebagai UTC sebelum konversi zona.

## Frontend

Working directory: `D:\PROJECT\Selanga\Frontend`

| Command | Hasil | Exit |
| --- | --- | --- |
| `npm.cmd test -- <17 file issue-073>` | **17 file / 52 tes PASS** | 0 |
| `npm.cmd run type-check` | Masih gagal karena error typing baseline `adminPageMeta`/Pinia yang sudah ada di store bersama; tidak ada error baru pada file issue-073 setelah filter diagnostik | 1 |
| `npm.cmd run build` | Production bundle berhasil; 8.151 modul | 0 |

Build warning yang teramati: asset `pattern1.png` tidak resolve saat build (dibiarkan runtime), dua compiler warnings Vue macro lama, dan warning ukuran chunk. Tidak ada error build.

## Mobile

Working directory: `D:\PROJECT\Selanga\Mobile`

| Command | Hasil | Exit |
| --- | --- | --- |
| `flutter test test/app_config_test.dart test/tenant_logo_test.dart` | 8 tes PASS; 1 screenshot proof skip karena `CAPTURE_BRAND_PROOF` tidak aktif | 0 |
| `flutter analyze` | `No issues found!` dalam 65,3 detik | 0 |

## Tidak dijalankan / belum terverifikasi

- PostgreSQL native terisolasi: `DATABASE_URL_INTEGRATION` tidak tersedia; tidak ada service PostgreSQL/psql native terdeteksi.
- Race/lock payment, challenge/recovery 2FA, dua worker, migration dari schema lama, dan seed DB nyata dua kali.
- Browser terautentikasi desktop/mobile/dark/zoom/keyboard dan screenshot visual.
- Build APK nyata A/B/update: signing, fingerprint, API origin, dan DB uji worker belum tersedia.
- `npm run type-check` Frontend belum dapat menjadi gate bersih karena error baseline store bersama; production build Frontend tetap lulus.

Tidak ada Docker lokal yang digunakan untuk tes.
