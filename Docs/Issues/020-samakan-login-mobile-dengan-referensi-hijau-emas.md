# Issue 020 — Samakan Login Mobile dengan Referensi Hijau–Emas

## Status

`DONE` — implementasi, verifikasi statis/tes, review render 390 × 844, dan satu build APK debug final berhasil. Issue 019 tidak diubah menjadi selesai.

## Permintaan pengguna dan prioritas

Perbaiki `Mobile/lib/features/auth/presentation/login_screen.dart` agar komposisi, dekorasi, dan **palet warnanya mengikuti gambar Login.png yang diberikan pengguna**. Pengguna menegaskan bahwa palet warna juga harus sama.

Issue ini melanjutkan dan menggantikan keputusan visual issue 019 yang bertentangan, khususnya aksen terakota, warna login mengikuti override tenant, judul form rata tengah, dan komposisi yang terlalu ringkas. Pertahankan hasil autentikasi yang sudah benar dari issue sebelumnya. Jangan menandai issue 019 selesai secara otomatis.

Referensi permanen dalam repository: [login-reference.png](020-evidence/login-reference.png). Buka gambar ini sebelum implementasi; jangan bergantung pada ingatan percakapan atau proyek SantrenSmart.

## Instruksi wajib untuk AI pelaksana

1. **Langsung kerjakan seluruh langkah yang belum selesai dan masih dapat dikerjakan. Jangan berhenti pada rencana, contoh kode, atau tawaran melanjutkan.** Checklist yang masih kosong berarti perlu diperiksa dan dituntaskan, bukan otomatis dilewati.
2. **Jangan terlalu banyak bertanya.** Gunakan keputusan eksplisit dalam issue ini untuk warna, ukuran, copy, ikon, fallback fitur, dan verifikasi. Ambil keputusan teknis rutin sendiri. Bertanya hanya jika ada konflik material yang tidak bisa diselesaikan dengan instruksi repository dan issue ini.
3. Baca instruksi repository yang berlaku dan jalankan `git status --short`. Working tree sudah berisi banyak perubahan, termasuk login dan tes; baca kondisi terbaru dan pertahankan pekerjaan yang sudah ada. Jangan reset, restore massal, atau format seluruh repository.
4. Batasi implementasi pada Mobile dan bukti/progres issue ini. Jangan mengubah Backend, Frontend, alur bisnis, endpoint, payload, konfigurasi tenant global, atau branding layar lain untuk kebutuhan login.
5. **Jalankan build aplikasi hanya SATU KALI di akhir**, setelah implementasi, review visual yang memungkinkan, format, analyze, dan tes selesai. Tidak boleh build setiap tahap atau tiga kali untuk platform/varian berbeda.
6. Build tunggal issue ini: `flutter build apk --debug` dari folder `Mobile`. Jangan menjalankan release APK, appbundle, build Windows/iOS, Gradle langsung, `flutter run`, atau memicu CI build tambahan. Build lama issue 019 bukan bukti build kode issue 020.
7. `dart format`, `flutter analyze`, dan `flutter test` adalah pemeriksaan sebelum build; jalankan seperlunya secara terarah. Jangan mengulang pemeriksaan yang sudah lulus tanpa perubahan atau temuan baru.
8. Jika satu build final gagal, baca penyebab, perbaiki yang masih dalam lingkup, lalu verifikasi dengan analyze/tes yang relevan. **Jangan build kedua dalam pelaksanaan issue ini.** Catat kegagalan dan perubahan setelah build; status belum DONE. Jangan klaim APK lama memuat kode terbaru. Percobaan build berikutnya membutuhkan instruksi baru pengguna.
9. Jangan commit, push, deploy, menambahkan layanan eksternal, atau mengunduh dependency/font baru tanpa kebutuhan. Gunakan widget dan dependency yang tersedia.
10. Laporkan hasil sebenarnya. Jika perangkat, SDK, akses, atau fitur pendukung belum tersedia, catat hambatan spesifik dan selesaikan bagian lain yang dapat dikerjakan. Jangan mengarang screenshot, hasil tes, login berhasil, atau fitur biometrik.

