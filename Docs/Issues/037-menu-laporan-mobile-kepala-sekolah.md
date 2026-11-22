# Issue 037 - Menu Laporan Mobile Khusus Kepala Sekolah

## Status dan tujuan

`SELESAI DIIMPLEMENTASIKAN` - Selesai setelah koreksi review pada 22 November
2026. Build APK debug koreksi berhasil dan mewakili source final.

Tambahkan menu **Laporan** pada bottom navigation mobile hanya bagi pegawai
berjabatan **Kepala Sekolah**. Menu menampilkan jumlah siswa aktif, pegawai aktif,
kehadiran hari ini, rekap kelas, dan informasi yang membutuhkan perhatian kepala
sekolah. Data harus berasal dari sekolah pegawai yang sedang login.

Saat issue ini dibuat, hanya dokumen ini yang ditambahkan. Source aplikasi belum
diubah dan tidak ada tes atau build fitur yang dijalankan.

## Instruksi wajib untuk AI pelaksana

1. Baca issue sampai selesai, instruksi repository yang berlaku, dan
   `git status --short` sebelum mengedit. Pertahankan perubahan pengguna dan file
   lain yang tidak terkait. Jangan reset, restore massal, atau menghapus artefak.
2. **Langsung kerjakan semua bagian yang belum selesai sampai tuntas:** backend,
   mobile, tes terarah, verifikasi, dan pembaruan status issue. Jangan berhenti
   pada rencana, UI contoh, endpoint kosong, atau membuat issue pengganti.
3. **Jangan terlalu banyak bertanya.** Gunakan keputusan dalam dokumen ini dan pola
   existing untuk keputusan rutin. Tanyakan hanya keputusan material keamanan,
   data, biaya, perubahan kontrak publik yang merusak kompatibilitas, atau tindakan
   sulit dibatalkan yang belum tercakup. Hambatan satu pemeriksaan tidak menjadi
   alasan menghentikan pekerjaan independen.
4. Telusuri perilaku dan invariannya sebelum mengedit. Reuse helper waktu sekolah,
   auth, profil, HTTP client, penanganan error, dan widget yang sudah benar.
   Jangan membuat framework laporan, permission engine, atau dependency baru
   untuk kebutuhan yang cukup diselesaikan dengan pola aplikasi saat ini.
5. **Hanya SATU percobaan build TOTAL, hanya di AKHIR pekerjaan.** Target tunggal:
   `flutter build apk --debug` dari direktori `Mobile`. Ini bukan satu build per
   proyek. Jangan build Backend, Frontend, dan Mobile masing-masing.
6. Selesaikan source, format, tes relevan, pemeriksaan tipe tanpa emit, dan review
   diff sebelum build. Sebelumnya jangan menjalankan `npm run build`, `nest build`,
   `vite build`, build Windows/iOS/release/appbundle, Gradle langsung, `flutter run`,
   rebuild Docker, atau startup/preview yang diam-diam membangun aplikasi.
   Jangan push untuk memicu build CI tambahan.
7. Catat penghitung build **0/1 -> 1/1**, perintah, dan hasil aktual. Jika gagal,
   diagnosis dan perbaiki source, verifikasi memakai tes/analyze/typecheck tanpa
   emit, lalu laporkan. **Jangan melakukan build kedua tanpa instruksi baru
   pengguna.** Jika source berubah sesudah build, nyatakan APK belum mewakili
   source final. Jangan menutupi kegagalan dengan klaim selesai penuh.
8. Jangan commit, push, deploy, mengubah data produksi, atau melakukan migrasi/reset
   destruktif. Scope tahap ini adalah laporan baca-saja dari data existing.
9. Jalankan pemeriksaan terkecil yang cukup. Ulangi hanya setelah perubahan,
   kegagalan, atau risiko baru. Jangan mengulang seluruh suite tanpa alasan.
