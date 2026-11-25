# Issue 057 - Filter absensi umum siswa mobile sesuai hari jadwal

## Status dan tujuan

- Status: `DONE WITH VERIFICATION LIMITATION` - implementasi, tes terarah,
  analisis, tiga audit, dan satu build APK debug selesai. Integration test
  PostgreSQL tidak dijalankan karena pengujian pada Docker lokal dilarang.
- Tanggal: 25 November 2026.
- Cakupan: pilihan absensi umum siswa dan validasi scan pada Backend, serta tampilan terkait pada Mobile.
- Audit implementasi: 3/3.
- Percobaan build final: 1/1.

Jadwal Absensi Umum sudah mendukung beberapa hari pada satu jadwal logis melalui issue 055. Pilihan absensi umum pada aplikasi mobile perlu mengikuti hari jadwal tersebut. Jenis absensi yang aktif saja belum cukup untuk menjadi pilihan scan.

Contoh: jenis Upacara memiliki jadwal aktif hari Senin. Pada Senin pilihan Upacara muncul; pada Selasa pilihan itu tidak muncul dan permintaan scan Upacara ditolak oleh server. Jadwal Senin sampai Kamis berlaku pada setiap hari yang termasuk dalam kumpulan hari itu.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, serta `git status --short` sebelum mengedit. Periksa diff setiap file yang akan disentuh. Ada banyak perubahan lokal; pertahankan semuanya. Jangan reset, clean, stash, restore massal, atau menimpa pekerjaan pengguna.
2. **Langsung kerjakan sampai selesai dan jangan terlalu banyak bertanya.** Keputusan rutin sudah diarahkan dalam issue ini. Jangan meminta konfirmasi untuk mulai, lanjut ke langkah berikutnya, menjalankan tes, atau memperbaiki temuan audit.
3. Bertanya hanya untuk keputusan material yang belum diizinkan tentang keamanan, kehilangan data, biaya, produksi, atau tindakan sulit dibalik. Jika alat uji tidak tersedia, selesaikan bagian lain dan laporkan batas pembuktian dengan jujur.
4. Telusuri perilaku sebelum mengedit. Gunakan service, pola query, helper timezone, penanganan error, serta controller Mobile yang sudah ada. Hindari endpoint paralel, dependency baru, atau refactor di luar kebutuhan.
5. **Lakukan tepat TIGA putaran pengecekan menyeluruh terhadap issue ini setelah implementasi awal.** Pada SETIAP putaran, langsung kerjakan bagian yang belum selesai atau salah, lalu verifikasi bagian terdampak. Jangan berhenti pada saran atau daftar kekurangan.
6. Tiga putaran audit bukan tiga implementasi, bukan tiga kali seluruh tes, dan **bukan tiga build**. Ulang tes hanya bila ada perubahan, kegagalan, atau kekhawatiran baru yang relevan.
7. **Build aplikasi hanya SATU percobaan TOTAL, di AKHIR**, setelah implementasi, tes, analisis, dan ketiga audit selesai. Build yang gagal tetap memakai jatah 1/1; jangan ulang lewat alias, platform lain, IDE, atau CI.
8. Satu build tersebut adalah APK debug Mobile. Jangan menjalankan build Backend, Frontend, Windows, appbundle, release, Docker, atau build tambahan. Backend dibuktikan dengan tes dan TypeScript `--noEmit`; Mobile dengan tes serta `flutter analyze` sebelum build final.
9. Jangan commit, push, deploy, memicu CI, reset database, seed penuh, mengubah data nyata, atau menerapkan migrasi produksi. Tidak diperlukan migrasi untuk cakupan ini. Jangan menampilkan kredensial atau isi konfigurasi rahasia.
10. Laporkan hasil sebenarnya, termasuk kegagalan lama yang tidak terkait. Jangan menandai checklist lulus tanpa bukti.

## Keputusan perilaku dan batas cakupan

Keputusan berikut menjadi dasar pelaksanaan agar tidak perlu menanyakan ulang rincian rutin.

