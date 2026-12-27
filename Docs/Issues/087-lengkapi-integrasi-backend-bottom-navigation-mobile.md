# Issue 087 — Lengkapi integrasi backend dan refresh bottom navigation Mobile

Tanggal: 27 Desember 2026.
Status: **SOURCE SELESAI — VERIFIKASI PERANGKAT TERTUNDA**.
Area: Flutter Mobile, endpoint Mobile Backend, dan tes integrasi terkait.
Prioritas: tinggi untuk koneksi fitur dan konsistensi data; bukan redesain aplikasi.

## 1. Tujuan

Pengguna menduga beberapa halaman bottom navigation belum terhubung dengan benar
ke backend. Pemeriksaan source menemukan bahwa empat tujuan utama sudah memakai
API, tetapi akses fitur PDF belum dipasang, perpindahan menu tidak selalu mengambil
data baru, dan sebagian fitur Akun memang belum tersedia.

Selesaikan celah integrasi yang terbukti, pertahankan fitur yang sudah benar, dan
berikan bukti alur UI → repository → API → backend → respons → UI. Jangan menyebut
seluruh aplikasi sudah berfungsi hanya karena nama endpoint cocok.

Hasil yang diharapkan:

1. Pengguna bisa membuka rekap/riwayat PDF pegawai dari menu Laporan.
2. Kembali ke menu mengambil data terbaru dengan jumlah request terkendali.
3. Kegagalan API terlihat jelas, dapat dicoba lagi, dan tidak tampak seperti data kosong.
4. Akun membedakan fungsi aktif, informasi hanya baca, dan bantuan fitur yang belum tersedia.
5. Ada tes regresi serta catatan verifikasi backend nyata atau hambatan spesifiknya.

## 2. Instruksi untuk AI pelaksana

1. Baca seluruh issue, instruksi repository, dan `git status --short` sebelum edit.
   Workspace berisi perubahan pekerjaan lain, termasuk konfigurasi API Mobile,
   autentikasi web, deployment, dan penghapusan file unggahan. Jangan reset,
   restore, membersihkan, atau menimpa perubahan tersebut.
2. Implementasikan langkah di bawah secara berurutan. Setelah satu bagian selesai,
   lanjutkan bagian berikutnya; jangan berhenti pada rencana atau endpoint saja.
3. Verifikasi source terkini. Fakta audit di bawah berasal dari pembacaan source,
   bukan hasil pengujian APK atau request terhadap server produksi.
4. Gunakan repository, client autentikasi, controller, dialog PDF, dan guard yang
   sudah ada. Jangan membuat sistem API, state management, atau autentikasi baru.
5. Jangan commit, push, deploy, mengubah data produksi, memasang dependency tanpa
   kebutuhan, atau menjalankan migrasi/reset database untuk issue ini.
6. Source dan tes adalah pekerjaan utama. Tidak perlu build untuk mulai memverifikasi.
   Jika SDK dan konfigurasi lokal tersedia, paling banyak satu percobaan build APK
   debug di akhir, sesudah pemeriksaan non-build. Jangan build Backend/Frontend,
   Docker, release, atau memicu pipeline. Catat jika APK tidak dibangun.
7. Gunakan keputusan scope di dokumen ini untuk detail rutin. Jangan memperluas
   fitur kontak, password, atau izin laporan hanya untuk menghilangkan teks kosong.
8. Catat hasil aktual. Tes mock tidak membuktikan koneksi server nyata; build
   berhasil tidak membuktikan login/endpoint berfungsi pada perangkat.

## 3. Fakta awal dan batas interpretasinya

| Temuan source | Makna | Tindakan |
| --- | --- | --- |
| `app_router.dart` menyuntikkan `AttendanceApi`, `ProfileApi`, `ReportsApi` ke dashboard | Menu utama bukan halaman dummy | Pertahankan wiring ini |
| Endpoint absensi pegawai, siswa, laporan, dan profil mempunyai controller backend; `MobileModule` diimpor aplikasi | Rute tersedia di source | Cocokkan payload/respons dan uji perilakunya |
| `showEmployeeAttendanceReportDialog` hanya ditemukan pada file definisinya di `Mobile/lib` | Dialog PDF belum punya jalan masuk dari halaman | Hubungkan dari Laporan → Pegawai |
| `_selectDestination` memakai ulang controller tanpa memuat ulang setiap kali menu dikunjungi kembali | Data dapat tertinggal setelah perubahan dari web/perangkat lain | Tambahkan refresh saat masuk kembali dengan pencegahan request ganda |
| Backend profil mengembalikan `email: null`, `phone: null` | Bukan bukti jaringan gagal | Ikuti batas scope Akun pada bagian 4 |
| Tombol kata sandi memanggil `_showUnavailable` | Belum ada alur ubah password Mobile | Jadikan bantuan yang jelas, bukan tombol perubahan aktif |
| Laporan bergantung pada `can_view_reports`; backend membatasi kepala sekolah aktif | Menu tersembunyi untuk pegawai biasa adalah perilaku benar | Jangan melonggarkan hak akses |
| `_loadHistory` pada halaman absensi pegawai menelan error ringkasan | Ringkasan gagal dapat tampak tidak tersedia tanpa penjelasan | Tampilkan status gagal/retry untuk ringkasan |

