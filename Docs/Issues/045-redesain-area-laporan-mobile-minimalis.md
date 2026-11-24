# Issue 045 - Redesain Area Laporan Mobile yang Minimalis dan Mudah Digunakan

## Status dan tujuan

`SELESAI` — Issue dibuat pada 24 November 2026 dari diskusi desain laporan Mobile App. Pembuatan issue ini tidak mengizinkan implementasi saat itu juga; AI pelaksana mulai bekerja ketika pengguna memintanya menjalankan issue ini.

Tujuan: menyederhanakan halaman Laporan menjadi **Ringkasan · Siswa · Pegawai**, dengan informasi yang mudah dipindai, detail bertahap, dan palet warna existing. Data, akses kepala sekolah, dan makna perhitungan harus tetap benar.

Dokumen ini menetapkan keputusan desain rutin agar pelaksana tidak perlu menanyakan ulang pilihan tab, warna, atau susunan konten. Referensi diskusi bersifat konsep, bukan data produksi.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Workspace mungkin sudah berisi perubahan pengguna, termasuk hasil issue 044. Pertahankan semuanya; jangan reset, restore massal, menghapus artefak, atau menimpa perubahan di luar scope.
2. **Langsung kerjakan sampai tuntas dan jangan terlalu banyak bertanya.** Gunakan keputusan dalam issue serta pola existing untuk keputusan teknis rutin. Bertanya hanya jika ada keputusan material keamanan, data, biaya, kontrak publik, atau tindakan sulit dibatalkan yang belum diizinkan. Jika referensi visual tidak ada, lanjutkan berdasarkan spesifikasi teks di sini.
3. Telusuri aliran data dan perilaku sebelum mengedit. Reuse controller, repository, model, navigasi detail, dan widget yang sesuai. Jangan membuat dependency, endpoint, sistem tema, atau service baru untuk perubahan presentasi ini.
4. **Lakukan tepat TIGA putaran pengecekan terhadap SELURUH issue sebelum build.** Pada setiap putaran cocokkan langkah dan kriteria dengan source serta bukti. Jika ada yang belum dikerjakan atau belum benar, **langsung kerjakan**, lalu verifikasi bagian terdampak. Jangan sekadar mencatat kekurangan untuk pekerjaan berikutnya.
5. Tiga putaran adalah tiga audit berurutan, **bukan tiga kali build dan bukan tiga kali seluruh test suite**. Gunakan kembali bukti yang masih valid; ulang test hanya jika perubahan atau temuan baru memerlukannya.
6. **Build hanya SATU percobaan TOTAL dan hanya di AKHIR**, setelah implementasi, format, test terarah, analyze, dan tiga putaran selesai. Dari `Mobile`, targetnya `flutter build apk --debug`.
7. Sebelum itu jangan menjalankan build lain, `flutter run`, Gradle langsung, build release/Windows/iOS/appbundle, build Backend/Frontend, atau preview yang memicu build aplikasi. Jangan push untuk memicu build CI.
8. Catat penghitung build `0/1 -> 1/1`, perintah, exit code, dan hasil aktual. Jika build gagal, diagnosis dan perbaiki yang memungkinkan, lalu verifikasi dengan test/analyze. **Jangan build ulang tanpa instruksi baru pengguna.** Jika source berubah setelah build, jelaskan APK tidak mewakili source final.
9. Jangan commit, push, deploy, mengubah database/seed, atau mengubah kontrak API. Status dan bukti harus sesuai hasil sebenarnya. Jangan mencentang pekerjaan yang belum diverifikasi.

## Referensi dan batas scope

