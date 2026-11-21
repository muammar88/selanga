# Issue 019 — Redesain Login Mobile Mengikuti SantrenSmart dengan Palet Frontend Selanga

## Status

`IN PROGRESS` — koreksi kontras dan tes login sukses sudah diterapkan serta lulus analyze/test. APK debug yang tersedia dibangun sebelum koreksi dan belum memuat perubahan terbaru; build kedua belum dijalankan karena issue membatasi satu build artefak tanpa instruksi baru.

## Tujuan dan masalah

Halaman `Mobile/lib/features/auth/presentation/login_screen.dart` saat ini menempatkan logo, judul, dan formulir dalam satu kartu di tengah layar. Pengguna ingin komposisinya mengikuti login Mobile SantrenSmart: header berwarna di atas, logo dalam lingkaran putih, dan kartu formulir membulat yang sedikit menumpuk pada bagian bawah header. Warna tetap berasal dari aplikasi Frontend Selanga.

Hasil akhir harus berupa halaman login pegawai yang berfungsi penuh, responsif terhadap keyboard dan ukuran layar, serta mempertahankan autentikasi dan isolasi tenant yang sudah ada.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue dan instruksi repository yang berlaku. Jalankan `git status --short` sebelum mengedit. Pertahankan perubahan pengguna; jangan reset, checkout massal, atau format seluruh repository.
2. **Langsung implementasikan sampai selesai. Jangan terlalu banyak bertanya.** Gunakan keputusan dan asumsi dalam issue sebagai default. Jangan meminta konfirmasi ulang untuk radius, jarak, teks, ikon, urutan kerja, atau pilihan komponen Flutter rutin.
3. **Jika ada langkah atau kriteria selesai yang belum dikerjakan dan masih dapat dikerjakan, langsung kerjakan.** Jangan berhenti dengan menawarkan untuk melanjutkan. Jika satu pemeriksaan terhambat perangkat atau akses, kerjakan bagian lain yang tidak bergantung padanya dan catat hambatan secara spesifik.
4. Bertanya hanya untuk keputusan material tentang keamanan, data, kontrak publik, biaya, atau tindakan sulit dibatalkan yang belum diotorisasi. Jangan mengarang kredensial atau konfigurasi produksi.
5. Telusuri perilaku dan sumber warna sebelum mengedit. Gunakan kembali implementasi yang benar dan tempatkan perubahan pada lapisan pemiliknya. Jangan menyalin sistem autentikasi proyek referensi.
6. Gunakan Flutter Material dan dependency yang sudah terpasang. Tidak perlu menambah package ikon, framework UI, layanan font, atau sistem theme baru.
7. **Build artefak aplikasi hanya SATU KALI, di akhir seluruh implementasi dan pemeriksaan sebelum build.** Jangan build setiap langkah, tiga kali, atau mengulangi build melalui jalur lain.
8. Untuk issue ini pilih satu artefak Android debug: `flutter build apk --debug` dari `Mobile`. Jangan dilanjutkan dengan appbundle, release APK, Windows, iOS, Gradle langsung, Docker, atau pemicu CI yang membuat artefak tambahan. Jangan menjalankan `flutter run` sebelum build final karena dapat memicu build aplikasi tambahan.
9. Formatting, `flutter analyze`, dan `flutter test` bukan build artefak untuk aturan ini. Jalankan pemeriksaan terarah seperlunya sebelum build final; hindari pengulangan tanpa perubahan atau kegagalan baru.
10. Jika build final gagal, baca error dan perbaiki penyebab dalam lingkup, lalu gunakan pemeriksaan statis/tes terarah tanpa build kedua. Catat build gagal dan perubahan setelahnya. Jangan klaim build lulus atau tandai issue `DONE`. Build ulang memerlukan instruksi baru pengguna.
11. Jangan deploy, commit, push, mengubah backend/Frontend, atau mengedit proyek SantrenSmart dalam issue ini.
12. Perbarui checklist dan hasil pemeriksaan berdasarkan bukti nyata. Jangan mengarang hasil login, screenshot, hasil tes, atau keberhasilan build.

