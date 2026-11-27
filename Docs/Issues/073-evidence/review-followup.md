# Follow-up Review — Enam Defect P1/P2

Tanggal: 27 November 2026

## 1. Bukti pembayaran terhapus setelah commit

Penyebab: revision dibaca ulang dari database setelah transaksi commit; kegagalan bacaan masuk catch yang menghapus file final.

Perbaikan:

- Revision hasil update dihitung dan dikembalikan dari dalam transaksi.
- Tidak ada pembacaan DB pasca-commit.
- Cleanup file final hanya dilakukan jika transaksi belum committed.
- Penghapusan bukti lama dibuat best effort dan tidak dapat menggagalkan respons sukses.

Regression test: `subscription-payments.service.spec.ts`.

## 2. Aset APK hash sama terhapus saat update stale

Penyebab: file content-addressed menggunakan nama identik, lalu cleanup error menghapus `destination`.

Perbaikan:

- Aset ditulis melalui temporary unik lalu `COPYFILE_EXCL`.
- File yang sudah ada tidak ditimpa atau dihapus ketika transaksi konfigurasi gagal.
- Cleanup hanya menghapus temporary file.

Regression test: `school-app-builds.service.spec.ts`.

## 3. `JWT_EXPIRES=3600` terbaca sebagai milidetik

Perbaikan: nilai konfigurasi digit murni dinormalisasi menjadi number detik sebelum diteruskan ke JWT. Nilai ber-suffix seperti `1h`/`7d` tetap string.

Regression test memastikan `exp - iat` access = 3600 dan refresh = 7200.

## 4. Process-tree worker dan lock verification

Perbaikan:

- POSIX process dimulai dengan `detached: true` sehingga group kill bekerja.
- Timeout/lock loss menunggu seluruh process group berhenti sebelum error diteruskan.
- POSIX memakai SIGTERM, grace period, SIGKILL, lalu memeriksa group sampai benar-benar hilang.
- Windows memakai `taskkill /T /F` dan menunggu child exit.
- `inspectApk`/aapt/apksigner menerima callback lock yang sama.
- Lock diperiksa sebelum dan di dalam transaksi publikasi COMPLETED.
- Kehilangan lock yang tidak dapat dipastikan bersih menghentikan worker, bukan melanjutkan job berikutnya.
- Jika terminasi tidak dapat dikonfirmasi, worker menahan lock dan berhenti mengambil job baru sampai operator memastikan process tree berhenti.

Regression test membuat parent + grandchild process, memicu lock loss/timeout, dan memastikan grandchild sudah benar-benar berhenti sebelum promise reject.

## 5. Penambahan bulan memakai UTC

Perbaikan: perhitungan `plus({ months })` dilakukan pada `PLATFORM_TIMEZONE`, lalu hasilnya dikonversi kembali ke UTC.

Regression test: 31 Januari 2027 00:30 WIB + 1 bulan menghasilkan 28 Februari 2027 00:30 WIB.

## 6. Status expired pada hari yang sama

Perbaikan: status membandingkan timestamp `end` dengan waktu pemeriksaan terlebih dahulu. Hanya end yang masih di masa depan pada tanggal kalender yang sama yang berstatus `due_today`.

Regression test mencakup expired 10.00 saat check 15.00, due-today 15.00 saat check 10.00, dan due-soon hari berikutnya.

## Hasil regresi

- 6 suite regression khusus: PASS.
- Backend penuh: 174 suite PASS, 2 suite integration skip; 1.334 tes PASS, 12 skip.
- Backend TypeScript check: PASS.
- Process lifecycle test setelah guard lock final: 2/2 PASS.
- Backend rebuild final: PASS.