10. Perbarui checklist berdasarkan bukti. Jangan mengklaim tes, screenshot,
    perangkat, atau build berhasil bila belum dilakukan.

## Temuan source dan referensi

Periksa ulang source aktual sebelum implementasi; lokasi berikut adalah titik awal.

| Area | Lokasi / kondisi |
| --- | --- |
| Bottom navigation dan lifecycle | `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart`: `_ShellDestination`, `_BottomNavigation`, `_loadProfile`, `_handleSessionChanged`. Saat audit terdapat tujuan employee, student, account. Lebar item aktif masih menghitung dua item tidak aktif; wajib disesuaikan untuk empat tujuan. |
| Profil mobile | `Mobile/lib/features/profile/models/mobile_profile.dart`: `MobileProfile.position`, `MobileProfilePosition.id/name`, sekolah, status aktif. |
| Profil backend | `Backend/src/mobile/profil/mobile-profile.service.ts`: mengambil `jabatanSekolah` dan status pegawai. |
| Auth mobile | `Backend/src/mobile/common/guards/jwt-auth.guard.ts`, decorator `current-mobile-user.decorator.ts`, dan controller mobile existing. Gunakan kontrak tenant/sesi yang sama. |
| Absensi siswa | `Backend/src/mobile/absensi/mobile-student-attendance.service.ts`, `attendance-support.ts`, `dto/attendance-query.dto.ts`. Endpoint existing dibatasi jadwal milik pengajar, sehingga bukan endpoint laporan seluruh sekolah. Jangan melonggarkan akses endpoint tersebut. |
| Absensi pegawai | `Backend/src/mobile/absensi/mobile-employee-attendance.service.ts`, model `Presensi`, `Permit`, helper jadwal kerja/libur/evaluasi existing. |
| Waktu dan periode | `Backend/src/sekolah/common/time/school-timezone.ts`, `academic-year.ts`. |
| Jabatan | `Backend/prisma/schema.prisma`: `JabatanSekolah` memiliki id per sekolah dan nama, belum terlihat kode role stabil. Seed `Backend/seeds/jabatanSekolah.seed.ts` memuat nama `Kepala Sekolah`. Jangan hardcode angka jabatan. |
| Sumber siswa | Model `Siswa`, `Kelas`, `SubjectSchedule`, `PresensiSiswa` pada schema Prisma. `PresensiSiswa` unik per siswa + jadwal pelajaran + tanggal, bukan satu catatan harian per siswa. |
| Absensi umum | Model `JenisAbsensiUmum` dan `JadwalAbsensiUmum` ditemukan. Pada audit awal belum ditemukan model transaksi kehadiran siswa yang terhubung ke jadwal umum. Master jadwal tidak membuktikan siswa hadir. |
| Referensi tes | `Mobile/test/dashboard_screen_test.dart`, `profile_api_test.dart`, `attendance_api_test.dart`, `test_helpers.dart`; tes service dan HTTP mobile dalam `Backend/src/mobile/absensi`. |

Issue terkait: 024 navigasi mobile, 025 integrasi absensi, 028/030 master absensi
umum, 031 profil, 032 header. Pertahankan perilaku hasil issue tersebut.

## Lingkup tahap pertama

### A. Akses dan navigasi

1. Urutan menu kepala sekolah: **Absensi Pegawai | Absensi Siswa | Laporan | Akun**.
   Pegawai lain tetap mendapatkan tiga menu existing.
2. Akses laporan harus diverifikasi server pada setiap request berdasarkan pegawai
   aktif, relasi jabatan, sekolah, dan sesi terpercaya. Jangan menerima jabatan,
   id pegawai, atau id sekolah dari payload client sebagai sumber otorisasi.
3. Jika belum ada role/capability stabil yang cocok, gunakan nama jabatan dari DB:
   trim, rapikan whitespace, lowercase, lalu cocokkan tepat `kepala sekolah`.
   Jangan menggunakan substring `kepala`, username, NIP, atau id seed tetap.
   Jabatan null/tidak dikenal dan relasi lintas sekolah tidak diberi akses.
