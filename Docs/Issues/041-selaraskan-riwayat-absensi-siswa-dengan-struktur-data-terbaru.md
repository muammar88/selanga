# Issue 041 - Selaraskan Riwayat Absensi Siswa dengan Struktur Data Terbaru

## Status dan tujuan

- Status: `SELESAI`.
- Prioritas: `HIGH`.
- Tanggal: 23 November 2026.
- Cakupan: riwayat siswa mobile, halaman Absensi Siswa web, API terkait, dan penyimpanan konteks historis absensi umum.
- Referensi: Issue 038 (tahun ajaran aktif), Issue 040 (scan QR absensi siswa).

Perbaiki riwayat agar sesuai dengan dua sumber data saat ini: `PresensiSiswa` untuk mata pelajaran dan `PresensiSiswaUmum` untuk umum. Pengguna harus memahami cakupan data, tahun ajaran, tanggal sekolah, waktu scan, pencatat, serta arti ringkasan. Riwayat umum baru harus mempertahankan informasi kelas saat pencatatan, meskipun kelas siswa kemudian berubah.

Issue ini merupakan instruksi implementasi. Sesi penyusunan issue hanya membaca source; belum menguji database atau aplikasi berjalan dan belum mengubah implementasi.

> **Catatan supersesi UI:** keputusan Issue 041 yang menempatkan Mata Pelajaran dan Umum dalam satu halaman atau pemilih kategori digantikan oleh Issue 042. Riwayat Absensi Siswa kini hanya untuk absensi umum, sedangkan riwayat mata pelajaran berada di area **Absensi Mata Pelajaran**. Perbaikan metadata, snapshot kelas, filter tahun, keamanan, dan perhitungan ringkasan dari Issue 041 tetap berlaku. Laporan dan bukti lama di bawah dipertahankan sebagai riwayat pelaksanaan.

## Instruksi wajib untuk AI pelaksana

1. Baca issue sampai akhir, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Working tree sudah berisi perubahan Issue 038–040 dan perubahan lain. Pertahankan semuanya; jangan reset, clean, stash, atau menimpa pekerjaan pengguna.
2. **Langsung kerjakan sampai selesai dan jangan terlalu banyak bertanya.** Keputusan di bawah adalah asumsi kerja yang boleh langsung diterapkan. Detail nama, komponen, fixture, dan penempatan tes mengikuti pola repository.
3. **Jika masih ada langkah atau checklist dalam cakupan yang belum selesai dan bisa dikerjakan, langsung kerjakan.** Jangan berhenti pada rencana, kode sebagian, atau tawaran melanjutkan. Gunakan bukti untuk menandai selesai.
4. Bertanya hanya jika ada keputusan material baru terkait hak akses, data, produksi, atau tindakan sulit dibalik yang tidak dijawab issue ini. Jika akses wajib terhalang, lanjutkan pekerjaan independen dan tulis hambatan konkret.
5. Telusuri pembaca/penulis dan invariant sebelum mengedit. Gunakan kembali helper zona waktu, pagination, tenant, serializer, UI, dan kontrak yang sudah benar. Perbaiki pemilik aturan; jangan menggandakan aturan di UI atau membuat framework/service generik.
6. Jangan deploy, commit, push, reset database, atau mengubah database produksi. Migrasi dan integrasi hanya pada database lokal/pengujian terisolasi. Jangan membuka isi kredensial pada log/laporan.
7. **Build hanya dalam SATU tahap final, setelah seluruh edit, tes terarah, analisis, dan review selesai. Masing-masing target aplikasi hanya boleh dibuild satu kali. Jangan menjalankan tiga siklus build.** Backend, frontend, dan APK adalah tiga target berbeda yang masing-masing dipanggil sekali dalam tahap final yang sama. Jangan menambah debug APK, AAB, Windows, atau target lain.
8. Bila build gagal, catat kegagalan dan batas verifikasinya; perbaikan yang jelas tetap dikerjakan dan diperiksa tanpa build ulang. Jangan mengklaim artefak sudah tervalidasi setelah source berubah. Jangan mengulang build tanpa instruksi baru pengguna.
9. Hindari output besar, tes suite penuh tanpa kebutuhan, dependency baru yang tidak perlu, dan pembacaan file yang sama berulang. Fokus pada bukti terkecil yang cukup.

