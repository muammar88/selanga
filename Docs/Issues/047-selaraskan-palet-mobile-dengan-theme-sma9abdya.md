# Issue 047 - Selaraskan Palet Mobile dengan Theme sma9abdya

## Status dan tujuan

`DONE` - Diimplementasikan, ditindaklanjuti melalui tiga putaran review kontras, dan diverifikasi pada 24 November 2026. Build korektif final berhasil `1/1`; pemeriksaan visual perangkat tidak tersedia karena tidak ada perangkat Android yang terhubung.

Ubah palet aplikasi Flutter di `Mobile` dari hijau tua, emas, dan krem menjadi biru, oranye, dan latar biru sangat muda, mengikuti identitas `Frontend/src/themes/sma9abdya`. Terapkan secara konsisten pada seluruh layar mobile yang tersedia.

**Ubah warna saja. Pertahankan tata letak, tipografi, ukuran, animasi, navigasi, data, dan fungsi existing.** Konsolidasi warna diperlukan agar halaman tidak menyimpan salinan palet sendiri. Tidak perlu mendesain ulang layar atau membuat sistem tema baru.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue dan instruksi repository yang berlaku sebelum mengedit. Jalankan `git status --short`. Pertahankan perubahan pengguna, termasuk perubahan yang mungkin sudah ada di `Mobile/lib/core/config/app_config.dart`. Jangan reset, restore massal, atau format seluruh repository.
2. **Langsung kerjakan sampai tuntas dan jangan terlalu banyak bertanya.** Gunakan keputusan dalam issue ini dan pola existing untuk keputusan rutin. Tidak perlu meminta konfirmasi warna, urutan pekerjaan, nama konstanta, atau bentuk pemetaan komponen.
3. Bertanya hanya untuk keputusan material keamanan, data, biaya, kontrak publik, atau tindakan sulit dibatalkan yang belum diizinkan. Hambatan satu bagian tidak menghentikan pekerjaan lain yang bisa diselesaikan.
4. Telusuri pemilik warna dan alur konfigurasi sebelum mengedit. Gunakan kembali `AppColors`, `AppTheme`, dan mekanisme tenant. Jangan menambah dependency, endpoint, konfigurator, dark mode, service, atau framework tema.
5. **Lakukan tepat TIGA putaran pengecekan terhadap SELURUH issue sebelum build.** Setiap putaran memeriksa semua langkah dan acceptance criteria, dengan fokus tambahan yang dijelaskan di bawah.
6. **Jika menemukan pekerjaan yang belum dikerjakan atau hasil yang belum benar, langsung kerjakan dan periksa ulang bagian terdampak.** Jangan hanya menuliskan saran atau menawarkan kelanjutan. Jangan menganggap langkah selesai hanya karena konstanta sudah diganti.
7. Tiga putaran adalah audit berurutan, bukan tiga kali implementasi, tiga kali seluruh test suite, atau tiga kali build. Gunakan bukti terdahulu yang masih valid. Ulang pemeriksaan hanya jika perubahan atau temuan baru membuatnya diperlukan.
8. **Build aplikasi hanya SATU percobaan TOTAL, di AKHIR**, sesudah implementasi, tiga putaran audit, format, analyze, dan test terarah selesai. Penghitung awal `0/1`, lalu `1/1` ketika perintah dimulai, termasuk jika build gagal.
9. Sebelum tahap akhir jangan menjalankan `flutter build`, `flutter run`, Gradle langsung, build melalui IDE, atau preview yang mengompilasi aplikasi. Jangan build Backend/Frontend, release, appbundle, iOS, Windows, Docker, atau memicu CI. `flutter analyze` dan `flutter test` terarah diperbolehkan untuk verifikasi; bukan pembuatan artefak aplikasi.
10. Jika satu build gagal, baca error dan perbaiki penyebab dalam scope bila memungkinkan. Verifikasi dengan analyze/test terarah, **tanpa build kedua**. Laporkan kegagalan dan apakah ada perubahan source sesudah build. Build ulang memerlukan instruksi baru pengguna. Jangan mengklaim APK terbaru jika source berubah setelah build.
11. Jangan commit, push, deploy, mengubah database/seed, atau memasang dependency. Jangan mengubah frontend referensi. Jangan mengarang hasil visual, pengujian, login, atau build.
12. Perbarui status, checklist, dan bukti di issue ini sesuai hasil aktual. Jika akses perangkat atau tooling tidak tersedia, tulis batas verifikasi secara spesifik dan selesaikan pekerjaan lain yang memungkinkan.

