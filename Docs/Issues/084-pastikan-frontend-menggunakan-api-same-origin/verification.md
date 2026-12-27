# Issue 084 - Verifikasi frontend API same-origin

Tanggal: 14 Desember 2026.

Status keseluruhan: **SOURCE/TEST/IMAGE BUILD TERVERIFIKASI - AUTENTIKASI DAN
FILE STAGING DIUJI DENGAN CATATAN - BELUM DEPLOY; production menunggu
cutover/verifikasi Issue 083**.

Tidak dilakukan deploy, push, perubahan DNS, perubahan route Cloudflare,
perpindahan/reset/seed database, perubahan secret, atau build APK.
Pengujian staging membuat fixture sementara pada database latihan dan storage,
lalu menghapus record/file tersebut. Tidak ada data production yang diubah.

## 1. Baseline

### Local

- Repository: `D:\PROJECT\Selanga`, HEAD `e67f623c823a899d1d54798701918fe12602375e`.
- Worktree sudah memiliki perubahan Issue 083 pada workflow/script/deployment
  dan file upload terhapus. Semua perubahan tersebut dipertahankan.
- `Frontend/src/utils/apiBase.ts` menghasilkan
  `${window.location.origin}/api`; helper lama mengekspor ulang fungsi yang sama.
- Tidak ada `api.selanga.com`, `VITE_API_URL`, atau hardcode
  `localhost:3000`/`backEnd:3000` di source runtime frontend. Satu-satunya
  `127.0.0.1:3000` frontend adalah target proxy Vite development.
- Seluruh Axios instance, refresh URL, `fetch` laporan/domain, unduhan build,
  PDF preview, dan resolver media first-party memakai `API_URL` existing.
- `Frontend/src/utils/pegawaiPhoto.ts` tetap menolak origin asing.
  Pemeriksaan data tidak menemukan URL `api.selanga.com`, sehingga aturan
  legacy tidak ditambahkan.

### TARGET server pulsa (read-only)

| Item | Baseline |
| --- | --- |
| Host | `ServerPulsa`, `serverpulsa@103.55.37.12:2222` |
| Base | `/home/serverpulsa/host/selanga` |
| Frontend | `sha256:1302be928f...`, revision `e67f623c...` |
| Backend | `sha256:7a8b1b1e96...`, revision `e67f623c...` |
| Database aktif | `selanga_db_restore_training` |
| Network frontend/backend/tunnel | `selanga_default` |
| Frontend mount | `/home/serverpulsa/host/selanga/httpd-tunnel.conf` -> `/usr/local/apache2/conf/httpd.conf` (read-only) |
| Compose aktif | `docker-compose.yml`, `.selanga-frontend-release.yml`, `.selanga-builder-release.yml`, `docker-compose.serverpulsa.yml`, `docker-compose.training.yml` |
| Apache | `2.4.71 (Unix)` |
| Backup jaringan sebelumnya | `/home/serverpulsa/host/selanga/.selanga-releases/083-network-20261214T124720Z` (privat) |

Probe publik baseline:

| Pemeriksaan | Baseline aktual |
| --- | --- |
| `GET https://selanga.com/` | `200 text/html` |
| `GET https://selanga.com/dashboard` | `200 text/html`, memuat `<div id="app"></div>` |
| Bundle aktif `/assets/index-Chcu3O0L.js` | `200`, 322.781 byte, SHA-256 `5f82648b...fe5189`; sama dengan hash di container aktif |
| Isi bundle aktif | Berisi `window.location.origin` + `/api`; tidak berisi `api.selanga.com` atau `VITE_API_URL` |
| `GET /api?probe=084` | `308`, tetapi bug baseline: `Location: http://selanga.com/api/?probe=084` |
| Profil tanpa sesi dengan `Origin: https://selanga.com` | `401 application/json`, CORS origin diterima |
| Route API tidak dikenal | `404 application/json` |
| `GET https://api.selanga.com/mobile/<uuid>/profil` | `502 text/html`; legacy belum sehat |

Sampel respons publik tenant demo
`6ba7b810-9dad-11d1-80b4-00c04fd430c8`:

- landing, galeri, berita, struktur, dan PPDB mengembalikan `200`;
- seluruh media first-party berbentuk path relatif `/public/sekolah/...`;
- hero memuat URL eksternal DuckDuckGo yang sah dan tidak boleh di-rewrite;
- dump data database latihan mengandung `0` kecocokan `api.selanga.com`.

## 2. Perubahan

- Menambahkan `Frontend/config/selanga-api.conf` sebagai satu sumber konfigurasi
  proxy Apache: hapus tepat satu `/api/`, pertahankan Host, timeout 5/120 detik,
  reverse redirect, batas body 100 MiB, `308` relatif, dan forwarded HTTPS
  kondisional.
