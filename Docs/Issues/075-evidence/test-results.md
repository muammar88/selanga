# Test Results — Issue 075

Tanggal: 27 November 2026
Root: `D:\PROJECT\Selanga`

## Backend

| Pemeriksaan | Hasil | Exit |
| --- | --- | --- |
| `npx.cmd prisma validate` | Schema valid | 0 |
| `npx.cmd tsc --noEmit -p tsconfig.build.json` | Type-check Backend + worker lulus | 0 |
| Targeted unit/HTTP regression sebelum follow-up, 9 suite | **73 tes PASS** | 0 |
| Follow-up Backend controller + filesystem regression | **9 tes PASS** | 0 |
| Follow-up frontend service envelope regression | **2 tes PASS** | 0 |
| Follow-up shared path/icon Backend regression | **11 tes PASS**, native suite skip | 0 |
| PostgreSQL native deletion, 3 tes | **3 tes PASS** | 0 |
| Process lifecycle native, 5 tes | **5 tes PASS** | 0 |
| Full Jest setelah follow-up pertama dengan `--forceExit` | **180 suite PASS**, 3 skip; **1.365 tes PASS**, 15 skip | 0 |

Full Jest membutuhkan `--forceExit` karena baseline repository meninggalkan open handle setelah seluruh assertion selesai. Tidak ada suite/test gagal pada ringkasan final.

## PostgreSQL native

Database PostgreSQL 14.5 lokal terisolasi dibuat khusus untuk Issue 075 lalu dihapus setelah pengujian.

| Skenario | Bukti |
| --- | --- |
| Delete sekolah A lengkap | Seluruh row/file A hilang; sekolah B, Admin, Site, WorkDay, shared logo, dan file B tetap |
| Data scalar/child | SPP scalar, join tag, ImagePhoto, PPDB children, presensi, akademik, payment, build, dan log terhapus |
| Constraint gagal | Seluruh delete database rollback, file tetap, audit sukses tidak ada, job masuk `RETRY` |
| Retry setelah blocker dihapus | Job selesai tanpa reset/TRUNCATE |
| Build RUNNING aktif | Runner berhenti di `CANCELLING_BUILDS`; row/workspace belum dihapus |
| Duplicate DELETE | Kedua request memakai job ID yang sama; hanya satu job |
| Token lama | Admin sekolah dan token mobile sekolah terhapus tidak lagi menghasilkan identity valid |
| Cleanup storage gagal | Database sekolah sudah terhapus, job tetap `RETRY/CLEANING_FILES`; retry berikutnya menyelesaikan file |
| Shared/default | File shared yang masih dipakai sekolah B tidak dihapus |
| Path traversal/absolute/parent symlink | Ditolak sebelum delete |
| Junction A -> B | Hanya junction A dihapus; file sekolah B tetap utuh |
| Logo legacy `exclusive.webp` | Masuk manifest sebagai `sekolah/logo/exclusive.webp` |
| Shared mixed forms | `shared.webp` dan `/public/sekolah/logo/shared.webp` dianggap satu file |
| Icon bare | `brand.webp` dipetakan ke `sekolah/icon/brand.webp`; logo nama sama tetap |

## Migration

| Database | Skenario | Hasil |
| --- | --- | --- |
| PostgreSQL fresh | 16 migration termasuk Issue 075 | PASS |
| PostgreSQL upgrade | 15 migration lama, seed row Sekolah, lalu migration 075 | PASS; kolom dan tabel job tersedia |

## Frontend

| Pemeriksaan | Hasil |
| --- | --- |
| `npm.cmd run type-check` | File Issue 075 yang berubah tidak muncul dalam error; baseline error lain tetap ada |
| `npm.cmd run build` | PASS, 8.151 modul |
| Follow-up `vitest` service sekolah | **2 tes PASS** |

Pemeriksaan PostgreSQL native dijalankan ulang setelah perubahan path kanonik/ikon dan lulus **3/3 skenario**. Database uji dihapus setelah run.

## Tidak dijalankan

- Build APK dan Docker lokal tidak diperlukan untuk Issue 075.
- Browser terautentikasi tidak dijalankan; UI diverifikasi melalui review, type-check scope perubahan, dan production build. Ini menjadi blocker status DONE.
- Tidak ada sekolah/data pengguna nyata yang dihapus.
