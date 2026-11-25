# Issue 049 - Tetapkan Palet Mobile dari Konfigurasi Build

## Status dan tujuan

- Status: `DONE` — implementasi, tiga audit, verifikasi non-build, satu build final, dan pemeriksaan perangkat yang memungkinkan selesai.
- Tanggal: 24 November 2026.
- Cakupan implementasi: aplikasi Flutter `Mobile`, tes terkait, dan dokumentasi konfigurasi mobile.
- Penghitung build implementasi: `0/1`.

Warna identitas aplikasi harus ditentukan saat build. Login, splash Flutter, dan seluruh halaman setelah login harus menggunakan palet build yang sama. Respons backend, sesi tersimpan, refresh token, maupun logout tidak boleh mengganti warna aplikasi.

Permintaan pengguna: halaman login terlihat biru tua/oranye, sedangkan halaman Absensi Pegawai setelah login terlihat biru terang. Pengguna menegaskan bahwa warna tidak boleh diambil dari backend; sumbernya harus konfigurasi saat build. Jangan menyelesaikan masalah hanya dengan mengganti warna dashboard atau mengubah warna di database.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue dan instruksi repository yang berlaku sebelum mengedit. Jalankan `git status --short`. Working tree sudah memiliki banyak perubahan pengguna; pertahankan semuanya. Jangan reset, restore massal, clean, atau format seluruh repository.
2. **Langsung kerjakan sampai tuntas dan jangan terlalu banyak bertanya.** Warna, sumber konfigurasi, cakupan, dan kebijakan build sudah diputuskan di sini. Tentukan nama helper, urutan file, dan detail rutin berdasarkan pola existing tanpa konfirmasi tambahan.
3. Bertanya hanya untuk keputusan material keamanan, data, biaya, kontrak publik, atau tindakan sulit dibatalkan yang belum diizinkan. Perangkat tidak tersedia bukan alasan menghentikan implementasi dan tes source.
4. Telusuri alur sebelum mengedit; perbaiki pada pemilik invariant, bukan dengan override warna di setiap layar. Gunakan `AppConfig`, `TenantConfig`, `TenantContext`, `AppColors`, dan `AppTheme` existing. Jangan menambah dependency, endpoint, penyimpanan tema, service, atau framework tema baru.
5. **Lakukan tepat TIGA putaran pengecekan terhadap SELURUH issue sebelum build.** Ini tiga audit berurutan, bukan tiga implementasi, tiga kali seluruh test suite, atau tiga build.
6. **Jika masih ada langkah belum dikerjakan atau hasil belum benar, langsung kerjakan lalu periksa ulang bagian terdampak.** Jangan hanya menulis saran, menawarkan kelanjutan, atau menandai selesai tanpa bukti. Koreksi dalam audit tidak memulai siklus tiga audit baru.
7. **Build aplikasi hanya SATU percobaan TOTAL, di AKHIR**, setelah implementasi, tiga audit, format, analyze, dan tes terarah selesai. Build yang gagal tetap menghabiskan jatah `1/1`.
8. Jangan menjalankan `flutter run`, build lewat IDE, Gradle langsung, build pendahuluan, release, appbundle, iOS, Windows, Frontend/Backend build, Docker build, atau memicu CI. `flutter analyze` dan `flutter test` untuk verifikasi source diperbolehkan; bukan pembuatan APK.
9. Setelah satu percobaan build, jangan build ulang. Bila perlu, perbaiki source dalam scope dan verifikasi dengan analyze/tes terarah; jelaskan bila APK tidak memuat source terbaru. Build berikutnya membutuhkan instruksi baru pengguna.
10. Jangan commit, push, deploy, menjalankan seed/resetdb/migrasi, mengubah data sekolah, atau memasang dependency. Jangan mencetak token, kredensial, seluruh konfigurasi lokal, atau payload sesi rahasia.
11. Perbarui checklist dan bukti issue ini secara jujur. Jangan mengklaim visual perangkat, keberhasilan tes, atau build tanpa hasil aktual.

