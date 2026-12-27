# Issue 083 — Migrasi Selanga dari outletpulsa ke server pulsa

Tanggal: 14 Desember 2026.
Status: **RENCANA — TARGET terisolasi dan dedicated Cloudflare Tunnel sudah siap;
cutover menunggu jadwal maintenance, batas rollback, retensi, dan akun uji tulis**.
Area: deployment, PostgreSQL, storage, domain/TLS, Flutter builder, CI/CD, backup.
Repository: `D:\PROJECT\Selanga`.

## 1. Tujuan dan batas otorisasi

Pindahkan layanan Selanga dari server outletpulsa ke server pulsa dengan data,
domain, akun, sesi yang masih valid, file pengguna, dan identitas penandatangan APK
tetap terjaga. Layanan lain pada kedua server harus tetap berfungsi.

Pengguna saat ini meminta diskusi dan pembuatan issue saja. Issue ini bukan izin
menjalankan migrasi, mengubah server/DNS/secret CI, menghentikan layanan, atau
menghapus data. Ketika pengguna kemudian meminta pelaksanaan, gunakan otorisasi
sesi tersebut; jangan meminta ulang izin yang sudah jelas diberikan.

Rencana cakupan adalah seluruh runtime Selanga, termasuk database dan file.
Konfirmasi cakupan material ini bersama identitas tujuan sebelum pelaksanaan.
Jangan menganggap nama `server pulsa` pasti menunjuk alias SSH `serverpulsa`.

## 2. Cara mengerjakan bagi AI pelaksana

1. Kerjakan tahap A sampai L secara berurutan. Jangan melompati syarat kelulusan.
2. Baca instruksi repository, `git status`, file acuan, dan kondisi aktual sebelum
   mengubah apa pun. Jangan membuang perubahan pengguna atau memakai `git add .`.
3. Pisahkan fakta repository, bukti inspeksi server, dan asumsi. Catatan lama
   bukan bukti bahwa production sekarang masih sama.
4. Tulis setiap command operasional dengan label lokasi: **LOCAL**, **SOURCE**
   (outletpulsa), atau **TARGET** (server pulsa). Jangan memakai terminal tanpa
   memastikan hostname dan target direktori terlebih dahulu.
5. Siapkan runbook konkret dari hasil inventaris. Jangan mengeksekusi placeholder
   seperti `<TARGET_IP>` atau menebak nama volume, database, username, dan path.
6. Untuk tiap langkah catat waktu, tindakan, exit code, hasil yang diharapkan,
   hasil aktual, dan lokasi bukti. Jika gagal, hentikan tahap yang bergantung padanya.
7. Jangan mencetak password, `.env`, connection string, token, private key,
   keystore, atau hasil `docker inspect` penuh ke issue/log. Tampilkan hanya
   field aman atau status keberadaan/kecocokan. Backup sensitif disimpan privat.
8. Jangan melakukan upgrade aplikasi, PostgreSQL, migrasi schema baru, reset DB,
   seed ulang, rotasi kunci, atau rebuild APK sebagai efek samping perpindahan host.
9. Gunakan image production yang sama berdasarkan digest. Jika perubahan script
   diperlukan, kerjakan pada pemiliknya dan uji bagian terkait saja.
10. Bila akses tidak tersedia, catat blocker spesifik. Jangan menandai selesai
    berdasarkan rencana atau output yang belum benar-benar didapat.

## 3. Fakta repository dan referensi wajib

Fakta di bawah berasal dari file lokal saat issue dibuat, bukan inspeksi server.