4. Pusatkan keputusan akses di backend dan tambahkan capability boolean seperti
   `can_view_reports` pada profil sendiri, mengikuti format response existing.
   Mobile memakai capability ini; field tidak tersedia pada server lama berarti
   false. Jangan menggandakan aturan nama jabatan di Dart.
5. Tanpa sesi: 401 menurut pola auth existing. Pegawai sah tanpa hak laporan: 403.
   UUID sekolah yang tidak sesuai sesi harus ditolak oleh kontrak tenant existing.
   Detail endpoint juga wajib menjalankan pemeriksaan yang sama.
6. Profil belum dimuat atau gagal tanpa capability valid: jangan tampilkan menu.
   Bila capability dicabut/403 saat Laporan sedang terbuka, bersihkan data laporan,
   keluarkan pengguna dari tujuan Laporan ke Absensi Pegawai, dan refresh profil
   seperlunya. Jangan membuat loop request.
7. Laporan mencakup seluruh sekolah, bukan hanya kelas yang diajar kepala sekolah.
   Ini tidak menambah hak edit absensi atau akses laporan bagi wakil kepala sekolah.

### B. Isi halaman

1. Header: judul **Laporan**, nama sekolah, tanggal sekolah, waktu pembaruan data.
2. Ringkasan: jumlah **Siswa aktif**, **Pegawai aktif**, dan **Kelas**. Gunakan enum
   status existing (`Siswa.status = aktif`, `Pegawai.status_aktif = aktif`).
   Untuk kelas gunakan cakupan master kelas sekolah yang relevan dengan periode
   existing; bila tidak ada status aktif kelas, labelnya `Kelas`, bukan `Kelas aktif`.
   Jumlah siswa aktif tetap mencakup siswa aktif yang belum ditempatkan di kelas.
3. Kehadiran siswa: Hadir, Sakit, Izin, Alpa, Belum diabsen, beserta konteks sumber
   dan jadwal yang diperiksa. Aturan sumber dijelaskan di bagian C.
4. Kehadiran pegawai: Sudah masuk, Terlambat, Sakit, Izin, Belum presensi. Terlambat
   adalah bagian dari Sudah masuk, bukan kategori tambahan yang dijumlahkan lagi.
5. Rekap per kelas: nama kelas, siswa aktif, dan status kehadiran untuk konteks
   terpilih. Kelas tanpa jadwal/konteks yang cocok diberi label yang jelas, bukan
   otomatis semua siswanya dianggap alpa atau belum diabsen.
6. Perlu perhatian: kelas dengan absensi belum lengkap pada konteks yang memang
   berlaku dan pegawai wajib hadir yang belum presensi. Sebelum batas pengisian
   berakhir gunakan label netral `Belum diisi`, bukan klaim pelanggaran.
7. Sediakan rincian baca-saja melalui tap kartu status siswa/pegawai yang memiliki
   sumber valid: nama, kelas/jabatan seperlunya, status, dan waktu jika relevan.
   Gunakan pagination server, bukan mengambil seluruh sekolah sekali download.
   Jangan kirim password, token, GPS, kontak pribadi, atau field yang tidak diperlukan.
8. Gunakan gaya hijau/emas existing, scroll, pull-to-refresh, loading, empty, error,
   dan retry. Kegagalan jaringan bukan angka nol. Bila menampilkan data lama setelah
   refresh gagal, tandai sebagai data sebelumnya beserta waktu pembaruannya.
9. Grafik tujuh hari, filter periode historis, PDF/Excel, notifikasi, serta laporan
   keuangan bukan lingkup tahap pertama. Jangan membuat endpoint kosong untuknya.

### C. Aturan kehadiran siswa: hindari penghitungan ganda

