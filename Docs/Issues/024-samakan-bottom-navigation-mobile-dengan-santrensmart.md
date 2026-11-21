# Issue 024 — Samakan Bottom Navigation Mobile dengan SantrenSmart

## Status dan tujuan

`SELESAI` — diimplementasikan dan diverifikasi pada 20 November 2026.

Ubah bottom navigation dashboard Mobile Selanga mengikuti pola visual SantrenSmart: menu aktif berupa pil berisi ikon dan teks sejajar, sedangkan menu tidak aktif hanya menampilkan ikon. Gunakan warna hijau Selanga, bar putih, dan bayangan tipis. Pertahankan tiga tujuan navigasi dan perilaku aplikasi yang sudah ada.

Issue ini telah dikerjakan sampai selesai; rincian implementasi dan bukti
verifikasinya ada pada catatan pelaksanaan di bagian akhir.

## Instruksi wajib untuk AI pelaksana

1. Baca issue sampai selesai, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Ada perubahan pengguna pada dashboard dan tes; lanjutkan dari source terbaru tanpa reset, restore massal, atau menimpa perubahan lain.
2. Telusuri alur pilihan menu, pergantian halaman, state tab absensi/riwayat, safe area, dan semantics sebelum mengubah kode. Gunakan perilaku yang sudah benar; ubah pada pemilik bottom navigation existing.
3. **Langsung kerjakan semua langkah yang belum selesai dan masih dapat dikerjakan.** Jangan berhenti pada analisis, rencana, contoh kode, atau tawaran untuk melanjutkan. Jika menemukan kekurangan yang masih dalam lingkup, perbaiki pada pekerjaan yang sama.
4. **Jangan terlalu banyak bertanya.** Gunakan keputusan desain dan batas lingkup di issue ini untuk detail rutin. Bertanya hanya untuk keputusan material keamanan, data, biaya, kontrak publik, atau tindakan sulit dibatalkan yang belum diotorisasi. Kendala alat/perangkat tidak menghalangi penyelesaian bagian independen.
5. **Jalankan build APK tepat SATU KALI, hanya di AKHIR setelah seluruh edit, format, analyze, dan tes selesai.** Jangan build per tahap atau tiga kali. Gunakan satu perintah final pada langkah 6.
6. Jangan menjalankan `flutter run`, build appbundle/release/Windows/iOS, Gradle langsung, rebuild Docker, atau memicu CI build. Tidak perlu build Backend maupun Frontend. Preview memakai sesi/perangkat yang sudah tersedia atau tes widget; jangan memicu build terselubung.
7. Format, analyze, dan tes boleh dijalankan sebelum build final. Ulangi hanya jika ada perubahan, kegagalan, atau temuan baru yang perlu diverifikasi. Jangan mengulang pemeriksaan yang sudah lulus tanpa alasan.
8. Jika satu build final gagal, baca penyebab dan perbaiki masalah dalam lingkup; verifikasi melalui analyze/tes yang relevan. **Jangan menjalankan build kedua.** Catat kegagalan dan perubahan source setelah percobaan tersebut; jangan mengklaim APK lama sesuai source final. Percobaan build tambahan membutuhkan instruksi baru pengguna.
9. Jangan commit, push, deploy, memasang dependency baru tanpa kebutuhan nyata, atau mengubah data/server. Jangan menyalin source referensi secara massal. Gunakan widget Flutter dan ikon Material yang sudah tersedia.
10. Laporkan hasil konkret, pemeriksaan yang benar-benar dijalankan, satu percobaan build, dan hambatan tersisa. Jangan menyebut verifikasi visual perangkat selesai jika hanya melakukan tes widget.

## Temuan awal dan file sasaran

Temuan ini berdasarkan pembacaan source saat issue dibuat; periksa ulang sebelum mengedit.

