# Issue 040 - Ubah Absensi Siswa Mobile Menjadi Scan QR Code

## Status dan tujuan

- Status: `IMPLEMENTASI SELESAI; BUILD APK RELEASE BELUM TERBUKTI`.
- Prioritas: `HIGH`.
- Tanggal: 23 November 2026.
- Cakupan: absensi siswa pada mobile, API mobile, penyimpanan kehadiran, QR siswa, dan pengujian terkait.
- Referensi: Issue 025 (API absensi mobile), 028 (jenis absensi umum), 030 (jadwal umum), 033 (jadwal pelajaran), dan 038 (tahun ajaran aktif).

Ganti proses pencatatan absensi siswa di mobile dari memilih status secara manual dan menyimpan batch menjadi **scan QR Code siswa, lalu langsung tersimpan sebagai Hadir**. Pegawai/guru menentukan konteks absensi terlebih dahulu. Jangan mengubah absensi pegawai.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Sudah terdapat perubahan lokal terkait issue lain; pertahankan semuanya. Jangan reset, clean, stash, atau menimpa perubahan pengguna.
2. **Langsung implementasikan sampai selesai dan jangan terlalu banyak bertanya.** Ikuti keputusan dan asumsi kerja di issue ini. Pilihan rutin tentang nama, komponen, endpoint, fixture, dan library mengikuti arsitektur repository tanpa meminta konfirmasi berulang.
3. **Jika ada langkah atau checklist dalam cakupan yang belum dikerjakan dan masih dapat dikerjakan, langsung kerjakan.** Jangan berhenti pada rencana, mock UI, TODO, atau tawaran melanjutkan nanti.
4. Bertanya hanya bila ada keputusan material tentang keamanan, data, atau perubahan sulit dibalik yang belum terjawab di sini, atau akses wajib tidak tersedia. Sambil menunggu, tuntaskan bagian independen.
5. Telusuri alur dan invariant sebelum mengedit. Reuse perilaku yang sudah benar, perluas lapisan pemilik aturan, dan hindari service/framework generik atau duplikasi aturan frontend/backend.
6. Jangan commit, push, deploy, memigrasikan produksi, reset database, atau menjalankan seed penuh. Migrasi dan tes database hanya pada database pengujian terisolasi yang telah diperiksa targetnya.
7. **Build hanya sekali dalam satu tahap final setelah seluruh implementasi, tes terarah, analisis statis, dan review selesai. Jangan build per langkah, jangan build tiga kali, dan jangan menghasilkan APK sekaligus AAB sekaligus debug build.** Detail batas build ada di langkah 8.
8. Laporkan hasil secara jujur: perubahan, tes, migrasi, build yang benar-benar dijalankan, jumlah pemanggilan build, serta hambatan. Jangan mencentang pemeriksaan yang belum dilakukan.

## Keputusan pengguna yang wajib diterapkan

1. Tahun ajaran otomatis menggunakan **tahun ajaran aktif sekolah saat ini**; tidak ada dropdown pemilihan tahun ajaran.
2. Dropdown pertama adalah **Kategori Absensi**, berisi tepat dua pilihan: **Absensi Umum** dan **Absensi Mata Pelajaran**.
3. Jika memilih Absensi Umum, tampilkan dropdown lanjutan **Jenis Absensi Umum**, mengambil daftar jenis absensi umum sekolah.
4. Jika memilih Absensi Mata Pelajaran, tampilkan dropdown **Mata Pelajaran/Jadwal**, hanya berisi jadwal yang diampu pegawai/guru yang login, pada tahun ajaran aktif, dan pada hari tersebut.
5. Label jadwal menampilkan mata pelajaran, kelas, serta jam mulai–selesai. Dua jadwal dengan nama pelajaran sama tetap merupakan pilihan berbeda berdasarkan ID jadwal.
6. **Baru setelah jenis absensi umum atau jadwal pelajaran dipilih, proses scan dapat dilakukan.**
7. Identitas siswa dibaca melalui **QR Code**, bukan barcode garis, input NIS manual, pencarian siswa manual, atau pemilihan status per siswa.
8. Scan yang berhasil langsung mencatat Hadir dan scanner siap untuk siswa berikutnya; tidak memerlukan tombol Simpan batch.