1. Audit apakah transaksi **absensi umum siswa** sudah benar-benar tersedia pada
   source terbaru. Jika ada, jadikan sumber utama; pilih jadwal umum hari ini
   dengan jenis/jadwal aktif. Jika beberapa pilihan tersedia, default deterministik
   berdasarkan jam mulai lalu id, tampilkan selector dan nama jadwal terpilih.
   Jangan menjumlahkan catatan dari beberapa jadwal untuk memperoleh total siswa.
2. **Jika hanya master jenis/jadwal umum tersedia seperti temuan awal:** tampilkan
   `Kehadiran harian dari absensi umum belum tersedia`. Angka harian umum tidak
   diberi nol; gunakan keadaan tidak tersedia. Tetap tuntaskan ringkasan sekolah,
   pegawai, dan laporan siswa berbasis data mata pelajaran pada langkah berikut.
   Jangan menambah tabel, form pencatatan, migrasi, atau data hadir buatan.
3. Pada kondisi langkah 2, tampilkan bagian **Kehadiran per mata pelajaran** dengan
   pilihan kelas dan satu jadwal pelajaran hari ini pada tahun ajaran berjalan.
   Default kelas pertama menurut nama/id, kemudian jadwal pertama menurut jam/id.
   Setiap hitungan hanya mencakup siswa aktif kelas dan satu jadwal tersebut.
   Jika tidak ada pilihan, tampilkan empty state. Jangan menyebutnya total hadir
   seluruh sekolah atau menghitung siswa unik yang pernah hadir sebagai hadir harian.
4. Rekap kelas pada sumber mata pelajaran memakai satu jadwal deterministik per
   kelas (jam mulai lalu id). Tampilkan nama/jam jadwal pada setiap baris dan
   keterangan bahwa antarbaris dapat merujuk mata pelajaran berbeda; tidak ada
   grand total lintas jadwal. Membuka baris memilih kelas/jadwal itu pada rincian.
5. Pada sumber yang valid, gunakan satu siswa satu status untuk konteks terpilih:
   `hadir + sakit + izin + alpa + belum_diabsen = siswa_aktif_dalam_cakupan`.
   Belum diabsen berarti tidak ada catatan pada konteks itu. Alpa hanya jika
   status `ALPHA` memang tersimpan. Jangan menyimpulkan alpa otomatis dari jam.
6. Contoh tes: kelas berisi 30 siswa aktif, satu jadwal berisi 25 HADIR, 1 SAKIT,
   1 IZIN, 1 ALPHA; hasil belum diabsen 2. Jika 25 siswa tersebut juga HADIR pada
   jadwal kedua, hasil jadwal pertama tetap 25, bukan 50.
7. Tanpa tahun ajaran berjalan, tampilkan keadaan periode tidak tersedia untuk
   bagian yang membutuhkannya; statistik master dan pegawai tetap dapat tersedia.
   Jangan memilih tahun ajaran acak, jadwal legacy, atau tahun sekolah lain.
8. Gunakan tanggal dan zona waktu sekolah dari server. Validasi semua id filter,
   relasi sekolah, kelas, jadwal, hari, dan tahun ajaran di backend. Filter jadwal
   bukan cara mengakses sekolah lain. Jangan menerima filter tanggal historis untuk
   fitur hari ini tanpa kebutuhan; tangani pergantian hari saat refresh/resume.

### D. Aturan kehadiran pegawai

1. Hitung hanya pegawai aktif dalam sekolah sesi. Sudah masuk memerlukan
   `check_in_time` pada tanggal sekolah hari ini, bukan sekadar record Presensi.
2. Terlambat memakai evaluasi keterlambatan existing beserta snapshot yang tersimpan;
   jangan menghitung ulang histori menggunakan jam kerja terbaru. Data belum
   dievaluasi tidak otomatis dianggap tepat waktu ataupun terlambat.