| Area | Selanga saat ini | Hasil yang dituju |
| --- | --- | --- |
| Susunan item | Ikon di atas, semua label selalu tampil di bawah | Ikon dan label sejajar hanya pada item aktif |
| Indikator aktif | Pil hijau pekat, ikon emas | Pil hijau lembut, ikon dan teks hijau |
| Item tidak aktif | Ikon dan label berwarna muted | Ikon abu-abu tanpa label visual |
| Bar | Putih, sudut atas radius 28, bayangan hijau | Putih dengan sisi atas lurus dan bayangan hitam tipis seperti referensi |
| Tujuan | Absensi Pegawai, Absensi Siswa, Akun | Tetap tiga tujuan tersebut dan urutan yang sama |
| Aksesibilitas | Semantics button, selected, label, dan onTap sudah ada | Tetap lengkap meskipun label visual disembunyikan |

Pemilik implementasi Selanga:

- `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart`: `_ShellDestination`, state `_destination`, `_employeeView`, `_studentView`, `_BottomNavigation`, dan `_BottomNavigationItem`.
- `Mobile/test/dashboard_screen_test.dart`: tes pergantian halaman, penyimpanan pilihan tab, semantics, dan layout existing.
- `Mobile/test/test_helpers.dart`: gunakan harness/fake existing bila dibutuhkan.
- `Mobile/pubspec.yaml`: tidak ada dependency Tabler; tidak perlu menambahkannya hanya untuk meniru desain.

Referensi lokal yang dibaca tanpa diedit:

- `D:\PROJECT\NODEJS\santrensmart\apps\Mobile\lib\features\wali_santri\main\main_screen.dart`.
- `D:\PROJECT\NODEJS\santrensmart\apps\Mobile\lib\features\guru_staff\main\main_screen.dart`.
- `D:\PROJECT\NODEJS\santrensmart\apps\Mobile\lib\features\merchant\main\merchant_main_screen.dart`.

Ketiganya memakai pola `_buildBottomNav` dan `_buildNavItem` yang sama. Jika folder referensi tidak tersedia, lanjutkan berdasarkan spesifikasi lengkap di issue ini; jangan terhenti hanya karena referensi tidak dapat dibuka.

## Spesifikasi desain yang sudah diputuskan

- Bar memenuhi lebar bagian bawah layar; bukan kartu mengambang. Putih `#FFFFFF`, tanpa radius besar pada sudut atas.
- Bayangan mengacu referensi: hitam opacity `0.04`, blur `20`, offset `(0, -5)`.
- Padding dasar: horizontal `16`, atas/bawah `8`, ditambah inset bawah perangkat tepat satu kali melalui `SafeArea` atau mekanisme existing yang setara.
- Item aktif berbentuk pil dengan radius `24`, padding horizontal `16` dan vertikal `12` pada ukuran normal.
- Latar pil memakai `_shellGreen` (`#173F36`) dengan alpha `0.10`. Ikon dan teks aktif memakai `_shellGreen`; jangan memakai warna emas untuk indikator aktif ini.
- Ikon berukuran sekitar `24`. Item tidak aktif memakai abu-abu setara `Colors.grey.shade400`, tanpa latar pil berwarna.
- Ikon existing tetap: `Icons.badge_outlined`, `Icons.groups_2_outlined`, dan `Icons.account_circle_outlined`.
- Label aktif tetap lengkap: **Absensi Pegawai**, **Absensi Siswa**, atau **Akun**. Teks di kanan ikon dengan jarak `8`, ukuran normal `14`, ketebalan `FontWeight.w600`.
- Menu aktif mengambil ruang untuk ikon + label; dua menu lain tetap memiliki area sentuh yang layak. Jangan mempertahankan tiga kolom sama lebar jika menyebabkan label aktif terjepit.
- Transisi latar dan muncul/hilangnya label sekitar `300 ms`, kurva `Curves.easeOutQuint`, menggunakan animasi Flutter yang sesuai seperti `AnimatedContainer` dan `AnimatedSize`.
- Saat `MediaQuery.disableAnimationsOf(context)` bernilai true, seluruh animasi bottom navigation berdurasi nol.
- Pada layar kecil atau teks besar, utamakan label lengkap dan area sentuh minimal `48 × 48` logical pixels. Gunakan constraint fleksibel dan wrapping label aktif jika diperlukan; tinggi bar boleh bertambah. Jangan mengecilkan skala teks sistem, memotong label dengan ellipsis, atau menimbulkan overflow.
- Pertahankan batas lebar isi existing `560` pada layar lebar jika masih cocok. Bar tetap berada di bawah dan tidak mengambil tinggi halaman yang tidak diperlukan.

