# Issue 015 - Integrasikan Jam Kerja, Toleransi, dan Status Keterlambatan Presensi Pegawai

## Status dan Prioritas

- Status: `DONE` - seluruh temuan review diperbaiki, tes/regresi/integrasi lulus, dan build backend final berhasil.
- Severity: `MEDIUM`.
- Label audit: `PRES-WORKHOUR`.
- Label tambahan: `Backend`, `Frontend`, `Presensi`, `Data Integrity`, `Timezone`.
- Tanggal penyusunan: 19 November 2026.
- Tujuan: hasil keterlambatan dihitung satu kali saat pencatatan, memakai konfigurasi sekolah dan hari yang sesuai, disimpan, lalu dibaca secara konsisten oleh seluruh tampilan terkait.

## Instruksi Wajib untuk AI Pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Working tree saat penyusunan sudah berisi banyak perubahan pengguna. Jangan reset, clean, stash, atau menimpa perubahan yang tidak terkait.
2. **Langsung kerjakan implementasi, migrasi, pengujian, dan dokumentasi hasil sampai tuntas. Jangan terlalu banyak bertanya.** Gunakan keputusan bawaan dalam issue ini dan pola repository untuk detail rutin. Jangan berhenti pada rencana atau menawarkan pengerjaan tes nanti.
3. **Jika ada checklist dalam cakupan yang belum selesai dan dapat dikerjakan, langsung kerjakan.** Tandai checklist hanya setelah ada bukti. Jangan menyatakan selesai hanya karena kode sudah ditulis.
4. Bertanya hanya jika ada keputusan material yang bertentangan dengan kebutuhan ini, akses benar-benar menghalangi, atau tindakan produksi/data yang sulit dibalik. Teruskan pekerjaan independen ketika satu verifikasi terhambat. Catat hambatan secara jujur.
5. Telusuri perilaku dan invariant sebelum mengedit. Gunakan kembali mekanisme yang sudah memenuhi kebutuhan apabila kode telah berubah sejak issue dibuat. Perbaiki pemilik alur, jangan menyalin rumus ke controller, riwayat, laporan, atau frontend.
6. Tidak perlu dependency baru bila native runtime dan dependency terpasang sudah cukup. Jangan menambah antrean, cache konfigurasi, framework aturan presensi, atau service/interface generik tanpa kebutuhan nyata.
7. Jangan mengakses/mengubah database produksi, menjalankan reset database, menghapus atau mengonversi massal timestamp lama, deploy, commit, atau push. Pengujian database harus memakai database pengujian terisolasi.
8. **Build hanya dalam satu tahap final, setelah seluruh edit, tes terarah, pemeriksaan statis, dan review selesai. Jalankan build backend satu kali dan frontend satu kali bila frontend berubah.** Ini satu rangkaian validasi akhir, bukan tiga rangkaian build. Jangan build saat investigasi, tiap langkah, watch, atau menjalankan `build` dan `build-only` sekaligus.
9. Jika build final gagal, diagnosis dan perbaiki penyebab dalam cakupan tanpa mengulang build. Gunakan pemeriksaan tanpa emit/tes terarah bila diperlukan; laporkan kegagalan dan bahwa hasil perbaikan belum dibuktikan dengan build ulang. Jangan mengklaim build berhasil.
10. Prisma generate, validasi schema, tes, dan pemeriksaan tanpa emit bukan build aplikasi. Tetap jalankan yang diperlukan, secara terarah; jangan mengulang suite luas tanpa perubahan atau kegagalan yang membenarkannya.

## Temuan Terkonfirmasi dan Koreksi Audit

