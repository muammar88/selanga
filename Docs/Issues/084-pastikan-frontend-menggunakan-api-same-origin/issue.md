# Issue 084 — Pastikan frontend menggunakan selanga.com/api secara lengkap dan permanen

Tanggal: 14 Desember 2026.
Status: **SOURCE/TEST/IMAGE BUILD TERVERIFIKASI — AUTENTIKASI/FILE STAGING DIUJI DENGAN CATATAN — BELUM DEPLOY; production menunggu cutover/verifikasi Issue 083**.
Bukti pelaksanaan: [`verification.md`](verification.md).
Lokasi repository: `D:\PROJECT\Selanga`.
Area: frontend web, autentikasi, media, Apache frontend, Cloudflare Tunnel, deployment.
Terkait: Issue 083, terutama `Docs/Issues/083-evidence/tunnel-network-fix.md`.

## 1. Latar belakang dan permintaan pengguna

Sebelumnya frontend production mengakses backend melalui `api.selanga.com`.
Pengguna ingin frontend pada `https://selanga.com` mengakses backend melalui
`https://selanga.com/api`.

Pada sesi sebelumnya, jaringan tunnel di server pulsa sudah diperbaiki. Tunnel,
frontend, dan backend sekarang memakai jaringan Docker `selanga_default`.
Apache frontend juga sudah diberi proxy `/api/` ke backend. Pemeriksaan HTTPS
publik mendapatkan halaman utama/dashboard 200 dan endpoint tanpa sesi 401 JSON.
Hasil tersebut membuktikan routing dasar, belum membuktikan login, refresh sesi,
upload, unduhan, semua tenant, atau konfigurasi bertahan pada image berikutnya.

Pengguna saat ini meminta **pembuatan issue saja**. Jangan menganggap dokumen ini
sebagai perintah menjalankan deployment, mengubah DNS, membuat data production,
mengalihkan database, atau membangun APK. Saat pelaksanaan diminta kemudian,
ikuti otorisasi sesi tersebut tanpa meminta ulang izin yang sudah diberikan.

## 2. Tujuan akhir dan kontrak URL

Pertahankan pola same-origin: API mengikuti origin tempat frontend dibuka.
Origin berarti protokol, hostname, dan port; tidak termasuk path halaman.

| Frontend dibuka pada | Base URL API yang harus dipakai |
| --- | --- |
| `https://selanga.com/dashboard` | `https://selanga.com/api` |
| `https://demo.selanga.com/dashboard` | `https://demo.selanga.com/api` |
| `https://sekolah.sch.id/` | `https://sekolah.sch.id/api`, jika domain tenant tersebut memang digunakan |
| `http://localhost:5173` | `http://localhost:5173/api`, melalui proxy Vite |

Jangan hardcode seluruh tenant ke `https://selanga.com/api`. Domain tenant pada
tabel adalah kontrak perilaku, bukan bukti bahwa semuanya sudah memiliki DNS/TLS.

Alur server pulsa yang harus dipertahankan:

```text
Browser https://selanga.com/api/auth/login
  -> Cloudflare Tunnel
  -> selanga_frontend:80/api/auth/login
  -> Apache menghapus tepat satu prefix /api
  -> selanga_backend:3000/auth/login
```

Backend tetap menggunakan route internal tanpa prefix `/api`. Request dengan
query, body, cookie, Authorization, dan multipart harus diteruskan dengan benar.
Request API yang gagal tidak boleh berubah menjadi halaman HTML SPA berstatus 200.

## 3. Fakta yang sudah diperiksa dan batas buktinya

### 3.1 Fakta source lokal

1. `Frontend/src/utils/apiBase.ts` sudah mengembalikan
   `` `${window.location.origin}/api` ``.
2. `Frontend/src/helper/apiBase.ts` mengekspor ulang helper tersebut; jangan buat
   implementasi base URL kedua.
3. `Frontend/src/config/config.ts` mengekspor `API_URL` dari helper. Resolver media
   menambahkan base URL untuk path relatif, tetapi mempertahankan URL absolut,
   `blob:`, `data:`, dan protocol-relative yang diterimanya.
4. Service administrator, sekolah, pegawai, publik, dan member memakai `API_URL`.
   Refresh administrator dan factory service sekolah/pegawai juga menggunakannya.
