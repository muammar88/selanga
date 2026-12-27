# Issue 086 — Instal Portainer CE di serverpulsa dengan akses melalui SSH tunnel

Tanggal: 15 Desember 2026.
Status: **PARTIAL/BLOCKED — Portainer CE 2.45.5 terpasang dan dapat diakses
melalui SSH tunnel; initial administrator dan verifikasi koneksi Docker UI
menunggu operator membuat akun melalui UI**.
Bukti pelaksanaan: [`086-evidence/verification.md`](086-evidence/verification.md).
Area: operasional Docker, monitoring container, akses administrator, backup.
Target: `serverpulsa@103.55.37.12:2222`, hostname `ServerPulsa`.
Repository dokumentasi: `D:\PROJECT\Selanga`.

## 1. Tujuan dan batas otorisasi

Pasang Portainer Community Edition untuk melihat dan mengelola Docker standalone
di serverpulsa. Operator dapat melihat container, log, resource, image, network,
dan volume aplikasi yang sudah berjalan melalui antarmuka web.

Pengguna saat ini meminta **pembuatan issue**, bukan pelaksanaan instalasi.
Ketika pengguna meminta implementasi, ikuti otorisasi sesi tersebut tanpa meminta
ulang izin untuk langkah rutin yang sudah tercakup.

Rencana awal memakai SSH tunnel dan port HTTPS yang hanya bind ke loopback server.
Pilihan domain belum diberikan pengguna. Karena itu, pemasangan tidak mencakup
DNS, publikasi panel, Cloudflare Tunnel/Access, reverse proxy, atau pembukaan port
panel pada firewall. Akses domain dapat menjadi pekerjaan lanjutan jika diminta.

Portainer bukan pengganti Compose/pipeline existing. Konfigurasi aplikasi tetap
dikelola oleh repository dan mekanisme deployment masing-masing. Instalasi ini
juga tidak mengaktifkan Flutter builder atau menyelesaikan Issue 085.

## 2. Konteks dan fakta awal

Hasil inspeksi pada sesi sebelumnya, bukan jaminan kondisi saat implementasi:

- SSH ke `103.55.37.12` port `2222` berhasil melalui lingkungan terminal pengguna.
  Profil sandbox sebelumnya gagal autentikasi; gunakan escalation tool yang sah
  jika diperlukan, jangan meminta private key/password dikirim ke chat.
- Host menjalankan container Selanga, Dayah Mahyal Ulum, dan Outletpulsa beserta
  database, Redis, gateway, dan tunnel terkait.
- Docker Compose yang teramati: `v5.6.0`. Versi Docker Engine dan arsitektur belum
  dicatat; keduanya wajib diperiksa untuk kompatibilitas Portainer.
- RAM total sekitar 5,8 GiB, tersedia 4,3 GiB; disk kosong sekitar 58 GiB; swap 0.
  Ukur ulang karena kapasitas dapat berubah, khususnya jika builder mulai aktif.
- Daftar container pada inspeksi sebelumnya tidak menunjukkan Portainer. Tetap
  periksa ulang instalasi existing, volume, dan port sebelum membuat yang baru.

Portainer menggunakan Docker socket untuk mengelola host. Akses administrator
Portainer secara praktis memberikan kendali administrator terhadap server.
Mount socket dengan suffix `:ro` bukan cara membuat Docker API menjadi read-only;
jangan mendokumentasikannya sebagai pembatasan operasi container.

## 3. Desain yang dituju

```text
Browser operator: https://localhost:19443
  -> SSH tunnel melalui serverpulsa:2222
  -> server 127.0.0.1:9443
  -> container Portainer CE:9443
  -> Docker socket lokal
```

Port lokal `19443` dan port server `9443` adalah kandidat. Jika bentrok, pilih port
kosong dan catat nilai final pada seluruh command serta runbook.