## Temuan source dan peta file

Periksa ulang kondisi aktual sebelum implementasi; jangan menganggap semua temuan masih identik bila ada perubahan baru.

| Lokasi | Kondisi saat issue dibuat |
| --- | --- |
| `Backend/prisma/schema.prisma` | `PresensiSiswa` memiliki `scanned_at` dan `recorded_by_pegawai_id` nullable. Tahun ajaran pelajaran berasal dari `SubjectSchedule.tahun_ajaran_id`. `PresensiSiswaUmum` memiliki tahun ajaran, jenis, waktu scan, dan pencatat, tetapi belum menyimpan kelas saat scan. |
| `Backend/src/mobile/absensi/mobile-student-attendance.service.ts` | `getHistory()` membatasi sekolah/guru/kelas, tetapi belum mengambil waktu scan, pencatat, atau tahun ajaran jadwal. `getGeneralHistory()` membaca seluruh sekolah per bulan; kelas berasal dari `siswa.kelas` saat ini. Ringkasan kedua kategori memakai catatan tersimpan. |
| `Backend/src/mobile/absensi/mobile-student-attendance.controller.ts`, `dto/attendance-query.dto.ts` | Endpoint riwayat pelajaran/umum dan DTO filter existing. Perluas secara kompatibel. |
| `Backend/src/mobile/absensi/mobile-student-attendance.*spec.ts`, `mobile-attendance.http.spec.ts` | Tes service, HTTP, dan integrasi existing untuk diperluas. |
| `Backend/src/sekolah/absensi_siswa/` | API web hanya membaca `PresensiSiswa`. Telusuri controller/guard/entity/serializer sebelum memperluas respons. Jangan melewatkan field akibat serializer whitelist. |
| `Mobile/lib/features/attendance/models/attendance_models.dart` | Model riwayat pelajaran belum membawa metadata scan. Model umum mengabaikan tahun ajaran dan pencatat yang sudah dikirim server. |
| `Mobile/lib/features/attendance/data/attendance_api.dart`, `attendance_repository.dart` | Kontrak HTTP/repository yang harus mengikuti filter dan metadata baru tanpa membuang kompatibilitas. |
| `Mobile/lib/features/attendance/presentation/student_attendance_pages.dart` | Riwayat sudah memiliki kategori Mata Pelajaran/Umum, bulan, kelas pelajaran, pagination, dan ringkasan. Metadata scan/tahun ajaran belum lengkap. |
| `Mobile/lib/features/attendance/presentation/student_attendance_controller.dart` | Pembungkus akses kelas-riwayat/riwayat umum; pertahankan alur scanner Issue 040. |
| `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart` | Pemilik navigasi tab; periksa lifecycle agar masuk kembali ke Riwayat mengambil data terbaru. |
| `Frontend/src/modules/Sekolah/AbsensiSiswa/AbsensiSiswa.vue` | Hanya tabel pelajaran. Kolom Waktu Kehadiran membaca `presensi_date`, yaitu tanggal tanpa jam. |
| `Frontend/src/service/sekolah/absensi_siswa.ts` | Client web existing untuk diperluas. Form tambah dan aksi hapus pelajaran harus tetap bekerja. |

## Keputusan perilaku yang langsung diterapkan

### A. Arti catatan dan ringkasan