## Asumsi kerja agar implementasi tidak tertahan

Asumsi berikut melengkapi detail yang belum dijawab pengguna; tulis juga pada laporan implementasi, jangan menyebutnya keputusan eksplisit pengguna.

- Aktif berarti `TahunAjaran.active = true` seperti Issue 038, bukan menebak dari tanggal, record terbaru, atau item pertama. Jika tidak ada tahun ajaran aktif, blokir pencatatan dan tampilkan arahan menghubungi admin. Jangan mengaktifkan tahun ajaran secara diam-diam.
- Tanggal dan hari berasal dari waktu server dalam timezone sekolah. Tidak ada pemilih tanggal lampau/masa depan. Validasi rentang tanggal tahun ajaran yang sudah berlaku tetap dipertahankan.
- Jadwal pelajaran difilter berdasarkan **hari**, tanpa menambah pembatasan hanya jam pelajaran yang sedang berlangsung. Jadwal pagi tetap tampil pada hari yang sama meskipun scan dilakukan siang.
- Absensi Umum berlaku untuk siswa aktif sekolah pada tahun ajaran aktif, lintas kelas. Pegawai yang memiliki akses fitur Absensi Siswa dapat memindai tanpa diwajibkan mempunyai jadwal mengajar. Pertahankan guard/izin akses existing.
- Hierarki Umum pada issue ini adalah **Kategori Absensi → Jenis Absensi Umum → Scan**. Pengguna belum meminta dropdown jadwal umum tambahan. Jangan otomatis menambah pemilihan kelas, jam, atau jadwal umum yang menghambat alur ini.
- Kehadiran umum dibedakan berdasarkan sekolah + tahun ajaran + jenis umum + tanggal sekolah + siswa. Satu jenis pada tanggal yang sama menghasilkan maksimal satu catatan per siswa. Beberapa sesi dalam satu jenis/hari bukan cakupan issue ini; jangan menebak sesi dari jam atau menautkan ke jadwal umum secara acak.
- Tidak menandai siswa yang belum scan sebagai Alpa. Tidak menambah cron, perhitungan terlambat, absensi pulang, izin/sakit melalui scan, atau pengenalan wajah.
- Kartu QR yang sudah ada harus ditelusuri terlebih dahulu. Jika belum ada, sediakan QR siswa minimum yang benar-benar dapat diterbitkan dan ditampilkan/diunduh melalui area data siswa sekolah yang sudah ada. Jangan menyelesaikan scanner dengan QR fixture saja. Tidak perlu mendesain sistem cetak kartu massal.
- Scanner membutuhkan koneksi. Jangan mengklaim sukses sebelum respons server, dan jangan membuat antrean offline dalam issue ini.

## Temuan source saat penyusunan

Temuan berasal dari pembacaan file, bukan verifikasi aplikasi/database berjalan. Periksa ulang source terbaru sebelum implementasi.