| Referensi | Hal yang harus dibaca/diperhatikan |
| --- | --- |
| `.github/workflows/main.yml` | CI deploy lewat `IP_SERVER_DATABASE_MACHINE`, `SSH_USER_DATABASE_MACHINE`, `SSH_PRIVATE_KEY_DATABASE_MACHINE`; menemukan Compose dari container frontend existing |
| `scripts/deploy-backend-production.sh` | Deploy ke instalasi existing, backup, lock, mount privat, builder, dan migrasi; bukan otomatis alat bootstrap host kosong |
| `scripts/production-preflight.sh` | Default `/home/outletpulsa/selanga`; sebagian pemeriksaan masih memakai path lama; batas default kapasitas bukan ukuran kebutuhan migrasi |
| `scripts/verify-production.sh` | Path lama dan asumsi revision image perlu ditinjau sebelum dipakai di tujuan |
| `scripts/provision-flutter-builder.py` | Pola provision builder existing; baca prasyarat dan efek samping sebelum menjalankan |
| `scripts/nginx/selanga-api.conf` | Kontrak reverse proxy API same-origin |
| `scripts/install-selanga-api-proxy.py` | Installer khusus vhost outletpulsa; jangan jalankan mentah pada host baru |
| `Docs/Deployment/same-origin-api.md` | `/api` di domain sekolah/platform, kompatibilitas `api.selanga.com` untuk klien lama |
| `Docs/Operations/009-settings-secret-encryption.md` | Kunci enkripsi harus tetap tersedia untuk membaca ciphertext |
| `Docs/Operations/011-ppdb-private-files.md` | Penyimpanan dan akses berkas privat PPDB |
| Issue 074, 078, 080, 082 di `Docs/Issues` | Pemisahan builder, integrasi production, alur CI, dan form Build APK |
| `docker-compose.yml` | Referensi source; jangan menganggap identik dengan Compose production |

Nama yang ditemukan pada script: `selanga_backend`, `selanga_frontend`,
`selanga_postgres`, `selanga_flutter_builder`; service backend `backEnd`.
Mount penting: `/app/uploads`, `/app/private-uploads`, `/app/private-storage`.
Semua harus dicocokkan dengan runtime saat pelaksanaan.

Domain terdokumentasi: `selanga.com`, `www.selanga.com`, `demo.selanga.com`,
`api.selanga.com`. Daftar ini belum membuktikan seluruh domain tenant sudah tercakup.

## 4. Invariant: kondisi yang tidak boleh dilanggar

- Hanya satu database production yang menerima penulisan aplikasi pada satu waktu.
- Backup final database dan file berasal dari periode penulisan sudah dihentikan.
- Tidak ada request, worker, cron, callback, atau deploy otomatis menulis ke sumber
  sesudah backup final sampai keputusan rollback atau migrasi selesai.
- Tidak ada kehilangan transaksi setelah target dibuka. Rollback setelah ada
  penulisan baru wajib membawa data terbaru kembali, bukan restore backup lama.
- UUID/ID tenant, data relasi, sequence, dan riwayat migrasi tetap konsisten.
- Kunci enkripsi dan versinya, JWT secret, keystore, alias, password signer, serta
  fingerprint sertifikat penandatangan tetap sesuai production lama.
- File privat tetap privat; database dan builder tidak dibuka ke internet.
- Aplikasi lain di server pulsa tidak diganti port, volume, database, atau vhost-nya.

## 5. Tahap A — tetapkan identitas, scope, dan kriteria berhenti

1. Setelah pelaksanaan diotorisasi, identifikasi koneksi sumber/tujuan dari sumber
   konfigurasi yang sah. Verifikasi hostname, IP, user, port SSH, dan host key
   melalui jalur tepercaya. Jangan menonaktifkan pengecekan host key.
2. Pastikan sumber dan tujuan benar-benar host berbeda. Catat pemilik akses DNS,
   registry image, GitHub Actions, TLS, dan backup.
3. Isi tabel parameter berikut di evidence privat/nonrahasia sesuai jenis datanya.
4. Sepakati jendela maintenance, durasi downtime maksimum, target kehilangan data
   **0 transaksi yang sudah diterima**, batas waktu keputusan rollback, dan masa
   retensi server/backup lama. Jangan menetapkan jam atau retensi seolah disetujui.
5. Tentukan akun/tenant uji yang sah dan apakah uji tulis serta satu job APK nyata
   diizinkan. Uji yang mengirim pesan/tagihan eksternal harus dikendalikan.

