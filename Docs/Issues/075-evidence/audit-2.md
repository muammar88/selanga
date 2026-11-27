# Audit 2/3 — Transaksi, Race, dan Keamanan File

## Pemeriksaan

- Request delete menandai tenant dan membuat satu job dalam transaksi Serializable.
- Runner memakai PostgreSQL advisory lock per job, terpisah dari lock global APK.
- Writer tenant memakai advisory lock yang sama dengan penanda delete.
- Worker membatalkan hanya build dengan UUID sekolah target dan memakai process-tree termination existing.
- Publish APK mengunci checkpoint tenant dan memeriksa ulang deletion job sebelum status `COMPLETED`.
- Cleanup memakai root allow-list, normalisasi path, `realpath`, dan pengecekan containment.

## Temuan dan perbaikan

1. Interceptor awal berpotensi deadlock bila memegang row lock Sekolah selama handler dan service membuka transaksi kedua. Perbaikan: interceptor memegang advisory lock dan memeriksa status tanpa row lock; service transaksi tetap memakai row lock.
2. Registrasi PPDB awal menulis file sebelum lock tenant. Perbaikan: file ditulis di dalam transaksi setelah school row berhasil dikunci dan diperiksa aktif.
3. Upload media memakai `field` dari query tanpa validasi. Perbaikan: field dibatasi pola aman dan semua write/delete berada dalam lock tenant.
4. Build dapat lolos check sebelum delete lalu publish sesudahnya. Perbaikan: deletion job dicek sebelum compile, selama toolchain berjalan, sebelum verifikasi, dan dalam transaksi publish.
5. Kegagalan constraint dapat meninggalkan status sukses. Perbaikan: row delete, `SCHOOL_DELETED`, dan fase cleanup di-commit atomik.
6. Cleanup yang gagal tidak boleh menjadi sukses. Perbaikan: status `RETRY`, error aman, `next_attempt_at`, dan manifest dipertahankan.

## Hasil

- Test blocker FK membuktikan transaksi rollback dan audit sukses tidak tercatat.
- Test cleanup storage gagal membuktikan sekolah sudah terhapus tetapi job tetap `RETRY/CLEANING_FILES`; retry berikutnya selesai.
- Test process tree membuktikan descendant Flutter/Gradle berhenti ketika sekolah dihapus.
- Test path menolak traversal, absolute path, dan parent symlink; junction final hanya menghapus link entry tanpa menyentuh target sekolah lain.