3. Sakit/izin memakai Permit yang berlaku hari ini dan aturan validitas existing.
   Kehadiran masuk didahulukan jika pegawai juga punya permit agar tidak dihitung
   dalam dua kategori utama. Telusuri aturan konflik permit existing; jangan
   membuat urutan prioritas baru yang bertentangan dengan aturan domain.
4. Belum presensi hanya untuk pegawai yang memang wajib hadir menurut jadwal/libur
   existing, belum masuk, dan tidak memiliki izin/sakit yang berlaku. Jika kalender
   tidak cukup menentukan kewajiban, tampilkan `Jadwal belum tersedia`, bukan alpa.
5. Pada hari libur jangan menandai semua pegawai sebagai belum presensi. Pegawai
   yang tercatat masuk tetap boleh ditampilkan sebagai fakta kehadiran.

## Langkah implementasi berurutan

### Langkah 1 - Audit dan tetapkan kontrak

1. Baca sumber pada tabel, schema, guard, model profil, dan tes terkait.
2. Catat di issue sumber siswa yang benar-benar tersedia: umum atau mata pelajaran.
   Jalankan keputusan fallback C tanpa menunggu pertanyaan rutin kepada pengguna.
3. Tetapkan kontrak response ringkasan dan rincian: metadata waktu/periode/sumber,
   capability profil, angka, kondisi tidak tersedia, pilihan konteks, rekap kelas,
   serta pagination. Gunakan envelope dan penamaan API existing.
4. Usulan lokasi: modul `Backend/src/mobile/laporan/` dan fitur
   `Mobile/lib/features/reports/` mengikuti struktur masing-masing aplikasi.
   Usulan route `GET mobile/:uuid/laporan/ringkasan` dan route rincian terkait;
   sesuaikan prefix global yang nyata, jangan menambah API web administrator.

### Langkah 2 - Backend dan otorisasi

1. Tambahkan keputusan akses backend yang dipakai profil dan seluruh laporan.
   Reuse pola guard/service existing; jangan menaruh aturan akses hanya di UI.
2. Implementasikan query agregat dengan tenant filter pada semua sumber dan relasi.
   Cakupan ringkasan dan rincian harus konsisten. Gunakan grouping/query batch,
   bukan query per siswa atau per kelas. Jaga snapshot konsisten untuk angka yang
   harus memenuhi persamaan; pakai transaksi baca sesuai pola Prisma jika perlu.
3. Implementasikan DTO filter/pagination, validasi, empty/unavailable state, dan
   error aman. Jangan menyamarkan exception database menjadi laporan berisi nol.
4. Daftarkan modul pada pemilik komposisi existing dan lengkapi dokumentasi API.
   Jangan mengubah endpoint absensi pengajar menjadi endpoint seluruh sekolah.

### Langkah 3 - Integrasi data mobile

1. Perluas model profil untuk capability dengan default false, termasuk jalur copy/
   update model dan fake tes agar capability tidak hilang setelah simpan profil.
2. Tambahkan model response, API/repository dan state laporan mengikuti pola fitur
   attendance/profile. Gunakan authenticated client serta refresh token existing.
3. Muat laporan saat pertama membuka menu. Refresh manual dan resume ketika menu
   aktif; hindari polling/timer baru tanpa kebutuhan. Sesudah melewati tengah malam
   sekolah, filter dan data harus mengikuti metadata terbaru dari server.
4. Gunakan perlindungan request lama: respons sesi/tenant/filter lama tidak boleh
   menimpa state baru. Bersihkan data saat logout, pergantian tenant/sesi, atau 403.
   Pisahkan error profil dan laporan agar refresh laporan tidak merusak form Akun.

### Langkah 4 - Navigasi dan UI

1. Tambahkan tujuan Laporan secara kondisional berdasarkan capability.
2. Ubah perhitungan layout bottom navigation agar mengikuti jumlah tujuan aktual,
   termasuk ketika capability berubah saat layar terbuka. Pertahankan identitas
   tujuan, label/semantics, touch target, dan state Absensi/Akun existing.
