# Issue 032 — Personalisasi Header Absensi Pegawai Mobile

## Status

`SELESAI PADA SOURCE DAN APK` - Perbaikan awal header pegawai telah diperluas ke
Absensi Siswa sesuai permintaan lanjutan pengguna. Analyze, 71 tes, dan satu build
APK untuk pekerjaan perluasan ini lulus. Smoke perangkat untuk UI siswa belum
dilakukan.
Catatan implementasi awal di bawah adalah riwayat; hasil terbaru dicatat pada
bagian Perluasan ke Absensi Siswa di akhir dokumen.

## Tujuan

Perbaiki header hijau halaman **Absensi Pegawai** agar menampilkan nama dan foto
pegawai yang sedang login, serta informasi jadwal hari ini. Header harus lebih
informatif, personal, dan tidak menyisakan ruang kosong berlebihan.

Permintaan ini berasal dari screenshot pengguna tanggal 21 November 2026 pukul
22.42: sapaan hanya berbunyi “Selamat malam”, avatar masih logo Selanga, dan area
hijau tampak kosong. Pengguna telah menyetujui nama di samping sapaan, foto
pegawai menggantikan logo, serta jadwal dan lokasi penugasan bila datanya tersedia.

## Instruksi wajib untuk AI pelaksana

1. Baca issue sampai selesai, instruksi repository yang berlaku, dan
   `git status --short` sebelum mengedit. Workspace berisi banyak perubahan dari
   pekerjaan lain. Jangan reset, restore massal, atau menimpa pekerjaan tersebut.
2. **Langsung kerjakan semua bagian issue yang belum selesai dan dapat dikerjakan.**
   Jangan berhenti pada analisis, rencana, atau sebagian UI lalu meminta pengguna
   melanjutkan. Periksa checklist aktual; lanjutkan pekerjaan yang masih kosong.
3. **Jangan terlalu banyak bertanya.** Keputusan rutin sudah ditentukan di issue
   ini. Gunakan source dan pola existing. Tanyakan hanya keputusan material terkait
   keamanan, data, biaya, kontrak publik, atau tindakan sulit dibatalkan yang belum
   terjawab. Ketiadaan perangkat fisik tidak menghalangi implementasi dan tes.
4. Telusuri alur profil, status absensi, lifecycle, sesi, dan tenant sebelum
   mengedit. Gunakan perilaku existing yang benar dan tempatkan perubahan pada
   pemilik state yang sesuai. Jangan membuat sumber profil/jadwal kedua.
5. **Hanya SATU percobaan build TOTAL, di AKHIR pekerjaan**, setelah seluruh source,
   tes relevan, dan pemeriksaan non-build selesai. Targetnya APK debug Mobile.
   Jangan menjalankan build Backend, Frontend, lalu Mobile sebanyak tiga kali.
6. Sebelum build final, jangan menjalankan `npm run build`, `nest build`,
   `vite build`, `flutter run`, build Windows/iOS/release/appbundle, Gradle langsung,
   rebuild Docker, atau memicu CI build. Hindari preview/start yang melakukan build
   tersembunyi. Formatter, `flutter analyze`, dan `flutter test` boleh digunakan.
7. Bila build final gagal, diagnosis dan perbaiki source, lalu gunakan pemeriksaan
   non-build untuk memverifikasi. **Jangan melakukan percobaan build kedua tanpa
   instruksi baru pengguna.** Laporkan kegagalan. Jika source berubah setelah build,
   nyatakan bahwa APK belum mewakili source final.
8. Jangan commit, push, deploy, mengubah data produksi, memasang dependency baru
   tanpa kebutuhan nyata, atau menjalankan reset/migrasi destruktif.
9. Jalankan pemeriksaan terkecil yang cukup membuktikan perilaku. Ulangi hanya
   jika perubahan, kegagalan, atau risiko yang belum terjawab mengharuskannya.
10. Catat hasil aktual. Jangan mengklaim tes, perangkat, screenshot, atau build
    lulus jika belum dilakukan. Selesaikan bagian independen jika ada hambatan.