- Konsep diskusi: `output/design-discussion/laporan-mobile.html`, jika tersedia. Tab dan detail dapat dicoba. Semua nama, angka, waktu, kelas, dan identitas contoh di sana **dilarang di-hardcode ke aplikasi**.
- Spesifikasi issue ini mengutamakan kelengkapan fungsi existing. Konsep HTML hanya membantu arah visual, bukan acuan yang menghapus status, error handling, atau aksesibilitas.
- Issue terkait: 037 (laporan kepala sekolah), 044 (proporsi header laporan), dan 029 (tab serta refresh konten).
- Scope implementasi: area Laporan mobile dan test terkait. Penyesuaian shell hanya jika diperlukan untuk header Laporan. Pertahankan perilaku tujuan Absensi Pegawai, Absensi Siswa, Akun, dan bottom navigation.
- Tidak menambah filter rentang tanggal, grafik tren, ekspor, pencarian, persentase sekolah, atau fitur baru yang memerlukan data tambahan.

## Peta source untuk memulai

| Lokasi | Tanggung jawab |
| --- | --- |
| `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart` | Header, avatar, bottom navigation, akses laporan, pembuatan/disposal controller, serta lifecycle tujuan. |
| `Mobile/lib/features/reports/presentation/reports_page.dart` | Metadata sekolah, ringkasan, siswa, pegawai, perhatian, filter, loading/error, dan navigasi detail. Pemilik utama perubahan desain. |
| `Mobile/lib/features/reports/presentation/reports_controller.dart` | Data laporan, refresh, pilihan kelas/jadwal, penolakan akses, proteksi respons usang, resume, dan pergantian hari. |
| `Mobile/lib/features/reports/presentation/report_details_page.dart` | Daftar rincian berdasarkan status, konteks, pagination, empty/error, dan penanganan forbidden. |
| `Mobile/lib/features/reports/models/report_models.dart` | Kontrak data yang sudah tersedia; gunakan tanpa membuat angka pengganti. |
| `Mobile/lib/features/reports/data/` | API/repository existing; perubahan presentasi tidak membutuhkan perubahan di sini. |
| `Mobile/test/dashboard_screen_test.dart`, `report_details_page_test.dart`, `reports_controller_test.dart`, `reports_api_test.dart`, `test_helpers.dart` | Titik awal fixture dan bukti regresi. Cek source terbaru sebelum memperbarui assertion. |

Nama widget privat di bawah merujuk source saat issue dibuat. Jika source berubah, cari pemilik perilaku yang setara, bukan memaksakan nama lama.

## Keputusan desain

### Palet dan tampilan

| Peran | Warna existing |
| --- | --- |
| Hijau utama, judul, aksi utama | `#173F36` |
| Emas, aksen seperlunya | `#E9B824` |
| Latar halaman krem | `#F7F4ED` |
| Permukaan kartu | `#FFFFFF` |
| Permukaan hijau lembut | `#E8EFEC` |
| Garis pembatas | `#E6E0D2` |
| Teks sekunder | `#5B6B66` |

Gunakan warna status existing hanya ketika makna status memerlukannya. Jangan memakai emas untuk teks kecil di atas putih, atau merah untuk data yang masih menunggu pengisian. Status selalu memiliki label, bukan dibedakan dengan warna saja.

- Header atas hijau dengan sapaan, satu judul **Laporan**, dan foto profil. Pertahankan hasil issue 044: avatar 48 logical pixel, perataan tengah, serta ruang bawah sekitar 18.
- Di bawah header, tampilkan identitas sekolah pada latar krem tanpa kartu hijau besar kedua. Metadata memiliki hierarki yang tenang dan tetap terbaca.
- Konten horizontal memakai padding 20, boleh 16 pada layar sempit. Jarak antarbagian sekitar 16–24, dalam kelompok 8–12. Hindari tumpukan kartu di dalam kartu dan bayangan berlebihan.
- Gunakan tipografi existing. Target judul bagian 16–18, teks utama 14–16, metadata 12–13, angka utama 24–28. Hormati text scaling; jangan mengecilkan seluruh halaman untuk mencegah overflow.
- Kontrol interaktif mempunyai target sentuh minimal 48 logical pixel. Radius sekitar 12 pada kontrol dan 16–20 pada kartu. Jangan membuat tinggi tetap yang memotong konten.