## Invariant dan batas lingkup

- Tiga tujuan tetap terhubung pada halaman yang sama; pilihan awal tetap Absensi Pegawai.
- Pilihan tab absensi/riwayat terakhir untuk pegawai dan siswa tetap tersimpan saat berpindah tujuan.
- State pemilihan tetap dimiliki dashboard; jangan membuat state kedua pada item navigasi.
- Pertahankan key `dashboard-nav-employee`, `dashboard-nav-student`, dan `dashboard-nav-account` agar tes dan otomasi existing tetap dapat digunakan.
- Semua menu, termasuk yang hanya berupa ikon, memiliki label semantics lengkap, status selected yang benar, dan aksi tap. Hindari label/aksi semantics terduplikasi. Pertahankan dukungan fokus dan aktivasi keyboard dari kontrol existing.
- Bottom inset perangkat tidak dihitung dua kali. Konten halaman terakhir tetap dapat diakses dan tidak tertutup bar.
- Jangan mengubah header, desain halaman, autentikasi, token, logout, konfigurasi tenant/API, atau domain absensi/profil. Fitur yang masih belum tersedia tetap menyatakan keadaan existing secara jujur.
- Perubahan cukup pada komponen bottom navigation, integrasi layout yang diperlukan, tes relevan, dan catatan issue. Tidak perlu layanan, interface, atau sistem tema baru.

## Langkah implementasi dan hasil yang diharapkan

### 1. Periksa kondisi terbaru

1. Baca file sasaran, status git, dan tes dashboard.
2. Telusuri callback `onSelected` sampai `_destination` dan `_buildPage`; identifikasi state tab yang harus dipertahankan.
3. Periksa constraint tinggi/lebar bar dan safe area existing. Pastikan `Center`/`ConstrainedBox` tidak membuat bar memenuhi tinggi halaman.
4. Baca referensi bila tersedia, lalu catat bagian spesifikasi yang sudah terpenuhi agar tidak dikerjakan ulang.

Hasil: daftar perubahan yang terarah tanpa mengubah perilaku halaman.

### 2. Ubah bar dan item pada pemilik existing

1. Sederhanakan dekorasi `_BottomNavigation` sesuai spesifikasi putih, bayangan tipis, dan tanpa radius atas besar.
2. Susun item agar pil aktif dapat melebar, sementara dua ikon lain tetap dapat disentuh dengan mudah.
3. Ubah `_BottomNavigationItem` dari susunan vertikal menjadi ikon + label aktif horizontal. Sembunyikan label visual item tidak aktif, tetapi pertahankan label semantics.
4. Terapkan warna, spacing, animasi, dan reduce motion sesuai spesifikasi.
5. Pertahankan key, callback, serta satu sumber state pilihan existing. Hindari penggantian sistem navigasi atau animasi halaman yang tidak diperlukan.

Hasil: pola visual mengikuti SantrenSmart dengan identitas hijau Selanga.

### 3. Pastikan layout dan aksesibilitas