## Kondisi awal yang perlu dipahami

- Login sudah memiliki header berwarna, logo tenant, kartu overlap, username, password, validasi, toggle password, loading, dan penanganan error.
- Header dan tombol saat ini menggunakan `tenant.primaryColor`; beberapa warna lokal masih memakai palet issue 019, termasuk terakota `#9A4F32`.
- Judul/deskripsi form saat ini rata tengah. Badge emas, pola titik, baris opsi, divider, tombol sidik jari, dan footer referensi belum lengkap pada source yang diperiksa.
- `SessionController.login` menerima username/password. SessionManager menyimpan sesi aman dan memulihkannya lewat mekanisme yang sudah ada.
- Tidak ditemukan package biometrik pada `Mobile/pubspec.yaml` yang diperiksa. Jangan menganggap tombol sidik jari sudah memiliki autentikasi nyata.
- Temuan ini adalah pembacaan source, bukan hasil menjalankan aplikasi. Verifikasi kondisi terbaru sebelum mengedit.

## Sumber yang dibaca, berurutan

1. `Docs/Issues/020-evidence/login-reference.png`: target visual utama.
2. `Mobile/lib/features/auth/presentation/login_screen.dart`: struktur dan interaksi sekarang.
3. `Mobile/lib/shared/widgets/tenant_logo.dart`: logo dan fallback yang harus digunakan kembali.
4. `Mobile/lib/core/theme/app_theme.dart`, `app_colors.dart`, `Mobile/lib/core/tenant/tenant_context.dart`: pahami styling yang diwariskan supaya warna tenant tidak bocor ke login.
5. `Mobile/lib/core/session/session_refresher.dart`, `auth_session.dart`, `Mobile/lib/app/app_router.dart`: pahami kontrak autentikasi; tidak perlu menulis ulang.
6. `Mobile/test/login_screen_test.dart`, `test_helpers.dart`, `Mobile/pubspec.yaml`, `Mobile/README.md`: harness tes, dependency, dan prasyarat build.
7. Issue 019 hanya sebagai konteks implementasi dan pemeriksaan terdahulu. Target visual untuk pekerjaan ini tetap gambar dan ketentuan issue 020.

## Palet wajib dan batas penerapannya

Nilai berikut merupakan perkiraan awal dari referensi, bukan hasil sampling piksel. Jika tersedia alat sampling gambar, ambil warna dari area datar gambar, hindari tepi antialias/bayangan, lalu perbarui token dengan hasilnya. Jika alat tidak tersedia, langsung gunakan tabel ini dan catat keterbatasannya; jangan berhenti untuk bertanya.

| Peran | Nilai awal |
| --- | --- |
| Header, teks utama, ikon, tombol | `#173F36` |
| Sisi terang gradasi tombol | `#23574B` |
| Kuning emas, badge, lingkaran panah, garis tautan | `#E8B914` |
| Latar halaman | `#F5F3EB` |
| Kartu form dan wadah logo | `#FFFFFF` |
| Latar input dan tombol biometrik | `#FAF8F3` |
| Border input dan divider | `#E6DFD1` |
| Kotak ikon input | `#E7EFEC` |
| Teks pendukung/placeholder/footer | `#65736E` |

- Buat token warna lokal login yang mudah dibaca. Terapkan eksplisit pada input, fokus, checkbox, tautan, indikator loading, dan tombol agar tema tenant tidak mengganti paletnya.
- **Palet login tetap mengikuti gambar meskipun primary/secondary tenant adalah navy, merah, atau warna lain.** Jangan mengubah nilai TenantContext/AppConfig, splash, dashboard, atau tema global untuk mencapainya.
- Logo dan identitas tenant tetap memakai sumber yang sudah ada. Default nama aplikasi Selanga Mobile; gunakan `tenant.appName` untuk identitas yang dikonfigurasi. Badge default “Portal Pegawai Sekolah”; nama sekolah runtime dapat digunakan jika sudah tersedia dan membungkus dengan aman.
- Warna emas digunakan sebagai aksen, bukan teks kecil di atas putih. Pertahankan warna status error yang terbaca.