## Referensi dan temuan awal

Referensi warna utama: `Frontend/src/themes/sma9abdya/theme.css`. Komponen Vue dalam direktori yang sama dapat membantu memahami peran warna, tetapi tidak perlu disalin atau diedit.

Temuan source saat penulisan, bukan hasil menjalankan aplikasi:

| Lokasi | Kondisi dan tugas audit |
| --- | --- |
| `Mobile/lib/core/theme/app_colors.dart` | Sudah memiliki warna bersama dan `parseTenantColor`. Perluas palet di sini; pertahankan parser. |
| `Mobile/lib/core/theme/app_theme.dart` | `AppTheme.fromTenant` memakai `ColorScheme.fromSeed`; border input masih literal. Periksa pasangan foreground/background hasil generator. |
| `Mobile/lib/app/app.dart` | Aplikasi utama memakai warna tenant. `ConfigurationFailureApp` mempunyai warna fallback sendiri. |
| `Mobile/lib/core/config/app_config.dart` | Sumber default dan compile-time config; mungkin berisi perubahan pengguna. Baca sebelum mengubah. |
| `Mobile/lib/core/tenant/tenant_context.dart` | Warna runtime hasil hydrate lebih diprioritaskan daripada konfigurasi build; `clearRuntime` mengembalikannya. Pertahankan perilaku ini. |
| `Mobile/lib/features/auth/presentation/login_screen.dart` | Palet `_login*`, gradasi, outline, blob dekoratif, dan warna ilustrasi tersimpan lokal. |
| `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart` | Palet `_shell*`, header, tab bawah, akun, status, dan painter dekoratif memakai warna lokal. |
| `Mobile/lib/features/attendance/presentation/attendance_ui.dart` | `AttendanceColors` menduplikasi hijau/emas/krem; juga ada warna disabled. |
| `Mobile/lib/features/attendance/presentation/employee_attendance_pages.dart` | Ada permukaan status kuning; bedakan status dari aksen brand. |
| `Mobile/lib/features/attendance/presentation/student_qr_scanner.dart` | Ada latar/overlay hijau gelap scanner; keterbacaan kamera harus dijaga. |
| `Mobile/lib/features/reports/presentation/reports_page.dart` | Palet `_report*` dan warna status lokal. |
| `Mobile/lib/features/reports/presentation/report_details_page.dart` | Palet `_detail*`, placeholder, serta permukaan status lokal. |
| `Mobile/lib/shared/widgets/mobile_avatar.dart` | Fallback avatar memakai hijau literal. |
| `Mobile/lib/shared/widgets/tenant_logo.dart` | Latar logo fallback bernuansa krem. |
| `Mobile/config/`, `Mobile/README.md` | Contoh konfigurasi dan perintah build dapat mengandung warna lama. Jangan mengubah API_URL, UUID, atau identitas sekolah. |

Daftar ini titik awal, bukan batas file. Cari seluruh `Mobile/lib` untuk menemukan penggunaan lain. Jika nama/lokasi berubah, ikuti pemilik perilaku aktual.

## Palet dan aturan penerapan

| Peran token yang disarankan | Nilai | Penggunaan |
| --- | --- | --- |
| `primary` | `#0D4F82` | Header, navigasi aktif, judul/ikon brand tertentu, tombol sekunder beroutline |
| `primaryMid` | `#146DA9` | Bagian tengah gradasi header |
| `primaryLight` | `#2B9FD4` | Ujung terang gradasi/dekorasi, bukan latar teks putih kecil |
| `link` | `#1A7ABF` | Tautan dan ikon aktif pada permukaan terang jika kontras memadai |
| `accent` | `#F07B1A` | Tombol aksi utama dan aksen terpilih |
| `accentSoft` | `#F5A94A` | Variasi aksen, fokus/dekorasi sesuai konteks |
| `background` | `#F2F6FB` | Kanvas halaman dan permukaan netral lembut |
| `white` | `#FFFFFF` | Kartu, input, dialog, sheet |
| `border` | `#DDEAF5` | Garis pemisah dan border dekoratif |
| `text` | `#111E2B` | Isi utama dan foreground tombol oranye |
| `muted` | `#4A6078` | Metadata, deskripsi, hint yang harus dibaca |