3. Implementasikan bagian B dengan ketentuan sumber C dan D. Semua tombol rincian
   harus bekerja; sembunyikan aksi yang memang tidak punya sumber, bukan tombol mati.
4. Periksa layar 320 dan 390 logical pixel, teks diperbesar 1.5, label panjang,
   angka besar, scroll, serta empty/error/loading. Jangan mengandalkan warna saja.

### Langkah 5 - Tes dan pemeriksaan tanpa build

Tambahkan/perluas tes perilaku yang bermakna berikut:

- Akses: kepala sekolah aktif berhasil, pegawai biasa 403, tanpa token ditolak,
  pegawai nonaktif/relasi jabatan salah ditolak, dan tenant/filter sekolah lain
  tidak dapat membaca data. Pencabutan jabatan harus berlaku tanpa login ulang.
- Agregasi: siswa/pegawai nonaktif dikecualikan, siswa tanpa kelas tetap masuk
  total master, dua jadwal tidak menggandakan angka, contoh 30 siswa sesuai C6,
  dan rincian cocok dengan hitungan ringkasan pada fixture tetap.
- Sumber kosong: master umum tanpa transaksi tidak menjadi data hadir; tanpa
  periode/jadwal/data menampilkan kondisi yang benar. Uji batas tanggal zona
  waktu sekolah, libur, permit + check-in, dan evaluasi terlambat belum tersedia.
- Mobile: capability true/false/field hilang, menu tiga/empat tujuan, navigasi dan
  rincian, filter/refresh, error/retry, data lama ditandai, logout/403, serta
  respons request lama setelah pergantian sesi/filter.
- Regresi: login, Absensi Pegawai/Siswa, Akun dan update profil tetap berfungsi;
  layout sempit dan teks besar tidak overflow.

Jalankan Jest hanya untuk file relevan melalui script existing (`--runInBand`),
TypeScript Backend memakai `tsc --noEmit` dengan config existing, format file yang
diubah, `flutter analyze`, dan `flutter test` relevan. Baca script terlebih dahulu
untuk menghindari build tersembunyi. Jangan menambah tes yang hanya menyalin
implementasi atau menganggap dependency/env hilang sebagai tes lulus.

### Langkah 6 - Review, satu build final, dan bukti

1. Review diff dan checklist; tuntaskan seluruh bagian source yang masih kosong.
2. Bila alat tersedia, lakukan smoke lewat test/widget tanpa membangun APK tambahan.
   Ketiadaan perangkat bukan alasan menghentikan source dan tes.
3. Setelah semua pemeriksaan non-build selesai, lakukan satu-satunya build final:
   `flutter build apk --debug` dari `Mobile`. Penghitung berubah 0/1 menjadi 1/1.
4. Jika perangkat tersedia, gunakan APK yang sama untuk smoke; jangan `flutter run`
   atau membangun ulang untuk pengujian tersebut.
5. Perbarui issue dengan file penting, sumber data terpilih, hasil tes/analyze/
   typecheck, jumlah build, lokasi APK jika sukses, dan hambatan aktual. Jangan
   menyatakan kehadiran harian umum sudah tersedia jika masih memakai fallback.

## Checklist penerimaan

- [x] Audit sumber data aktual dan keputusan umum/mata pelajaran dicatat.
- [x] Capability profil berasal dari keputusan akses backend yang konsisten.
- [x] Kepala sekolah melihat empat menu; pegawai lain tetap tiga menu.
- [x] Semua endpoint ringkasan/rincian menegakkan sesi, jabatan aktif, dan tenant.
- [x] Statistik siswa/pegawai aktif berasal dari DB, bukan dummy atau angka tetap.
- [x] Sumber/context siswa jelas; tidak ada penghitungan ganda atau alpa otomatis.
- [x] Bila transaksi umum belum tersedia, UI menyatakan keterbatasan dan laporan
      mata pelajaran yang nyata tetap selesai diimplementasikan.