1. `Backend/src/sekolah/presensi/presensi.service.ts`, method `create()`, menyimpan `pegawai_id`, `presensi_date`, check-in, dan check-out. Tidak membaca `WorkTime` atau menghitung keterlambatan.
2. Nama bagian audit awal menyebut jalur tersebut sebagai presensi siswa. **Itu keliru: jalur ini adalah pencatatan presensi pegawai oleh admin sekolah.**
3. `Backend/src/sekolah/presensi_pegawai/presensi_pegawai.service.ts`, method `create()`, melakukan penyimpanan serupa untuk jalur akun pegawai. `getPresensiHistory()` memberi semua record presensi status tetap `Hadir`.
4. `Backend/src/sekolah/laporan_presensi/laporan_presensi.service.ts`, method `getReport()`, juga memberi status tetap `Hadir`. Format `HH:mm` sendiri bukan bukti bug; tidak adanya hasil evaluasi dan label tetap menjadi bukti setelah alur ditelusuri.
5. Model Prisma `Presensi` hanya menghubungkan pegawai/sekolah dan menyimpan waktu/lokasi. Belum ada hasil keterlambatan atau snapshot aturan. Sudah ada unique `[pegawai_id, presensi_date]`; pertahankan.
6. Model `WorkTime` dikonfigurasi per sekolah dan `WorkDay`, memiliki jendela check-in/check-out, tanpa toleransi atau jam masuk wajib terpisah. Unique `[sekolah_id, work_day_id]` sudah tersedia.
7. Form `WaktuKerjaFormModal.vue` menyebut `start_check_in` sebagai `Batas Awal Masuk` dan `end_check_in` sebagai `Batas Akhir Masuk`. Seed menggunakan 08:00 sampai 13:30. Jangan menganggap batas akhir check-in sebagai batas toleransi.
8. Presensi siswa sebenarnya memakai `AbsensiSiswaService` dan model `PresensiSiswa`: status per jadwal pelajaran, tanpa timestamp check-in. Enum saat ini `HADIR`, `IZIN`, `SAKIT`, `ALPHA`.
9. Parsing `new Date(date + 'T' + time + ':00')` tanpa offset serta format `moment(...)` tanpa zona eksplisit bergantung pada zona waktu proses. Locale `id` hanya mengubah bahasa, bukan zona waktu.
10. Penelusuran source, PrismaService, dan migration repository belum menemukan mekanisme keterlambatan alternatif. Temuan ini bukan klaim hasil pengujian runtime atau pemeriksaan database deployment.

## Cakupan dan Keputusan Bawaan

Keputusan berikut adalah spesifikasi issue untuk menghindari pertanyaan implementasi berulang. Jika ada aturan resmi repository yang bertentangan, catat dan selesaikan konflik material sebelum mengubah makna bisnis.

### A. Jalur yang diperbaiki

- Pencatatan presensi pegawai oleh admin dan melalui akun pegawai memakai satu pemilik proses pencatatan/evaluasi backend.
- Daftar/detail presensi, riwayat pegawai, laporan, ekspor laporan yang ada, dan ringkasan harian yang menampilkan status membaca hasil yang sama.
- Konfigurasi serta tampilan frontend terkait ikut diperbarui agar toleransi dapat diatur dan hasil dapat dilihat; jangan berhenti pada backend yang tidak bisa dipakai lewat UI.
- Presensi siswa per pelajaran tetap di luar implementasi issue ini. Jangan membuat jam check-in siswa dari `created_at`, menambah enum terlambat tanpa sumber waktu, atau mengklaim kriteria siswa telah terpenuhi. Kebutuhan siswa memerlukan keputusan terpisah: jam masuk sekolah atau jam mulai setiap pelajaran, dan cara merekam kedatangan sebenarnya.

### B. Makna jadwal dan rumus

- Pertahankan arti existing `start_check_in`/`end_check_in` sebagai jendela check-in. Jangan menambahkan penolakan di luar jendela sebagai efek samping issue ini.
- Tambahkan jam masuk wajib, misalnya `scheduled_start_time`, dan toleransi integer menit nonnegatif, misalnya `late_tolerance_minutes`, pada `WorkTime` per sekolah/hari.
- Untuk record jadwal lama, `scheduled_start_time` tetap nullable sampai admin mengisinya. Jangan otomatis menyamakan dengan batas awal jendela check-in karena itu dapat mengubah makna jadwal lama. Toleransi boleh default 0; toleransi saja belum membuat jadwal siap dievaluasi.
- Form create/edit menampilkan jam masuk wajib dan toleransi dengan jelas. Jadwal baru yang dibuat melalui aplikasi wajib mengisi jam masuk wajib. Jadwal lama yang belum lengkap diberi indikator agar admin melengkapinya.
- Batas tepat waktu = tanggal presensi + jam masuk wajib + toleransi, dalam zona sekolah. `check_in <= batas` berarti tepat waktu; `check_in > batas` berarti terlambat. Jangan membulatkan check-in sebelum perbandingan.
- Simpan pembeda keterlambatan terpisah dari kehadiran: pegawai terlambat tetap masuk hitungan hadir. Jangan mengubah izin/sakit/dinas luar menjadi hasil evaluasi jam masuk.
- Tidak perlu menambah perhitungan menit keterlambatan atau aturan shift lintas tengah malam dalam issue ini. Jika konfigurasi/tanggal tidak dapat ditafsirkan aman, berikan validasi atau hasil belum dievaluasi yang eksplisit, bukan tebakan.