1. **Filter berdasarkan hari saja.** Jam mulai, jam selesai, dan toleransi belum membatasi scan pada issue ini. Jenis yang memiliki jadwal hari ini tetap dapat dipilih sebelum/sesudah jam sesi selama tanggal sekolah masih sama dan syarat existing lainnya terpenuhi.
2. Hari ini ditentukan dari waktu server menggunakan timezone sekolah pada sesi, bukan hari perangkat, timezone sistem server, atau tanggal bebas dari klien.
3. Jenis tersedia jika: milik sekolah pada sesi, jenis aktif, dan mempunyai sedikitnya satu baris jadwal aktif untuk hari sekolah saat ini pada sekolah yang sama.
4. Jenis aktif tanpa jadwal, hanya memiliki jadwal nonaktif, atau hanya memiliki jadwal di hari lain tidak ditampilkan dan tidak boleh digunakan untuk scan.
5. Bila ada beberapa jadwal yang cocok untuk jenis yang sama pada hari ini, jenis muncul **satu kali**. Jadwal nonaktif tidak membatalkan jadwal aktif lain yang cocok.
6. Tetap gunakan pilihan berdasarkan `jenis_absensi_umum_id`. Jangan mengubah pilihan menjadi ID grup atau ID sesi. Respons `general_types` tetap berupa daftar jenis dengan kontrak existing.
7. Pencatatan tetap satu presensi per siswa, tahun ajaran, jenis, dan tanggal sesuai constraint existing. Dua sesi dari jenis yang sama belum menjadi dua presensi terpisah. Dukungan masuk/pulang per sesi merupakan pekerjaan terpisah yang tidak diimplementasikan di sini.
8. Backend harus memvalidasi ulang kelayakan jadwal saat scan. Menyembunyikan pilihan hanya di Mobile tidak cukup. Pilihan yang sudah kedaluwarsa atau request manual harus ditolak sebelum menulis presensi.
9. Jika tidak ada jenis yang memenuhi syarat, endpoint opsi tetap sukses dengan `general_types: []`; Mobile menampilkan “Tidak ada jadwal absensi umum hari ini.” dan scan umum tidak dapat dimulai.
10. Pilihan umum kosong tidak boleh memblokir absensi mata pelajaran yang valid. Pertahankan validasi tahun ajaran, status siswa, kepemilikan sekolah, autentikasi, dan aturan mata pelajaran yang sudah ada.
11. Riwayat lama tetap dapat dibaca walaupun jadwal kemudian dihapus/nonaktif atau harinya diubah. Jangan menerapkan filter hari ini ke endpoint riwayat.
12. Tidak menambah kalender/libur, evaluasi terlambat, Alpa otomatis, pembatasan jam, perubahan absensi pegawai, perubahan CRUD jadwal, atau perubahan kontrak penyimpanan presensi.

## Peta source awal yang perlu diverifikasi

| Lokasi | Peran dan perhatian |
| --- | --- |
| `Backend/prisma/schema.prisma` | `JenisAbsensiUmum` memiliki relasi `jadwalAbsensiUmum`. `JadwalAbsensiUmum` masih menyimpan satu baris per hari dan terhubung ke `JadwalAbsensiUmumGroup`. |
| `Backend/src/sekolah/jadwal_absensi_umum/` | CRUD mengelompokkan beberapa baris hari menjadi satu jadwal logis. Jangan mengubah struktur tersebut. |
| `Backend/src/mobile/absensi/mobile-student-attendance.service.ts` | `getScanOptions` saat ini mengambil semua jenis aktif. `scanGeneralAttendance` memvalidasi jenis aktif tetapi belum memeriksa jadwal hari. |
| `Backend/src/mobile/absensi/attendance-support.ts` | `getAttendanceDateContext` menentukan tanggal dan hari sekolah. |
| `Backend/src/sekolah/common/time/school-timezone.ts` | Helper timezone dan weekday. Periksa indeks Minggu sebelum menyamakannya dengan hari jadwal. |
| `Backend/src/mobile/absensi/mobile-student-attendance.controller.ts` | GET `mobile/:uuid/absensi-siswa/opsi` dan POST `mobile/:uuid/absensi-siswa/scan`. Pakai endpoint ini. |
| `Backend/src/mobile/absensi/dto/attendance-query.dto.ts` | Kontrak pilihan kategori, tanggal, tahun ajaran, dan ID jenis saat scan. |
| `Backend/src/mobile/absensi/mobile-student-attendance*.spec.ts` dan `mobile-attendance.http.spec.ts` | Tes service, integrasi, serta kontrak/otorisasi yang perlu diperiksa. |
| `Mobile/lib/features/attendance/data/` dan `models/attendance_models.dart` | Pemanggil API dan parsing opsi. Kontrak tidak perlu ditambah hanya untuk filter hari. |
| `Mobile/lib/features/attendance/presentation/student_attendance_controller.dart` | Pemilihan jenis, antrean scan, refresh tanggal, lifecycle, dan pengabaian respons lama sudah tersedia. Perlu dipertahankan. |
| `Mobile/lib/features/attendance/presentation/student_attendance_pages.dart` | Pesan kosong saat ini menyebut belum ada jenis aktif; perlu mengikuti makna baru yaitu tidak ada jadwal hari ini. |
| `Mobile/test/student_attendance_controller_test.dart`, `student_attendance_page_test.dart`, `attendance_api_test.dart` | Bukti perilaku Mobile dan kompatibilitas API. |