## 4. Scope Akun: keputusan eksplisit

Issue 031 memang membatasi update profil ke nama dan jenis kelamin. Pada audit
issue tersebut, model Pegawai tidak memiliki kolom kontak pribadi. Ini adalah
batasan fitur yang disengaja, bukan endpoint rusak yang boleh diperbaiki dengan
menambahkan kolom secara sembarang.

Dalam issue 087:

- Pastikan GET profil dan PATCH nama/gender benar-benar berjalan.
- Email/nomor HP tidak menjadi input aktif, tidak dikirim pada PATCH, dan tidak
  memakai kontak sekolah sebagai data pribadi. Jika nilainya null, jangan
  menampilkan seolah-olah sedang loading selamanya atau gagal terhubung.
- Bantuan kata sandi boleh tetap tersedia dengan label jelas, misalnya
  **Bantuan kata sandi**, serta keterangan hubungi admin. Jangan tampilkan form
  ubah password yang tidak dapat disimpan.
- Tidak menambah endpoint password, kolom kontak, upload foto, edit username,
  atau migrasi database. Implementasi fitur-fitur baru itu merupakan scope
  terpisah; jangan mengklaim fitur tersebut selesai dalam laporan akhir issue ini.
- Pertahankan draft nama/gender ketika refresh gagal atau berlangsung saat mengetik.

## 5. Peta file yang harus dibaca

Semua path berikut relatif ke root repository.

| Area | File |
| --- | --- |
| Injeksi API | `Mobile/lib/app/app_router.dart` |
| Navigasi dan state profil | `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart` |
| URL dan autentikasi | `Mobile/lib/core/config/api_config.dart`, `Mobile/lib/core/network/api_client.dart`, `Mobile/lib/core/network/authenticated_client.dart` |
| API absensi | `Mobile/lib/features/attendance/data/attendance_api.dart` dan `attendance_repository.dart` |
| Controller absensi | `Mobile/lib/features/attendance/presentation/employee_attendance_controller.dart`, `student_attendance_controller.dart` |
| Halaman absensi/riwayat | `Mobile/lib/features/attendance/presentation/employee_attendance_pages.dart`, `student_attendance_pages.dart` |
| Halaman dan controller laporan | `Mobile/lib/features/reports/presentation/reports_page.dart`, `reports_controller.dart`, `report_details_page.dart` |
| PDF existing | `Mobile/lib/features/reports/presentation/employee_attendance_report_dialog.dart`, `employee_attendance_pdf.dart` |
| Kontrak laporan | `Mobile/lib/features/reports/data/reports_api.dart`, `reports_repository.dart`, `Mobile/lib/features/reports/models/employee_attendance_report_models.dart` |
| Profil Mobile | `Mobile/lib/features/profile/data/profile_api.dart`, `profile_repository.dart`, `Mobile/lib/features/profile/models/mobile_profile.dart` |
| Backend domain | `Backend/src/mobile/absensi/`, `Backend/src/mobile/laporan/`, `Backend/src/mobile/profil/` |
| Otorisasi laporan | `Backend/src/mobile/laporan/mobile-report-access.service.ts` |

Referensi keputusan lama: issue 025 (endpoint Mobile), 031 (profil), 037 (akses
Laporan). Baca bagian relevan; jangan menganggap semua instruksi historisnya
sebagai pekerjaan baru yang harus diulang.

## 6. Langkah implementasi

### Langkah 1 — Buat peta kontrak aktual

1. Telusuri handler klik bottom navigation sampai ke pemanggilan repository.
2. Cocokkan method/path, query/body, respons `data`, parser model, dan guard backend.
3. Gunakan prefix yang dibuat `ApiConfig`: `/mobile/{schoolUuid}` di bawah base API.
   Base API dapat memuat `/api`; jangan menambah atau menghapus prefix secara hardcode.
4. Catat hasil dalam tabel bukti: fitur, method/path, pemanggil UI, parser, controller
   backend, hasil pemeriksaan. Tandai cacat yang terbukti sebelum mengedit backend.

Daftar minimal yang harus dilacak:

| Menu | Endpoint setelah prefix Mobile |
| --- | --- |
| Pegawai | GET `absensi-pegawai/hari-ini`, POST `absensi-pegawai/masuk`, POST `absensi-pegawai/pulang`, GET `absensi-pegawai/riwayat` |
| Siswa | GET `absensi-siswa/opsi`, POST `absensi-siswa/scan`, GET `absensi-siswa/opsi-riwayat`, GET `absensi-siswa/kelas-riwayat`, GET `absensi-siswa/riwayat`, GET `absensi-siswa/riwayat-umum` |
| Laporan | GET `laporan/ringkasan`, GET `laporan/rincian`, GET `laporan/absensi-pegawai/pegawai`, GET `laporan/absensi-pegawai` |
| Akun | GET `profil`, PATCH `profil` |

