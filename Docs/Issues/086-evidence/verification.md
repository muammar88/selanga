# Issue 086 - Instalasi Portainer CE

Waktu pelaksanaan: 15 Desember 2026, 06:46-06:54 UTC
(13:46-13:54 Asia/Bangkok).

Status akhir: **PARTIAL/BLOCKED**.

- Portainer CE 2.45.5 LTS sudah terpasang dan berjalan.
- Panel hanya listen di loopback, tunnel SSH dan verifikasi fingerprint
  sertifikat sudah lulus.
- UI mengembalikan 200 dan API manajemen mengembalikan 401 tanpa sesi.
- Initial administrator belum dibuat karena password administrator harus
  ditentukan operator melalui UI. Tidak ada password yang dibuat, ditebak,
  dicetak, atau disimpan oleh AI.
- Akibatnya koneksi environment Docker di UI, login/logout, dan persistence
  akun setelah recreate belum dapat diverifikasi.

## 1. Baseline target

- SERVER: `serverpulsa@103.55.37.12:2222`, hostname `ServerPulsa`,
  user `serverpulsa`, sudo noninteraktif tersedia.
- OS: Ubuntu 26.04.1 LTS, kernel Linux 7.0.0-48-generic x86_64.
- Docker Engine `29.8.2`, API `1.56`, Compose `v5.6.0`, rootful
  (`/var/run/docker.sock`, mode 660, uid 0, gid 986/docker).
- Tidak ada container, image, volume, network, project, atau direktori
  Portainer sebelumnya.
- Server tidak listen pada port 9443/19443. Workstation tidak memakai port
  lokal 19443. UFW hanya mengizinkan TCP 2222.
- Baseline RAM tersedia sekitar 4,2 GiB, disk kosong 58 GiB, inode tersedia
  sekitar 10,7 juta, load rendah.
- Seluruh container Selanga, Dayah Mahyal Ulum, dan Outletpulsa running,
  restart 0, OOM false. Probe lokal port 3005, 3006, 8088, 8091, dan 8089
  mengembalikan 200.

## 2. Release dan kompatibilitas

Tanggal akses sumber resmi: 15 Desember 2026.

- Release resmi:
  `https://github.com/portainer/portainer/releases/tag/2.45.5`
  (Release 2.45.5 LTS, published 2026-12-09, bukan prerelease/draft).
- Dokumentasi instalasi:
  `https://docs.portainer.io/start/install-ce/server/docker/linux`
- Persyaratan dan tabel kompatibilitas:
  `https://docs.portainer.io/start/requirements-and-prerequisites`
- Initial setup:
  `https://docs.portainer.io/start/install-ce/server/setup`
- Setup token:
  `https://docs.portainer.io/faqs/installing/setup-token`
- Backup/restore dan update:
  `https://docs.portainer.io/admin/settings/general`
  `https://docs.portainer.io/start/upgrade/docker`

Dokumentasi resmi mencantumkan CE 2.45.5 LTS diuji pada Docker 28.5.1 dan
29.10.1, arsitektur x86_64 dan ARM64. Target memakai Docker 29.8.2 x86_64
(satu major Docker 29). Docker API 1.56 dan image amd64 diterima tanpa error
saat startup; pembuktian koneksi API Docker dari UI tetap menunggu initial
setup.

Image yang dipilih:

- Pin permanen:
  `portainer/portainer-ce:2.45.5@sha256:5511b5ce4f5d40edc4cacb639e1e901cb13483caebbe921fd8b2818bfe556d6a`
- Docker Hub tag `2.45.5` digest:
  `sha256:5511b5ce4f5d40edc4cacb639e1e901cb13483caebbe921fd8b2818bfe556d6a`.
- Manifest amd64 resmi `2.45.5-linux-amd64`:
  `sha256:8e049b1a63f887455a809accac073abb2736ebb72ad4d250982d98f4280cac54`.
- SERVER hasil pull: architecture `amd64`, OS `linux`, image ID
  `sha256:5511b5ce4f5d40edc4cacb639e1e901cb13483caebbe921fd8b2818bfe556d6a`,
  revision label `8a4fb4c`, ukuran tersimpan sekitar 192 MiB.
- Log startup mengonfirmasi `version=2.45.5`,
  `image_tag=2.45.5-linux-amd64`.

## 3. Konfigurasi terpasang