### C. Hasil tersimpan dan data lama

- Gunakan hasil eksplisit, misalnya enum `ON_TIME`, `LATE`, `NOT_EVALUATED`; jangan memakai boolean default false yang membuat data lama tampak tepat waktu.
- Simpan snapshot minimum untuk hasil baru: jam masuk wajib yang dipakai, toleransi, zona waktu evaluasi, dan alasan bila belum dievaluasi. Nama field boleh disesuaikan pola repository. Jangan hanya menyimpan foreign key ke jadwal yang dapat berubah/dihapus.
- Seluruh field hasil dan snapshot ditulis bersama record presensi dalam satu operasi/transaksi yang sesuai. Jangan create dulu lalu update hasil secara terpisah sehingga kegagalan meninggalkan hasil parsial.
- Ambil konfigurasi terbaru yang sudah committed pada saat proses pencatatan membacanya. Satu evaluasi memakai satu snapshot konfigurasi yang utuh; jangan membaca jam masuk dan toleransi lewat query berbeda yang bisa menghasilkan campuran versi.
- Perubahan konfigurasi hanya memengaruhi pencatatan berikutnya. Record lama tidak dihitung ulang saat dibaca, termasuk presensi yang tanggalnya sama atau diinput mundur.
- Record lama diberi `NOT_EVALUATED` dengan alasan data historis belum tersedia; jangan backfill menggunakan jadwal terkini. Timestamp lama tidak diubah.
- Bila tidak ada jadwal aktif/konfigurasi lengkap untuk hari itu, presensi tetap bisa disimpan untuk menjaga alur existing, dengan `NOT_EVALUATED` dan alasan jelas. Jangan diam-diam memakai jadwal sekolah lain, hari lain, atau label tepat waktu.
- Periksa kalender libur existing. Jika tanggal memang libur menurut kalender yang dipakai aplikasi, jangan menandai terlambat berdasarkan jadwal mingguan; gunakan `NOT_EVALUATED` dengan alasan hari libur. Jangan membangun mesin kalender baru.

### D. Zona waktu dan otorisasi

- Gunakan zona IANA milik sekolah. Cari konfigurasi existing dahulu; bila belum ada, tambahkan field sekolah dengan default kompatibel `Asia/Jakarta` dan pilihan WIB/WITA/WIT pada pengaturan yang sudah ada. Default ini kebijakan baru untuk operasi berikutnya, bukan pernyataan zona historis semua data lama.
- Validasi zona yang didukung, tanggal kalender nyata, dan waktu rentang 00:00-23:59. Regex dua digit saja tidak cukup untuk menolak `25:99` atau tanggal mustahil.
- Parse input tanggal/jam sebagai waktu sekolah dan simpan instant yang benar; tanggal presensi tetap tanggal kalender sekolah (`@db.Date`). Jangan bergantung pada timezone OS/server, locale Moment, atau menambah offset secara manual dua kali.
- Sajikan waktu record yang sudah dievaluasi memakai zona snapshot agar perubahan zona sekolah tidak menggeser tampilan histori tersebut. Untuk record lama, gunakan fallback zona sekolah secara eksplisit dan dokumentasikan keterbatasannya; jangan mengklaim telah memperbaiki timestamp historis.
- Admin hanya boleh mencatat pegawai pada sekolahnya. Jalur akun pegawai harus mengambil identitas pegawai dari sesi, bukan mempercayai `pegawai_id` kiriman untuk mencatat orang lain. Jika DTO existing masih mengirim ID, validasi kesamaan atau turunkan ID dari sesi tanpa merusak kontrak respons.
- Pertahankan guard tenant sesi-vs-URL yang berlaku. Seluruh akses pegawai, jadwal, histori, dan laporan dibatasi sekolah terautentikasi; status hasil evaluasi dari client tidak boleh dipercaya/disimpan.

## Peta File yang Perlu Dibaca