- Memperbarui `Frontend/Dockerfile` untuk menyalin snippet, mengaktifkan
  `mod_proxy`/`mod_proxy_http`, dan meng-include konfigurasi tersebut.
- Menambahkan guard `/api` pada `Frontend/config/.htaccess` agar fallback SPA
  tidak dapat melayani path API.
- Mengosongkan stub `Frontend/httpd.conf` yang lama; file ini tidak disalin ke
  image dan tidak lagi menjadi sumber konfigurasi kedua yang aktif.
- Memperbaiki antrean refresh `createApiService`, `api_admin_sekolah`, dan
  `api_member`: request yang menunggu ditandai sudah retry, antrean di-settle
  saat refresh gagal, dan member memakai access token baru pada retry.
- Memperbarui workflow deploy agar override rilis menulis
  `volumes: !override []`, memverifikasi tidak ada mount `httpd.conf`, lalu
  memeriksa HTML, redirect `/api`, 401 JSON, dan 404 JSON.
- Mengganti validasi port Bash `[[ ... =~ ... ]]` dengan `case` POSIX yang
  berjalan di `/bin/sh` (`dash`) target.
- Membackup berkas `.selanga-frontend-release.yml` sebelum rilis. Rollback
  memulihkan backup byte-for-byte dan memeriksa hasilnya dengan `cmp`, sehingga
  rollback dari rilis image-native tidak mengaktifkan kembali mount lama.
- Memperbaiki logout sekolah agar menghapus cookie ber-domain dan host-only.
  Util domain cookie dipakai bersama oleh auth sekolah dan pegawai; domain
  multi-label seperti `sch.id` tidak diperlebar ke public suffix.
- Memetakan penolakan CORS origin asing ke `403 ForbiddenException`, bukan
  error generik `500`, tanpa melonggarkan allowlist atau credentials.
- Menambahkan tes regresi konfigurasi Apache, antrean refresh, workflow,
  domain/penghapusan cookie, HTTP cookie sekolah, dan CORS.
- Memperbarui `Docs/Deployment/same-origin-api.md`.

## 3. Hasil verifikasi

### Tes otomatis

| Perintah/lingkungan | Hasil |
| --- | --- |
| Baseline `npx vitest run apiBase createApiService schoolBranding` | `3` file, `24` tes lulus |
| Perintah Issue F setelah perubahan (`apiBase`, `createApiService`, `schoolBranding`) | `3` file, `25` tes lulus |
| Tambahan regresi (`api_auth_refresh`, `selangaApiProxy` + tiga suite di atas) | `5` file, `33` tes lulus |
| `npx jest --runInBand --rootDir . test/seeds/navigation-deploy-workflow.spec.ts` | `1` suite, `52` tes lulus |
| Auth, cookie domain, CORS, dan HTTP cookie sekolah di Backend | `7` suite, `56` tes lulus |
| `npm run build` Backend (Nest build) | lulus |
| Parse YAML workflow + `dash -n` untuk heredoc deploy | lulus |
| `npm run build` (Vite 6.3.6) | lulus, 8.186 modul, 51,69 detik |
| `npm run type-check` | exit `1` karena error TypeScript existing di banyak modul tidak terkait; filter file Issue 084 menghasilkan `0` diagnostik |

Tes refresh membuktikan:

- dua request bersamaan hanya memicu satu refresh;
- retry yang tetap 401 tidak memicu refresh kedua;
- kegagalan refresh settle sebagai rejected dan tidak menggantung antrean;
- token member baru dipakai pada request yang di-retry.

### Image frontend bersih

Build sementara di Docker TARGET memakai source Issue 084, revision uji
`084-verify`, image ID
`sha256:cd0920be4401f3784e88254091008d2746ddd12e4d74be8924a5510a11881b35`.
Image, container probe, source sementara, dan arsip dihapus setelah tes.

| Pemeriksaan image bersih | Hasil |
| --- | --- |
| `docker build ./Frontend` | lulus |
| `httpd -t` dengan konfigurasi image | `Syntax OK` |
| Main config memuat `Include conf/extra/selanga-api.conf` | lulus |
| `mod_proxy` dan `mod_proxy_http` termuat | lulus |
| `GET /` | `200 text/html` |
| `GET /api?probe=084` | `308`, `Location: /api/?probe=084` |
| `GET /api/mobile/.../profil` dengan Origin sah | `401 application/json; charset=utf-8` |
| `GET /api/route-yang-tidak-ada-084` | `404 application/json; charset=utf-8` |
| Probe dijalankan tanpa mount `httpd-tunnel.conf` | lulus |

