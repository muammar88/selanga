# Issue 022 — Sederhanakan Login Mobile dan Verifikasi Akun pada Server Lokal

## Status dan tujuan

`DONE` — login telah disederhanakan, konfigurasi HP fisik memakai IP LAN dan UUID sekolah terverifikasi, akun development berhasil login/logout melalui API Mobile, satu build final berhasil, dan APK yang sama berhasil login serta logout pada perangkat fisik.

Permintaan pengguna:

1. Hapus elemen pemisah **“atau”** dan tombol **“Masuk dengan sidik jari”** dari login Mobile.
2. Pastikan **teks Masuk dan ikon panah berada sebagai satu kelompok di tengah tombol**, secara horizontal dan vertikal.
3. Pastikan tersedia akun pegawai lokal dengan username/password yang benar-benar dapat digunakan melalui endpoint autentikasi Mobile.
4. Gunakan **IP server lokal** pada konfigurasi Mobile agar HP fisik dapat terhubung ke backend.

Issue ini melanjutkan source terbaru issue 021, termasuk koreksi aksesibilitas dan reduce motion. Permintaan terbaru mengalahkan ketentuan visual issue 020/021 yang masih mewajibkan divider dan biometrik. Jangan menandai issue 021 selesai: integrasi domain absensi/profil di luar lingkup issue 022.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short`. Pertahankan perubahan pengguna; jangan reset/restore massal atau format seluruh repository.
2. **Langsung kerjakan semua langkah yang belum selesai dan masih dapat dikerjakan. Jangan berhenti pada rencana, contoh kode, atau tawaran melanjutkan.** Periksa kondisi terbaru terlebih dahulu dan gunakan kembali perilaku yang sudah benar.
3. **Jangan terlalu banyak bertanya.** Putuskan sendiri detail rutin berdasarkan ketentuan issue ini. Bertanya hanya jika ada pilihan material tentang keamanan, data, biaya, kontrak publik atau tindakan sulit dibatalkan yang belum diotorisasi.
4. Batasi pekerjaan pada login/config/test/dokumentasi Mobile serta pemeriksaan backend lokal dan penyediaan akun demo lokal secara terbatas bila diperlukan. Jangan membangun API absensi/profil issue 021, mengubah sistem token, atau meredesain web.
5. **Build APK hanya SATU KALI, di AKHIR seluruh implementasi dan pemeriksaan**, melalui perintah pada langkah 8. Tidak boleh tiga build, build setiap tahap, atau mencoba varian/platform lain.
6. Jangan menjalankan `flutter run`, build release/appbundle/Windows/iOS, Gradle langsung, atau memicu CI build. Jangan menjalankan build Backend/Frontend untuk langkah ini. Gunakan server development existing bila perlu menjalankan backend; ini bukan izin untuk build artefak tambahan.
7. `dart format`, `flutter analyze`, `flutter test`, pemeriksaan HTTP dan server development boleh dijalankan sebelum build APK. Hindari pengulangan tes tanpa perubahan/temuan baru.
8. Bila satu build final gagal, baca penyebab, perbaiki yang masih dalam lingkup dan verifikasi dengan analyze/tes. **Jangan build kedua.** Catat source yang berubah setelah build; jangan klaim APK lama merupakan hasil final. Build berikutnya membutuhkan instruksi baru pengguna.
9. Jangan commit, push, deploy, mengubah firewall secara global, atau memakai database/akun produksi. Jangan menambahkan kredensial ke source aplikasi atau log token/password/hash database.
10. Bila perangkat, jaringan atau layanan belum tersedia, selesaikan bagian independen dan catat hambatan konkret. Jangan menyebut akun sudah terverifikasi hanya karena tercantum di seed, atau login HP berhasil hanya karena request dari komputer berhasil.

## Temuan awal dan sumber kebenaran

| Area | Keadaan yang ditemukan | Implikasi |
| --- | --- | --- |
| Login | `_LoginDivider`, `_BiometricButton`, dan dialog biometrik masih ada | Hapus UI beserta kode privat yang tidak dipakai |
| Tombol Masuk | Menggunakan `Stack` dan `Row(mainAxisSize: min)` | Periksa lebar area tombol dan pusat grup; alignment Row saja belum membuktikan grup berada di tengah tombol penuh |
| API debug | `AppConfig` fallback `http://10.0.2.2:3000` | Alamat ini khusus Android emulator, bukan alamat LAN untuk HP fisik |
| Tenant debug | Fallback UUID `00000000-0000-4000-8000-000000000001` | Dummy; harus diganti melalui konfigurasi lokal dengan UUID dari database aktif |
| IP LAN teramati | Adapter Wi-Fi 2: `192.168.1.3`, gateway `192.168.1.1` | Kandidat origin `http://192.168.1.3:3000`; baca ulang karena IP bisa berubah |
| Backend | Port bawaan 3000; Docker memetakan `3000:3000` | Pastikan instance backend yang benar aktif dan dapat dijangkau melalui LAN |
| Akun seed | `halim / halim123`, `budi1 / budi123`, `andi1 / andi123` | Contoh kandidat, bukan bukti akun ada pada database aktif |
| Build lama | APK issue 021 mendahului koreksi aksesibilitas/reduce motion | Build issue 022 harus berasal dari source terbaru dan konfigurasi LAN final |