| Parameter | Nilai awal |
| --- | --- |
| SOURCE SSH / IP / host key terverifikasi | `outletpulsa@103.186.1.114:2222`; hostname `outletpulsa`; ED25519 `SHA256:eMv0dmI+dRbiTx5kE2w+uhgBE8UYcKS6ShzHazgILdM` |
| TARGET SSH / IP / host key terverifikasi | `serverpulsa@103.55.37.12:2222`; hostname `ServerPulsa`; ED25519 `SHA256:RwnQz8KLZhkZxiP14Slt4GBdiHorftVJypmLiTPxmo4`; dikonfirmasi pemilik |
| SOURCE_BASE / TARGET_BASE | SOURCE `/home/outletpulsa/selanga`; TARGET `/home/serverpulsa/host/selanga` |
| Compose project, file utama, seluruh override aktif | BELUM DIISI |
| Database, role, versi major PostgreSQL, extension | SOURCE `selanga_db` 14 MB, PostgreSQL 15.18, satu role aplikasi `postgres`, extension `plpgsql`; rincian di evidence |
| Digest backend/frontend/builder/database | SOURCE revision `e67f623c823a899d1d54798701918fe12602375e`; image ID `7a8b1b1e962e`, `1302be928f47`, `30b561cb210c`; database `c2ca90969ca2` |
| Seluruh mount dan lokasi keystore | SOURCE uploads bind, private uploads bind, private build volume, cache/home volume, dan keystore read-only; rincian di evidence |
| Domain, record A/AAAA/CNAME, TTL, proxy/CDN | keempat domain masih A langsung ke `103.186.1.114`; tidak ada AAAA; TLS SOURCE valid sampai 23 Januari 2027 |
| Waktu maintenance dan batas rollback | BELUM DIISI |
| Retensi, lokasi backup privat, penanggung jawab | BELUM DIISI |

**Lulus A:** identitas dan scope tidak ambigu; keputusan material tersedia.
Jika belum, lanjutkan dokumentasi yang tidak bergantung pada jawaban saja.

## 6. Tahap B — inventaris sumber dan kapasitas tujuan

1. SOURCE: catat container/service aktif, Compose project, label working directory,
   file override, image digest/revision, health check, restart policy, network,
   port binding, dan batas resource. Jangan menampilkan environment lengkap.
2. SOURCE: petakan setiap mount backend, frontend, database, builder, dan keystore:
   tipe bind/named volume, sumber absolut, tujuan container, read/write, UID/GID.
   Cari data penting di writable layer container yang belum memiliki mount.
3. SOURCE: ukur database, uploads, private uploads, private storage, artefak APK,
   log build, dan workspace. Bedakan cache yang dapat dibuat ulang dari data wajib.
4. SOURCE: inventaris role/grant/extension DB, schema, sequence, large object jika
   ada, riwayat Prisma, jumlah tabel/baris, serta job QUEUED/RUNNING.
5. SOURCE: inventaris cron/timer, worker, callback/webhook, broker/broadcast,
   backup terjadwal, SMTP/provider eksternal, allowlist IP, serta renewal TLS.
6. SOURCE: ambil daftar domain dari Site aktif dan Nginx; cocokkan dengan DNS dan
   sertifikat. Cari domain API tertanam pada APK lama dan integrasi eksternal.
7. TARGET: periksa OS/arsitektur, Docker/Compose, Nginx, PostgreSQL compatibility,
   RAM/CPU/disk/inode, firewall, sinkronisasi waktu, serta aplikasi yang sudah ada.
8. TARGET: hitung ruang untuk data hasil restore + dump/archive + image + ruang
   sementara + kebutuhan build APK + margin pertumbuhan. Jangan hanya menerima
   batas default 8 GiB disk / 2 GiB RAM pada script sebagai bukti kapasitas cukup.
9. TARGET: petakan konflik port dan nama container/network/volume. Pilih port
   loopback Selanga yang bebas dan perbarui upstream khusus Selanga bila perlu.
10. Rekam baseline health aplikasi lain agar dapat dibandingkan sesudah migrasi.

**Lulus B:** manifest sumber lengkap, kapasitas memadai, dan tidak ada konflik yang
belum diselesaikan. Jangan mengubah service lain untuk memaksakan Selanga masuk.