Catatan: source dapat berubah sejak dokumen dibuat. Verifikasi keadaan terbaru; jangan menganggap fixture atau isi database sama dengan contoh dokumen.

## Langkah 1 - Telusuri alur dan tetapkan invariant

1. Baca instruksi repository yang berlaku, status Git, dan diff file sasaran.
2. Telusuri GET opsi → pemilihan jenis → kamera/antrean QR → POST scan → transaksi → presensi tersimpan. Telusuri juga refresh opsi ketika tanggal berubah dan setelah respons konflik.
3. Baca model, relasi tenant, constraint presensi, dan implementasi multiple hari issue 055. Pastikan query membaca baris hari yang sebenarnya, bukan menganggap grup memiliki kolom array hari.
4. Catat mapping: jadwal memakai Senin=1 sampai Minggu=7. Helper weekday dapat memakai Minggu=0; konversi eksplisit yang diperlukan adalah `weekdayIndex === 0 ? 7 : weekdayIndex`. Verifikasi helper terbaru dan jangan memakai `scheduleDay` string sebagai integer.
5. Identifikasi mekanisme transaksi/locking scan dan mutasi jadwal. Jangan melemahkan proteksi existing atau memperkenalkan urutan lock yang berisiko deadlock.

Hasil langkah ini: jelas sumber tanggal, aturan kelayakan jenis, titik validasi sebelum penulisan, dan bagian Mobile yang sudah menangani refresh sehingga tidak perlu diduplikasi.

## Langkah 2 - Filter opsi di Backend

1. Di `getScanOptions`, gunakan konteks tanggal sekolah existing dan hari angka yang sesuai jadwal.
2. Perluas query jenis existing dengan keberadaan relasi jadwal yang cocok, misalnya relasi `jadwalAbsensiUmum: { some: { sekolah_id, day_of_week, is_active: true } }`, disertai filter sekolah dan `is_active` pada jenis. Sesuaikan nama dengan Prisma terkini.
3. Utamakan query dari jenis agar beberapa jadwal cocok tidak menghasilkan jenis duplikat. Pertahankan urutan nama/ID, field respons, kategori, serta opsi mata pelajaran.
4. Jangan melakukan N+1 query, mengambil seluruh halaman daftar CRUD untuk difilter di Mobile, atau menyediakan fallback semua jenis aktif saat jadwal kosong.
5. Pastikan hasil kosong adalah keadaan normal, bukan error server.

## Langkah 3 - Validasi ulang di transaksi scan