Pada diskusi sebelumnya belum diperoleh bukti listener backend aktif di port 3000. Verifikasi ulang; jangan menganggap server pasti mati hanya berdasarkan pemeriksaan lama atau hasil yang mungkin dibatasi izin sistem.

File yang perlu dibaca:

- `Mobile/lib/features/auth/presentation/login_screen.dart`.
- `Mobile/lib/core/config/app_config.dart`, `api_config.dart`.
- `Mobile/lib/features/auth/data/auth_api.dart`, `Mobile/lib/core/network/api_client.dart`, dan pemilik sesi existing.
- `Mobile/test/login_screen_test.dart`, `app_config_test.dart`, `auth_api_test.dart`, `session_manager_test.dart`, `splash_routing_test.dart`, serta `test_helpers.dart`.
- `Mobile/README.md`, `Mobile/android/app/src/debug/AndroidManifest.xml`, manifest main dan konfigurasi Android terkait.
- `Backend/src/mobile/auth/auth.controller.ts`, `auth.service.ts`, `mobile-auth.config.ts`, `Backend/src/main.ts`, `Backend/package.json`.
- `Backend/seeds/pegawai.seed.ts`, `sekolah.seed.ts`, `Backend/prisma/seed.ts`, dan schema Prisma.
- Issue 021 untuk mengetahui koreksi yang harus dipertahankan dan keterbatasan API domain.

## Invariant yang harus dipertahankan

- Username di-trim, password dikirim apa adanya, validasi form dan pencegahan submit ganda tetap berjalan. Password dibersihkan sesuai kontrak existing.
- Login nyata melalui `POST /mobile/{schoolUuid}/auth/login`; jangan memakai endpoint login web atau membuat sesi sukses lokal.
- UUID sekolah dari konfigurasi build harus sesuai sekolah akun dan respons server. Jangan memintas pemeriksaan tenant agar login tampak berhasil.
- Token, refresh, secure storage, logout dan penanganan sesi berakhir menggunakan pemilik existing.
- Semantics tombol tetap menyediakan aksi tap bagi pembaca layar; aksi hanya aktif saat submit diizinkan. Pertahankan fokus keyboard dan ukuran sentuh minimum.
- Animasi masuk, kilau, press scale dan reduce motion yang masih relevan tetap berfungsi. Hapus hanya animasi/handler yang khusus melayani elemen yang dihilangkan.
- HTTP lokal diperbolehkan untuk Android debug melalui konfigurasi existing. Jangan melonggarkan konfigurasi release atau mengaktifkan cleartext global pada semua build.

## Langkah implementasi dan hasil yang diharapkan

### 1. Audit source terbaru dan lingkungan lokal

- Periksa status git dan baca file sasaran. Catat perubahan yang diperlukan, tanpa mengulang pekerjaan yang sudah benar.
- Baca ulang IP adapter aktif yang mempunyai gateway LAN. Abaikan alamat vEthernet/WSL, VPN/link-local `169.254.*`, loopback dan IP emulator untuk target HP fisik.
- Tentukan apakah backend berjalan langsung atau melalui Docker. Periksa layanan yang sudah aktif sebelum menyalakan instance kedua. Gunakan origin backend, bukan port Frontend atau IP internal container.
- Periksa listener, endpoint baca yang tersedia dan log startup secukupnya. Jangan mencetak seluruh environment karena dapat berisi secret.
- Jika backend lokal belum berjalan, gunakan perintah development existing dari `Backend` atau layanan existing sesuai dokumentasi. Jalankan helper background tanpa membuka jendela mengganggu, catat cara menghentikannya. Jangan menjalankan reset database atau rebuild Docker.
- Keluaran: IP/port aktual, status layanan, cara menjalankan server, dan daftar file sasaran dicatat di progres issue.