## 7. Tahap C — siapkan runbook dan cegah deployment bersamaan

1. Tulis `Docs/Issues/083-evidence/runbook.md` berisi command pasti berdasarkan
   manifest, lokasi eksekusi, precondition, hasil sukses, dan tindakan saat gagal.
   Simpan nilai secret di penyimpanan privat, bukan file evidence repository.
2. Tandai perintah existing yang mengasumsikan host lama atau container existing.
   Perbaiki path hardcoded di layer script yang tepat bila dibutuhkan; jangan
   membuat symlink menuju data aplikasi lain agar script lama terlihat cocok.
3. Tentukan bootstrap target secara eksplisit. Jangan menjalankan workflow deploy
   pada host kosong karena workflow mencari container/frontend existing.
4. Catat status awal workflow, hentikan sementara jalur deploy Selanga sesuai
   otorisasi, dan tunggu run aktif selesai. Pastikan tidak ada deploy manual lain.
   Jangan menonaktifkan CI milik aplikasi lain pada server yang sama.
5. Persiapkan lock maintenance/migrasi yang juga dihormati operator dan pipeline.
   Jika lock deploy hanya lokal satu host, lock itu tidak melindungi kedua host;
   blokir pemicu deploy selama perpindahan dan dokumentasikan pemulihannya.
6. Bila menurunkan TTL DNS, lakukan cukup awal hingga TTL sebelumnya berlalu.
   Catat record awal dan TTL asli untuk pemulihan. Jangan memindahkan trafik dulu.

**Lulus C:** command dapat ditinjau tanpa tebakan dan tidak ada deploy bersamaan.

## 8. Tahap D — siapkan tujuan terisolasi

1. TARGET: buat direktori/volume khusus Selanga, permission yang tepat, network
   aplikasi, serta Compose berdasarkan runtime sumber dan pemetaan target.
2. Pull image berdasarkan digest yang dicatat; verifikasi arsitektur dan identitas.
   Jangan mengambil `latest` atau membangun versi source baru tanpa kebutuhan.
3. Pindahkan konfigurasi rahasia melalui kanal terenkripsi. Pertahankan kunci
   enkripsi beserta versi, seluruh secret JWT, dan material signer. Connection
   string boleh menyesuaikan host DB tujuan; nilai sensitif tidak ditulis di issue.
4. Pastikan tujuan DB tidak menunjuk ke production sumber. Pakai database/volume
   tujuan khusus yang sudah diverifikasi kosong sebelum restore awal.
5. Pasang PostgreSQL dengan major version dan extension yang kompatibel. Siapkan
   role/grant yang diperlukan secara privat; jangan menyalin semua role host shared
   tanpa meninjau dampaknya pada aplikasi lain.
6. Siapkan vhost khusus Selanga dan seluruh tenant, TLS valid, proxy `/api/` yang
   menghapus prefix, serta API lama. Jangan menyalin seluruh vhost outletpulsa
   yang mungkin juga melayani aplikasi lain. Jalankan `nginx -t` sebelum reload.
7. Pastikan mekanisme penerbitan/renewal TLS bekerja sebelum DNS beralih, misalnya
   validasi DNS atau pemindahan material sertifikat secara aman sesuai pengelolaan
   existing. Jangan menggunakan `curl -k` untuk meluluskan tes TLS.
8. Target belum boleh menerima trafik publik, menjalankan worker/cron, atau
   mengirim callback/pesan produksi. Batasi akses pengujian; backend yang otomatis
   menjalankan tugas latar juga harus dinonaktifkan/diisolasi efek sampingnya.

**Lulus D:** layanan tujuan terisolasi, konfigurasi siap, DB serta signer benar,
tanpa mengganggu layanan lain atau memulai penulisan production kedua.

## 9. Tahap E — backup awal dan latihan restore

1. SOURCE: buat dump PostgreSQL format custom dengan tool versi kompatibel.
   Catat waktu dan exit code; dump harus tidak kosong. Backup role/grant yang
   diperlukan secara terpisah dan privat. Jangan menyalin direktori DB yang aktif.