## Keputusan yang mengikat dan hubungan dengan issue lama

**Issue ini menggantikan ketentuan warna runtime mobile dalam Issue 047 dan 048.** Ketentuan lama yang memprioritaskan warna backend/runtime di atas warna build tidak berlaku untuk pekerjaan ini. Perbaikan kontras dan pemakaian tema bersama dari issue lama tetap dipertahankan. Pekerjaan Pengaturan Umum web/backend pada Issue 048 tidak dibatalkan atau diubah oleh issue ini.

Satu-satunya alur palet mobile yang diizinkan:

```text
PRIMARY_COLOR / SECONDARY_COLOR saat build
  -> AppConfig (default AppColors jika define tidak diberikan)
  -> TenantConfig / getter TenantContext yang tetap selama proses aplikasi
  -> AppTheme dan splash Flutter
  -> login serta seluruh halaman dalam
```

Ketentuan rinci:

- Konfigurasi build eksplisit menang atas nilai default. Jangan mengunci semua build ke biru tua jika pengguna memang memberikan warna lain saat build.
- Default primary: `#0D4F82` / `0xFF0D4F82`; default secondary: `#F07B1A` / `0xFFF07B1A`.
- Latar netral `#F2F6FB`, kartu putih, dan warna status semantik existing tetap digunakan. Kontras teks/kontrol dan helper aksesibilitas existing wajib dipertahankan.
- Backend tetap boleh menyediakan nama dan logo sekolah. Isolasi tenant, validasi URL logo, UUID sekolah, jaringan, autentikasi, serta lifecycle sesi tidak berubah.
- Kolom warna pada API/model sesi boleh tetap ada demi kompatibilitas payload. Nilainya tidak boleh memengaruhi palet mobile, termasuk ketika berasal dari sesi lama yang dipulihkan.
- Palet tidak berubah pada login, restore sesi, refresh, sesi kedaluwarsa, logout, atau pembaruan metadata sekolah. Perubahan warna mobile memerlukan build baru.
- Splash Android native sebelum Flutter berjalan berada di luar scope; jangan menambah pipeline resource native untuk issue ini.
- Pertahankan layout, font, ukuran, animasi, navigasi, presensi, laporan, dan seluruh fungsi existing. Ini koreksi sumber warna, bukan redesain.

## Temuan source awal dan file yang perlu dibaca

Temuan ini berasal dari source, bukan pembacaan database atau respons backend perangkat. Verifikasi ulang terhadap working tree saat implementasi.

| File | Peran / masalah awal |
| --- | --- |
| `Mobile/lib/core/config/app_config.dart` | Membaca `PRIMARY_COLOR` dan `SECONDARY_COLOR` dengan default dari `AppColors`. Jalur ini sudah sesuai dan perlu dipertahankan. |
| `Mobile/lib/core/theme/app_colors.dart` | Pemilik default palet dan parser warna. Jangan menggandakan default di layar. |
| `Mobile/lib/core/tenant/tenant_config.dart` | Menyimpan konfigurasi tenant hasil build. |
| `Mobile/lib/core/tenant/tenant_context.dart` | `_runtimePrimary`/`_runtimeSecondary` saat ini mengalahkan konfigurasi build; `hydrate()` mengisi keduanya dari backend. Ini titik utama pelanggaran invariant. |
| `Mobile/lib/core/session/session_refresher.dart` | `_applySession()` meneruskan `next.school.primaryColor` dan `secondaryColor` ke `tenant.hydrate()`. |
| `Mobile/lib/app/app.dart` | `MaterialApp` membentuk tema dari getter warna tenant; listener juga digunakan untuk metadata. Jangan menghapus listener tanpa menelusuri kebutuhan metadata. |
| `Mobile/lib/features/splash/presentation/splash_screen.dart` | Memakai `tenant.primaryColor` dan helper foreground kontras. |
| `Mobile/lib/features/auth/models/auth_models.dart` | Model payload sekolah memuat warna backend; bukan sumber palet mobile setelah perbaikan. |
| `Mobile/test/splash_routing_test.dart` | Ada ekspektasi warna berubah setelah hydrate; harus diganti sesuai invariant baru, bukan dihapus begitu saja. |
| `Mobile/test/login_screen_test.dart`, `dashboard_screen_test.dart` | Banyak fixture memakai `hydrate(primaryColor: ...)` untuk tema alternatif. Pindahkan pemilihan warna fixture ke konfigurasi build tiruan. |
| `Mobile/test/test_helpers.dart`, `app_config_test.dart`, `app_theme_test.dart`, `session_manager_test.dart`, `tenant_logo_test.dart` | Helper dan bukti regresi konfigurasi, sesi, kontras, serta metadata sekolah. |
| `Mobile/README.md`, `Mobile/config/README.md`, `local-device.example.json` | Dokumentasi/pola konfigurasi build. `Mobile/config/local-device.json` sudah ada saat issue disusun; jangan mencetak isinya atau mengubah jaringan/kredensial. |