1. Gunakan tanggal sekolah dari alur `scanStudent` existing. Pertahankan penolakan tanggal dan tahun ajaran yang sudah berubah.
2. Dalam transaksi `scanGeneralAttendance`, sebelum penulisan presensi, pastikan ada jadwal aktif milik sekolah dan jenis yang diminta pada hari sekolah saat ini. Gunakan aturan kelayakan yang sama dengan GET opsi; konsolidasikan ekspresi kecil bila itu mencegah perbedaan aturan tanpa membuat service baru.
3. Pertahankan respons existing untuk jenis tidak ditemukan/nonaktif. Untuk jenis aktif tanpa jadwal yang memenuhi syarat, gunakan konflik 409 dengan pesan jelas, misalnya: “Jadwal absensi umum tidak tersedia hari ini atau sudah berubah. Muat ulang pilihan absensi.”
4. Jadikan pemeriksaan ini bagian transaksi, bukan hanya pemeriksaan sebelum transaksi atau kepercayaan pada opsi klien. Ikuti mekanisme lock existing bila perlu agar scan dan mutasi jadwal mempunyai urutan hasil yang konsisten. Perubahan jadwal yang sudah selesai sebelum validasi wajib terlihat dan menyebabkan penolakan; jangan menjanjikan pembatalan scan yang sudah sah ketika berjalan bersamaan.
5. Jangan menangkap kegagalan database lalu memperbolehkan scan. Jika pemeriksaan gagal, tidak boleh ada presensi baru.
6. Pertahankan pemeriksaan siswa aktif/sekolah/tahun ajaran, pencatatan petugas, snapshot kelas, transaksi, dan penanganan duplikat. Scan berulang yang masih memenuhi syarat tetap mengembalikan hasil existing, tanpa membuat record tambahan.

## Langkah 4 - Selaraskan Mobile

1. Mobile menggunakan `general_types` hasil Backend sebagai daftar pilihan. Tidak perlu menghitung jadwal berdasarkan jam/hari perangkat atau mengambil endpoint administrator.
2. Ganti pesan kosong menjadi “Tidak ada jadwal absensi umum hari ini.” Boleh tambahkan petunjuk singkat agar admin memeriksa Jadwal Absensi Umum; jangan hanya menyuruh menambah Jenis Absensi Umum.
3. Pastikan tidak bisa membuka/melanjutkan scan umum tanpa pilihan valid. Kategori mata pelajaran tetap bekerja saat daftar umum kosong.
4. Pertahankan pilihan saat refresh hanya jika ID masih ada dan tanggal/konteks masih valid. Bila jenis hilang, kosongkan pilihan serta hentikan scan dan antrean yang menggunakan konteks lama. Gunakan generation guard dan mekanisme existing.
5. Periksa penanganan 409 existing. Konflik jadwal harus memberi pesan dan memuat ulang opsi, tanpa otomatis mengirim ulang QR dengan jenis pengganti. Jangan memicu loop refresh atau menghapus penanganan konflik lain.
6. Pertahankan refresh pergantian hari dan lifecycle aplikasi. Respons opsi/scan lama tidak boleh mengaktifkan kembali pilihan yang sudah invalid.
7. Jangan mengubah label/isi riwayat maupun UI absensi pegawai.

## Langkah 5 - Pengujian dan analisis sebelum audit final

Perluas suite existing; perbarui fixture yang sebelumnya mengasumsikan semua jenis aktif dapat dipakai. Jangan membuat tes yang hanya mengulang kode tanpa membuktikan perilaku.

| Skenario | Hasil wajib |
| --- | --- |
| Jadwal Senin–Kamis, tanggal Rabu | Jenis muncul dan scan valid. |
| Jadwal Senin–Kamis, tanggal Jumat | Jenis tidak muncul; scan langsung ditolak tanpa penulisan. |
| Minggu=7 dan Senin=1 | Mapping kedua batas benar; tidak tertukar dengan Minggu=0. |
| Jenis aktif tanpa jadwal | Opsi kosong untuk jenis itu dan scan ditolak. |
| Hanya jadwal nonaktif / jenis nonaktif | Tidak muncul dan scan ditolak sesuai error yang tepat. |
| Beberapa jadwal aktif jenis sama hari ini | Satu pilihan jenis; satu presensi menurut identitas existing. |
| Satu jadwal nonaktif dan satu aktif cocok | Jenis tetap tersedia. |
| Jadwal/jenis dari sekolah lain | Tidak memengaruhi opsi dan tidak dapat dipakai scan. |
| UTC/perangkat berbeda tanggal dari sekolah | Filter dan validasi mengikuti timezone sekolah. Sertakan kasus sekitar tengah malam. |
| Hari cocok tetapi jam di luar sesi | Tetap tersedia dan diterima jika syarat lain valid; issue ini tidak membatasi jam. |
| Jadwal dinonaktifkan/dihapus/harinya diubah setelah opsi dimuat | Scan berikutnya ditolak; Mobile menyegarkan opsi dan membuang pilihan invalid. |
| Tidak ada jadwal umum, ada jadwal mata pelajaran | Pesan kosong benar; mata pelajaran tetap dapat dipakai. |
| Refresh menghapus jenis terpilih / pergantian hari | Scan dihentikan, pilihan invalid hilang, respons lama tidak memulihkannya. |
| Scan ulang valid / siswa invalid / periode invalid | Perlindungan existing tetap berlaku dan duplikat tidak bertambah. |
| Riwayat sebelum perubahan jadwal | Tetap terbaca; tidak difilter dengan jadwal hari ini. |