2. SOURCE: salin seluruh storage persisten dan material konfigurasi yang diperlukan
   melalui kanal terenkripsi. Pertahankan permission/ownership yang dibutuhkan.
   Backup kunci enkripsi secara aman terpisah dari backup DB.
3. Buat manifest checksum, jumlah file, ukuran, dan daftar mount. Jangan taruh nama
   berkas yang mengandung data pribadi pada laporan publik.
4. TARGET: verifikasi checksum transfer; periksa daftar isi dump/archive. Daftar isi
   yang berhasil dibaca bukan bukti restore berhasil: lakukan restore nyata.
5. Restore ke database latihan terisolasi, dengan kegagalan SQL menghentikan proses.
   Verifikasi role/grant/extension, tabel, constraint, sequence, history Prisma,
   serta akses aplikasi ke hasil restore.
6. Pulihkan file dan validasi jalur, ownership, file terbaca, serta proteksi file
   privat. Cocokkan fingerprint signer tanpa mengungkap private key/password.
7. Rekam durasi dump, transfer, restore, verifikasi. Gunakan hasil ini untuk menilai
   apakah jendela downtime cukup. Jika tidak cukup, revisi rencana sebelum cutover.
8. Backup awal saat aplikasi masih menulis bukan pasangan DB/file final yang
   konsisten. Gunakan untuk latihan saja; ulangi backup final pada tahap G.

**Lulus E:** restore nyata berhasil, backup dapat dipakai, perkiraan downtime layak.

## 10. Tahap F — uji target sebelum DNS dialihkan

1. Gunakan override resolusi lokal, misalnya `curl --resolve`, dengan hostname
   production tetap dipakai untuk Host/SNI. Trafik publik masih ke SOURCE.
2. Uji setiap domain: TLS valid, halaman utama dan asset JS/CSS berhasil, refresh
   route SPA tidak 404, `/api` dan `/api/` mengikuti kontrak existing.
3. Uji profil tanpa sesi menghasilkan 401 JSON dari backend, bukan HTML frontend.
   Respons 401 ini hanya membuktikan routing/auth guard, bukan seluruh fitur sehat.
4. Dengan akses sah, uji login/refresh, dashboard admin/sekolah, isolasi tenant,
   daftar siswa/pegawai, presensi, laporan, media publik, dan akses file privat.
5. Uji API legacy yang digunakan APK lama. Jangan meminta semua pengguna memasang
   APK baru hanya karena IP server berubah bila hostname existing tetap tersedia.
6. Uji form Build APK/config/history dan unduhan artefak existing; worker tetap
   dibatasi agar tidak mengambil job production hasil salinan.
7. Periksa error log yang sudah disanitasi dan baseline layanan lain pada TARGET.
   Hapus/isolasi data latihan agar tidak tercampur dengan restore final.

**Lulus F:** matriks uji lolos atau kekurangan diperbaiki sebelum maintenance.
Tanpa akun uji, tulis verifikasi fungsional sebagai belum selesai.

## 11. Tahap G — maintenance dan backup final konsisten

1. Pastikan otorisasi cutover, jadwal, personel akses, restore teruji, dan batas
   rollback masih berlaku. Pastikan CI tetap diblokir dan tidak ada run aktif.
2. SOURCE: blokir penerimaan job APK baru, tunggu job berjalan selesai dan antrean
   kosong. Jika tidak bisa selesai dalam waktu tersedia, tunda cutover; jangan
   mengubah status job di DB atau membunuh proses secara sembarang.
3. Aktifkan maintenance untuk seluruh jalur tulis: web, mobile/API legacy,
   callback, akses langsung port backend, dan domain tenant. Halaman maintenance
   saja tidak cukup jika API masih menerima POST/PUT/PATCH/DELETE.
4. Hentikan backend/worker/cron penulis sesuai manifest. Jangan menghentikan
   PostgreSQL sebelum logical dump. Pastikan writer eksternal juga diblokir.