| Lokasi | Kondisi / pekerjaan yang relevan |
| --- | --- |
| `Mobile/lib/features/attendance/presentation/student_attendance_pages.dart` | Saat ini memilih kelas dan jadwal, memilih status siswa per halaman, lalu tombol Simpan. Di file yang sama terdapat riwayat; pertahankan aksesnya. |
| `Mobile/lib/features/attendance/presentation/student_attendance_controller.dart` | Pemilik state pilihan kelas/jadwal, roster, status, dan save; ubah sesuai state kategori/pilihan/scanner. |
| `Mobile/lib/features/attendance/data/attendance_api.dart`, `attendance_repository.dart`, `models/attendance_models.dart` | Lapisan kontrak API dan model yang perlu mengikuti scan dan opsi bertingkat. |
| `Mobile/pubspec.yaml` | Belum terdapat dependensi scanner QR; gunakan package scanner Flutter yang terawat dan kompatibel dengan platform target repository. |
| `Mobile/test/attendance_api_test.dart` | Tes API mobile yang dapat diperluas; cari juga tes controller/widget yang relevan. |
| `Backend/src/mobile/absensi/mobile-student-attendance.controller.ts` | Prefix `mobile/:uuid/absensi-siswa`, guard mobile; tersedia kelas, kelas-riwayat, riwayat, roster GET dan save batch POST. |
| `Backend/src/mobile/absensi/mobile-student-attendance.service.ts` | Save existing memvalidasi pemilik jadwal, tanggal sekolah, hari, periode, siswa aktif/kelas, dan melindungi duplikasi dengan transaksi. Pertahankan invariant saat menambah scan. |
| `Backend/src/mobile/absensi/dto/attendance-query.dto.ts`, `attendance-support.ts`, `mobile-attendance.module.ts` | DTO, konteks sekolah/waktu, registrasi dependensi. |
| `Backend/src/mobile/absensi/*spec.ts` | Sudah ada unit, HTTP, dan integrasi absensi; gunakan struktur existing. |
| `Backend/prisma/schema.prisma` | Ada `Siswa`, `TahunAjaran.active`, `SubjectSchedule`, `PresensiSiswa`, `JenisAbsensiUmum`, dan `JadwalAbsensiUmum`. Siswa memiliki `tahun_ajaran_id`; telusuri constraint/relasi aktual sebelum merancang penyimpanan umum/QR. |
| `Backend/src/sekolah/jenis_absensi_umum/`, `jadwal_absensi_umum/`, `tahun_ajaran/`, `common/time/` | Master, aturan aktif, tenant, tahun ajaran, dan helper waktu yang harus digunakan kembali. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/` | Telusuri tempat aksi QR minimum bila penerbitan QR siswa memang belum tersedia. |

## Langkah implementasi berurutan

### 1. Audit alur dan tetapkan pemilik aturan

1. Telusuri dashboard/navigation mobile yang membuka Absensi Siswa, identitas pegawai login, guard akses, controller, repository, request, service, dan tabel sampai data tersimpan.
2. Telusuri format QR/kartu siswa existing di seluruh repository, tidak hanya mobile. Catat apakah sudah ada penerbitan QR dan cara validasinya.
3. Periksa integrasi Issue 038 pada working tree; gunakan resolver tahun ajaran aktif existing bila sesuai, jangan menyalin logika aktivasi.
4. Periksa semua pembaca/penulis presensi dan riwayat agar perubahan model tidak merusak absensi pelajaran atau data historis.
5. Tentukan perubahan terkecil yang lengkap. Jangan memaksa absensi umum menggunakan jadwal pelajaran palsu, ID nol, atau string catatan untuk menyimpan jenis umum.

### 2. Model data, migrasi, dan QR siswa

1. Gunakan kembali penyimpanan presensi pelajaran existing bila invariant sesuai. Untuk kehadiran umum, perluas model yang cocok atau tambah tabel khusus yang jelas kepemilikannya; jangan mengorbankan FK/keunikan agar semua masuk satu tabel.
2. Catatan baru menyimpan siswa, sekolah, konteks umum/pelajaran, tanggal sekolah, hubungan tahun ajaran yang dapat ditelusuri, waktu scan server, dan pegawai pencatat. Data historis tidak diubah menjadi catatan scan palsu.
3. Terapkan unique constraint database sesuai identitas absensi: pelajaran berdasarkan jadwal + tanggal + siswa dalam sekolah; umum berdasarkan asumsi kerja di atas. Cek aplikasi saja tidak cukup untuk scan bersamaan dari dua HP.
4. Pertahankan foreign key dan lindungi penghapusan master/siswa/jadwal yang sudah dipakai riwayat. Tambahkan migrasi baru yang mempertahankan data, bukan edit migrasi lama atau `db push`.
5. Reuse format QR existing jika sudah benar. QR harus dikenali server secara tegas, bukan parser bebas yang menerima sembarang ID dari URL/string/JSON.
6. Jika belum ada, gunakan identifier QR acak yang sulit ditebak, format berversi, dan pemetaan ke siswa di server; simpan dengan constraint unik. Jangan jadikan JWT login, password, NIS mentah, atau biodata lengkap sebagai payload QR. Jangan log payload QR penuh.
7. Untuk siswa lama, sediakan proses penerbitan aman dan idempoten pada jalur akses QR yang terotorisasi, sehingga tidak wajib seed/reset seluruh siswa. Penambahan siswa baru dan pembacaan QR berulang tidak mengganti QR tanpa alasan.
8. Penerbitan/tampilan QR harus dibatasi ke tenant dan izin pengelolaan siswa existing. QR hanya mengidentifikasi siswa; hak mencatat tetap berasal dari sesi pegawai, bukan QR.

### 3. Endpoint opsi kategori dan pilihan

1. Gunakan guard mobile existing dan konteks sekolah/pegawai terverifikasi. Jangan mempercayai `sekolah_id`, `pegawai_id`, tahun ajaran, atau UUID sekolah dari body.
2. Sediakan opsi melalui endpoint mobile, bukan membuka akses mobile ke endpoint admin sekolah.
3. Respons memuat tahun ajaran aktif, tanggal sekolah, timezone, dan opsi yang diperlukan. Gunakan pola envelope/error repository.
4. Opsi umum hanya memuat jenis aktif sekolah sendiri. Ambil seluruh opsi dengan pagination yang benar; jangan diam-diam hanya menampilkan halaman pertama.
5. Opsi pelajaran wajib difilter di backend: sekolah sesi + pegawai sesi + tahun ajaran aktif + hari sekolah hari ini. Jangan bergantung pada filter Flutter untuk otorisasi.
6. Ketiadaan jadwal pelajaran tidak menutup akses kategori Umum. Kondisi kosong memiliki pesan yang jelas.

### 4. Endpoint pencatatan satu scan

1. Input membawa kategori, ID jenis umum **atau** ID jadwal, serta payload QR. DTO menolak kedua konteks sekaligus, konteks yang hilang, tipe/ukuran tidak valid, dan kategori asing.
2. Server menetapkan status Hadir, pegawai, sekolah, tanggal, dan waktu scan. Jangan menerima status arbitrary atau tanggal pilihan client untuk scan.
3. Validasi ulang setiap request: tahun ajaran masih aktif, tanggal valid, jenis umum masih aktif/milik sekolah, atau jadwal masih milik guru/hari/tahun ajaran tersebut. Opsi yang pernah dimuat bukan bukti otorisasi saat save.
4. Resolve QR hanya dalam sekolah sesi. Siswa harus aktif dan terdaftar pada tahun ajaran aktif. Untuk pelajaran, siswa juga harus berada pada kelas jadwal yang dipilih.
5. Gunakan transaksi dan proteksi konkurensi yang konsisten dengan perubahan tahun ajaran/jadwal existing. Aktivasi tahun ajaran baru tidak boleh menghasilkan campuran konteks lama/baru dalam satu scan; jangan membuat urutan lock yang menyebabkan deadlock dengan Issue 038.
6. Insert pertama menghasilkan sukses. Request ulang atau scan bersamaan pada identitas absensi sama menghasilkan `sudah tercatat`, bukan baris kedua atau error 500. Jangan menimpa waktu scan pertama maupun pegawai pertama pada retry.
7. Jika record existing berstatus Izin/Sakit/Alpa atau status berbeda, jangan diam-diam menimpanya menjadi Hadir. Kembalikan konflik yang jelas dan arahkan koreksi melalui alur berwenang existing.
8. Respons minimal membedakan `tercatat` dan `sudah_tercatat`, serta memuat nama siswa, kelas, konteks absensi, dan waktu tercatat. Error harus cukup jelas untuk membedakan QR tidak valid, siswa tidak sesuai, konteks tidak tersedia, dan gangguan jaringan/server tanpa membocorkan data tenant lain.
9. Jangan menghapus endpoint batch lama tanpa menelusuri client pemakainya. Pertahankan kompatibilitas client/riwayat existing yang masih sah; UI mobile baru hanya memakai scan. Jangan mengklaim sistem scan-only pada seluruh API lama jika yang diubah adalah alur mobile.

### 5. Ubah UI dan state mobile

1. Tampilkan tahun ajaran aktif dan tanggal sebagai informasi, dropdown Kategori Absensi, lalu dropdown sesuai kategori. Tidak ada dropdown kelas tambahan.
2. Pilihan konteks awal kosong; jangan diam-diam memilih item pertama dan langsung memulai kamera.
3. Mengganti kategori menghapus pilihan anak dan menghentikan scanner. Mengganti konteks mengosongkan feedback lama; pemindaian dimulai lagi melalui aksi Scan setelah pilihan valid.
4. Tombol Scan nonaktif sampai konteks valid. Setelah ditekan, tampilkan kamera dan ringkasan kategori/jenis atau pelajaran/kelas/jam yang sedang digunakan.
5. Hapus pemilihan status siswa serta tombol simpan batch dari alur pencatatan baru. Daftar hasil scan/riwayat boleh ditampilkan sebagai informasi.
6. Saat satu QR sedang dikirim, cegah callback kamera mengirim request paralel yang sama. Tampilkan feedback nama siswa dan hasil, lalu lanjutkan ke siswa berikutnya. Debounce lokal tidak menggantikan constraint database.
7. Tangani QR yang terus berada di frame agar tidak membanjiri request/notifikasi; setelah frame berubah atau jeda wajar, QR dapat dicoba kembali dan server tetap idempoten.
8. Hentikan/release kamera ketika keluar halaman, aplikasi background, mengganti konteks, atau sesi berakhir. Tolak hasil async yang terlambat dari konteks lama; jangan menampilkan hasilnya sebagai hasil konteks baru. Cegah pergantian konteks saat request sedang diproses bila itu paling sederhana.
9. Tangani izin kamera ditolak, ditolak permanen, kamera tidak tersedia, loading, daftar kosong, tahun ajaran tidak aktif, koneksi putus, timeout, dan error server. Tidak ada feedback sukses palsu. Retry setelah timeout aman bila request pertama ternyata tersimpan.
10. Bila tanggal sekolah/tahun ajaran berubah atau server menolak konteks usang, hentikan scan dan muat ulang opsi. Jangan terus memakai pilihan kemarin.
11. Pertahankan gaya komponen existing, ukuran layar kecil, text scaling, label aksesibilitas, dan navigasi kembali. Hindari reload seluruh dashboard jika cukup konten absensi.

### 6. Riwayat dan kompatibilitas

1. Pertahankan riwayat pelajaran lama beserta statusnya; riwayat historis tidak dibatasi hanya tahun ajaran aktif.
2. Pastikan catatan scan umum dapat dibaca kembali melalui riwayat dengan label jenis/tanggal/siswa, dan catatan pelajaran tetap memperlihatkan jadwal/kelas.
3. Terapkan scope pembacaan yang sesuai: riwayat pelajaran mengikuti izin pengajar existing; riwayat umum mengikuti akses fitur sekolah yang sudah diverifikasi. Jangan memperluas akses lintas sekolah.
4. Perbarui tipe respons, serializer/Swagger, client, dan tes yang terdampak secara konsisten. Jika penerbitan QR memerlukan perubahan frontend, batasi ke aksi QR siswa tersebut.

### 7. Tes terarah dan review sebelum build

Gunakan suite existing dan tambahkan tes yang membuktikan perilaku berikut. Tes mock tidak menggantikan pembuktian unique constraint/konkurensi database.

- Opsi umum terfilter tenant/status, dapat dipakai pegawai tanpa jadwal mengajar.
- Opsi pelajaran hanya milik guru login, tahun ajaran aktif, dan hari sekolah; jadwal pada jam lain di hari sama tetap tersedia.
- Tanpa tahun ajaran aktif, tidak ada scan yang tersimpan. Tidak ada fallback ke tahun ajaran lain.
- QR valid mencatat Hadir; QR rusak/asing, tenant lain, siswa nonaktif, tahun ajaran berbeda, dan kelas salah ditolak tanpa insert.
- Satu scan umum dan satu scan pelajaran tersimpan dalam konteks yang benar; jenis/jadwal berbeda tidak saling dianggap duplikat.
- Scan berulang, retry setelah timeout, dan dua request bersamaan hanya menghasilkan satu catatan; waktu/pencatat pertama dipertahankan.
- Record existing Izin/Sakit/Alpa tidak tertimpa.
- ID konteks milik tenant/guru lain, jenis nonaktif setelah opsi dimuat, perubahan hari, serta pergantian tahun ajaran saat proses ditangani benar.
- Widget/controller: scanner terkunci sebelum pilihan lengkap, pilihan anak reset, request tidak berulang saat in-flight, izin kamera gagal, jaringan gagal, hasil konteks lama diabaikan, dan lifecycle kamera ditutup.
- Riwayat umum baru dan riwayat pelajaran lama dapat dibaca dengan scope yang benar.
- Bila menambah penerbitan QR: akses terotorisasi, QR stabil, siswa lama dapat memperoleh QR, tenant lain ditolak.

Jalankan tes unit/HTTP/widget yang relevan, analisis Flutter, dan pemeriksaan TypeScript tanpa emit sesuai konfigurasi repository. Validasi migrasi dan tes konkurensi pada PostgreSQL terisolasi. Gunakan mock scanner untuk tes otomatis dan uji kamera fisik jika perangkat tersedia. Jika perangkat tidak tersedia, catat keterbatasan dan langkah uji manual tanpa mengklaim kamera sudah teruji.

### 8. Satu tahap build final

1. Selesaikan semua edit, dependency/lockfile, migrasi pengujian, tes, analisis, dan review diff terlebih dahulu. Hindari perintah yang diam-diam build aplikasi selama investigasi.
2. Catat target dan penghitung build sebelum mulai. Backend yang berubah dibuild **satu kali** dengan `npm run build` dari `Backend`.
3. Mobile dibuild **satu kali**: gunakan target proyek yang sudah ditetapkan; bila belum ada ketentuan, gunakan `flutter build apk --release` dari `Mobile`. Jangan lanjut membuat AAB, APK debug, atau target platform lain.
4. Frontend hanya dibuild jika source frontend benar-benar berubah untuk penyediaan QR; jalankan `npm run build` dari `Frontend` **satu kali**. Jangan build frontend jika tidak terdampak.
5. Maksud satu tahap final adalah maksimal satu pemanggilan build untuk setiap komponen yang memang berubah, bukan tiga putaran build ulang. Semua dilakukan setelah pekerjaan siap.
6. Bila build gagal, simpan error, lakukan perbaikan yang dapat dibuktikan lewat tes/analisis tanpa build, dan laporkan bahwa artefak final belum terbukti. **Jangan menjalankan build kedua tanpa instruksi baru pengguna.** Jangan meminta izin rebuild hanya agar bisa mencentang checklist.

## Checklist penerimaan

- [x] Alur kategori → jenis umum/jadwal pelajaran → scan berjalan tanpa memilih status/simpan batch.
- [x] Tahun ajaran otomatis berdasarkan `active`, tanggal/hari berdasarkan timezone sekolah.
- [x] Umum tersedia untuk pegawai berizin tanpa ketergantungan jadwal mengajar.
- [x] Pilihan pelajaran sesuai guru login, tahun ajaran aktif, dan hari itu; label pelajaran/kelas/jam jelas.
- [x] QR siswa nyata tersedia atau jalur penerbitan minimum selesai, bukan fixture saja.
- [x] Kamera tidak aktif sebelum konteks dipilih dan lifecycle/permission ditangani.
- [x] Scan langsung menyimpan Hadir dan memberi feedback identitas siswa.
- [x] Validasi tenant, siswa aktif, tahun ajaran, pemilik jadwal, kelas, dan jenis aktif dilakukan server.
- [x] Duplikasi/retry/konkurensi aman melalui constraint database; status existing tidak tertimpa.
- [x] Migrasi mempertahankan data lama dan proteksi relasi.
- [x] Riwayat umum tersedia dan riwayat pelajaran lama tetap dapat dibaca sesuai izin.
- [x] Tes terarah, analisis statis, dan pengujian database relevan memiliki bukti.
- [x] Build hanya pada satu tahap final, maksimal sekali per komponen terdampak; jumlah dan hasil dicatat.
- [x] Tidak ada bagian implementasi dalam cakupan yang sengaja ditinggalkan tanpa hambatan nyata.

## Laporan implementasi

Tanggal verifikasi: 23 November 2026.

### Perilaku yang berubah

- Absensi siswa mobile memakai alur `Kategori Absensi → Jenis Umum/Jadwal → Scan`, lalu setiap QR valid langsung dicatat `HADIR` oleh server.
- Tahun ajaran diambil dari `TahunAjaran.active`; tanggal, hari, dan waktu memakai timezone sekolah. Tidak ada pemilih tahun ajaran atau tanggal.
- Pilihan mata pelajaran hanya memuat jadwal milik pegawai sesi, tahun ajaran aktif, dan hari sekolah saat ini tanpa membatasi jam.
- Absensi umum memakai penyimpanan khusus dan tidak membuat jadwal pelajaran palsu.
- QR siswa memakai token UUID acak berversi `selanga:student:v1:<uuid>`, diterbitkan idempoten dari Daftar Siswa, dapat ditampilkan dan diunduh.
- Riwayat mobile dapat menampilkan riwayat mata pelajaran lama dan riwayat absensi umum.

### File utama

- Backend: `prisma/schema.prisma`, migrasi `20261123110000_add_student_qr_scan_attendance`, `mobile-student-attendance.service.ts`, DTO/controller absensi, serta `siswa.service.ts`/controller QR.
- Mobile: model/API/repository absensi, controller scanner, halaman absensi dan riwayat, widget `student_qr_scanner.dart`, konfigurasi izin kamera, dan dependency `mobile_scanner`.
- Frontend: `SiswaQrModal.vue`, utilitas `qr-code.ts`, aksi QR di Daftar Siswa, dan dependency `qrcode`.

### Asumsi yang diterapkan

- Satu jenis absensi umum pada tanggal dan tahun ajaran yang sama menghasilkan maksimal satu catatan per siswa.
- Absensi umum tidak menambahkan dropdown kelas, jam, atau sesi.
- Scan membutuhkan koneksi; tidak ada antrean offline atau status sukses sebelum respons server.
- Kartu QR minimum ditampilkan dan diunduh per siswa tanpa sistem cetak massal.
- Jika tahun ajaran aktif atau rentang tanggalnya tidak valid, scan diblokir dan pengguna diarahkan ke admin.

### Migrasi dan kompatibilitas

- Migrasi baru hanya menambah kolom/tabel/index dan tidak mengubah data historis.
- `PresensiSiswa` lama tetap dipakai untuk absensi mata pelajaran; kolom scan baru nullable.
- API batch lama tetap tersedia agar client lama tidak langsung rusak, tetapi UI mobile tidak lagi memakainya.
- Foreign key komposit, `Restrict`, dan unique constraint menjaga tenant serta identitas scan.
- Seluruh 11 migrasi berhasil diterapkan pada database uji terisolasi `selanga_mobile_attendance_test`.

### Tes dan analisis

- Backend Jest terarah: 50 tes lulus (`mobile-student-attendance.service.spec.ts`, `mobile-attendance.http.spec.ts`, `siswa.service.spec.ts`).
- Backend PostgreSQL terisolasi: 6 tes integrasi lulus, termasuk retry/dua request bersamaan untuk umum dan pelajaran, perubahan tahun ajaran aktif, status existing, dan siswa kelas salah.
- Mobile tes API/controller/widget scanner terarah: 26 tes lulus. `flutter analyze --no-pub` lulus tanpa issue.
- Frontend tes `SiswaQrModal` lulus 2 tes.
- Suite Mobile penuh masih memiliki 2 kegagalan lama di luar cakupan: `reports_controller_test.dart` (konteks kelas tidak dipertahankan) dan `login_screen_test.dart` (teks indikator sesi otomatis). Keduanya gagal juga saat dijalankan terpisah.

### Tindak lanjut review

- Scanner memakai `DetectionSpeed.normal`, sehingga QR yang sama dapat terdeteksi kembali setelah request gagal; controller menekan duplikat singkat setelah hasil sukses.
- Payload siswa yang berbeda saat request sebelumnya berjalan sekarang masuk antrean berurutan, tidak dibuang.
- Request scan membawa `date` dan `academic_year_id` yang terlihat di layar; server menolak konteks tanggal atau tahun ajaran yang sudah usang.
- Hasil scan sebelumnya dikosongkan saat request baru dimulai dan ketika request gagal, sehingga kegagalan siswa berikutnya tidak menampilkan identitas siswa sebelumnya.
- Kehadiran mata pelajaran lama tanpa `scanned_at` sekarang mengembalikan `recorded_at`, `recorded_time`, dan `recorded_time_available` secara jujur sebagai tidak tersedia.
- `finally` request scan memeriksa generasi konteks sebelum mengubah `_activePayload` atau `_scanInFlight`, sehingga request dari konteks lama tidak membuka kunci request baru.
- Tes regresi baru mencakup mode deteksi scanner, antrean dua payload, retry QR yang sama, konteks tahun ajaran berubah, pembersihan hasil gagal, timestamp historis, dan request lama yang selesai setelah request baru dimulai.

### Build

- Backend `npm run build`: dipanggil 1 kali, berhasil. Artefak `Backend/dist/main.js`.
- Frontend `npm run build`: dipanggil 1 kali, berhasil. Artefak `Frontend/dist/index.html`.
- Mobile `flutter build apk --release --no-pub`: dipanggil 1 kali, gagal pada `:mobile_scanner:compileReleaseKotlin` karena cache incremental Kotlin tidak dapat merelasikan source pub cache di drive C dengan workspace di drive D.
- Mitigasi `kotlin.incremental=false` dan compiler in-process sudah ditambahkan. Sesuai batas issue, build APK tidak dijalankan ulang; artefak APK belum terbukti dan belum tersedia.

### Batas uji perangkat

- Kamera fisik belum diuji karena tidak ada perangkat target pada sesi ini. Permission, error izin, lifecycle, single in-flight scan, dan perilaku scanner telah diuji dengan scanner mock.

## Format laporan akhir AI pelaksana

Tulis ringkas: perilaku yang berubah; file utama; keputusan/asumsi yang diterapkan; migrasi dan kompatibilitas; perintah tes beserta hasil; perintah build beserta jumlah pemanggilan/hasil; lokasi artefak jika berhasil; bukti uji perangkat atau batasnya; dan checklist yang benar-benar belum selesai beserta alasan konkret. Perbarui status issue berdasarkan bukti, bukan hanya karena kode sudah ditulis.
