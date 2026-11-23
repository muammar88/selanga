# Issue 042 - Pisahkan Riwayat Absensi Umum dan Mata Pelajaran Sesuai Area

## Status dan tujuan

- Status: `SELESAI`.
- Prioritas: `HIGH`.
- Tanggal: 23 November 2026.
- Cakupan: penempatan riwayat dan navigasi mobile/web, pemisahan state pemanggil API, serta perbaikan konsistensi filter bulan.
- Referensi: Issue 040 (scan QR) dan Issue 041 (metadata serta kebenaran riwayat).

**Koreksi pengguna:** area **Riwayat Absensi Siswa hanya untuk absensi umum**. Riwayat absensi mata pelajaran harus tersedia di **area Absensi Mata Pelajaran**. Jangan lagi menyediakan pemilih Mata Pelajaran/Umum dalam area Riwayat Absensi Siswa.

Issue ini menggantikan keputusan penempatan dua kategori dalam satu halaman pada Issue 041. Perbaikan metadata, snapshot kelas, tahun ajaran, keamanan, dan perhitungan ringkasan dari Issue 041 tetap dipertahankan. Pemisahan tampilan tidak memindahkan atau menghapus record database.

## Instruksi wajib untuk AI pelaksana

1. Baca issue sampai selesai, instruksi repository, dan `git status --short` sebelum mengedit. Pertahankan perubahan pengguna termasuk Issue 038–041; jangan reset, clean, stash, atau menimpa perubahan yang tidak terkait.
2. **Langsung implementasikan sampai selesai dan jangan terlalu banyak bertanya.** Gunakan keputusan dalam issue ini; selesaikan nama, penempatan file, komponen, dan fixture mengikuti pola repository tanpa meminta konfirmasi rutin.
3. **Jika masih ada langkah/checklist dalam cakupan yang belum dikerjakan dan dapat dikerjakan, langsung kerjakan.** Jangan berhenti pada rencana atau menawarkan kelanjutan. Jangan menganggap checklist selesai hanya karena source sudah ditulis.
4. Bertanya hanya jika ada keputusan material baru terkait akses, data, produksi, atau tindakan sulit dibalik yang belum dijawab. Jika suatu bagian terhalang, lanjutkan pekerjaan independen dan laporkan hambatan konkret.
5. Telusuri perilaku/navigasi/pembaca data sebelum mengedit. Reuse perilaku yang sudah benar dan letakkan state pada area pemiliknya. Jangan sekadar menyembunyikan tab tetapi tetap memanggil API kedua kategori dari halaman yang salah.
6. Jangan deploy, commit, push, reset database, atau membaca/mengubah database produksi. Tes integrasi hanya pada database lokal/pengujian terisolasi. Jangan menampilkan kredensial atau payload QR lengkap dalam log.
7. **Build hanya satu tahap di akhir setelah seluruh edit, tes, analisis, dan review selesai; maksimal satu pemanggilan per target aplikasi. Jangan build saat investigasi, setiap selesai langkah, atau melakukan tiga putaran build.** Detail perintah ada pada langkah 7.
8. Jika build gagal, catat kegagalan. Perbaikan yang jelas tetap dikerjakan dan diverifikasi tanpa build ulang; jangan klaim artefak lama sudah mewakili source terbaru. Jangan mengulang build tanpa instruksi baru pengguna.

## Temuan awal dan lokasi kerja

Temuan berasal dari pembacaan source dan review Issue 041; periksa ulang jika source sudah berubah.

