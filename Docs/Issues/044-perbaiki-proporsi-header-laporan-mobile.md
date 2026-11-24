# Issue 044 - Perbaiki Proporsi Header Laporan Mobile

## Status dan tujuan

`SELESAI` — Dokumen dibuat pada 24 November 2026 berdasarkan diskusi
dan screenshot pengguna. Pada tahap pembuatan issue ini, source aplikasi belum
diubah dan tidak ada test atau build yang dijalankan.

Rapikan dua area hijau pada halaman **Laporan** agar header atas memiliki ruang
yang cukup dan kartu informasi sekolah lebih ringkas. Judul halaman cukup satu
kali di header atas. Informasi sekolah, tanggal, tahun ajaran bila tersedia, dan
waktu pembaruan tetap terbaca serta berasal dari data existing.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short`
   sebelum mengedit. Pertahankan perubahan pengguna yang sudah ada. Jangan reset,
   restore massal, atau menghapus file/artefak lain.
2. **Langsung kerjakan langkah yang belum selesai sampai tuntas. Jangan terlalu
   banyak bertanya.** Keputusan desain rutin sudah ditentukan di bawah. Gunakan
   pola existing. Bertanya hanya jika ada keputusan material keamanan, data,
   biaya, kontrak publik, atau tindakan sulit dibatalkan yang belum diizinkan.
3. Telusuri perilaku dan batas layout sebelum mengedit. Reuse widget dan sumber
   data existing. Jangan membuat dependency, service, atau sistem tema baru.
4. **Lakukan tepat tiga putaran pengecekan issue sebelum build.** Pada setiap
   putaran baca kembali seluruh kriteria penerimaan, cocokkan dengan source dan
   bukti, lalu langsung kerjakan bagian yang masih kurang. Bukan tiga kali
   membaca tanpa memperbaiki, dan bukan tiga kali menjalankan semua perintah.
5. **Build hanya SATU percobaan TOTAL dan hanya di AKHIR**, sesudah implementasi,
   format, test terarah, analyze, dan ketiga putaran pengecekan selesai. Target:
   `flutter build apk --debug` dari direktori `Mobile`.
6. Sebelum titik itu jangan menjalankan build lain, `flutter run`, Gradle langsung,
   build Windows/iOS/appbundle/release, build Backend/Frontend, atau preview yang
   diam-diam melakukan build. Jangan push untuk memicu build CI.
7. Catat penghitung build `0/1 -> 1/1`, perintah, exit code, dan hasil aktual.
   Bila build gagal, diagnosis dan perbaiki yang dapat diperbaiki, lalu gunakan
   test/analyze untuk verifikasi. **Jangan build ulang tanpa instruksi baru
   pengguna.** Laporkan kegagalan dan bahwa APK belum terverifikasi. Jika source
   berubah setelah build, nyatakan APK tidak mewakili source final.
8. Jangan commit, push, deploy, mengubah database, atau mengubah API. Scope issue
   ini adalah layout mobile. Perbarui status dan bukti issue secara jujur.

## Masalah yang terlihat dan penyebab pada source awal

Screenshot awal menampilkan sapaan, judul Laporan, dan foto profil di header
atas. Foto hampir menyentuh lengkungan bawah. Di bawahnya ada kartu hijau besar
yang mengulang ikon dan judul Laporan, lalu nama sekolah, tanggal, dan pembaruan.
Dua hierarki judul tersebut membuat area awal terlalu dominan secara vertikal.

| Lokasi | Temuan awal / tanggung jawab |
| --- | --- |
| `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart` | `_DashboardHeader` menghitung safe area dan membatasi tinggi. Padding bawah konten bernilai 0. Cabang akun menambah ruang bawah, cabang absensi menambah tab dengan padding, tetapi cabang Laporan tidak menambah keduanya. Ini membuat bagian bawah header Laporan mepet. |
| File yang sama | `_AttendanceHeaderIdentity` dipakai bersama tujuan Pegawai, Siswa, dan Laporan. Row memakai `CrossAxisAlignment.start`; `MobileAvatar` berukuran 52 dengan bingkai padding 2. Perubahan khusus Laporan harus dibatasi pada tujuan Laporan. |
| `Mobile/lib/features/reports/presentation/reports_page.dart` | `_ReportHeader` memakai padding 20, radius 26, ikon 42, judul Laporan 24, kemudian nama sekolah dan metadata dalam beberapa baris. Ornamen berada di dalam Stack setelah padding sehingga pada gambar tampak terpotong seperti bidang bersudut. |
| `Mobile/test/dashboard_screen_test.dart` dan `Mobile/test/report_details_page_test.dart` | Titik awal mencari fixture, pengujian navigasi, dan laporan yang sudah ada. Cek source terbaru; jangan berasumsi seluruh coverage berada pada dua file ini. |

Issue terkait: 032 (header absensi), 037 (Laporan). Pertahankan perilaku keduanya.
Referensi asli: screenshot pengguna `C:\Users\ASUS Vivobook\Downloads\DSDS.jpeg`.
Jika file referensi tidak tersedia pada mesin pelaksana, deskripsi dan ukuran
dalam issue ini cukup untuk melanjutkan; jangan berhenti meminta screenshot.

## Langkah implementasi

### 1. Telusuri layout dan tetapkan batas perubahan

- [x] Baca `_DashboardHeader`, `_AttendanceHeaderIdentity`, `_ReportHeader`, dan
  parent layout yang menentukan `availableHeight` serta safe area.
- [x] Periksa penggunaan key dan teks header pada test existing sebelum mengubah
  struktur. Pertahankan key yang masih mewakili elemen yang sama.
- [x] Pastikan perubahan hanya untuk tujuan Laporan. Header Pegawai, Siswa,
  Akun, bottom navigation, akses kepala sekolah, dan lifecycle data tetap benar.

### 2. Rapikan header paling atas khusus Laporan

- [x] Pertahankan sapaan dan judul **Laporan** di sisi kiri, foto di kanan.
- [x] Gunakan avatar 48 logical pixel untuk Laporan. Perjelas bahwa ukuran ini
  untuk `MobileAvatar`; bingkai existing boleh menambah beberapa pixel.
- [x] Sejajarkan foto secara vertikal ke tengah kelompok sapaan dan judul.
  Pertahankan perilaku tujuan absensi lain dengan kondisi tujuan yang jelas.
- [x] Tambahkan ruang bawah konten 16–20 logical pixel, default 18. Jangan
  menggandakan safe area atas atau memasang tinggi tetap untuk seluruh header.
- [x] Pertahankan ukuran judul sekitar 22 dan sapaan sekitar 13 seperti existing.
  Teks panjang boleh membungkus tanpa menabrak foto atau keluar dari container.
- [x] Evaluasi batas tinggi existing agar tambahan ruang bawah tidak justru
  memotong konten pada layar pendek atau font besar. Gunakan penyesuaian terkecil
  pada pemilik layout; jangan menghapus proteksi overflow secara sembarang.

### 3. Ringkas kartu informasi sekolah

- [x] Hapus baris judul **Laporan** yang berulang beserta kotak ikon besarnya.
  Judul Laporan di header atas tetap ada. Jangan menggantinya dengan judul baru
  yang mengulang fungsi halaman.
- [x] Jadikan `report.schoolName` judul utama kartu, ukuran sekitar 18,
  font weight 600–700. Pertahankan key `report-school-name`.
- [x] Tampilkan hari dan tanggal sekolah di bawahnya, ukuran sekitar 12–13.
  Bila tahun ajaran tersedia, tetap tampilkan sebagai metadata sekunder.
- [x] Pertahankan informasi `Diperbarui` dan `report.updatedAtDisplay`, key
  `report-updated-at`, serta penanda zona waktu existing. Gunakan ukuran sekitar
  10–11 dan jarak 10–12 dari metadata sebelumnya. Jangan mengubah formatter waktu
  atau hardcode tanggal/jam dari screenshot.
- [x] Gunakan padding horizontal 18–20 dan vertikal 16–18. Pertahankan identitas
  hijau/emas, radius sekitar 22–24, serta bayangan yang ringan.
- [x] Hapus ornamen lingkaran besar existing agar kartu sederhana dan tidak
  menampilkan potongan bidang bersudut. Tidak perlu membuat ornamen pengganti.
- [x] Tinggi kartu mengikuti konten. Untuk nama sekolah satu baris tanpa tahun
  ajaran, sasaran sekitar 120–145 logical pixel pada skala teks normal; ini
  panduan proporsi, bukan batas keras yang memotong teks panjang/font besar.

### 4. Pertahankan perilaku dan aksesibilitas

- [x] Tidak mengubah angka ringkasan, endpoint, izin akses, tenant, tanggal,
  controller, loading/error/stale state, refresh, atau navigasi rincian laporan.
- [x] Nama sekolah panjang, teks pembaruan panjang, dan font besar dapat
  membungkus. Jangan mengecilkan skala teks sistem, memakai FittedBox untuk
  memaksa teks, atau menyembunyikan metadata dengan ellipsis tanpa kebutuhan.
- [x] Cek lebar 320, sekitar 390, dan 600 logical pixel; cek setidaknya skala
  teks 1.0 dan 1.5. Gunakan widget test untuk pengecekan tanpa build APK.
- [x] Pertahankan kontras putih/warna terang di atas hijau serta fallback avatar
  jika foto profil tidak tersedia.

### 5. Verifikasi terarah tanpa build

- [x] Sesuaikan atau tambahkan widget test pada pola fixture existing untuk
  membuktikan: hanya satu judul halaman Laporan pada tampilan normal, nama
  sekolah dan pembaruan tetap ada, dan tidak terjadi overflow pada layar sempit
  dengan teks panjang/font besar. Jangan menghitung label Laporan pada bottom
  navigation sebagai pengulangan judul header.
- [x] Cek regresi perpindahan Pegawai/Siswa/Laporan/Akun dan header existing
  menggunakan test yang relevan. Tidak perlu membuat golden suite baru.
- [x] Format hanya file Dart yang diubah. Jalankan `flutter analyze` dari
  `Mobile` dan `flutter test` untuk file test relevan. Ini bukan build APK.
- [x] Jika test/analyze gagal akibat perubahan sendiri, perbaiki dan ulangi hanya
  pemeriksaan terdampak. Catat kegagalan existing secara terpisah dengan bukti.

## Tiga putaran pengecekan wajib — build tetap 0/1

Jalankan berurutan setelah implementasi awal. Pemeriksaan dapat berupa membaca
source, meninjau diff, atau memakai bukti test yang masih valid. Jangan menjalankan
seluruh suite tiga kali. Setiap kekurangan yang ditemukan harus langsung
diselesaikan, lalu diverifikasi secara terarah sebelum melanjutkan.

| Putaran | Tindakan wajib | Bukti yang dicatat |
| --- | --- | --- |
| 1 | Baca ulang seluruh issue; cocokkan setiap langkah dan kriteria dengan implementasi. Kerjakan semua yang terlewat. | Temuan, file/perubahan, hasil verifikasi; build 0/1. |
| 2 | Audit layout sempit, font besar, sekolah panjang, safe area, serta tujuan navigasi lain. Perbaiki kekurangan yang ditemukan. | Skenario dan hasil; build 0/1. |
| 3 | Baca ulang seluruh issue sekali lagi, review diff final, checklist, dan validitas bukti setelah perubahan terakhir. Selesaikan sisa pekerjaan dan verifikasi yang terdampak. | Hasil akhir setiap kriteria, hambatan nyata bila ada; build 0/1. |

Jangan mengisi hasil tiga putaran sekaligus berdasarkan satu pemeriksaan.
Jika ada hambatan lingkungan, lanjutkan pekerjaan independen dan catat bagian
yang tidak terverifikasi secara spesifik; jangan mencentang tanpa bukti.

## Kriteria penerimaan

- [x] Foto dan teks header atas seimbang serta memiliki ruang bawah yang jelas.
- [x] Judul halaman Laporan hanya ada pada header atas; kartu berfokus pada sekolah.
- [x] Kartu lebih ringkas, tanpa ikon judul besar dan ornamen terpotong.
- [x] Sekolah, hari/tanggal, tahun ajaran jika tersedia, dan pembaruan tetap terbaca.
- [x] Tidak ada overflow pada skenario layar/font yang ditentukan.
- [x] Header menu lain dan perilaku laporan existing tidak mengalami regresi.
- [x] Test terarah dan analyze selesai, dengan hasil aktual dicatat.
- [x] Tiga putaran pengecekan selesai; kekurangan langsung dikerjakan.
- [x] Tepat satu percobaan build APK dilakukan di akhir dan hasilnya dicatat.

## Build akhir dan laporan penyelesaian

1. Pastikan source final sudah diformat, verifikasi terarah selesai, serta tiga
   putaran sudah dicatat. Penghitung masih `0/1`.
2. Dari `Mobile`, jalankan **sekali**: `flutter build apk --debug`.
3. Catat penghitung `1/1`, hasil, dan lokasi APK jika berhasil. Jangan menjalankan
   test/preview yang memicu build APK tambahan demi screenshot. Verifikasi visual
   pada perangkat yang tersedia boleh memakai APK hasil build tunggal ini.
4. Perbarui status issue berdasarkan hasil sebenarnya. Laporan akhir harus memuat
   ringkasan perubahan, hasil tiga putaran, perintah verifikasi dan hasilnya,
   build `1/1`, serta keterbatasan yang masih nyata. Jika tidak ada perangkat,
   sebutkan pemeriksaan visual perangkat belum dilakukan; jangan mengklaim ada
   screenshot atau pengujian perangkat yang tidak pernah dijalankan.

### Catatan pelaksanaan (diisi AI pelaksana)

- Putaran 1: selesai. Seluruh issue dibaca ulang dan diff dibandingkan dengan
  langkah/kriteria. Matriks test diperluas agar lebar 320, 390, dan 600 masing-
  masing diuji pada skala teks 1.0 dan 1.5. Test matriks lulus.
- Putaran 2: selesai. Audit menemukan judul header keluar dari batas pada
  `320x480`, teks 1.5, safe area atas/bawah 24, dan empat menu. Batas tinggi
  maksimum khusus Laporan disesuaikan dari 38% menjadi 68%; test safe-area/font
  besar lulus. Regresi navigasi Pegawai/Siswa/Akun dan header laporan normal
  lulus.
- Putaran 3: selesai. Issue dan diff final ditinjau ulang, kondisi redundan
  dirapikan, bukti hari/tanggal, tahun ajaran, tinggi kartu, serta batas header
  ditambahkan. Test terarah final lulus `2/2`, lalu analyze final lulus tanpa
  issue.
- Test/analyze: `flutter test test/dashboard_screen_test.dart` lulus 58 test
  (18 test existing dilewati oleh suite); `flutter test
  test/report_details_page_test.dart` lulus; seluruh pemeriksaan terarah pada
  ketiga putaran lulus; `flutter analyze` selesai dengan `No issues found!`.
- Build: `1/1`, satu percobaan akhir
  `C:\Flutter\bin\flutter.bat build apk --debug`, exit code 0, durasi 45,1 detik.
  APK: `Mobile/build/app/outputs/flutter-apk/app-debug.apk`.
- Verifikasi visual perangkat: belum dijalankan.

## Laporan Penyelesaian Aktual Issue 044

Perubahan dibatasi pada layout mobile:

- `dashboard_screen.dart`: cabang Laporan mendapat ruang bawah 18, avatar
  `MobileAvatar` 48 dan perataan tengah khusus Laporan; tinggi maksimum cabang
  Laporan dinaikkan agar tetap utuh pada layar pendek/font besar.
- `reports_page.dart`: kartu sekolah tidak lagi mengulang judul/ikon Laporan dan
  tidak memakai ornamen lingkaran. Nama sekolah menjadi judul kartu, metadata
  hari/tanggal, tahun ajaran, zona waktu, dan pembaruan tetap berasal dari model
  existing.
- Test: fixture laporan dapat mengatur nama sekolah, teks pembaruan, dan tahun
  ajaran. Widget test membuktikan hanya satu judul halaman, metadata tetap ada,
  kartu ringkas, dan layout aman pada matriks lebar/font serta safe area.

Tidak ada perubahan endpoint, controller, data, izin, angka ringkasan, navigasi,
database, atau API. Commit/push/deploy tidak dilakukan.