## Langkah implementasi

### 1. Petakan alur dan kondisi awal

- [x] Baca file titik masuk di atas dan cari seluruh penggunaan `hydrate`, `primaryColor`, `secondaryColor`, `parseTenantColor`, `PRIMARY_COLOR`, serta `SECONDARY_COLOR` di `Mobile/lib` dan `Mobile/test`.
- [x] Telusuri login, restore sesi, refresh, dan logout hingga getter warna yang dipakai UI. Catat bahwa setiap jalur harus menggunakan konfigurasi build yang sama.
- [x] Periksa instruksi repository dan diff existing. Jangan mengubah pekerjaan pengguna pada tema, sesi, atau konfigurasi jaringan hanya untuk menyederhanakan diff.

### 2. Hapus kepemilikan warna dari metadata runtime

- [x] Pada `TenantContext`, hapus state override warna runtime. Getter `primaryColor` dan `secondaryColor` harus langsung memakai konfigurasi tenant hasil build.
- [x] Hapus parameter warna dari `hydrate()` dan penugasan/pembersihan runtime warnanya. `hydrate()` tetap memperbarui nama/logo dan mengirim notifikasi; `clearRuntime()` tetap membersihkan metadata sesuai perilaku existing.
- [x] Pada `_applySession()`, hentikan penerusan warna backend ke `hydrate()`. Pertahankan penetapan sesi, nama, logo, dan notifikasi existing.
- [x] Perbarui seluruh pemanggil `hydrate()` agar sesuai signature baru, termasuk fixture tes. Jangan menyisakan parameter yang diam-diam diabaikan jika semua pemanggil internal bisa diperbarui.
- [x] Jangan menghapus field warna dari kontrak API backend atau mengubah serialisasi sesi hanya demi issue ini. Payload lama harus tetap dapat dipulihkan; field warna backend cukup tidak digunakan sebagai palet.
- [x] Jika parser/helper menjadi tidak terpakai, telusuri seluruh referensinya sebelum menghapus. Hindari pembersihan unrelated.

### 3. Pastikan seluruh tampilan memakai sumber build

- [x] Pastikan `MaterialApp`, splash Flutter, login, dashboard, presensi pegawai/siswa, laporan/detail, profil/akun, dan navigasi memakai tema bersama yang sekarang bersumber dari build.
- [x] Audit warna brand langsung di layar. Bila ada warna brand yang mengabaikan konfigurasi build, gunakan token/helper tema existing pada pemilik yang benar. Warna status, netral, kamera, dan gambar tidak perlu dijadikan primary/secondary.
- [x] Pertahankan helper kontras: teks oranye, gradasi, fokus, selected, disabled, banner, serta tema build terang/gelap harus tetap terbaca. Jangan mengganti semua helper menjadi literal warna.
- [x] Pertahankan `AppTheme.fromTenant` jika kontraknya masih sesuai; tidak perlu rename massal hanya karena istilah tenant tetap dipakai.

### 4. Perbarui tes sesuai invariant baru