## Temuan source sebagai titik awal

Periksa ulang source karena pekerjaan lain mungkin telah mengubahnya.

| Area | File / simbol | Kondisi dan arahan |
| --- | --- | --- |
| Shell dan header | `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart`: `_DashboardScreenState`, `_DashboardHeader`, `_AttendanceHeaderIdentity` | Header absensi memakai `_greeting(now)` dan `TenantLogo`; data profil sudah diteruskan ke header induk tetapi belum ke identitas absensi |
| State profil | File dashboard yang sama: `_loadProfile`, `_profile`, `_profileRequestSequence` | Ada state loading/error, perlindungan request lama, dan form Akun. Pastikan profil dimuat saat dashboard pertama tampil, bukan baru sesudah membuka Akun |
| Model profil | `Mobile/lib/features/profile/models/mobile_profile.dart`: `MobileProfile` | Sudah tersedia `name`, `photoUrl`, `school`, dan `position` |
| API profil | `Mobile/lib/features/profile/data/profile_api.dart`, `profile_repository.dart` | Reuse endpoint profil sendiri dan resolusi URL foto existing |
| Avatar | `Mobile/lib/shared/widgets/mobile_avatar.dart`: `MobileAvatar` | Sudah mendukung foto, crop lingkaran, fallback inisial/ikon, penanganan gambar gagal, dan semantics |
| Status hari ini | `Mobile/lib/features/attendance/presentation/employee_attendance_pages.dart`: `_EmployeeAttendancePageState` | Memiliki `_today`, `_load`, refresh saat resume, timer batas jadwal, dan hasil POST masuk/pulang |
| Model absensi | `Mobile/lib/features/attendance/models/attendance_models.dart` | `EmployeeToday`, `AttendanceWorkSchedule`, `AttendanceHoliday`, serta capability server tersedia |
| Jadwal existing | `AttendanceWorkSchedule` | Ada `workDayName`, `scheduledStartTime`, `startCheckIn`, `endCheckIn`, `startCheckOut`, `endCheckOut`; belum ada nama shift atau lokasi penugasan eksplisit |
| Backend referensi | `Backend/src/mobile/absensi/mobile-employee-attendance.service.ts` | Memasok jadwal, libur, waktu server, dan capability. Jangan mengubah aturan absensi hanya demi tampilan |
| Tes | `Mobile/test/dashboard_screen_test.dart`, `mobile_avatar_test.dart`, `attendance_api_test.dart`, `test_helpers.dart` | Perluas tes perilaku dan fake existing seperlunya |

Issue terkait: **025** integrasi absensi Mobile, **026** foto/profil pegawai,
**031** form profil Akun. Pertahankan hasil pekerjaan tersebut. Jadwal pada issue
**030** adalah jadwal absensi umum; jangan menganggapnya sumber jadwal kerja
pegawai tanpa membuktikan hubungan pada source.

## Keputusan tampilan dan data

### 1. Sapaan dengan nama

- Tampilkan `Selamat malam, Ahmad` sesuai waktu sapaan existing dan nama profil
  pegawai yang sedang login. Pagi/siang/sore tetap mengikuti helper existing.
- Karena belum ada field nama panggilan, gunakan kata pertama dari `name` setelah
  trim dan normalisasi whitespace sebagai nama ringkas. Contoh `Ahmad Fauzi`
  menjadi `Ahmad`. Jangan menambah kolom nickname atau menebak dari username/NIP.
- Nama lengkap tetap tersedia di halaman Akun. Jangan mengubah nama tersimpan.
- Jika profil belum dimuat, gagal dimuat, atau nama kosong, tampilkan sapaan saja
  tanpa koma menggantung, teks `null`, atau nama contoh.
- Sapaan/nama boleh membungkus secara wajar pada layar sempit; avatar dan judul
  tidak boleh terdorong keluar layar. Jangan mengecilkan semua teks demi satu baris.

### 2. Foto pegawai