| File/area | Kondisi yang perlu diperhatikan |
| --- | --- |
| `Mobile/lib/features/attendance/presentation/student_attendance_pages.dart` | `StudentHistoryPage` masih menggabungkan Mata Pelajaran/Umum melalui `_HistoryMode`. `StudentAttendancePage` memiliki pilihan kategori scan. |
| `Mobile/lib/features/attendance/presentation/student_attendance_controller.dart` | Pemilik state konteks scanner; sudah ada pembungkus akses kelas-riwayat/riwayat umum. Jangan merusak antrean scan dan idempotensi. |
| `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart` | Tab Riwayat pada area siswa membuka `StudentHistoryPage`. Telusuri lifecycle dan state navigasi sebelum memisahkan tujuan riwayat. |
| `Mobile/lib/features/attendance/models/attendance_models.dart`, `data/attendance_repository.dart`, `data/attendance_api.dart` | Kontrak dua jenis riwayat sudah tersedia; pertahankan field metadata Issue 041. |
| `Backend/src/mobile/absensi/mobile-student-attendance.service.ts`, controller, DTO | Endpoint `riwayat`, `riwayat-umum`, dan `kelas-riwayat` sudah ada. `kelas-riwayat` juga mengirim `academic_years`. Pisahkan kebutuhan opsi umum dari dependensi jadwal guru jika perlu. |
| `Frontend/src/modules/Sekolah/AbsensiSiswa/AbsensiSiswa.vue` | Halaman web masih menggabungkan dua kategori. Form tambah/hapus yang tersedia adalah untuk pelajaran, bukan umum. |
| `Frontend/src/service/sekolah/absensi_siswa.ts` | Client memiliki `getAll()` dan `getGeneralHistory()`; endpoint lama tetap harus kompatibel. |
| `Frontend/src/views/sekolah/components/widgets/Sidebar/SidebarArea.vue`, `stores/useTabStore`, `types/navigation`, `utils/tabNavigation` | Navigasi web berasal dari struktur menu/tab. Telusuri sumber backend/seed dan resolver modul yang sebenarnya; jangan mengasumsikan setiap halaman memakai route statis di Vue Router. |
| `Frontend/src/modules/Sekolah/JadwalMataPelajaran/`, `MataPelajaran/` | Area jadwal dan master mapel tidak otomatis sama dengan area Absensi Mata Pelajaran. Cari tujuan absensi existing terlebih dahulu; jangan menempatkan riwayat dalam CRUD master mapel hanya karena namanya mirip. |
| Tes absensi mobile/backend/web dan `Mobile/test/dashboard_screen_test.dart` | Perlu diperbarui dari ekspektasi dua kategori menjadi dua area riwayat yang berbeda. |

## Keputusan perilaku yang langsung diterapkan

### 1. Riwayat Absensi Siswa adalah riwayat umum

1. Di mobile, tab **Riwayat** dalam area **Absensi Siswa** selalu menampilkan `PresensiSiswaUmum` melalui endpoint riwayat umum. Tidak ada segmented button/dropdown kategori Mata Pelajaran/Umum.
2. Di web, halaman **Absensi Siswa** yang saat ini menampilkan riwayat gabungan menjadi riwayat umum saja. Gunakan subjudul **Riwayat Absensi Umum** agar arti halamannya jelas.
3. Pertahankan bulan, tahun ajaran default **Semua tahun ajaran**, pagination, dan pencarian yang memang sudah tersedia pada platform tersebut. Tidak perlu menambah pencarian mobile baru untuk issue ini.
4. Halaman umum tidak menampilkan filter kelas dari jadwal mengajar, mapel, jam pelajaran, guru jadwal, atau tombol tambah/hapus pelajaran.
5. Riwayat umum tetap cakupan sekolah sesuai hak akses existing. Tampilkan nama siswa/NIS bila ada, jenis umum, tanggal sekolah, tahun ajaran, waktu scan, pencatat, snapshot kelas umum, dan status. Kelas saat ini hanya boleh tampil dengan label eksplisit.
6. Pegawai tanpa jadwal mengajar tetap dapat membuka umum. Kegagalan mengambil opsi kelas/jadwal tidak boleh memblokir daftar umum. Opsi tahun boleh memakai kontrak konteks existing bila aman, tetapi tidak boleh bergantung pada query jadwal guru agar dapat berhasil; gunakan sumber terotorisasi yang sesuai.

### 2. Riwayat pelajaran berada di area Absensi Mata Pelajaran

