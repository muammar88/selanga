# Issue 050 - Ringkas Kotak Bulan Riwayat Absensi Pegawai Mobile

## Status dan tujuan

- Status: `DONE` - implementasi, tiga audit, verifikasi, dan build final selesai.
- Tanggal: 24 November 2026.
- Cakupan: area pemilih bulan pada halaman **Riwayat Absensi Pegawai** di aplikasi Flutter `Mobile`.
- Penghitung percobaan build untuk pelaksanaan issue ini: `1/1`.

Pengguna meminta area tanggal dibuat cukup berupa kotak kecil, tanpa informasi Hadir, Izin, Terlambat, dan Sakit. Hasil yang dituju adalah pemilih bulan ringkas dengan tombol sebelumnya/berikutnya, lalu daftar riwayat langsung di bawahnya.

Contoh susunan visual (bukan ukuran literal):

```text
[ ‹   November 2026   › ]

[ Catatan absensi tanggal ... ]
[ Catatan absensi tanggal ... ]
```

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Working tree sudah memiliki banyak perubahan, termasuk file absensi, tema, dan tes. Pertahankan perubahan tersebut; jangan reset, restore massal, clean, stash, atau menimpa pekerjaan lain.
2. **Langsung implementasikan sampai selesai dan jangan terlalu banyak bertanya.** Keputusan perilaku dan ruang lingkup sudah ditetapkan di sini. Putuskan detail rutin berdasarkan komponen/pola yang tersedia tanpa meminta konfirmasi.
3. Bertanya hanya bila ada keputusan material terkait keamanan, akses, data, biaya, atau tindakan sulit dibalik yang belum diizinkan. Ketiadaan emulator/perangkat bukan alasan menghentikan implementasi atau tes source.
4. Telusuri perilaku sebelum mengedit. Gunakan pemilik UI yang tepat dan implementasi paling sederhana. Jangan menambah dependency, endpoint, service, atau framework baru untuk perubahan tampilan ini.
5. **Lakukan tepat TIGA putaran pengecekan terhadap seluruh issue sebelum build.** Tiga putaran ini adalah audit berurutan, bukan tiga build dan bukan kewajiban menjalankan seluruh test suite tiga kali.
6. **Jika dalam pengecekan ada langkah belum dikerjakan atau hasil belum benar, langsung kerjakan lalu verifikasi bagian terdampak.** Jangan hanya menulis rekomendasi, menawarkan kelanjutan, atau menandai selesai tanpa bukti. Perbaikan dalam audit tidak memulai tiga putaran baru.
7. **Build hanya SATU percobaan TOTAL di AKHIR**, setelah implementasi, tiga audit, formatter, analisis, dan tes terarah selesai. Build gagal tetap menghabiskan jatah `1/1`. Jangan mengulang build melalui tool/perintah lain.
8. Jangan menjalankan build pendahuluan, `flutter run`, build IDE, Gradle langsung, build release/AAB/Windows/iOS/web, build Backend/Frontend, Docker build, atau memicu CI. `flutter test` dan `flutter analyze` boleh digunakan untuk verifikasi source; keduanya tidak dihitung sebagai build APK final.
9. Jangan commit, push, deploy, mengubah database, atau mengubah konfigurasi tenant untuk issue ini. Jangan menampilkan kredensial dalam log/laporan.

## Temuan awal dan lokasi kerja

Temuan berikut berasal dari pembacaan source saat issue dibuat. Periksa ulang kondisi aktual; jangan mengganti perubahan baru dengan asumsi dari dokumen.