- Ganti logo kanan atas **header Absensi Pegawai** dengan `MobileAvatar` memakai
  nama lengkap dan `photoUrl` dari profil yang sama dengan halaman Akun.
- Gunakan ukuran sekitar 50–56 logical pixel dan gaya lingkaran yang selaras
  dengan header. Reuse avatar existing; jangan membuat implementasi download atau
  fallback gambar baru.
- Tanpa foto atau saat URL gagal, tampilkan inisial. Jika nama juga tidak ada,
  gunakan ikon orang. Jangan kembali ke logo Selanga pada slot identitas ini.
- Pastikan avatar memiliki label aksesibilitas yang sesuai. Jangan membuatnya
  terlihat seperti tombol jika tidak mempunyai aksi; tidak perlu menambah aksi tap.
- Logo pada login/splash dan bagian lain tidak perlu diubah.

### 3. Informasi jadwal hari ini

Letakkan blok informasi ringkas **di bawah judul dan sebelum tab Absensi/Riwayat**.
Urutan visual: sapaan/nama dan foto → judul → jadwal → lokasi jika valid → tab.

Contoh berdasarkan field API yang benar-benar tersedia:

```text
Selamat malam, Ahmad                         [Foto]
Absensi Pegawai

Jadwal hari ini • Mulai kerja 08.00
Absen masuk 07.30–08.30 • Pulang 16.00–17.00
[Lokasi penugasan, hanya jika memang tersedia]

[             Absensi            |       Riwayat       ]
```

- `scheduledStartTime` boleh diberi label **Mulai kerja**.
- Rentang `startCheckIn`–`endCheckIn` harus diberi label **Absen masuk**.
  Rentang `startCheckOut`–`endCheckOut` harus diberi label **Pulang** atau
  **Absen pulang**. Jangan menggabungkan batas check-in dan check-out menjadi durasi
  kerja `08.00–17.00`: field itu adalah jendela absensi, bukan jam shift lengkap.
- Jangan menampilkan `Shift Pagi` kecuali ada nama shift eksplisit dari sumber
  terpercaya. Jangan memakai `workDayName` sebagai nama shift.
- Untuk field parsial, tampilkan hanya informasi yang tersedia dengan label tepat,
  misalnya `Absen masuk mulai 07.30` atau `Absen pulang sampai 17.00`.
  Jika objek jadwal ada tetapi semua jam kosong, gunakan `Jam kerja belum lengkap`.
- Utamakan `Hari libur` jika respons hari ini menyatakan libur. Deskripsi libur
  boleh ditambahkan bila tersedia. Jadwal kosong saja tidak membuktikan hari libur.
- Data berhasil dimuat tetapi tidak ada jadwal: **Belum ada jadwal hari ini**.
- Saat pengambilan awal: **Memuat jadwal hari ini...**.
- Saat gagal tanpa data valid: **Jadwal belum dapat dimuat**. Jangan mengubah error
  jaringan menjadi informasi “belum ada jadwal”. Gunakan mekanisme retry existing.
- Jangan menyembunyikan alasan penolakan absensi di kartu utama, karena alasan
  tersebut membantu pegawai memahami tombol yang tidak aktif.
- Jadwal header tetap merujuk hari ini saat membuka tab Riwayat, bukan tanggal
  salah satu entri riwayat. Hindari perubahan aturan capability server.

### 4. Lokasi penugasan

- Tampilkan hanya bila source existing benar-benar mempunyai lokasi penugasan
  pegawai yang terhubung dengan sesi/tenant saat ini.
- `profile.school.name` adalah nama sekolah, bukan bukti lokasi penugasan.
  `position.name` adalah jabatan. Jangan memberi kedua field itu label lokasi.
- Pada source awal belum terlihat field lokasi penugasan. Default yang disetujui
  untuk kondisi ini: **hilangkan baris lokasi**, tanpa placeholder “Kantor Pusat”,
  GPS, endpoint baru, tabel baru, atau pertanyaan tambahan kepada pengguna.
