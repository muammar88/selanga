# Pemulihan deployment pertama Flutter builder

Tanggal: 29 November 2026. Rilis aplikasi: `ba1cd883ca5cc78a1503d2030f5984ca496640f7`.

## Penyebab dan tindakan

1. Actions run `46258051992` berhenti dengan `BUILDER_PROVISIONING_REQUIRED`.
   Keystore dan `/etc/selanga/builder.env` sudah tersedia, tetapi Compose lama
   hanya memiliki postgres, backEnd, dan frontEnd. Script
   `scripts/provision-flutter-builder.py` menyiapkan service builder dari template
   repository, shared private volume, metadata publik untuk API, dan mount keystore.
   Password signing tetap di env_file privat builder. JWT mobile dari environment
   image API lama disalin tanpa rotasi. Konfigurasi calon dirender dan dibandingkan
   dengan credential live sebelum mengganti file. Tidak ada container yang dimulai
   oleh langkah provisioning ini.
2. Rerun Actions kemudian berhenti sebelum menghentikan backend karena disk tersisa
   7,5 GiB setelah image rilis diunduh, di bawah batas 8 GiB. Image lama
   `muammar88/baitulmal_server:1.0.0` dihapus setelah memverifikasi tidak ada container
   yang mereferensikannya dan versi lebih baru masih tersimpan. Ruang kembali 9,4 GiB.
   Image validasi keystore lama juga sudah dihapus sebelumnya setelah pemeriksaan
   bahwa tidak dipakai container. Semua image aplikasi aktif dan rollback Selanga dipertahankan.
3. Tahap deployment dijalankan langsung menggunakan script dan source navigasi dari
   git commit rilis yang sama, checksum paket diverifikasi, dan image yang sudah
   dipublikasikan digunakan kembali. Backup DB/storage dibuat; tiga pending migration
   diterapkan; sinkronisasi navigasi berhasil. Backend/frontend aktif pada rilis ba1cd88.
4. Pemeriksaan akhir menemukan worker restart: Prisma Client dibuat untuk OpenSSL 1.1
   karena tahap worker-build tidak memasang openssl sebelum generate. Runtime Bookworm
   memerlukan OpenSSL 3. Health check pgrep semata memberi hasil positif saat bootstrap
   masih berulang kali gagal tersambung ke DB.

## Perbaikan runtime dan source

Runtime produksi diperbaiki dengan image turunan lokal
`muammar88/selanga-flutter-builder:ba1cd88-openssl3-runtimefix`.
Engine `libquery_engine-debian-openssl-3.0.x.so.node` diambil dari API rilis yang sama,
setelah memverifikasi kedua image memakai Prisma 6.19.2. Tidak ada perubahan schema,
credential, signer, atau kode aplikasi pada image turunan. Seluruh SDK tetap memakai
layer lama; tidak ada rebuild SDK atau APK. Query `SELECT 1` dengan engine tersebut
lulus dalam container terpisah sebelum hanya service builder direcreate.

Image ID runtime yang aktif:
`sha256:519eb84b851cd21bb925f4083d4805e9559537c5dc1143d6d12f915ea51a984d`.
Image turunan ini hanya tersedia lokal di server saat pencatatan, belum dipush registry.
State builder-current dan override Compose mencatat image tersebut secara eksplisit;
label source aplikasi tetap ba1cd88, dengan label tambahan runtime-repair.

Perbaikan source workspace:

- Flutter_builder/Dockerfile memasang openssl di worker-build sebelum prisma generate.
- Health check Compose memerlukan proses worker dan koneksi Prisma yang benar-benar lulus.
- Script deploy/verify memerlukan status healthy sebelum menganggap builder terverifikasi.
- 9 tes konfigurasi, 34 tes workflow, dan 8 tes provisioning lulus; sintaks Bash lulus.

## Bukti dan batas kesimpulan

- Worker berjalan sebagai UID/GID 10001, healthy, restart_count 0, log connected to DB,
  tanpa log retry koneksi pada container hasil perbaikan.
- Shared storage writable bagi worker dan keystore terbaca.
- HTTPS publik selanga.com dan demo.selanga.com: root 200 HTML; profil tanpa sesi
  melalui /api/mobile/.../profil 401 JSON.
- Semua 17 migration tercatat applied; container PostgreSQL tidak direcreate.
- Tidak ada job APK nyata yang dijalankan untuk verifikasi pemulihan ini.
- Run Actions tetap merah karena percobaan CI berhenti pada disk. Pemulihan akhir
  dilakukan langsung dengan image rilis yang sama, bukan lewat build CI ketiga.
- Wrapper PowerShell SSH memberi exit 127 akibat newline CR tambahan setelah seluruh
  marker release selesai; hasil layanan diverifikasi lagi melalui inspeksi dan HTTPS.
- Perubahan source perbaikan ini belum dipush pada saat pencatatan; jangan menganggap
  image builder ba1cd88 asli sudah mengandung engine yang benar.

Backup server:

- Provisioning: `.selanga-releases/builder-provision-20261129T120128969894Z`.
- DB/storage: `.selanga-releases/backend-ba1cd883ca5cc78a1503d2030f5984ca496640f7/attempt.iYl3ff`.
- Runtime/Compose/state worker: `.selanga-releases/builder-openssl-repair-20261129T123257`.

Seluruh path relatif di atas berada di `/home/outletpulsa/selanga`. Backup berisi
konfigurasi privat dan data produksi: tetap di server dengan akses root; jangan commit.
