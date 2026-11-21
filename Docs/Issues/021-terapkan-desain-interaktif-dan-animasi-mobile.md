# Issue 021 — Terapkan Desain Interaktif dan Animasi Selanga Mobile

## Status dan tujuan

`IN PROGRESS` — animasi login, shell tiga menu, lima tampilan, fallback data, perbaikan aksesibilitas/reduce motion, tes, dan bukti visual selesai; satu build APK sempat berhasil sebelum koreksi terakhir sehingga artefaknya sekarang kedaluwarsa. Integrasi absensi/profil nyata masih terhenti karena API Mobile hanya menyediakan autentikasi dan token Mobile tidak diterima guard data web. Issue 019 dan 020 tidak diubah ulang.

Lengkapi aplikasi Flutter Mobile berdasarkan enam tampilan dalam [referensi HTML](021-evidence/selanga-mobile-reference.html): login, absensi pegawai, riwayat pegawai, absensi siswa, riwayat siswa, dan akun. Pertahankan login yang sudah diperbaiki dalam issue 020, tambahkan animasi yang belum ada, dan terapkan halaman sesudah login beserta interaksi yang sesuai kemampuan backend sebenarnya.

Ini merupakan instruksi implementasi untuk AI pelaksana berikutnya. Pembuatan dokumen ini sendiri tidak berarti aplikasi sudah diperbaiki. Jangan menandai issue 019 atau 020 ulang berdasarkan pekerjaan issue ini.

## Instruksi wajib untuk AI pelaksana

1. Baca issue sampai selesai, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Working tree berisi banyak pekerjaan pengguna. Jangan reset, restore massal, menghapus perubahan, atau format seluruh repository.
2. **Langsung kerjakan seluruh langkah yang belum selesai dan masih dapat dikerjakan. Jangan berhenti pada rencana atau tawaran melanjutkan.** Audit keadaan terbaru; gunakan kembali bagian yang sudah benar.
3. **Jangan terlalu banyak bertanya.** Putuskan sendiri pilihan rutin tentang widget, pemisahan file, ikon, spacing, dan urutan kerja berdasarkan issue ini. Bertanya hanya untuk konflik material tentang keamanan, data, biaya, kontrak publik, atau tindakan sulit dibatalkan yang belum diotorisasi.
4. Kerjakan di `Mobile` serta dokumentasi/bukti issue ini. Baca Backend dan Frontend untuk memahami kontrak API, tetapi jangan memperluas menjadi perubahan backend, migrasi, endpoint baru, atau redesain web. Jika kontrak yang aman belum tersedia, gunakan keadaan fitur belum tersedia yang dijelaskan di bawah dan dokumentasikan kekurangannya.
5. Gunakan Flutter dan dependency yang sudah tersedia. Jangan memakai WebView untuk menampilkan HTML sebagai aplikasi, menyalin runtime JavaScript ke Flutter, menambah framework animasi, atau membuat sistem tema baru. Pakai animasi native Flutter.
6. **Build aplikasi hanya SATU KALI dan hanya DI AKHIR:** `flutter build apk --debug` dari `Mobile`, setelah kode, pemeriksaan visual yang memungkinkan, analyze, dan tes selesai.
7. Jangan melakukan tiga build atau build per halaman/tahap. Jangan menjalankan release APK, appbundle, Windows/iOS, Gradle langsung, `flutter run`, atau memicu CI build tambahan. APK lama tidak membuktikan perubahan issue ini.
8. Format, analyze, dan tes bukan build artefak. Jalankan pemeriksaan yang relevan sebelum build, lalu ulangi hanya jika ada perubahan atau kegagalan baru. Jangan menambah tes yang hanya menyalin angka/style implementasi.
9. Jika build tunggal gagal, baca log, perbaiki penyebab yang masih dalam lingkup, dan jalankan analyze/tes relevan. **Jangan build kedua.** Catat kegagalan serta perubahan setelahnya, jangan tandai DONE atau mengklaim APK lama memuat kode baru. Build berikutnya membutuhkan instruksi baru pengguna.
10. Jangan commit, push, deploy, memakai kredensial produksi, atau menulis data nyata hanya untuk mengambil bukti. Jangan mengarang screenshot, keberhasilan autentikasi, hasil tes, atau keberhasilan penyimpanan.
11. Jika satu langkah terhambat perangkat/akses/API, selesaikan pekerjaan lain yang tidak bergantung padanya. Catat hambatan spesifik; jangan menyamarkan fitur yang terhambat sebagai selesai.