- Ketiadaan lokasi tidak menghalangi penyelesaian issue. Catat alasan penghilangan
  dalam laporan implementasi.

### 5. Layout dan batas perubahan

- Pertahankan warna hijau, dekorasi, sudut membulat, serta gaya desain existing.
- Sesuaikan padding bawah header mengikuti konten; jangan mempertahankan ruang
  kosong besar atau menambah tinggi tetap untuk menampung informasi.
- Informasi tambahan boleh membungkus. Verifikasi header tetap menyisakan area
  konten yang dapat digunakan pada layar pendek dan font sistem yang diperbesar.
  Jika perlu, sesuaikan struktur scroll pada pemilik layout tanpa merusak tab
  atau bottom navigation.
- Jangan menambahkan ulang jam berjalan, statistik bulanan, atau status masuk/
  pulang ke header. Kartu bawah tetap menjadi pemilik informasi tersebut.
- Scope desain baru adalah Absensi Pegawai, termasuk tab Riwayatnya. Header Akun
  dan Absensi Siswa harus tetap berfungsi. Bila widget bersama perlu diperluas,
  jangan menerapkan jadwal pegawai ke halaman siswa.

## Langkah implementasi berurutan

### Langkah 1 — Audit perilaku dan state

1. Baca file pada tabel temuan dan tes terkait; cek status perubahan existing.
2. Telusuri kapan profil pertama dimuat, refresh saat resume, hasil simpan profil,
   logout, serta perlindungan respons request lama.
3. Telusuri pengambilan `EmployeeToday`, pergantian tanggal/waktu sekolah,
   refresh manual/resume, batas jendela absensi, dan hasil check-in/check-out.
4. Tentukan pemilik bersama untuk data hari ini yang dibutuhkan header dan kartu.
   Pilih perluasan state/pola existing paling sederhana. Hindari request paralel
   terpisah header dan kartu, repository kedua, atau event bus global baru.

### Langkah 2 — Hubungkan identitas pegawai

1. Muat profil saat dashboard pertama aktif menggunakan repository existing.
2. Teruskan profil yang sama ke identitas header pegawai.
3. Terapkan sapaan dengan nama ringkas dan fallback sesuai spesifikasi.
4. Ganti slot logo pegawai dengan `MobileAvatar` existing.
5. Setelah simpan profil berhasil di Akun, header pegawai harus memakai profil
   hasil server saat pengguna kembali. Draft yang belum disimpan tidak boleh
   menjadi identitas header.
6. Pertahankan perlindungan draft form issue 031; refresh profil untuk header
   tidak boleh menimpa input Akun yang sedang diedit.

### Langkah 3 — Bagikan status hari ini secara konsisten

1. Hubungkan header dengan data hari ini yang juga dipakai kartu absensi.
   Pemindahan ownership state boleh dilakukan bila diperlukan untuk konsistensi.
2. Jangan melakukan fetch baru dari method `build` atau tiap tick jam.
3. Pertahankan loading/error yang terpisah antara profil dan absensi. Kegagalan
   profil tidak boleh menghalangi kartu absensi; kegagalan absensi tidak boleh
   menghilangkan nama dan foto yang sudah berhasil dimuat.
4. Pastikan header ikut diperbarui setelah refresh, resume, pergantian hari,
   dan hasil aksi absensi. Respons lama tidak boleh menimpa respons terbaru.
5. Jangan membiarkan header menampilkan jadwal kemarin sebagai jadwal hari ini.
   Saat data belum diperbarui untuk hari sekolah baru, tampilkan status memuat/
   gagal yang benar. Gunakan tanggal dan timezone server sebagai acuan jadwal.
6. Saat tab Riwayat aktif, informasi hari ini tetap tersedia dan dapat diperbarui
   tanpa membuat halaman Absensi tersembunyi hanya untuk menjalankan fetch.
7. Hentikan timer/subscription saat dispose; bersihkan data saat logout atau
   perubahan identitas sesi/tenant. Jangan menampilkan data pegawai sebelumnya.