### 2. Hapus divider dan biometrik

- Hapus tampilan “atau”, garis kiri/kanannya, tombol sidik jari, handler/dialog khusus biometrik, serta class privat/import yang tidak lagi dipakai.
- Pertahankan Username, Kata sandi, toggle password, Ingat saya/fallback persistensi existing, Lupa kata sandi, Masuk, dan footer bantuan.
- Rapikan spacing bawah kartu: tidak ada tinggi kosong, separator tersisa, atau referensi animasi ke widget yang dihapus. Form tetap dapat digulir saat keyboard muncul.
- Perbarui tes yang sebelumnya mewajibkan biometrik menjadi pemeriksaan bahwa divider/tombol/dialog tersebut tidak hadir. Jangan menghapus tes autentikasi, error, sesi atau aksesibilitas yang masih relevan.
- Keluaran: form lebih ringkas, seluruh elemen biometrik hilang dari UI dan pohon semantics.

### 3. Pusatkan teks dan ikon tombol sebagai satu kelompok

- Pastikan area visual dan area sentuh tombol mengisi seluruh lebar isi kartu. Pusatkan grup teks + jarak + lingkaran panah pada titik tengah tombol tersebut.
- Gunakan constraint/alignment Flutter pada pemilik tombol, misalnya area selebar kartu dengan `Center` dan Row berukuran isi. Jangan menggeser teks/ikon memakai offset piksel untuk satu ukuran layar.
- Ikon tetap berada di kanan tulisan Masuk. Seluruh area tombol memicu satu submit, bukan dua tombol terpisah.
- Pada loading, spinner dan “Memverifikasi...” juga menjadi satu kelompok di tengah. Tidak boleh ada pergeseran grup karena ukuran Stack mengikuti anak terkecil.
- Pertahankan aksesibilitas tap, disable saat request, fokus, press scale dan reduce motion. Teks besar boleh menyesuaikan layout tanpa overflow atau font dikecilkan secara paksa.
- Keluaran: grup tepat di tengah pada lebar logical 320, 390, dan layar lebar; keadaan idle/loading keduanya benar.

### 4. Tetapkan konfigurasi Mobile untuk HP fisik

- Gunakan mekanisme `API_URL` dan `SCHOOL_UUID` existing; jangan hardcode IP pada AuthApi/ApiClient atau menggandakan konfigurasi.
- Siapkan satu berkas konfigurasi development, misalnya `Mobile/config/local-device.json`, yang hanya berisi nilai nonsecret `APP_NAME`, `API_URL`, `SCHOOL_UUID`. Gunakan IP LAN aktual hasil langkah 1 dan UUID database terverifikasi hasil langkah 5. Sediakan direktori bila perlu; dokumentasikan bahwa IP dapat berubah saat jaringan/DHCP berubah.
- `API_URL` harus berupa origin seperti `http://192.168.1.3:3000`, tanpa `/mobile`, UUID, endpoint login, query atau fragment. ApiConfig existing akan menambahkan path yang benar.
- UUID harus canonical dan benar-benar ditemukan pada database lokal. UUID dalam seed hanya kandidat; jangan menyalinnya tanpa memeriksa database aktif.
- Dokumentasikan berkas ini sebagai konfigurasi HP fisik. Fallback emulator existing boleh tetap tersedia; jangan mengubah semua pengguna menjadi IP komputer ini atau melemahkan validasi konfigurasi release.
- Pastikan Android debug sudah mengizinkan internet/HTTP lokal. Jangan menambahkan pengaturan release yang tidak diperlukan.
- HP dan komputer harus di jaringan yang saling menjangkau; identifikasi guest Wi-Fi/client isolation/VPN bila menghambat. Jangan menonaktifkan seluruh firewall. Jika pembukaan port memang diperlukan, jelaskan kebutuhan spesifik dan ikuti izin lingkungan untuk aturan terbatas pada jaringan privat.
- Keluaran: satu sumber konfigurasi lokal siap dipakai build final, tanpa credential tertanam.