1. Gunakan area Absensi Mata Pelajaran yang sudah ada jika ditemukan. Riwayat dibuka dari area itu, bukan dari pemilih kategori di Riwayat Absensi Siswa.
2. Bila belum ada area khusus, langsung buat tujuan minimum bernama **Absensi Mata Pelajaran** memakai pola navigasi aplikasi. Tidak perlu menunggu pertanyaan hanya karena area ini belum tersedia.
3. Mobile: jika belum ada tujuan khusus, sediakan aksi jelas **Riwayat Mata Pelajaran** pada konteks pencatatan kategori **Absensi Mata Pelajaran** yang sudah ada; aksi membuka halaman khusus bertajuk **Absensi Mata Pelajaran** dengan bagian **Riwayat**. Ini cukup sebagai area minimum tanpa menambah tab global atau mendesain ulang dashboard. Riwayat tetap bisa dibuka walaupun hari ini tidak ada jadwal atau tahun ajaran aktif tidak tersedia; jangan meletakkan aksinya di dalam blok `canScan` yang menyembunyikannya.
4. Web: jika belum ada tujuan khusus, pisahkan modul/tampilan pelajaran dari `AbsensiSiswa` dan hubungkan sebagai tujuan **Absensi Mata Pelajaran** menggunakan sistem menu/tab existing. Jangan hanya membuat komponen yang tidak dapat dibuka pengguna.
5. Mobile pelajaran tetap dibatasi sekolah sesi + jadwal guru sesi + kelas terpilih. Web tetap mengikuti hak akses pengelola sekolah existing. Jangan memperluas izin akibat perpindahan halaman.
6. Pelajaran memiliki filter kelas pada mobile dan filter bulan/tahun ajaran. Jika dibuka dari jadwal tertentu, pakai konteks kelas/jadwal yang benar dan tampilkan cakupannya. Jika perlu filter jadwal di API, validasi kepemilikan di server; jangan menampilkan seluruh kelas dengan judul seolah hanya satu jadwal.
7. Tanpa jadwal terpilih, halaman boleh memakai kelas dari daftar riwayat existing dan menunjukkan **Riwayat jadwal mengajar saya**. Riwayat tahun tidak aktif/jadwal legacy tetap dapat dibaca, tidak hanya jadwal hari ini.
8. Pindahkan form tambah dan aksi hapus pelajaran web ke area pelajaran dan pertahankan fungsinya. Jangan menghapus kemampuan yang sebelumnya tersedia, dan jangan menerapkannya pada umum.
9. Tombol kembali mobile mengembalikan pengguna ke area asal dengan state scanner yang aman. Kamera tidak boleh tetap aktif di halaman riwayat atau otomatis memindai saat kembali. Pertahankan penghentian scanner/lifecycle existing.

### 3. Data, metadata, dan kompatibilitas

1. `PresensiSiswa` dan `PresensiSiswaUmum` tetap terpisah. Tidak perlu migrasi/pemindahan data untuk perubahan penempatan UI ini. Pertahankan migrasi snapshot Issue 041.
2. Pertahankan timestamp scan server, timezone sekolah, pencatat, tahun ajaran, penanda nullable historis, snapshot kelas umum, unique constraint, serta perlindungan tenant dan konkurensi.
3. Persentase tetap Hadir dibagi seluruh **catatan tersimpan** hasil filter. Belum scan tidak otomatis Alpa. Ringkasan mencakup semua halaman dan total nol tidak ditampilkan sebagai persentase pengukuran 0%.
4. Endpoint riwayat pelajaran dan umum tetap tersedia untuk client lama. Jangan mengubah default API list pelajaran menjadi umum hanya agar halaman web baru bekerja; arahkan halaman umum ke pemanggilan umum yang sudah tersedia.
5. Hapus pemilih kategori dan state gabungan dari halaman riwayat umum. Reuse komponen presentasi/formatter yang cocok, tetapi jangan membuat framework riwayat generik atau halaman umum yang masih memuat seluruh state pelajaran.

### 4. Bug filter bulan dari review Issue 041 juga wajib diselesaikan

1. Bug sudah direproduksi: opsi kelas gagal → umum terbuka → pilih Oktober → pindah ke pelajaran → retry opsi berhasil. Request pelajaran mengirim `month = null` sehingga server memakai bulan berjalan, tetapi navigator tetap Oktober.
2. Sumbernya `_retryOptions()` memanggil `_loadHistory()` tanpa bulan; `_loadHistory()` mempertahankan `_month` untuk tampilan tetapi meneruskan parameter `month` yang null ke repository.
3. Setelah pemisahan, setiap halaman harus mempunyai satu bulan efektif yang dipakai konsisten oleh navigator, request, pagination, retry daftar, dan retry opsi. Jangan membiarkan data bulan berjalan ditampilkan dengan judul bulan sebelumnya.
4. Default awal boleh ditetapkan server sesuai timezone sekolah. Setelah bulan terpilih/diketahui, simpan dan kirim bulan itu secara konsisten. Opsi yang selesai terlambat tidak boleh mereset bulan atau menimpa respons pilihan terbaru.