5. `Frontend/vite.config.ts` sudah memiliki proxy `/api` ke localhost port 3000,
   dengan penghapusan prefix menggunakan batas `/` atau akhir string.
6. `Frontend/src/utils/pegawaiPhoto.ts` berbeda dari resolver media umum: URL
   absolut harus memiliki origin sama dengan `API_URL`, selain preview yang
   didukung. URL absolut dari `api.selanga.com` dapat ditolak ketika halaman
   dibuka di `selanga.com`. Ini kemungkinan masalah, belum bukti data aktual rusak.
7. `Frontend/Dockerfile` membangun Vite dan menyalin `config/.htaccess`; source
   Dockerfile yang diperiksa belum mengaktifkan mod_proxy/mod_proxy_http atau
   memasukkan konfigurasi proxy `/api` yang dipasang pada server.
8. `Frontend/httpd.conf` ada, tetapi isinya hanya VirtualHost sederhana. Dockerfile
   yang diperiksa tidak menyalinnya. Mengedit file itu saja belum mengubah runtime.
9. `.htaccess` memiliki fallback SPA dan aturan cache aset. Proxy API harus
   diproses sebelum fallback itu, tanpa membawa cache aset ke respons privat.
10. Backend CORS membaca `Site.url`/`Site.ssl` melalui `CorsService`. Session admin
    menggunakan `ADMIN_COOKIE_DOMAIN`, dengan default production `.selanga.com`.
11. Builder APK membentuk base API dari origin Site ditambah `/api`; worker
    meneruskannya sebagai `--dart-define=API_URL=...`. APK yang sudah terpasang
    tidak berubah otomatis karena source atau konfigurasi web berubah.

### 3.2 Bukti runtime dari pekerjaan sebelumnya, bukan inspeksi baru issue ini

- TARGET SSH: `serverpulsa@103.55.37.12:2222`.
- Base deployment: `/home/serverpulsa/host/selanga`.
- Tunnel/frontend/backend berada di `selanga_default`.
- `httpd-tunnel.conf` pada host dipasang read-only ke
  `/usr/local/apache2/conf/httpd.conf` frontend melalui override Compose.
- Cloudflare route utama menggunakan `http://selanga_frontend:80`.
- Route `/api` terpisah ke backend masih teramati setelah route umum. Route
  tersebut redundant dan tidak boleh dipindah ke atas: backend tidak menghapus
  `/api` sendiri.
- Pada 14 Desember 2026 pukul 12:47 UTC: `/` dan `/dashboard` 200 HTML;
  `/api/mobile/<uuid>/profil` tanpa sesi 401 JSON.
- Backend saat bukti dicatat masih memakai **`selanga_db_restore_training`**.
  Jangan menyebut target sebagai data production final tanpa bukti cutover Issue 083.

AI pelaksana wajib membaca kondisi terkini; fakta historis dapat berubah.

## 4. Masalah utama dan cara membedakan penyebab

| Gejala | Hal pertama yang harus diperiksa | Jangan langsung melakukan |
| --- | --- | --- |
| Browser masih meminta `api.selanga.com` | Request initiator, bundle/image yang terpasang, URL data absolut | Mengganti seluruh string di repository |
| Cloudflare 1016 | Target DNS tunnel dan UUID tunnel | Mengubah source frontend |
| Cloudflare 502 | Network tunnel, Docker DNS, health/upstream | Menjalankan reset DB |
| API mendapat HTML 200 | Proxy `/api` kalah oleh fallback SPA | Menganggap endpoint sehat karena status 200 |
| API mendapat JSON 404 | Path setelah rewrite; prefix hilang dua kali atau tidak dihapus | Menambah global prefix NestJS |
| Login berhasil tetapi request berikutnya 401 | Cookie Domain/Path/Secure, penyimpanan browser, refresh URL | Mematikan HttpOnly atau autentikasi |
| Request dengan Origin ditolak | Site aktif, CORS, guard origin, Host/forwarded headers | Mengizinkan wildcard CORS dengan credentials |
| Foto/file rusak | Path respons aktual dan helper yang membentuk URL | Membuka file privat atau rewrite semua URL eksternal |
| Berfungsi sekarang tetapi gagal setelah deploy | Mount konfigurasi Apache, image, gabungan override Compose | Menambal container berjalan tanpa konfigurasi persisten |