5. Verifikasi tidak ada request tulis/job/transaksi aktif yang belum selesai.
   Catat waktu freeze dan boundary transaksi terakhir yang aman. Jangan lanjut
   jika masih ada koneksi penulis yang tidak diketahui.
6. Ambil dump final dan snapshot/salinan final seluruh storage setelah freeze.
   Catat baseline jumlah baris per tabel, history Prisma, sequence, jumlah file,
   ukuran, checksum, serta image/config yang menyertai backup.
7. Transfer dan cek checksum di TARGET. Jika memakai sinkronisasi incremental,
   pastikan file yang sudah dihapus di sumber tidak tertinggal di tujuan. Gunakan
   direktori final kosong atau review dry-run penghapusan pada path khusus Selanga.
8. Bila backup/transfer gagal, jangan membuka target. Pilih memperbaiki dalam batas
   waktu atau memulihkan SOURCE sesuai tahap K sebelum ada penulisan target.

**Lulus G:** sumber tetap tidak menerima penulisan, backup final lengkap dan cocok.

## 12. Tahap H — restore final dan pemeriksaan sebelum buka trafik

1. TARGET: hentikan seluruh proses yang dapat menulis; verifikasi host, DB, volume,
   serta path Selanga sebelum mengganti data latihan. Backup jika tujuan ternyata
   berisi data yang bukan hasil latihan; berhenti dan selidiki.
2. Restore dump final ke DB tujuan bersih yang khusus Selanga. Gunakan mode
   berhenti saat error; jangan menganggap exit sukses bila sebagian restore gagal.
3. Pulihkan semua storage final, keystore, secret, permission, dan ownership.
   Backend dan builder harus merujuk private storage yang sama sesuai desain.
4. Sebelum aplikasi aktif, bandingkan jumlah baris seluruh tabel, schema/migration
   history, constraint, sequence, checksum file, dan ukuran dengan baseline G.
   Cocokkan nilai sequence secara baca-saja; jangan memanggil `nextval` untuk tes.
5. Pastikan tidak ada migration/seed startup yang mengubah dataset secara tidak
   sengaja. Pakai release sama dan jangan menjalankan `resetdb.ps1`, `db push`,
   `migrate reset`, atau seed general-purpose di production.
6. Jalankan backend/frontend dengan trafik terbatas; worker/cron tetap berhenti.
   Ulangi routing, TLS, login, file, dan API legacy. Catat perubahan data yang
   memang timbul dari login/test; jangan membandingkan hitungan setelah uji tulis
   seolah masih baseline murni.
7. Pastikan tidak ada credential atau DB URL yang masih menunjuk SOURCE dan tidak
   ada job pengujian yang memicu aksi eksternal tanpa sengaja.

**Lulus H:** data final terverifikasi dan target siap dibuka. Selisih tak terjelaskan
atau key/signer mismatch adalah alasan menghentikan cutover.

## 13. Tahap I — alihkan trafik dan hidupkan satu production

1. Terapkan strategi propagasi yang sudah ditulis di runbook: SOURCE tetap
   maintenance, atau proxy khusus Selanga ke TARGET. Jika proxy dipilih, uji TLS,
   Host, header forward, dan cegah loop; jangan mengubah vhost aplikasi lain.
2. Ubah record DNS/LB yang relevan untuk seluruh domain, termasuk AAAA/CNAME,
   domain tenant dan API lama. Jangan hanya mengganti A record domain utama.
3. Verifikasi resolusi authoritative dan beberapa resolver, lalu akses HTTPS nyata
   dari luar kedua host. Identifikasi bahwa request benar-benar mencapai TARGET.
4. Buka penulisan TARGET satu kali setelah gate H lulus. Catat waktu ini: mulai
   titik tersebut rollback wajib memperhitungkan transaksi target yang baru.
5. Aktifkan worker/cron hanya di TARGET. Pastikan worker sumber tidak restart lewat
   restart policy, reboot, supervisor, atau deploy otomatis.
6. Uji alur tulis yang diizinkan pada tenant uji, misalnya perubahan reversibel
   yang disepakati; buktikan tersimpan di DB target dan tidak berubah di DB sumber.
   Jangan menghapus audit trail atau mengutak-atik transaksi pembayaran untuk tes.