## Sumber yang harus dibaca

Path berikut relatif terhadap `D:\PROJECT\Selanga`, kecuali referensi eksternal:

| Sumber | Tujuan pembacaan |
| --- | --- |
| `Mobile/lib/features/auth/presentation/login_screen.dart` | Form, validasi, loading, error, dan submit saat ini |
| `Mobile/lib/core/theme/app_colors.dart`, `app_theme.dart` | Warna netral dan styling tema yang sudah tersedia |
| `Mobile/lib/core/config/app_config.dart` | Warna compile-time dan konfigurasi tenant |
| `Mobile/lib/core/tenant/tenant_context.dart` | Warna runtime, identitas sekolah, dan fallback |
| `Mobile/lib/shared/widgets/tenant_logo.dart` | Logo tenant, fallback asset, dan semantics |
| `Mobile/lib/app/app.dart`, `app_router.dart` | Pemasangan tema, login, dan navigasi dashboard |
| `Mobile/lib/core/session/session_refresher.dart` | Kontrak controller; telusuri implementasi login yang dipanggil bila perlu |
| `Mobile/test/login_screen_test.dart`, `test_helpers.dart` | Harness dan regresi login yang sudah ada |
| `Mobile/test/app_config_test.dart`, `tenant_logo_test.dart`, `splash_routing_test.dart` | Pemeriksaan terkait jika konfigurasi/branding/routing disentuh |
| `Mobile/README.md` | Cara konfigurasi dan build yang benar |
| `Frontend/src/themes/default/theme.css`, `LoginPegawai.vue` | Acuan palet Frontend default aktual |
| `Frontend/tailwind.config.js`, `Frontend/src/themes/sma9abdya/LoginPegawai.vue` | Memahami bahwa Frontend memiliki beberapa tema; bukan perintah mengubah semuanya |

Referensi eksternal, hanya untuk dibaca:

```text
D:\PROJECT\NODEJS\santrensmart\apps\Mobile\lib\features\auth\login_screen.dart
D:\PROJECT\NODEJS\santrensmart\apps\Mobile\lib\features\auth\widgets\login_brand_header.dart
D:\PROJECT\NODEJS\santrensmart\apps\Mobile\lib\shared\widgets\custom_text_field.dart
D:\PROJECT\NODEJS\santrensmart\apps\Mobile\lib\shared\widgets\primary_button.dart
```

Jika path referensi tidak dapat diakses, lanjutkan memakai spesifikasi komposisi di issue ini. Jangan terhenti karena proyek eksternal tidak tersedia.

## Temuan awal dan invariant

Temuan dari source saat issue dibuat, bukan hasil menjalankan aplikasi:

- Login Selanga hanya meminta username dan password akun pegawai; tidak ada kategori Wali/Guru/Merchant.
- `_submit()` mencegah submit ganda, melakukan validasi, men-trim username, dan mengirim password asli tanpa trim.
- Password dibersihkan setelah login sukses maupun gagal. Error API memakai `safeMessage`; error umum memiliki pesan aman.
- Navigasi memakai `AppRouter.openDashboard` setelah controller mempunyai sesi dan widget masih mounted.
- Pesan awal seperti sesi berakhir ditampilkan melalui `initialMessage`. Error memiliki `Semantics(liveRegion: true)`.
- Key pengujian yang sudah ada: `login-username`, `login-password`, dan `login-submit`.
- `AppTheme.fromTenant` menerima warna dari `TenantContext`. Warna runtime yang valid mengalahkan warna konfigurasi build. Konfigurasi awal saat ini memakai navy `0xFF0F2155` dan putih.
- Identitas/logo runtime belum tentu tersedia sebelum login. Jangan menampilkan nama sekolah karangan atau menambah request/endpoint untuk memenuhi tampilan.

Pertahankan seluruh invariant tersebut. Jangan mengubah payload, endpoint, token, refresh session, isolasi UUID sekolah, aturan akses, atau pembersihan password demi redesain.

## Keputusan desain dan warna