## 5. File dan konfigurasi yang menjadi acuan

| File/modul | Tugas pemeriksaan |
| --- | --- |
| `Frontend/src/utils/apiBase.ts`, `Frontend/src/helper/apiBase.ts` | Satu sumber base URL |
| `Frontend/src/config/config.ts` | API_URL dan URL media |
| `Frontend/src/service/api_administrator.ts` | Login/session admin, antrean refresh |
| `Frontend/src/service/createApiService.ts` | Prefix tenant, credentials, retry refresh |
| `Frontend/src/service/api_sekolah.ts`, `api_pegawai.ts`, `api_public.ts`, `api_member.ts`, `api_admin_sekolah.ts` | Konsumen base URL |
| `Frontend/src/views/administrator/LoginView.vue` | Login admin dan 2FA |
| `Frontend/src/themes/default/LoginSekolah.vue`, `LoginPegawai.vue` | Login sekolah/pegawai theme default |
| `Frontend/src/themes/sma9abdya/LoginSekolah.vue`, `LoginPegawai.vue` | Login theme sekolah lain |
| `Frontend/src/utils/pegawaiPhoto.ts`, `schoolBranding.ts` | Foto pegawai/logo |
| `Frontend/src/modules/Sekolah/DaftarSiswa`, `Galeri`, `DaftarBerita`, `DaftarPpdb`, `PembayaranSPP` | URL file/gambar/preview yang memakai API_URL |
| `Frontend/src/themes/default/themeData.ts`, `Frontend/src/themes/sma9abdya/components` | Media publik pada theme |
| `Frontend/src/service/administrator/schoolAppBuilds.ts` | Asset build dan unduhan APK |
| `Frontend/Dockerfile`, `Frontend/config/.htaccess`, `Frontend/httpd.conf` | Konfigurasi Apache yang benar-benar dipakai image |
| `Frontend/vite.config.ts` | Proxy development |
| `Backend/src/main.ts`, `Backend/src/common/service/cors.service.ts` | CORS dan trust proxy |
| `Backend/src/administrator/auth/admin-session.service.ts` | Cookie admin dan logout |
| `Backend/src/sekolah/auth/auth.controller.ts`, `auth.service.ts` | Cookie/domain sekolah |
| `Backend/src/sekolah/auth_pegawai/auth_pegawai.controller.ts` | Cookie pegawai |
| `Backend/src/sekolah/common/guards/employee-web-origin.guard.ts` | Validasi Origin request browser |
| `Backend/src/administrator/school-app-builds/school-app-builds.service.ts` | Base API untuk build baru |
| `Backend/src/mobile-build/mobile-build-worker.service.ts`, `Mobile/lib/core/config/app_config.dart` | API_URL yang tertanam pada APK |
| `.github/workflows/main.yml`, `scripts/deploy-backend-production.sh` | Deploy image dan pelestarian override |
| `Docs/Deployment/same-origin-api.md` | Kontrak API dan kompatibilitas klien lama |

File server yang harus diperiksa secara privat saat eksekusi diotorisasi:
`docker-compose.yml`, `.selanga-frontend-release.yml`, `.selanga-builder-release.yml`,
`docker-compose.serverpulsa.yml`, `docker-compose.cloudflare.yml`, dan jika masih
aktif `docker-compose.training.yml`, semuanya relatif terhadap base deployment.
Jangan menganggap daftar ini menggantikan label Compose aktual pada container.

## 6. Ketentuan kerja untuk AI pelaksana

1. Baca instruksi repository dan `git status` terlebih dahulu. Pertahankan perubahan
   pekerjaan lain. Jangan memakai `git add .`, reset, atau menghapus upload runtime.
2. Kerjakan tahap A–H berurutan. Setiap tahap memiliki hasil wajib.
3. Kalau kode sudah benar, pertahankan dan buktikan dengan tes. Jangan menulis
   ulang service atau menambahkan konfigurasi base URL baru untuk nilai yang tetap.
4. Bedakan LOCAL, TARGET server pulsa, dan SOURCE outletpulsa pada setiap command.
5. Jangan mencetak environment lengkap, cookie, token, password, atau private key.
   HAR harus disanitasi sebelum menjadi evidence; gunakan status/header aman.