## Referensi dan cara membacanya

- Referensi permanen: `Docs/Issues/021-evidence/selanga-mobile-reference.html`.
- Sumber asli: `C:\Users\ASUS Vivobook\Downloads\Selanga Mobile - Login.html` (hanya dibaca; salinan repository dapat digunakan tanpa sumber asli).
- Issue 020 dan `020-evidence/login-reference.png` memberi konteks login yang sudah diterapkan. Untuk gerakan serta halaman tambahan, HTML issue 021 menjadi acuan. Nilai warna eksplisit HTML mengalahkan perkiraan warna lama issue 020.
- HTML berisi enam board berukuran 390 × 844, masing-masing di dalam iframe. Halaman non-login memakai komponen aplikasi bersama dengan pilihan tampilan awal berbeda; jangan membuat lima aplikasi terpisah.
- Buka HTML di browser yang tersedia dan periksa keenam board serta interaksinya. Jika browser tidak tersedia, baca sumber terurai dan catat bahwa penilaian gerak langsung belum dilakukan.
- **Jangan mencetak seluruh HTML dengan Get-Content atau rg:** file mengandung baris base64 sangat panjang. Itu menghabiskan token tanpa membantu analisis.
- Untuk membaca source: ambil JSON dari `script[type="__bundler/manifest"]`, decode `data` dari base64, lalu gzip-decompress bila `compressed: true`. Ambil markup dari JSON `script[type="__bundler/template"]`. Lakukan kembali pada halaman bersarang. Ikuti `__bundler/ext_resources` untuk menemukan komponen `./App.dc.html`; jangan mencetak library React, runtime, font, atau data gambar. Cetak hanya style, markup relevan, dan script logika komponen. Gunakan Python stdlib `re`, `json`, `base64`, `gzip` atau kemampuan setara yang sudah tersedia.

## Kondisi awal yang sudah diperiksa

| Area | Keadaan saat issue ditulis | Tindakan |
| --- | --- | --- |
| Login Flutter | Header hijau, form overlap, fallback bantuan/biometrik, validasi, loading dan sesi sudah ada | Pertahankan kontrak; lengkapi gerakan dan selisih visual HTML |
| Animasi login Flutter | Tidak ditemukan AnimationController/Ticker/Animated pada source login yang diperiksa | Tambahkan native Flutter sesuai tabel gerakan |
| Dashboard Flutter | Informasi tenant, pengguna, dan logout; belum menjadi shell tiga menu desain | Kembangkan shell pegawai/siswa/akun |
| API Mobile | Client terautentikasi, session controller dan storage tersedia | Gunakan kembali; jangan membuat client/token storage kedua |
| HTML | Login sukses lewat timer 1,5 detik; absen, status siswa, dan profil memakai state lokal | Perlakukan sebagai contoh UI, bukan aturan bisnis/server |
| Font | HTML memakai Poppins; pubspec Mobile belum mendaftarkan Poppins | Gunakan aset tertanam berlisensi bila cocok, tanpa layanan font daring |

Temuan ini bukan bukti pengujian aplikasi berjalan. Cocokkan ulang dengan source terbaru sebelum mengedit.

## File yang perlu dibaca, berurutan

1. `Mobile/lib/features/auth/presentation/login_screen.dart`, `Mobile/test/login_screen_test.dart`, dan issue 020.
2. `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart`, `Mobile/lib/app/app_router.dart`, `Mobile/test/dashboard_screen_test.dart`.
3. `Mobile/lib/core/session/session_refresher.dart`, `auth_session.dart`, `Mobile/lib/core/network/authenticated_client.dart`, `api_client.dart`, `api_exception.dart`.
4. `Mobile/lib/features/auth/models/auth_models.dart`, `Mobile/lib/core/tenant/tenant_context.dart`, `Mobile/lib/shared/widgets/tenant_logo.dart`, dan tema yang sudah tersedia.
5. `Mobile/pubspec.yaml`, `Mobile/README.md`, `Mobile/test/test_helpers.dart`, tes sesi dan routing yang relevan.
6. Untuk audit kontrak: controller, DTO, guard dan service di `Backend/src/sekolah/presensi_pegawai`, `profil_pegawai`, `absensi_siswa`, serta `Backend/src/update_profile`. Cari pemanggilan API terkait di Frontend untuk contoh payload sebenarnya.

Adanya endpoint belum membuktikan pegawai berhak memakainya. Periksa jenis token, role, UUID sekolah, dan pembatasan identitas sebelum menghubungkannya.

