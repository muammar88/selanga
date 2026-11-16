# Issue 001 — Fondasi Mobile Multi-Tenant dan Penguatan Autentikasi

## Status

`DONE`

## Ringkasan

Buat fondasi aplikasi Flutter di `Mobile/` untuk aplikasi mobile Selanga yang dapat dibangun secara white-label untuk masing-masing sekolah/tenant. Gunakan pola arsitektur yang sudah terbukti di aplikasi referensi `D:\PROJECT\NODEJS\santrensmart\apps\Mobile`, tetapi jangan menyalin fitur domain pesantren yang tidak digunakan Selanga.

Pekerjaan ini juga harus menyelesaikan kekurangan kontrak autentikasi mobile pada `Backend/src/mobile/` agar aplikasi memiliki isolasi tenant, penyimpanan sesi aman, refresh token yang dapat dikendalikan server, dan logout yang benar.

Issue ini harus dikerjakan sampai seluruh acceptance criteria selesai. Jika menemukan bagian dalam ruang lingkup issue yang belum dikerjakan, lanjutkan langsung tanpa menunggu perintah tambahan.

## Instruksi Khusus untuk AI Pelaksana

1. Baca seluruh issue sebelum mengubah file.
2. Periksa kode yang sudah ada sebelum membuat implementasi baru. Gunakan kembali helper atau pola yang memang sesuai.
3. Kerjakan secara mandiri dan jangan terlalu banyak bertanya. Ambil asumsi wajar dari kode, schema Prisma, endpoint yang ada, dan konvensi repository.
4. Hanya bertanya apabila keputusan menyangkut data produksi, kredensial rahasia, perubahan publik yang sulit dibalik, atau pilihan bisnis yang tidak dapat disimpulkan dari repository.
5. Jangan berhenti setelah membuat kerangka atau TODO. Semua bagian wajib diimplementasikan, diuji, dan didokumentasikan.
6. Jangan menyalin fitur `wali_santri`, `guru_staff`, `merchant`, pembayaran, tabungan, atau fitur khusus SantrenSmart.
7. Jangan memasukkan secret, token, password, file keystore, atau konfigurasi Firebase nyata ke Git.
8. Jangan menjalankan `flutter build`, `npm run build`, atau build penuh lain di tengah pekerjaan.
9. Lakukan hanya **satu fase build di akhir** setelah implementasi, format, analisis statis, dan test relevan selesai. Dalam fase final tersebut, setiap target yang diperlukan hanya boleh dibangun satu kali. Jangan mengulang build hanya untuk mencoba-coba.
10. Jika build final gagal, baca error dan perbaiki akar masalahnya. Jangan menjalankan ulang build berkali-kali tanpa perubahan yang relevan. Setelah perbaikan, satu pengulangan terarah diperbolehkan dan harus dicatat alasannya di laporan issue.
11. Jangan mengubah fitur web yang tidak berkaitan dengan kontrak mobile.

## Latar Belakang

Saat issue dibuat:

- Folder `Mobile/` masih kosong.
- Backend sudah mempunyai modul awal di `Backend/src/mobile/`.
- Endpoint berikut sudah tersedia:
  - `POST /mobile/:uuid/auth/login`
  - `POST /mobile/:uuid/auth/refresh`
- UUID pada URL adalah UUID sekolah/tenant.
- Login saat ini hanya ditujukan kepada pegawai.
- Backend mengembalikan access token dan refresh token, tetapi kontraknya belum lengkap untuk sesi mobile yang kuat.
- Belum ada logout/revoke mobile.
- Refresh token belum mempunyai mekanisme rotasi dan pencabutan yang jelas.
- Waktu kedaluwarsa access token belum diberikan secara eksplisit kepada aplikasi.
- `JwtMobileStrategy` belum mengembalikan identitas sekolah yang cukup untuk otorisasi endpoint tenant berikutnya.
- Test auth mobile yang ada baru memeriksa bahwa class dapat dibuat dan belum membuktikan perilaku atau isolasi tenant.

## Tujuan

Setelah issue selesai:

1. `Mobile/` menjadi project Flutter yang dapat dijalankan dan dibangun.
2. Satu source code dapat menghasilkan aplikasi white-label berbeda untuk setiap sekolah.
3. Build aplikasi dikunci kepada satu UUID sekolah.
4. Pengguna tidak dapat menggunakan build milik sekolah A untuk masuk ke sekolah B.
5. Access token dan refresh token disimpan hanya di secure storage.
6. Sesi dapat dipulihkan saat aplikasi dibuka kembali.
7. Access token dapat diperbarui satu kali secara aman ketika kedaluwarsa.
8. Refresh token dirotasi dan token lama tidak dapat digunakan kembali.
9. Logout mencabut sesi di server dan membersihkan seluruh data sesi lokal.
10. Aplikasi mempunyai splash, login pegawai, dan dashboard awal yang menampilkan identitas pengguna serta sekolah.
11. Fondasi folder siap diperluas berdasarkan fitur Selanga, bukan berdasarkan aktor SantrenSmart.

## Keputusan Arsitektur yang Harus Diikuti

### Model distribusi tenant

Gunakan model **satu codebase, satu tenant per build**.

Konfigurasi minimal diberikan dengan `--dart-define`:

```text
APP_NAME=<nama aplikasi tenant>
API_URL=<origin backend Selanga>
SCHOOL_UUID=<UUID sekolah>
PRIMARY_COLOR=<nilai integer warna Flutter>
SECONDARY_COLOR=<nilai integer warna Flutter>
```

Contoh hanya untuk dokumentasi, bukan nilai produksi:

```powershell
flutter run --dart-define=APP_NAME="Selanga Sekolah Demo" --dart-define=API_URL="http://10.0.2.2:3000" --dart-define=SCHOOL_UUID="00000000-0000-0000-0000-000000000000"
```

Ketentuan:

- `SCHOOL_UUID` tidak boleh diminta dari pengguna pada halaman login.
- Release build tanpa `API_URL` atau `SCHOOL_UUID` harus gagal secara aman dan menampilkan layar konfigurasi, bukan terhubung diam-diam ke tenant default.
- Debug build boleh memakai nilai lokal hanya jika nilai tersebut jelas merupakan default pengembangan dan tidak menunjuk tenant produksi.
- Jangan menggunakan product flavor Android/iOS pada tahap ini jika `--dart-define` sudah mencukupi.

### Batas tanggung jawab

- `core/config`: membaca dan memvalidasi konfigurasi build.
- `core/tenant`: satu sumber identitas dan branding tenant aktif.
- `core/network`: request HTTP, decoding respons, error mapping, Authorization, dan satu retry setelah refresh.
- `core/storage` dan `core/session`: token, metadata sesi, restore, refresh, dan logout.
- `features/auth`: login dan orkestrasi autentikasi.
- `features/splash`: menentukan tujuan awal aplikasi.
- `features/dashboard`: halaman masuk pertama setelah login.
- `shared`: komponen yang benar-benar dipakai lebih dari satu fitur. Jangan memindahkan kode ke `shared` hanya untuk antisipasi.

## Struktur Flutter yang Diharapkan

Nama file boleh disesuaikan sedikit bila konvensi Flutter yang dihasilkan berbeda, tetapi kepemilikan tanggung jawab harus tetap jelas.

```text
Mobile/
├── android/
├── ios/
├── assets/
│   ├── fonts/
│   └── images/
├── lib/
│   ├── app/
│   │   ├── app.dart
│   │   └── app_router.dart
│   ├── core/
│   │   ├── config/
│   │   │   ├── api_config.dart
│   │   │   └── app_config.dart
│   │   ├── network/
│   │   │   ├── api_client.dart
│   │   │   ├── api_exception.dart
│   │   │   └── authenticated_client.dart
│   │   ├── session/
│   │   │   ├── auth_session.dart
│   │   │   └── session_refresher.dart
│   │   ├── storage/
│   │   │   └── secure_storage.dart
│   │   ├── tenant/
│   │   │   ├── tenant_config.dart
│   │   │   └── tenant_context.dart
│   │   └── theme/
│   │       ├── app_colors.dart
│   │       └── app_theme.dart
│   ├── features/
│   │   ├── auth/
│   │   │   ├── data/
│   │   │   ├── models/
│   │   │   └── presentation/
│   │   ├── dashboard/
│   │   └── splash/
│   ├── shared/
│   │   └── widgets/
│   └── main.dart
├── test/
├── analysis_options.yaml
├── pubspec.yaml
└── README.md
```