6. Jangan menambah `/api` ke `Site.url` atau `Site.ssl`; kedua field tetap origin.
7. Jangan menambah `app.setGlobalPrefix('api')` karena proxy sudah menghapus prefix.
8. Jangan memindahkan database, menjalankan seed/migration/reset, merotasi secret,
   mengubah signer APK, atau memulai job APK dalam cakupan issue web ini.
9. Pertahankan kompatibilitas `api.selanga.com` untuk klien lama. Jangan redirect
   seluruh POST API lama ke endpoint baru; method/body/cookie bisa terdampak.
10. Bila domain lama ternyata belum sehat, catat baseline dan pemilik tindak lanjut
    Issue 083; jangan mengklaim kompatibilitas sudah lulus tanpa mengujinya.
11. Jangan meminta pengguna memilih detail implementasi rutin. Pertanyaan hanya
    untuk akses yang tidak tersedia, keputusan data/production material, atau
    perubahan scope. Jika akun uji tidak ada, lanjutkan tes tanpa autentikasi dan
    tandai tes login tertahan, jangan mengaku selesai.

## 7. Tahap A — buktikan keadaan awal

1. LOCAL: baca helper, config, service auth, Dockerfile, dan evidence Issue 083.
2. Jalankan pencarian berikut dari root repository. Hasil kosong bukan error
   implementasi; `rg` dapat mengembalikan exit 1 jika tidak ada kecocokan.

   ```powershell
   rg -n 'api\.selanga\.com|VITE_API_URL|MOBILE_APP_API_URL' Frontend/src Frontend/Dockerfile Frontend/vite.config.ts
   rg -n 'axios|fetch\(|baseURL|API_URL|getApiBaseUrl' Frontend/src/service Frontend/src/utils Frontend/src/config
   rg -n 'api\.selanga\.com|/public/' Frontend/src/themes Frontend/src/modules Frontend/src/views
   ```

3. Catat setiap referensi lama: kode runtime, data respons, test fixture, komentar,
   dokumentasi, atau klien legacy. Jangan menghapus fixture hanya agar pencarian kosong.
4. Jika akses runtime tersedia, baca label image revision, network, mount, dan
   daftar Compose aktif. Catat nama database saja secara privat/aman tanpa credential.
5. Browser: buka halaman admin dan satu domain sekolah yang benar-benar aktif.
   Buka Developer Tools → Network → Disable cache → reload. Periksa URL Fetch/XHR,
   initiator, status, Content-Type, dan redirect. Catat bukti sebelum perubahan.
6. Cocokkan JS yang benar-benar diunduh browser dengan image/revision aktif.
   Source lokal benar tidak membuktikan bundle terpasang sudah benar.

**Hasil A:** tabel baseline berisi revision, origin browser, request API aktual,
konfigurasi proxy aktif, status DB latihan/final, dan bug yang benar-benar ditemukan.

## 8. Tahap B — pastikan seluruh request web memakai helper existing

1. Pertahankan `getApiBaseUrl()` berbasis `window.location.origin + '/api'`.
2. Telusuri login admin → service → refresh → retry; lakukan hal yang sama untuk
   sekolah dan pegawai. Periksa request publik/member jika fiturnya aktif.
3. Jika ditemukan hardcode API lama pada kode web runtime, ganti pada sumber
   konfigurasi/service pemiliknya agar memakai `API_URL` existing.
4. Jangan menambahkan `/api` lagi pada setiap method service. Contoh path method
   tetap `/auth/login`; base URL sudah menyediakan `/api`.
5. Pastikan factory service tidak menghasilkan `/api/api`, tenant prefix ganda,
   atau refresh URL yang berbeda origin. Pertahankan antrean refresh dan batas retry.
6. Audit request download, iframe PDF, export laporan, dan asset Build APK yang
   membangun URL langsung di luar Axios. Gunakan helper sesuai tipe URL.
7. Jangan mengubah fitur tidak terkait. Jika tidak ditemukan pelanggaran, tahap ini
   selesai tanpa perubahan source aplikasi.

**Hasil B:** semua request first-party web yang diuji memakai origin aktif `/api`;
pengecualian media eksternal dan API legacy dicatat secara eksplisit.