Validasi port POSIX diuji pada `/bin/sh` target: nilai numerik `8089` dan
`8088` diterima, sedangkan string kosong dan `80a` ditolak.

Perbaikan rollback diuji terhadap kelima file Compose aktif. Environment
database diambil privat dari backend tanpa dicetak; backup dipulihkan dengan
`cp`, `mv`, dan `cmp`, lalu hasil merge dirender:

```text
legacy_restored_volumes=["/usr/local/apache2/conf/httpd.conf"]
native_restored_volumes=[]
```

Rilis baru memakai konfigurasi Apache image. Rollback dari rilis lama
image-only memulihkan mount host; rollback dari rilis image-native
mempertahankan `volumes !override []`.

### Autentikasi same-origin terhadap TARGET staging

Pengujian HTTP dilakukan melalui `https://selanga.com/api` pada database
latihan. Kredensial seed diverifikasi lebih dahulu terhadap hash database
tanpa mencetak password/hash. Nilai cookie dan token tidak dicatat.

| Akun/alur | Hasil aktual |
| --- | --- |
| Admin login | `201`, status `authenticated`; 2FA akun tidak aktif |
| Admin cookie | `Domain=.selanga.com`, `Path=/`, `Secure`, `HttpOnly`, `SameSite=Strict` |
| Admin endpoint terproteksi | `GET update-profile/admin/me` -> `200` |
| Admin refresh | `POST auth/refresh` -> `201 authenticated`; cookie baru ber-atribut sama |
| Admin 2FA status | `GET auth/2fa/status` -> `200`, `enabled=false` |
| Admin logout | `201`; cookie domain dan host-only dihapus; endpoint terproteksi -> `401` |
| Sekolah login | `201`; cookie `token-sekolah` ber-atribut production yang sama |
| Sekolah endpoint/refresh | `200` / `201` |
| Sekolah lintas tenant | UUID tenant lain -> `403` sebelum membaca data |
| Sekolah logout pada image aktif `e67f623` | **GAGAL**: cookie domain tetap ada dan endpoint masih `200` |
| Perbaikan logout sekolah di source | controller menghapus domain+host-only; HTTP spec termasuk dalam 56 tes Backend terkait yang lulus; **menunggu rilis** |
| Pegawai login | `201`; cookie `token-pegawai` ber-atribut production yang sama |
| Pegawai profil/refresh | `200` / `201` |
| Pegawai lintas tenant | UUID tenant lain -> `403` |
| Pegawai logout | `201`; cookie domain+host-only terhapus; profil -> `401` |
| Absensi tanpa Origin | `403 application/json`, `reason_code=csrf_origin_invalid` |
| Absensi Origin sah | Guard lolos; body kosong ditolak validasi `400`, tanpa menulis presensi |
| Absensi Origin asing pada image aktif | Ditolak sebelum handler; image lama memetakannya `500` |
| Perbaikan CORS di source | Origin asing dipetakan ke `403 ForbiddenException`; 56 tes Backend terkait lulus; **menunggu rilis** |

2FA admin tidak diaktifkan karena akun latihan tidak memerlukannya; acceptance
“2FA bila aktif” terpenuhi dengan status `enabled=false` dan login langsung
`authenticated`.

### File dan media same-origin terhadap TARGET staging

| Pemeriksaan | Hasil aktual |
| --- | --- |
| Logo sekolah `/api/public/sekolah/logo/...` | `200 image/webp` |
| Foto bangunan sidebar `/api/public/sekolah/2/sidebar_building_image/...` | `200 image/webp` |
| Foto pegawai seed `halim.jpg` | `404 application/json`; berkas tidak ada di storage latihan |
| Gambar galeri/berita seed | `404 application/json`; path DB menunjuk berkas yang tidak ada di storage latihan |
| Upload multipart PDF PPDB | `201`; file publik dapat diunduh `200 application/pdf` dan byte identik |
| Registrasi PPDB dengan berkas privat | `201`, tersimpan di private storage |
| Berkas privat tanpa sesi | `401 application/json` |
| Berkas privat lintas tenant | `403` |
| Berkas privat admin tenant benar | `200 application/pdf`, `Content-Disposition: attachment`, `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`, byte identik |
| Penghapusan fixture | Pendaftar, PPDB sementara, file publik/privat uji dihapus; PPDB asli ID 2 diaktifkan kembali |
| Create pegawai dengan/tanpa foto | **TERBLOKIR bug existing**: transaksi global sekolah memegang advisory lock lalu `PegawaiService.create` membuka transaksi kedua dan menunggu lock yang sama sampai timeout |