Pengguna belum memilih satu dari beberapa tema Frontend secara eksplisit. **Asumsi kerja issue ini: Frontend yang dimaksud adalah tema default terbaru dengan hijau–krem.** Gunakan asumsi ini tanpa meminta konfirmasi rutin; instruksi pengguna yang lebih baru tetap mengalahkannya.

| Peran | Acuan Frontend default |
| --- | --- |
| Warna utama bawaan | `#173F35` |
| Latar login | `#F7F4ED` |
| Kartu/permukaan | `#FFFFFF` |
| Aksen dekoratif | `#9A4F32` |
| Teks utama | `#202A25` |
| Teks sekunder | `#59635D` |
| Garis/border | `#DCDDD3` |
| Permukaan hijau lembut | `#E6ECE7` |

Aturan penerapan:

1. Pertahankan prioritas warna tenant: runtime valid → konfigurasi build → fallback. Jangan mendeteksi warna navy sebagai tanda bahwa tenant tidak dikonfigurasi; navy bisa merupakan pilihan sah sekolah.
2. Untuk build tanpa override, ubah fallback warna utama di pemiliknya (`AppConfig`) menjadi hijau default. Nilai `PRIMARY_COLOR` yang diberikan eksplisit harus tetap dihormati. `SECONDARY_COLOR` yang sudah ada tetap bekerja; tidak perlu mengubah putih menjadi terakota.
3. Header, tombol, dan border fokus memakai warna utama efektif tenant. Aksen terakota hanya dekorasi kecil; jangan memakainya untuk menimpa identitas tenant atau status error.
4. Warna latar/teks netral login mengikuti tabel. Tempatkan token login secara lokal atau dalam pemilik tema yang tepat. Jangan mengubah semua layar melalui token global tanpa kebutuhan. Jika fallback primary memengaruhi splash/dashboard, periksa dampaknya dan dokumentasikan.
5. Jangan menambahkan pemilih tema, pemetaan `theme_path`, endpoint branding publik, atau konfigurasi baru. Mobile belum memiliki kontrak pemetaan tema Frontend otomatis; issue ini tidak membangunnya.
6. Jaga kontras teks normal minimal 4.5:1 dan teks besar minimal 3:1. Untuk warna tenant yang terang, pilih warna teks/ikon header dan tombol berdasarkan kontras; jangan selalu memaksa putih. Garis/dekorasi tidak menjadi satu-satunya penanda error atau fokus.

## Komposisi yang harus dibuat

Urutan vertikal:

```text
Header berwarna utama efektif tenant
  Dekorasi lingkaran tipis, tidak interaktif
  Logo dalam wadah putih berbentuk lingkaran
  Nama aplikasi dari tenant.appName
  Nama sekolah jika tersedia; jika belum, "Portal Pegawai Sekolah"

Kartu putih yang overlap bagian bawah header sekitar 24–30 px
  Selamat Datang
  Gunakan akun pegawai sekolah Anda untuk masuk.
  Pesan awal/error bila ada
  Label Username + input dengan ikon pengguna
  Label Kata sandi + input dengan ikon kunci dan tombol visibilitas
  Tombol Masuk selebar form

Latar krem dan ruang bawah yang cukup
```

- Logo sekitar 64–80 px; gunakan `TenantLogo` Selanga yang sudah ada, dengan `BoxFit.contain` dan fallback aslinya. Wadah lingkaran tidak boleh memotong isi logo.
- Padding horizontal sekitar 16–24 px; kartu dibatasi lebar sekitar 480–520 px pada tablet/layar lebar.
- Sudut atas kartu sekitar 28–32 px, sudut bawah sekitar 20–24 px, bayangan lembut. Input/tombol sekitar 12–14 px.
- Header lebih ringkas pada layar pendek atau skala teks besar. Jangan memakai tinggi tetap yang memotong nama, judul, pesan, atau input.
- Konten dapat digulir saat keyboard terbuka. Safe area, status bar, navigation bar, dan target sentuh minimal 48 px diperhatikan.
- Tombol visibilitas memiliki tooltip/label aksesibel sesuai status. Kata sandi tersembunyi saat awal, saran keyboard/autocorrect tetap nonaktif untuk password.
- Saat request berjalan: cegah submit ganda, nonaktifkan input/toggle yang relevan, dan tampilkan indikator jelas. Gunakan tombol loading yang sudah cukup; tidak perlu menyalin overlay referensi.
- Tidak perlu menyalin kategori akun SantrenSmart, slogan pesantren, binding push notification, dependency Tabler, fitur lupa kata sandi, atau link bantuan tanpa layanan nyata.
- Hindari animasi yang tidak diperlukan. Bila ada animasi, hormati pengaturan pengurangan animasi perangkat.