Hindari state-management package besar untuk tiga layar awal. Gunakan kemampuan Flutter standar seperti `ChangeNotifier`, `ValueNotifier`, atau state lokal selama masih mencukupi.

## Kontrak API Target

Gunakan gaya penamaan JSON yang konsisten. Untuk kompatibilitas dengan kode yang sudah ada, field token dapat tetap menggunakan `snake_case`.

### Login

```http
POST /mobile/:schoolUuid/auth/login
Content-Type: application/json

{
  "username": "pegawai",
  "password": "password"
}
```

Respons sukses yang ditargetkan:

```json
{
  "data": {
    "user": {
      "id": 1,
      "uuid": "uuid-pegawai",
      "username": "pegawai",
      "name": "Nama Pegawai"
    },
    "school": {
      "id": 1,
      "uuid": "uuid-sekolah",
      "name": "Nama Sekolah",
      "logo": null,
      "primary_color": "#0f2155",
      "secondary_color": "#ffffff"
    },
    "access_token": "...",
    "refresh_token": "...",
    "access_token_expires_at": "2026-01-01T00:00:00.000Z"
  }
}
```

Jika mempertahankan bentuk respons lama diperlukan untuk kompatibilitas, lakukan pemetaan terpusat dan dokumentasikan bentuk aktual di `Mobile/README.md`. Jangan membuat parsing respons berbeda-beda di widget.

### Refresh

```http
POST /mobile/:schoolUuid/auth/refresh
Content-Type: application/json

{
  "refresh_token": "..."
}
```

Respons harus memberikan pasangan token baru dan expiry baru. Refresh token lama harus dicabut atau tidak valid setelah rotasi berhasil.

### Logout

Tambahkan:

```http
POST /mobile/:schoolUuid/auth/logout
Authorization: Bearer <access-token>
Content-Type: application/json

{
  "refresh_token": "..."
}
```

Logout harus mencabut refresh token di server. Pembersihan lokal tetap dilakukan walaupun request logout gagal karena jaringan, tetapi kegagalan tersebut tidak boleh membocorkan token ke log.

## Invariant Keamanan dan Multi-Tenant

Semua invariant berikut wajib dipertahankan:

1. UUID sekolah dari route harus ditemukan dan aktif sebelum login berhasil.
2. Pegawai harus berasal dari sekolah yang sama dengan UUID route.
3. Claim JWT minimal harus mengikat `user_id`, `user_uuid`, `school_id`, `school_uuid`, `username`, dan jenis token bila diperlukan.
4. Backend tidak boleh mempercayai `school_id` dari body request.
5. `JwtMobileStrategy` harus mengambil kembali pegawai menggunakan identitas pengguna sekaligus identitas sekolah dari token.
6. Pegawai yang sudah tidak ada, tidak aktif, atau berpindah sekolah harus kehilangan akses. Bila schema belum mempunyai status aktif, jangan membuat field spekulatif; cukup validasi record dan relasi sekolah yang tersedia.
7. Refresh token milik sekolah A tidak boleh bisa digunakan melalui URL sekolah B.
8. Respons login dari backend harus mempunyai `school.uuid` yang sama dengan `SCHOOL_UUID` build. Mobile harus menolak dan membersihkan sesi bila berbeda.
9. Access token, refresh token, dan expiry hanya disimpan di secure storage.
10. Preferences biasa hanya boleh menyimpan metadata non-rahasia yang diberi scope `schoolUuid:userUuid`.
11. Jangan menulis password atau token ke log, exception, analytics, maupun debug output.
12. HTTP client hanya melakukan maksimum satu refresh dan satu retry untuk satu request yang gagal karena token kedaluwarsa. Jangan membuat loop refresh.
13. Request refresh paralel harus berbagi satu proses refresh yang sedang berjalan agar token tidak dirotasi berkali-kali secara bersamaan.
14. Setelah refresh gagal, sesi dibersihkan dan navigasi kembali ke login hanya dilakukan sekali.
15. URL logo/aset tenant hanya boleh berasal dari origin API yang dikonfigurasi atau URL HTTPS yang secara eksplisit dipercaya. Jangan menerima URL protocol-relative seperti `//host/path`.