Fixture PPDB uji (`PPDB id=3`, `PendaftarPpdb id=2`) sudah dihapus. Query akhir
latihan: `probe_employees=0`, `probe_ppdb=0`, `probe_registrants=0`,
`ppdb_active=1`, dan tidak ada advisory lock uji yang tersisa.
Login admin menghasilkan audit log autentikasi standar pada DB latihan; audit
log tersebut tidak dihapus.

## 4. Matriks runtime dan batasan

| Area | Status |
| --- | --- |
| `/`, `/dashboard`, bundle dan aset | Terverifikasi publik baseline |
| `/api` 308 relatif + query | Terverifikasi pada image bersih; belum dirilis ke target |
| Profil tanpa sesi 401 JSON | Terverifikasi publik dan image bersih |
| Route API asing 404 JSON | Terverifikasi publik dan image bersih |
| Query/header/multipart melalui proxy | Query test lulus; multipart PDF publik dan pendaftaran privat lulus melalui Apache/Cloudflare; Authorization/cookie diteruskan pada request terproteksi |
| Login/2FA admin, sekolah, pegawai | Lulus terhadap staging `/api`; admin 2FA tidak aktif sehingga status `enabled=false` dan login langsung `authenticated` |
| Refresh berhasil/gagal, retry, logout | Refresh ketiga peran lulus live; retry/gagal antrean lulus unit test; logout admin/pegawai lulus live; logout sekolah gagal di image aktif, sudah diperbaiki di source dengan HTTP regression |
| Cookie Domain/Path/Secure/SameSite | Atribut `Set-Cookie` dan cookie jar domain/path diverifikasi pada origin `selanga.com`; percobaan otomasi Chrome headless gagal mempertahankan sesi CDP lokal, sehingga belum ada bukti browser GUI |
| CORS/Origin negatif | Tanpa Origin -> `403 csrf_origin_invalid`; origin asing diblokir; origin sah lolos guard; pemetaan 500 ke 403 sudah diperbaiki di source dan diuji unit |
| Isolasi tenant lintas akun | Endpoint profil sekolah, pegawai, dan berkas privat dengan UUID tenant lain -> `403` |
| Upload publik/privat dan PDF | Upload PDF PPDB dan multipart pendaftaran privat lulus; unduhan publik/privat byte-identik lulus |
| Download APK | Tidak ada `SchoolAppBuild` dengan artifact pada DB latihan; unduhan APK sukses tidak dapat diuji |
| Foto pegawai hasil upload | Terblokir bug existing nested tenant transaction pada `PegawaiService.create`; tidak diperbaiki karena berada di luar same-origin |
| Media logo/foto/galeri/berita/PPDB publik | Logo dan sidebar `200 image/webp`; path foto pegawai/galeri/berita seed mengembalikan `404 JSON` karena file tidak ada di storage latihan |
| Domain tenant selain `demo.selanga.com` | BELUM DIUJI |
| APK lama/baru | Tidak ada build APK dalam issue ini |

## 5. Deployment, rollback, dan tindak lanjut

- Belum ada rilis image baru ke container aktif. Container aktif masih memakai
  mount `httpd-tunnel.conf` lama dan redirect `/api` masih absolut `http://`.
- Workflow sudah memakai validasi port POSIX, membackup isi override sebelum
  rilis, memulihkannya byte-for-byte saat rollback, me-recreate frontend dengan
  konfigurasi image, memeriksa mount/proxy, dan memicu rollback bila health
  check gagal.
- Backup/rollback rilis baru belum dibuat karena rilis tidak dijalankan. Backup
  baseline jaringan tetap backup Issue 083 yang tercatat di atas.
- Dua bug backend ditemukan saat pengujian staging: logout sekolah tidak
  menghapus cookie domain, dan penolakan CORS origin asing menjadi HTTP 500.
  Keduanya sudah diperbaiki di source dengan 56 tes Backend terkait lulus,
  tetapi belum aktif sampai backend dirilis.
- Create/update pegawai pada image aktif mengalami deadlock karena global
  `SchoolTenantWriteInterceptor` sudah memegang advisory lock lalu service
  membuka transaksi kedua yang meminta lock sama. Hanya sesi database uji yang
  dihentikan untuk melepas lock; record uji tetap nol.
- `https://api.selanga.com` masih `502 text/html`; ini bukan regresi perubahan
  frontend dan perlu ditindaklanjuti terpisah bersama pemilik Issue 083.
- Setelah cutover data production disetujui dan rilis dijalankan, ulangi tes
  login/2FA/logout, cookie/CORS/Origin, file privat, multipart, PDF, media,
  tenant isolation, lalu probe publik tanpa cache.

Status production tetap:
**SOURCE SIAP RILIS - STAGING AUTHENTICATION/FILE DIUJI DENGAN CATATAN -
production menunggu cutover/verifikasi Issue 083**.