### Susunan akhir

```text
Header hijau: sapaan + Laporan + foto
Identitas sekolah
Hari/tanggal · tahun ajaran jika tersedia
Waktu pembaruan sesuai data server
[ Ringkasan | Siswa | Pegawai ]
Konten tab aktif
Bottom navigation existing
```

Ketiga tab adalah subbagian Laporan, bukan tujuan baru di bottom navigation. Metadata, tab, serta status pembaruan/error tetap tersedia pada semua tab. Judul halaman tidak diulang pada kartu sekolah.

## Langkah implementasi berurutan

### 1. Telusuri perilaku dan tetapkan batas perubahan

- [x] Baca source pada peta di atas serta issue 044. Catat kondisi workspace sebelum mengedit.
- [x] Telusuri: buka Laporan -> controller memuat summary -> pilih kelas/jadwal -> buka detail -> kembali -> refresh -> keluar atau akses dicabut.
- [x] Identifikasi key, teks, fixture, dan assertion existing. Pertahankan key jika masih mewakili elemen yang sama; ubah test yang memang bergantung pada desain lama tanpa menghilangkan bukti perilaku.
- [x] Catat invariant: data sekolah aktif saja, tanpa total lintas jadwal siswa, tanpa hitungan terlambat ganda, tanpa menganggap unavailable sebagai nol, serta tidak membocorkan data setelah forbidden.

### 2. Buat struktur tab dan state presentasi

- [x] Default saat halaman Laporan pertama dibuat: **Ringkasan**. Gunakan state lokal halaman atau pola tab Flutter existing yang paling sederhana; jangan simpan pilihan tab ke API atau controller data.
- [x] Gunakan satu instance `ReportsController` existing untuk semua tab. Pergantian tab tidak membuat controller/repository baru dan tidak memanggil load/refresh hanya karena pengguna berpindah tab.
- [x] Pertahankan tab aktif selama refresh, pemilihan konteks, dan perjalanan ke detail lalu kembali. Jika shell membuang halaman saat keluar dari tujuan Laporan, ikuti lifecycle existing; tidak perlu persistensi lintas sesi.
- [x] Bangun isi tab aktif dari objek report terbaru; hindari menyimpan salinan report dalam state widget yang bisa basi.
- [x] Sediakan scroll vertikal dan pull-to-refresh pada masing-masing konten tab, termasuk konten pendek/empty. Pastikan hanya satu pemilik scroll utama per tab dan tidak ada konflik nested scroll.
- [x] Saat refresh, metadata, header, dan kontrol tab tetap terlihat. Filter konteks mengikuti aturan disabled saat refreshing existing. Jangan menampilkan spinner penuh menggantikan data yang masih bisa dipakai.
- [x] Pertahankan urutan baca dan semantics tab terpilih; nama tab harus terbaca screen reader dan label tidak terpotong pada font besar.

### 3. Ringkas metadata sekolah

- [x] Ubah `_ReportHeader` atau pemilik setara menjadi blok identitas ringkas pada latar krem; hilangkan latar hijau besar kedua dan judul/ikon Laporan yang berulang.
- [x] Nama sekolah, hari/tanggal, tahun ajaran bila tersedia, dan waktu pembaruan semuanya dari `ReportSummary`. Pertahankan label/zona waktu server; jangan memakai waktu perangkat sebagai pengganti.
- [x] Nama sekolah panjang dan metadata panjang dapat membungkus. Tahun ajaran null tidak meninggalkan teks null, pemisah menggantung, atau ruang kosong besar.
- [x] Jangan mengubah header tujuan lain. Pertahankan safe area, avatar, dan proteksi layout layar pendek dari issue 044.

### 4. Isi tab Ringkasan