## Langkah implementasi

### 1. Audit terarah sebelum edit

1. Periksa status git dan file sumber di atas.
2. Telusuri konfigurasi → TenantContext → AppTheme → LoginScreen, serta submit → controller → navigasi. Pastikan fallback warna dan state error/loading dipahami.
3. Baca komponen header referensi, bukan hanya file login utamanya.
4. Catat file yang memang perlu diubah. Jangan mengubah seluruh theme aplikasi atau backend untuk kebutuhan layout lokal.

Hasil: keputusan sumber warna dan invariant dicatat singkat di bagian progres.

### 2. Terapkan warna dan struktur halaman

1. Ubah fallback primary default pada pemilik konfigurasi sesuai keputusan warna. Pertahankan override build/runtime dan perbarui contoh dokumentasi yang menyebut warna bawaan bila perlu; contoh navy yang disengaja boleh tetap sebagai contoh tenant khusus.
2. Gunakan kembali input theme, `FilledButton`, dan `TenantLogo` bila sudah mencukupi.
3. Susun header dan kartu overlap dengan layout scroll yang aman. Bila overlap memakai transform/stack, pastikan hit testing kontrol, tinggi konten, dan ruang bawah tetap benar.
4. Header boleh diekstrak sebagai widget lokal fitur auth bila membantu keterbacaan. Jangan membuat service/registry/interface baru untuk satu halaman.
5. Terapkan spacing dan warna sesuai komposisi. Tidak perlu menyalin font web atau menambah dependency; pakai font Flutter yang tersedia.

Hasil: bentuk mengikuti referensi dengan identitas Selanga dan tenant tetap dihormati.

### 3. Selesaikan interaksi dan aksesibilitas

1. Pertahankan form validation, autofill username/password, next → fokus password, dan done → submit. Gunakan `AutofillGroup` bila sesuai.
2. Tambahkan state visibilitas password dan tombol aksesibelnya. Pertahankan key input/tombol lama agar pengujian tidak kehilangan kontrak.
3. Pertahankan `initialMessage`, pesan API aman, live region, pembersihan password, mounted check, dan navigasi dashboard yang sudah benar.
4. Error/validasi panjang harus membungkus teks dan tidak membuat overflow. Jangan mengurangi keamanan atau menampilkan sukses lokal palsu.

Hasil: redesain berfungsi penuh pada sukses, gagal, validasi kosong, dan request tertunda.

### 4. Verifikasi sebelum satu build final

1. Format hanya file Dart yang diubah.
2. Jalankan `flutter analyze` dari `Mobile` setelah perubahan lengkap. Bedakan error baru dan error lama di luar lingkup.
3. Perbarui `Mobile/test/login_screen_test.dart` seperlunya: cegah submit ganda, bersihkan password setelah gagal, validasi kosong, visibilitas password, dan pesan sesi berakhir tetap terlihat. Gunakan fake controller; jangan membutuhkan akun produksi.
4. Tambahkan pemeriksaan widget layout untuk lebar 320 dan 360 px, layar pendek, keyboard terbuka melalui viewInsets, dan skala teks 1.5–2.0. Pastikan tombol dapat digulir hingga terlihat/ditap dan tidak ada overflow. Gunakan `ensureVisible` saat layout baru memerlukan scroll; jangan menghapus assertion perilaku lama.
5. Periksa override warna tenant tetap dipakai, termasuk primary terang agar label terbaca. Jika mengubah fallback config, sesuaikan tes konfigurasi yang relevan.
6. Jalankan tes login dan tes terkait file yang disentuh dalam satu pemanggilan terarah bila memungkinkan. Tambahkan tes logo/routing/config hanya bila relevan; jangan full suite berulang tanpa alasan.
7. Review diff: tidak ada dependency baru, perubahan auth, request tambahan, hardcoded sekolah, log password/token, atau file proyek referensi yang teredit.
8. Jika runtime visual belum tersedia, lakukan pemeriksaan widget di atas dan catat batas pemeriksaan. Jangan menjalankan build tambahan hanya untuk memperoleh screenshot.