Nama boleh mengikuti konvensi repository, tetapi gunakan nama berdasarkan peran. Jangan memberi nilai biru pada nama `green` atau nilai oranye pada nama `gold` sebagai hasil akhir.

- Header yang sudah memakai gradasi diarahkan ke `#0D4F82 -> #146DA9 -> #2B9FD4`. Header solid cukup memakai biru tua; jangan menambah gradasi atau mengubah komposisi hanya demi issue ini.
- Tombol aksi utama menggunakan oranye dengan teks/ikon `#111E2B`. **Jangan gunakan teks putih kecil pada oranye.** Tindakan destruktif tetap memakai warna bahaya.
- Teks putih pada biru tua dapat dipertahankan. Jangan membiarkan teks putih berada di ujung gradasi terang tanpa penyesuaian lokal agar kontras cukup.
- Pilihan aktif pada bottom navigation, tab, chip, tanggal, dan filter mengikuti peran biru/oranye. Kontrol terpilih tetap dapat dikenali melalui ikon, teks, garis, atau bentuk existing.
- Untuk bidang ikon dan pilihan lembut, gunakan latar biru muda dari palet atau opacity token yang sesuai dengan permukaan aktual. Jangan mempertahankan rona hijau dekoratif lama.
- Warna sukses tetap hijau, peringatan tetap kuning/oranye, gagal/destruktif tetap merah. Jangan mengganti warna semantik tersebut dengan biru secara massal. Pertahankan label/ikon status, jangan mengandalkan warna saja.
- Overlay kamera boleh tetap gelap netral untuk keterbacaan; hilangkan rona hijau brand lama tanpa mengurangi visibilitas bingkai dan petunjuk scan.
- Latar foto/logo jangan ditint biru/oranye. Pertahankan gambar tenant dan proporsi existing; hanya latar placeholder/dekoratif yang diselaraskan.
- Teks normal minimal kontras 4.5:1; teks besar dan indikator kontrol penting minimal 3:1 terhadap latarnya. Border `#DDEAF5` hanya dekoratif jika tidak memenuhi kontras kontrol. Untuk batas/fokus kontrol yang dibutuhkan, gunakan biru yang cukup kontras.

### Kompatibilitas warna tenant

1. Pertahankan parsing warna, urutan runtime tenant -> konfigurasi build -> default, serta notifikasi perubahan tenant. Jangan menghapus parameter `AppTheme.fromTenant` atau menonaktifkan hydrate demi memaksakan warna.
2. Default presentasi mobile menggunakan palet issue ini. Gunakan token bersama untuk menggantikan warna brand lokal yang sebelumnya statis; tidak perlu membuat semua widget statis menjadi sistem tema dinamis baru.
3. Pada komponen yang saat ini mengikuti `Theme.of(context)`, pertahankan dukungan tenant dan pastikan foreground sesuai background. Jangan menganggap `secondary` selalu oranye: konfigurasi tenant existing bisa memberi putih.
4. Jika default compile-time masih warna lama, selaraskan default primary/secondary dengan biru/oranye. Jangan menimpa override tenant eksplisit, API_URL, SCHOOL_UUID, atau perubahan konfigurasi milik pengguna. Contoh konfigurasi bawaan boleh diselaraskan tanpa menyalin data lokal sensitif ke dokumen.
5. Tenant yang memiliki warna eksplisit boleh tetap berbeda pada komponen yang memang mengikuti tenant. Catat hal ini sebagai kompatibilitas yang disengaja, bukan alasan mengubah konfigurasi server/database. Pastikan tidak ada kilatan hijau/emas akibat fallback lama pada jalur default.

## Langkah pelaksanaan

### 1. Petakan warna dan invariannya