- [x] Kehadiran pegawai menangani terlambat, permit, jadwal, dan hari libur.
- [x] Rekap kelas, daftar perhatian, serta rincian baca-saja berfungsi.
- [x] Loading/error/empty/unavailable, refresh, 403, dan lifecycle ditangani.
- [x] Data sesi/tenant lama tidak bocor dan tidak menimpa request terbaru.
- [x] Layout tiga/empat menu aman di layar sempit dan teks diperbesar.
- [x] Tes terarah, analyze, dan typecheck tanpa emit dicatat dengan hasil aktual.
- [x] Tepat satu percobaan build APK debug dilakukan di akhir; hasil dan artefak
      dicatat. Jika gagal, status akhir menjelaskan kegagalan, tanpa build kedua.
- [x] Status issue dan laporan akhir sesuai bukti, termasuk keterbatasan sumber
      absensi umum serta pemeriksaan perangkat yang belum dilakukan.

## Catatan implementasi (diisi AI pelaksana)

- Sumber kehadiran siswa yang ditemukan: schema terbaru hanya memiliki master
  `JenisAbsensiUmum` dan `JadwalAbsensiUmum`, tanpa transaksi kehadiran siswa
  yang terhubung ke jadwal umum. Sumber utama implementasi adalah
  `PresensiSiswa` per `SubjectSchedule`; UI tetap menampilkan pesan
  `Kehadiran harian dari absensi umum belum tersedia`.
- Kontrak API:
  - `GET mobile/:uuid/laporan/ringkasan?kelas_id=&subject_schedule_id=`
  - `GET mobile/:uuid/laporan/rincian?jenis=siswa|pegawai&status=&kelas_id=&subject_schedule_id=&page=&limit=`
  - Profil `GET/PATCH mobile/:uuid/profil` mengembalikan
    `can_view_reports` dari service akses backend yang sama.
- File backend utama:
  - `Backend/src/mobile/laporan/mobile-report-access.service.ts`
  - `Backend/src/mobile/laporan/mobile-report.service.ts`
  - `Backend/src/mobile/laporan/mobile-report.controller.ts`
  - `Backend/src/mobile/laporan/dto/mobile-report-query.dto.ts`
  - `Backend/src/mobile/laporan/mobile-report-calculations.ts`
- File mobile utama:
  - `Mobile/lib/features/reports/models/report_models.dart`
  - `Mobile/lib/features/reports/data/reports_api.dart`
  - `Mobile/lib/features/reports/presentation/reports_controller.dart`
  - `Mobile/lib/features/reports/presentation/reports_page.dart`
  - `Mobile/lib/features/reports/presentation/report_details_page.dart`
  - `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart`
- Tes backend terarah:
  - `npx jest src/mobile/laporan src/mobile/profil --runInBand`: **6 suite,
    38 tes lulus**.
  - `npx jest src/mobile/absensi --runInBand`: **3 suite aktif lulus, 25 tes
    lulus, 2 suite integrasi/4 tes dilewati oleh konfigurasi existing**.
- Koreksi review:
  - Halaman rincian yang menerima 403 sekarang langsung mengosongkan daftar,
    menandai laporan tidak lagi dapat diakses, meneruskan pencabutan ke
    dashboard, dan menutup halaman rincian.
  - Rekap kelas membandingkan `siswa.kelas_id` dengan
    `subjectSchedule.kelas_id`; catatan lama setelah siswa pindah kelas tidak
    lagi dihitung.
  - Refresh, resume, dan timer mempertahankan pilihan kelas/jadwal selama
    tanggal sekolah masih sama. Setelah pergantian hari, filter lama tidak
    dikirim agar server memilih konteks hari baru.
  - Tes regresi backend `excludes an old schedule record after the student
    moves classes` lulus.
  - Tes regresi mobile untuk 403 rincian, persistensi filter, dan dashboard
    lulus.
