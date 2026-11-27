# Issue 075 — Requirement Matrix

Tanggal: 27 November 2026
Root: `D:\PROJECT\Selanga`

| ID | Requirement | Implementasi | Bukti | Status |
| --- | --- | --- | --- | --- |
| D075-01 | Delete normal tidak ditolak karena riwayat payment/subscription/build | Job lifecycle menghapus seluruh riwayat tenant eksplisit | PostgreSQL native A/B | PASS |
| D075-02 | Inventaris seluruh model current schema | `tenant-data-inventory.md` mencakup 67 model | review schema + native delete | PASS |
| D075-03 | Tabel scalar/child tanpa FK langsung ditangani | SPP, join tag, ImagePhoto, PPDB children, presensi/akademik | native fixture lengkap | PASS |
| D075-04 | Delete database atomik dan file tidak dihapus sebelum commit | Semua row + audit + phase cleanup dalam satu transaksi | constraint blocker test | PASS |
| D075-05 | Build QUEUED/RUNNING dihentikan sebelum workspace dihapus | status queue interrupted, worker abort callback, process-tree test, runner menunggu active=0 | unit/native/process | PASS |
| D075-06 | Build sekolah lain tidak terdampak | cancellation berdasarkan school UUID; native B/D/F isolation | native | PASS |
| D075-07 | Writer in-flight dan token lama ditolak | tenant write interceptor/advisory lock, PPDB transaction, auth filter deletion | unit/native | PASS |
| D075-08 | Cleanup file persisten, idempotent, retry setelah storage gagal | manifest JSON, phase CLEANING_FILES, retry exponential | native simulated storage failure | PASS |
| D075-09 | Restart/resume tanpa row Sekolah | job tidak ber-FK, runner mengambil phase persist | native constraint/storage retry | PASS |
| D075-10 | Shared/default asset dan sekolah lain aman | referensi dikonversi ke path kanonik sebelum shared check | unit mixed-form + native two-school test | PASS |
| D075-11 | Traversal/absolute/parent symlink ditolak; final symlink hanya link-nya yang dihapus | lexical containment + lstat + realpath verification | unit filesystem tests | PASS |
| D075-12 | Satu audit Admin `SCHOOL_DELETED` tanpa FK sekolah | `AuditLogService`, `sekolah_id=null`, snapshot UUID/name/count | native test | PASS |
| D075-13 | Endpoint tetap `DELETE /sekolah/:id`, aman diulang | `202`, job idempotent per school UUID | controller/native | PASS |
| D075-14 | Endpoint status terotorisasi | `GET /sekolah/deletion-jobs/:jobId` di balik Admin guard | controller/build | PASS |
| D075-15 | UI membedakan pending/selesai | polling 202/job, badge/status, refresh daftar | frontend type/build | PASS (code); browser runtime pending |
| D075-16 | Konfirmasi menyebut dampak dan nama aman | escape HTML, menyebut payment/akun/dokumen/APK | review/type/build | PASS (code); browser runtime pending |
| D075-17 | Aksi edit/build/payment dinonaktifkan saat pending | disabled action + status list | review/type/build | PASS (code); browser runtime pending |
| D075-18 | Migration new dapat diterapkan pada existing row | PostgreSQL 14.5 native upgrade fixture | migration test | PASS |
| D075-19 | Tanpa Docker/reset/TRUNCATE/disable FK | native isolated DB per fixture | evidence | PASS |
| D075-20 | Tiga audit dan satu build final | `audit-1.md`…`audit-3.md`, `build-final.md` | evidence | see dan catatan build |

## Kontrak API

- `DELETE /sekolah/:id` selalu memulai lifecycle asynchronous dan mengembalikan HTTP `202` dengan envelope global `{ message, error: null, data: SchoolDeletionJob }`.
- `GET /sekolah/deletion-jobs/:jobId` mengembalikan envelope yang sama; frontend meng-unwrap `data` sebelum polling memeriksa `COMPLETED`.
- Request ulang sebelum database delete mengembalikan job/fase yang sama untuk UUID sekolah yang sama.

## Keputusan audit yang dipertahankan

Tepat satu `Logs` scope `ADMINISTRATOR`, action `SCHOOL_DELETED`, target job, `sekolah_id=NULL`, berisi snapshot ID/UUID/nama sekolah, actor administrator, dan jumlah row. Log operasional sekolah dan log platform lama yang terikat tenant dihapus agar tidak meninggalkan data operasional atau FK ke sekolah yang hilang.

## Follow-up

Lima regresi pasca-laporan diperbaiki dan diuji pada `follow-up-fixes.md`: envelope status job, junction/symlink containment, logo legacy nama file, perbandingan shared berbasis path, dan folder ikon legacy.