7. Bila satu build APK diizinkan, jalankan satu job terkontrol, cek hasil dan
   fingerprint signer cocok dengan aplikasi existing. Jika tidak, laporkan batas
   bukti builder (health/config/storage), tanpa mengklaim build end-to-end lulus.
8. Pantau error rate, latensi, login, DB connection, disk, RAM, antrean builder,
   dan layanan lain. Tentukan angka ambang dari baseline sebelum cutover.

**Lulus I:** target melayani production, sumber tidak menulis, klien web/mobile
dan tenant tetap dapat mengakses layanan tanpa kehilangan data.

## 14. Tahap J — pindahkan jalur deploy dan operasi rutin

1. TARGET harus sudah memiliki container, label Compose, mount, dan release
   metadata yang dibutuhkan workflow. Verifikasi dahulu sebelum mengubah secret CI.
2. Siapkan SSH user/key dan sudo terbatas sesuai pola existing; verifikasi akses
   registry. Jangan menyalin akses root luas yang tidak diperlukan.
3. Perbarui tujuan CI Selanga melalui secret management: host/user/key dan port
   bila diperlukan. Tinjau scope secret agar repository/aplikasi lain tidak terdampak.
4. Pastikan semua script deployment/verification memakai base path tujuan yang
   benar. Verifikasi per-image digest/revision aktual; builder yang tidak dibangun
   pada release terbaru tidak otomatis memiliki SHA sama dengan frontend.
5. Validasi script yang diubah memakai tes deployment existing yang relevan.
   Jangan menjalankan deploy lama tanpa membaca efek migrate/seed di dalamnya.
6. Aktifkan kembali CI setelah target dan secret tervalidasi. Catat bukti koneksi
   dan target deploy. Deploy nyata berikutnya mengikuti otorisasi rilis, tidak
   dipicu hanya untuk membuktikan nama secret sudah berubah.
7. Pasang backup terjadwal, monitoring, log rotation, firewall, dan TLS renewal di
   TARGET. Buktikan satu backup target dapat direstore secara terisolasi.
8. Nonaktifkan schedule sumber yang dapat menulis/mendeploy. Pertahankan salinan
   sumber dan backup sesuai retensi; jangan hapus untuk menghemat disk sekarang.

**Lulus J:** operasional berikutnya menuju target dan tidak menghidupkan sumber.

## 15. Tahap K — rollback tanpa kehilangan transaksi

Pemicu: restore tidak valid, checksum/data berbeda, secret/signer tidak cocok,
fungsi penting gagal, dampak ke aplikasi lain, atau batas downtime terlampaui.

### K1. TARGET belum menerima penulisan apa pun

1. Pastikan target tetap tertutup; hentikan backend/worker target.
2. Pastikan SOURCE masih memiliki dataset final yang utuh dan tidak berubah.
3. Pulihkan routing/DNS awal bila sudah berubah. Selama cache DNS masih menuju
   target, target tetap maintenance atau proxy aman ke sumber; jangan aktifkan
   aplikasi target sebagai penulis kedua.
4. Nyalakan penulis sumber, uji health/login/file, lalu buka maintenance sumber.
5. Pulihkan konfigurasi CI ke sumber hanya setelah target deploy terverifikasi.
   Catat alasan gagal dan status; jangan hapus backup hasil percobaan.

### K2. TARGET sudah menerima login/uji tulis/transaksi baru

1. Jangan langsung mengalihkan DNS ke DB lama: itu dapat menghilangkan transaksi.
2. Bekukan seluruh penulisan di TARGET dan SOURCE; drain job dan transaksi aktif.
3. Backup database dan seluruh storage target yang terbaru sebagai satu pasangan
   konsisten; verifikasi checksum serta kemampuan restore.
4. Siapkan reverse restore target-ke-sumber ke storage/DB khusus yang kompatibel.
   Backup sumber sebelum mengganti data; verifikasi semua tujuan command.