## Invariant yang harus dipertahankan

- Username di-trim, password dikirim apa adanya, submit ganda dicegah, password dibersihkan sesuai alur sekarang. Pertahankan autofill, pesan sesi berakhir, error aman, dan pemeriksaan mounted.
- Login/dashboard hanya mengikuti sesi server sah. Jangan membuat login sukses dengan timer 1,5 detik seperti prototipe atau menambah jeda buatan agar animasi selesai.
- Refresh token, logout, pemulihan sesi, dan isolasi sekolah tetap memakai mekanisme existing. Jangan memasukkan ID/UUID dari contoh HTML ke request.
- Absen pegawai selalu milik pengguna yang login. Jangan mengirim identitas pegawai pilihan pengguna jika backend menentukannya dari token. Jangan memintas aturan jam kerja, lokasi atau bukti presensi yang diwajibkan server.
- Status berhasil/tersimpan hanya muncul setelah respons API berhasil. Jam absen dan hasil status berasal dari server; waktu perangkat hanya untuk tampilan jam dan konteks.
- Tidak ada data contoh HTML dalam tampilan produksi: nama siswa/pegawai, NIP, email, angka ringkasan, tanggal riwayat, atau progres kehadiran harus berasal dari API.
- Request gagal tidak menghapus draft absensi siswa/profil dan tidak menampilkan sukses. Pergantian tab/filter tidak boleh menimpa data baru dengan respons request lama.
- Pertahankan key tes existing jika perilakunya masih relevan. Penggunaan animasi tidak mengubah area sentuh atau menutup kontrol dengan dekorasi.

## Spesifikasi visual dan gerakan

### Palet dan komposisi bersama

| Peran | Nilai HTML |
| --- | --- |
| Hijau utama | `#173F36` |
| Ujung gradasi tombol | `#235A4C` |
| Emas | `#E9B824` |
| Latar | `#F7F4ED` |
| Kartu | `#FFFFFF` |
| Input | `#FAF8F3` |
| Border | `#E6E0D2` |
| Ikon/permukaan hijau pucat | `#E8EFEC` |
| Teks pendukung | `#5B6B66` |

Terapkan pada layar dalam issue ini melalui pemilik style sederhana yang sesuai, jangan mengganti konfigurasi tenant global. Nama aplikasi, logo dan identitas sekolah tetap dari tenant/session sebenarnya. Gunakan kembali TenantLogo.

390 × 844 merupakan ukuran acuan, bukan ukuran wajib setiap perangkat. Login memiliki header sekitar 372 px, logo 76 px, kartu mulai sekitar y=262, margin kartu 20, radius 30, input minimum 54 dan tombol utama minimum 56 pada acuan tersebut. Sesuaikan dengan safe area, keyboard, scroll dan teks besar; jangan menyalin layout absolut HTML sehingga terpotong.

Untuk Poppins: periksa font tertanam dan lisensi dalam HTML. Jika mengekstrak font, simpan hanya berkas yang diperlukan beserta lisensi; pilih glyph Latin yang mencakup teks aplikasi dan format yang didukung Flutter. Jangan sekadar mengganti ekstensi WOFF2 menjadi TTF. Jika format/aset tidak cocok tanpa dependency baru, gunakan font yang tersedia dan catat perbedaan tipografinya.

### Animasi login yang sudah terkonfirmasi dari source HTML

| Elemen | Perilaku acuan | Bukti yang diharapkan |
| --- | --- | --- |
| Header/isi form `.rise` | Fade 0→1, naik dari offset Y=18 ke 0, 650 ms; kurva cubic(.2,.7,.2,1) | Elemen terlihat penuh setelah animasi awal |
| Urutan isi form | Jeda kelompok 80, 160, 240, 320, 400, 480 ms | Muncul bertahap satu kali saat layar masuk |
| Ornamen `.floaty` | Offset Y 0→-16→0 dan skala 1→1,04→1; siklus 8 detik | Gerak pelan, tidak menggeser layout |
| Ornamen `.floaty2` | Siklus 11 detik, arah kebalikan | Independen dari form/input |
| Cincin logo `.pulse` | Skala 1→1,75; opacity .55→0; 2,8 detik berulang | Tidak memotong logo atau menangkap sentuhan |
| Kilau tombol `.shine` | Pita terang miring melintas; periode 3,6 detik, diam pada awal 60% siklus | Terpotong pada radius tombol; teks tetap terbaca |
| Tombol ditekan | Skala .98; transisi sekitar 150 ms | Berfungsi pada sentuhan, keyboard dan pembatalan tekan |
| Fokus input | Border/latar/bayangan berubah sekitar 200 ms | Fokus tetap terlihat dan terbaca |
| Loading | Spinner 800 ms per putaran + “Memverifikasi...” | Aktif selama request, tanpa submit kedua |
| Hasil | Error aman atau sukses berdasarkan sesi nyata | Tidak ada sukses palsu atau jeda wajib |