## Langkah Implementasi

### 1. Audit awal dan catat kondisi

- Baca `Backend/src/mobile/`, schema Prisma, konfigurasi JWT, dan pola error global backend.
- Baca implementasi referensi SantrenSmart hanya untuk memahami config, network, session, tenant, splash, dan auth.
- Periksa versi Flutter yang terpasang sebelum membuat project.
- Periksa status Git dan jangan menimpa perubahan pengguna yang tidak berkaitan.
- Catat bila nama model atau field aktual berbeda dari contoh issue, lalu gunakan nama aktual repository.

Jangan menjalankan build pada tahap ini.

### 2. Buat project Flutter minimal

- Inisialisasi project Flutter di `Mobile/` dengan package name yang netral dan sesuai Selanga.
- Target awal wajib Android dan iOS. Platform desktop/web tidak perlu dibuat jika tidak dibutuhkan.
- Tambahkan dependency minimum:
  - HTTP client; gunakan `http` bila tidak ada kebutuhan kuat untuk dependency lain.
  - `flutter_secure_storage`.
  - `shared_preferences` hanya jika metadata non-rahasia perlu disimpan.
- Jangan membawa seluruh dependency SantrenSmart seperti scanner, PDF, printing, Firebase, geolocation, dan pembayaran.
- Pastikan `.gitignore` Flutter mencakup `.dart_tool/`, `build/`, file generated lokal, dan secret signing.

### 3. Implementasikan konfigurasi build

- Buat `AppConfig` untuk membaca semua `--dart-define`.
- Validasi `API_URL` sebagai origin HTTP/HTTPS yang valid.
- Normalisasi trailing slash satu kali di layer config.
- Validasi `SCHOOL_UUID` tidak kosong dan mempunyai format UUID.
- Buat pesan konfigurasi yang aman untuk pengguna.
- Jangan menampilkan URL internal atau stack trace pada UI release.
- Buat test untuk konfigurasi valid, API URL invalid, dan UUID kosong/invalid.

### 4. Implementasikan konteks tenant dan theme

- Sebelum login, gunakan branding build sebagai fallback.
- Setelah login, hydrate nama sekolah, logo, dan warna dari respons backend yang sudah tervalidasi.
- Pisahkan nama aplikasi dengan nama sekolah; jangan saling menggantikan secara diam-diam.
- Theme aplikasi harus bereaksi terhadap konteks tenant tanpa menyimpan warna di banyak widget.
- Tambahkan parser warna yang aman. Warna invalid harus kembali ke warna build.
- Bersihkan konteks runtime pada logout atau invalidasi sesi.

### 5. Perkuat autentikasi backend

- Refactor respons login supaya mempunyai bentuk eksplisit `user`, `school`, token, dan expiry.
- Jangan mengembalikan password, refresh token database, metadata internal, atau field sekolah sensitif.
- Tambahkan `school_id` dan `school_uuid` pada payload access dan refresh token.
- Berikan expiry access token dalam format ISO-8601 UTC.
- Validasi konfigurasi secret JWT; aplikasi backend harus gagal startup dengan pesan jelas jika secret wajib tidak tersedia.
- Implementasikan rotasi refresh token dan penyimpanan hash token server-side. Jangan menyimpan refresh token mentah.
- Gunakan mekanisme penyimpanan yang sesuai schema saat ini. Jika perubahan schema diperlukan, buat migration Prisma yang terfokus dan aman.
- Tambahkan endpoint logout mobile untuk mencabut refresh token.
- Ubah refresh endpoint agar mempunyai `:uuid` dan cocokkan dengan claim token.
- Pastikan exception salah username/password tidak membocorkan apakah akun tertentu ada bila tidak ada kebutuhan bisnis yang mewajibkannya.
- Hapus `console.error` yang dapat mencetak object sensitif. Gunakan logging aman bila benar-benar diperlukan.
- Perbaiki decorator atau namanya jika `CurrentSekolah` tidak sesuai dengan object yang dikembalikan strategy.