- [x] Baca source pada tabel, instruksi repository, `Mobile/config/README.md`, dan pengujian relevan.
- [x] Cari literal warna dan alias dengan `rg -n 'Color\(0x|Colors\.|AppColors|AttendanceColors|fromTenant|primaryColor|secondaryColor' Mobile/lib` serta warna konfigurasi di `Mobile/config`.
- [x] Kelompokkan hasil berdasarkan fungsi: brand, permukaan/teks, status, gambar, overlay, disabled. Jangan replace semua kemunculan hijau atau kuning tanpa membaca konteks.
- [x] Telusuri default -> konfigurasi build -> hydrate -> logout/clearRuntime. Catat komponen yang statis dan yang memang mengikuti tenant.
- [x] Catat invariannya: tidak ada perubahan login, sesi, isolasi tenant, permission, payload, presensi, kamera, filter, pagination, refresh, dan perhitungan laporan.

### 2. Konsolidasikan palet pada pemilik yang sudah ada

- [x] Perluas `AppColors` dengan warna peran yang diperlukan; pertahankan parser tenant.
- [x] Arahkan tema global, border, input, tombol, dialog/sheet, indikator loading, dan fallback konfigurasi ke token/pasangan warna yang tepat.
- [x] Periksa `ColorScheme.fromSeed`: warna surface/container hasil seed tidak boleh membuat halaman default kembali kehijauan atau foreground tidak terbaca. Override peran yang diperlukan pada tema existing, jangan membuat tema paralel.
- [x] Ganti palet lokal dengan token bersama. Hapus alias warna duplikat bila tidak diperlukan. Bila helper fitur masih diperlukan sebagai pemilik styling komponen, ia merujuk token bersama dan memakai nama peran yang benar.
- [x] Hindari service, interface, konfigurasi baru, dan subclass tema yang tidak diperlukan. Tidak perlu memindahkan widget besar atau mengubah arsitektur fitur.

### 3. Terapkan ke semua layar dan state

- [x] Splash, loading awal, dan error konfigurasi: fallback, spinner, teks, dan latar selaras.
- [x] Login: header, dekorasi, gradasi existing, logo/avatar fallback, input, fokus, tombol, validasi, loading, dan disabled.
- [x] Dashboard/shell: header, painter dekoratif, kartu, menu, bottom navigation aktif/nonaktif, serta state loading/error.
- [x] Akun/profil dan modal terkait: input, tombol simpan/keluar, avatar, divider, sheet/dialog, notifikasi sukses/gagal. Keluar tetap memiliki makna destruktif bila styling existing demikian.
- [x] Presensi pegawai: pilihan tanggal, tombol, status, riwayat, modal/form, disabled, empty/loading/error.
- [x] Presensi siswa: pilihan kelas/jadwal, scan QR, bingkai/overlay/petunjuk, hasil scan sukses/gagal, serta riwayat dan detail yang tersedia.
- [x] Laporan: seluruh tab/section existing, ringkasan, filter, indikator status, daftar, pagination, halaman detail, serta empty/loading/error/forbidden.
- [x] Widget bersama: avatar, logo placeholder, snackbar, dialog, dropdown, kalender/date picker, progress, dan kontrol lain yang benar-benar tersedia pada source.
- [x] Cari lagi literal hijau/emas/krem lama. Setiap sisa harus punya alasan semantik atau konten gambar yang sah; brand dekoratif lama harus diganti.

### 4. Verifikasi kecil yang cukup sebelum build