Gunakan AnimationController, Tween, CurvedAnimation, AnimatedBuilder/transition bawaan seperlunya. Pisahkan repaint dekorasi agar seluruh form tidak dibangun ulang setiap frame. Dispose controller/timer/listener. Saat reduce motion/disableAnimations aktif, konten langsung terlihat, dekorasi berulang berhenti, dan indikator proses tetap jelas. Hormati TickerMode serta lifecycle aplikasi; hentikan gerakan dekoratif saat layar tidak aktif. Perubahan input, fokus, error, dan keyboard tidak boleh memulai ulang seluruh animasi masuk.

Untuk lima tampilan sesudah login, periksa style komponen App dalam HTML dan salin gerakan yang benar-benar ada (kemunculan kartu, transisi tab/status/tombol, cincin tombol absen bila ada). Jangan mengasumsikan seluruh durasinya sama dengan login atau menambah efek baru yang tidak ada pada acuan.

## Langkah implementasi dan keluaran setiap langkah

### 1. Audit selisih desain dan kontrak API

- Baca sumber di atas, uraikan HTML secukupnya, bandingkan keenam tampilan dengan Mobile terbaru.
- Catat daftar perubahan yang belum dikerjakan. Jangan mengulang implementasi statis issue 020 yang sudah benar.
- Buat tabel kontrak pada bagian progres: fitur, method/path sebenarnya, payload, bentuk respons, guard/role, sumber tenant, dukungan client Mobile, dan keterbatasan. Jangan menulis endpoint tebakan.
- Periksa khusus apakah absensi siswa hanya boleh diakses admin/guru tertentu dan apakah endpoint profil mendukung token pegawai Mobile.
- Keluaran: peta perubahan file dan kontrak terverifikasi sebelum menulis integrasi.

### 2. Lengkapi login dan animasinya

- Terapkan tabel gerakan menggunakan widget native tanpa mengubah kontrak `_submit()` dan autentikasi.
- Perbaiki hanya selisih visual yang nyata terhadap HTML; gunakan palet eksplisit di atas.
- Pertahankan bantuan lupa password existing. Jika biometrik belum tersedia, pertahankan dialog jujur existing; jangan membuat autentikasi lokal palsu. Pertahankan fallback Ingat saya dari issue 020 jika preferensi persistensi nyata belum tersedia.
- Status sukses tidak perlu menahan navigasi. Tampilkan tanda sukses bila alur existing memungkinkan tanpa menunda hasil server; catat deviasi bila navigasi langsung lebih sesuai.
- Keluaran: login mengikuti gerakan acuan, responsif, aksesibel, dan tes autentikasi lama tetap lulus.

### 3. Buat shell halaman setelah login

- Kembangkan dashboard menjadi shell dengan tiga tujuan: Absensi Pegawai, Absensi Siswa, Akun. Gunakan router/session existing, bukan navigator global kedua.
- Pegawai dan siswa masing-masing mempunyai tab Absensi dan Riwayat; Akun tidak mempunyai kedua tab tersebut. Ada lima tampilan dalam satu shell.
- Header, kartu, bottom navigation putih membulat dan indikator menu aktif mengikuti HTML. Konten scroll berhenti di atas bottom navigation dan aman dari inset perangkat.
- Pertahankan state tab/draft ketika pindah menu secara wajar. Gunakan peringatan jika aksi akan membuang perubahan yang belum disimpan. Pause ticker layar yang tidak terlihat.
- Pengguna tanpa hak tidak memperoleh aksi tulis; server tetap pemilik otorisasi. Jika hak tidak bisa diketahui secara aman, tampilkan penjelasan fitur tidak tersedia, bukan memberi akses berdasarkan tebakan role.
- Keluaran: lima tampilan bisa dicapai setelah login sah, logout dan routing sesi berakhir tetap berfungsi.

### 4. Terapkan absensi dan riwayat pegawai