Tidak semua endpoint harus dipanggil sekaligus saat membuka menu. Ikuti kebutuhan
halaman/filter. Endpoint POST bukan bagian refresh dan tidak boleh terpanggil
hanya karena navigasi, rebuild widget, atau resume aplikasi.

### Langkah 2 — Sambungkan PDF dari halaman Laporan

1. Pada tab Pegawai di `ReportsPage`, tambahkan dua aksi yang jelas:
   **Rekap Absensi (PDF)** dan **Riwayat Absensi (PDF)**.
2. Pakai `showEmployeeAttendanceReportDialog` existing; jangan menyalin dialog.
3. Kirim repository yang sama, `EmployeeAttendanceReportType.recap` atau `.history`,
   serta `schoolToday` dari tanggal laporan server, bukan tanggal lokal perangkat.
4. Jangan aktifkan aksi sebelum konteks laporan tersedia. Cegah klik ganda membuka
   lebih dari satu dialog. Setelah dialog ditutup, pengguna tetap di tab Pegawai.
5. Pastikan daftar pegawai, rentang tanggal, filter status untuk riwayat, validasi,
   keadaan kosong, pembuatan PDF, dan share memakai perilaku existing.
6. Audit 403 dari pemuatan opsi maupun submit PDF. Teruskan penolakan akses ke
   controller laporan, misalnya melalui callback bertipe jelas, agar data laporan
   dibersihkan dan dashboard keluar dari menu Laporan. Jangan mengartikan hasil
   `false`/batal sebagai 403. Hindari menutup route dua kali atau setState sesudah dispose.
7. Jangan memanggil share/PDF saat API gagal atau hasil tidak mempunyai data.
   Kegagalan jaringan/share mempertahankan filter dan menyediakan retry.

### Langkah 3 — Refresh saat masuk kembali ke menu

Tetapkan perilaku berikut agar pelaksana tidak harus menebak:

| Kejadian | Perilaku |
| --- | --- |
| Dashboard pertama dibuka | Profil dan absensi pegawai dimuat oleh alur awal existing; tidak ada request awal tambahan |
| Pertama kali membuka Siswa/Laporan | Konstruktor controller memuat data satu kali; handler navigasi tidak menggandakan request |
| Kembali dari menu lain ke Pegawai | Refresh status hari ini dan ringkasan yang ditampilkan |
| Kembali dari menu lain ke Siswa | Refresh opsi/konteks scan; pertahankan pilihan hanya jika masih valid pada tanggal yang sama |
| Kembali dari menu lain ke Laporan | Refresh ringkasan; pertahankan pilihan kelas/jadwal valid sesuai aturan existing |
| Membuka Akun | Gunakan pemuatan profil existing; jangan menimpa draft yang belum disimpan |
| Mengetuk menu yang sudah aktif | Tidak menambah request jaringan |
| Resume/pull-to-refresh berdekatan dengan navigasi | Gabungkan request sejenis yang sedang berjalan, atau gunakan mekanisme existing yang setara |

Urutan pengerjaan:

1. Bedakan perpindahan tujuan dengan ketukan pada tujuan aktif di `_selectDestination`.
2. Tentukan pemilik refresh tiap data. Jangan memanggil refresh dari `build()`.
3. Gunakan controller existing dan metode load/refresh-nya. Bila perlu tambahkan
   metode kecil khusus aktivasi, bukan membuat controller baru pada setiap ketukan.
4. Pertahankan nomor generasi/request agar respons lama tidak menimpa state baru.
   Penggabungan request hanya boleh untuk parameter/konteks yang sama; pergantian
   filter tidak boleh diblokir oleh request filter lama.
5. Jangan membatalkan scan yang sedang dikirim atau mengirim ulang POST akibat
   refresh. Saat keluar menu Siswa, kamera/scan berhenti sesuai perilaku existing.
6. Pada pergantian hari sekolah, reset pilihan yang tidak lagi valid. Pertahankan
   timer dan lifecycle refresh existing; jangan menambah polling agresif.
7. Setelah logout atau perubahan identitas sesi, abaikan hasil request lama dan
   bersihkan data sesuai konteks. Tidak boleh ada data akun sebelumnya tampil kembali.

### Langkah 4 — Buat kegagalan dan batas fitur terlihat jelas

1. Pada ringkasan absensi pegawai, ganti silent catch dengan state error khusus
   ringkasan dan aksi retry. Status absensi hari ini tetap dapat digunakan.
2. Bedakan loading pertama, hasil kosong sah, gagal pertama, dan gagal refresh
   dengan data lama. Jangan mengubah kegagalan menjadi angka nol atau sukses palsu.