1. Pertahankan dua kategori dan dua tabel. Jangan menyatukan tabel, membuat jadwal palsu, atau menyimpan jenis umum dalam `note`.
2. Satu record pelajaran berarti satu siswa pada satu jadwal dan tanggal; satu record umum berarti satu siswa pada satu jenis, tanggal, dan tahun ajaran sesuai unique constraint existing. Jumlah record bukan jumlah siswa unik atau jumlah hari.
3. Persentase tetap `jumlah HADIR / seluruh record hasil filter × 100`. Beri label **Hadir dari catatan tersimpan** dan penjelasan **Siswa yang belum tercatat tidak termasuk perhitungan**. Untuk total nol, tampilkan tanda kosong/pesan tidak tersedia, bukan 0% yang dianggap hasil pengukuran.
4. Contoh wajib: baru 5 dari 30 siswa discan, seluruhnya Hadir → `5 catatan`, `100% dari catatan tersimpan`; jangan menulis seluruh kelas hadir atau mengubah 25 siswa lain menjadi Alpa.
5. Jangan membuat Alpa otomatis, roster historis, denominator wajib hadir, penutupan sesi absensi, atau rekap kehadiran kelas penuh. Itu membutuhkan aturan bisnis terpisah. Empat hitungan Hadir/Izin/Sakit/Alpa tetap didukung untuk record yang memang tersimpan.
6. Semua hitungan/summary menggunakan filter yang sama dengan daftar dan mencakup seluruh halaman. Jangan menghitung dari item halaman aktif.

### B. Cakupan akses dan filter

1. Mobile pelajaran tetap **Riwayat jadwal mengajar saya**: sekolah sesi + pemilik jadwal guru sesi + kelas terpilih. Jangan memperluas ke seluruh guru dalam kelas.
2. Mobile umum tetap **Riwayat absensi umum sekolah** sesuai perilaku existing. Tampilkan cakupan tersebut secara jelas. Jangan diam-diam mengubah menjadi Riwayat scan saya atau memberi hak akses baru. Pertahankan guard existing; data sekolah lain selalu ditolak/tidak terlihat.
3. Web mengikuti hak akses pengelola absensi sekolah existing, mencakup pelajaran dan umum milik sekolah tersebut. Jangan menggunakan endpoint admin sekolah dari sesi mobile.
4. Pertahankan filter bulan. Tambahkan filter tahun ajaran opsional pada kedua kategori, dengan default **Semua tahun ajaran**. Riwayat tidak boleh dibatasi otomatis ke tahun ajaran aktif.
5. Opsi tahun ajaran memakai sumber terotorisasi existing, termasuk tahun tidak aktif; muat semua halaman bila sumber dipaginasi. Gunakan endpoint mobile yang sesuai atau perluas endpoint konteks riwayat existing jika akses mobile belum tersedia.
6. Filter tahun pelajaran berasal dari jadwal, bukan `siswa.tahun_ajaran_id` saat ini. Jadwal lama tanpa tahun ajaran tetap terlihat ketika memilih Semua, dengan label **Tahun ajaran tidak tersedia**. Filter ID tertentu hanya memuat relasi tahun tersebut.
7. Perubahan kategori/filter mengulang halaman ke 1 dan menampilkan data yang cocok. Request lama tidak boleh menimpa pilihan terbaru. Filter ID tahun sekolah lain tidak boleh memberikan data atau metadata tenant lain.

### C. Metadata dan kebenaran historis