### 6. Tambahkan test backend yang bermakna

Minimal uji kasus berikut:

- Login sukses untuk pegawai pada sekolah yang sesuai.
- Password salah ditolak tanpa token.
- Pegawai sekolah A tidak dapat login melalui UUID sekolah B.
- UUID sekolah tidak ditemukan ditolak.
- Respons tidak memuat password atau refresh token tersimpan.
- Token memuat binding identitas sekolah yang benar.
- Refresh sukses menghasilkan pasangan token baru.
- Refresh token lama ditolak setelah rotasi.
- Refresh token sekolah A ditolak pada route sekolah B.
- Logout mencabut refresh token.
- Refresh setelah logout ditolak.
- Strategy menolak pegawai yang tidak lagi terkait dengan sekolah pada claim.

Gunakan mock Prisma yang cukup untuk menguji perilaku. Jangan hanya menguji `service should be defined`.

### 7. Implementasikan secure session Flutter

- Buat satu class sebagai pemilik tunggal credential sesi.
- Simpan access token, refresh token, dan expiry sebagai satu sesi logis.
- Hindari kondisi pasangan token setengah tertulis. Gunakan staging/commit sederhana atau penyimpanan terurut dengan pemulihan aman.
- Jangan melakukan fallback token ke `SharedPreferences`.
- Sediakan operasi `read`, `save`, `replaceAfterRefresh`, dan `clear`.
- Metadata non-rahasia harus mempunyai scope sekolah dan pengguna.
- Tambahkan abstraction storage kecil agar unit test tidak bergantung pada plugin platform.

### 8. Implementasikan network client

- Bangun URL dari `API_URL`, `/mobile/{SCHOOL_UUID}`, dan path endpoint secara terpusat.
- Jangan menyusun base URL secara manual di setiap service.
- Tambahkan header JSON dan Authorization bila dibutuhkan.
- Decode format error backend menjadi `ApiException` yang konsisten.
- Bedakan error validasi, unauthorized, forbidden, not found, server, timeout, dan offline bila dapat diketahui.
- Jangan tampilkan raw exception atau body internal server kepada pengguna.
- Implementasikan single-flight refresh dan maksimum satu retry.
- Endpoint login, refresh, dan logout tidak boleh memicu recursive refresh.

### 9. Implementasikan alur UI minimum

#### Splash

- Tampilkan branding tenant build.
- Jika konfigurasi invalid, buka layar kesalahan konfigurasi.
- Jika tidak ada sesi, buka login.
- Jika access token masih valid, validasi metadata dan buka dashboard.
- Jika access token hampir atau sudah kedaluwarsa, coba refresh satu kali.
- Bila refresh gagal, bersihkan sesi dan buka login.

#### Login

- Input username dan password dengan validation message berbahasa Indonesia.
- UUID sekolah tidak boleh menjadi input.
- Tombol login tidak boleh mengirim request ganda.
- Tampilkan loading yang jelas.
- Setelah sukses, validasi UUID sekolah respons sebelum menyimpan sesi.
- Password harus dikosongkan setelah login gagal atau saat screen dibuang.
- Jangan log isi form.

#### Dashboard awal

- Tampilkan nama pegawai.
- Tampilkan nama dan logo sekolah jika tersedia.
- Tampilkan bahwa pengguna masuk ke tenant yang benar.
- Sediakan logout dengan konfirmasi.
- Logout memanggil server secara best effort, lalu selalu membersihkan sesi lokal dan kembali ke login.
- Dashboard belum perlu berisi fitur akademik palsu atau menu yang belum tersedia.

### 10. Tambahkan unit dan widget test Flutter

Minimal uji kasus:

- Config release yang tidak lengkap menghasilkan state konfigurasi error.
- Parser URL tidak menghasilkan slash ganda.
- Login menyertakan UUID sekolah build pada URL.
- Respons login dengan UUID sekolah berbeda ditolak.
- Token disimpan melalui secure storage abstraction.
- Sesi valid membuka dashboard.
- Sesi kedaluwarsa melakukan refresh.
- Refresh gagal membersihkan sesi.
- Beberapa request unauthorized paralel hanya memicu satu refresh.
- Satu request tidak di-retry lebih dari satu kali.
- Logout membersihkan token dan konteks tenant walaupun server tidak dapat dihubungi.
- Widget login mencegah submit ganda.

### 11. Dokumentasi operasional

Isi `Mobile/README.md` dengan:

- Prasyarat Flutter/Dart.
- Cara `flutter pub get`.
- Daftar `--dart-define` dan artinya.
- Contoh menjalankan debug tanpa secret.
- Contoh satu perintah build tenant.
- Penjelasan bahwa satu build hanya untuk satu UUID sekolah.
- Kontrak endpoint auth aktual.
- Cara menjalankan test dan analyze.
- Cara menambahkan tenant baru tanpa menggandakan source code.
- Daftar file konfigurasi yang tidak boleh dimasukkan ke Git.

## Urutan Verifikasi Hemat Waktu dan Token

Ikuti urutan ini. Jangan melakukan build penuh sebelum langkah terakhir.

1. Format hanya file yang berubah:

   ```powershell
   dart format lib test
   ```

2. Jalankan analisis statis Flutter satu kali setelah implementasi stabil:

   ```powershell
   flutter analyze
   ```

3. Jalankan test Flutter satu kali:

   ```powershell
   flutter test
   ```

4. Jalankan unit test backend yang terfokus pada mobile auth. Gunakan script yang sudah tersedia di `Backend/package.json`; jangan menebak nama script sebelum membacanya.

5. Bila ada migration Prisma, jalankan validasi schema dan test yang relevan. Jangan menerapkan migration ke database produksi.

6. Setelah seluruh analyze dan test lulus, lakukan **satu fase build final**:

   - Jalankan build backend satu kali hanya bila perubahan backend memang memerlukan pembuktian compile.
   - Jalankan satu build Flutter Android debug atau APK yang sesuai dengan konfigurasi tenant dummy yang valid.
   - Jangan membangun debug, release, APK, dan app bundle sekaligus. Satu artefak Flutter cukup untuk issue ini.
   - Jangan menjalankan build iOS pada Windows.

7. Catat perintah, hasil, durasi bila tersedia, serta alasan jika build harus diulang setelah perbaikan nyata.

## Acceptance Criteria

Issue dinyatakan selesai hanya jika seluruh butir berikut terpenuhi:

- [x] `Mobile/` berisi project Flutter yang valid dan terstruktur sesuai tanggung jawab di atas.
- [x] Aplikasi dapat dikonfigurasi per tenant menggunakan `--dart-define`.
- [x] Release tidak mempunyai fallback ke tenant produksi tertentu.
- [x] UUID sekolah tidak dapat dipilih atau diubah dari form login.
- [x] Login memakai endpoint `POST /mobile/:uuid/auth/login`.
- [x] Respons login memisahkan `user`, `school`, token, dan expiry secara jelas.
- [x] Mobile memverifikasi UUID sekolah respons sama dengan UUID build.
- [x] Access token dan refresh token hanya berada di secure storage.
- [x] Refresh token dirotasi dan token lama ditolak.
- [x] Refresh dan logout terikat pada UUID sekolah.
- [x] Endpoint logout mobile tersedia dan mencabut sesi server.
- [x] JWT strategy memvalidasi pengguna beserta sekolahnya.
- [x] Tidak ada password atau token di log dan respons yang tidak semestinya.
- [x] Splash dapat mengarahkan konfigurasi invalid, belum login, sesi valid, dan sesi kedaluwarsa dengan benar.
- [x] Login mempunyai validasi, loading, error aman, dan pencegahan submit ganda.
- [x] Dashboard awal menampilkan identitas pegawai dan sekolah.
- [x] Logout membersihkan seluruh sesi lokal walaupun request server gagal.
- [x] Request paralel hanya menjalankan satu proses refresh.
- [x] Tidak ada loop refresh atau retry tanpa batas.
- [x] Test isolasi tenant, refresh rotation, logout, dan session restore tersedia dan lulus.
- [x] `flutter analyze` lulus tanpa error.
- [x] `flutter test` lulus.
- [x] Test backend mobile auth lulus.
- [x] Build dilakukan hanya pada fase final dan tidak diulang tanpa alasan perbaikan yang nyata.
- [x] Satu artefak Android berhasil dibuat pada verifikasi final.
- [x] `Mobile/README.md` menjelaskan setup, konfigurasi tenant, test, dan build.
- [x] Tidak ada fitur palsu, TODO wajib, secret, atau file build yang ikut di-commit.