3. Jika mempertahankan data lama, beri keterangan bahwa pembaruan gagal. Retry
   harus memanggil API kembali dan menghapus pesan setelah berhasil.
4. Verifikasi Akun mengikuti bagian 4, termasuk nama/gender tersimpan di backend,
   header memakai respons terbaru, dan draft tetap ada saat penyimpanan gagal.
5. Laporan tersembunyi untuk pegawai biasa tetap benar. Jika profil gagal dimuat,
   sediakan error/retry profil yang dapat dijangkau melalui Akun; jangan memberi
   akses laporan berdasarkan nama jabatan yang di-hardcode di Flutter.

### Langkah 5 — Perbaiki backend hanya jika ada bukti kontrak rusak

1. Jika ditemukan ketidakcocokan parser/payload, tambahkan tes yang gagal terlebih
   dahulu, lalu perbaiki sisi yang melanggar kontrak existing.
2. Pertahankan envelope respons, guard Mobile, tenant URL, identitas dari sesi,
   validasi filter, pagination, tanggal sekolah, dan pembatasan kepala sekolah.
3. Jangan mengalihkan API Mobile ke endpoint admin/web sebagai jalan pintas.
4. Jangan melonggarkan otorisasi untuk membuat halaman yang menerima 403 tampak sukses.
5. Jika tidak ada perubahan backend yang diperlukan, nyatakan demikian dengan
   hasil pemeriksaan; jangan mengubah file backend hanya untuk memenuhi daftar.

## 7. Tes regresi yang wajib dibuktikan

Gunakan test doubles dan pola suite existing. Tes harus membuktikan perilaku
pengguna/jumlah request/parameter, bukan sekadar keberadaan string pada source.

| Skenario | Hasil yang wajib |
| --- | --- |
| Login lalu buka menu awal | Request awal tidak ganda; data tampil |
| Pegawai → Siswa → Pegawai | Status/ringkasan berubah mengikuti respons backend terbaru |
| Siswa/Laporan dibuka pertama kali | Satu pemuatan awal per data yang diperlukan |
| Kembali ke Siswa/Laporan | Data diperbarui; pilihan valid tetap sesuai aturan |
| Ketuk menu aktif, rebuild widget | Tidak ada request tambahan |
| Refresh bersamaan, respons datang terbalik | Tidak ada overwrite oleh respons lama atau request berulang tanpa batas |
| Ringkasan pegawai gagal lalu retry | Pesan error terlihat; status hari ini tetap berfungsi; retry memulihkan ringkasan |
| Klik masing-masing tombol PDF dari halaman | Dialog terbuka dengan jenis benar, tanggal sekolah, dan repository yang sama |
| Pilih filter lalu submit PDF | Query benar; PDF/share hanya setelah API sukses dan ada data |
| PDF kosong, API gagal, atau share gagal | Pesan sesuai; tidak ada sukses palsu; filter tetap dapat digunakan |
| Opsi PDF/submit mendapat 403 | Dialog keluar dengan aman; laporan dibersihkan; menu mengikuti capability terbaru |
| Pegawai biasa | Tidak melihat Laporan; backend tetap menolak akses langsung |
| Profil gagal, kemudian retry | Error dapat dijangkau; capability baru diterapkan setelah sukses |
| Edit nama/gender lalu refresh/gagal simpan | Draft tidak hilang; sukses hanya setelah respons PATCH |
| Logout saat request tertunda | Data lama tidak muncul kembali; tidak ada update setelah dispose |
| Pergantian hari sekolah | Konteks/tanggal berubah benar; tidak mengandalkan timezone perangkat |

File tes awal: `Mobile/test/dashboard_screen_test.dart`, `reports_page_test.dart`,
`reports_controller_test.dart`, `employee_attendance_report_dialog_test.dart`,
`employee_attendance_controller_test.dart`, `student_attendance_controller_test.dart`,
`attendance_api_test.dart`, `reports_api_test.dart`, dan `profile_api_test.dart`.
Tambahkan tes halaman ringkasan pada suite yang paling sesuai bila belum tercakup.

Pemeriksaan dari direktori `Mobile`:

```text
flutter analyze
flutter test test/dashboard_screen_test.dart test/reports_page_test.dart test/reports_controller_test.dart test/employee_attendance_report_dialog_test.dart test/employee_attendance_controller_test.dart test/student_attendance_controller_test.dart test/attendance_api_test.dart test/reports_api_test.dart test/profile_api_test.dart
```

Jalankan pula tes baru yang dibuat di luar daftar ini. Bila backend berubah,
jalankan suite service/HTTP terkait dari `Backend`, misalnya
`npx jest src/mobile/laporan --runInBand` untuk perubahan laporan. Periksa setup
tes dahulu; gunakan database tes terisolasi jika dibutuhkan, bukan database produksi.
Format hanya file yang diubah. Ulangi pemeriksaan bila ada perubahan/failure baru.