Hasil: pemeriksaan tanpa build artefak selesai, semua perbaikan dalam lingkup diterapkan.

### 5. Build tepat satu kali dan tutup dengan bukti

1. Pastikan langkah 1–4 lengkap, kemudian jalankan **sekali saja** dari `Mobile`:

   ```powershell
   flutter build apk --debug
   ```

2. Perintah ini memakai konfigurasi debug lokal yang memang sudah disediakan aplikasi. Jika sesi sudah memiliki konfigurasi tenant uji yang valid, boleh tambahkan `--dart-define` yang sesuai dalam satu perintah tersebut. Jangan memasukkan secret ke dokumen/log dan jangan membuat UUID/domain produksi karangan.
3. Catat perintah aktual, exit code, hasil, dan lokasi APK bila berhasil. APK debug default tidak membuktikan login ke backend/sekolah produksi.
4. Bila perangkat tersedia, pemeriksaan visual dapat memakai APK yang sama melalui instalasi langsung tanpa menjalankan `flutter run` atau build lagi. Jangan instal pada perangkat pribadi tanpa otorisasi yang diperlukan.
5. Bila build gagal, ikuti aturan build gagal di awal issue. Bila build terhalang toolchain/izin, catat penyebab spesifik; jangan mengklaim selesai.
6. Perbarui checklist dan ringkasan perubahan, hasil tes/analyze/build, serta keterbatasan nyata. Hanya tandai `DONE` jika kriteria wajib terpenuhi.

## Kriteria selesai

- [x] Header berwarna, logo lingkaran, dan kartu overlap mengikuti komposisi referensi.
- [x] Palet bawaan hijau–krem sesuai Frontend default; warna tenant eksplisit/runtime tetap diprioritaskan.
- [x] Primary terang dan warna batas seperti `#808080` menghasilkan teks/ikon header dan tombol dengan kontras minimal 4,5:1.
- [x] Logo/nama aplikasi tetap berasal dari tenant dan fallback Selanga bekerja.
- [x] Hanya formulir pegawai; tidak ada pemilih kategori akun atau tombol layanan palsu.
- [x] Username, password, autofill, fokus keyboard, toggle password, dan tombol Masuk berfungsi.
- [x] Validasi, pesan sesi berakhir, error aman, loading, pencegahan submit ganda, dan pembersihan password dipertahankan.
- [x] Navigasi tetap melalui alur Selanga; autentikasi dan isolasi tenant tidak berubah.
- [x] Tidak ada overflow pada layar kecil, keyboard terbuka, teks panjang, atau skala teks besar; kontrol tetap dapat dijangkau.
- [x] Pemeriksaan statis dan tes relevan lulus; hasil dicatat secara nyata.
- [ ] APK debug final yang memuat koreksi kontras dan tes login sukses sudah dibangun. APK yang tersedia mendahului koreksi.
- [x] Issue diperbarui dengan bukti dan sisa pekerjaan nyata; tidak ada klaim pemeriksaan perangkat/backend yang belum dilakukan.

## Progres dan bukti pelaksanaan

### Implementasi