8. Jadwal header hanya informasi. Tombol dan POST tetap mengikuti capability,
   autentikasi, isolasi tenant, dan perlindungan pengiriman ganda existing.

### Langkah 4 — Render informasi dan rapikan layout

1. Terapkan aturan libur, jadwal lengkap/parsial/kosong, loading, dan error.
2. Periksa ketersediaan lokasi; hilangkan barisnya jika tidak ada sumber sah.
3. Pasang blok informasi sebelum tab dan kurangi padding kosong seperlunya.
4. Pastikan kontras teks, semantics avatar, dan pembungkusan teks tetap baik.
5. Pertahankan navigasi, scroll, tab, ringkasan, dan header tujuan lain.

### Langkah 5 — Verifikasi non-build sebelum build final

Perluas tes existing berdasarkan perilaku pengguna, bukan snapshot implementasi.
Minimal buktikan kasus berikut dengan fake repository dan clock existing bila ada:

| Kasus | Hasil yang harus dibuktikan |
| --- | --- |
| Masuk dashboard tanpa membuka Akun | Nama dan avatar profil dimuat pada header pegawai |
| Nama panjang, whitespace, kosong | Nama ringkas benar; fallback bersih; tidak overflow |
| Foto valid/tidak ada/gagal | Foto atau fallback komponen avatar benar; reuse tes existing bila sudah cukup |
| Profil lambat atau error | Absensi tetap dapat dimuat dan digunakan sesuai capability |
| Update nama berhasil di Akun | Header memakai nama tersimpan terbaru, bukan draft |
| Jadwal lengkap dan parsial | Label jam tepat; tidak mengarang durasi/nama shift |
| Jadwal kosong vs libur vs error | Tiga keadaan dibedakan; loading tidak disebut libur |
| Jadwal ada tetapi seluruh jam kosong | Tampil “Jam kerja belum lengkap” |
| Lokasi tidak tersedia | Tidak ada lokasi palsu, placeholder, atau label lokasi untuk nama sekolah |
| Refresh/resume/aksi absensi | Header dan kartu memakai status hari ini yang konsisten |
| Riwayat dan pergantian hari sekolah | Informasi tetap hari ini; data kemarin tidak disebut hari ini |
| Request tumpang tindih/logout | Respons lama tidak menghidupkan data lama atau lintas sesi |
| Layar 320 logical pixel, layar pendek, skala teks 1.5–2 | Tidak ada RenderFlex overflow; tab dan konten tetap dapat digunakan |
| Navigasi siswa dan Akun | Tidak muncul jadwal pegawai pada siswa; form/draft dan navigasi tetap berfungsi |

Jalankan dari `Mobile` setelah source selesai:

```powershell
flutter analyze
flutter test test/dashboard_screen_test.dart test/mobile_avatar_test.dart test/attendance_api_test.dart
```

Sesuaikan daftar tes bila kepemilikan state membuat file tes terkait lain berubah.
Jika backend ternyata perlu diubah, jelaskan kebutuhan konkretnya, tambahkan tes
terarah dan typecheck tanpa emit; jangan build backend. Secara default perubahan
ini cukup pada Mobile dan tidak membutuhkan endpoint atau migrasi baru.

### Langkah 6 — Satu build final dan laporan

1. Selesaikan seluruh edit dan tes sebelum langkah ini, termasuk pembaruan
   dokumentasi. Periksa diff agar tidak ada perubahan di luar scope.
2. Validasi konfigurasi development existing tanpa mencetak secret. Jangan
   mengasumsikan IP LAN atau tenant contoh masih benar; ikuti `Mobile/config/README.md`.
3. Dari direktori `Mobile`, jalankan perintah berikut **sekali saja**:

   ```powershell
   flutter build apk --debug --dart-define-from-file=config/local-device.json
   ```

4. Jangan menambah build kedua, target lain, atau build paket lain. Jika konfigurasi
   belum valid atau lingkungan menghalangi build, catat hambatannya secara spesifik;
   jangan menggunakan konfigurasi palsu untuk mengklaim build berhasil.