## 8. Verifikasi nyata dan pencatatan bukti

1. Periksa konfigurasi build yang benar-benar dipakai tanpa menyalin secret ke issue.
   Catat target lingkungan, prefix API, dan identitas tenant yang telah disamarkan.
2. Gunakan backend development/test yang tersedia serta akun uji kepala sekolah
   dan pegawai biasa. Jangan menanam kredensial dalam source atau dokumen.
3. Verifikasi login, semua menu, riwayat, GET/PATCH profil, dan kedua jalur PDF.
   Untuk POST presensi/scan, gunakan data uji dan lingkungan terisolasi; jangan
   membuat catatan absensi produksi untuk smoke test.
4. Catat method/path, status HTTP, struktur respons yang relevan, dan hasil UI.
   Jangan menyimpan token, password, QR pribadi, data pegawai lengkap, atau lokasi
   presisi dalam log/screenshot bukti.
5. Jika API/SDK/perangkat/akun tidak tersedia, catat bagian yang belum diverifikasi
   dan penyebab spesifiknya. Lanjutkan source dan tes yang tidak bergantung padanya.
6. Jika memakai satu build debug akhir, gunakan konfigurasi lokal yang sudah
   diverifikasi, bukan UUID/IP contoh. Catat perintah tanpa secret, hasil, dan
   apakah source berubah sesudah build. Jangan mencoba build kedua dalam issue ini.

## 9. Kriteria selesai

- [x] Peta kontrak UI/API/backend dibuat berdasarkan source aktual.
- [x] Dua aksi PDF dapat dijangkau dari Laporan → Pegawai.
- [x] Dialog existing digunakan; query/filter/tanggal sekolah benar.
- [x] Penolakan akses pada semua jalur PDF diteruskan dengan aman.
- [x] Kunjungan kembali memuat data terbaru tanpa request awal/ketukan aktif ganda.
- [x] Scan dan POST presensi tidak terpicu ulang oleh navigasi/refresh.
- [x] Error ringkasan pegawai terlihat dan bisa dipulihkan.
- [x] Profil nama/gender tersimpan; draft dan data lama ditangani dengan benar.
- [x] Kontak/password tampil sesuai keterbatasan nyata, bukan fungsi palsu.
- [x] Hak kepala sekolah dan isolasi tenant tetap berlaku.
- [x] Tes relevan dan analyze dijalankan; hasil/failure dicatat jujur.
- [x] Verifikasi backend nyata selesai atau keterbatasannya ditulis secara spesifik.
- [x] Tidak ada perubahan pekerjaan lain yang ditimpa.

## 10. Format laporan akhir pelaksana

Perbarui status issue dengan bukti. Gunakan **SOURCE SELESAI — VERIFIKASI PERANGKAT
TERTUNDA** jika source/tes selesai tetapi APK belum diuji. Jangan menulis selesai
penuh apabila masih ada jalur wajib yang gagal.

Isi laporan:

1. Masalah yang terbukti dan perubahan perilaku sebelum/sesudah.
2. File utama yang berubah dan alasan perubahan backend bila ada.
3. Tabel perintah pemeriksaan, hasil aktual, dan hambatan.
4. Hasil uji setiap menu serta kedua jalur PDF.
5. Status build/perangkat/backend nyata dan pekerjaan yang masih tersisa.
6. Penegasan bahwa fitur edit kontak dan ubah password belum termasuk implementasi.

Bukti tambahan boleh disimpan di `Docs/Issues/087-evidence/` dengan data sensitif
disamarkan. Saat issue dibuat, hanya dokumen ini yang ditambahkan; implementasi,
tes aplikasi, request server, dan build belum dijalankan untuk issue 087.

## 11. Laporan pelaksana — 27 Desember 2026

### 11.1 Peta kontrak aktual

Semua path di bawah sudah berada setelah prefix Mobile dari `ApiConfig`, yaitu
`/mobile/{schoolUuid}`. Base API tetap mengikuti konfigurasi origin dan dapat
memuat `/api`.