## Spesifikasi komposisi

Gambar berukuran 780 × 1688 piksel; ini bukan ukuran logical pixel Flutter. Gunakan rasio untuk komposisi, jangan menyalin semua angka piksel gambar menjadi ukuran widget.

Urutan elemen dari atas:

1. **Header hijau tua**: memenuhi lebar layar, dengan ujung bawah membulat besar. Pola titik samar di kiri/atas, dua lingkaran outline besar di kanan atas, lingkaran transparan kehijauan/emas di kiri bawah, dan titik emas kecil di kanan. Buat dengan Canvas/CustomPainter atau widget Flutter; dekorasi harus IgnorePointer/ExcludeSemantics dan terpotong pada header.
2. **Logo bulat putih**: gunakan TenantLogo dan asset fallback Selanga yang ada, sekitar 72–80 logical pixel pada ponsel normal. Logo utuh, tidak terpotong dan tidak diregangkan.
3. **Judul aplikasi putih tebal**, sekitar 28–30 sp, lalu badge berbentuk kapsul dengan border emas tipis dan teks emas. Beri jarak lega seperti referensi.
4. **Kartu form putih overlap header**: pada lebar logical 390, margin luar sekitar 20, padding dalam sekitar 22, radius sekitar 30, bayangan lembut ke bawah. Target awal tepi atas kartu sekitar 31% tinggi viewport normal; header hijau masih terlihat di belakang sisi kartu sampai sekitar 44% tinggi viewport. Capai dengan layout yang dapat beradaptasi, bukan tinggi tetap yang memotong konten.
5. **Judul rata kiri** “Selamat Datang”, sekitar 24 sp tebal, dan deskripsi “Masuk dengan akun pegawai sekolah Anda untuk melanjutkan.” sekitar 14–15 sp, tinggi baris nyaman.
6. Label **Username** lalu input “Masukkan username”. Input sekitar 54 logical pixel minimum, radius 16, border beige, latar krem muda. Ikon pengguna ada di dalam kotak hijau pucat membulat di sisi kiri.
7. Label **Kata sandi** lalu input “Masukkan kata sandi” dengan styling sama, ikon gembok dan toggle visibilitas di kanan. Saat tersembunyi gunakan ikon mata dicoret seperti referensi; tooltip mengikuti aksi yang tersedia.
8. Baris **Ingat saya** di kiri dan **Lupa kata sandi?** di kanan. Checkbox hijau tua dengan centang putih; tautan hijau tua tebal dengan garis emas. Pada layar sempit atau teks besar, wrap/tumpuk agar tetap terbaca dan dapat disentuh.
9. **Tombol Masuk** selebar isi kartu, tinggi sekitar 56, radius sekitar 18, gradasi hijau halus dan bayangan lembut. Teks putih tebal, diikuti ikon panah kanan hijau dalam lingkaran emas. Seluruh tombol merupakan satu aksi submit; lingkaran panah bukan tombol terpisah.
10. **Divider “atau”**, garis beige kiri-kanan, kemudian tombol outline krem **Masuk dengan sidik jari** dengan ikon sidik jari hijau.
11. Di luar kartu, footer rata tengah **“Butuh bantuan? Hubungi admin sekolah Anda.”** berwarna abu kehijauan, dengan jarak bawah dan safe area cukup.

Responsivitas: gunakan scroll, batas lebar kartu sekitar 520 logical pixel di layar lebar, padding aman, dan ruang untuk keyboard. Pada layar pendek header boleh diringkas. Pastikan kontrol di area overlap tetap menerima sentuhan; transform visual tidak boleh membuat tombol keluar area hit testing. Jangan mengecilkan font untuk memaksa semua isi masuk satu layar.

Gunakan font yang sudah tersedia; bentuk referensi terlihat geometris, tetapi jangan mengklaim font tertentu dari gambar. Tidak perlu dependency font baru. Catat jika font bawaan membuat hasil belum identik.