| Lokasi | Perilaku saat ini dan perhatian |
| --- | --- |
| `Mobile/lib/features/attendance/presentation/employee_attendance_pages.dart` | `EmployeeHistoryPage` adalah halaman tujuan. Di blok sukses, `AttendanceSurfaceCard` membungkus `Column` berisi `AttendanceMonthNavigator`, jarak 12, dan `_EmployeeSummaryGrid`. Inilah area yang perlu diringkas. |
| File yang sama, `_EmployeeSummaryGrid` | Menampilkan angka Hadir, Terlambat, Izin, Sakit. Dipakai juga oleh `_EmployeeSummaryCard` pada halaman Absensi Pegawai utama; jangan menghapus kelas ini karena masih dibutuhkan di sana. |
| File yang sama, `_load` dan state halaman riwayat | Mengelola bulan, pagination, loading, error/retry, dan `_generation` agar respons lama tidak menimpa pilihan terbaru. Pertahankan mekanisme ini. |
| `Mobile/lib/features/attendance/presentation/attendance_ui.dart` | `AttendanceMonthNavigator` memiliki bulan, subtitle wajib, dua tombol ber-tooltip, serta key `attendance-month-previous`/`attendance-month-next`. Komponen dipakai bersama; perubahan default tidak boleh mengubah halaman lain. `AttendanceSurfaceCard` menyediakan gaya kartu existing. |
| `Mobile/test/dashboard_screen_test.dart`, `Mobile/test/test_helpers.dart` | Ada harness dashboard, `FakeAttendanceRepository`, dan tes tab riwayat pegawai. Gunakan pola tersebut atau widget test terfokus yang sesuai. |
| `Mobile/README.md`, `Mobile/config/README.md`, Issue 049 | Menjelaskan konfigurasi tenant/palet saat build. Pertahankan konfigurasi existing dan gunakan file konfigurasi lokal yang sudah disiapkan. |

## Keputusan tampilan dan batas perubahan

1. Perubahan berlaku pada **kotak pemilih bulan di Riwayat Absensi Pegawai mobile**, bukan perombakan halaman absensi lain.
2. Di dalam kotak hanya tampil tombol bulan sebelumnya, teks bulan dan tahun, serta tombol bulan berikutnya. Hapus subtitle `Riwayat kehadiran Anda` dari area ini agar ringkas.
3. Hapus pemanggilan `_EmployeeSummaryGrid` dan jarak khusus sebelum grid dari kartu di `EmployeeHistoryPage`. Jangan sekadar membuatnya transparan, offstage, atau tetap menyisakan ruang kosong.
4. Kotak mengikuti lebar konten existing dengan tinggi ringkas satu baris pada skala teks normal. Gunakan padding vertikal kecil, sekitar 4–8 logical pixel bila cocok dengan komponen existing. Tidak perlu memaksa lebar sempit atau menambah batas tinggi kaku yang memotong teks.
5. Tombol tetap memiliki target sentuh minimal 48 × 48 logical pixel, tooltip/semantik yang jelas, dan keadaan fokus yang dapat digunakan. Pada teks besar, izinkan tinggi tumbuh secara wajar agar label tidak terpotong atau overflow.
6. Gunakan warna tema/palet build dan radius/border existing. Jangan hardcode palet baru atau mengambil warna dari backend.
7. Daftar riwayat tetap tampil di bawah kotak dengan jarak wajar mengikuti pola existing. Jangan menambah kartu pengganti, statistik baru, kalender harian, dropdown baru, atau pemilih rentang tanggal.
8. Ringkasan di halaman **Absensi Pegawai utama** tetap ada. Status/badge Hadir atau Terlambat pada **setiap catatan riwayat** tetap ada. Permintaan menghapus informasi status berlaku pada area pemilih bulan, bukan seluruh halaman.
9. API, repository, model, perhitungan summary, timezone sekolah, filter bulan, pagination, loading, error/retry, dan otorisasi tidak berubah. Data summary boleh tetap diterima dari API meskipun tidak ditampilkan pada area ini.

## Langkah implementasi berurutan

### Langkah 1 - Periksa source dan dependensi tampilan

1. Baca `EmployeeHistoryPage`, `_EmployeeSummaryCard`, `_EmployeeSummaryGrid`, `AttendanceMonthNavigator`, serta pemanggil navigator lainnya.
2. Catat alur tab Riwayat → pemilih bulan → `_load(month: ...)` → hasil/empty/error → pagination/retry. Pastikan tahu bagian UI yang akan diubah dan mekanisme data yang harus dipertahankan.
3. Periksa diff existing pada file yang akan disentuh. Jangan menghapus perubahan tema atau fungsi lain milik pengguna.

