# Audit 1/3 — Kelengkapan Relasi dan File

## Pemeriksaan

- Seluruh 67 model di `schema.prisma` dipetakan pada `tenant-data-inventory.md`.
- FK langsung, child tanpa `sekolah_id`, scalar tenant key, relasi composite, join table, dan data legacy diperiksa.
- Penulis file ditelusuri untuk upload sekolah, siswa/pegawai, galeri/berita, kartu siswa, PPDB, bukti pembayaran, aset build, snapshot, workspace, log, dan APK.
- `Sekolah.logo/icon`, `PendaftarPpdb.files`, proof payment, app config, serta build storage names dikumpulkan sebelum row dihapus.

## Temuan dan perbaikan

1. Delete lama menghapus logo sebelum transaksi database. Implementasi diganti job asynchronous; file baru dihapus pada fase setelah commit.
2. `SppIntallmentInfo` dan `SppPayment` hanya memiliki scalar `sekolah_id`. Keduanya dihapus eksplisit.
3. `ImagePhoto`, `BeritaTag`, dan `AgendaTag` tidak memiliki `sekolah_id`. Predikat diambil melalui relasi induk.
4. PPDB, subscription change/payment, audit log, dan build memiliki urutan FK yang saling bergantung. Urutan delete eksplisit ditetapkan dan diuji pada PostgreSQL.
5. File PPDB dan bukti pembayaran berada di root global. Manifest menyimpan nama file individual, bukan menghapus root global.
6. Logo/icon legacy dapat berada pada folder bersama. Delete hanya dilakukan jika referensi lokal tidak dipakai sekolah lain dan bukan seed/default.

## Hasil

- PostgreSQL native fixture mengisi tenant A dan B dengan seluruh kelompok relasi utama, termasuk data scalar/child.
- Setelah delete A, seluruh row tenant A hilang, row/file B tetap ada, dan Site/Admin/WorkDay tetap ada.
- File A dari upload publik, kartu siswa, PPDB privat, payment proof, config, source, workspace, log, dan APK dibersihkan.
