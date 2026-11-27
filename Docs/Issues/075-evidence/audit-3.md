# Audit 3/3 — Entry Point, UI, dan Migration

## Pemeriksaan

- `DELETE /sekolah/:id` tetap di balik guard Admin, mengembalikan `202`, dan tidak menghapus file secara sinkron.
- `GET /sekolah/deletion-jobs/:jobId` menyediakan status terotorisasi.
- Request ulang untuk UUID sekolah yang sama memakai job yang sama.
- List sekolah menyertakan status pending; UI menonaktifkan edit, build, dan pembayaran selama penghapusan.
- UI melakukan polling, memulihkan polling setelah reload daftar, dan berhenti setelah `COMPLETED`.
- Konfirmasi memakai nama sekolah yang di-escape dan menyebut dampak akun, pembayaran, dokumen, serta APK.

## Temuan dan perbaikan

1. UI lama menampilkan “berhasil dihapus” setelah respons yang kini berarti proses dimulai. Diganti pesan pending dan polling job.
2. Request ulang setelah reload kehilangan job ID. List API sekarang mengirim `deletion.jobId/status/phase`, dan UI memulai polling kembali.
3. Polling error dapat berjalan tanpa batas. Ditambahkan batas tiga kegagalan dan pesan muat ulang.
4. Halaman terakhir dapat kosong setelah row terakhir hilang. UI memundurkan halaman dan memuat ulang data/total.
5. Migration awal diuji pada database kosong dan database yang sudah memiliki row Sekolah sebelum kolom/job baru diterapkan.

## Hasil

- Backend type-check lulus.
- Frontend type-check penuh masih memiliki error baseline di modul lain; file Issue 075 yang berubah tidak muncul dalam daftar error.
- Migration `20261127170000_school_deletion_075` berhasil diterapkan pada PostgreSQL 14.5 native, baik fresh maupun upgrade fixture.