| Komponen | Rencana |
| --- | --- |
| Edisi | Portainer Community Edition, satu instance |
| Image | `portainer/portainer-ce`, release stabil yang masih didukung dan kompatibel; pin versi serta digest terverifikasi |
| Compose project | `portainer`, setelah memastikan tidak berbenturan |
| Direktori deployment | Kandidat `/home/serverpulsa/host/portainer`, terpisah dari aplikasi lain |
| Persistent data | Volume khusus `portainer_data` dipasang ke `/data`; verifikasi belum digunakan sebelum provisioning |
| Docker endpoint | Socket daemon lokal yang telah diverifikasi; jangan membuka Docker TCP API |
| Publikasi port | Hanya `127.0.0.1:9443:9443` |
| Restart policy | `unless-stopped` |
| Agent/Edge Agent | Tidak dipasang; satu host lokal tidak memerlukannya |
| Port 8000/9000 | Tidak dipublikasikan untuk rancangan ini |
| Network | Network tersendiri; tidak perlu bergabung ke network aplikasi |
| Konfigurasi aplikasi existing | Tetap pada Compose/pipeline masing-masing |

Tidak diperlukan restart Docker daemon, reboot host, atau restart aplikasi untuk
instalasi normal ini. Jika ditemukan kebutuhan di luar itu, jelaskan penyebab dan
dampaknya sebelum memperluas pekerjaan.

## 4. Aturan kerja AI pelaksana

1. Baca instruksi repository, `git status`, dokumen deployment terkait, dan kondisi
   server saat ini. Pertahankan perubahan pengguna yang tidak terkait.
2. Kerjakan tahap A sampai G secara berurutan; catat hasil aktual setiap tahap.
3. Bedakan terminal **LOCAL** dan **SERVER** pada semua command di evidence.
4. Gunakan dokumentasi resmi Portainer pada saat implementasi untuk memeriksa
   release, persyaratan Docker/Compose/arsitektur, pemasangan, initial setup,
   backup/restore dan pembaruan. Catat URL dan tanggal akses; jangan mengarang
   versi terbaru atau menyalin flag yang belum diverifikasi.
5. Gunakan image resmi; jangan memasang script installer dari sumber acak atau
   menjalankan pola unduh lalu eksekusi tanpa meninjau isinya.
6. Jangan menampilkan secret, token, private key, password admin, environment
   container penuh, atau backup `/data` ke chat/repository.
7. Jangan menjalankan `docker system prune`, `docker volume prune`, `down -v`,
   reset database, perubahan firewall global, atau operasi pada stack aplikasi lain.
8. Jangan membuat container privileged atau menambahkan mount host lain tanpa
   kebutuhan yang didukung dokumentasi. Docker socket sudah memberi akses luas.
9. Jangan mengimpor/redeploy stack existing dari Portainer untuk sekadar membuat
   semuanya terlihat sebagai stack yang dapat diedit.
10. Jika akses atau keputusan material belum tersedia, lanjutkan persiapan yang
    tidak bergantung padanya dan laporkan blocker secara spesifik.

## 5. Tahap A — inventaris dan cek konflik

1. LOCAL: sambungkan dengan SSH yang sudah terverifikasi:

   ```powershell
   ssh -p 2222 serverpulsa@103.55.37.12
   ```

2. SERVER: pastikan hostname `ServerPulsa`, user, dan hak Docker/sudo sesuai.
   Pertahankan pemeriksaan host key; jangan pakai `StrictHostKeyChecking=no`.
3. Catat versi Docker Engine/API, Compose, OS/arsitektur, lokasi socket daemon,
   serta apakah daemon rootless. Sesuaikan konfigurasi hanya dari bukti aktual.
4. Cari container/image/volume/project/direktori Portainer existing. Jika ada,
   tentukan apakah perlu dipakai kembali; jangan overwrite database atau melakukan
   downgrade Portainer. Dokumentasikan penyimpangan dari skenario instalasi baru.
