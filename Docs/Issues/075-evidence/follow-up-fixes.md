# Follow-up Fixes — Issue 075

Tanggal: 27 November 2026

Tiga regresi yang ditemukan setelah laporan PARTIAL telah diperbaiki.

## 1. Status job sampai ke UI

- `GET /sekolah/deletion-jobs/:jobId` sekarang mengembalikan `{ data: job }` agar `TransformInterceptor` menghasilkan `{ message, error, data: job }`.
- `sekolahService.delete()` dan `getDeletionStatus()` sekarang membuka wrapper `response.data.data`.
- UI menggunakan job hasil unwrap langsung dan dapat melihat `COMPLETED`.

Regresi:

- Controller unit memastikan status job dibungkus `data`.
- Frontend service unit memastikan DELETE dan polling mengembalikan objek job langsung, bukan wrapper `Success`.

## 2. Junction/symlink tidak menghapus target lain

- Cleanup tidak lagi memanggil delete terhadap `realpath(target)`.
- Target entries diperiksa dengan `lstat`.
- Symlink/junction pada entry final hanya menghapus link entry, bukan target.
- Symlink/junction pada parent path ditolak dan job masuk retry.
- Target non-link dihapus menggunakan lexical path setelah realpath containment diverifikasi.

Regresi:

- Junction `sekolah/1 -> sekolah/2`: junction A terhapus, file sekolah B tetap.
- Junction ke folder luar root: link terhapus, file di folder target tetap.

## 3. Logo legacy nama file

- Nilai seperti `exclusive.webp` dipetakan ke `sekolah/logo/exclusive.webp`.
- Nilai default/platform seperti `default.webp`, `selanga.png`, dan `favicon.ico` tetap dipertahankan.
- Shared-reference guard tetap mencegah delete jika sekolah lain memakai nilai yang sama.

Regresi:

- Manifest resolver menghasilkan entry `public-uploads:sekolah/logo/exclusive.webp` untuk logo legacy eksklusif.

## Follow-up kedua — shared path dan ikon legacy

Temuan lanjutan setelah tiga perbaikan pertama:

1. Referensi shared dibandingkan sebagai path kanonik, bukan string mentah.
   - `shared.webp` pada logo sekolah A dan `/public/sekolah/logo/shared.webp` pada sekolah B menghasilkan key fisik yang sama.
   - Perbandingan juga case-insensitive pada Windows.
2. Nama file ikon legacy dipetakan ke `sekolah/icon/<filename>`, bukan `sekolah/logo/<filename>`.
   - Logo dengan nama sama tidak menjadi target saat hanya ikon yang eksklusif.

Regresi:

- Unit: bentuk bare dan `/public/` dianggap shared.
- Unit filesystem: menghapus `sekolah/icon/brand.webp` mempertahankan `sekolah/logo/brand.webp`.
- PostgreSQL native: sekolah A memakai `shared-075.webp`/`icon-shared-075.webp`; sekolah B memakai path `/public/...`; setelah delete A kedua file shared tetap ada.