5. Setelah build sukses, jika perangkat tersedia, gunakan APK hasil build tersebut
   untuk smoke test dan screenshot. Jangan memakai `flutter run` untuk smoke karena
   dapat memicu build tambahan. Tidak perlu instalasi otomatis tanpa konteks perangkat.
6. Perbarui status dan checklist issue sesuai hasil sebenarnya. Catat file utama,
   perintah/hasil tes, jumlah percobaan build, hasil/path APK, status screenshot/
   perangkat, serta hambatan atau bagian yang belum selesai. Jangan mencatat token,
   password, atau URL foto bertanda tangan yang sensitif.

## Acceptance checklist

- [x] Sapaan di header pegawai menampilkan nama dari profil sesi aktif.
- [x] Nama kosong/loading/error mempunyai fallback yang bersih.
- [x] Foto pegawai menggantikan logo pada slot header Absensi Pegawai.
- [x] Fallback inisial/ikon dan aksesibilitas avatar tetap benar.
- [x] Profil tersedia tanpa harus membuka tab Akun terlebih dahulu.
- [x] Hasil update profil tampil di header tanpa merusak draft form Akun.
- [x] Jadwal hari ini tampil sebelum tab dengan label jam sesuai makna field API.
- [x] Loading, gagal muat, tanpa jadwal, jam belum lengkap, dan libur dibedakan.
- [x] Lokasi hanya tampil jika ada sumber penugasan valid; tidak ada data karangan.
- [x] Header dan kartu konsisten setelah refresh/resume/aksi/pergantian hari.
- [x] Tab Riwayat tetap menampilkan konteks jadwal hari ini.
- [x] Tidak ada fetch pada `build`, request header/kartu terpisah, atau timer bocor.
- [x] Respons lama dan logout tidak membocorkan data sesi/tenant sebelumnya.
- [x] Header ringkas dan responsif pada layar sempit/pendek serta teks diperbesar.
- [x] Navigasi, capability absensi, header siswa, dan halaman Akun tidak regresi.
- [x] Pemeriksaan non-build relevan lulus atau hambatan aktual dijelaskan.
- [x] Maksimal satu percobaan build total, di akhir; hasil aktual dicatat.
- [x] Laporan implementasi dan pekerjaan yang belum selesai diperbarui di issue ini.

## Catatan hasil implementasi awal (Absensi Pegawai)

Diisi AI pelaksana setelah bekerja:

- Perubahan dan file utama: `dashboard_screen.dart` memuat profil sejak dashboard
  pertama aktif, merender sapaan/nama dan `MobileAvatar`, serta menampilkan blok
  jadwal sebelum tab. `employee_attendance_controller.dart` memegang status hari
  ini, timer, refresh lifecycle, dan aksi absensi. Halaman absensi pegawai memakai
  controller yang sama tanpa request status hari ini kedua.
- Keputusan ownership state profil/jadwal: profil tetap dimiliki
  `_DashboardScreenState`; status absensi hari ini dimiliki satu
  `EmployeeAttendanceController` per pengguna/sekolah. Controller hidup di
  dashboard sehingga tab Riwayat memakai data hari ini yang sama, serta dibuang
  saat logout atau identitas sesi berubah.
- Lokasi penugasan: tidak ada field lokasi penugasan pada model profil, sesi, atau
  respons absensi yang diperiksa. Label sekolah/jabatan tidak dipakai sebagai
  lokasi, sehingga baris lokasi sengaja dihilangkan.
- Perbaikan bug lanjutan: refresh biasa yang gagal tidak lagi membatalkan timer
  pergantian hari; timer yang sudah terpakai dan berakhir gagal dipasang kembali.
  Perubahan identitas pengguna/sekolah sekarang membatalkan respons profil lama,
  membersihkan nama/foto/draft, lalu memuat profil untuk sesi baru. Controller
  absensi lama hanya dibuang ketika UUID pengguna/sekolah benar-benar berubah,
  sehingga pembaruan token pada identitas yang sama tidak mematikan refresh atau
  aksi absensi.