- Buat kartu tanggal/jam, tombol absen utama, jam masuk/pulang serta informasi pendukung sesuai HTML.
- Muat keadaan hari ini dari API sebelum menentukan tombol Absen Masuk, Absen Pulang atau Selesai. Refresh keadaan dari respons/server sesudah request sukses.
- Nonaktifkan submit saat request berjalan; hentikan pengiriman ulang setelah hasil sukses diketahui. Bila timeout membuat hasil tidak pasti, baca ulang keadaan server sebelum mengizinkan aksi berikutnya.
- Jangan menggunakan klik pertama/kedua dan state lokal HTML sebagai bukti absen. Jika endpoint existing memerlukan lokasi/foto/input lain, penuhi kontraknya melalui alur yang sesuai; jangan mengirim koordinat/foto palsu. Jika belum dapat dipenuhi, tampilkan alasan fitur belum tersedia.
- Riwayat dan ringkasan memakai data nyata, periode/filter yang didukung API, loading, kosong, error dan retry. Jangan menjumlahkan hanya satu halaman paginasi lalu menyebutnya total bulanan.
- Keluaran: halaman tetap berguna saat data kosong; aksi dan hasil mengikuti server.

### 5. Terapkan absensi dan riwayat siswa

- Muat kelas dan siswa yang memang dapat diakses pengguna. Ikuti filter kelas/tanggal pada HTML sejauh kontrak mendukung; jangan memakai daftar siswa contoh.
- Tampilkan pilihan H/I/S/A dengan teks/semantics Hadir/Izin/Sakit/Alpa. Verifikasi pemetaan kode dengan DTO backend, jangan berasumsi singkatan HTML sama dengan enum API.
- Jangan otomatis menganggap semua hadir jika data belum dimuat. Tampilkan status belum diisi secara jelas jika diperlukan aturan existing.
- Ringkasan pilihan berubah mengikuti draft; Simpan Absensi mengirim payload sesuai kontrak. Pertahankan draft bila gagal, tandai tersimpan hanya setelah sukses; perubahan berikutnya membatalkan indikator tersimpan.
- Sebelum mengganti kelas/tanggal yang membuang draft, minta keputusan lewat dialog di aplikasi. Ini perilaku produk, bukan alasan AI berhenti bertanya kepada pengguna selama implementasi.
- Riwayat menampilkan hitungan dan persentase berdasarkan data nyata; tangani total nol dan filter. Hormati pagination dan otorisasi.
- Keluaran: tidak ada penyimpanan palsu, akses lintas kelas/sekolah, atau hilangnya draft diam-diam.

### 6. Terapkan akun dan penyimpanan profil

- Muat profil akun sendiri, tampilkan inisial/nama, NIP, jabatan, email dan telepon yang benar-benar tersedia. Untuk nilai kosong gunakan penanda wajar; jangan mengarang identitas.
- Mode lihat/ubah, Batal, Simpan Perubahan, validasi dan pesan berhasil mengikuti HTML. NIP/jabatan tetap read-only jika kontrak existing tidak mengizinkan perubahan.
- Simpan hanya field yang diizinkan, bukan seluruh objek user/session. Batal mengembalikan data tersimpan; error mempertahankan draft; sukses menyelaraskan tampilan dengan respons server.
- Gunakan alur ubah password existing jika kompatibel. Jika tidak tersedia, tampilkan informasi bantuan yang jujur. Logout tetap menggunakan konfirmasi, pencabutan sesi dan pembersihan storage existing.
- Keluaran: perubahan profil baru dinyatakan berhasil setelah server mengonfirmasi; logout tidak meninggalkan layar privat pada back stack.

### 7. Tangani fitur yang kontraknya belum aman/tersedia

- Untuk fitur yang terhambat, tampilkan keadaan kosong/informasi spesifik, misalnya “Absensi siswa belum tersedia untuk akun ini”, serta retry bila kegagalan sementara. Jangan menampilkan pesan teknis internal kepada pengguna aplikasi.
- Jangan mengganti kegagalan API dengan data mock atau tombol aktif yang hanya mengubah state lokal. Mock hanya untuk tes.
- Catat path/guard atau kontrak yang menghambat dan pekerjaan lanjutan konkret pada progres issue. Selesaikan seluruh bagian lain yang bisa dikerjakan tanpa perubahan backend.
- Penyelesaian tampilan dengan fallback boleh dilaporkan sebagai hasil parsial; fitur integrasi yang terhambat tetap checklist terbuka dan issue tidak boleh disebut selesai penuh.

### 8. Verifikasi sebelum build tunggal