| Area | File/lokasi |
| --- | --- |
| Schema dan migrasi | `Backend/prisma/schema.prisma`, `Backend/prisma/migrations/` |
| Konfigurasi jam kerja | `Backend/src/sekolah/waktu_kerja/` termasuk DTO, entity, controller, service, spec |
| Pencatatan admin | `Backend/src/sekolah/presensi/` termasuk validator pegawai/duplikasi |
| Pencatatan/riwayat pegawai | `Backend/src/sekolah/presensi_pegawai/` |
| Laporan dan ringkasan | `Backend/src/sekolah/laporan_presensi/`, `Backend/src/sekolah/ringkasan/` |
| Pengaturan zona sekolah | `Backend/src/sekolah/pengaturan_umum/`, schema `Sekolah`, entity pengaturan terkait |
| Tenant dan identitas sesi | Guard/decorator sekolah dan pegawai yang digunakan controller terkait |
| UI konfigurasi | `Frontend/src/modules/Sekolah/WaktuKerja/`, `Frontend/src/service/sekolah/waktu_kerja.ts` |
| UI pengaturan sekolah | `Frontend/src/modules/Sekolah/PengaturanUmum/`, service pengaturan terkait |
| UI presensi dan laporan | `Frontend/src/service/sekolah/presensi.ts`, `laporan_presensi.ts`; cari semua konsumennya dan pemanggil endpoint pegawai |
| Batas cakupan siswa | `Backend/src/sekolah/absensi_siswa/`, model `PresensiSiswa` |
| Pola tes | Spec presensi/waktu kerja/laporan/ringkasan existing, harness HTTP dan PostgreSQL terisolasi pada repository |

Nomor baris audit dapat bergeser. Cari nama fungsi/model dan semua pemanggilnya dengan `rg`, bukan bergantung pada nomor baris.

## Langkah Implementasi Berurutan

### 1. Petakan alur sebelum mengubah kode

1. Cari seluruh create/update/upsert `Presensi`, pembaca status, pemakaian `WorkTime`, kalender libur, dan pemformatan waktu/ekspor terkait. Bedakan seed dari endpoint produksi.
2. Baca controller, DTO, validator, guard, service, module, entity/serializer, dan spec. Pastikan dua jalur pegawai benar-benar mencapai pemilik logika yang sama setelah perubahan.
3. Periksa cara `WorkDay` merepresentasikan hari pada seed/database. Jangan mengasumsikan ID autoincrement sama dengan `Date.getDay()`; buat pemetaan deterministik sesuai data master dan tes Senin/Minggu.
4. Catat invariant: sekolah/pegawai benar, satu presensi per pegawai/tanggal, satu snapshot evaluasi, hasil histori tetap, dan ketepatan waktu tidak menghilangkan kehadiran.

### 2. Tambahkan schema dan migrasi yang aman

1. Tambahkan field jadwal, toleransi, hasil/snapshot presensi, serta zona sekolah bila belum tersedia, sesuai keputusan di atas. Perbarui type/entity yang mengimplementasikan model Prisma.
2. Buat migration baru secara aditif. Jangan mengedit migration yang sudah diterapkan atau menggunakan `db push` sebagai pengganti migration.
3. Periksa SQL terhadap data existing: jadwal lama boleh belum lengkap, presensi lama jelas belum dievaluasi, unique existing tetap berlaku, dan tidak ada rewrite timestamp/check-in lama.
4. Validasi schema dan generate Prisma client menggunakan script lokal yang tersedia. Uji migration pada database terisolasi yang berisi fixture data sebelum migrasi; jangan reset database aplikasi.
5. Dokumentasikan urutan rilis: migration dahulu, aplikasi baru sesudahnya; admin melengkapi jam masuk wajib. Rollback aplikasi tidak perlu menghapus kolom atau hasil histori.

### 3. Lengkapi API dan form konfigurasi

1. Perbarui DTO create/update, validasi server, entity, serta respons daftar/detail `WaktuKerja`. Update parsial tidak boleh mereset toleransi ke 0 tanpa permintaan.
2. Validasi format/rentang waktu dan toleransi integer >= 0. Pertahankan validasi duplikasi sekolah/hari. Error bisnis menjadi HTTP 400/404/409 yang sesuai, bukan dibungkus semuanya sebagai 500.
3. Tambahkan input jam masuk wajib dan toleransi pada form, payload, type frontend, serta indikator jadwal belum lengkap pada daftar.
4. Bila zona belum ada, tambah pilihan zona pada pengaturan existing dan whitelist field respons. Jangan mengekspos secret sekolah melalui penambahan entity/relasi.

### 4. Satukan pencatatan dan evaluasi