- [x] Format hanya file Dart yang diubah memakai `dart format` dengan daftar path eksplisit.
- [x] Jalankan `flutter analyze` dari `Mobile`; perbaiki masalah baru dalam scope. Pisahkan masalah existing dengan bukti jika tidak terkait.
- [x] Jalankan test relevan terhadap komponen yang disentuh. Titik awal: `login_screen_test.dart`, `dashboard_screen_test.dart`, `reports_page_test.dart`, `report_details_page_test.dart`, `student_attendance_page_test.dart`, `mobile_avatar_test.dart`, `tenant_logo_test.dart`, dan `app_config_test.dart` di `Mobile/test`. Pilih berdasarkan diff aktual, bukan otomatis menjalankan semuanya tiga kali.
- [x] Periksa fixture/assertion warna lama. Perbarui hanya jika memang kontrak visual yang berubah; jangan menghapus assertion perilaku agar tes lulus.
- [x] Jangan menambah tes yang sekadar mengulang nilai hex atau nama konstanta. Tambah/perluas tes hanya jika ada risiko perilaku, prioritas konfigurasi tenant, atau pasangan warna komponen yang memerlukan bukti.
- [x] Periksa kontras pasangan aktual dengan perhitungan terarah; tidak perlu memasang dependency baru.
- [ ] Jika sudah ada sesi aplikasi yang berjalan dan dapat hot reload tanpa build aplikasi baru, periksa visual di sesi tersebut. Jika tidak ada, lakukan pemeriksaan source/tes sebelum build dan pemeriksaan visual memakai APK dari satu build final bila perangkat tersedia. Jangan menjalankan `flutter run` sebagai jalan pintas.
- [x] Periksa `git diff --check` dan diff akhir untuk memastikan tidak ada perubahan perilaku, endpoint, data contoh produksi, dependency, frontend, atau file tidak terkait.

## Tiga putaran pengecekan wajib

Setiap putaran membaca kembali **seluruh issue**, termasuk instruksi build dan kompatibilitas tenant. Fokus berikut bersifat tambahan, bukan pembagian yang membuat bagian lain dilewatkan.

### Putaran 1 - Kelengkapan implementasi

- [x] Cocokkan setiap baris langkah 1-4 dan acceptance criteria dengan source aktual.
- [x] Cari palet lama di semua fitur, widget, painter, fallback, dan konfigurasi default.
- [x] Langsung selesaikan item terlewat; catat perbaikan dan bukti, atau tulis tidak ada temuan.

### Putaran 2 - Keterbacaan dan regresi

- [x] Ulangi pemeriksaan seluruh issue sesudah perbaikan putaran 1.
- [x] Fokus pada teks tombol oranye, gradasi terang, aktif/nonaktif, fokus/disabled, loading/error/empty, status semantik, tenant override, dan scanner.
- [x] Langsung perbaiki temuan. Ulang hanya analyze/test yang terpengaruh; gunakan kembali bukti lain yang valid.

### Putaran 3 - Kesiapan akhir

- [x] Baca ulang seluruh issue, checklist, diff, dan hasil verifikasi sesudah putaran 2.
- [x] Pastikan semua temuan yang bisa ditangani sudah selesai, semua alias menamai peran dengan benar, dan tidak ada area yang hanya diasumsikan selesai.
- [x] Jika ada perbaikan terakhir, lakukan dan verifikasi dampaknya sebelum build. Jangan memulai tiga putaran baru atau membangun pada setiap putaran.
- [x] Pastikan penghitung build masih `0/1`, kemudian lanjutkan ke satu build final. Catat hambatan nyata dengan jelas; jangan centang bukti yang tidak tersedia.

## Satu build final

Setelah tiga putaran dan pemeriksaan yang dapat dilakukan selesai, jalankan **satu perintah** dari direktori `Mobile`:

```powershell
flutter build apk --debug --dart-define-from-file=config/local-device.json
```

- Gunakan konfigurasi lokal existing setelah memastikan file tersedia dan nilainya valid, tanpa mengubah tenant/jaringan hanya demi issue warna. Jika file tidak tersedia, gunakan konfigurasi development valid yang sudah didokumentasikan proyek; tentukan sebelum memulai build. Jangan mengisi UUID, host, atau kredensial tebakan.
- Jangan menjalankan build pendahuluan untuk memeriksa lingkungan. Validasi keberadaan Flutter, SDK, konfigurasi, dan dependency secara baca/analyze terlebih dahulu.
- Catat `0/1 -> 1/1`, waktu, perintah yang dipakai tanpa secret, exit code, dan path APK jika berhasil. Satu pemanggilan yang gagal tetap menghabiskan jatah.
- Bila tersedia, gunakan APK tersebut untuk pemeriksaan visual login, shell, presensi, akun, laporan, dan detail. Instalasi APK existing tidak memerlukan build ulang. Tidak perlu menyalakan server/akun baru atau mengubah data produksi untuk membuktikan warna.
- Jika pemeriksaan sesudah build menemukan kekurangan yang dapat diperbaiki, langsung perbaiki source dan lakukan verifikasi terarah tanpa build lagi. Nyatakan APK belum memuat perbaikan itu dan status verifikasi build final belum lengkap.