1. Jalankan tes Backend terarah melalui Jest dengan pola file relevan dan `--runInBand`. Jalankan pemeriksaan TypeScript menggunakan executable lokal dengan `--noEmit`, tanpa `nest build`.
2. Pastikan paling sedikit satu tes query dengan database uji terisolasi membuktikan filter hari/status/tenant yang sebenarnya, bukan hanya mock yang selalu mengembalikan data sesuai harapan. Gunakan harness integrasi existing bila tersedia. Jangan menghubungkan tes ke database nyata; bila lingkungan uji tidak tersedia, catat bagian yang belum terbukti.
3. Jalankan tes Mobile terarah untuk controller, page, dan API bila terdampak, kemudian `flutter analyze`. Tambahkan tes respons terlambat/konflik hanya pada jalur yang perlu dibuktikan atau diubah.
4. Perbaiki kegagalan yang disebabkan perubahan. Jangan memperluas pekerjaan untuk seluruh masalah lama; catat error lama yang membatasi hasil.
5. Pemeriksaan ini bukan build final. Jangan menjalankan build pada langkah ini.

## Langkah 6 - Tepat tiga putaran audit dan perbaikan langsung

Lakukan audit berurutan setelah implementasi awal. Setiap audit wajib meninjau seluruh keputusan perilaku dan checklist penerimaan; fokus di bawah membantu kedalaman pemeriksaan, bukan membatasi cakupan audit.

1. **Audit 1/3:** periksa alur fungsional ujung ke ujung, filter multiple hari, mapping Minggu, jenis duplikat, dan keadaan kosong. Langsung implementasikan bagian tertinggal dan uji perbaikannya.
2. **Audit 2/3:** periksa batas tenant, validasi transaksi scan, perubahan jadwal setelah opsi, timezone/pergantian hari, serta pilihan dan respons kedaluwarsa. Langsung perbaiki temuan dan verifikasi bagian terdampak.
3. **Audit 3/3:** periksa kembali seluruh issue dan diff akhir; pastikan regresi riwayat, mata pelajaran, pegawai, idempotensi, dan kontrak API terjaga. Selesaikan pekerjaan tersisa dan perbarui bukti sebelum build.

Catat tiap audit: bagian diperiksa, temuan, tindakan perbaikan, dan hasil verifikasi. Jika tidak ada temuan, tulis demikian dengan bukti pemeriksaan. Perbaikan tidak mengulang nomor audit dari awal. Jangan menjalankan build pada salah satu audit. Jangan mengulang seluruh tes tiga kali tanpa alasan.

## Langkah 7 - Satu build final dan laporan