5. Periksa port server dan lokal yang direncanakan. Jangan menghentikan service
   lain hanya untuk mengosongkan `9443` atau `19443`.
6. Catat status, health, restart count, dan image ID container aplikasi existing;
   ukur RAM/CPU/disk/inode dan respons web/API dasar yang aman.
7. Pastikan akses SSH akan tetap tersedia selama dan setelah rollout.

**Lulus A:** target tepat, kompatibilitas dapat dinilai, tidak ada konflik atau
instalasi lama yang akan tertimpa, baseline tersimpan.

## 6. Tahap B — pilih release dan siapkan konfigurasi

1. Pilih release CE stabil yang didukung dan kompatibel dengan Docker Engine
   aktual. Catat tag, digest, arsitektur, sumber resmi dan alasan pemilihan.
   Jangan menggunakan `latest` sebagai konfigurasi deployment permanen.
2. Siapkan file Compose pada direktori khusus yang telah diverifikasi. Gunakan
   satu service Portainer, mount `/data`, socket lokal, binding loopback HTTPS,
   restart policy, dan network sendiri sesuai desain di atas.
3. Gunakan opsi resmi release tersebut. Jangan memaksa UID, resource limit, atau
   healthcheck berbasis executable yang tidak tersedia dalam image. Bila perlu
   membatasi resource, tentukan berdasarkan dokumentasi dan baseline host.
4. Pastikan volume persistent benar-benar terpisah dari volume aplikasi lain.
   Catat nama Docker volume aktual, bukan hanya key volume di file YAML.
5. Set ownership/permission direktori konfigurasi secukupnya. Jangan memakai
   `chmod -R 777`, menaruh password dalam Compose, atau mengekspos directory backup.
6. Jalankan validasi Compose dan tinjau hasilnya; pastikan hanya service Portainer
   yang akan dibuat, tidak ada dependency aplikasi, port wildcard, atau mount tak perlu.
7. Siapkan operator untuk initial setup melalui tunnel sebelum startup. Beberapa
   release membatasi waktu inisialisasi admin; ikuti dokumentasi release terpilih.

**Lulus B:** Compose valid, image immutable terpilih, perubahan konkret siap
diterapkan, dan jalur initial setup tersedia.

## 7. Tahap C — instal dan buka SSH tunnel

1. Pull image yang telah dipilih dan cocokkan digest/arsitektur. Bila akses registry
   gagal, selesaikan aksesnya; jangan mengganti image ke sumber tidak tepercaya.
2. Jalankan Compose hanya pada project/direktori Portainer yang telah diverifikasi.
   Jangan menjalankan perintah dari direktori Selanga atau project aplikasi lain.
3. Periksa status, restart count dan log startup tersanitasi. Cocokkan container
   image ID dengan digest yang dipilih dan pastikan `/data` memakai volume rencana.
4. Periksa binding aktual pada Docker dan socket listening: akses host harus
   `127.0.0.1:<port-final>`, bukan `0.0.0.0` atau `[::]`. Evaluasi juga perilaku
   publikasi loopback versi Docker aktual sesuai dokumentasi keamanan vendor.
5. LOCAL: jalankan tunnel berikut jika kandidat port tidak berubah:

   ```powershell
   ssh -p 2222 -N -o ExitOnForwardFailure=yes -L 127.0.0.1:19443:127.0.0.1:9443 serverpulsa@103.55.37.12
   ```

6. LOCAL: buka `https://localhost:19443`. Tunnel tetap berjalan selama panel
   digunakan; tutup sesi SSH tersebut setelah selesai.
7. Sertifikat bawaan Portainer dapat self-signed. Verifikasi identitas/fingerprint
   sertifikat melalui kanal SSH yang tepercaya sebelum operator menerimanya.
   Dokumentasikan cara validasi; jangan menonaktifkan TLS/host-key checking global
   atau menganggap `curl -k` sebagai bukti sertifikat tepercaya.