## 9. Tahap C — selesaikan URL media berdasarkan bukti data

1. Ambil contoh respons yang sah untuk logo, foto pegawai/siswa, galeri/berita,
   PDF PPDB, dan unduhan yang tersedia. Catat bentuk URL tanpa data pribadi.
2. Untuk tiap contoh, ikuti helper/component yang merendernya. Jangan menyimpulkan
   semua file memakai `resolveApiMediaUrl`; beberapa component menggabung string.
3. Bedakan path `/public/...`, path sudah `/api/...`, URL absolut domain lama,
   URL CDN/eksternal sah, nilai kosong, serta preview `blob:`/`data:image/`.
4. Periksa terutama `pegawaiPhotoUrl`: URL legacy lintas origin dapat ditolak,
   dan URL absolut origin sekarang tanpa `/api` dapat tetap menuju path yang salah.
5. Bila tidak ada data bermasalah, jangan migrasi database atau memperluas helper.
6. Bila ada, perbaiki pada helper pemiliknya dan konsolidasikan konsumen yang
   memang membutuhkan kontrak sama. Jangan menambah aturan berbeda di setiap Vue.
7. Jika mendukung URL legacy, cocokkan hostname dan path first-party secara tepat
   dengan parser URL, lalu ubah hanya bentuk yang terbukti milik Selanga. Hindari
   `replace('api.', '')`, hostname suffix longgar, atau rewrite semua URL absolut.
8. Pertahankan kebijakan penolakan URL asing pada foto pegawai. Jangan menerima
   semua URL eksternal demi memperbaiki satu URL lama. Pertahankan query yang
   dibutuhkan URL biasa; jangan rewrite signed URL tanpa membuktikan kontraknya.
9. Tambahkan tes input-output untuk bentuk yang benar-benar diubah, termasuk
   negatif hostname mirip dan pencegahan `/api/api`. Jangan membuat data migration
   massal untuk masalah pembentukan URL di frontend.

**Hasil C:** sampel media yang relevan tampil/terunduh; akses privat tetap dibatasi;
URL eksternal sah tidak rusak dan penolakan keamanan existing tetap berlaku.

## 10. Tahap D — buat proxy dapat direproduksi dari repository

1. Bandingkan konfigurasi Apache aktif, mount host `httpd-tunnel.conf`, Dockerfile,
   dan file konfigurasi repository. Catat mana yang benar-benar dimuat.
2. Tujuan tahap ini: deployment berikutnya tidak bergantung pada patch manual
   dalam writable layer container atau file host yang tidak terdokumentasi.
3. Gunakan satu konfigurasi proxy kecil yang dilacak Git, misalnya
   `Frontend/config/selanga-api.conf`, lalu include dari konfigurasi Apache image.
   Nama ini adalah usulan file baru, bukan file yang sudah ditemukan.
4. Extend `Frontend/Dockerfile` untuk menyalin/include konfigurasi itu dan mengaktifkan
   mod_proxy serta mod_proxy_http. Pertahankan module rewrite, headers, compression,
   cache static, dan `.htaccess` yang sudah diperlukan aplikasi.
5. Terapkan semantik yang telah bekerja: ProxyRequests Off, Host dipertahankan,
   `/api/` → `http://selanga_backend:3000/`, reverse redirect yang benar, timeout
   koneksi 5 detik/request 120 detik, serta `/api` → `/api/` dengan 308.
6. Pastikan query/body/Authorization/Cookie/Set-Cookie tetap diteruskan. Jangan
   mengarahkan endpoint API tidak ditemukan ke `index.html`.
7. Periksa batas upload pada seluruh jalur. Jalur baru langsung ke Apache tidak
   otomatis mewarisi `client_max_body_size 100M` Nginx host. Cocokkan limit aplikasi,
   Apache, dan Cloudflare dengan kontrak fitur existing; jangan menaikkan tanpa batas.
8. Forwarded scheme/host harus berasal dari jalur proxy tepercaya. Konfigurasi
   target sekarang menggunakan HTTPS publik. Jangan mematikan validasi Origin atau
   mengatur TRUST_PROXY ke nilai lebih luas tanpa membuktikan topologi dan kebutuhan.
9. Jangan menerapkan aturan cache static/Cloudflare Cache Everything pada login,
   refresh, respons privat, atau respons dengan Set-Cookie. Pertahankan cache aset.