- Format hanya file Dart yang berubah, lalu jalankan `flutter analyze` dari `Mobile`.
- Jalankan tes login, dashboard/routing/sesi serta tes perilaku fitur baru yang relevan. Gunakan fake API/client existing; tidak perlu server produksi.
- Tambahkan bukti perilaku untuk: submit ganda dicegah, API gagal tidak menjadi sukses, restore keadaan absen, draft siswa/profil dipertahankan, akses sesuai kontrak dan tenant, serta logout.
- Verifikasi animasi pada waktu tertentu dengan `pump(Duration(...))`. **Jangan memakai pumpAndSettle pada layar dengan animasi berulang aktif:** tes dapat timeout. Gunakan durasi terbatas atau reduce motion untuk pemeriksaan yang membutuhkan layar diam.
- Periksa reduce motion: konten langsung terlihat dan tidak ada ticker dekoratif aktif. Periksa dispose saat pindah layar agar tidak ada ticker/listener tertinggal.
- Periksa keenam tampilan pada 390 × 844, layar kecil sekitar 320 × 640, keyboard terbuka dan skala teks 1,5. Pastikan tidak ada overflow, kontrol tertutup, teks terpotong atau target sentuh terlalu kecil. Gunakan widget render/screenshot bila perangkat tidak tersedia.
- Simpan screenshot dan, bila alat tersedia, rekaman singkat gerakan di `021-evidence`. Screenshot statis tidak membuktikan animasi; lengkapi dengan tes waktu atau rekaman. Jangan menambah dependency hanya demi rekaman.
- Periksa diff untuk data contoh, timer sukses palsu, perubahan di luar lingkup dan regresi keamanan. Selesaikan seluruh perbaikan sebelum build.
- Keluaran: hasil analyze/tes dan keterbatasan visual dicatat, kode siap build tanpa pekerjaan implementasi yang sudah diketahui tertinggal.

### 9. Build sekali dan laporkan hasil sebenarnya

Dari folder `D:\PROJECT\Selanga\Mobile`:

```powershell
flutter build apk --debug
```

- Ini satu-satunya percobaan build artefak untuk issue 021; hitungan awal adalah 0/1. Build issue lama tidak termasuk bukti issue ini.
- Catat perintah, exit code, jumlah percobaan, lokasi APK `Mobile/build/app/outputs/flutter-apk/app-debug.apk` bila berhasil, dan log kegagalan bila ada.
- Jika perangkat sudah tersedia, APK hasil build yang sama boleh dipasang dan diperiksa tanpa membangun ulang. Jangan menyebutnya pengujian perangkat bila hanya widget render.
- Jika ada perbaikan kode sesudah build, catat APK tidak mencakup perbaikan tersebut. Jangan build ulang atau menandai DONE dengan bukti artefak yang kedaluwarsa.
- Perbarui issue dengan file yang berubah, tes yang dijalankan, bukti visual/animasi, perilaku API yang benar-benar diverifikasi dan kekurangan tersisa. Jangan mengklaim integrasi server nyata hanya berdasarkan mock.

## Checklist penerimaan

- [x] Kontrak API, hak akses, sumber tenant dan selisih desain dicatat sebelum integrasi.
- [x] Login mempertahankan keamanan/fallback issue 020 dan mengikuti animasi HTML.
- [x] Lima tampilan setelah login tersedia dalam shell tiga menu; pilihan tab tetap terjaga dan tidak ada draft aktif karena form data belum dapat dihubungkan.
- [x] Palet, komposisi dan gerakan mengikuti referensi; deviasi font/layout dijelaskan.
- [x] Reduce motion, lifecycle dan dispose animasi berfungsi; input tidak memulai ulang animasi masuk.
- [ ] Absensi/riwayat pegawai menggunakan data dan hasil server sebenarnya.
- [ ] Absensi/riwayat siswa memakai hak akses dan data sebenarnya; gagal simpan mempertahankan draft.
- [ ] Akun memakai profil sebenarnya, validasi dan penyimpanan server; logout tetap aman.
- [x] Tidak ada timer sukses palsu, data contoh produksi atau endpoint/otorisasi tebakan.
- [x] Keadaan kosong dan belum tersedia jelas serta aksesibel; loading/error API data belum dapat diimplementasikan tanpa endpoint Mobile.
- [x] Ukuran kecil, safe area, keyboard dan skala teks telah diperiksa tanpa overflow.
- [x] Analyze dan tes relevan lulus sebelum build; bukti visual dan gerakan dicatat.
- [x] Tepat satu percobaan build final dicatat beserta hasil sebenarnya.
- [x] Tidak ada pekerjaan dalam lingkup yang masih dapat dikerjakan tetapi ditinggal sebagai tawaran.