1. Extend pemilik proses presensi yang paling sesuai, misalnya service pencatatan presensi existing yang diekspor module dan dipakai jalur pegawai. Jangan menduplikasi `create()` dan rumus pada dua service.
2. Buat fungsi perhitungan kecil yang menerima input tervalidasi dan snapshot konfigurasi; biarkan service mengurus query sekolah/pegawai/hari/libur dan penyimpanan. Jangan membuat repository/interface tambahan untuk satu implementasi.
3. Validasi otorisasi dan input sebelum menulis. Ambil satu konfigurasi sekolah/hari yang tepat dan hitung hasil sesuai tabel pengujian.
4. Simpan waktu, hasil, alasan, serta snapshot secara atomik. Pertahankan unique database; tangani duplikasi termasuk request bersamaan sebagai konflik bisnis yang jelas, tanpa menimpa record lama.
5. Jika tidak ada jalur edit check-in existing, jangan menambah fitur edit/recalculate baru. Jika jalur edit ditemukan, jangan biarkan waktu berubah sementara hasil lama tetap; evaluasi ulang secara atomik dengan snapshot aturan record existing dan tes perilakunya. Data lama tanpa snapshot tetap belum dievaluasi.

### 5. Terapkan hasil yang sama ke pembaca dan UI

1. Daftar/detail admin, riwayat pegawai, laporan, ringkasan harian, dan ekspor yang tersedia harus membaca hasil tersimpan. Hapus penentuan keterlambatan terpisah dan label tetap yang menyembunyikan hasil.
2. Pertahankan makna status kehadiran `Hadir`. Tambahkan field/label keterlambatan tersendiri: `Tepat waktu`, `Terlambat`, `Belum dievaluasi`; tampilkan alasan ketika relevan. Permit mempertahankan statusnya.
3. Pastikan DTO/entity dengan `class-transformer` tidak membuang field baru. Pertahankan bentuk respons utama agar konsumen existing tidak rusak.
4. Total hadir tetap mencakup tepat waktu, terlambat, dan presensi belum dievaluasi. Bila menambah total terlambat, hitung hanya dari hasil `LATE` tersimpan; jangan mengurangi hadir atau memasukkan permit.
5. Sesuaikan type dan tampilan frontend terkait, termasuk badge/warna yang juga memiliki teks. Jangan membuat halaman atau mekanisme laporan baru.

### 6. Uji perilaku sebelum build

Gunakan fixture jadwal Senin jam masuk wajib 08:00, toleransi 15 menit, zona Asia/Jakarta. Jalankan kasus utama melalui kedua jalur pencatatan pegawai, lalu baca hasil melalui daftar/riwayat/laporan. Tabel ini adalah hasil yang diwajibkan, bukan hasil tes yang sudah dijalankan.

| Kasus | Hasil yang harus dibuktikan |
| --- | --- |
| Check-in 07:55 | `ON_TIME` |
| Check-in 08:00 | `ON_TIME` |
| Check-in 08:10 | `ON_TIME` |
| Check-in tepat 08:15 | `ON_TIME` |
| Check-in 08:16 atau 08:20 | `LATE` |
| Input instant 08:15:01 bila jalur menerima detik | `LATE`; fungsi evaluasi tetap diuji pada batas detik meski UI hanya HH:mm |
| Toleransi 0, check-in tepat 08:00 | `ON_TIME`; setelahnya `LATE` |
| Ubah toleransi 15 menjadi 30, catat pegawai lain pukul 08:20 | Record baru `ON_TIME`; record lama `LATE` tetap |
| Ubah jam masuk 08:00 menjadi 09:00, buat presensi berikutnya | Memakai 09:00; snapshot dan hasil lama tidak berubah |
| Ubah/hapus jadwal sesudah record tersimpan | Riwayat/laporan record tersebut tetap memakai hasil tersimpan |
| Hari tanpa jadwal, jadwal lama belum lengkap, atau hari libur | `NOT_EVALUATED` dengan alasan yang tepat, tanpa mengambil jadwal lain |
| Presensi legacy hasil migration | `NOT_EVALUATED`, tidak otomatis tepat waktu; timestamp tetap |
| WIB/WITA/WIT dan tanggal dekat pergantian hari | Hari kerja/tanggal mengikuti zona sekolah; instant tersimpan benar |
| Server berjalan dalam UTC dan zona berbeda | Input sekolah yang sama menghasilkan hasil identik; gunakan proses tes TZ terpisah bila perlu |
| Mapping Senin dan Minggu | Memilih `WorkDay` yang benar, bukan mengandalkan ID tanpa jaminan |
| Tanggal mustahil, 25:99, toleransi negatif/pecahan, zona invalid | HTTP 400; tidak ada record baru |
| Pegawai sekolah lain atau sesi-vs-URL berbeda | Ditolak tanpa query/write lintas tenant atau bocoran data |
| Pegawai login mengirim ID orang lain atau hasil `ON_TIME` palsu | Tidak bisa mencatat orang lain; hasil client tidak dipercaya |
| Dua request pegawai/tanggal sama | Hanya satu record; request lain konflik terkontrol sesuai unique existing |
| Permit izin/sakit/dinas luar dan ringkasan hadir | Label permit tetap, terlambat tetap hadir, tidak ada penghitungan ulang berdasarkan jam terkini |
| Simpan gagal | Tidak ada record presensi dengan hasil/snapshot parsial |