## Keputusan untuk fitur yang belum tersedia

Tujuan issue ini adalah tampilan dan kesinambungan login yang sudah ada. Keputusan default berikut mencegah AI berhenti bertanya atau membuat autentikasi palsu:

1. **Lupa kata sandi**: gunakan alur pemulihan yang sudah tersedia di Mobile jika benar-benar ada. Jika belum ada, tap menampilkan dialog: “Untuk mengatur ulang kata sandi, hubungi admin sekolah Anda.” dengan tombol “Mengerti”. Jangan membuat endpoint atau pengiriman email baru.
2. **Sidik jari**: gunakan integrasi biometrik yang sudah bekerja jika ditemukan. Jika belum ada, tombol tetap ada sesuai referensi dan tap menampilkan dialog jujur: “Login dengan sidik jari belum tersedia. Silakan masuk menggunakan username dan kata sandi.” Jangan membuat autentikasi sukses lokal, menyimpan password, atau menganggap autentikasi perangkat setara sesi server. Implementasi biometrik nyata di luar lingkup issue ini.
3. **Ingat saya**: audit terlebih dahulu apakah preferensi persistensi sudah tersedia. Jika ada, hubungkan checkbox ke perilaku yang ada dan tes persistensinya. Jika belum ada, jangan membuat checkbox aktif yang hanya berubah secara visual. Tampilkan checkbox tercentang namun nonaktif, dengan keterangan terlihat “Sesi tersimpan otomatis di perangkat ini.” dan semantics yang sesuai. Pertahankan penyimpanan sesi yang sudah ada. Catat deviasi kecil dari referensi ini di hasil akhir; jangan mengubah kontrak SessionController/keamanan sesi hanya demi checkbox.
4. Dialog tidak boleh menghilangkan isi form, melakukan request palsu, atau menutupi error autentikasi secara permanen. Saat submit berjalan, nonaktifkan aksi yang dapat mengganggu request.

## Langkah implementasi dan hasil tiap langkah

### Langkah 1 — Audit dan tetapkan perubahan minimal

- Periksa working tree, buka gambar, dan baca file sumber di atas.
- Catat perbedaan nyata dari referensi, tes lama yang mengasumsikan warna tenant, dan status tiga fitur tambahan.
- Pilih widget lokal/private atau painter sederhana; hindari membuat framework tema atau abstraction service baru.
- Hasil: daftar file sasaran dan keputusan fallback fitur dicatat singkat pada progres issue.

### Langkah 2 — Terapkan palet dan header

- Ganti token lokal yang menyimpang, terutama terakota, teks utama, latar input, dan warna dari tenant.
- Buat dekorasi, logo, judul, badge, dan area hijau di belakang kartu mengikuti referensi.
- Pastikan status bar terbaca di atas hijau dan navigation bar sesuai latar krem.
- Hasil: header dan warna tetap sama pada tenant dengan primary yang berbeda, identitas/logo tetap benar.

### Langkah 3 — Selesaikan kartu, form, dan elemen pendukung

- Susun ulang spacing, alignment kiri, radius, ikon berkotak, tombol utama, divider, tombol biometrik, footer.
- Terapkan interaksi sesuai keputusan fitur di atas. Pertahankan key widget lama yang dipakai tes; tambahkan key baru hanya jika membantu tes perilaku.
- Pertahankan validasi, AutofillGroup, next menuju password, done untuk submit, loading, serta fokus dan pengguliran saat keyboard muncul.
- Hasil: seluruh elemen referensi hadir, aksi tambahan memberikan perilaku yang jujur, tidak ada kontrol aktif palsu.

### Langkah 4 — Jaga kontrak autentikasi

- Jangan mengubah username yang di-trim dan password yang dikirim apa adanya; cegah submit ganda.
- Pertahankan pembersihan password saat sukses/gagal, `initialMessage`, `ApiException.safeMessage`, pesan error umum aman, dan live region error.
- Navigasi tetap melalui AppRouter setelah sesi valid dan widget mounted. Jangan mengubah restore/refresh/token/isolation UUID tenant.
- Hasil: login lama berfungsi seperti sebelumnya, perubahan hanya tampilan dan aksi pendukung yang ditentukan.