- [x] Gunakan helper konfigurasi tes existing atau parameter kecil pada helper tersebut agar tes dapat memasukkan primary/secondary melalui `AppConfig`, bukan melalui metadata backend. Jangan membuat framework fixture baru.
- [x] Buktikan warna build eksplisit tetap menang ketika payload sesi memberikan warna backend yang berbeda. Uji melalui alur sesi nyata dalam tes agar bukan hanya assertion terhadap getter statis.
- [x] Buktikan warna tetap sama pada login, restore sesi tersimpan, refresh, dan logout/clear runtime. Gunakan tes existing dan fake repository/store; tanpa jaringan nyata.
- [x] Buktikan nama/logo tetap dapat berubah setelah hydrate dan dibersihkan sesuai lifecycle existing, tanpa mengubah warna.
- [x] Ganti tes splash yang dahulu mengharapkan warna runtime dengan ekspektasi warna build tetap. Pertahankan bukti foreground kontras dan metadata yang relevan.
- [x] Untuk tes login/dashboard dengan warna alternatif/terang, berikan warna melalui konfigurasi build tiruan. Pertahankan assertion kontras, aksesibilitas, dan rendering existing.
- [x] Pastikan default tanpa define tetap biru tua/oranye dan konfigurasi build alternatif tetap didukung. Jangan hanya menguji default.
- [x] Pertahankan tes pemulihan payload sesi lama yang masih berisi warna backend; warna tersebut tidak boleh diterapkan ke UI.

### 5. Dokumentasi dan verifikasi sebelum build

- [x] Perbarui README mobile/config yang relevan: warna berasal dari build, nilai default, cara override, dan perubahan warna backend tidak mengganti tema mobile. Jangan menulis ulang riwayat issue lama; rujuk Issue 049 bila perlu.
- [x] Pastikan contoh warna build sesuai format integer Flutter. Jangan mengubah `local-device.json`, API URL, UUID, atau secret demi pekerjaan warna.
- [x] Format hanya file Dart terdampak. Jalankan `flutter analyze` dari `Mobile`.
- [x] Jalankan `flutter test` terarah untuk file yang berubah dan area konfigurasi, sesi, splash, login/dashboard, tema, serta metadata yang terdampak. Gabungkan dalam pemanggilan yang sesuai; jangan menjalankan seluruh suite tiga kali.
- [x] Jalankan `git diff --check` dan baca diff terkait. Pastikan tidak ada perubahan backend/frontend, data sekolah, dependency, atau fungsi yang tidak diminta.
- [x] Catat hasil aktual dan perintah tes. Bila tes awal gagal karena ekspektasi runtime lama, perbarui berdasarkan requirement; jangan menghapus assertion penting atau melonggarkan bukti agar hijau.

## Tiga putaran pengecekan wajib sebelum build

Pada setiap putaran, baca ulang seluruh issue dan cocokkan setiap langkah serta acceptance criteria dengan source/diff/bukti aktual. Fokus tambahan berikut bukan pembagian scope audit. Gunakan hasil tes yang masih valid; ulang tes hanya untuk perubahan, kegagalan, atau risiko yang belum terjawab.

### Putaran 1 — Kelengkapan

- [x] Periksa semua langkah 1–5 dan acceptance criteria. Cari kembali jalur warna backend/runtime, parameter hydrate lama, serta pemakaian warna yang melewati tema build.
- [x] Langsung kerjakan item terlewat, lalu verifikasi bagian terdampak. Catat temuan/perbaikan atau tulis tidak ada temuan.

### Putaran 2 — Regresi dan batas konfigurasi

- [x] Ulang audit seluruh issue sesudah koreksi putaran 1. Fokus pada login/restore/refresh/logout, payload lama, build warna alternatif, nama/logo, dan kontras tema terang.
- [x] Pastikan tes warna alternatif masih membuktikan aksesibilitas lewat konfigurasi build. Langsung perbaiki temuan dan jalankan ulang hanya verifikasi yang terpengaruh.

### Putaran 3 — Kesiapan akhir