1. Setiap item menampilkan nama siswa, tanggal sekolah, konteks kategori (mapel/jadwal atau jenis umum), status, tahun ajaran, waktu scan, dan pencatat jika tersedia. NIS dan catatan dipertahankan bila ada.
2. Waktu scan berasal dari `scanned_at`, diformat memakai zona waktu sekolah. `presensi_date` hanya tanggal. Jangan mengganti waktu scan kosong dengan `created_at`, `updated_at`, jam jadwal, tengah malam, atau waktu perangkat.
3. Untuk record lama/manual tanpa scan, tampilkan **Waktu scan tidak tersedia** dan **Pencatat tidak tersedia** jika memang null. Guru pemilik jadwal berbeda konsep dengan pegawai pencatat; label dan field harus membedakannya.
4. Tahun ajaran pelajaran dibaca melalui jadwal; umum melalui relasi yang sudah tersimpan. Perluas select/API/model/UI sampai nilai benar-benar tampil.
5. Untuk umum baru, simpan snapshot nama kelas saat scan dan penanda yang membedakan snapshot tersedia dari record lama. Gunakan kolom sederhana sesuai pola schema, misalnya `class_name_at_scan String?` dan `class_snapshot_available Boolean @default(false)`. Scan baru selalu mengisi flag true, termasuk siswa tanpa kelas (nama null).
6. Makna tampilan: flag true + nama → kelas saat scan; flag true + nama null → **Tanpa kelas saat scan**; flag false → **Kelas saat scan tidak tersedia**. Jika kelas terkini tetap ditampilkan, labeli eksplisit **Kelas saat ini**; jangan menyajikannya sebagai kelas historis.
7. Jangan backfill kelas lama dari kelas terkini dan mengklaimnya sebagai snapshot historis. Migrasi hanya menambah kolom nullable/default aman; record lama tetap tidak diketahui.
8. Snapshot ditulis atomik bersama insert scan. Retry/duplikat tidak menimpa snapshot record existing setelah siswa pindah kelas. Pertahankan idempotensi, unique constraint, FK, tenant, transaksi, dan perlindungan scan bersamaan Issue 040.
9. Riwayat pelajaran tetap memakai kelas jadwal. Jangan mengganti dengan kelas siswa terkini. Issue ini tidak membangun sistem snapshot seluruh nama siswa/guru/master; dokumentasikan batas bahwa nama relasi lainnya masih mengikuti master saat dibaca.

## Langkah implementasi berurutan

### 1. Audit dan susun kontrak kecil sebelum edit

1. Telusuri dari navigasi → halaman → controller/repository → API → service → Prisma. Cari seluruh penulis `presensiSiswaUmum` termasuk fixture/import/seed yang relevan.
2. Baca guard, entity/serializer, helper waktu, DTO pagination, dan tes existing. Catat kontrak respons lama yang wajib dipertahankan.
3. Pastikan hasil penelusuran mencakup enam masalah: denominator, metadata scan, tahun ajaran, kelas historis umum, kejelasan cakupan, dan kelengkapan web.
4. Tentukan field tambahan dan gunakan penamaan konsisten. Pertahankan field lama jika masih dipakai client lama; field kelas historis harus eksplisit, bukan mengubah arti `siswa.kelas` tanpa penjelasan.

### 2. Schema dan migrasi snapshot kelas umum

1. Tambahkan kolom snapshot/penanda dari keputusan C pada `PresensiSiswaUmum`; buat migrasi baru setelah migrasi Issue 040. Jangan mengedit migrasi lama, memakai `db push`, atau reset data.
2. Generate Prisma Client. Generate bukan build aplikasi.
3. Perbarui jalur insert scan dan fixture terkait. Pastikan respons duplikat membaca snapshot tersimpan, bukan konteks siswa yang baru dibaca.
4. Uji migrasi di database terisolasi: record lama utuh, snapshot lama tidak tersedia, scan baru dengan/tanpa kelas dapat dibedakan. Catat konsekuensi rollback kolom (snapshot baru akan hilang); jangan menjalankan rollback otomatis.

### 3. Backend mobile dan backend web