**Lulus C:** panel dapat diakses lewat tunnel dan tidak dipublikasikan ke internet.

## 8. Tahap D — initial setup dan koneksi Docker lokal

1. Operator membuat akun administrator dengan password unik dan kuat; simpan di
   password manager yang dikelola operator. Jangan menaruhnya di issue/chat/Git.
2. Bila memakai mekanisme bootstrap noninteraktif, gunakan hanya mekanisme resmi
   release terpilih dan secret file privat; hindari password pada command line/log.
   Bila input rahasia oleh operator diperlukan, laporkan tahap tersebut dengan jelas.
3. Jika setup kedaluwarsa sebelum admin dibuat, ikuti prosedur resmi untuk
   memulai ulang proses initial setup. Jangan menghapus `/data` sebagai jalan pintas.
4. Hubungkan environment Docker lokal melalui socket yang sudah dipasang. Jangan
   memasang Agent atau membuka port daemon hanya untuk koneksi satu host ini.
5. Pastikan container semua aplikasi terlihat. UI dapat menandai Compose stack
   dari luar Portainer sebagai external/limited; itu bukan alasan untuk mengambil
   alih deployment atau merecreate container.
6. Verifikasi login/logout, tidak ada admin default yang terbuka, serta endpoint
   data/manajemen Docker membutuhkan autentikasi. Endpoint status publik bawaan
   tidak sama dengan akses manajemen tanpa login.

**Lulus D:** admin selesai dibuat, environment lokal terhubung, akses manajemen
memerlukan autentikasi, dan deployment aplikasi existing tidak diubah.

## 9. Tahap E — verifikasi operasional dan dampak

1. Dari UI, buka daftar container, satu halaman detail, log tersanitasi dan statistik
   resource. Hindari screenshot environment yang mengandung secret.
2. Cocokkan daftar container dengan CLI Docker dan pastikan Selanga, Dayah Mahyal
   Ulum, serta Outletpulsa masih berjalan seperti baseline.
3. Jangan menguji tombol stop/restart/remove pada aplikasi production untuk
   membuktikan Portainer berfungsi. Monitoring dan koneksi API cukup untuk instalasi ini.
4. Verifikasi port panel tidak dapat diakses langsung dari jaringan luar melalui
   pemeriksaan eksternal yang sah, selain memeriksa binding lokal. Catat metode,
   alamat dan hasil; jangan membuka firewall demi melakukan tes.
5. Recreate hanya container Portainer dengan image dan Compose yang sama setelah
   setup, lalu pastikan akun/environment tersimpan pada volume dan login tetap bekerja.
   Jangan menghapus volume selama tes persistence.
6. Periksa restart policy dan dokumentasikan bahwa uji reboot host tidak dilakukan
   jika tidak ada kebutuhan/jadwalnya. Reboot bukan syarat verifikasi instalasi.
7. Bandingkan RAM/CPU/disk, health/restart count serta smoke check web/API dengan
   baseline. Selidiki perubahan yang tidak diharapkan sebelum menyatakan selesai.

**Lulus E:** panel berfungsi, state persisten, akses terbatas sesuai desain, dan
aplikasi lain tidak mengalami gangguan akibat instalasi.

## 10. Tahap F — backup, pembaruan dan rollback

1. Dokumentasikan backup konfigurasi Compose, versi/digest image, nama volume dan
   data Portainer dengan metode resmi release tersebut. Backup dapat berisi
   kredensial/konfigurasi sensitif: simpan privat, di luar Git dan webroot.
2. Jika metode backup volume memerlukan penghentian Portainer agar konsisten,
   hentikan hanya Portainer. Jangan menyalin database internal aktif tanpa jaminan
   konsistensi dari metode resmi.
3. Catat lokasi, timestamp, permission, checksum dan cara restore. Bedakan backup
   yang berhasil dibuat dari restore yang benar-benar diuji.