- [x] Tampilkan ringkasan siswa aktif, pegawai aktif, dan kelas dari `report.totals`; label kelas mengikuti `classesLabel` server.
- [x] Sajikan dalam satu kelompok tiga kolom bila muat, dengan angka dominan dan label tenang. Pada layar sempit/font besar, susun ulang agar terbaca tanpa horizontal scroll; jangan memaksakan tiga kolom.
- [x] Tampilkan bagian **Perlu diperiksa** berisi jumlah kelas belum lengkap dan pegawai belum presensi dari `report.attention`. Pertahankan makna `attentionLabel` dan `obligationAvailable` existing.
- [x] Detail perhatian dapat dibuka/tutup. Jumlah menggunakan field total server, bukan panjang daftar preview. Jangan mengklaim daftar preview sebagai seluruh data jika server hanya mengirim sebagian.
- [x] Ketukan kelas perhatian mengaktifkan tab Siswa lalu memanggil `selectContext` dengan ID kelas dan jadwal item itu. Jangan hanya mengubah tab tanpa memilih konteks.
- [x] Nama pegawai perhatian boleh tetap noninteraktif seperti existing. Jangan memberikan chevron/efek tombol tanpa aksi nyata.
- [x] Jika semua lengkap dan kewajiban hadir tersedia, tampilkan pesan netral yang sesuai. Jika kewajiban belum dapat ditentukan, tampilkan alasan unavailable, bukan pesan bahwa semua sudah hadir.
- [x] Tambahkan dua baris akses cepat **Siswa** dan **Pegawai**. Tombol Lihat hanya memindahkan tab lokal. Untuk siswa gunakan penjelasan bahwa data berdasarkan kelas/jadwal, bukan total hadir sekolah.
- [x] Ringkasan pegawai boleh menampilkan `present` dari `employeeTotal` jika data tersedia; jika tidak, tampilkan keterangan unavailable. Jangan membuat persentase atau angka ilustrasi.

### 5. Isi tab Siswa

- [x] Pindahkan fungsi `_StudentSection` existing ke tab Siswa dengan judul **Kehadiran siswa** dan keterangan singkat **Berdasarkan mata pelajaran hari ini**.
- [x] Pertahankan filter kelas dan jadwal, sumber opsi, ID, pemilihan jadwal awal saat kelas berubah, serta disabled state existing. Label yang disingkat tetap dapat dipahami/dilihat lengkap melalui detail konteks.
- [x] Tampilkan kelas/jadwal aktif secara jelas. Jika menampilkan jumlah siswa konteks, gunakan field valid yang tersedia; jangan mengambil total siswa sekolah sebagai total kelas.
- [x] Pertahankan kelima status dan aksi: Hadir, Sakit, Izin, Alpa (`ALPHA`), Belum diabsen. Grid dua kolom bila muat, satu kolom bila perlu; seluruh kartu status tetap dapat membuka detail existing.
- [x] Detail memakai class ID, schedule ID, status, label, dan callback forbidden yang benar. Angka nol yang valid tetap nol dan tetap mengikuti perilaku navigasi existing.
- [x] Sediakan **Rekap per kelas** yang dapat dibuka/tutup. Jelaskan singkat bahwa tiap kelas menggunakan jadwal paling awal hari ini. Ketuk kelas memilih konteks kelas/jadwal itu; kelas tanpa jadwal tidak diberi aksi palsu.
- [x] Pertahankan informasi kehadiran harian umum secara terpisah. Jika belum tersedia, tampilkan pemberitahuan ringkas, bukan angka nol.
- [x] Pertahankan empty/unavailable untuk sekolah tanpa kelas, kelas tanpa jadwal, atau counts yang belum tersedia. Jangan crash saat field pilihan null.
- [x] Jangan menjumlahkan angka per kelas dengan jadwal berbeda menjadi total hadir atau persentase sekolah. Penjelasan tambahan boleh masuk disclosure, tetapi batas makna angka harus tetap terlihat dekat hasil.

### 6. Isi tab Pegawai