### 5. Verifikasi atau sediakan akun pegawai demo lokal

- Pastikan database yang diperiksa adalah database development lokal yang dipakai instance backend aktif. Baca koneksi melalui mekanisme existing tanpa mencetak password koneksi.
- Cari kandidat `halim`, `budi1`, `andi1` dan sekolah terkait melalui query terbatas. Cukup tampilkan username, status aktif, nama sekolah dan UUID sekolah yang diperlukan. Jangan menampilkan hash password.
- Verifikasi pasangan password seed menggunakan bcrypt existing secara lokal atau langsung lewat autentikasi. Hash tidak dapat dianggap membuktikan password hanya dari nama variable seed.
- Utamakan memakai satu akun existing yang berhasil; akun lain laporkan terverifikasi hanya jika benar-benar diuji. Jangan menjanjikan ketiga akun pasti tersedia.
- Jika tidak ada kandidat yang cocok, buat akun demo khusus development secara idempotent pada sekolah lokal yang sudah ada, misalnya `pegawai_demo_local`. Gunakan helper/Prisma/bcrypt existing, field dan relasi yang valid, status `aktif`, serta password demo yang dicatat di dokumentasi lokal. Jangan menciptakan sekolah/NIP/jabatan palsu yang melanggar constraint.
- Pembuatan akun demo baru lokal dalam lingkup issue ini boleh dilakukan tanpa pertanyaan rutin. **Jangan menimpa password atau identitas akun existing**, membuat role admin, atau menulis ke database yang belum dipastikan lokal. Jika ada benturan username, pilih username demo baru yang jelas dan catat hasilnya.
- Jangan menjalankan seluruh seed/reset hanya untuk memperoleh akun. `Backend/prisma/seed.ts` masih mengimpor `./seeds/...` sedangkan berkas seed ditemukan di `Backend/seeds`; audit keadaan terbaru dan hindari menjalankan entrypoint rusak atau memindahkan semua seed sebagai pekerjaan tambahan.
- Keluaran: minimal satu akun lokal aktif, UUID sekolah yang benar, dan perubahan data demo yang tepat dicatat. Bila database tidak tersedia, catat akun belum dapat dipastikan; jangan klaim selesai.

### 6. Buktikan login melalui API Mobile dan konektivitas LAN

- Kirim request login ke origin LAN dan endpoint Mobile dengan UUID yang sama dengan konfigurasi final, menggunakan akun langkah 5. Jangan hanya menguji localhost atau endpoint web.
- Jangan mencetak respons penuh karena memuat access/refresh token. Baca token hanya di memori untuk memeriksa respons/menutup sesi; laporkan status HTTP, nama/username dan kecocokan UUID tanpa secret.
- Pastikan respons sukses mempunyai payload yang diterima parser Mobile existing: user, school dengan UUID sesuai, token dan expiry yang valid. Periksa kesiapan secret JWT Mobile dan tabel sesi melalui jalur normal; jangan mengganti secret dengan nilai asal atau melemahkan validasi.
- Tutup sesi pengujian melalui endpoint logout Mobile sesudah verifikasi. Jangan meninggalkan file token atau request berisi kredensial di repository.
- Bila login gagal, bedakan server tidak terjangkau, konfigurasi tenant salah, akun tidak aktif/password salah, dan kegagalan server. Perbaiki penyebab lokal yang dapat ditangani dalam lingkup tanpa menyamarkan error.
- Jika backend memerlukan migrasi yang belum diterapkan, jangan reset database atau menjalankan migrasi destruktif. Catat migrasi dan kebutuhan tindakan yang spesifik; ikuti aturan repository untuk perubahan data tersebut.
- Uji HTTP dari HP jika perangkat/jaringan tersedia tanpa memicu build aplikasi tambahan; endpoint baca yang sesuai cukup untuk membuktikan konektivitas. Setelah APK tunggal dibangun, uji login aplikasi memakai APK itu bila perangkat tersedia.
- Keluaran: login API nyata berhasil atau hambatan tepat dicatat. Pisahkan bukti HTTP dari komputer, konektivitas HP, dan login melalui APK.

### 7. Verifikasi source sebelum build