Path SERVER: `/home/serverpulsa/host/portainer/docker-compose.yml`, mode `600`,
owner `root:root`, direktori mode `750`. Checksum SHA-256:
`dc943db90a6f7d11fcf51a6ce4a00ad854c2d54ae12fdaa1296d6687afccf960`.

```yaml
services:
  portainer:
    image: portainer/portainer-ce:2.45.5@sha256:5511b5ce4f5d40edc4cacb639e1e901cb13483caebbe921fd8b2818bfe556d6a
    container_name: portainer
    restart: unless-stopped
    ports:
      - "127.0.0.1:9443:9443"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
      - portainer_data:/data
    networks:
      - portainer
volumes:
  portainer_data:
    name: portainer_data
networks:
  portainer:
    name: portainer_network
```

Runtime aktual:

- Project: `portainer`; container: `portainer`; ID
  `4a0d4c74567cab9a9338fb67deedd039021d95c0e768fad4f2d0583ae39bd69a`.
- Status: running, restart 0, OOM false, non-privileged.
- Port: `127.0.0.1:9443 -> 9443/tcp`. Port 8000/9000 hanya ada di dalam
  container dan tidak dipublikasikan ke host. Tidak ada Docker TCP API.
- Volume aktual: `portainer_data` (driver local) ke `/data`, rw.
- Socket aktual: `/var/run/docker.sock` ke `/var/run/docker.sock`, rw.
  Socket memberi kendali penuh atas Docker; suffix `:ro` tidak dianggap
  pembatasan API.
- Network aktual: `portainer_network` (bridge lokal), hanya berisi `portainer`.
- Tidak ada explicit UID/resource limit/healthcheck tambahan karena image
  Portainer tidak menyediakan shell dan dokumentasi resmi tidak mewajibkannya.
  Baseline host masih memiliki sekitar 4,2 GiB RAM tersedia.

## 4. Akses, tunnel, dan sertifikat

Portainer membuat self-signed certificate dengan:

- SHA-256 fingerprint:
  `DD:6F:B6:71:A5:39:A4:70:92:E8:4F:46:47:16:9D:8B:CC:78:3F:BC:20:3D:50:37:62:9F:EE:2C:BE:F3:DC:D0`
- SAN: `DNS:localhost`, `IP:0.0.0.0`.
- Masa berlaku: 15 Desember 2026 sampai 15 Desember 2031.

Tunnel yang diuji dari LOCAL:

```powershell
ssh -p 2222 -N -o ExitOnForwardFailure=yes -L 127.0.0.1:19443:127.0.0.1:9443 serverpulsa@103.55.37.12
```

Hasil:

- `127.0.0.1:19443` listen selama sesi tunnel.
- Fingerprint sertifikat yang diambil melalui SSH langsung dari
  `127.0.0.1:9443` sama dengan fingerprint dari ujung tunnel lokal.
- Sertifikat diambil melalui kanal SSH tepercaya, lalu `curl --cacert` ke
  `https://localhost:19443/` mengembalikan `ssl_verify_result=0`, HTTP 200
  `text/html`. `curl -k` tidak dipakai sebagai bukti.
- `GET /api/users` dan `GET /api/endpoints` tanpa sesi mengembalikan 401 JSON.
- `GET /api/system/status` hanya melaporkan versi `2.45.5`; endpoint publik ini
  bukan bukti akses manajemen tanpa autentikasi.
- Probe TCP dari workstation ke `103.55.37.12:9443` dan
  `103.55.37.12:19443` gagal/timeout; akses hanya tersedia melalui tunnel.
- `ss -ltn` di SERVER hanya menunjukkan `127.0.0.1:9443`.

## 5. Initial setup yang masih diperlukan

Portainer 2.45.5 mewajibkan setup token dari log container. Token sudah
dihasilkan dan tidak dicetak ke chat atau disimpan di repository. Initial setup
harus selesai dalam 5 menit setelah container dijalankan; setelah itu restart
hanya container Portainer untuk membuka jendela setup baru.

Langkah operator:

1. LOCAL: buka tunnel dengan command pada bagian 4.
2. SERVER, segera sebelum membuka browser:

   ```bash
   sudo docker restart portainer
   sudo docker logs portainer 2>&1 | grep 'setup_token='
   ```

   Salin token hanya ke field Setup token di browser. Jangan menempelkannya ke
   chat, issue, atau terminal bersama.

3. LOCAL: buka `https://localhost:19443`. Sebelum menerima sertifikat,
   verifikasi SHA-256 fingerprint sama dengan fingerprint pada bagian 4.