- Tes/analyze: `flutter analyze --no-pub` lulus tanpa issue. Tes terarah
  `dashboard_screen_test.dart`, `mobile_avatar_test.dart`, dan
  `attendance_api_test.dart` lulus 63 tes, termasuk regresi timer tengah malam
  setelah refresh gagal, pembersihan profil saat identitas sesi berubah, dan
  controller absensi yang tetap aktif setelah token diperbarui.
- Jumlah percobaan build: 1 (satu-satunya percobaan, dijalankan setelah seluruh
  source, tes, dan dokumentasi awal selesai).
- Build/APK: berhasil dalam 32,4 detik. APK berada di
  `Mobile/build/app/outputs/flutter-apk/app-debug.apk`, ukuran 179.344.062 byte,
  SHA-256 `D68A5F67775C6BDBBA71D2AA09D31BF8D1443AEFAE80B50C4F93ED56F7FF24AE`.
  Konfigurasi `config/local-device.json` memakai origin aktif
  `192.168.1.3:3000`, tanpa path/query/fragment.
- Smoke perangkat/screenshot: APK dipasang ke SM-A165F (Android 16, API 36).
  Header menampilkan `Selamat malam, Halim`, foto pegawai, dan status jadwal
  `Belum ada jadwal hari ini`. Tab Riwayat tetap menampilkan header tersebut.
  Screenshot tersedia di `Docs/Issues/032-evidence/device-absensi-pegawai.png`
  dan `Docs/Issues/032-evidence/device-riwayat-pegawai.png`.
- Pekerjaan tersisa/hambatan: APK belum dibuat ulang setelah perbaikan dua bug
  lanjutan. Source terbaru sudah dianalisis dan diuji, tetapi build kedua tidak
  dijalankan karena batas build issue ini sudah terpakai. Data development yang
  dipakai memang tidak memiliki jadwal untuk hari pemeriksaan; keadaan tersebut
  tampil sesuai spesifikasi, sehingga jadwal lengkap dibuktikan melalui tes
  dengan fake data.

## Perluasan ke Absensi Siswa

Permintaan lanjutan pengguna: implementasikan personalisasi issue 032 pada
**Absensi Siswa**, termasuk konteks header pada tab Riwayat. Bagian ini memperluas
batas scope awal yang hanya mencakup header pegawai.

### Perilaku dan implementasi

- Sapaan memakai nama ringkas dan foto **pegawai yang sedang login**, karena
  halaman ini digunakan pegawai untuk mencatat absensi siswa. Bukan foto salah
  satu siswa. Fallback nama/foto dan semantics tetap memakai `MobileAvatar`.
- Header menampilkan mata pelajaran, kelas terpilih, jam mengajar, dan ruang
  dari `TeachingSchedule.roomName` jika tersedia. Jadwal mengajar siswa tidak
  memakai jadwal kerja pegawai. Tidak ada label libur atau lokasi yang dikarang.
- Loading, gagal memuat jadwal, tanpa penugasan kelas, dan kelas tanpa jadwal
  hari ini dibedakan. Error daftar siswa tidak menghilangkan jadwal mengajar
  yang sudah berhasil dimuat.
- `StudentAttendanceController` menjadi pemilik tunggal konteks kelas/jadwal,
  roster, draft pilihan, timer hari sekolah, dan operasi simpan. State existing
  dipindahkan dari halaman agar dapat digunakan header dan konten secara konsisten.
- Controller dibuat saat menu siswa pertama dibuka, dipertahankan saat berpindah
  tab, dan dibuang saat logout/pergantian identitas pengguna atau tenant. Refresh
  token untuk identitas yang sama tidak membuang controller. Respons sesi lama
  diabaikan; state pegawai dan siswa tetap terpisah.
- Tab Riwayat menggunakan daftar kelas yang sama tanpa GET kelas tambahan.
  Filter riwayat tetap menjadi milik halaman Riwayat; header tetap menunjukkan
  konteks jadwal **hari ini**, termasuk setelah resume dan pergantian hari sekolah.