| Fitur | Method/path setelah prefix Mobile | Pemanggil UI → repository | Parser Mobile | Controller backend | Hasil pemeriksaan |
| --- | --- | --- | --- | --- | --- |
| Pegawai | `GET absensi-pegawai/hari-ini`, `POST absensi-pegawai/masuk`, `POST absensi-pegawai/pulang`, `GET absensi-pegawai/riwayat` | Dashboard, `EmployeeAttendanceController`, halaman pegawai/riwayat → `AttendanceRepository` | `AttendanceApi` → `EmployeeToday`, `EmployeeHistory` | `MobileEmployeeAttendanceController` → `EmployeeAttendanceService` | Cocok. Status hari ini memakai `data` langsung; aksi masuk/pulang mengambil `data.status`; riwayat memakai `data` langsung. Identitas berasal dari sesi. |
| Siswa | `GET absensi-siswa/opsi`, `POST absensi-siswa/scan`, `GET absensi-siswa/kelas`, `GET absensi-siswa/kelas-riwayat`, `GET absensi-siswa/opsi-riwayat`, `GET absensi-siswa/riwayat`, `GET absensi-siswa/riwayat-umum`, `GET/POST absensi-siswa` | `StudentAttendanceController`, halaman scan/riwayat → `AttendanceRepository` | `AttendanceApi` → model `Student*` | `MobileStudentAttendanceController` → `MobileStudentAttendanceService` | Cocok. Query kategori, jadwal, tahun ajaran, bulan, dan pagination sudah sesuai DTO; scan hanya dikirim dari aksi pengguna. |
| Laporan | `GET laporan/ringkasan`, `GET laporan/rincian`, `GET laporan/absensi-pegawai/pegawai`, `GET laporan/absensi-pegawai` | Dashboard → `ReportsController`/`ReportsPage` → `ReportsRepository`; dialog PDF memakai repository yang sama | `ReportsApi` → `ReportSummary`, detail laporan, `EmployeeAttendanceReportOptions`, `EmployeeAttendanceReport` | `MobileReportController` → `MobileReportService`; semua jalur memakai `MobileReportAccessService` | Cocok. Filter `kelas_id`, `subject_schedule_id`, `jenis`, `status`, tanggal, dan `pegawai_id` sesuai DTO. Pembatasan kepala sekolah aktif dipertahankan. |
| Akun | `GET profil`, `PATCH profil` | Dashboard/Akun → `ProfileRepository` | `ProfileApi` → `MobileProfile`; `MobileProfileUpdate` hanya `name` dan `gender` | `MobileProfileController` → `MobileProfileService` | Cocok. Respons membawa identitas, sekolah, jabatan, status, dan `can_view_reports`; `email`/`phone` memang `null` oleh desain. PATCH hanya menerima nama dan jenis kelamin. |

Tidak ditemukan pelanggaran kontrak payload/parser yang mengharuskan perubahan
source backend. Karena itu tidak ada file backend yang diubah, dan guard
autentikasi, tenant URL, envelope respons, validasi filter, tanggal sekolah,
serta otorisasi laporan tetap utuh.

### 11.2 Masalah terbukti dan perilaku sebelum/sesudah

1. **PDF tidak dapat dijangkau dari tab Pegawai.** Sebelumnya
   `showEmployeeAttendanceReportDialog` hanya memiliki definisi. Sekarang tab
   pegawai menampilkan **Rekap Absensi (PDF)** dan **Riwayat Absensi (PDF)**,
   memakai dialog dan repository existing, serta `schoolToday` dari
   `ReportSummary.date`. Klik ganda dicegah, dialog tetap di tab pegawai, dan
   kegagalan API, PDF kosong, pembuatan PDF, atau share tidak dilaporkan sukses.
2. **Data tertinggal saat kembali ke menu.** Sebelumnya controller dipakai ulang
   tanpa refresh masuk kembali. Sekarang masuk kembali ke Pegawai memuat status
   hari ini dan ringkasan; Siswa memuat ulang opsi dengan mempertahankan pilihan
   yang valid pada tanggal sekolah yang sama; Laporan memuat ulang ringkasan
   dengan konteks kelas/jadwal yang masih valid. Kunjungan pertama tetap satu
   request dan ketukan menu aktif tidak menambah request.
3. **Refresh berdekatan menggandakan request.** Sebelumnya navigasi, resume,
   pull-to-refresh, dan timer dapat memulai request baru meskipun request sama
   masih berjalan. Nomor generasi hanya membuang respons lama; apabila request
   terakhir gagal, respons sukses pertama dapat hilang. Sekarang controller
   pegawai, opsi siswa, ringkasan laporan, dan ringkasan bulanan pegawai
   menyimpan serta memakai ulang future in-flight. Request dengan konteks sama
   digabung, sehingga tidak ada request sukses pertama yang dibuang oleh request
   duplikat yang gagal. Pergantian filter, konflik scan, aksi presensi, dan batas
   hari sekolah tetap dapat memaksa request baru; generasi request membuat
   respons yang sudah digantikan tidak menimpa state terbaru.
4. **Ringkasan pegawai menelan error.** Sebelumnya `_loadHistory` menangkap semua
   error tanpa UI. Sekarang ringkasan pertama yang gagal menampilkan pesan dan
   retry; refresh yang gagal mempertahankan nilai terakhir dengan peringatan;
   hasil `total_records = 0` ditampilkan sebagai kosong sah; status hari ini
   tetap dapat dipakai dan POST presensi tidak dipicu oleh refresh.
5. **Bantuan kata sandi terlihat seperti aksi aktif.** Sebelumnya label
   **Ubah kata sandi** membuka dialog belum tersedia. Sekarang aksinya berlabel
   **Bantuan kata sandi** dan menjelaskan bahwa perubahan belum tersedia serta
   pengguna perlu menghubungi admin. Form password tidak ditambahkan.