- [x] Ulang audit seluruh issue, diff, checklist, dan hasil tes sesudah putaran 2. Selesaikan semua item yang masih dapat dikerjakan.
- [x] Pastikan format/analyze/tes relevan lulus terhadap source terakhir. Catat hambatan nyata tanpa mengarang bukti.
- [x] Pastikan build masih `0/1`, konfigurasi lokal tersedia, serta toolchain/dependency diperiksa tanpa build pendahuluan. Baru lanjut ke satu build final.

## Satu build final

Setelah seluruh pekerjaan dan ketiga audit selesai, jalankan sekali dari direktori `Mobile`:

```powershell
flutter build apk --debug --dart-define-from-file=config/local-device.json
```

- Gunakan konfigurasi lokal existing setelah memvalidasi format dan keberadaan nilai yang diperlukan tanpa membocorkan isinya. Jika file tidak tersedia, gunakan konfigurasi development valid yang sudah didokumentasikan; jangan menebak host/UUID/secret. Jika tidak ada konfigurasi valid, laporkan hambatan build tanpa memulai build yang diketahui tidak valid.
- Tepat sebelum perintah dimulai, catat penghitung `0/1 -> 1/1`. Catat waktu, exit code, dan path APK bila berhasil: `Mobile/build/app/outputs/flutter-apk/app-debug.apk`.
- Jangan mengeksekusi build pada setiap audit. Jangan menjalankan build kedua untuk memastikan hasil, memperbaiki kegagalan, atau membuat varian lain.
- Jika perangkat tersedia, instal APK hasil build ini untuk pemeriksaan visual login dan halaman dalam. Gunakan sesi/akun uji existing yang diizinkan; jangan membuat data produksi untuk pembuktian warna. Instalasi APK existing tidak memerlukan kompilasi baru.
- Jika perangkat tidak tersedia, catat visual Android belum diperiksa. Jangan menjalankan `flutter run` atau build desktop sebagai pengganti.
- Jika build gagal, baca error, perbaiki penyebab dalam scope bila memungkinkan, lalu verifikasi non-build. Laporkan kegagalan dan jatah terpakai; jangan mengklaim APK valid dari build lama.
- Jika source berubah setelah build, jelaskan bahwa APK tersebut belum memuat perubahan terakhir. Jangan build ulang dan jangan menandai verifikasi APK final lengkap.

## Acceptance criteria

- [x] Sumber warna brand mobile hanya konfigurasi build, dengan default bersama pada `AppColors`.
- [x] Default primary `#0D4F82` dan secondary `#F07B1A`; override saat build tetap berfungsi.
- [x] Login, splash Flutter, seluruh halaman dalam, dan navigasi memakai palet build yang konsisten.
- [x] Warna backend tidak menimpa warna build pada login, restore, refresh, sesi kedaluwarsa, hydrate metadata, maupun logout.
- [x] State/parameter override warna runtime telah dihapus dari pemilik metadata dan pemanggil internalnya.
- [x] Payload sesi lama tetap kompatibel; kontrak API/backend tidak diubah.
- [x] Nama/logo, validasi aset, isolasi sekolah, jaringan, autentikasi, serta perilaku fitur tetap terjaga.
- [x] Tes runtime lama disesuaikan menjadi tes konfigurasi build tanpa menghilangkan bukti kontras/aksesibilitas.
- [x] Dokumentasi menjelaskan sumber warna build dan kebutuhan build baru untuk mengganti palet.
- [x] Ketiga audit seluruh issue tercatat; temuan langsung dikerjakan sejauh lingkungan memungkinkan.
- [x] Format, analyze, tes terarah, dan diff diperiksa terhadap source terakhir; keterbatasan dilaporkan.
- [x] Build dilakukan maksimal satu percobaan, di akhir setelah tiga audit. Hasil, penghitung, serta hubungan APK dengan source akhir dilaporkan jujur.

## Catatan pelaksanaan — diisi AI pelaksana

Jangan mengisi keberhasilan sebelum pekerjaan dijalankan. Gunakan `DONE` hanya jika pekerjaan selesai; jika ada hambatan, sebutkan bagian yang sudah selesai dan bagian yang belum terverifikasi secara spesifik.