1. Setelah ketiga audit selesai, periksa prasyarat Android/Flutter dan konfigurasi build yang dijelaskan pada `Mobile/README.md`. Jangan mencetak rahasia. Gunakan konfigurasi lokal yang valid bila tersedia; jika belum ada, gunakan konfigurasi demo nonrahasia sesuai README. Jangan menimpa konfigurasi pengguna.
2. Jalankan **satu kali saja** dari direktori `Mobile`: `flutter build apk --debug --dart-define-from-file=config/local-device.json` bila file itu tersedia dan valid. Jika memakai konfigurasi demo, tetapkan argumen demo sesuai README sebelum satu percobaan dimulai; jangan mencoba beberapa perintah build.
3. Catat perintah, hasil, dan lokasi APK jika berhasil. Build gagal tetap dicatat 1/1 dan tidak diulang. Jika prasyarat tidak tersedia sehingga perintah tidak bisa dijalankan, catat build belum terverifikasi; jangan klaim berhasil atau tandai issue selesai penuh.
4. Perbarui status, checklist, audit 3/3, tes/analisis, serta build 0/1 atau 1/1 berdasarkan hasil sebenarnya. Jangan menandai selesai penuh bila ada perilaku wajib atau pembuktian wajib yang belum selesai.
5. Laporan akhir singkat: perilaku yang berubah, file utama, bukti pengujian, hasil tiga audit, hasil satu build, serta batasan nyata. Jangan hanya memberikan rencana atau menawarkan mengerjakan temuan yang sebenarnya masih dapat diselesaikan.

## Checklist penerimaan

- [x] GET opsi hanya memuat jenis aktif dengan jadwal aktif milik sekolah pada hari sekolah saat ini.
- [x] Multiple hari, Minggu=7, dan deduplikasi jenis bekerja benar.
- [x] Jenis tanpa jadwal yang sesuai ditolak saat scan meskipun dikirim langsung dari klien.
- [x] Validasi ulang terjadi dalam transaksi sebelum penulisan; error tidak menghasilkan presensi baru.
- [x] Jadwal berubah setelah opsi dimuat ditangani dengan konflik dan refresh Mobile.
- [x] Pesan kosong akurat, pilihan kedaluwarsa dibersihkan, dan scan umum tanpa pilihan valid tidak dimulai.
- [x] Mata pelajaran tetap tersedia ketika daftar umum kosong; riwayat dan pegawai tidak berubah.
- [x] Tidak ada pembatasan jam, fitur per sesi, migrasi, atau perubahan identitas duplikat presensi.
- [x] Tes terarah, bukti query database terisolasi, dan analisis selesai atau keterbatasannya dicatat secara eksplisit.
- [x] Tepat tiga audit selesai dan semua temuan yang dapat ditangani sudah diperbaiki.
- [x] Hanya satu percobaan build aplikasi di akhir; tidak ada build per putaran audit.
- [x] Perubahan lokal pengguna dipertahankan; tidak ada commit/push/deploy atau perubahan data nyata.

## Hasil implementasi dan verifikasi

Perilaku yang berubah:

- Backend menentukan hari jadwal dari tanggal sekolah pada zona waktu sekolah.
  Indeks helper Minggu=0 dikonversi eksplisit menjadi `day_of_week=7`.
- Opsi umum memakai query dari `JenisAbsensiUmum` dengan syarat jenis aktif,
  sekolah sesi, dan relasi jadwal aktif pada hari tersebut. Beberapa jadwal
  yang cocok tetap menghasilkan satu jenis.
- Scan umum mengulang pemeriksaan jadwal di dalam transaksi setelah lock jenis,
  sebelum lookup siswa dan penulisan presensi. Jenis aktif tanpa jadwal hari
  ini menghasilkan konflik 409.
- Mobile menampilkan pesan jadwal hari ini, menghentikan scanner/antrean,
  membersihkan pilihan yang hilang, mempertahankan pesan konflik, dan memuat
  ulang opsi tanpa mengirim QR ulang.

File utama:

- `Backend/src/mobile/absensi/mobile-student-attendance.service.ts`
- `Backend/src/mobile/absensi/mobile-student-attendance.service.spec.ts`
- `Backend/test/jadwal-absensi-umum.postgres.integration-spec.ts`
- `Mobile/lib/features/attendance/presentation/student_attendance_controller.dart`
- `Mobile/lib/features/attendance/presentation/student_attendance_pages.dart`
- `Mobile/test/student_attendance_controller_test.dart`
- `Mobile/test/student_attendance_page_test.dart`