10. Di staging terisolasi, uji image baru tanpa mount konfigurasi host lama. Mount
    penuh `/usr/local/apache2/conf/httpd.conf` akan menutupi konfigurasi dalam image.
11. Pada rilis yang diotorisasi, backup override/mount lama lalu hentikan pemakaian
    mount penuh lama hanya setelah konfigurasi image penggantinya lulus. Pertahankan
    file backup untuk rollback; jangan menghapusnya saat pergantian.
12. Pertahankan network bridge `selanga_default`; jangan mengembalikan host network
    atau memakai `127.0.0.1:8090` sebagai origin dari container tunnel bridge.
13. Periksa urutan route Cloudflare. Route utama tanpa path menuju frontend menangani
    `/api` juga. Jika akses dashboard dan otorisasi tersedia, hapus route `/api`
    redundant ke backend setelah backup konfigurasi. Jika tidak, catat bahwa route
    masih shadowed dan jangan memindahkannya ke atas sebagai jalan pintas.
14. Jangan menghapus Nginx host/vhost aplikasi lain. Ia mungkin masih digunakan oleh
    jalur legacy atau domain lain, di luar perubahan frontend langsung ini.

**Hasil D:** image bersih memiliki proxy yang benar; konfigurasi aktif sesudah
rilis tidak menutupinya dengan mount lama; restart/recreate tidak menghilangkan API.

## 11. Tahap E — autentikasi dan isolasi tenant

1. Gunakan akun uji sah untuk admin, sekolah, dan pegawai pada domain masing-masing.
   Jangan menebak password atau menonaktifkan 2FA.
2. Pastikan request login melalui `/api` dan response JSON sesuai kontrak controller.
3. Di browser, pastikan cookie diterima dan dikirim pada request berikutnya.
   Catat nama serta atribut, jangan nilainya. Cookie production harus tetap
   HttpOnly dan Secure; Domain/Path harus cocok dengan hostname dan jalur request.
4. Admin menggunakan default `.selanga.com` kecuali ADMIN_COOKIE_DOMAIN diatur.
   Tenant sekolah mengikuti konfigurasi domain sekolah. Jangan menyebarkan cookie
   admin ke domain sekolah custom dengan aturan domain yang terlalu luas.
5. Uji refresh: di staging/test buat access session kedaluwarsa lewat fixture atau
   tunggu masa berlaku normal. Jangan mengubah secret/TTL production atau token DB
   secara manual. Refresh harus menuju origin yang sama `/api/.../auth/refresh`,
   lalu request awal berhasil tanpa loop.
6. Uji refresh tidak valid: kembali ke alur login dan antrean request selesai gagal
   secara terkontrol. Jangan ada retry tak terbatas.
7. Uji logout lalu akses endpoint terproteksi: sesi lama tidak lagi dapat dipakai
   menurut kontrak session existing. Periksa penghapusan cookie dengan scope benar.
8. Uji request browser dengan Origin domain sah. Curl tanpa Origin tidak membuktikan
   CORS/guard lolos. CORS membaca Site; pastikan Site tetap origin tanpa `/api`.
9. Uji negatif melalui tes yang sesuai: origin asing ditolak pada operasi yang
   mensyaratkan origin sah; akun tenant A tidak boleh membaca data tenant B.
10. Jangan mengubah guard/CORS/cookie jika tidak ada kegagalan yang terbukti.
    Jika berubah, tambahkan regresi di modul yang memiliki aturan tersebut.

**Hasil E:** login/2FA bila aktif, refresh, logout, credentials, dan isolasi tenant
lulus pada staging/lingkungan uji yang jelas. Labeli tes production terpisah.

## 12. Tahap F — tes otomatis dan matriks HTTP

Jalankan dari `D:\PROJECT\Selanga\Frontend`:

```powershell
npx.cmd vitest run src/utils/__tests__/apiBase.spec.ts src/service/__tests__/createApiService.spec.ts src/utils/__tests__/schoolBranding.spec.ts
```

Tes tersebut sudah ada. Jangan mengarang hasilnya; catat jumlah pass/fail aktual.
Tambahkan tes helper media/auth hanya jika perilakunya berubah. Pastikan test
transport yang memakai mock base URL tetap mencakup path `/api` melalui tes
integrasi tambahan bila suite existing tidak mengujinya.