- [x] Pindahkan fungsi `_EmployeeSection` existing ke tab Pegawai dengan judul dan tanggal yang ringkas.
- [x] Utamakan angka **Sudah masuk** dari `counts.present`. Jika menampilkan pembanding, gunakan `counts.employeeTotal` dengan label yang tidak menyiratkan semua pegawai wajib hadir.
- [x] Tampilkan bahwa terlambat merupakan bagian dari sudah masuk. Pertahankan status detail existing: `SUDAH_MASUK`, `TERLAMBAT`, `SAKIT`, `IZIN`, `BELUM_PRESENSI` beserta navigasinya.
- [x] Informasi tepat waktu boleh ditampilkan dari `counts.onTime`, tetapi jangan menghapus akses detail Sudah masuk. Jangan menghitung `present + late` sebagai jumlah masuk.
- [x] Pertahankan keterangan izin termasuk dinas luar dan informasi `notEvaluated` bila ada. Jangan memaksa yang belum dievaluasi menjadi tepat waktu/terlambat.
- [x] Belum presensi hanya mengikuti aturan kewajiban hadir existing. Jika `obligationAvailable == false`, tampilkan alasan dan nonaktifkan aksi yang memang tidak tersedia.
- [x] Pertahankan informasi hari libur, jadwal kerja, empty/error/unavailable sesuai data existing. Jangan mengganti label dinamis server dengan klaim ketidakhadiran tetap.
- [x] Daftar singkat pegawai boleh dibuat disclosure; untuk rincian lengkap gunakan halaman detail dan pagination existing, bukan mengambil data tambahan tanpa kebutuhan.

### 7. Pertahankan lifecycle, keamanan, dan halaman detail

- [x] Tetap gunakan loading awal, retry error awal, progress refresh, banner data sebelumnya/stale, dan retry refresh. Banner berlaku untuk semua tab; jangan menyembunyikannya dalam disclosure.
- [x] Pertahankan proteksi generation/request usang, reset pilihan saat tanggal sekolah berubah, refresh saat resume, timer pergantian hari, dan disposal existing. Jangan menambah timer/listener per tab.
- [x] Akses laporan tetap mengikuti `canViewReports` dan shell existing. Jika summary atau detail menerima forbidden, hentikan tampilan data lama di semua tab mengikuti alur `markForbidden`/shell existing.
- [x] Halaman detail tetap menerima konteks benar, punya loading/empty/retry/pagination, dan dapat kembali ke tab asal. Cukup selaraskan presentasinya bila perlu; jangan menulis ulang data flow.

### 8. Format dan verifikasi terarah tanpa build APK

- [x] Format hanya file Dart yang diubah dengan formatter Flutter/Dart yang tersedia.
- [x] Tambahkan/perbarui widget test untuk perubahan tab dan integrasi. Gunakan fixture existing; jangan mengunci angka ilustrasi konsep atau ukuran dekorasi yang tidak menentukan perilaku.
- [x] Jalankan test terarah yang mencakup skenario berikut; boleh dibagi ke suite existing atau file `Mobile/test/reports_page_test.dart` bila lebih jelas.

| Skenario | Bukti minimum |
| --- | --- |
| Struktur awal | Default Ringkasan, tiga tab, metadata asli, satu judul halaman, angka total benar. |
| Pindah tab | Siswa/Pegawai tampil sesuai pilihan; pergantian tab saja tidak menambah request summary. |
| Refresh | Tab tetap aktif, data terbaru tampil, filter benar, progress dan stale/error terlihat. |
| Konteks | Ubah kelas/jadwal dan ketuk kelas perhatian/rekap memakai ID benar; tidak menampilkan hasil lama sebagai konteks baru. |
| Detail | Ketukan status siswa/pegawai membuka detail benar, kembali mempertahankan tab, pagination existing tidak rusak. |
| Unavailable | Tidak ada kelas/jadwal, counts null, umum belum tersedia, kewajiban belum diketahui, libur, dan data nol ditangani sesuai maknanya. |
| Perhatian | Nol valid berbeda dari unavailable; total server tidak diganti panjang preview; disclosure berfungsi. |
| Keamanan | Akses dicabut menghapus data lama; laporan tidak terlihat bagi pengguna tanpa izin; respons usang tidak menimpa konteks terbaru. |
| Layout | Lebar 320, 390, 600 dengan text scale 1.0 dan 1.5; nama sekolah/label panjang; layar pendek 320x480 dengan safe area atas/bawah 24. Tidak ada overflow/teks atau aksi penting terpotong. |
| Navigasi | Header dan tujuan Pegawai/Siswa/Akun serta bottom navigation tetap benar. |