| Bukti | Hasil |
| --- | --- |
| Tes Backend terarah | `npx.cmd jest src/mobile/absensi/mobile-student-attendance.service.spec.ts src/mobile/absensi/mobile-attendance.http.spec.ts --runInBand`: 2 suite, 47/47 tes lulus. |
| Tes Mobile terarah | `flutter test --no-pub test/student_attendance_controller_test.dart test/student_attendance_page_test.dart test/attendance_api_test.dart`: 36/36 tes lulus. |
| Analisis Mobile | `flutter analyze --no-pub`: tidak ada issue. |
| TypeScript | `npx.cmd tsc --noEmit` masih gagal karena error lama di modul administrator, PPDB, agenda, SPP, waktu kerja, activity logger, dan integration test lain; tidak ada error pada file Issue 057. |
| Query PostgreSQL | Integration test tenant/hari/status dan fixture scan telah diperbaiki sesuai tinjauan: data filter dibersihkan per-tes melalui `finally`, sedangkan fixture scan memiliki jadwal aktif Sabtu-Minggu dan cleanup relasi yang benar. Kedua spec berhasil dikompilasi, tetapi belum dijalankan karena `DATABASE_URL_INTEGRATION` dan `MOBILE_ATTENDANCE_INTEGRATION_DATABASE_URL` tidak tersedia serta pengujian pada Docker lokal dilarang. Bukti query database nyata tetap pending. |
| Build final | `flutter build apk --debug --dart-define-from-file=config/local-device.json`: satu percobaan `0/1 -> 1/1`, exit code 0, Gradle selesai 105,6 detik. Artefak `Mobile/build/app/outputs/flutter-apk/app-debug.apk`, 231258221 byte, SHA-256 `9F772F05F87578217D257769CEFBB00884B6E3D17D89B5A4899A63F05AD34F3B`. |

### Catatan tiga audit

| Audit | Bagian diperiksa dan temuan | Tindakan dan verifikasi |
| --- | --- | --- |
| 1/3 | Alur opsi sampai scan, multiple hari, deduplikasi, Minggu=7, keadaan kosong, dan mata pelajaran saat umum kosong. Bukti refresh yang menghapus pilihan dan regresi mata pelajaran belum eksplisit. | Menambahkan tes controller refresh/pembersihan pilihan, tes page mata pelajaran saat umum kosong, dan tes Backend opsi mata pelajaran tanpa jadwal umum. Tes Backend 27/27 dan tes controller/page terkait lulus. |
| 2/3 | Tenant, validasi transaksi, perubahan jadwal setelah opsi, timezone/pergantian hari, konflik, antrean, dan generasi respons. | Tidak ada celah kode baru. Pemeriksaan query/schedule berada di transaksi sebelum lookup/write; konflik membersihkan antrean/pilihan, menahan pesan, dan memuat ulang tanpa scan ulang. Bukti database nyata tertahan oleh larangan Docker lokal. |
| 3/3 | Diff akhir, riwayat, mata pelajaran, absensi pegawai, migrasi, idempotensi, dan kontrak API. | Tidak ada temuan regresi. Tidak ada perubahan Prisma/migrasi, CRUD jadwal, riwayat, atau backend absensi pegawai. Seluruh tes terarah final dan `flutter analyze` lulus sebelum build. |

### Tindak lanjut review integration test

- Tes filter mobile di `jadwal-absensi-umum.postgres.integration-spec.ts`
  sekarang membuat grup, jadwal, dan jenis nonaktif dalam `try/finally` lokal.
  Semua record dibersihkan sebelum tes snapshot berikutnya berjalan, sehingga
  jumlah grup asli tetap 6 dan tidak lagi bergantung pada `afterAll`.
- Fixture `mobile-student-attendance.integration.spec.ts` sekarang membuat
  satu grup `JadwalAbsensiUmum` dengan baris aktif hari Sabtu (`6`) dan Minggu
  (`7`) untuk jenis Apel Pagi. Cleanup menghapus presensi, jadwal, grup, lalu
  jenis pada urutan yang memenuhi foreign key.
- Kompilasi Jest dan ESLint untuk kedua spec lulus. Jest mendeteksi 9 tes
  jadwal serta 8 tes scan siswa, tetapi keduanya berstatus `skipped` karena
  database uji terisolasi tidak tersedia; tidak ada tes yang dijalankan
  melalui Docker lokal.