Jika source frontend berubah, jalankan type-check dan satu build final setelah
tes terarah stabil. Kegagalan existing harus dipisahkan dari regresi issue ini.
Build Docker diperlukan jika Dockerfile/Apache berubah; Vite build saja tidak
membuktikan konfigurasi proxy. Uji image bersih pada network staging dengan
backend uji, bukan backend/database production. Tidak perlu build APK.

Matriks wajib di staging dan, bila diotorisasi, domain publik:

| Pemeriksaan | Hasil yang harus dibuktikan |
| --- | --- |
| `/` dan `/dashboard` | 200 HTML frontend, JS/CSS termuat |
| `/api` | 308 menuju `/api/`, query tetap ada bila diberikan |
| Profil tanpa sesi `/api/mobile/<uuid>/profil` | 401 JSON, bukan HTML |
| Route API tidak dikenal | Error JSON backend sesuai kontrak, bukan SPA 200 |
| Endpoint baca terautentikasi | JSON valid, tenant benar |
| Query pagination/filter | Sampai ke backend utuh dan hasil benar |
| Login/refresh/logout | URL same-origin, cookie diterima, perilaku sesuai tahap E |
| Upload multipart kecil yang diizinkan | Tersimpan pada tenant uji dan bisa diakses sesuai hak |
| File privat tanpa sesi/salah tenant | Ditolak sesuai kontrak, tidak membocorkan isi |
| PDF/download | Content-Type, Content-Disposition bila ada, dan isi benar |
| Logo/foto/galeri | URL benar, tanpa prefix ganda atau hostname lama yang tidak disengaja |
| Request setelah recreate image | Tetap memakai `/api` dan proxy masih aktif |

Contoh probe read-only dari shell yang mendukung curl:

```bash
curl -sS -o /dev/null -w '%{http_code} %{content_type}\n' https://selanga.com/
curl -sS -o /dev/null -w '%{http_code} %{content_type}\n' https://selanga.com/dashboard
curl -sS -D - -o /dev/null 'https://selanga.com/api?probe=084'
curl -sS -o /dev/null -w '%{http_code} %{content_type}\n' \
  -H 'Origin: https://selanga.com' \
  https://selanga.com/api/mobile/550e8400-e29b-41d4-a716-446655440000/profil
```

Gunakan `curl.exe` bila menjalankan dari PowerShell agar tidak terkena alias.
UUID contoh hanya untuk probe tanpa sesi, bukan identitas tenant untuk uji login.
Jangan memakai `-k` dan jangan menyimpulkan seluruh aplikasi sehat dari 401 saja.

**Hasil F:** hasil test tersimpan; matriks mencatat expected/actual, lingkungan,
waktu, revision, dan bukti tersanitasi. Uji yang tidak dijalankan ditulis BELUM DIUJI.

## 13. Tahap G — deployment terbatas dan rollback

1. Sebelum rilis, cocokkan deployment host dan status migrasi Issue 083. Bila target
   masih DB latihan, labeli hasil sebagai staging; jangan mengalihkan DB otomatis.
2. Simpan image ID/digest, seluruh file Compose aktif, konfigurasi Apache, dan
   route terkait sebagai backup privat. Jangan commit secret.
3. Pertahankan semua override aktif dari label Compose. Jika training override
   membutuhkan DATABASE_URL_TRAINING, sediakan input secara privat tanpa dicetak.
4. Pastikan pipeline tujuan benar dan tidak ada deploy bersamaan. Jangan push untuk
   mencoba CI jika deployment ke server yang salah masih mungkin terjadi.
5. Rilis hanya komponen yang berubah melalui workflow existing yang diotorisasi.
   Jika workflow membangun komponen lain juga, laporkan cakupannya secara jujur.
6. Setelah frontend diganti, ulangi probe routing dan smoke login/file. Cocokkan
   revision HTML/JS yang dilayani, lalu lakukan reload browser tanpa cache.
7. Kriteria rollback: proxy gagal, API menjadi HTML, auth/file regresi, atau layanan
   lain terdampak. Pulihkan image/config/mount sebagai satu pasangan versi yang
   sudah terbukti bekerja; recreate hanya service yang perlu dengan `--no-deps`.