- Koreksi review lanjutan:
  - Pencabutan capability saat aplikasi resume sekarang menjadwalkan penutupan
    seluruh route rincian setelah dashboard keluar dari tujuan Laporan.
  - Seluruh query ringkasan, termasuk statistik, rekap, kehadiran pegawai, dan
    hitungan konteks terpilih, dijalankan dalam satu transaksi Prisma
    `RepeatableRead`. Angka kartu dan rekap tidak lagi dibaca dari snapshot
    query terpisah.
  - Tes `pencabutan akses saat resume menutup halaman rincian` lulus; suite
    dashboard mobile terbaru **72 tes lulus**.
  - Tes `reads the complete summary inside one repeatable-read transaction`
    lulus; suite laporan backend terbaru **13 tes lulus**.
- Koreksi overflow navigasi:
  - Overflow 48 px berasal dari animasi lebar item aktif ketika jumlah tujuan
    berubah dari 3 menjadi 4. Subtree item sekarang di-key berdasarkan jumlah
    tujuan sehingga item baru langsung memakai target width yang konsisten;
    animasi perpindahan antar-tujuan dengan jumlah item sama tetap aktif.
  - Tes regresi pada lebar 320 px, skala teks 2, animasi aktif, dan transisi
    capability 3 ke 4 menu lulus. Suite dashboard terbaru **73 tes lulus**.
- Tes mobile terarah:
  - `flutter test --no-pub test/reports_api_test.dart
    test/reports_controller_test.dart test/profile_api_test.dart`: **12 tes
    lulus**.
  - `flutter test --no-pub test/dashboard_screen_test.dart`: **70 tes lulus**.
  - `flutter test --no-pub` seluruh suite: **128 lulus, 1 gagal, 1 dilewati**.
    Kegagalan berasal dari tes login existing
    `ingat saya adalah indikator sesi otomatis nonaktif`, yang mengharapkan
    teks `Sesi tersimpan otomatis di perangkat ini.`; source login pada worktree
    saat ini sudah tidak menampilkan teks tersebut dan file login tidak diubah
    oleh issue ini. Tes login lain lulus 16/17 saat dijalankan terpisah.
- Analyze/typecheck:
  - `flutter analyze --no-pub`: **No issues found**.
  - `npx tsc -p tsconfig.json --noEmit`: gagal karena kumpulan error lama di
    spec/integration di luar scope issue. Tidak ada error yang menunjuk ke
    `src/mobile/laporan` atau perubahan profil mobile pada run final.
- Penghitung build implementasi awal: **0/1 -> 1/1**.
- Penghitung build siklus koreksi setelah instruksi review baru:
  **0/1 -> 1/1**.
- Penghitung build siklus koreksi lanjutan: **0/1 -> 1/1**.
- Penghitung build siklus perbaikan overflow: **0/1 -> 1/1**.
- Perintah build final: `flutter build apk --debug` dari `Mobile`.
- Hasil build implementasi awal: berhasil dalam 132,2 detik.
- Hasil build koreksi pertama: berhasil dalam 25,2 detik.
- Hasil build koreksi final: berhasil dalam 19,0 detik.
- Hasil build perbaikan overflow: berhasil dalam 27,9 detik.
- Lokasi APK:
  `Mobile/build/app/outputs/flutter-apk/app-debug.apk`.
- Ukuran APK final: **179.435.939 byte**. SHA-256:
  `F2C6EBAFC59D128CAC4828B4CBF1BB18092762D203D05CB50D43CD398CC4A7FC`.
- Pemeriksaan perangkat/APK pada HP fisik atau emulator belum dilakukan.
- Hambatan pekerjaan fitur: tidak ada. Keterbatasan yang disengaja adalah
  transaksi absensi umum siswa belum tersedia di schema; tidak ada tabel,
  migrasi, atau data hadir buatan yang ditambahkan.