- [x] Jalankan suite relevan dari direktori `Mobile`, misalnya `flutter test test/dashboard_screen_test.dart test/report_details_page_test.dart test/reports_controller_test.dart test/reports_api_test.dart`, ditambah test halaman laporan jika dibuat. Sesuaikan daftar hanya berdasarkan dampak aktual, dan catat alasan bila suatu suite tidak dijalankan.
- [x] Jalankan `flutter analyze`. Perbaiki masalah akibat perubahan ini. Bedakan kegagalan existing/lingkungan dengan bukti; jangan menyatakan lulus jika command gagal.
- [x] Test Flutter dan analyze adalah verifikasi pra-build yang diperbolehkan. Jangan menggunakan `flutter run` atau build APK untuk menggantikan pengujian layout.

## Tiga putaran pengecekan wajib — penghitung build tetap 0/1

Jalankan berurutan setelah implementasi awal dan verifikasi terarah. **Setiap putaran membaca ulang seluruh issue**, lalu berfokus pada aspek di tabel. Jika ditemukan kekurangan, langsung selesaikan dan perbarui bukti terdampak sebelum beralih ke putaran berikutnya. Jangan mengisi ketiga hasil berdasarkan satu kali review.

| Putaran | Tindakan | Bukti yang wajib dicatat |
| --- | --- | --- |
| 1 — Kelengkapan | Cocokkan semua langkah dan kriteria dengan source. Periksa susunan tab, metadata, seluruh status, filter, perhatian, serta detail. Kerjakan yang terlewat. | Temuan, file yang diperbaiki, test/review yang membuktikan hasil. Build `0/1`. |
| 2 — Perilaku dan layout | Baca ulang seluruh issue. Audit state tab/refresh, respons usang, forbidden, hari berganti, data kosong/unavailable, font besar/layar sempit, dan regresi navigasi. Langsung perbaiki temuan. | Skenario, hasil, perubahan, verifikasi terdampak. Build `0/1`. |
| 3 — Kesiapan final | Baca ulang seluruh issue dan diff final. Cocokkan checklist dengan bukti setelah perubahan terakhir; pastikan format, test, analyze, dan scope benar. Kerjakan sisa yang ditemukan. | Hasil akhir kriteria, bukti valid, keterbatasan nyata. Build `0/1`. |

Ini bukan perintah menjalankan seluruh test suite tiga kali. Jika perbaikan pada putaran akhir memengaruhi hasil sebelumnya, ulang hanya pemeriksaan yang terdampak hingga benar. Jangan menganggap jumlah putaran sebagai alasan meninggalkan bug yang diketahui. Hambatan nyata harus disebutkan spesifik dan tidak boleh dicentang selesai.

## Kriteria penerimaan