### Langkah 2 - Ringkas kartu pemilih bulan

1. Pada blok sukses `EmployeeHistoryPage`, hilangkan grid ringkasan dan ruangnya dari kartu pemilih bulan.
2. Tampilkan hanya navigator satu baris berisi panah kiri, bulan/tahun, panah kanan. Hilangkan subtitle khusus halaman ini.
3. Pilih perubahan paling sederhana sesuai kondisi source: bila sesuai, jadikan subtitle pada navigator existing opsional dengan default yang mempertahankan tampilan pemanggil lain, lalu render subtitle hanya ketika tersedia. Jika komponen sudah mendukung bentuk ringkas, langsung gunakan dukungan tersebut. Hindari duplikasi logika perpindahan bulan.
4. Kurangi padding kartu agar ringkas sambil mempertahankan target sentuh dan keterbacaan. Jangan membuat fixed height yang merusak teks besar.
5. Pertahankan handler panah, key/tooltip existing, daftar, pagination, identity strip, loading, dan retry.
6. Periksa pesan empty state: saat ini menyebut izin/sakit tetap dihitung pada ringkasan. Karena ringkasan di halaman ini dihapus, ganti menjadi pesan akurat seperti `Tidak ada absensi pegawai pada bulan yang dipilih.` Jangan mengubah perhitungan data.

### Langkah 3 - Verifikasi perilaku dan tampilan secara terarah

Gunakan tes existing jika sudah membuktikan kebutuhan. Tambahkan/perbarui widget test seperlunya untuk perilaku yang berubah; jangan membuat tes yang hanya menyalin struktur implementasi atau mengunci ukuran dekoratif secara berlebihan.

| Skenario | Hasil yang wajib dibuktikan |
| --- | --- |
| Riwayat pegawai berhasil dimuat | Bulan/tahun dan dua panah tersedia; di area kartu pemilih bulan tidak ada grid/angka/label Hadir, Izin, Terlambat, Sakit maupun subtitle. |
| Bulan sebelumnya dan berikutnya | Parameter request dan teks bulan sesuai, termasuk perpindahan Desember–Januari. Daftar sesuai bulan terpilih. |
| Hasil kosong | Kotak bulan tetap tersedia dan pesan kosong akurat, tanpa merujuk ke ringkasan yang dihapus. |
| Error lalu retry | Retry mempertahankan bulan/halaman yang diminta sesuai perilaku existing. |
| Data lebih dari satu halaman | Pagination tetap berfungsi dengan bulan yang sedang dipilih. |
| Respons request datang tidak berurutan | Respons lama tetap tidak menimpa pilihan terbaru; pertahankan guard existing. Gunakan bukti tes existing bila sudah memadai. |
| Layar sempit dan teks besar | Tidak ada overflow pada lebar 320 logical pixel dan skala teks 1,5; label bulan panjang tetap terbaca dan panah dapat disentuh. |
| Halaman Absensi Pegawai utama | Ringkasan bulan ini tetap tersedia dan nilainya tidak berubah. |
| Catatan individual dan halaman siswa | Badge/detail riwayat pegawai dan navigator di halaman lain tetap sesuai perilaku semula. |

Batasi pencarian teks status dalam tes pada kartu pemilih bulan, karena status pada catatan individual memang tetap dibutuhkan. Jangan memakai `find.text('Hadir')` pada seluruh halaman sebagai bukti bahwa kartu bulan bersih.

1. Jalankan formatter hanya pada file Dart yang disentuh.
2. Dari `Mobile`, jalankan tes yang relevan, misalnya `flutter test --no-pub test/dashboard_screen_test.dart` dan file tes terfokus baru bila dibuat. Jangan menjalankan seluruh suite berulang tanpa alasan.
3. Dari `Mobile`, jalankan `flutter analyze --no-pub`. Perbaiki masalah terkait; catat masalah lama yang tidak terkait dengan bukti.
4. Tes boleh diulang ketika ada perubahan atau kegagalan konkret. Pemeriksaan manual memakai perangkat/aplikasi yang tersedia bila memungkinkan tanpa build tambahan. Jika tidak tersedia, gunakan widget test dan laporkan batas verifikasi secara jujur.