8. Baseline rollback harus konfigurasi bridge/proxy yang sudah bekerja, bukan
   backup sebelum perbaikan jaringan yang masih memakai host network.
9. Tidak ada schema/data migration dalam issue ini, sehingga rollback tidak boleh
   restore database lama dan membuang transaksi baru. Jika perubahan ternyata
   memerlukan migrasi data, hentikan perluasan scope dan jelaskan kebutuhan itu.

**Hasil G:** release dan rollback dapat ditelusuri, config `/api` bertahan setelah
recreate, dan backend/data serta layanan lain tidak berubah tanpa kebutuhan.

## 14. Tahap H — dokumentasi dan penutupan

1. Update `Docs/Deployment/same-origin-api.md` dengan jalur server pulsa saat ini:
   Cloudflare → frontend Apache → backend. Bedakan dari Nginx host lama.
2. Catat canonical proxy configuration, file yang memuatnya, network, dan kebijakan
   mount setelah deployment. Jangan meninggalkan dua sumber config yang berbeda.
3. Simpan `verification.md` di direktori issue ini. Isi dengan baseline, perubahan,
   perintah tes, hasil matriks, revision, backup privat, dan kendala yang tersisa.
4. Catat apakah API legacy/tenant lain sehat, belum diuji, atau bermasalah sejak
   baseline. APK lama tetap mengikuti URL build masing-masing; update APK adalah
   pekerjaan terpisah jika dibutuhkan, bukan otomatis bagian issue ini.
5. Bila kode awal sudah benar, nyatakan bagian yang tidak diubah dan bukti yang
   meluluskannya. Jangan membuat perubahan kosmetik untuk memberi kesan implementasi.

## 15. Acceptance criteria

- [ ] Base API mempertahankan origin frontend dan menambahkan `/api` tepat sekali.
- [ ] Browser pada `selanga.com` memakai `https://selanga.com/api` untuk request
  first-party yang diuji; tidak ada request lama yang tidak terjelaskan.
- [ ] Tenant yang diuji memakai domainnya sendiri, tanpa mengubah Site menjadi URL berpath.
- [ ] Image frontend bersih memuat proxy `/api` dari konfigurasi yang dilacak repository.
- [ ] Konfigurasi aktif tidak tertutup mount lama; restart/recreate tidak menghilangkan proxy.
- [ ] Tunnel dan frontend/backend tetap terhubung melalui jaringan Docker yang sesuai.
- [ ] Backend menerima path internal tanpa prefix ganda; query/body/header tetap benar.
- [ ] API tanpa sesi mengembalikan 401 JSON dan API tidak dikenal tidak menjadi SPA 200.
- [ ] Login, refresh sukses/gagal, logout, dan 2FA bila aktif terverifikasi dengan akun sah.
- [ ] Cookie, CORS, validasi Origin, dan isolasi tenant tidak dilonggarkan.
- [ ] Sampel foto/logo, upload, PDF, file privat, dan download yang relevan lulus.
- [ ] Perbaikan URL legacy hanya diterapkan bila ada bukti dan memiliki tes positif/negatif.
- [ ] Tidak ada penghapusan DNS/API legacy, reset/seed DB, perpindahan DB, atau build APK tanpa scope terpisah.
- [ ] Tes terarah/build yang relevan lulus, atau kegagalan existing/blocker dilaporkan tepat.
- [ ] Dokumen membedakan hasil source, test, staging DB latihan, dan production final.
- [ ] Bukti deployment/rollback lengkap bila rilis dilakukan; jika tidak, status tetap siap rilis/belum production.

Status DONE production hanya boleh dipakai bila verifikasi pada database/host
production yang benar selesai. Bila hanya staging yang selesai, tulis
**STAGING VERIFIED — production menunggu cutover/verifikasi Issue 083**.

## 16. Catatan pembuatan issue

Issue ini dibuat berdasarkan pemeriksaan source lokal dan bukti runtime yang
sudah ada dalam sesi. Tidak dilakukan perubahan kode aplikasi, konfigurasi server,
DNS, database, deployment, commit, push, atau pengujian aplikasi baru pada tahap
pembuatan dokumen ini. Semua acceptance criteria di atas masih tugas pelaksana.