## Acceptance criteria

- [x] Palet default mobile mengikuti biru/oranye `sma9abdya` dengan latar `#F2F6FB`, kartu putih, teks dan border sesuai spesifikasi.
- [x] Seluruh layar existing dan komponen bersama telah diaudit; tidak ada hijau/emas/krem brand lama yang tersisa tanpa alasan sah.
- [x] Sumber palet bersama dimiliki `AppColors`; tidak ada salinan nilai brand di setiap fitur dan tidak ada nama `green`/`gold` yang sekarang berarti biru/oranye.
- [x] Tombol oranye memakai teks gelap yang terbaca. Semua pasangan penting memenuhi aturan kontras, termasuk gradasi, selected, dan fokus.
- [x] Status sukses/peringatan/gagal tetap bermakna dan memiliki penanda selain warna.
- [x] Prioritas tenant, parsing warna, hydrate/clearRuntime, isolasi sekolah, konfigurasi jaringan, dan perubahan pengguna tetap terjaga.
- [x] Tata letak, ukuran, font, animasi, fungsi login, sesi, navigasi, presensi, kamera, akun, filter/pagination, dan laporan tidak berubah.
- [x] Tiga putaran audit seluruh issue telah dicatat; pekerjaan yang ditemukan belum selesai langsung dikerjakan sejauh lingkungan memungkinkan.
- [x] Format, analyze, test relevan, dan diff telah diperiksa dengan hasil aktual serta batas verifikasi dicatat.
- [x] Build hanya satu percobaan di akhir; hasil dan hubungan APK terhadap source final dilaporkan jujur.

## Catatan pelaksanaan yang wajib diisi

Status akhir: `DONE`. Penghitung build: `1/1`. APK final dibuat setelah seluruh perubahan source dan verifikasi selesai; pembaruan dokumen setelah build tidak mengubah source aplikasi.