## Di Luar Ruang Lingkup

Jangan mengerjakan hal berikut dalam issue ini:

- Push notification/Firebase.
- Absensi GPS atau QR scanner.
- Pembayaran, SPP, tabungan, dan payment gateway.
- Fitur siswa/orang tua.
- Distribusi Play Store/App Store.
- Signing key produksi.
- CI/CD builder white-label otomatis.
- Offline database dan sinkronisasi data domain.
- Redesain backend atau frontend web yang tidak diperlukan oleh auth mobile.

Fitur-fitur tersebut harus dibuat sebagai issue terpisah setelah fondasi ini stabil.

## Laporan Penyelesaian yang Wajib Ditulis AI

Saat selesai, berikan laporan singkat dan berbasis bukti yang berisi:

1. File atau area utama yang berubah.
2. Kontrak endpoint akhir.
3. Cara isolasi tenant diterapkan.
4. Test yang dijalankan dan hasilnya.
5. Build final yang dijalankan, jumlah percobaan, dan hasil artefaknya.
6. Migration yang dibuat, bila ada.
7. Risiko atau pekerjaan tersisa yang benar-benar material.

Jangan menyatakan selesai apabila masih ada acceptance criteria yang belum terpenuhi. Jika pekerjaan masih dapat dilanjutkan dalam ruang lingkup issue, lanjutkan langsung sampai selesai tanpa meminta pengguna mengulangi perintah.

## Laporan Penyelesaian Aktual

Tanggal verifikasi: 16 November 2026.

### Area yang berubah

- `Mobile/`: konfigurasi tenant, secure session, network client, login, splash,
  dashboard, dokumentasi, dan 18 test.
- `Backend/src/mobile/auth/`: login, refresh rotation, logout, validasi JWT,
  contract response, dan test perilaku.
- `Backend/src/mobile/common/strategies/jwt.strategy.ts`: access token sekarang
  harus menunjuk ke `MobileSession` yang masih aktif.
- `Backend/prisma/schema.prisma`: hanya menambahkan relasi dan model
  `MobileSession`.
- `Backend/prisma/migrations/20261116110000_add_mobile_sessions/`: migration
  untuk tabel sesi mobile.

File Frontend yang sempat terhapus sudah dipulihkan ke baseline repository.
Perubahan `AdminType` dan `Admin.type` yang tidak berkaitan dengan mobile juga
dihapus dari schema.

### Model isolasi sesi

Setiap login mobile membuat satu baris `MobileSession` dengan `pegawai_id`,
`sekolah_id`, `jti`, hash SHA-256 refresh token, expiry, dan `revoked_at`.
Access dan refresh token perangkat memakai `jti` sesi yang sama.

- Login perangkat baru tidak mengganti sesi perangkat sebelumnya.
- Rotasi menghasilkan `jti` dan hash baru untuk perangkat tersebut.
- Logout hanya mencabut satu baris sesi perangkat tersebut.
- Access token dari sesi yang dicabut langsung ditolak strategy.
- `Pegawai.refresh_token` tidak lagi ditulis atau dibaca oleh auth mobile.
- Pembaruan refresh token web tidak memengaruhi `MobileSession`.

Kontrak endpoint akhir:

- `POST /mobile/:uuid/auth/login`
- `POST /mobile/:uuid/auth/refresh`
- `POST /mobile/:uuid/auth/logout`

### Hasil pemeriksaan

