# Perbaikan jaringan Cloudflare Tunnel Selanga

Tanggal verifikasi: 14 Desember 2026, 12:47 UTC.
Target: `serverpulsa@103.55.37.12:2222`.

## Hasil

Atas permintaan pengguna, `selanga_cloudflared` dipindahkan dari host network ke
`selanga_default`, jaringan yang sudah dipakai frontend/backend. Docker DNS kini
berhasil me-resolve `selanga_frontend` dan `selanga_backend` dari network namespace
tunnel. Catatan host network di `target-staging.md` menggambarkan keadaan sebelum
perbaikan ini.

Konfigurasi persisten yang berubah pada `/home/serverpulsa/host/selanga`:

- `docker-compose.cloudflare.yml`: hapus `network_mode: host`, gunakan
  `networks: [default]`; fallback URL menjadi `http://selanga_frontend:80`.
- `httpd-tunnel.conf`: konfigurasi Apache dari image frontend existing dengan
  mod_proxy/mod_proxy_http aktif. `/api/` diteruskan ke
  `http://selanga_backend:3000/`, prefix dihapus dan Host dipertahankan.
  `/api` mengembalikan redirect 308 ke `/api/`.
- `docker-compose.serverpulsa.yml`: mount konfigurasi Apache tersebut read-only
  pada `/usr/local/apache2/conf/httpd.conf` frontend.

Hanya frontend dan tunnel dibuat ulang, menggunakan seluruh Compose override
masing-masing yang tercatat pada container existing. Tidak ada image aplikasi
baru. ID seluruh container lain tetap sama; environment backend tidak berubah.
Database backend masih `selanga_db_restore_training`. Ini adalah perbaikan
konektivitas staging, bukan bukti final cutover data production telah selesai.

## Bukti

- Validasi Apache: `Syntax OK`.
- Validasi kedua gabungan Compose: lulus.
- Probe dari network namespace tunnel: frontend `/` dan `/dashboard` 200 HTML;
  `/api` 308; `/api/mobile/<uuid>/profil` 401 JSON.
- Backend langsung melalui Docker DNS: profil tanpa sesi 401 JSON.
- Tunnel kembali mendaftarkan koneksi ke Cloudflare.
- HTTPS publik dengan validasi sertifikat normal: `https://selanga.com/` 200 HTML,
  `/dashboard` 200 HTML, `/api/mobile/<uuid>/profil` 401 JSON.
- Tunnel, frontend, dan backend: network `selanga_default`, restart count 0.
- Login dengan kredensial, uji transaksi, domain tenant lain, dan build APK tidak
  diuji sebagai bagian perubahan jaringan ini.

Percobaan pertama berhenti pada validasi Compose karena variabel interpolasi
`DATABASE_URL_TRAINING` belum disediakan. Konfigurasi Compose dipulihkan sebelum
container diubah. Percobaan berikutnya memakai nilai database dari backend aktif
secara privat dan berhasil; kredensial tidak dicetak atau disimpan di repository.

## Backup dan deployment berikutnya

Backup sebelum perubahan yang berhasil:
`/home/serverpulsa/host/selanga/.selanga-releases/083-network-20261214T124720Z`.
Berisi Compose override sebelumnya dan `httpd.before.conf`. Backup tetap privat.

Pertahankan mount `httpd-tunnel.conf` dan override jaringan pada deployment
berikutnya. Untuk Compose yang menyertakan `docker-compose.training.yml`, input
`DATABASE_URL_TRAINING` harus tersedia secara privat; jangan menggantinya dengan
database production hanya agar Compose dapat diparse.

Route dashboard Cloudflare yang teramati saat perbaikan masih:

1. `selanga.com` tanpa path ke `http://selanga_frontend:80`.
2. `selanga.com` path `/api` ke `http://selanga_backend:3000`.

Aturan pertama mencakup semua path; aturan kedua tidak diperlukan. API sekarang
ditangani proxy Apache pada aturan pertama. Jangan memindahkan aturan kedua ke
atas: backend tidak menerima prefix `/api` secara langsung. Tidak ada konfigurasi
dashboard Cloudflare atau DNS yang diubah oleh pekerjaan ini.

Nginx host pada loopback 8090 tetap tersedia untuk jalur pengujian lama, tetapi
`127.0.0.1` dari tunnel yang sudah bridge mengacu ke container tunnel sendiri.
Gunakan Service URL `http://selanga_frontend:80` pada route utama.

Jika perlu rollback, tinjau kedua file backup dan gabungan Compose aktif dahulu,
pulihkan override sebelumnya lalu recreate hanya frontend/tunnel dengan
`--no-deps`. Ini mengembalikan host network lama sehingga route dashboard yang
memakai nama Docker kembali tidak dapat bekerja; rollback bukan penyelesaian
masalah awal. Jangan menyentuh database/volume atau container aplikasi lain.
