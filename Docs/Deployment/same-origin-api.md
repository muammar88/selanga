# API same-origin pada domain frontend dan sekolah

## Kontrak URL

Frontend web menggunakan `window.location.origin + '/api'` dari satu helper di
`Frontend/src/utils/apiBase.ts`. Origin berarti protokol, hostname, dan port;
path halaman tidak ikut dihitung.

| Frontend dibuka pada | Base URL API |
| --- | --- |
| `https://selanga.com/dashboard` | `https://selanga.com/api` |
| `https://demo.selanga.com/dashboard` | `https://demo.selanga.com/api` |
| `https://sekolah.sch.id/` | `https://sekolah.sch.id/api` bila domain tersebut aktif |
| `http://localhost:5173` | `http://localhost:5173/api` melalui proxy Vite |

Jangan hardcode seluruh tenant ke `selanga.com/api`. `Site.url` dan `Site.ssl`
tetap berisi origin tanpa path/query, dan backend Nest tetap memakai route
internal tanpa prefix `/api`.

APK baru menggunakan origin Site ditambah `/api` saat build. APK yang sudah
terpasang tidak berubah otomatis karena perubahan web atau konfigurasi proxy.

## Topologi server pulsa

Jalur API production saat ini:

```text
Browser https://selanga.com/api/auth/login
  -> Cloudflare Tunnel route utama selanga.com
  -> http://selanga_frontend:80
  -> Apache image frontend menghapus tepat satu prefix /api/
  -> http://selanga_backend:3000/auth/login
```

Tunnel, `selanga_frontend`, dan `selanga_backend` berada di network Docker
`selanga_default`. Override tunnel memakai Service URL
`http://selanga_frontend:80`, bukan `127.0.0.1` atau mode host. Route `/api`
terpisah ke backend di dashboard Cloudflare bersifat redundant karena route
utama sudah mencakup semua path; jangan memindahkan route `/api` ke atas karena
backend tidak menghapus prefix `/api` sendiri.

Nginx host loopback `127.0.0.1:8090` adalah jalur lama dan tidak boleh menjadi
origin dari container tunnel yang sudah berada di bridge network.
`scripts/nginx/selanga-api.conf` dan installer-nya hanya untuk jalur host lama
tersebut, bukan konfigurasi yang dipakai image frontend saat ini.

## Konfigurasi Apache kanonik

Satu-satunya sumber proxy API frontend adalah
`Frontend/config/selanga-api.conf`. Image tidak memakai
`Frontend/httpd.conf`; file itu hanya stub lama yang tidak disalin.

`Frontend/Dockerfile`:

- menyalin snippet ke `/usr/local/apache2/conf/extra/selanga-api.conf`;
- mengaktifkan `mod_proxy` dan `mod_proxy_http` bersama `mod_rewrite`,
  `mod_deflate`, `mod_filter`, `mod_expires`, dan `mod_headers`;
- menambahkan `Include conf/extra/selanga-api.conf` ke
  `/usr/local/apache2/conf/httpd.conf`.

Snippet tersebut mempertahankan:

- `ProxyRequests Off` dan `ProxyPreserveHost On`;
- `/api/` ke `http://selanga_backend:3000/` sehingga prefix dihapus tepat satu
  kali, query/body/Authorization/Cookie/multipart tetap diteruskan;
- `ProxyPassReverse` untuk redirect backend;
- `connectiontimeout=5` dan `timeout=120`;
- `/api` ke `/api/` dengan `308` melalui `RedirectRelative On`, sehingga klien
  HTTPS tidak menerima `Location: http://...`;
- `X-Forwarded-Proto: https` hanya bila header HTTPS berasal dari jalur tunnel,
  sementara HTTP lokal tetap HTTP;
- `LimitRequestBody 104857600` (100 MiB) untuk menyamai batas edge/legacy;
  aplikasi tetap menegakkan batas per-file yang lebih kecil.

`Frontend/config/.htaccess` mengecualikan path `/api` dari fallback SPA
`index.html`. Respons API karena itu tidak boleh berubah menjadi HTML 200,
sedangkan aturan cache aset frontend tetap dipertahankan.
Aturan cache Cloudflare juga tidak boleh memakai *Cache Everything* untuk
`/api`, login/refresh, file privat, atau respons dengan `Set-Cookie`; probe API
baseline menunjukkan `cf-cache-status: DYNAMIC`.

## Aktivasi image dan rollback

Workflow deploy menulis `.selanga-frontend-release.yml` dengan image immutable
dan `volumes: !override []` untuk `frontEnd`. Ini menghentikan mount penuh
`httpd-tunnel.conf` pada override server lama agar konfigurasi Apache di dalam
image benar-benar aktif dan tetap bertahan setelah recreate. Workflow juga
memeriksa bahwa mount `httpd.conf` tidak ada, `/api` menghasilkan `308` relatif,
profil tanpa sesi menghasilkan `401 application/json`, dan route API asing
menghasilkan `404 application/json`.

Sebelum override rilis ditulis, workflow menyalin isi override yang sedang
dipakai ke `frontend-override.previous.yml`. Skrip rollback memulihkan berkas
backup byte-for-byte dan memverifikasinya dengan `cmp`. Dengan demikian rollback
dari rilis lama image-only akan memulihkan mount host yang memang dibutuhkan
image lama, sedangkan rollback dari rilis image-native akan mempertahankan
`volumes: !override []` dan tidak mengaktifkan kembali mount lama. Mount host
tersebut bukan sumber konfigurasi rilis baru dan harus tetap privat.

## Development dan kompatibilitas legacy

Vite meneruskan `/api` ke `http://127.0.0.1:3000` dengan rewrite batas
`/api` yang sama. Frontend tidak memakai `VITE_API_URL` atau hardcode
`api.selanga.com`.

Endpoint global lama `api.selanga.com` tetap dipertahankan untuk klien lama dan
tidak diarahkan massal dengan redirect POST. Pada probe publik 14 Desember 2026,
`https://api.selanga.com/mobile/<uuid>/profil` mengembalikan `502 text/html`;
kompatibilitas domain lama karena itu belum sehat dan menjadi tindak lanjut
terpisah Issue 083. Perubahan frontend same-origin tidak mengubah DNS atau vhost
legacy tersebut.

Detail baseline, perubahan, dan hasil verifikasi Issue 084 ada di
`Docs/Issues/084-pastikan-frontend-menggunakan-api-same-origin/verification.md`.