1. Perluas unit test terarah pada evaluator, konfigurasi, pencatatan, riwayat, laporan, dan ringkasan yang berubah. Hindari tes yang hanya menyalin implementasi.
2. Tambahkan tes HTTP dengan pola existing untuk kontrak kedua endpoint, otorisasi identitas/tenant, validasi, dan hasil yang sama saat dibaca laporan.
3. Gunakan PostgreSQL pengujian terisolasi untuk bukti migration data lama, persistensi hasil/snapshot, serta unique saat request bersamaan. Mock saja tidak membuktikan constraint atau konkurensi database.
4. Jalankan tes frontend bila harness tersedia; bila tidak, lakukan pemeriksaan type yang relevan dan uji manual form/status melalui alur existing. Jangan memasang framework tes baru hanya untuk perubahan ini.
5. Jalankan tes terarah sekali setelah perubahan siap; ulang hanya yang gagal/terdampak edit lanjutan. Catat perintah dan hasil aktual. Error lama di luar cakupan dilaporkan terpisah; jangan menyebut verifikasi penuh lulus jika tidak benar.

### 7. Review, lalu build satu tahap final

1. Review diff dan jalankan `git diff --check`, validasi Prisma, pemeriksaan type tanpa emit yang sesuai, serta pemeriksaan format terarah. Jangan menjalankan formatter/linter `--fix` untuk seluruh repository.
2. Pastikan tidak ada jalur produksi yang menulis `Presensi` tanpa evaluasi baru, rumus ganda di pembaca, kebocoran secret/tenant, atau migrasi yang mengarang hasil historis.
3. Setelah semua edit implementasi/tes selesai, jalankan `npm.cmd run build` dari `Backend` tepat satu kali. Bila frontend berubah, jalankan `npm.cmd run build` dari `Frontend` tepat satu kali dalam tahap final yang sama. Tidak ada build ketiga atau pengulangan putaran build.
4. Jika gagal, ikuti aturan build di awal issue. Isi hasil pelaksanaan dan risiko; jangan menutup issue dengan kegagalan verifikasi yang disembunyikan.

## Kriteria Penerimaan

- [x] Jam masuk wajib dan toleransi dapat dikonfigurasi per sekolah/hari melalui API dan UI, dengan validasi server.
- [x] Jendela check-in existing tidak disalahartikan sebagai jam masuk wajib atau toleransi.
- [x] Jalur admin dan akun pegawai menggunakan satu proses pencatatan/evaluasi yang sama.
- [x] Check-in sebelum, di dalam, tepat pada batas, dan setelah toleransi menghasilkan status sesuai spesifikasi.
- [x] Hasil dan snapshot tersimpan atomik; laporan/riwayat/daftar/ringkasan/ekspor terkait membaca hasil tersebut.
- [x] Perubahan jadwal/zona/toleransi berlaku untuk pencatatan berikutnya, tanpa mengubah hasil histori.
- [x] Data lama, jadwal tidak lengkap/tidak ada, dan hari libur memiliki hasil belum dievaluasi dengan alasan jelas.
- [x] Zona waktu eksplisit dan hasil tidak bergantung pada timezone server; tanggal sekolah serta mapping hari benar.
- [x] Isolasi tenant, identitas pegawai dari sesi, validasi input, dan unique pegawai/tanggal terjaga.
- [x] Pegawai terlambat tetap dihitung hadir; izin/sakit/dinas luar tidak berubah makna.
- [x] Migration teruji pada data lama di database terisolasi; tidak ada perubahan timestamp historis atau penghapusan data.
- [x] Tes terarah dan pemeriksaan terkait selesai; hasil aktual serta hambatan dicatat.
- [x] Build backend final setelah koreksi pengaturan; frontend tidak berubah pada putaran ini.
- [x] Dokumentasi pengisian jadwal lama, zona default, urutan rilis, dan keterbatasan histori tersedia.
- [x] Tidak mengklaim keterlambatan siswa telah diperbaiki; kebutuhan sumber waktu dan dasar jadwal siswa dicatat sebagai tindak lanjut terpisah.