1. Perluas DTO filter tahun opsional dengan validasi integer positif, parsing query yang benar, dan pemeriksaan lingkup tenant. Jangan mempercayai sekolah/pencatat dari client.
2. Lengkapi select dan mapping riwayat pelajaran dengan tahun ajaran, `scanned_at`, pencatat, dan output waktu sekolah nullable. Lengkapi umum dengan snapshot kelas dan metadata yang sudah ada.
3. Pertahankan kontrak lama secara additive. Perbarui entity/expose/Swagger/type yang mengontrol respons sebenarnya, bukan hanya return object service.
4. Terapkan filter bulan/tahun/cakupan yang sama pada daftar, count, dan groupBy. Urutan pagination harus stabil dengan pembeda ID.
5. Tambahkan pembacaan riwayat umum untuk web di modul absensi sekolah yang bertanggung jawab, menggunakan guard/tenant dan envelope existing. Pertahankan default endpoint/list lama untuk pelajaran. Jangan membuat route umum bertabrakan dengan route `:id`.
6. Endpoint web umum bersifat baca pada issue ini. Jangan menambahkan tambah/edit/hapus umum tanpa kebutuhan; tombol mutasi pelajaran tidak boleh memanggil operasi pelajaran memakai ID record umum.
7. Reuse pemetaan item dan perhitungan summary jika cocok; jangan memaksa satu query generik untuk dua struktur berbeda atau menduplikasi aturan bisnis dalam controller.

### 4. Mobile: model, repository, halaman riwayat

1. Perluas model/API/repository untuk filter tahun dan field metadata. Nullable pada data historis harus benar-benar diterima parser tanpa error. Jangan mengubah kontrak scanner yang tidak perlu.
2. Tambahkan pemilih tahun, label cakupan, detail tahun/waktu/pencatat, dan keterangan denominator. Default kategori existing boleh dipertahankan; Umum tetap bisa dibuka ketika guru tidak memiliki jadwal/kelas.
3. Pisahkan kegagalan mengambil opsi kelas/tahun dari hasil daftar. Retry kegagalan inisialisasi harus memuat ulang opsi yang gagal, bukan hanya mencoba query riwayat tanpa kelas selamanya.
4. Pastikan loading/error/empty/pagination sesuai filter terbaru. Penjagaan generasi request dan pemeriksaan mounted/dispose tetap digunakan.
5. Pastikan masuk kembali ke tab Riwayat setelah scan berhasil memuat hasil terbaru sesuai lifecycle dashboard existing. Jangan polling atau memuat ulang seluruh dashboard. Jangan menyembunyikan riwayat umum karena daftar kelas kosong/gagal.
6. Uji layout layar sempit dan pembesaran teks; metadata panjang tidak overflow. Informasi kosong harus terbaca, bukan teks `null`.

### 5. Web: lengkapi halaman Absensi Siswa

1. Tambahkan pemilih kategori Mata Pelajaran/Umum, bulan, dan tahun ajaran pada halaman existing, memakai komponen yang tersedia. Semua tahun menjadi default; pencarian/pagination tetap bekerja sesuai kategori.
2. Pisahkan kolom **Tanggal Absensi** dari **Waktu Scan**. Pertahankan waktu pelajaran dan guru jadwal pada kategori pelajaran; tampilkan pencatat secara terpisah.
3. Untuk umum, tampilkan jenis absensi, kelas historis dengan fallback jujur, tahun ajaran, waktu scan, dan pencatat. Jangan tampilkan mapel/jam pelajaran palsu.
4. Pertahankan form tambah dan aksi hapus pelajaran. Sembunyikan aksi itu pada kategori umum. ID dari dua tabel bisa sama; state/row key dan handler harus menyertakan kategori bila dipakai bersama.
5. Jika halaman menampilkan summary/persentase, ikuti keputusan A sepenuhnya. Tidak wajib menambahkan dashboard/grafik baru hanya untuk issue ini.
6. Kegagalan request harus terlihat dengan retry yang berfungsi. Jangan meninggalkan data kategori sebelumnya seolah merupakan hasil request terbaru.

### 6. Tes terarah dan review sebelum build

Tambahkan/perbarui tes perilaku berikut pada suite existing; tes tambahan dibuat hanya jika belum ada bukti yang setara.