1. Periksa lebar logical `320`, `390`, dan layar lebar, serta skala teks `1.0` dan `2.0`. Uji ketiga tujuan aktif, terutama label Absensi Pegawai yang paling panjang.
2. Pastikan tidak ada overflow saat diam maupun selama transisi; label aktif lengkap dan area sentuh setiap item minimal `48 × 48`.
3. Periksa inset bawah nonnol, misalnya `24`, agar bar aman terhadap gesture area dan tidak memiliki padding bawah ganda.
4. Pastikan semantics setiap item menyebut label lengkap, hanya satu item selected, dan tap melalui semantics benar-benar membuka halaman tujuan.
5. Periksa reduce motion dan navigasi cepat antarmenu tanpa exception atau state yang salah.

Hasil: desain tetap dapat digunakan pada layar kecil, teks besar, dan pembaca layar.

### 4. Sesuaikan tes yang relevan

1. Gunakan `Mobile/test/dashboard_screen_test.dart` dan harness existing; perluas seperlunya agar dapat menguji animasi aktif serta reduce motion, karena harness sekarang mematikan animasi secara default.
2. Tambahkan pemeriksaan terarah bahwa label visual hanya hadir di item aktif dan ikon semua tujuan tetap hadir. Batasi pencarian pada subtree navigasi, karena judul halaman dapat memakai teks label yang sama.
3. Pertahankan tes pergantian halaman dan penyimpanan tab terakhir. Jangan menghapus assertion perilaku hanya agar tes lulus.
4. Verifikasi semantics label/selected/tap, ukuran area sentuh, layout sempit/teks besar/inset, serta satu transisi animasi dengan animasi benar-benar aktif. Gunakan pump berdurasi terbatas jika timer dashboard membuat settling tidak sesuai.
5. Jangan menulis snapshot seluruh halaman atau tes yang hanya menyalin seluruh konstanta styling. Fokus pada perilaku dan risiko layout perubahan ini.

Hasil: bukti otomatis untuk navigasi, aksesibilitas, dan regresi layout utama.

### 5. Selesaikan pemeriksaan sebelum build

Dari folder `D:\PROJECT\Selanga\Mobile`:

```powershell
dart format lib/features/dashboard/presentation/dashboard_screen.dart test/dashboard_screen_test.dart
flutter analyze
flutter test test/dashboard_screen_test.dart
```

Jika file tes/helper lain diubah, format dan jalankan tes terkait tersebut juga. Perbaiki temuan yang disebabkan perubahan ini sebelum melanjutkan. Jalankan pemeriksaan lebih luas hanya jika ditemukan dampak di luar dashboard. Periksa diff agar tidak ada perubahan di luar lingkup.

Siapkan seluruh source final dan pastikan konfigurasi build existing tersedia. `config/local-device.json` sudah ditemukan saat issue dibuat; gunakan konfigurasi tersebut tanpa mencetak isinya atau mengganti koneksi lokal untuk pekerjaan visual ini. Jika kemudian tidak tersedia, ikuti `Mobile/config/README.md` dan konfigurasi lokal yang valid; jangan menanamkan secret atau membuat konfigurasi palsu hanya agar build berjalan.

Hasil: source final sudah rapi, analyze dan tes relevan lulus; tidak ada pekerjaan kode yang sengaja ditunda setelah build.

### 6. Jalankan satu build final

Hanya setelah langkah 1–5 selesai, dari folder `Mobile` jalankan **sekali saja**:

```powershell
flutter build apk --debug --dart-define-from-file=config/local-device.json
```

- Jangan menjalankan variasi build lain sebelum/sesudah perintah ini.
- Catat hasil, waktu, dan lokasi APK jika berhasil: `Mobile/build/app/outputs/flutter-apk/app-debug.apk`.
- Jika perangkat sudah tersedia, APK yang sama boleh dipakai untuk pemeriksaan manual tanpa rebuild. Jangan menganggap perangkat fisik wajib tersedia agar bagian source/tes dapat diselesaikan.
- Bila gagal atau ada koreksi setelah build, ikuti aturan satu percobaan di atas dan laporkan keterbatasan artefak secara jujur.

### 7. Perbarui issue dan laporan akhir

