# API pada domain frontend dan sekolah

Frontend menggunakan `window.location.origin + '/api'`. APK baru menggunakan
`Site.ssl` milik sekolah (atau `Site.url` jika ssl kosong) ditambah `/api`.
Domain harus berupa origin tanpa path/query/credential, dan HTTPS pada produksi.
Jika domain tidak valid, build ditolak; tidak fallback ke domain platform.
Contoh: sekolah dengan Site `https://demo.selanga.com` menghasilkan API base
`https://demo.selanga.com/api`, endpoint login
`/api/mobile/<school-uuid>/auth/login`, dan media `/api/public/...`.

Backend Nest tetap memakai route internal tanpa prefix `/api`.
Nginx host menghapus `/api/` sebelum meneruskan ke `127.0.0.1:3000/`, mengikuti
pola production SantrenSmart yang diperiksa read-only pada 29 November 2026.
Vite memakai proxy dengan rewrite yang sama ke backend lokal port 3000.
Frontend tidak lagi memakai build argument `VITE_API_URL`; APK tidak lagi memakai
global `MOBILE_APP_API_URL`. Identitas sekolah dan otorisasi tetap diverifikasi backend.

## Konfigurasi Nginx

Source snippet: `scripts/nginx/selanga-api.conf`. Pasang sebagai
`/etc/nginx/snippets/selanga-api.conf`, lalu tambahkan di **server block frontend**:

```nginx
include /etc/nginx/snippets/selanga-api.conf;
```

Domain sekolah baru juga harus memiliki DNS, TLS yang valid, frontend upstream,
dan include tersebut. Mendaftarkan Site di DB saja tidak memasang DNS/TLS/vhost.
Jangan menambahkan prefix ini ke vhost aplikasi lain yang backend-nya sudah
memakai `/api`, dan jangan menyalin callback/socket SantrenSmart tanpa fitur terkait.

Untuk topologi server Selanga saat ini, installer khusus tersedia:

```bash
sudo python3 scripts/install-selanga-api-proxy.py scripts/nginx/selanga-api.conf
```

Jalankan setelah menyalin kedua file ke server. Installer hanya mengubah blok TLS
`selanga.com www.selanga.com demo.selanga.com` pada konfigurasi aktif
`/etc/nginx/sites-enabled/outletpulsa`. Jika struktur berubah, installer berhenti.
Installer membuat backup, menjalankan `nginx -t`, reload, dan menguji status HTTP
dengan retry terbatas selama pergantian worker. Kegagalan memulihkan konfigurasi lama.

## Bukti server, 29 November 2026

Snippet berhasil dipasang dan `nginx -t` lulus. Backup sebelum pemasangan berhasil:
`/etc/nginx/selanga-backups/20261129T112653388156Z`.
Untuk selanga.com dan demo.selanga.com: `/` menghasilkan 200; GET
`/api/mobile/550e8400-e29b-41d4-a716-446655440000/profil` tanpa sesi menghasilkan
401 dari backend; `/api` menghasilkan 308. Uji menggunakan HTTPS dan SNI lokal
ke Nginx tanpa menonaktifkan verifikasi sertifikat.
Percobaan awal dipulihkan otomatis karena cek pertama masih dilayani worker lama;
installer menunggu status API yang benar secara terbatas setelah reload.

Vhost `api.selanga.com` tetap tersedia untuk klien lama. Perubahan frontend/backend
memerlukan rilis image baru; APK lama memerlukan rebuild/update untuk mengganti
URL yang tertanam. Keberhasilan proxy tidak membuktikan image atau APK baru sudah dirilis.

Password/keystore tetap privat di server. `SELANGA_SIGNING_*` mengidentifikasi signer,
bukan menentukan hostname API. Jangan membuat signer baru untuk perubahan URL.

## Verifikasi perubahan source

- Backend: 12 tes school-app-builds dan 34 tes workflow lulus.
- Frontend: 5 tes domain/API baru, 14 branding, dan 5 transport sesi lulus.
- Mobile: 21 tes lulus, 1 screenshot opsional dilewati; analyze file yang berubah bersih.
- Script deployment: 8 tes offline lulus.
- Build Backend dan Frontend masing-masing dijalankan sekali dan lulus.
- HTTPS publik selanga.com/api dan demo.selanga.com/api mencapai backend dengan
  respons 401 JSON untuk profil tanpa sesi. API lama juga tetap merespons 401 JSON.
- Tidak ada APK/AAB baru yang dibuild sebagai bagian dari perubahan routing ini.