| Skenario | Bukti yang wajib ada |
| --- | --- |
| 5 siswa discan dari 30 | Summary 5 catatan dan 100% dari catatan tersimpan; tidak ada Alpa otomatis. |
| Tidak ada record dan lebih dari satu halaman | Persentase kosong saat nol; summary seluruh hasil filter konsisten dengan total, bukan halaman aktif. |
| Scan pelajaran baru dan record lama/manual | Jam/pencatat/tahun tampil benar; nullable lama tidak dipalsukan dan tidak membuat parser gagal. |
| Zona waktu sekolah berbeda | Jam mengikuti sekolah dan tanggal absensi tidak bergeser karena konversi perangkat. |
| Tahun aktif berubah/tahun tidak aktif dipilih/jadwal legacy | Riwayat lama tetap tersedia; filter tahun benar; legacy null terlihat pada Semua. |
| Tenant/guru berbeda | Sekolah lain tidak terlihat; pelajaran tetap jadwal guru sesi; umum tetap cakupan sekolah sesuai label. |
| Siswa umum pindah kelas lalu QR diulang | Record lama mempertahankan snapshot; retry tidak menimpa; record baru memakai kelas baru. |
| Siswa tanpa kelas dan record umum sebelum migrasi | Tanpa kelas saat scan dibedakan dari kelas historis tidak tersedia. |
| Umum tanpa kelas mengajar; opsi gagal; request berbalapan | Umum tetap bisa dibuka, retry memuat opsi ulang, hasil usang tidak menimpa filter terbaru. |
| Scan lalu kembali ke Riwayat | Catatan sukses muncul tanpa restart aplikasi. |
| Web kedua kategori dengan ID record sama | Render/handler tidak tertukar; mutasi umum tidak memanggil endpoint pelajaran. |

1. Jalankan Jest terarah untuk service/HTTP yang berubah, integrasi PostgreSQL terisolasi untuk migrasi/snapshot/idempotensi, Flutter test untuk model/API/halaman terkait, dan Vitest untuk halaman/client web terkait.
2. Jalankan analisis tanpa build: `flutter analyze --no-pub`; TypeScript backend dengan konfigurasi existing dan `--noEmit` (nonaktifkan incremental bila perlu). Untuk frontend pilih konfigurasi aplikasi aktual dan `vue-tsc --noEmit`; jangan memakai script `type-check` yang saat ini berisi `vue-tsc --build`.
3. Jalankan formatter hanya pada file yang disentuh. Review diff, serializer, keamanan tenant, field nullable, payload, loading, dan checklist. Perbaiki seluruh kegagalan relevan sebelum tahap final. Tes boleh diulang untuk perubahan/failure yang konkret.
4. Bila memungkinkan cek UI mobile/web. Jangan menyatakan uji perangkat/browser sudah dilakukan bila hanya memakai mock. Jangan memperbaiki kegagalan lama di luar cakupan tanpa hubungan dengan perubahan; catat bukti dan batasnya.

### 7. Satu tahap build final

Mulai tahap ini hanya setelah langkah 1–6 selesai dan tidak ada edit yang direncanakan. Gunakan package manager/toolchain repository yang sudah terpasang.

| Direktori | Perintah final | Batas |
| --- | --- | --- |
| `Backend` | `npm run build` | Tepat 1 pemanggilan bila backend berubah. |
| `Frontend` | `npm run build` | Tepat 1 pemanggilan bila frontend berubah. Jangan juga memanggil `build-only`. |
| `Mobile` | `flutter build apk --release --no-pub` | Tepat 1 pemanggilan bila mobile berubah. Jangan build APK debug/AAB/Windows tambahan. |

Ketiga aplikasi memang diperkirakan berubah. Ini satu tahap final untuk tiga target, bukan tiga putaran build ulang aplikasi yang sama. Siapkan dependency/Prisma lebih awal; jangan menyisipkan build saat persiapan. Catat hasil, jumlah panggilan, lokasi artefak yang benar-benar ada, dan error utama bila gagal. Jangan mengulang perintah gagal, termasuk lewat tool lain atau pipeline tersembunyi.