## Hasil Pelaksanaan - Wajib Diisi AI Pelaksana

- Status implementasi: selesai dan terverifikasi, termasuk seluruh koreksi review lanjutan.
- File dan perubahan utama:
  - `Backend/prisma/schema.prisma` dan migration `20261119190000_add_presensi_evaluation`: `Sekolah.timezone`, `WorkTime.scheduled_start_time`, toleransi, enum hasil, serta field snapshot/alasan pada `Presensi`.
  - `Backend/src/sekolah/common/time/school-timezone.ts`: konversi waktu IANA, mapping hari dari nama, validasi tanggal/jam, dan evaluator batas toleransi.
  - `Backend/src/sekolah/presensi/presensi.service.ts`: pemilik tunggal pencatatan, transaksi `RepeatableRead`, validasi pegawai tenant, evaluator, snapshot atomik, dan konflik unique.
  - `Backend/src/sekolah/presensi_pegawai/`: jalur akun pegawai mendelegasikan ke `PresensiService` dan mengambil identitas dari sesi.
  - `Backend/src/sekolah/waktu_kerja/`, `pengaturan_umum/`: API jam masuk/toleransi/zona dan validasi server.
  - `Backend/src/sekolah/laporan_presensi/`, `ringkasan/`, `dashboard_pegawai/`: pembaca memakai hasil tersimpan dan menampilkan label/alasan.
  - Frontend Waktu Kerja, Pengaturan Umum, Riwayat Presensi, Laporan Presensi, Ringkasan, dan tema pegawai: input konfigurasi, indikator jadwal lama belum lengkap, total terlambat, dan badge hasil.
  - Endpoint admin Presensi/Waktu Kerja memakai `SekolahAdminGuard`. Endpoint pegawai menyediakan `/pegawai/waktu-sekolah`; helper frontend mengambil tanggal, jam, dan zona dari server sebelum mencatat.
  - GET Pengaturan Umum tetap dapat dibaca sesuai guard tenant, sedangkan PUT pengaturan, PATCH meta, dan POST hero memakai `SekolahAdminGuard`. Employee tidak dapat mengubah timezone/konfigurasi sekolah.
  - `UpdateWaktuKerjaDto` tidak lagi memakai `PartialType`; `ValidateIf` hanya mengizinkan `undefined`, sehingga nilai `null` tetap masuk validasi dan ditolak HTTP 400.
  - `UpdatePengaturanUmumDto.timezone` memakai `ValidateIf(value !== undefined)`, bukan `@IsOptional()`, sehingga `null`/nilai tidak didukung ditolak HTTP 400 tanpa membuat field opsional menjadi wajib.