## Langkah implementasi berurutan

### Langkah 1 - Telusuri tujuan dan pemilik state

1. Baca file pada peta, navigasi aktual, handler tab, pembaca API, serta tes terkait. Periksa apakah Absensi Mata Pelajaran sudah ada dengan nama/path lain.
2. Catat jalur tujuan sebelum/sesudah: Absensi Siswa → Riwayat Umum; Absensi Mata Pelajaran → Riwayat Pelajaran. Pastikan kedua tujuan dapat dibuka, bukan hanya komponen terpisah.
3. Periksa sumber menu web. Jika menu disimpan di backend, gunakan mekanisme konfigurasi/bootstrap/navigation existing yang idempoten dan terotorisasi; jangan mengubah database produksi, menambah hak akses baru, atau menjalankan reset/reseed menyeluruh.
4. Tetapkan perubahan terkecil yang lengkap sesuai fallback pada keputusan 2. Perubahan ini tidak meminta desain ulang scanner, menu global, sistem laporan, atau master mapel.

### Langkah 2 - Pisahkan halaman dan state mobile

1. Ubah riwayat siswa menjadi halaman umum saja. Hilangkan `_HistoryMode`, state kelas/jadwal pelajaran, dan request riwayat pelajaran dari pemilik halaman umum.
2. Pisahkan halaman riwayat pelajaran dan hubungkan ke area Absensi Mata Pelajaran. Pertahankan model/field riwayat yang sudah benar; pindahkan helper tampilan bersama hanya bila dibutuhkan dua pemakai.
3. Beri setiap halaman state loading/error/options/filter/page dan penjagaan request usang yang jelas. Retry harus memuat dependensi yang benar-benar gagal.
4. Perbaiki bulan efektif dari keputusan 4. Filter tahun/kelas yang berubah mengulang halaman 1; navigasi pagination tetap memakai bulan/tahun yang tampil.
5. Pastikan membuka umum tidak memanggil API pelajaran/kelas guru. Jika perlu memisahkan opsi tahun dari `kelas-riwayat`, lanjutkan perubahan kontrak minimum pada langkah 4.
6. Pertahankan refresh ketika kembali setelah scan sukses, tombol kembali, akses tanpa jadwal hari ini, serta lifecycle kamera. Jangan polling atau memuat ulang seluruh dashboard untuk menyegarkan satu daftar.

### Langkah 3 - Pisahkan halaman dan navigasi web

1. Jadikan modul `AbsensiSiswa` pembaca riwayat umum saja melalui client umum. Hapus kolom/aksi/form pelajaran dan pemilih kategori dari halaman ini.
2. Pindahkan tampilan pelajaran, form tambah, dan handler hapus ke area Absensi Mata Pelajaran. Pertahankan komponen form existing bila cocok, tanpa menyalin logika validasi backend ke frontend.
3. Hubungkan area pelajaran melalui resolver modul/menu/tab existing. Pastikan label dan tab aktif menunjukkan tujuan yang benar. Jangan mengandalkan pengguna mengetik URL internal.
4. Pertahankan filter tahun/bulan/pencarian/pagination serta metadata. Bersihkan data lama saat request baru/gagal; hasil usang tidak boleh menimpa filter terbaru.
5. Pastikan ID yang sama di dua tabel tidak menukar row key, state, atau handler. Mutasi pelajaran hanya berasal dari halaman pelajaran.

### Langkah 4 - Backend/API hanya jika diperlukan

1. Reuse endpoint `riwayat-umum` dan `riwayat` yang sudah sesuai; jangan mengganti struktur data untuk menyesuaikan menu.
2. Bila umum masih tergantung endpoint opsi yang meng-query jadwal, pisahkan pembacaan opsi tahun ke jalur mobile terotorisasi yang sesuai. Sertakan tahun tidak aktif dan muat seluruh opsi; jangan mengakses endpoint admin memakai sesi mobile.
3. Pertahankan endpoint konteks lama bagi client lama. Jika menambah filter jadwal, validasi integer positif, tenant, guru, dan konsistensi kelas/jadwal; gunakan filter identik untuk daftar/count/summary.
4. Jika navigasi web memerlukan registrasi modul/menu, gunakan pola repository, idempoten, dengan izin pengelola absensi yang sama. Dokumentasikan cara menerapkan konfigurasi tanpa reset data.
5. Jangan menambah migrasi schema jika tidak dibutuhkan. Setiap perubahan backend harus diuji pada kontrak HTTP sebenarnya, termasuk serializer/guard, bukan hanya mock frontend.