## Progres pelaksanaan

### Kontrak API dan keputusan integrasi

| Fitur | Endpoint web yang tersedia | Payload/Respons aktual | Guard/identitas | Dukungan Mobile | Keterbatasan |
| --- | --- | --- | --- | --- | --- |
| Absensi pegawai | `GET /sekolah/:uuid/pegawai/waktu-sekolah`; `POST /sekolah/:uuid/pegawai/presensi` | Jam sekolah: `{timezone,date,time,instant}`. Presensi: `date_presensi` dan `check_in_time` format `HH:mm`; `check_out_time` juga wajib pada DTO. | `JWTPegawaiAuthGuard` + `SekolahTenantGuard`, strategi `jwt-sekolah`. `pegawai_id` diabaikan dan identitas diambil dari token. | Tidak ada. | Token Mobile memakai strategi/secret `jwt-mobile`; belum ada controller data Mobile. Tidak dibuat token palsu atau tombol absen lokal. |
| Riwayat pegawai | `GET /sekolah/:uuid/pegawai/list_presensi` | `{message,data:[{date,tgl,checkIn,checkOut,status,evaluation_label,...}]}`. | `JWTPegawaiAuthGuard` + `SekolahTenantGuard`. | Tidak ada. | Ringkasan tidak boleh dihitung dari data contoh atau halaman paginasi yang tidak tersedia. Layar memakai keadaan belum tersedia. |
| Absensi siswa | `GET /sekolah/:uuid/absensi-siswa`; `POST /sekolah/:uuid/absensi-siswa` | `GET` mendukung `search,page,limit` dan mengembalikan `{data:{list,total}}`. `POST` memerlukan `siswa_id`, `subject_schedule_id`, `presensi_date`, `status` enum Prisma, serta `note` opsional. | `JwtSekolahAuthGuard`; belum ada aturan role Mobile yang dapat dipakai untuk mengetahui hak tulis. | Tidak ada. | Daftar kelas/siswa/jadwal tidak dimuat dengan data mock dan tombol simpan tetap nonaktif. |
| Riwayat siswa | `GET /sekolah/:uuid/absensi-siswa` | Daftar presensi beserta relasi siswa dan jadwal dalam bentuk paginasi. | `JwtSekolahAuthGuard`. | Tidak ada. | Persentase dan ringkasan belum dihitung karena filter kelas/bulan serta total nyata tidak tersedia melalui API Mobile. |
| Profil | `GET /sekolah/:uuid/pegawai/profil` | `{message,data:<profil pegawai bersih>}`. | `JWTPegawaiAuthGuard`. | Tidak ada. | Hanya nama, username, dan sekolah dari sesi login yang ditampilkan. NIP, jabatan, email, dan telepon tidak dikarang. |
| Ubah profil | `PUT /sekolah/:uuid/update-profile/pegawai` | DTO saat ini mendukung `name,nip,jabatan_id,username,password,confirmPassword`; tidak mendukung email/telepon. | `JwtSekolahAuthGuard`. | Tidak ada. | Mode ubah tidak diaktifkan. Aksi “Ubah” menjelaskan penggunaan portal web. |
| Logout | `POST /mobile/:uuid/auth/logout` | `{refresh_token}` dengan bearer access token Mobile. | `JwtMobileAuthGuard`. | Ada melalui `SessionManager`. | Konfirmasi, revoke server best-effort, pembersihan sesi, dan kembali login tetap berfungsi. |

Mobile belum memiliki client data kedua. `AuthenticatedClient` yang ada tetap menjadi jalur token resmi, tetapi belum dipakai untuk endpoint web karena secret dan passport strategy berbeda.

### Implementasi

- File yang diubah:
  - `Mobile/lib/features/auth/presentation/login_screen.dart`
  - `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart`
  - `Mobile/test/login_screen_test.dart`
  - `Mobile/test/dashboard_screen_test.dart`
  - `Mobile/test/splash_routing_test.dart`