## Kriteria penerimaan

- [x] Mobile dan web membedakan riwayat umum/pelajaran sesuai tabel dan hak akses existing.
- [x] Label cakupan pelajaran guru dan umum sekolah jelas; isolasi tenant teruji.
- [x] Ringkasan menyebut catatan tersimpan; belum scan tidak otomatis Alpa; total/summary/filter/pagination konsisten.
- [x] Tahun ajaran tampil dan dapat difilter; riwayat tahun tidak aktif dan legacy tetap dapat dibaca.
- [x] Waktu scan dan pencatat tampil dari sumber yang benar; nilai historis kosong dijelaskan dengan jujur.
- [x] Tanggal absensi, waktu scan, jam pelajaran, guru jadwal, dan pencatat dibedakan.
- [x] Snapshot kelas umum baru tersimpan atomik dan tidak ditimpa retry; record lama tidak direkayasa.
- [x] Umum dapat dibuka tanpa kelas mengajar; loading/error/retry/request race dan kembali setelah scan berfungsi.
- [x] Web menampilkan kedua kategori; tambah/hapus pelajaran tetap berfungsi dan tidak salah menyentuh umum.
- [x] Migrasi non-destruktif, tes terarah, analisis, dan review selesai dengan bukti.
- [x] Build hanya satu tahap final, maksimal sekali per target; hasil dan jumlah pemanggilan tercatat.

## Laporan akhir yang wajib diperbarui AI pelaksana

Perbarui status issue dan checklist berdasarkan bukti. Isi ringkas: perubahan perilaku; file utama; kontrak/filter baru; migrasi dan penanganan data lama; keputusan cakupan dan denominator; perintah tes/analisis beserta hasil; jumlah pemanggilan build per target dan hasilnya; lokasi artefak; bukti UI/perangkat atau batas pengujiannya; serta pekerjaan yang masih terhalang beserta alasan konkret. **Langsung tuntaskan pekerjaan tersisa yang dapat dikerjakan sebelum menulis laporan akhir.** Jangan menandai selesai jika masih ada implementasi wajib yang belum dituntaskan.

## Laporan pelaksanaan

### Hasil

Riwayat mobile dan web sekarang membaca dua kategori sesuai sumbernya. Mata pelajaran tetap dibatasi ke jadwal milik guru sesi pada mobile dan sekolah pada web; kategori Umum tetap memakai cakupan sekolah. Keduanya menerima filter bulan dan tahun ajaran opsional. `Semua tahun ajaran` menjadi default sehingga jadwal legacy dengan tahun `null` tetap terlihat.

Respons additive memuat tahun ajaran, tanggal absensi, waktu scan terformat zona waktu sekolah, pencatat, serta penanda waktu tidak tersedia untuk record lama. Ringkasan menghitung seluruh hasil filter dan menampilkan label **Hadir dari catatan tersimpan** beserta penjelasan bahwa siswa yang belum tercatat tidak masuk denominator.

### File utama

- Backend mobile: `Backend/src/mobile/absensi/mobile-student-attendance.service.ts`, `dto/attendance-query.dto.ts`, controller, serta tes service/HTTP/integrasi.
- Backend web: `Backend/src/sekolah/absensi_siswa/absensi_siswa.service.ts`, controller, query DTO riwayat, dan entity.
- Mobile: model, API/repository, controller riwayat, halaman riwayat, serta tes API/page/dashboard.
- Web: `Frontend/src/modules/Sekolah/AbsensiSiswa/AbsensiSiswa.vue`, client `absensi_siswa.ts`, dan tes Vitest halaman.

### Kontrak dan filter baru