- Pemilik logika bersama, field hasil/snapshot, dan alasan belum dievaluasi: `PresensiService.createEvaluatedPresensi()` menjadi satu-satunya jalur tulis produksi; field tersimpan adalah `attendance_evaluation`, `evaluation_reason`, `scheduled_start_time_snapshot`, `late_tolerance_minutes_snapshot`, dan `evaluation_timezone_snapshot`.
- Migration dan bukti kompatibilitas data lama: harness `test/prepare-presensi-migration-db.ps1` menerapkan empat migration lama, membuat row legacy dengan kolom lama, lalu menerapkan migration Issue 015. Row yang sudah ada sebelum migration berubah menjadi `NOT_EVALUATED` + `Data historis belum dievaluasi`, sementara `check_in_time` dan `check_out_time` tetap identik. Tidak ada penghapusan/backfill timestamp.
- Keputusan zona waktu dan bukti independensi timezone server: IANA `Asia/Jakarta` (default), `Asia/Makassar`, dan `Asia/Jayapura`. Unit test membuktikan 08:15 WIB/WITA/WIT menghasilkan instant berbeda yang benar dan evaluasi identik saat `TZ=UTC` maupun `America/New_York`.
- Tes unit/HTTP/database/frontend, perintah dan hasil aktual:
  - `npm.cmd test -- school-timezone.spec.ts presensi.service.spec.ts presensi.controller.spec.ts presensi.http.spec.ts presensi_pegawai.service.spec.ts waktu-kerja.service.spec.ts waktu-kerja.controller.spec.ts waktu-kerja.http.spec.ts laporan_presensi.service.spec.ts ringkasan.service.spec.ts ringkasan.controller.spec.ts pengaturan-umum.service.spec.ts pengaturan-umum.controller.spec.ts pengaturan-umum.http.spec.ts dashboard_pegawai.service.spec.ts --runInBand`: lulus, 14 suite dan 108 test.
  - HTTP tambahan membuktikan token pegawai mendapat 403 pada POST admin Presensi dan Waktu Kerja. Update `late_tolerance_minutes: null` dan `scheduled_start_time: null` menghasilkan 400 tanpa memanggil service.
  - HTTP pengaturan membuktikan employee mendapat 403 pada PUT timezone, `timezone: null` mendapat 400 tanpa memanggil service, field timezone yang tidak dikirim tetap diterima, dan admin tetap dapat menyimpan zona yang didukung.
  - Unit jam sekolah membuktikan instant `2026-11-22T23:10Z` pada `Asia/Jayapura` menjadi tanggal `2026-11-23` pukul `08:10`; komponen pegawai memakai payload server ini dan tidak lagi mengambil tanggal UTC perangkat.
  - Integration: database sementara baru; `test/prepare-presensi-migration-db.ps1` menerapkan migration lama, menyisipkan fixture legacy, lalu menerapkan migration Issue 015; `npx jest --config ./test/jest-presensi-integration.json --runInBand`: lulus 1 suite dan 6 test.
  - Bukti database: snapshot lama tidak berubah saat toleransi/jadwal diubah atau dihapus; request bersamaan untuk pegawai/tanggal sama menghasilkan satu record; pegawai tenant lain ditolak; histori, laporan, dan daftar admin membaca label hasil tersimpan.
  - Frontend tidak memiliki harness unit khusus; form/status diperiksa melalui perubahan komponen dan Prettier. `vue-tsc` global gagal karena masalah lama di luar cakupan (`lib.dom`, modul hilang, dan error di banyak komponen lain); tidak ada error baru yang menunjuk file Issue 015. Build frontend tetap menunggu tahap final.
- Pemeriksaan schema/type/diff:
  - `npx prisma format`, `npx prisma validate`, dan `npx prisma generate`: lulus.
  - Type-check backend terarah untuk evaluator, schema/entity, service, controller, report, ringkasan, dashboard, pengaturan, dan integration spec: lulus.
  - Prettier target: lulus. `git diff --check` dan pemeriksaan trailing whitespace file Issue 015: lulus.
- Build final backend setelah koreksi pengaturan, perintah/jumlah eksekusi/hasil: `npm.cmd run build`; satu eksekusi; lulus.
- Build final frontend: tidak dijalankan ulang karena tidak ada perubahan frontend pada putaran koreksi pengaturan ini; build frontend sebelumnya tetap lulus.
- Langkah konfigurasi/rilis dan rollback:
  1. Jalankan migration terlebih dahulu, deploy aplikasi baru sesudahnya.
  2. Admin membuka Waktu Kerja dan mengisi **Jam Masuk Wajib** pada setiap hari yang masih berstatus **Belum lengkap**. Jendela check-in lama tetap dipertahankan dan tidak dianggap toleransi.
  3. Periksa zona sekolah. Default migration adalah `Asia/Jakarta` untuk operasi berikutnya; ini bukan rekonstruksi zona historis.
  4. Record lama tetap `NOT_EVALUATED`. Tampilan historis memakai zona snapshot bila ada, fallback zona sekolah saat ini untuk record lama.
  5. Rollback aplikasi tidak perlu menghapus kolom/hasil histori. Aplikasi lama mengabaikan kolom baru; jangan rollback migration secara destruktif saat data baru sudah ada.
- Pekerjaan tersisa/hambatan: tidak ada pekerjaan fungsional tersisa untuk Issue 015. `vue-tsc` global masih gagal karena error lama di luar cakupan dan tidak diklaim lulus; build aplikasi aktual berhasil.
- Tindak lanjut siswa: tetap di luar issue. Acuan check-in siswa per pelajaran/sekolah dan sumber waktu kedatangan harus diputuskan pada issue terpisah.