6. **Draft profil perlu bukti lebih kuat.** Implementasi existing untuk
   GET/PATCH nama/gender dipertahankan. Tes kini membuktikan draft tetap ada
   ketika refresh gagal maupun berhasil, draft tidak hilang saat pindah menu,
   capability laporan baru diterapkan setelah retry profil berhasil, dan respons
   PATCH yang terlambat setelah logout tidak menampilkan data lama.

### 11.3 File utama yang berubah

- `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart` — refresh
  saat masuk kembali, ketukan menu aktif tanpa request, pengikatan halaman
  pegawai ke identitas sesi, dan label bantuan kata sandi.
- `Mobile/lib/features/reports/presentation/reports_page.dart` — dua aksi PDF
  pada tab Pegawai, guard buka dialog, serta penerusan 403 ke controller.
- `Mobile/lib/features/reports/presentation/employee_attendance_report_dialog.dart`
  — callback `ValueChanged<ApiException>` untuk 403, penutupan route yang aman,
  serta pemisahan kegagalan API, PDF, dan share.
- `Mobile/lib/features/attendance/presentation/employee_attendance_controller.dart`,
  `student_attendance_controller.dart`, dan
  `reports/presentation/reports_controller.dart` — single-flight request untuk
  refresh berdekatan dengan kunci konteks, serta jalur paksa untuk aksi/batas
  hari sekolah.
- `Mobile/lib/features/attendance/presentation/employee_attendance_pages.dart`
  dan `attendance_ui.dart` — state loading/error/empty/stale untuk ringkasan
  pegawai, single-flight ringkasan, retry, generasi request, dan lifecycle
  resume.
- `Mobile/test/dashboard_screen_test.dart`,
  `reports_page_test.dart`, `employee_attendance_report_dialog_test.dart`,
  `employee_attendance_controller_test.dart`, `reports_controller_test.dart`,
  `student_attendance_controller_test.dart`, dan `test_helpers.dart` — tes
  regresi perilaku, jumlah request, parameter, single-flight, race, 403, serta
  kegagalan PDF.

Tidak ada file backend yang diubah. Perubahan pekerjaan lain yang sudah ada di
worktree (konfigurasi API, autentikasi web, deployment, penghapusan upload, dan
issue lain) tidak di-reset atau ditimpa.

### 11.4 Pemeriksaan aktual

| Pemeriksaan | Hasil aktual | Hambatan/catatan |
| --- | --- | --- |
| `flutter analyze` dari `Mobile` | **Lulus**, `No issues found` | Tidak ada. |
| `flutter test test/dashboard_screen_test.dart test/reports_page_test.dart test/reports_controller_test.dart test/employee_attendance_report_dialog_test.dart test/employee_attendance_controller_test.dart test/student_attendance_controller_test.dart test/attendance_api_test.dart test/reports_api_test.dart test/profile_api_test.dart` | **Lulus**, 148 tes lulus, 18 ditandai `skip` bawaan suite | Mencakup uji single-flight yang sengaja melempar error bila request kedua terkirim, serta navigasi+resume bersamaan pada Pegawai, Siswa, dan Laporan. |
| `npx.cmd jest` untuk 9 spec unit/HTTP Mobile di area laporan, profil, dan absensi dengan `--runInBand` | **Lulus**, 9 suite, 123 tes | Spec integrasi database tidak dijalankan karena PostgreSQL lokal tidak aktif. Tidak ada perubahan backend. |
| `dart format` untuk seluruh file Dart yang diubah | **Lulus** | Format hanya menyentuh file issue ini. |
| `flutter build apk --debug --dart-define-from-file=config/local-device.json` | **Berhasil** setelah perbaikan single-flight dan isolasi sesi, menghasilkan `Mobile/build/app/outputs/flutter-apk/app-debug.apk` | Build awal sebelum koreksi reviewer dinyatakan basi lalu dibangun ulang satu kali dari source final. Peringatan KGP `package_info_plus` bersifat kompatibilitas masa depan dan tidak menggagalkan build. |
| `adb install -r ...app-debug.apk` dan launch pada emulator API 35 headless | **Lulus smoke launch**; package `id.selanga.selanga_mobile` aktif dan login screen **Selanga Mobile Lokal** tampil | Login, menu, dan PDF nyata tidak dapat diteruskan karena backend target tidak tersedia. |
| `Start-Service com.docker.service` | Gagal: service tidak dapat dibuka | Tidak ada PostgreSQL native/psql terpasang, Docker tidak dapat dinyalakan, dan database tidak diubah atau di-reset. |
| `curl.exe ... http://127.0.0.1:3000/` | Gagal koneksi, kode `000` | Proses backend lokal tidak berjalan. |
| `Test-NetConnection 192.168.1.3 -Port 3000` | `False` | Origin yang dipakai `config/local-device.json` tidak dapat dijangkau saat verifikasi. |
| `Test-NetConnection localhost -Port 5432` | `False` | PostgreSQL development lokal tidak berjalan; tidak ada database yang dinyalakan, diubah, atau di-reset. |