- [x] Area Laporan memakai tiga tab Ringkasan/Siswa/Pegawai dengan susunan sesuai issue; tidak ada judul Laporan atau kartu hijau besar kedua yang berulang.
- [x] Palet existing dipertahankan, teks terbaca, target sentuh memadai, dan tampilan minimalis tanpa dekorasi berlebihan.
- [x] Semua metadata serta angka dari data existing; tidak ada contoh mockup yang masuk kode produksi.
- [x] Perpindahan tab lokal tidak memuat ulang summary; tab aktif bertahan selama refresh dan perjalanan detail.
- [x] Seluruh status, filter, rekap, perhatian, dan navigasi detail existing tetap tersedia dengan konteks benar.
- [x] Tidak ada total lintas jadwal siswa, terlambat ganda, unavailable dianggap nol, atau label kewajiban hadir yang menyesatkan.
- [x] Loading/error/stale/retry, lifecycle controller, dan perlindungan forbidden tetap benar.
- [x] Layout aman pada matriks layar/font/safe area; tujuan navigasi lain tidak mengalami regresi.
- [x] Format, test terarah, dan analyze selesai dengan hasil aktual tercatat.
- [x] Tiga putaran audit selesai secara berurutan; setiap kekurangan langsung dikerjakan dan diverifikasi.
- [x] Tepat satu percobaan build akhir dilakukan, dengan hasil sebenarnya dilaporkan. Build gagal berarti hasil APK belum terverifikasi, bukan kriteria build berhasil yang otomatis dicentang.

## Build akhir — satu percobaan total

1. Pastikan tidak ada pekerjaan implementasi yang diketahui masih tertinggal, ketiga audit tercatat, dan bukti verifikasi sesuai source final. Jika verifikasi terhalang lingkungan, catat batasnya; jangan menyamarkan kegagalan.
2. Pastikan penghitung masih **`0/1`**. Dari direktori `Mobile`, jalankan **sekali saja**: `flutter build apk --debug`.
3. Catat penghitung **`1/1`**, perintah aktual, exit code, dan hasil. Jika berhasil, catat path APK aktual, biasanya `Mobile/build/app/outputs/flutter-apk/app-debug.apk`.
4. Jangan mengulang build jika gagal, timeout, atau artefaknya diragukan tanpa instruksi baru pengguna. Jangan beralih target build untuk menghindari batas satu percobaan.
5. Jika perlu memperbaiki source setelah percobaan build, gunakan test/analyze yang relevan. Nyatakan bahwa APK belum mewakili source final; jangan mengklaim paket final terverifikasi.
6. Verifikasi visual perangkat, bila tersedia, memakai APK hasil percobaan tunggal itu. Jangan memicu build tambahan demi screenshot. Jika tidak dilakukan, tulis jujur bahwa visual perangkat belum diperiksa.
7. Perbarui issue dan berikan laporan akhir singkat: perubahan, hasil tiga putaran, test/analyze, build `1/1`, lokasi APK bila berhasil, dan keterbatasan yang masih nyata. Jangan commit/push/deploy.

## Catatan pelaksanaan — diisi AI pelaksana

- Kondisi awal workspace dan source terkait: perubahan pengguna serta hasil Issue 044 dipertahankan. Implementasi hanya menyentuh area Laporan mobile, test terkait, dan dokumen issue ini.
- Perubahan implementasi: `ReportsPage` kini memiliki state lokal Ringkasan/Siswa/Pegawai, memakai controller yang sama, metadata sekolah krem tanpa kartu hijau kedua, tab responsif, ringkasan total/perhatian/quick access, tab siswa dan pegawai lengkap dengan disclosure serta status existing.
- Putaran 1 - temuan / perbaikan / bukti: struktur tab, metadata, status, filter, perhatian, detail, dan unavailable dicocokkan. Kondisi semua lengkap dan `notEvaluated` ditambahkan ke test; copy alasan kewajiban unavailable diperjelas. `reports_page_test.dart` lulus 11/11 pada tahap ini. Build 0/1.
- Putaran 2 - temuan / perbaikan / bukti: audit refresh/stale/forbidden/date-reset/layout menemukan counts siswa null masih memakai pesan jadwal tidak ada. Pesan dibedakan dan filter terkunci selama refresh turut diuji. `reports_page_test.dart` lulus 13/13. Build 0/1.
- Putaran 3 - temuan / perbaikan / bukti: issue dan diff final ditinjau ulang; tidak ada sisa implementasi material atau angka mockup. Format final tidak mengubah file. Test gabungan lulus 81 test dengan 18 test existing dilewati; analyze lulus. Build 0/1.
- Format: `dart format` untuk `reports_page.dart`, `dashboard_screen_test.dart`, `reports_page_test.dart`, dan `reports_controller_test.dart`; exit code 0.
- Test terarah - perintah / exit code / hasil: `flutter test test/dashboard_screen_test.dart test/reports_page_test.dart test/report_details_page_test.dart test/reports_controller_test.dart test/reports_api_test.dart`; exit code 0; 82 test lulus, 18 test existing dilewati. Satu test controller lama yang bergantung pada tanggal fixture diperbaiki menjadi tanggal sekolah hari ini agar deterministic.
- Analyze - perintah / exit code / hasil: `flutter analyze`; exit code 0; `No issues found!`.
- Penghitung build: **1/1** untuk build revisi; APK build sebelumnya telah digantikan.
- Build akhir - perintah / exit code / artefak: `C:\Flutter\bin\flutter.bat build apk --debug`; exit code 0; berhasil dalam 23,9 detik; `Mobile/build/app/outputs/flutter-apk/app-debug.apk`.
- Verifikasi visual perangkat: belum dilakukan.
- Risiko atau hambatan yang belum selesai: tidak ada hambatan fungsional yang diketahui; pemeriksaan visual pada perangkat fisik/emulator belum dilakukan.