### Langkah 5 - Tes perilaku terarah

| Skenario | Hasil wajib |
| --- | --- |
| Buka Riwayat Absensi Siswa mobile/web | Hanya umum; tidak ada pilihan kategori, kelas jadwal guru, atau mutasi pelajaran. Request daftar hanya ke sumber umum. |
| Umum tanpa jadwal mengajar atau API kelas gagal | Daftar umum tetap terbuka. Kegagalan opsi tahun memiliki retry tersendiri tanpa menyembunyikan data umum. |
| Buka area Absensi Mata Pelajaran | Riwayat pelajaran dapat dijangkau dari navigasi nyata; umum tidak muncul di dalamnya. |
| Hari ini tanpa jadwal/tahun aktif kosong | Riwayat pelajaran lama tetap bisa dibuka; hanya pencatatan baru yang mengikuti aturan canScan existing. |
| Pelajaran milik guru/sekolah lain | Server tidak memberikan data di luar cakupan; perpindahan halaman tidak memperluas izin. |
| Retry opsi/daftar saat memilih bulan sebelumnya | Navigator dan parameter request tetap bulan yang sama; kasus Oktober tidak mengirim null. |
| Opsi lambat dan filter berubah/request berbalapan | Hanya respons untuk pilihan terbaru yang tampil; bulan/tahun/halaman tidak diam-diam berubah. |
| Tahun tidak aktif dan jadwal legacy | Riwayat tetap terbaca sesuai filter; Semua tahun bukan sinonim tahun aktif. |
| Metadata dan snapshot umum | Waktu sekolah, pencatat, kelas saat scan, dan fallback historis dari Issue 041 tetap benar. |
| Form tambah/hapus pelajaran web | Tetap berfungsi di area pelajaran; tidak tersedia di umum; ID sama tidak salah tabel. |
| Scan sukses lalu buka riwayat/kembali dari riwayat | Daftar tujuan terbaru; kamera berhenti selama riwayat dan tidak otomatis scan saat kembali. |
| Ringkasan 5 scan dari 30 siswa dan hasil multipage | 5 catatan/100% dari catatan tersimpan, tidak ada Alpa otomatis; summary seluruh hasil filter. |
| Layar sempit/teks besar dan keyboard web | Judul, filter, tombol riwayat/kembali terbaca dan dapat diakses, tidak overflow. |

1. Perbarui tes API/controller/widget/dashboard mobile dan Vitest halaman/navigasi web yang terdampak. Jangan mempertahankan ekspektasi pemilih kategori riwayat gabungan.
2. Tambahkan tes regresi khusus bulan sebelum menganggap bug selesai. Tes harus mengecek parameter repository/HTTP dan label bulan, bukan hanya jumlah pemanggilan.
3. Jika backend/navigation berubah, jalankan Jest/HTTP terarah. Integrasi database hanya jika ada perubahan query/mutasi yang memang memerlukannya; jangan menjalankan seluruh suite tanpa kebutuhan.

### Langkah 6 - Analisis dan review sebelum build

1. Jalankan formatter hanya pada file yang disentuh dan analisis mobile `flutter analyze --no-pub`.
2. Untuk TypeScript yang berubah, gunakan pemeriksaan tanpa emit sesuai konfigurasi aplikasi (`tsc --noEmit --incremental false`, `vue-tsc --noEmit -p tsconfig.app.json` bila masih sesuai). Jangan memakai script frontend `type-check` yang menjalankan `--build` sebagai build tambahan.
3. Perbaiki semua kegagalan terkait, review diff, navigasi, hak akses, lifecycle, dan checklist. Tes boleh diulang bila ada perubahan/failure konkret. Error lama yang tidak terkait dicatat dengan bukti.
4. Lakukan pemeriksaan UI bila sarana tersedia; bila hanya widget/DOM test, laporkan batas itu. Jangan mengklaim uji perangkat/browser manual tanpa menjalankannya.

### Langkah 7 - SATU tahap build final