### Langkah 5 — Verifikasi seluruh perubahan SEBELUM build

1. Format hanya file Dart yang diubah.
2. Jalankan `flutter analyze` dari `Mobile` satu kali setelah kode siap; perbaiki temuan relevan dan ulang hanya jika memang ada perubahan untuk mengatasinya.
3. Perbarui dan jalankan `flutter test test/login_screen_test.dart`. Pertahankan tes autentikasi yang bermakna; ubah ekspektasi warna login mengikuti keputusan issue 020. Jangan menghapus tes hanya untuk meloloskan hasil.
4. Pastikan cakupan yang relevan: validasi kosong, password toggle, request tertunda/submit ganda, gagal dan pembersihan password, initialMessage, navigasi sukses, dialog fallback, serta palet tetap saat tenant memakai warna lain. Gunakan harness yang sudah ada.
5. Periksa layout pada logical viewport 390 × 844, 320 × 568, landscape/layar lebar, keyboard inset sekitar 300, serta text scale 1.5–2.0. Tidak boleh overflow, teks terpotong, atau kontrol tidak terjangkau. Tes widget parametrik yang ringkas cukup; jangan membuat ratusan snapshot untuk setiap warna/radius.
6. Review visual dengan screenshot/render widget jika fasilitas tersedia tanpa build aplikasi tambahan. Bandingkan urutan, proporsi header/kartu, warna, ikon, spacing dan footer dengan referensi. Jangan menyalin gambar referensi sebagai background halaman atau sebagai bukti implementasi.
7. Jika emulator/perangkat sudah tersedia, sisakan pemeriksaan manual pada APK hasil build tunggal nanti. Jangan menjalankan `flutter run` untuk pratinjau. Jika visual tidak dapat diverifikasi, catat keterbatasan itu.
8. Tinjau diff dan selesaikan semua temuan yang dapat dikerjakan sebelum lanjut. Tes tambahan hanya untuk file/perilaku terkait yang benar-benar berubah.

Hasil: kode final siap dibangun; hasil pemeriksaan, perintah, dan keterbatasan dicatat.

### Langkah 6 — SATU build final dan pelaporan

1. Setelah langkah 1–5 selesai, dari `Mobile` jalankan **sekali saja**: `flutter build apk --debug`.
2. Catat perintah, hasil/exit code dan lokasi APK jika berhasil. Gunakan konfigurasi development/README yang sah; jangan mengarang secret produksi.
3. Jika perangkat tersedia, pasang/jalankan APK yang sudah dihasilkan untuk pemeriksaan manual tanpa memicu build baru. Jangan klaim login server berhasil tanpa akun/akses yang tersedia.
4. Simpan bukti implementasi yang benar-benar dihasilkan di `Docs/Issues/020-evidence/`, dengan nama berbeda dari `login-reference.png`.
5. Perbarui checklist dan status. DONE hanya jika implementasi, pemeriksaan wajib dan build final lulus. Jika build gagal atau ada hambatan material, tulis bagian yang sudah selesai dan bagian tertunda beserta penyebabnya.

## Checklist penerimaan

- [x] Gambar referensi telah dibuka dan perbedaan dari issue 019 dipahami.
- [x] Palet hijau–emas–krem konsisten, tidak berubah oleh primary/secondary tenant.
- [x] Header memiliki pola titik, lingkaran, logo bulat, judul putih, dan badge emas.
- [x] Kartu overlap, proporsi, alignment kiri, radius, dan bayangan mendekati referensi.
- [x] Input krem berikon kotak hijau pucat, label, placeholder, dan toggle password sesuai.
- [x] Baris opsi, tombol Masuk dengan panah emas, divider, tombol sidik jari, dan footer tersedia.
- [x] Fitur belum tersedia memakai fallback eksplisit; tidak ada login palsu atau penyimpanan password.
- [x] Kontrak login, error, loading, autofill, pembersihan password, dan navigasi dipertahankan.
- [x] Layar kecil, teks besar, keyboard, scrolling, aksesibilitas, dan hit testing diperiksa.
- [x] Formatting, analyze, dan tes relevan lulus sebelum build final.
- [x] Build APK debug dilakukan satu kali di akhir dan hasil aktual dicatat.
- [x] Bukti visual yang tersedia dan keterbatasan dilaporkan dengan jujur.
- [x] Tidak ada perubahan Backend/Frontend/tema global atau perubahan pengguna yang tertimpa.