## Laporan Penyelesaian Aktual Issue 045

- Halaman Laporan kini memakai **Ringkasan - Siswa - Pegawai** dengan default Ringkasan. Perpindahan tab hanya mengubah state lokal dan tidak menambah request summary.
- Identitas sekolah, tanggal, tahun ajaran, dan waktu pembaruan tetap berasal dari `ReportSummary`; kartu hijau besar dan judul Laporan berulang dihilangkan.
- Ringkasan menampilkan totals server, perhatian dengan total server/disclosure, quick access, serta unavailable yang tidak dianggap nol.
- Tab Siswa mempertahankan filter kelas/jadwal, konteks aktif, lima status detail, rekap kelas, kehadiran umum, dan makna angka per jadwal.
- Tab Pegawai menampilkan sudah masuk dari `present`, tepat waktu/terlambat tanpa penjumlahan ganda, lima status detail, `notEvaluated`, kewajiban hadir, libur, jadwal kerja, dan preview pegawai.
- Test baru mencakup pergantian tab, refresh, stale/error, quick access, perhatian, rekap, unavailable/counts null, kewajiban, detail/return, forbidden, layout 320/390/600, font 1.0/1.5, layar pendek, dan safe area.

Tidak ada perubahan endpoint, database/seed, izin, controller data, atau kontrak API dari pekerjaan Issue 045. Commit/push/deploy tidak dilakukan.

## Revisi Pasca-Pemeriksaan Pengguna

- Ringkasan kini hanya dapat menyatakan semua data lengkap jika jadwal siswa
  tersedia dan memiliki kelas. Jika jadwal/tahun ajaran tidak tersedia, alasan
  dari server ditampilkan dan jumlah kelas menggunakan tanda tidak tersedia.
- Label dan rincian kartu status dinaikkan dari 11/9,5 menjadi 12 logical pixel,
  sesuai target metadata 12-13 tanpa tinggi tetap atau pemaksaan teks.
- Putaran 1 revisi: logika kelengkapan dan copy unavailable diperiksa ulang.
- Putaran 2 revisi: skenario jadwal unavailable, matriks layout sempit/font besar,
  dan safe area diuji ulang.
- Putaran 3 revisi: diff final bersih, `reports_page_test.dart` lulus 14/14,
  suite relevan lulus 82 test dengan 18 test existing dilewati, dan
  `flutter analyze` menghasilkan `No issues found!`.
- Build revisi: `1/1`, exit code 0, 23,9 detik,
  `Mobile/build/app/outputs/flutter-apk/app-debug.apk`.
- Verifikasi visual perangkat/emulator tetap belum dilakukan.