Semua edit/tes/review harus selesai dahulu. Siapkan dependency dan generate bila perlu sebelum tahap ini. Gunakan toolchain/package manager repository yang sudah terpasang.

| Target yang berubah | Direktori/perintah | Batas |
| --- | --- | --- |
| Mobile | `Mobile`: `flutter build apk --release --no-pub` | Maksimal 1 panggilan; tidak juga build debug, AAB, atau Windows. |
| Frontend | `Frontend`: `npm run build` | Maksimal 1 panggilan; jangan juga memanggil `build-only`. |
| Backend, hanya jika source/konfigurasinya berubah | `Backend`: `npm run build` | Maksimal 1 panggilan. Jika tidak berubah, tidak perlu build backend. |

Ini **satu tahap final dengan satu build untuk masing-masing target yang berubah**, bukan tiga putaran build ulang. Jangan menjalankan ulang build yang gagal melalui command/tool lain. Catat jumlah panggilan aktual per target, hasil, dan artefak yang benar-benar tersedia. Artefak sebelum perbaikan source tidak boleh dilaporkan sebagai bukti source terbaru.

## Kriteria penerimaan

- [x] Riwayat Absensi Siswa mobile hanya umum, tanpa pemilih kategori atau dependensi kelas mengajar.
- [x] Halaman Absensi Siswa web hanya umum; label/subjudul jelas.
- [x] Riwayat pelajaran dapat dibuka dari area Absensi Mata Pelajaran pada mobile/web, termasuk saat hari ini tidak ada jadwal atau scan diblokir.
- [x] Form tambah/hapus pelajaran web tetap tersedia di area yang benar dan tidak menyentuh umum.
- [x] Filter bulan/tahun/kelas yang relevan, pagination, retry, dan request usang konsisten; regresi bulan teruji.
- [x] Riwayat lama, metadata scan, snapshot kelas umum, denominator, tenant/guru, serta idempotensi tetap benar.
- [x] Navigasi kembali, penghentian kamera, dan penyegaran setelah scan berfungsi.
- [x] Tes terarah, analisis, dan review selesai; batas uji manual dilaporkan jujur.
- [x] Build hanya satu tahap final, maksimal satu kali per target terdampak; jumlah panggilan dan hasil tercatat.
- [x] Dokumentasi Issue 041 diberi catatan bahwa keputusan UI dua kategori digantikan Issue 042, tanpa menghapus riwayat laporan/bukti lama.

## Laporan akhir AI pelaksana

Perbarui status issue/checklist berdasarkan bukti. Tulis ringkas: jalur navigasi sebelum/sesudah; file utama; perilaku filter/retry yang diperbaiki; kompatibilitas endpoint dan konfigurasi menu jika ada; perintah tes/analisis beserta hasil; jumlah build per target dan hasil/artefak; bukti UI/perangkat atau batasnya; serta pekerjaan yang benar-benar terhalang beserta alasannya. **Langsung tuntaskan pekerjaan tersisa yang dapat dikerjakan sebelum laporan akhir; jangan berhenti pada tawaran melanjutkan.**

## Laporan pelaksanaan

### Hasil dan jalur navigasi

- Mobile sebelum: tab **Riwayat** pada area siswa memiliki state gabungan dan pemilih **Mata Pelajaran/Umum**.
- Mobile sesudah: tab **Riwayat** pada area siswa selalu membuka **Riwayat Absensi Umum**. Aksi **Riwayat Mata Pelajaran** pada area **Absensi Mata Pelajaran** membuka halaman tersendiri yang dapat diakses meskipun `canScan` false atau jadwal hari ini kosong.
- Web sebelum: tab **Absensi Siswa** menggabungkan riwayat umum, riwayat pelajaran, form tambah, dan hapus melalui pemilih kategori.
- Web sesudah: tab **Riwayat Absensi Siswa** hanya membaca umum. Menu/tab **Absensi Mata Pelajaran** membuka modul pelajaran dengan riwayat, form tambah, dan hapus yang dipindahkan dari halaman umum.
- Mobile pelajaran tetap dibatasi sekolah sesi, jadwal milik pegawai sesi, dan kelas yang dipilih. Web tetap memakai cakupan pengelola sekolah existing. Tidak ada record database yang dipindahkan atau dihapus.

### File utama