4. Jangan memulai instance restore yang terhubung ke Docker socket production
   sebagai tes tanpa menilai efeknya. Uji restore memakai lingkungan terisolasi
   bila tersedia; jika belum, laporkan belum diuji.
5. Pembaruan berikutnya harus memilih versi/digest eksplisit, membaca release notes
   dan jalur upgrade yang didukung, membuat backup, lalu recreate hanya Portainer.
   Jangan memasang auto-updater untuk seluruh container host.
6. Rollback instalasi baru: hentikan/hapus hanya container dan network khusus
   Portainer yang telah diverifikasi tidak dipakai layanan lain. Pertahankan volume
   dan konfigurasi untuk pemulihan; jangan memakai `down -v`.
7. Rollback upgrade: database internal dapat berubah schema; jangan menjalankan
   image lama terhadap data yang sudah dimigrasikan tanpa dukungan vendor. Gunakan
   pasangan image dan backup pra-upgrade melalui prosedur restore yang sesuai.
8. Jika penghapusan data Portainer kelak diminta, pastikan scope volume/path secara
   eksplisit dan buat keputusan retensi. Penghapusan tersebut bukan bagian instalasi.

**Lulus F:** runbook backup/upgrade/rollback konkret tersedia dengan batas bukti pengujiannya.

## 11. Tahap G — dokumentasi dan handoff

Simpan laporan di `Docs/Issues/086-evidence/verification.md`, berisi:

- Waktu dan zona waktu; host/user; versi Engine/Compose/Portainer dan digest.
- Path Compose, project/container, volume, network, binding dan restart policy aktual.
- Command tunnel final, URL panel, dan cara memverifikasi sertifikat.
- Status initial setup tanpa username/password sensitif jika tidak perlu dicatat.
- Bukti daftar container, monitoring, persistence, pembatasan akses dan baseline kesehatan.
- Lokasi backup privat, prosedur restore/upgrade/rollback, dan tes yang belum dilakukan.
- Instruksi operator: konfigurasi aplikasi tetap dari Compose/pipeline existing;
  tindakan UI terhadap container tetap dapat memengaruhi production.

Perbarui status issue berdasarkan hasil aktual. Jika admin belum selesai dibuat,
panel hanya bisa dibuka tetapi Docker belum terhubung, atau akses jaringan belum
diverifikasi, tulis PARTIAL/BLOCKED beserta penyebabnya; jangan menandai DONE.

## 12. Acceptance criteria

- [x] Portainer CE release didukung, kompatibel dan dipin dengan versi/digest.
- [x] Project/direktori/volume khusus tidak menimpa instalasi atau data existing.
- [x] Panel hanya bind loopback; port Agent/HTTP/Docker TCP tidak dibuka.
- [x] Akses SSH tunnel dan verifikasi sertifikat terdokumentasi serta diuji.
- [ ] Admin dibuat aman; login/logout bekerja; manajemen memerlukan autentikasi.
- [ ] Docker lokal terhubung; container, log dan statistik dapat dilihat.
- [ ] Akun dan konfigurasi tetap ada setelah recreate Portainer.
- [x] Compose/pipeline aplikasi tetap menjadi sumber konfigurasi; tidak diambil alih UI.
- [x] Tidak ada restart, kehilangan data, atau penurunan kesehatan aplikasi existing akibat instalasi.
- [ ] Backup privat dan prosedur pembaruan/rollback tersedia; batas uji restore jelas.
- [x] Evidence tersanitasi dan handoff operator lengkap.

## 13. Bukan cakupan issue

Publikasi domain, Cloudflare Access, perubahan DNS/firewall global, multi-host Agent,
migrasi stack ke Portainer, upgrade Docker/OS, reboot server, konfigurasi SSO/fitur
berbayar, pembagian akses tim, aktivasi builder Issue 085, atau perubahan database
aplikasi. Jika dibutuhkan kemudian, jelaskan alasan dan scope secara terpisah.