- Format hanya file Dart yang diubah, lalu jalankan `flutter analyze --no-pub` dari `Mobile` bila dependency sudah tersedia.
- Jalankan tes login/config/auth/routing/sesi yang terdampak secara terarah. Dependency baru tidak diperlukan untuk perubahan ini.
- Pertahankan tes submit ganda, pengiriman password asli, pembersihan password, error aman, sesi, semantics tap dan reduce motion dari issue sebelumnya.
- Tambahkan pemeriksaan bermakna bahwa divider/biometrik hilang serta **pusat bounding box gabungan teks + ikon** cocok dengan pusat tombol dalam toleransi kecil, pada keadaan idle/loading dan ukuran layar relevan. Jangan hanya menguji `mainAxisAlignment` bernilai center.
- Gunakan durasi `pump` terbatas pada layar dengan animasi berulang; hindari `pumpAndSettle` tanpa mematikan gerakan berulang.
- Periksa ukuran 390 × 844, 320 × 640 dengan keyboard dan teks 1,5, serta lebar besar. Pastikan tidak ada overflow dan footer/tombol tetap terjangkau.
- Simpan bukti screenshot dan ringkasan verifikasi di `Docs/Issues/022-evidence` bila alat render tersedia; gunakan nama jelas dan tanpa data sensitif.
- Periksa ulang konfigurasi LAN/tenant dan keberhasilan login API sebelum build. Selesaikan semua perubahan source yang diketahui diperlukan terlebih dahulu.
- Keluaran: source final, konfigurasi final, tes relevan lulus, dan kesiapan backend dinyatakan berdasarkan bukti.

### 8. Build satu kali di akhir

Dari `D:\PROJECT\Selanga\Mobile`, setelah berkas konfigurasi sudah lengkap:

```powershell
flutter build apk --debug --dart-define-from-file=config/local-device.json
```

- Ini **satu-satunya percobaan build artefak issue 022**, hitungan awal 0/1. Instruksi issue baru ini mengizinkan satu build baru setelah seluruh pekerjaan issue 022 siap; bukan tiga percobaan dan bukan pengulangan build issue 021.
- Jangan build hanya untuk mengetahui IP/UUID atau mencoba akun. Seluruh penentuan konfigurasi dan verifikasi API dilakukan sebelum build.
- Catat jumlah percobaan, perintah, exit code dan lokasi APK: `Mobile/build/app/outputs/flutter-apk/app-debug.apk` jika berhasil. Catat origin/UUID yang dibundel tanpa kredensial.
- Bila ada perangkat, pasang APK hasil build yang sama dan uji login tanpa `flutter run` atau rebuild. Jangan klaim pengujian perangkat bila perangkat tidak tersedia.
- Jika build gagal atau ada koreksi source setelah build, ikuti batas satu percobaan di atas. Status tetap IN PROGRESS dan artefak tidak boleh disebut final untuk source baru.

### 9. Dokumentasikan hasil dan pekerjaan tersisa

- Perbarui `Mobile/README.md` dengan cara menjalankan backend lokal, konfigurasi HP fisik, perbedaan IP LAN/emulator, cara menggunakan berkas development dan akun demo yang benar-benar terverifikasi.
- Password demo lokal boleh dicatat sebagai kredensial development yang eksplisit; jangan menyalin password akun pribadi/produksi atau menyimpannya dalam aplikasi. Jangan menyebut kandidat seed yang belum diuji sebagai akun yang dijamin berhasil.
- Catat file yang berubah, akun/tenant terverifikasi, hasil request API, tes/analyze, bukti visual, build dan pengujian perangkat beserta keterbatasannya.
- Perbarui checklist sesuai bukti. Jika ada pekerjaan yang belum selesai dan masih dapat dikerjakan, langsung lanjutkan; jangan berhenti menawarkan kelanjutan.
- Jangan menutup issue 021 hanya karena issue ini selesai; integrasi absensi/profilnya tetap pekerjaan tersendiri.

## Checklist penerimaan

- [x] Divider “atau”, tombol sidik jari dan kode khusus yang tidak terpakai sudah dihapus.
- [x] Grup Masuk + ikon tepat di tengah tombol penuh, horizontal dan vertikal.
- [x] Grup loading juga terpusat; tidak ada submit ganda atau regresi semantics/reduce motion.
- [x] Konfigurasi HP fisik memakai IP server LAN aktual dan UUID sekolah database aktif.
- [x] Tidak ada credential dalam source aplikasi, tidak ada pelonggaran release atau pemintasan tenant.
- [x] Minimal satu akun pegawai lokal aktif berhasil login melalui endpoint Mobile sebenarnya.
- [x] Sesi pengujian API ditutup; token/hash/secret tidak disimpan ke bukti.
- [x] Layout ukuran kecil/keyboard/teks besar aman; analyze dan tes relevan lulus.
- [x] Tepat satu percobaan build final tercatat; APK menggunakan konfigurasi lokal final dan source terbaru.
- [x] Dokumentasi membedakan login API dari komputer, konektivitas HP, dan login aplikasi pada perangkat.
- [x] Tidak ada langkah dalam lingkup yang masih dapat dikerjakan tetapi ditinggal sebagai tawaran.