- Mobile: `student_attendance_pages.dart`, controller, model riwayat/opsi, API/repository, dashboard, serta tes API/controller/page/dashboard.
- Web: `AbsensiSiswa.vue` untuk umum, modul baru `AbsensiMataPelajaran`, form pelajaran yang dipindahkan, registry tab, dan tes Vitest.
- Backend mobile: service/controller absensi siswa dan tes service/HTTP untuk endpoint opsi riwayat.
- Navigasi: `Backend/seeds/tab.seed.ts`, `Backend/seeds/subMenu.seed.ts`, tes seed, dan `Backend/scripts/sync-production-navigation.ts`.

### Filter, retry, dan request usang

Setiap halaman mempertahankan satu bulan efektif setelah bulan terpilih atau diterima server. Request daftar, pagination, retry daftar, dan retry opsi memakai bulan tersebut. Respons yang selesai terlambat tidak dapat mengganti bulan, filter, atau halaman terbaru.

Regresi dilindungi dengan memilih Oktober saat opsi kelas gagal, lalu retry opsi. Request pelajaran mengirim `month = 2026-10` dan navigator tetap menampilkan Oktober 2026. Perubahan tahun/kelas mengulang halaman pertama. Respons opsi tahun umum berjalan terpisah dari daftar umum, sehingga kegagalannya tidak menyembunyikan data.

### Kontrak API dan konfigurasi menu

- Endpoint lama `riwayat`, `riwayat-umum`, dan `kelas-riwayat` tetap tersedia untuk kompatibilitas client lama.
- Endpoint baru `GET /mobile/:uuid/absensi-siswa/opsi-riwayat` mengembalikan seluruh tahun ajaran sekolah pada sesi mobile tanpa query jadwal guru.
- Navigasi web memakai path existing `riwayat_absensi_mata_pelajaran`, dengan submenu **Absensi Mata Pelajaran** di bawah menu **Absensi**.
- Untuk menerapkan metadata menu pada instalasi yang ada tanpa reset/reseed menyeluruh, jalankan dari `Backend`: `npx ts-node scripts/sync-production-navigation.ts`. Script bersifat idempoten, hanya menyinkronkan tab/submenu, dan meneruskan akses setara kepada group/user yang sebelumnya dapat membuka area absensi siswa. Tidak ada role atau izin baru yang dibuat.

### Tes dan analisis

- Flutter API/controller/page/dashboard: 89 tes lulus, 18 tes lama yang memang `skip`.
- Jest backend mobile: 2 suite, 44 tes lulus.
- Jest seed navigasi: 18 tes lulus.
- Vitest web: 8 tes lulus pada halaman umum, halaman pelajaran/form/hapus, dan navigasi tab.
- `flutter analyze --no-pub`: tidak ada issue.
- Backend `tsc --noEmit --incremental false`: tidak ada error pada file Issue 042; perintah keluar dengan kode 1 karena error lama di spec/scratch di luar perubahan ini.
- Frontend `vue-tsc --noEmit -p tsconfig.app.json`: tidak ada error pada file Issue 042; perintah gagal karena error lama di komponen/service lain. Build produksi frontend tetap berhasil.

### Build final

| Target | Pemanggilan | Hasil | Artefak |
| --- | ---: | --- | --- |
| Backend | 1 | Berhasil | `Backend/dist/main.js` |
| Frontend | 1 | Berhasil | `Frontend/dist/index.html` dan chunk `AbsensiMataPelajaran-*.js` |
| Mobile | 1 | Berhasil | `Mobile/build/app/outputs/flutter-apk/app-release.apk` (70.043.232 byte, 66,8 MB) |

Build frontend mengeluarkan warning lama mengenai ukuran chunk, data Browserslist/caniuse yang lama, dan referensi `/images/pattern1.png`; build tidak gagal. Build APK memerlukan 164 detik.

### Bukti UI dan batas

UI mobile diverifikasi melalui widget test, termasuk akses pelajaran saat scan diblokir, penghentian kamera sebelum membuka riwayat, kembali tanpa scan otomatis, dan filter bulan. UI web diverifikasi melalui Vitest DOM untuk pemisahan endpoint, filter, request usang, akses tab, serta form tambah/hapus. Belum ada uji manual pada perangkat fisik atau browser nyata pada sesi ini.

Tidak ada pekerjaan implementasi yang masih terhalang.