- Status implementasi: koreksi selesai, tetapi status issue tetap `IN PROGRESS` sampai artefak APK final yang memuat koreksi tersedia.
- Audit sumber warna dan invariant: `AppConfig` menjadi fallback utama, `TenantContext` tetap memprioritaskan warna runtime valid, dan `AppTheme` tetap memakai primary efektif untuk border fokus. Alur submit, `SessionManager`, pembersihan password, mounted check, serta `AppRouter.openDashboard` tidak diubah secara kontrak.
- Dampak fallback hijau: splash memakai primary efektif sehingga latar bawaannya ikut berubah menjadi hijau gelap dan tetap memakai foreground gelap/putih berdasarkan brightness. Dashboard juga memakai primary efektif. Warna runtime tenant tetap menggantikan fallback setelah sesi terverifikasi.
- File yang diubah:
  - `Mobile/lib/features/auth/presentation/login_screen.dart`
  - `Mobile/lib/core/config/app_config.dart`
  - `Mobile/test/login_screen_test.dart`
  - `Mobile/test/app_config_test.dart`
  - `Mobile/test/test_helpers.dart`
  - `Mobile/README.md`

### Koreksi pasca-review

- `_readableForeground` sekarang membandingkan kontras putih dan hitam murni. Untuk warna opaque, salah satu dari pasangan tersebut selalu memiliki rasio minimal sekitar 4,58:1; primary `#808080` memilih hitam dengan rasio sekitar 5,32:1.
- Tes widget `#808080` memeriksa warna foreground pada nama aplikasi di header dan label tombol Masuk.
- `FakeSessionController` memiliki `loginSession` opsional sehingga tes dapat membentuk sesi setelah `login()` berhasil.
- Tes login sukses memakai `AppRouter.navigatorKey`, menekan tombol Masuk, dan membuktikan `AppRouter.openDashboard` menampilkan dashboard serta menghapus halaman login dari navigator.

### Formatting dan analyze

- `dart format` dijalankan hanya pada file Dart yang diubah.
- `flutter analyze --no-pub` setelah koreksi: **lulus**, `No issues found!` dengan exit code `0`.

### Tes dan skenario

Perintah:

```powershell
flutter test test/login_screen_test.dart test/app_config_test.dart test/tenant_logo_test.dart test/splash_routing_test.dart --no-pub
```

Hasil setelah koreksi: **18 lulus, 1 terlewati**, exit code `0`. Satu tes screenshot splash terlewati karena `CAPTURE_BRAND_PROOF` tidak diaktifkan.

Skenario yang diperiksa:

- fallback primary default `0xFF173F35` dan override warna eksplisit;
- pencegahan submit ganda serta penonaktifan input/toggle saat request berjalan;
- username di-trim, password asli tetap dikirim, dan password dibersihkan setelah gagal;
- validasi field kosong tidak mengirim request;
- toggle visibilitas password beserta label aksesibilitasnya;
- pesan sesi berakhir tetap terlihat dan memiliki semantics live region;
- layout 320 px dengan keyboard terbuka dan skala teks 1.5, serta layout 360 px pada layar pendek dengan skala teks 2.0 dan teks panjang;
- primary runtime terang dan abu-abu `#808080` menghasilkan foreground kontras pada header dan tombol, tanpa overflow;
- login sukses dengan sesi valid membuka dashboard melalui navigator aplikasi;
- logo tenant/fallback dan routing sesi tetap lulus pada tes terkait.

### Build sebelumnya

- Perintah yang sudah dijalankan:

```powershell
flutter build apk --debug
```

- Hasil saat dijalankan: **lulus**, exit code `0`, durasi `37,5 detik`.
- Posisi artefak: dibangun **sebelum** koreksi kontras dan tes login sukses.
- Jumlah build artefak: **1 dari maksimum 1**; tidak ada build kedua setelah koreksi.
- Lokasi artefak: `Mobile/build/app/outputs/flutter-apk/app-debug.apk`.
- Ukuran: `179.133.059` byte.
- SHA-256: `1CEFB59C47DA757F505755C84D305A5D254D69BF1C3B3E1E07A87E48AF452918`.

### Batas pemeriksaan

- Verifikasi visual pada emulator/perangkat fisik tidak dilakukan.
- Login nyata ke backend atau tenant produksi tidak dilakukan; build debug tidak membuktikan kredensial, sesi, atau jaringan tenant nyata.
- APK yang tercatat belum memuat koreksi kontras hitam/putih dan perubahan harness tes. Build baru memerlukan instruksi baru karena batas satu build pada issue sudah terpakai.