Isi checklist berdasarkan bukti nyata, ringkas file yang berubah, hasil analyze/tes, hasil satu build, dan pemeriksaan visual yang tersedia. Jika ada pekerjaan belum selesai yang masih dapat dilakukan dalam lingkup, kerjakan sebelum mengakhiri. Jika ada hambatan eksternal, catat penyebab spesifik dan pekerjaan tersisa tanpa menandai selesai secara keliru.

## Kriteria penerimaan

- [x] Bar putih bersisi atas lurus dan memiliki bayangan tipis sesuai referensi.
- [x] Item aktif berupa pil hijau lembut dengan ikon serta label hijau sejajar.
- [x] Dua item tidak aktif hanya menampilkan ikon abu-abu, dengan label semantics tetap lengkap.
- [x] Tiga tujuan, urutan, key, pilihan awal, dan state tab terakhir tetap benar.
- [x] Animasi sekitar 300 ms berjalan dan reduce motion meniadakan animasi navigasi.
- [x] Tidak ada overflow pada ukuran/skala teks yang diuji, termasuk saat transisi; label aktif lengkap dan area sentuh minimal 48 × 48.
- [x] Safe area bawah benar, bar tidak menghabiskan tinggi halaman, dan konten tidak tertutup.
- [x] Semantics label/selected/tap dan kontrol keyboard tetap berfungsi.
- [x] Analyze dan tes relevan lulus; temuan yang belum selesai dicatat jujur.
- [x] Tepat satu percobaan build APK dilakukan di akhir; hasil dan kesesuaian artefak dengan source dilaporkan.
- [x] Tidak ada perubahan domain, autentikasi, Backend/Frontend, atau file referensi SantrenSmart.

## Catatan pelaksanaan

### Implementasi

- `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart`: bar putih
  tanpa radius atas dengan bayangan `0.04`/blur `20`/offset `(0, -5)`;
  padding `16 x 8` dan `SafeArea` bawah; item aktif melebar sebagai pil
  `_shellGreen` alpha `0.10`; ikon serta label aktif hijau; item tidak aktif
  selebar `48` hanya menampilkan ikon abu-abu. Animasi ukuran, pil, dan label
  memakai `300 ms` serta `Curves.easeOutQuint`; reduce motion melewati animasi.
- Label dan aksi semantics tetap berada pada satu node per tujuan. Key
  `dashboard-nav-employee`, `dashboard-nav-student`, dan
  `dashboard-nav-account`, urutan tujuan, callback, serta satu sumber state
  dashboard tidak berubah.
- Kontainer status absensi pegawai dibuat fleksibel terhadap skala teks besar
  agar label tetap lengkap tanpa overflow. Header, halaman, autentikasi, dan
  domain tidak diubah.
- `Mobile/test/dashboard_screen_test.dart`: harness dapat mengaktifkan animasi
  dan mensimulasikan bottom inset. Tes diperluas untuk label visual tunggal,
  pil/bar, area sentuh, transisi, reduce motion, semantics/tap, safe area,
  lebar `320`, `390`, layar lebar, serta skala teks `1.0`, `1.5`, dan `2.0`.

### Verifikasi

- `dart format` pada source dan tes dashboard: berhasil, tidak ada perubahan
  setelah format final.
- `flutter analyze`: **No issues found** (2,2 detik pada pemeriksaan final).
- `flutter test test/dashboard_screen_test.dart`: **12 tes lulus**.
- Satu percobaan build final:
  `flutter build apk --debug --dart-define-from-file=config/local-device.json`
  berhasil dalam 51,0 detik.
- Artefak: `Mobile/build/app/outputs/flutter-apk/app-debug.apk`.
- Tidak dilakukan `flutter run`, build release/appbundle/Windows/iOS, build
  Backend/Frontend, commit, push, atau deploy.
- Verifikasi visual perangkat fisik tidak dilakukan; pemeriksaan yang tersedia
  adalah widget test pada constraint yang ditentukan. APK berhasil dibangun
  dari source final dan tidak ada koreksi source setelah percobaan build.