4. Buat username administrator dan password unik minimal 12 karakter sesuai
   aturan UI; simpan di password manager operator.
5. Pada tahap Edge Compute pilih **Skip** karena Edge/Agent bukan cakupan.
6. Setelah Environment Wizard terbuka, pastikan environment Docker lokal
   terdeteksi otomatis. Jangan memasang Agent atau membuka Docker TCP API.
7. Buka daftar container, detail, log, dan statistik resource. Jangan menekan
   stop/restart/remove pada container production.
8. Setelah validasi, buat backup Portainer melalui
   **Settings -> General -> Back up Portainer -> Download backup**.
   Password-protect backup, simpan di luar Git/webroot, dan catat checksum.

Sampai langkah ini selesai, status Issue 086 tetap PARTIAL/BLOCKED.

## 6. Backup, upgrade, dan rollback

Backup konfigurasi instalasi yang sudah dibuat:

- SERVER: `/home/serverpulsa/.portainer-backups/086-install-20261215T065341Z`
  (mode 700, root).
- Isi: `docker-compose.yml`, `install-metadata.json`, dan `SHA256SUMS`.
- Backup ini hanya berisi konfigurasi instalasi, bukan backup database internal
  Portainer. Backup konfigurasi Portainer melalui UI belum tersedia karena admin
  belum dibuat.

Backup resmi setelah admin dibuat:

- Gunakan **Settings -> General -> Back up Portainer -> Download backup**.
- Backup berisi database/konfigurasi Portainer, termasuk user/API key/registry/
  credential internal; simpan privat, terenkripsi, dan jangan commit.
- Backup Portainer tidak berisi container, image, volume, atau data aplikasi
  yang dikelola.
- Restore hanya dilakukan pada instance Portainer baru dengan volume data
  kosong melalui opsi **Restore Portainer from backup** pada initial setup.
  Restore ke production belum diuji.

Upgrade berikutnya:

1. Ambil backup UI terbaru dan verifikasi checksum.
2. Pilih tag stabil dan digest resmi baru; baca release notes.
3. Ubah image di `docker-compose.yml` ke tag/digest eksplisit.
4. Pull image, recreate hanya service `portainer`, lalu verifikasi login,
   environment, container list, log, statistik, dan binding loopback.
5. Jangan memasang auto-updater untuk host aplikasi lain.

Rollback instalasi baru:

```bash
cd /home/serverpulsa/host/portainer
sudo docker compose -p portainer -f docker-compose.yml down
```

Perintah tersebut hanya menghapus container dan `portainer_network`; volume
`portainer_data` dan direktori konfigurasi tetap dipertahankan. Jangan memakai
`down -v`. Rollback upgrade tidak boleh memakai image lama terhadap data yang
sudah dimigrasikan tanpa dukungan vendor; gunakan backup pra-upgrade dan
prosedur restore resmi.

## 7. Dampak terhadap host

- Container aplikasi existing tidak direstart atau diubah; restart count tetap
  0 dan OOM false.
- Selanga PostgreSQL/backend/frontend/builder/cloudflared, Dayah Mahyal Ulum,
  dan Outletpulsa tetap running.
- Probe web lokal 3005, 3006, 8088, 8091, 8089 tetap 200.
- Portainer idle memakai sekitar 19 MiB RAM dan CPU mendekati 0%.
- RAM host tersedia sekitar 4,2 GiB; disk tersedia tetap 58 GiB.
- Recreate Portainer setelah admin dibuat belum dilakukan.
- Reboot host tidak dilakukan dan bukan syarat instalasi ini.

## 8. Batas bukti

Sudah terbukti:

- image official versi/digest, project/volume/network terpisah;
- loopback-only binding dan tidak dapat diakses langsung dari workstation;
- SSH tunnel + verifikasi fingerprint sertifikat;
- halaman UI 200 dan endpoint manajemen menolak sesi tanpa autentikasi;
- aplikasi existing tidak terganggu.

Belum terbukti sampai operator menyelesaikan initial setup:

- administrator dibuat dan password disimpan aman;
- login/logout dan penolakan akses tanpa sesi pada UI;
- environment Docker lokal terhubung dan daftar container/log/statistik
  aplikasi terlihat;
- akun/environment bertahan setelah recreate Portainer;
- backup konfigurasi Portainer melalui UI dan uji restore terisolasi.