| Tahap | Temuan | Tindakan langsung | Bukti / hasil aktual |
| --- | --- | --- | --- |
| Pemetaan dan implementasi | `TenantContext` masih memiliki `_runtimePrimary`/`_runtimeSecondary`, `hydrate()` menerima warna backend, dan fixture tema alternatif memakai jalur runtime. | Menghapus state/parameter warna runtime, membuat getter langsung dari `TenantConfig` build, menghentikan penerusan warna sesi, menghapus parser yang menjadi unused, dan memindahkan fixture warna ke parameter `AppConfig`. | Alur palet sekarang hanya build → `AppConfig` → `TenantConfig`/`TenantContext` → `AppTheme`/splash/UI. |
| Audit 1 seluruh issue | Tidak ditemukan jalur warna runtime/backend lain. | Tidak ada koreksi tambahan; semua pemanggil `hydrate()` hanya mengirim nama/logo. | Pencarian state runtime, parameter hydrate warna, dan parser lama tidak menemukan sisa referensi. |
| Audit 2 seluruh issue | Diperlukan bukti eksplisit untuk restore, refresh, logout, payload lama, metadata, dan tema terang/alternatif. | Menambahkan tes sesi nyata dengan build ungu/teal sementara payload menyebut biru/putih; splash dan dashboard memakai config build; nama/logo tetap berubah dan dibersihkan. | Tes sesi membuktikan login, restore, refresh, dan logout tidak mengganti palet. Tes login/dashboard tetap memeriksa kontras tema alternatif dan terang. |
| Audit 3 seluruh issue | Source, dokumentasi, config contoh, diff, dan hasil tes konsisten; tidak ada perubahan backend/frontend, dependency, data, atau migrasi. | Format path eksplisit, analyze, seluruh tes terdampak, dan diff check dijalankan terhadap source terakhir. | `flutter analyze`: tidak ada issue. Flutter `136` tes lulus, `19` existing skipped. `git diff --check` scoped bersih. |
| Format/analyze/tes/diff | Default tetap `0xFF0D4F82`/`0xFFF07B1A`; override eksplisit dan config contoh tervalidasi. | Dokumentasi mobile/config menjelaskan build sebagai satu-satunya sumber palet dan bahwa perubahan backend tidak mengganti tema. | `local-device.example.json` valid; `local-device.json` tidak diubah. Config lokal memiliki URL/UUID valid; define warna tidak ada sehingga build memakai default. |
| Satu build final | Build akhir belum dijalankan saat audit 3. | Menjalankan tepat satu perintah dari `Mobile`: `flutter build apk --debug --dart-define-from-file=config/local-device.json`. | `0/1 → 1/1`, dimulai `2026-11-24T19:21:04+07:00`; exit code `0`; Gradle `33.6s`; APK `D:\PROJECT\Selanga\Mobile\build\app\outputs\flutter-apk\app-debug.apk`; SHA-256 `D50B64C5B200BC2E47697DE53BF068ACF9695B4FE08A4AEED513EAA85868B7D1`. Source tidak berubah setelah build. |
| Visual perangkat | Perangkat Android `SM A165F` tersedia setelah audit 3. | APK diinstal dengan `adb install -r`, lalu halaman login diperiksa. Percobaan login ke dashboard berhenti karena aplikasi menampilkan “Tidak dapat terhubung ke server”. | Login visual memakai gradient biru tua, aksen oranye, logo, input, dan tombol yang konsisten. Dashboard belum dapat diverifikasi visual pada perangkat karena backend lokal tidak terjangkau dari HP; bukti dashboard berasal dari widget tests test. |

Laporan akhir cukup memuat perubahan material, ringkasan hasil tiga audit, hasil verifikasi, penghitung/hasil build, path APK jika valid, dan hambatan nyata. Jangan menyalin log panjang atau menawarkan mengerjakan item yang masih bisa langsung diselesaikan dalam scope.