### Langkah 4 - Audit seluruh issue tepat tiga putaran

Lakukan ketiganya **sebelum build final**. Pada setiap putaran baca ulang seluruh issue dan cocokkan setiap langkah/kriteria dengan source serta bukti. Fokus berikut membantu agar review tidak sekadar mengulang tulisan yang sama:

1. **Putaran 1 — kelengkapan:** cocokkan seluruh keputusan UI, batas scope, langkah implementasi, dan kriteria penerimaan. Jika ada yang tertinggal, langsung selesaikan.
2. **Putaran 2 — perilaku dan regresi:** periksa bulan/request/retry/pagination, empty state, summary halaman utama, status catatan, serta dampak perubahan komponen bersama. Perbaiki temuan dan jalankan ulang hanya verifikasi terdampak.
3. **Putaran 3 — kesiapan final:** periksa ulang seluruh checklist dan diff akhir, aksesibilitas/ukuran kecil, hasil tes/analyze, serta kesiapan konfigurasi build. Pastikan penghitung build masih `0/1`. Semua pekerjaan source yang dapat dikerjakan harus selesai sebelum melanjutkan.

Catat bukti nyata setiap putaran pada tabel laporan di bawah. Jangan mengisi ketiga audit dengan satu klaim tanpa pemeriksaan. Build final dan pelaporan boleh masih pending selama audit karena memang dijadwalkan setelahnya. Tidak perlu menjalankan tiga kali formatter, analyze, atau tes yang sama jika source dan bukti masih berlaku.

### Langkah 5 - Satu percobaan build final

1. Pastikan tiga audit selesai, tes/analyze terkait lulus atau hambatan tercatat, dan konfigurasi tenant valid sudah tersedia. Siapkan dependency bila dibutuhkan sebelum tahap ini, tanpa build percobaan.
2. Ikuti konfigurasi existing dari README/Issue 049. Jangan menyalin konfigurasi contoh berisi placeholder lalu menganggapnya siap pakai. Jangan mengubah tenant/palet atau mencetak nilai sensitif.
3. Jalankan **satu kali saja** dari direktori `Mobile`:

   ```powershell
   flutter build apk --debug --dart-define-from-file=config/local-device.json
   ```

4. Ubah penghitung menjadi `1/1` ketika percobaan dimulai, termasuk bila gagal. Jangan juga menjalankan build release atau target lain.
5. Bila berhasil, catat exit code dan path APK yang benar-benar dihasilkan. Bila gagal, catat error konkret dan jangan build ulang. Perbaikan source yang jelas dalam scope tetap dikerjakan dan diverifikasi dengan tes/analyze terarah; laporkan dengan jujur bila APK tidak mencerminkan source terakhir.
6. Jika konfigurasi wajib tidak tersedia dan tidak dapat disiapkan dari konteks existing, laporkan hambatan konkret dan penghitung `0/1`; jangan mengklaim build sukses atau menjalankan build dengan tenant rekaan.

### Langkah 6 - Tutup pekerjaan dengan bukti

1. Perbarui checklist/status berdasarkan pekerjaan yang benar-benar selesai. Jangan menandai `DONE` bila masih ada kebutuhan wajib yang belum terpenuhi.
2. Laporkan file utama yang berubah, hasil tiga audit, perintah verifikasi dan hasil, jumlah percobaan build, serta lokasi APK bila berhasil.
3. Laporkan hambatan atau batas uji manual secara ringkas. Langsung kerjakan pekerjaan dalam scope yang masih dapat dilakukan sebelum menulis laporan akhir; jangan berhenti dengan tawaran melanjutkan.

## Kriteria penerimaan