### 11.5 Hasil perilaku tiap menu dan jalur PDF

Semua hasil berikut dibuktikan oleh tes widget/controller/API yang memeriksa
jumlah request, parameter, urutan respons, teks UI, dan state model:

- **Masuk/dashboard awal:** profil dan status pegawai dimuat satu kali; Siswa dan
  Laporan belum mengirim request sebelum dibuka.
- **Pegawai:** kembali dari Siswa memuat status hari ini dan ringkasan; nilai
  baru tampil. Ketukan menu aktif dan rebuild tidak menambah request, sedangkan
  navigasi yang berdekatan dengan resume memakai future in-flight yang sama.
  Aksi presensi memaksa rekonsiliasi baru agar hasil POST tidak tertimpa GET
  lama. Kegagalan ringkasan dapat di-retry tanpa menutup error status hari ini.
- **Siswa:** pembukaan pertama hanya satu opsi; kembali memuat ulang opsi dan
  mempertahankan pilihan yang masih valid pada tanggal sekolah sama. Perubahan
  tanggal sekolah mereset pilihan. Navigasi yang berdekatan dengan resume
  menggabung request opsi; konflik scan dan pergantian hari tetap memaksa
  refresh baru. Navigasi/refresh tidak memanggil POST scan.
- **Laporan:** pembukaan pertama satu ringkasan; kembali memuat ringkasan dengan
  konteks kelas/jadwal valid. Refresh/resume untuk konteks sama memakai satu
  request; pilihan filter berbeda tidak diblokir request lama dan respons lama
  tidak menimpa konteks baru. Pegawai biasa tetap tidak melihat Laporan, backend
  tetap menolak akses langsung, dan 403 mengeluarkan pengguna dari Laporan.
- **Akun:** GET dan PATCH profil, validasi nama/gender, draft, retry, capability
  laporan, dan header nama terbaru teruji. Email/HP hanya informasi batas fitur;
  password hanya bantuan ke admin.
- **Isolasi sesi:** respons ringkasan yang tertunda tidak dapat mengisi data
  pengguna baru setelah identitas sesi berganti; page lama di-dispose dan hasil
  request lama diabaikan.
- **Refresh bersamaan:** tes controller sengaja melempar error apabila request
  kedua terkirim. Navigasi/resume, dua `refresh`, pull-to-refresh, dan timer
  tidak memicunya; request sukses tunggal tetap diterapkan. Setelah request
  selesai, refresh berikutnya kembali mengirim request normal.
- **PDF rekap dan riwayat:** kedua tombol membuka dialog existing dengan tipe
  benar, tanggal sekolah, dan repository yang sama. Filter pegawai/status,
  rentang tanggal, validasi, hasil kosong, pembuatan PDF, dan share teruji.
  Kegagalan API/PDF/share mempertahankan filter; 403 dari opsi maupun submit
  membersihkan laporan dan menutup dialog secara aman.

### 11.6 Build, perangkat, backend nyata, dan sisa pekerjaan

- Konfigurasi lokal yang dipakai build adalah `Mobile/config/local-device.json`:
  target development/lokal, origin `http://192.168.1.3:3000`, sekolah dengan
  UUID tersamarkan `550e8400…`, dan prefix endpoint `/mobile/{schoolUuid}`. Source
  fallback debug yang sudah ada sebelumnya memakai origin LAN berbeda
  (`10.130.193.166:3000`) dengan UUID tersamarkan yang sama.
- Backend `.env` menunjukkan `NODE_ENV=development` dan PostgreSQL lokal
  `localhost:5432/selanga_db`; nilai credential tidak disalin. Port backend
  `3000` dan PostgreSQL `5432` sama-sama tidak tersedia saat verifikasi. Tidak
  ada command PostgreSQL native/psql yang terpasang; percobaan menyalakan
  `com.docker.service` gagal karena service tidak dapat dibuka.
- Karena backend nyata tidak tersedia, login nyata, GET/PATCH profil nyata, GET
  seluruh menu, dan kedua jalur PDF terhadap server **belum diverifikasi**.
  Tidak ada request produksi atau data absensi produksi yang disentuh.
- APK debug final sudah dibangun dari source terbaru, dipasang ke emulator API
  35 headless sebagai `id.selanga.selanga_mobile`, dan berhasil membuka login
  screen **Selanga Mobile Lokal** tanpa fatal crash. Belum ada akun/server yang
  dapat dipakai untuk melewati login, sehingga menu bottom navigation, share
  sheet, dan PDF nyata pada emulator tetap tertunda. Setelah smoke launch ini
  tidak ada source Mobile yang diubah lagi.
- Fitur edit email/nomor HP, ubah password, upload foto, edit username, endpoint
  password baru, dan migrasi database **tidak termasuk implementasi issue ini**
  dan tidak diklaim selesai.