| Tahap | Temuan | Perbaikan langsung | Bukti/hasil aktual |
| --- | --- | --- | --- |
| Pemetaan dan implementasi | Palet hijau/emas/krem tersebar sebagai konstanta lokal di login, dashboard, presensi, laporan, avatar, dan logo. Default config dan contoh README masih memakai warna lama atau putih. | Memperluas `AppColors`, menyesuaikan `AppTheme`, mengganti seluruh palet lokal dengan token peran, dan menyelaraskan default compile-time serta dokumentasi tanpa mengubah IP lokal pengguna. | `AppColors` menjadi sumber palet; parser tenant dan jalur runtime tidak berubah. Tidak tersisa literal palet lama di `Mobile/lib`. |
| Audit 1 seluruh issue | Contoh perintah README masih menimpa secondary dengan putih; satu assertion login menguji teks yang memang tidak ditampilkan source. | Menyelaraskan contoh secondary menjadi oranye dan memperbaiki assertion menjadi teks yang benar-benar tampil sambil mempertahankan assertion semantik. | Seluruh langkah 1-4 dan acceptance criteria dipetakan ulang; `git diff --check` bersih. |
| Audit 2 seluruh issue | Ikon navigasi nonaktif terlalu pucat, fokus/disabled filter presensi belum eksplisit, dan kartu scan memakai warna sukses selama request berjalan. | Memakai text muted untuk ikon nonaktif, menambahkan border fokus/disabled, dan membedakan state scan processing/success/error. | Analyze lulus; test dashboard dan presensi siswa lulus 71 test. |
| Audit 3 seluruh issue | Override container tema masih terlalu statis dan dapat mengurangi dukungan warna tenant pada komponen berbasis `ColorScheme`. | Mempertahankan container/indicator tenant dari seed sambil mempertahankan surface netral dan foreground berbasis perhitungan kontras. | Pencarian terakhir tidak menemukan nama/literal brand lama; prioritas tenant, `clearRuntime`, konfigurasi jaringan, dan perubahan pengguna tetap utuh. |
| Tindak lanjut review pengguna | `AppTheme` memilih foreground dengan `estimateBrightnessForColor`, bukan rasio kontras. Tenant primary `#2B9FD4` dapat memperoleh putih `2.99:1`; jalur splash memiliki masalah yang sama. | Mengganti pemilihan foreground dengan perhitungan luminans relatif WCAG. Token teks gelap dipakai jika mencapai `4.5:1`; warna netral terbaik dipilih bila tidak. Theme dan splash memakai helper yang sama. | `app_theme_test.dart` membuktikan `#2B9FD4` memakai `AppColors.text` pada `onPrimary`, AppBar, dan FilledButton. Warna gelap default tetap memakai putih, dan warna tengah memakai hitam agar tetap memenuhi `4.5:1`. |
| Review kontras lanjutan | `OutlinedButton` dan `TextButton` masih memakai primary tenant langsung pada permukaan putih. `#2B9FD4` menghasilkan teks `2.99:1`; border fokus, kursor, dan progress indicator juga memiliki risiko yang sama. | Menambahkan pemilihan warna berbasis kontras untuk permukaan. Warna tenant dipertahankan bila lolos; jika tidak, `AppColors.link` dipakai pada permukaan terang. Teks tombol, border fokus, kursor, dan progress indicator kini menggunakan helper tersebut. | Test membuktikan OutlinedButton dan TextButton memakai `AppColors.link` pada tenant `#2B9FD4`, dengan kontras `4.59:1`. Kontrol non-teks diverifikasi minimal `3:1`; tenant gelap tetap memakai warna primary aslinya. |
| Review kontras permukaan banner | Tombol retry masih mewarisi foreground yang dihitung terhadap putih, padahal berada di `warningSurface` dan `dangerSurface`. Untuk tenant `#2B9FD4`, kontras aktual turun menjadi `4.31:1` dan `4.19:1`. | Banner peringatan, banner error, dan inline error rincian kini menghitung foreground terhadap warna latar banner aktual menggunakan primary tenant sebagai preferensi. | Test widget membaca warna dekorasi banner dan warna tombol aktual, lalu memverifikasi keduanya minimal `4.5:1`. Foreground final `AppColors.text` menghasilkan `15.85:1` pada warning surface dan `15.44:1` pada danger surface. Jalur inline error halaman detail juga diperbaiki. |
| Format/analyze/test/kontras | Format awal mengungkap tiga nilai `const` yang tidak valid dan assertion test lama; tiga review pengguna mengungkap regresi kontras tenant terang. | Memperbaiki kode/test, memformat ulang hanya file terdampak, lalu menjalankan regresi tema, laporan, detail, login, dan splash. | `dart format` selesai; `flutter analyze` menghasilkan `No issues found`; verifikasi terakhir lulus 18 test laporan/detail/tema. Kontras terarah: teks/latar `15.55:1`, tombol oranye `6.07:1`, putih/biru utama `8.54:1`, link/putih `4.59:1`, status sukses `5.25:1`, peringatan `5.55:1`, gagal `6.01:1`. |
| Build final | APK korektif sebelumnya belum memuat perhitungan kontras permukaan banner. | Setelah verifikasi tindak lanjut terakhir, membuat satu build korektif baru. | Putaran koreksi terakhir `0/1 -> 1/1`; perintah `flutter build apk --debug --dart-define-from-file=config/local-device.json`; exit code `0`; Gradle `27.2s`; APK `D:\PROJECT\Selanga\Mobile\build\app\outputs\flutter-apk\app-debug.apk`; SHA-256 `1C08EFA9ABA2696903D6D0CC2C2CB9816371E1889DD00A553BE8F593E981FCBA`. |
| Visual APK/perangkat, bila tersedia | `adb devices` kosong; Flutter hanya mendeteksi Windows, Chrome, dan Edge. | Tidak menjalankan `flutter run` atau visual desktop sebagai pengganti pemeriksaan Android. | Pemeriksaan visual login, shell, presensi, akun, laporan, dan detail di perangkat tidak dapat dilakukan. APK tetap berhasil dibuat dari source final. |

Laporan akhir pelaksana cukup memuat perubahan material, hasil tiga audit, hasil verifikasi, penghitung dan hasil build, path APK jika valid, serta hambatan nyata. Jangan menyalin log panjang atau menawarkan melanjutkan pekerjaan yang sebenarnya masih bisa langsung dikerjakan.