- [x] Kartu bulan Riwayat Absensi Pegawai ringkas, hanya memuat dua panah dan bulan/tahun.
- [x] Grid Hadir, Izin, Terlambat, Sakit beserta ruangnya dan subtitle di area tersebut dihapus.
- [x] Empty state tidak menyebut ringkasan yang sudah dihapus.
- [x] Panah bulan, pagination, loading, retry, dan perlindungan respons lama tetap berfungsi.
- [x] Ringkasan halaman Absensi Pegawai utama dan status pada catatan individual tetap tersedia.
- [x] Navigator halaman siswa/halaman lain tidak mengalami perubahan tampilan yang tidak diminta.
- [x] Tema build existing dipakai; target sentuh memadai; lebar 320 dan teks 1,5 tidak overflow.
- [x] Formatter, tes terarah, dan analisis selesai dengan bukti dan batas yang jujur.
- [x] Tepat tiga putaran audit seluruh issue selesai; temuan yang dapat dikerjakan langsung diperbaiki.
- [x] Build final hanya satu percobaan total setelah tiga audit; hasil/penghitung/artefak dicatat.
- [x] Tidak ada perubahan API/database/otorisasi, commit, push, atau deploy untuk issue ini.

## Catatan pelaksanaan — diisi AI pelaksana

Implementasi, tiga audit, tes terarah, analisis, dan satu build final telah dijalankan.

| Tahap | Temuan/bukti aktual | Tindakan dan hasil |
| --- | --- | --- |
| Implementasi | Kartu riwayat kini hanya berisi navigator bulan; subtitle dan grid ringkasan di kartu tersebut dihapus, padding menjadi 8/4, dan empty state diperbarui. Subtitle navigator bersama dibuat opsional tanpa mengubah dua pemakai halaman siswa yang tetap mengirim subtitle. | Selesai pada `attendance_ui.dart` dan `employee_attendance_pages.dart`; ringkasan halaman utama dan badge catatan individual dipertahankan. |
| Audit 1 | Seluruh keputusan UI, scope, handler, tooltip/key, tema, empty state, pagination, dan identity strip dicocokkan dengan source. Bukti badge individual diperkuat dengan catatan `Terlambat` di luar kartu pemilih. | Tidak ada kebutuhan UI yang tersisa; `employee_history_page_test.dart` lulus 6/6 setelah perbaikan bukti. |
| Audit 2 | Diperiksa perpindahan bulan termasuk Desember-Januari, hasil per bulan, empty/retry, pagination/retry, guard respons lama, ringkasan utama, status catatan, dan dua pemakai navigator siswa. | `dashboard_screen_test.dart` lulus 62 tes (18 skip existing); `student_attendance_page_test.dart` lulus 12/12. Tidak ditemukan regresi. |
| Audit 3 | Diff akhir bersih dari whitespace error; target sentuh 48 x 48 dan layout 320/teks 1,5 dibuktikan widget test. `config/local-device.json` ada, dapat diparse, origin valid, school UUID valid, dan palet menggunakan default build karena override warna tidak disetel. Penghitung masih `0/1` sebelum build dimulai. | `flutter analyze --no-pub`: `No issues found!`. Siap menjalankan satu build final. |
| Tes dan analisis | Formatter dijalankan pada empat file Dart yang disentuh. Tes riwayat pegawai 6/6, dashboard 62 lulus dengan 18 skip existing, tes halaman siswa 12/12, dan analisis tanpa isu. | Semua lolos; tidak ada masalah lama yang dilaporkan analyzer. |
| Build final | `flutter build apk --debug --dart-define-from-file=config/local-device.json` berhasil dengan exit code 0 pada percobaan `1/1`. Artefak: `Mobile/build/app/outputs/flutter-apk/app-debug.apk`, 231258221 byte, SHA-256 `F7F6F567191345991F9483430917B2778B4879F86118639C6F70CC90735E08F0`. | APK debug tersedia dan mencerminkan source terakhir. |
| Batas verifikasi/hambatan | Tidak ada emulator atau perangkat fisik yang dipakai untuk uji visual manual. Verifikasi tampilan mengandalkan widget test pada 320 logical pixel dan skala teks 1,5 serta build APK sukses. | Build berhasil; pemeriksaan visual manual tetap belum dilakukan. Tidak ada perubahan API, database, otorisasi, commit, push, atau deploy. |
