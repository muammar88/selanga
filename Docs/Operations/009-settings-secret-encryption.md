# Operasi Enkripsi Secret Pengaturan Umum

## Ruang Lingkup

Dokumen ini mengatur kolom `Sekolah.access_token` dan
`Sekolah.refresh_token`. Kedua nilai selalu disimpan sebagai envelope
AES-256-GCM setelah cutover. Envelope berisi versi format, versi kunci, IV acak,
authentication tag, dan ciphertext. Token sesi JWT pada modul autentikasi tidak
menggunakan skema ini.

Penelusuran source pada 19 November 2026 menemukan:

- Penulis: `PUT /sekolah/:sekolah_uuid/pengaturan-umum`.
- Pembaca nilai tersimpan: tidak ada konsumen backend yang memakai kedua nilai
  tersebut untuk memanggil layanan eksternal.
- Konsumen respons: flag `has_access_token` dan `has_refresh_token`.
- Respons login menerbitkan JWT baru dan tetap mengikuti kontrak autentikasi;
  nilai stored token sekolah tidak boleh ikut dalam objek sekolah.

Jika kemudian ada konsumen backend, dekripsi hanya dilakukan pada titik
pemakaian melalui helper `SettingsSecretEncryption`. Jangan menambahkan
dekripsi global Prisma atau pada serializer respons.

## Konfigurasi Kunci

`SETTINGS_ENCRYPTION_KEY` wajib berasal dari secret manager deployment, bukan
dari database, repository, frontend, atau `VITE_*`. Nilainya adalah base64 dari
tepat 32 byte acak. Versi awal dapat menggunakan:

```text
SETTINGS_ENCRYPTION_KEY=<base64-32-byte-random-key>
SETTINGS_ENCRYPTION_KEY_VERSION=1
```

Gunakan nilai placeholder tersebut hanya sebagai dokumentasi. Simpan salinan
kunci pada penyimpanan terpisah dari backup database dan catat pemiliknya.
Kehilangan kunci membuat ciphertext tidak dapat dipulihkan.

## Sebelum Cutover

1. Pastikan aplikasi yang akan aktif adalah versi yang menulis ciphertext dan
   mengembalikan flag, bukan token tersimpan.
2. Sediakan kunci dan versi pada environment backend melalui secret manager.
3. Buat backup database terenkripsi dan uji restore-nya. Pisahkan backup kunci
   dari backup database.
4. Hentikan atau blokir sementara penulisan Pengaturan Umum agar proses migrasi
   tidak berlomba dengan update token dari aplikasi.
5. Jalankan dry-run pada target yang benar:

   ```text
   cd Backend
   npm run settings:secrets:migrate -- --dry-run
   ```

   Output hanya boleh berisi hitungan baris/field dan kategori masalah. Jangan
   menambahkan dump nilai token, ciphertext, kunci, atau connection string ke
   command maupun log.

6. Hentikan proses bila muncul `malformedFields`, `wrongKeyFields`,
   `conflicts`, atau `failures`. Selidiki record terkait melalui pemeriksaan
   aman tanpa mencetak nilai secret.

## Migrasi

Setelah dry-run bersih:

```text
cd Backend
npm run settings:secrets:migrate
```

Script:

- Memproses record per batch dan hanya menulis field lama yang masih plaintext.
- Melewati ciphertext valid sehingga aman dijalankan ulang.
- Menolak envelope rusak atau versi kunci yang tidak cocok.
- Memakai conditional update berdasarkan nilai kedua kolom saat dibaca untuk
  mencegah overwrite jika record berubah.
- Tidak mengenkripsi ciphertext dua kali dan tidak mengubah nilai kosong.

Setelah apply, jalankan dry-run sekali lagi. Hitungan plaintext harus nol,
ciphertext valid harus mencakup nilai yang sebelumnya terisi, dan tidak boleh
ada masalah. Aktifkan kembali penulisan Pengaturan Umum, lalu lakukan smoke
test:

1. GET Pengaturan Umum tidak memuat token/ciphertext dan menampilkan flag benar.
2. Ganti hanya access token; refresh token lama tetap ada.
3. Simpan pengaturan biasa tanpa input token; kedua nilai tidak berubah.
4. PUT dan PATCH meta tidak memuat token/ciphertext.
5. Login web, refresh sesi, dan dashboard sekolah tetap berfungsi.

## Rollback

Rollback aman adalah menghentikan penulisan, mengembalikan aplikasi ke versi
yang kompatibel dengan ciphertext dan kunci aktif, lalu memulihkan backup
database bila diperlukan. Jangan mengarahkan aplikasi lama yang menulis
plaintext ke database hasil migrasi. Jangan melakukan fallback diam-diam dari
ciphertext ke plaintext. Jika aplikasi lama memang harus dipulihkan, restore
backup sebelum cutover secara bersamaan dengan konfigurasi aplikasinya.

Kehilangan atau salah versi kunci bukan kondisi yang boleh diatasi dengan
menyimpan ciphertext sebagai kredensial.

## Rotasi Kunci

1. Identifikasi semua envelope berdasarkan `SETTINGS_ENCRYPTION_KEY_VERSION`.
2. Dekripsi menggunakan kunci dan versi lama pada lingkungan terisolasi.
3. Enkripsi ulang dengan kunci baru dan versi baru.
4. Jalankan verifikasi round-trip serta conditional update agar perubahan
   bersamaan tidak tertimpa.
5. Aktifkan versi baru setelah semua record terverifikasi.
6. Pensiunkan kunci lama hanya setelah backup, verifikasi, dan periode rollback
   yang disetujui selesai.

Rotasi harus dilakukan sebagai prosedur operasi terpisah. Jangan mencetak
plaintext, ciphertext lengkap, atau material kunci dalam proses tersebut.