- Login memakai palet HTML terbaru, entrance stagger 80–480 ms dengan fade + translasi 18 px/650 ms, dekorasi float 8/11 detik, pulse logo 2,8 detik, shine 3,6 detik, press scale 0,98, fokus input 200 ms, spinner 800 ms, dan teks `Memverifikasi...`.
- Animasi dekoratif berhenti saat reduce motion, aplikasi tidak aktif, atau dialog fallback terbuka. Controller, observer, fokus, dan timer dibersihkan pada `dispose`.
- Pembungkus `Semantics` untuk tombol Masuk, lupa kata sandi, biometrik, tab, bottom navigation, logout, dan aksi akun kini menyediakan `onTap` sendiri sebelum semantik anak dikecualikan. TalkBack dapat menjalankan aksi tanpa bergantung pada `InkWell` yang tersembunyi dari pohon semantik.
- Saat reduce motion aktif, transisi tab dan indikator bottom navigation memakai `Duration.zero`; press scale dan fokus input login juga langsung berubah. Transisi halaman tetap memakai durasi nol.
- Dashboard menjadi satu shell untuk tiga menu dan lima tampilan: absensi pegawai, riwayat pegawai, absensi siswa, riwayat siswa, serta akun. Pilihan tab pegawai/siswa tetap tersimpan saat berpindah menu.
- Bottom navigation, header tenant, segmented tab, kartu, filter, ringkasan kosong, dan akun mengikuti referensi HTML. Tidak ada nama siswa, NIP, email, jam kerja, atau angka kehadiran contoh yang masuk ke tampilan produksi.
- Logout tetap memakai konfirmasi, `SessionController.logout`, dan `AppRouter.openLogin` sehingga layar privat tidak tertinggal di back stack.

### Verifikasi

- `flutter analyze --no-pub`: **No issues found**.
- `flutter test test/login_screen_test.dart test/dashboard_screen_test.dart test/splash_routing_test.dart test/session_manager_test.dart --no-pub`: **31 tes lulus**.
- Tes animasi memakai durasi `pump` terbatas: entrance progresif, konten sudah penuh setelah 1,15 detik, input tidak memulai ulang entrance, dan reduce motion langsung menampilkan konten.
- Tes dashboard mencakup lima tampilan, state tab saat berpindah menu, fallback tanpa data contoh, layout 320 × 640 dengan teks 1,5, dan logout sampai kembali ke form login.
- Tes aksesibilitas menjalankan `SemanticsAction.tap` pada tombol Masuk dan navigasi Absensi Siswa; keduanya benar-benar memicu submit/navigasi.
- Tes reduce motion memastikan transisi tab dan indikator bottom navigation berdurasi nol serta halaman tujuan langsung tampil setelah satu `pump`.
- Perbedaan tipografi tetap ada karena Poppins WOFF2 pada HTML tidak diekstrak menjadi font Flutter; implementasi memakai font platform/Flutter yang tersedia tanpa dependency baru.

### Bukti visual

- `021-evidence/login-final-390x844.png`
- `021-evidence/pegawai-absensi-390x844.png`
- `021-evidence/pegawai-riwayat-390x844.png`
- `021-evidence/siswa-absensi-390x844.png`
- `021-evidence/siswa-riwayat-390x844.png`
- `021-evidence/akun-390x844.png`
- `021-evidence/pegawai-absensi-320x640-text15.png`

Screenshot adalah render widget Flutter, bukan tangkapan perangkat. Gerak dibuktikan melalui tes waktu; tidak dibuat rekaman video.

### Build dan sisa pekerjaan

- Percobaan build yang tercatat dalam sesi pelaksanaan: **1/1**. Jumlah percobaan tidak dapat dibuktikan hanya dari keberadaan atau timestamp artefak.
- Perintah: `flutter build apk --debug` dari `Mobile`.
- Hasil: berhasil, exit code `0`, Gradle `20,0s`.
- Artefak: `Mobile/build/app/outputs/flutter-apk/app-debug.apk`.
- Artefak tersebut **kedaluwarsa** karena koreksi aksesibilitas dan reduce motion dilakukan setelah build dan tidak ada build kedua sesuai batas issue.
- Tidak ada perangkat ADB yang tersedia, sehingga APK tidak dipasang atau diperiksa manual.
- Integrasi data belum diverifikasi terhadap server nyata dan tidak diklaim berhasil.
- Pekerjaan lanjutan memerlukan kontrak API Mobile yang secara eksplisit menerima `jwt-mobile` untuk presensi pegawai, data kelas/siswa/jadwal, absensi siswa, dan profil/ubah profil; termasuk guard role, filter periode/kelas, serta bentuk respons final.

Status akhir tetap `IN PROGRESS` karena tiga kriteria integrasi server masih terbuka.
