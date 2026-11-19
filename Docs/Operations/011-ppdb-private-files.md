# Operasional Berkas Privat PPDB

## Status dan batas

Dokumen ini adalah prosedur rollout untuk Issue 011. Langkah yang menyentuh
data, volume produksi, proxy, atau database produksi harus dijalankan operator
yang berwenang. Implementasi lokal tidak memindahkan, menghapus, atau mengubah
data produksi.

Berkas baru disimpan di `PPDB_PRIVATE_UPLOAD_DIR` (default
`<workdir>/private-uploads/ppdb`). Direktori ini tidak boleh berada di bawah
root yang disajikan oleh `ServeStaticModule`. Docker Compose menyediakan named
volume `ppdb_private_data` pada `/app/private-uploads`.

JSON pendaftar menyimpan nama berkas saja:

```json
{
  "berkas_syarat": ["<uuid>.pdf", "<uuid>.jpg"]
}
```

Referensi lama berupa string dibaca sebagai satu elemen array. Tidak ada path
absolut atau URL static di format baru.

## Sebelum deploy

1. Backup database, direktori `uploads`, dan direktori privat yang sudah ada.
   Catat waktu backup dan checksum arsip.
2. Pastikan volume privat persisten, tidak ephemeral, serta hanya dapat dibaca
   proses backend dan operator pemeliharaan.
3. Periksa konfigurasi reverse proxy, bind mount, dan serving container. Tidak
   boleh ada alias yang memetakan `uploads/ppdb` atau `private-uploads/ppdb`
   langsung ke URL publik.
4. Deploy versi yang sudah menutup namespace `/public/ppdb` **sebelum** membuka
   ulang pendaftaran publik. Jangan mengaktifkan kembali static publik sebagai
   rollback.
5. Pastikan `PPDB_PRIVATE_UPLOAD_DIR` menunjuk direktori absolut yang sama pada
   setiap replika backend. Volume lokal per-container tidak memenuhi syarat
   untuk deployment multi-instance.

## Dry-run inventaris lama

Jalankan dari `Backend` dengan koneksi database baca saja atau salinan database.
Perintah tidak menulis berkas dan tidak mengubah database.

```powershell
npm.cmd run ppdb:files:migrate -- --source-dir .\uploads\ppdb --dest-dir .\private-uploads\ppdb
```

Output hanya berisi jumlah, ID pendaftar, nama berkas yang aman, dan alasan
`unsafe`, `missing`, atau `invalid`. Script tidak mencetak nama siswa, NEM,
alamat, atau isi `data`. Dry-run memproses satu dokumen per satu dokumen dan
tidak menyimpan buffer semua dokumen di koleksi; dokumen maksimal 2 MiB
dipertahankan hanya selama validasi/checksum dokumen tersebut.

Tinjau semua isu sebelum melanjutkan. Jalur tak aman, signature tidak cocok,
berkas kosong, berkas berlebih dari 2 MiB, atau berkas hilang harus
dikarantina/diperbaiki oleh operator. Jangan mengubah referensi menjadi sukses
palsu.

## Apply salinan terverifikasi

Setelah dry-run dan backup ditinjau, salin hanya berkas yang lolos validasi.
Referensi JSON tidak berubah karena format lama dan baru sama-sama memakai nama
berkas.

```powershell
npm.cmd run ppdb:files:migrate -- --source-dir .\uploads\ppdb --dest-dir .\private-uploads\ppdb --apply --confirm
```

Script memakai open/copy eksklusif per berkas, menghitung checksum SHA-256
sumber dan tujuan, tidak menimpa konflik, dan tidak menghapus sumber. Setiap
dokumen divalidasi, ditulis, dan diverifikasi sebelum dokumen berikutnya dibaca.
Hasil dengan isu atau konflik diberi exit code `2`. Jalankan ulang dry-run
setelah operator menyelesaikan konflik.

Verifikasi setelah apply:

- jumlah `copiedFiles` sama dengan `eligibleFiles` dikurangi berkas yang sudah
  ada dengan checksum sama;
- setiap berkas tujuan dapat dibuka oleh akun admin tenant yang sesuai;
- akun tanpa sesi mendapat `401`, pegawai mendapat `403`, dan admin tenant lain
  tidak dapat membaca nama/berkas tersebut;
- respons unduhan adalah `attachment`, `X-Content-Type-Options: nosniff`,
  `Cache-Control: private, no-store`, dengan MIME hasil verifikasi.

## Rollback

1. Jangan membuka `/public/ppdb`.
2. Kembalikan versi aplikasi yang tetap menggunakan endpoint privat dan
   pertahankan volume privat.
3. Jika salinan migrasi perlu dibatalkan, pulihkan direktori privat dari backup
   sebelum backup tersebut dibuat. Jangan menghapus direktori secara rekursif
   saat masih ada request aktif.
4. Script migrasi tidak mengubah database, sehingga rollback salinan berkas
   tidak membutuhkan rollback referensi.

## Risiko filesystem dan database tidak atomik

Urutan penulisan adalah: validasi seluruh multipart, resolve sekolah/periode/
jalur, cek duplikat, lalu tulis berkas, lalu create database. Jika create
database gagal, berkas yang tercatat untuk request itu dihapus setelah semua
write selesai. Exclusive open dilakukan sebelum isi ditulis; nama langsung
dicatat sebagai milik request setelah open berhasil. Write/close parsial
kemudian dibersihkan dengan nama itu, sedangkan benturan nama tidak pernah
memperoleh kepemilikan cleanup. Cleanup mencatat nama UUID yang gagal
dibersihkan tanpa mencetak PII.

Crash proses tepat setelah write dan sebelum create database dapat
meninggalkan orphan. Rekonsiliasi dilakukan offline dengan snapshot referensi
`files` yang sudah di-backup: kumpulkan nama file yang tidak direferensikan
pendaftar mana pun, tinjau daftar tersebut, lalu hapus hanya setelah operator
menyetujui. Jangan melakukan rekonsiliasi otomatis pada saat trafik berjalan.

## Pembatas request

Registrasi memakai `ThrottlerGuard` terarah dengan konfigurasi aplikasi saat ini:
60 request per 60 detik per instance. Ini bukan batas terdistribusi; beberapa
instance memiliki bucket masing-masing. Deployment multi-instance yang
memerlukan batas global harus memakai storage throttler bersama, trust-proxy
yang benar, dan pembatas di edge/proxy.

Memory upload dibatasi oleh 10 file x sekitar 2 MiB plus overhead multipart,
`fields` 8, `fieldSize` 32 KiB, dan `parts` 24. File transport ceiling memakai
satu byte tambahan agar file tepat 2 MiB dapat mencapai validator aplikasi;
validator tetap menolak lebih dari `2.097.152` byte dengan `413`.