- Draft absensi siswa dipertahankan saat berpindah tab. Penguncian filter selama
  penyimpanan, batas page, catatan existing, serta larangan menganggap siswa tanpa
  pilihan otomatis hadir tetap dipertahankan.
- Permukaan informasi jadwal dipakai bersama oleh header siswa dan pegawai.
  Tinggi header mengikuti ruang body aktual setelah navigasi bawah dialokasikan
  oleh `Scaffold`, agar layar pendek dengan teks besar tetap dapat digunakan.
- Tidak ada perubahan Backend, schema, endpoint, dependency, atau data produksi
  untuk perluasan ini. Foto, profil, jadwal, dan ruang memakai kontrak existing.

### File pekerjaan perluasan

- `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart`
- `Mobile/lib/features/attendance/presentation/student_attendance_controller.dart`
- `Mobile/lib/features/attendance/presentation/student_attendance_pages.dart`
- `Mobile/test/dashboard_screen_test.dart`
- Issue ini untuk spesifikasi dan bukti aktual.

### Checklist dan bukti terbaru

- [x] Identitas pegawai yang login tampil pada header siswa.
- [x] Kelas/jam/mapel/ruang mengikuti pilihan dan menggunakan data asli.
- [x] Header membedakan loading, gagal, tanpa penugasan, dan tanpa jadwal.
- [x] Header Riwayat tetap memakai konteks hari ini dan tidak mengambil kelas dua kali.
- [x] Draft tetap tersedia setelah berpindah tab.
- [x] Respons sesi lama diabaikan; refresh token tidak mematikan konteks siswa.
- [x] Tes layar pendek 320 × 480 dengan teks 2× ditambahkan.
- [x] Pemeriksaan non-build final lulus.
- [x] Satu build final untuk pekerjaan perluasan selesai dan hasil dicatat.

Pemeriksaan yang dijalankan untuk perluasan:

```powershell
flutter analyze --no-pub
flutter test --no-pub test/dashboard_screen_test.dart test/mobile_avatar_test.dart test/attendance_api_test.dart
```

Status pemeriksaan final: **71 tes lulus**, `flutter analyze --no-pub` tanpa
issue, dan `git diff --check` tanpa masalah whitespace. Pengujian awal menemukan masalah
karakter pemisah pada teks baru dan overflow layout pada layar pendek; keduanya
telah diperbaiki sebelum build. Hasil final dicatat setelah tes selesai.

Konfigurasi development diperiksa: origin tetap `192.168.1.3:3000`, IP tersebut
tersedia pada host, dan endpoint publik untuk UUID konfigurasi merespons dengan
data sekolah **SMAN 9 ABDYA**. Tidak ada perubahan konfigurasi atau data tenant.

Jumlah percobaan build **pekerjaan perluasan ini**: **1, berhasil**. Build pegawai
sebelumnya tetap tercatat pada riwayat di atas. Untuk scope baru ini, hanya satu
percobaan APK debug dilakukan di akhir; tidak ada build Backend/Frontend/target
lain. Perintah dijalankan dari `Mobile` setelah seluruh source dan tes selesai:

```powershell
flutter build apk --debug --no-pub --dart-define-from-file=config/local-device.json
```

Gradle selesai dalam **30,8 detik**. APK final berada di
`Mobile/build/app/outputs/flutter-apk/app-debug.apk`, ukuran **179.352.164 byte**,
SHA-256 `29DDF1DC334B5C928FF968954C6922DF9411AF51359172A3AA5801AD74C72882`.
APK ini menggantikan artifact awal pada path yang sama dan mencakup source
perluasan siswa serta perbaikan pegawai sebelumnya. Tidak ada edit source setelah
build; pembaruan setelah build hanya mencatat hasil pada dokumen ini.

Smoke perangkat untuk perluasan: belum dilakukan. Screenshot pegawai pada
`032-evidence` berasal dari implementasi awal dan bukan bukti UI siswa terbaru.