5. Restore dan verifikasi data terbaru, key, signer, file, dan sequence di SOURCE
   dengan prosedur yang sama seperti H. Target harus tetap tidak menulis.
6. Alihkan trafik ke SOURCE, buka penulisan di SOURCE saja, pulihkan CI, dan uji.
7. Jika target tidak dapat dibaca untuk mengambil transaksi baru, tetap maintenance
   dan laporkan insiden. Keputusan menerima kehilangan data membutuhkan keputusan
   eksplisit pemilik; jangan menganggap backup sebelum cutover sudah cukup.

Rollback tidak berarti menghapus target, menjalankan `docker compose down -v`,
atau restore paksa ke database shared. Jangan merge dua database yang sempat
menulis bersamaan secara otomatis; itu insiden rekonsiliasi data terpisah.

## 16. Tahap L — observasi, penutupan, dan bukti

1. Observasi sepanjang periode yang disepakati pada A, termasuk setidaknya siklus
   tugas terjadwal yang relevan. Catat metrik terhadap baseline, bukan hanya 200 OK.
2. Pastikan semua domain sudah beralih, tidak ada writer/deploy di SOURCE, dan
   backup/monitoring/renewal target siap. Kembalikan TTL ke nilai operasi yang tepat.
3. Simpan evidence tersanitasi di `Docs/Issues/083-evidence/`: inventaris, runbook,
   manifest tanpa rahasia, hasil restore, matriks tes, timeline, status CI, dan
   keputusan rollback. Jangan commit dump, archive data, keystore, atau `.env`.
4. Update status issue berdasarkan kenyataan: RENCANA, SIAP CUTOVER, MIGRASI DALAM
   OBSERVASI, SELESAI, atau ROLLBACK. Bedakan tes lokal, target terisolasi, dan publik.
5. Penghapusan data/container/volume sumber dilakukan sebagai langkah terpisah
   setelah masa retensi dan otorisasi penghapusan tersedia. Jangan menjadikan
   penghapusan server lama syarat agar migrasi dinyatakan berhasil.

## 17. Acceptance criteria

- [ ] Identitas sumber/tujuan dan seluruh scope terverifikasi.
- [ ] Inventaris domain, runtime, secret references, storage, dan writer lengkap.
- [ ] Kapasitas target cukup dan baseline aplikasi lain tetap sehat.
- [ ] Runbook konkret, freeze CI, maintenance, serta rollback siap.
- [ ] Image kompatibel dan kunci enkripsi/JWT/signer tetap terjaga.
- [ ] Backup awal telah benar-benar direstore dan durasinya diukur.
- [ ] Backup final DB/file dibuat setelah seluruh penulisan dibekukan.
- [ ] Restore final, jumlah baris, sequence, history, dan checksum terverifikasi.
- [ ] Domain utama, seluruh tenant, HTTPS, `/api`, dan API legacy bekerja.
- [ ] Login, isolasi tenant, file publik/privat, dan alur penting lulus.
- [ ] Hanya TARGET menerima penulisan; SOURCE aman selama propagasi DNS.
- [ ] Builder/storage/signer terverifikasi; status uji APK nyata dinyatakan jujur.
- [ ] CI, backup, monitoring, dan TLS renewal mengarah ke tujuan yang benar.
- [ ] Masa observasi selesai dan tidak ada transaksi yang diketahui hilang.
- [ ] Bukti tersanitasi lengkap; retensi sumber dan batas verifikasi dicatat.

## 18. Format laporan akhir pelaksana

Tuliskan: status aktual; identitas host nonrahasia; waktu freeze/buka trafik;
durasi downtime; digest release; lokasi backup privat tanpa secret; hasil restore
dan rekonsiliasi; hasil uji per domain/fitur; kondisi layanan lain; status CI dan
backup rutin; apakah rollback diperlukan; sisa blocker dan akhir masa retensi.

Pada pembuatan issue ini hanya dilakukan pemeriksaan file lokal dan penulisan
dokumen. Tidak dilakukan koneksi/inspeksi server, migrasi, perubahan DNS, deploy,
commit, push, atau pembuatan job APK.