- Mobile pelajaran: `GET /mobile/:uuid/absensi-siswa/riwayat` menerima `kelas_id`, `month`, `tahun_ajaran_id`, `page`, dan `limit`.
- Mobile umum: `GET /mobile/:uuid/absensi-siswa/riwayat-umum` menerima `month`, `tahun_ajaran_id`, `page`, dan `limit`.
- Opsi riwayat: `kelas-riwayat` sekarang juga mengirim `academic_years` seluruh tahun sekolah, termasuk tahun tidak aktif.
- Web: `GET /sekolah/:uuid/absensi-siswa` menerima `category`, `search`, `month`, `tahun_ajaran_id`, `page`, dan `limit`; endpoint baca khusus `riwayat-umum` juga tersedia.
- Field lama dipertahankan. Metadata tambahan mencakup `recorded_at`, `recorded_time`, `recorded_time_available`, `recorded_by`, `tahun_ajaran`, `class_at_scan`, `current_kelas`, dan penanda snapshot.

### Migrasi dan data lama

Migrasi baru `Backend/prisma/migrations/20261123120000_add_general_attendance_class_snapshot/migration.sql` menambahkan `class_name_at_scan` nullable dan `class_snapshot_available` default `false`. Scan umum baru menulis nama kelas dan flag `true` dalam insert atomik. Retry tidak menimpa snapshot yang sudah ada.

Record lama tetap `class_snapshot_available = false` dan ditampilkan sebagai **Kelas saat scan tidak tersedia**. Kelas terkini, jika ditampilkan, diberi label **Kelas saat ini** dan tidak diklaim sebagai snapshot historis. Rollback kolom akan menghilangkan snapshot yang baru ditulis; rollback tidak dijalankan otomatis. Nama master siswa, guru, dan relasi lain tetap mengikuti data master saat dibaca; issue ini hanya mensnapshot kelas umum.

### Tes dan analisis

- Jest backend terarah: 3 suite, 53 tes lulus untuk service mobile, HTTP mobile, dan service web.
- Integrasi PostgreSQL 15 terisolasi: seluruh 12 migrasi berhasil, termasuk migrasi snapshot; 8 tes integrasi lulus untuk idempotensi, tenant, snapshot setelah pindah kelas, retry, record tanpa kelas, record legacy, dan scan bersamaan.
- Vitest web: 4 tes halaman lulus untuk dua kategori, ID record yang sama, filter tahun, error/retry, dan respons usang.
- Flutter API/page: 20 tes lulus. Flutter dashboard: 55 tes suite lulus dan tes khusus kembali ke Riwayat setelah keluar tab lulus.
- `flutter analyze --no-pub`: tidak ada issue.
- Backend `tsc --noEmit --incremental false`: tidak ada error pada file Issue 041; command tetap keluar dengan kode 2 karena error lama di modul lain yang tidak terkait.
- Frontend `vue-tsc --noEmit -p tsconfig.app.json`: tidak ada error pada file Issue 041; command tetap gagal karena error lama di komponen dan service lain.

### Build final

Masing-masing target dipanggil tepat satu kali dan berhasil:

| Target | Pemanggilan | Hasil | Artefak |
| --- | ---: | --- | --- |
| Backend | 1 | Berhasil | `Backend/dist/main.js` |
| Frontend | 1 | Berhasil | `Frontend/dist/index.html` |
| Mobile | 1 | Berhasil | `Mobile/build/app/outputs/flutter-apk/app-release.apk` (66,9 MB) |

Frontend build hanya mengeluarkan warning lama tentang ukuran chunk dan referensi `/images/pattern1.png`; build tidak gagal. APK release berhasil dibuat dalam 293,4 detik.

### Bukti UI dan batas

UI mobile diverifikasi melalui widget test, termasuk layout dashboard 320 px/teks besar yang sudah ada. UI web diverifikasi melalui Vitest DOM. Belum ada uji manual pada perangkat fisik atau browser nyata pada sesi ini.

Tidak ada pekerjaan implementasi yang masih terhalang.