## Progres dan bukti pelaksanaan

Diisi AI pelaksana berdasarkan pekerjaan nyata:

- File kode dan tes yang diubah:
  - `Mobile/lib/features/auth/presentation/login_screen.dart`
  - `Mobile/test/login_screen_test.dart`
- Referensi `020-evidence/login-reference.png` dibuka dan dibandingkan langsung. Sampel area datar menghasilkan hijau header `#173F36`, emas aksen sekitar `#E9B824`, latar input `#FAF8F3`, dan latar halaman `#F1EFE8`; nilai tersebut dipakai sebagai token lokal login.
- Header, kartu, form, tombol, divider, tombol biometrik, dan footer dibuat ulang tanpa memakai warna primary/secondary tenant. Tenant tetap mengisi logo dan identitas aplikasi/sekolah.
- Tidak ditemukan integrasi biometrik maupun preferensi persistensi terpisah. Tombol sidik jari menampilkan dialog jujur bahwa fitur belum tersedia. Tautan lupa kata sandi menampilkan instruksi menghubungi admin sekolah.
- Karena sesi selalu disimpan otomatis melalui secure storage, “Ingat saya” ditampilkan tercentang tetapi nonaktif dengan keterangan dan semantik “Sesi tersimpan otomatis di perangkat ini.” Tidak ada kontrak `SessionController` atau keamanan sesi yang diubah.
- Kontrak autentikasi dipertahankan: username di-trim, password dikirim tanpa trim, submit ganda dicegah, password dibersihkan setelah sukses/gagal, error aman menjadi live region, autofill tetap aktif, dan navigasi tetap melalui `AppRouter.openDashboard`.

### Verifikasi

- `dart format lib/features/auth/presentation/login_screen.dart test/login_screen_test.dart`: lulus.
- `flutter analyze --no-pub`: **No issues found**.
- `flutter test test/login_screen_test.dart --no-pub`: **14 tes lulus**. Cakupan mencakup validasi kosong, toggle password, submit ganda, pembersihan password, trim username, pesan awal, navigasi sukses, palet tetap pada tenant merah, kedua dialog fallback, semantik “Ingat saya”, viewport 320 × 568 dengan keyboard dan teks 1,5, teks 2,0, serta landscape 844 × 390.
- Review render widget 390 × 844 disimpan di `Docs/Issues/020-evidence/login-implementation-390x844.png`. Render menampilkan logo aset Selanga, header dekoratif, tepi kartu di sekitar 31% tinggi viewport, dan palet akhir.

### Build dan hambatan

- Jumlah percobaan build issue 020: **1 dari maksimal 1**.
- Perintah: `flutter build apk --debug` dari `Mobile`.
- Hasil: berhasil, exit code `0`, waktu build `82,1s`.
- Artefak: `Mobile/build/app/outputs/flutter-apk/app-debug.apk`.
- `adb devices` tidak menemukan perangkat/emulator, sehingga APK belum dipasang atau diperiksa manual.
- Tidak ada kredensial/server yang digunakan; login ke backend nyata tidak diklaim.
- Screenshot adalah render widget, bukan tangkapan perangkat. Font Roboto bawaan SDK dimuat khusus agar bukti render menampilkan teks, sedangkan aplikasi tetap memakai font platform yang tersedia tanpa dependency/font baru; bentuk tipografi karenanya tidak diklaim identik piksel dengan referensi.