## Progres pelaksanaan

- File yang diubah:
  - `Mobile/lib/features/auth/presentation/login_screen.dart`
  - `Mobile/test/login_screen_test.dart`
  - `Mobile/README.md`
  - `Mobile/config/local-device.example.json`
  - `Mobile/config/README.md`
  - `Docs/Issues/022-evidence/README.md`
  - bukti PNG di `Docs/Issues/022-evidence/`
- IP LAN diperiksa ulang pada adapter **Wi-Fi 2**: `192.168.1.3`, gateway `192.168.1.1`, jaringan `kinimi_5G`.
- Sesuai instruksi pengguna, pengujian tidak menggunakan Docker. Verifikasi memakai PostgreSQL native Laragon 14.5 pada `localhost:5432/selanga_db` dan backend Nest native yang sudah berjalan pada port 3000.
- Origin final: `http://192.168.1.3:3000`.
- UUID sekolah final: `550e8400-e29b-41d4-a716-446655440000` (`SMAN 9 ABDYA`), ditemukan langsung pada database aktif.
- Akun development terverifikasi: `budi1` / `budi123`, nama `Budi Santoso`, status `aktif`.
- Login API melalui IP LAN: HTTP `201`, payload sesi lengkap, username dan UUID sekolah sesuai. Logout API: HTTP `201`, `revoked=true`.
- Perubahan data: tidak ada akun/sekolah yang dibuat atau diubah. Dua `MobileSession` hasil pengujian tersimpan sebagai riwayat lalu sama-sama dicabut melalui logout API dan logout aplikasi.
- UI: divider, garis pemisah, tombol sidik jari, dialog dan class khusus biometrik dihapus. Tombol kini mengisi lebar isi kartu dan memakai satu `Center` yang sama untuk idle/loading.
- `flutter analyze --no-pub`: **No issues found**.
- `flutter test test/login_screen_test.dart test/app_config_test.dart test/auth_api_test.dart test/session_manager_test.dart test/splash_routing_test.dart --no-pub`: **34 tes lulus**.
- Tes bounding box memverifikasi pusat gabungan label + ikon pada 320, 390, dan 800 logical pixel serta keadaan loading. Tes juga memastikan submit ganda, semantics tap, error, sesi, dan reduce motion tetap bekerja.
- HTTP dari HP ke origin LAN berhasil; ping sekitar `3,63 ms` dan port HTTP merespons. Login APK pada perangkat `SM-A165F` (Android 16) membuka dashboard dengan identitas `Budi Santoso` dan sekolah `SMAN 9 ABDYA`, lalu logout mengembalikan aplikasi ke halaman login.
- Konfigurasi final: `Mobile/config/local-device.json`; tidak berisi credential, token, atau secret.
- Bukti visual tersedia di `Docs/Issues/022-evidence/README.md`.
- Percobaan build issue 022: **1/1**.
- Perintah: `flutter build apk --debug --dart-define-from-file=config/local-device.json` dari `Mobile`.
- Hasil: berhasil, exit code `0`, Gradle `44,1s`.
- APK: `Mobile/build/app/outputs/flutter-apk/app-debug.apk`, ukuran `179.210.433` byte, SHA-256 `5CFA7BEF5C7DDA35393A2C5F7E339F5CCFE19CA59C465FBC26B63EE38F477642`.
- APK terpasang pada perangkat dengan package `id.selanga.selanga_mobile`, versionName `1.0.0`, versionCode `1`.
- Gunakan `DONE` hanya jika tujuan implementasi, login API nyata dan artefak final terpenuhi. Jika pengujian perangkat tidak tersedia, catat keterbatasan itu secara eksplisit; jangan mengarang hasilnya. Jika akun/API/build belum terbukti, gunakan `IN PROGRESS` dengan hambatan konkret.