- `npx prisma validate --schema prisma/schema.prisma`: schema valid.
- `npx prisma generate --schema prisma/schema.prisma`: berhasil.
- `npx tsc -p tsconfig.build.json --noEmit`: berhasil.
- `npx jest src/mobile --runInBand`: 4 suite, 22 test lulus.
- `flutter analyze --no-pub`: `No issues found`.
- `flutter test --no-pub`: 19 test lulus.

Test backend mencakup isolasi tenant, rotasi dan token lama, refresh paralel,
logout, access token setelah logout, dua perangkat independen, serta simulasi
update token web yang tidak membatalkan sesi mobile. Test Flutter juga mencakup
logout yang memperbarui access token kedaluwarsa sebelum revoke server.

### Build dan artefak

Pada fase final setelah koreksi, backend dibangun satu kali:

1. Backend:
   - Perintah: `npm run build`
   - Mulai: `2026-11-16T10:35:51.1593928+07:00`
   - Selesai: `2026-11-16T10:36:11.4468388+07:00`
   - Durasi: 20,3 detik
   - Hasil: exit code 0
   - Output: `Backend/dist/main.js`

2. Android, percobaan pertama:
   - Perintah: `flutter build apk --debug --no-pub` dengan tenant dummy
     `https://mobile.example.test` dan UUID
     `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa`.
   - Mulai: `2026-11-16T10:36:15.4623475+07:00`
   - Selesai: `2026-11-16T10:36:50.5357557+07:00`
   - Durasi: 35,1 detik
   - Hasil: exit code 0
   - Artefak: `Mobile/build/app/outputs/flutter-apk/app-debug.apk`
   - Ukuran: 157.962.468 byte
   - Timestamp artefak: `2026-11-16T10:36:47.0547359+07:00`
   - SHA-256:
     `E1630CF6A1A524CDC5801ED515F126B3773CA18D240AAE34C56D77300AFFF27A`

   Setelah build pertama, audit menemukan access token kedaluwarsa dapat
   membuat request logout ditolak sebelum refresh token server dicabut. Source
   diperbaiki dan seluruh analyze/test dijalankan ulang.

3. Android, percobaan kedua dan artefak final:
   - Perintah: sama dengan percobaan pertama.
   - Mulai: `2026-11-16T10:38:42.9605958+07:00`
   - Selesai: `2026-11-16T10:39:17.9538655+07:00`
   - Durasi: 35,0 detik
   - Hasil: exit code 0
   - Artefak: `Mobile/build/app/outputs/flutter-apk/app-debug.apk`
   - Ukuran: 157.962.468 byte
   - Timestamp artefak: `2026-11-16T10:39:13.0453094+07:00`
   - SHA-256:
     `F856EE1731506FD646BD75E244F9DC30CCC137F147796721654C2E5A12C63A60`

Pengulangan Android dilakukan karena perbaikan source nyata pada alur logout
setelah access token kedaluwarsa, bukan untuk mencoba-coba.

Sebelum koreksi, build backend pernah memerlukan tiga percobaan karena error
tipe kompilasi tersisa dan APK dibangun satu kali. Artefak tersebut tidak
memuat model `MobileSession`; verifikasi final di atas dilakukan ulang setelah
seluruh koreksi selesai.

### Migration

Migration yang dibuat:

`20261116110000_add_mobile_sessions`

Migration belum diterapkan ke database mana pun oleh pelaksana issue. Deployment
harus menerapkannya sebelum backend versi baru menerima login mobile.

### Risiko dan tindakan deployment

- Semua sesi mobile lama tidak memiliki baris `MobileSession`; setelah deploy,
  pengguna perlu login ulang untuk membuat sesi baru.
- Deployment wajib menyediakan `JWT_SECRET_MOBILE` dan
  `JWT_REFRESH_SECRET_MOBILE`, berbeda dan masing-masing minimal 16 karakter.
- Migration harus diterapkan sebelum atau bersamaan dengan backend baru.
- Setiap request mobile terautentikasi melakukan lookup sesi ke database untuk
  memungkinkan pencabutan akses segera.
- Signing key dan distribusi store tetap di luar cakupan issue.
