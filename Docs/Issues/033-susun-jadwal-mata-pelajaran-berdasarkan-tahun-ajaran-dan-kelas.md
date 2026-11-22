# Issue 033 — Susun Jadwal Mata Pelajaran Berdasarkan Tahun Ajaran dan Kelas

## Status dan tujuan

`SELESAI DI SOURCE; BUILD FINAL BERHASIL` — disusun 22 November 2026 berdasarkan diskusi pengguna.

Ubah pengelolaan **Jadwal Mata Pelajaran** menjadi **Tahun Ajaran → Kelas → Jadwal**. Jadwal kelas yang sama pada tahun berbeda harus tersimpan terpisah. Pergantian tahun tidak boleh menimpa jadwal tahun sebelumnya atau merusak referensi absensi.

Dokumen ini merupakan instruksi implementasi berikutnya. Pembuatan dokumen tidak berarti fitur sudah diimplementasikan atau diuji.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short`. Jangan menimpa perubahan pekerjaan lain. Saat issue ditulis, `Backend/seeds/subMenu.seed.ts` sudah berubah dan `deploy-4a085eb9.tar` belum dilacak; periksa keadaan aktual kembali.
2. **Langsung kerjakan seluruh bagian yang belum selesai dalam lingkup issue.** Gunakan kembali implementasi yang sudah benar, lengkapi sisanya, uji, dan perbarui checklist. Jangan berhenti pada rencana, membuat issue pengganti, atau menawarkan untuk melanjutkan pekerjaan yang sebenarnya bisa langsung diselesaikan.
3. **Jangan terlalu banyak bertanya.** Gunakan keputusan dan langkah dalam issue ini untuk pilihan rutin. Bertanya hanya bila ada keputusan material keamanan, data, biaya, kontrak publik, atau tindakan sulit dibatalkan yang belum terjawab. Hambatan satu alat tidak menghentikan bagian lain yang masih dapat dikerjakan.
4. Telusuri perilaku dan invariant sebelum mengedit: tab → halaman/modal → client API → guard/controller/service → Prisma → konsumen guru/absensi. Perubahan filter tampilan saja tidak menyelesaikan masalah penyimpanan tahun ajaran.
5. **Hanya SATU percobaan build TOTAL untuk seluruh issue, di AKHIR pekerjaan.** Target tunggal: `npm.cmd run build` di `Frontend`. Backend dibuktikan dengan tes dan TypeScript tanpa emit. Jangan menjalankan build Backend, Frontend, lalu Mobile tiga kali.
6. Selesaikan source, migrasi, tes, typecheck tanpa emit, review diff, dan smoke UI melalui dev server sebelum build final. Jangan menjalankan `build-only`, `nest build`, `vite build` langsung, `vue-tsc --build`, build Flutter/Gradle, rebuild Docker, atau push yang memicu CI. Jangan memakai startup yang diam-diam mengompilasi aplikasi sebagai cara menghindari batas build. Prisma generate/validate, tes, dan typecheck tanpa emit bukan build aplikasi.
7. Catat jumlah percobaan sebelum memulai build final. Jika gagal, baca log, perbaiki source dalam lingkup, gunakan tes/typecheck tanpa emit, lalu laporkan kegagalan. **Jangan menjalankan build kedua tanpa instruksi baru pengguna.** Jika source berubah sesudah build, laporkan bahwa artefak tidak lagi membuktikan source final.
8. Jangan reset database, menggunakan `db push` sebagai pengganti migrasi, menjalankan seed penuh, mengubah database produksi, commit, push, atau deploy tanpa permintaan pengguna. Uji migrasi hanya pada database terisolasi yang targetnya sudah dipastikan aman.
9. Jangan menambahkan dependency, framework CRUD, engine kalender, atau abstraksi generik baru bila pola yang ada cukup. Jangan melakukan refactor lintas fitur di luar kebutuhan issue.
10. Checklist harus berdasarkan bukti nyata. Bedakan source selesai, tes mock lulus, migrasi PostgreSQL terbukti, smoke UI, dan hasil build. Catat hambatan konkret tanpa mengklaim verifikasi yang tidak dijalankan.

## Keputusan lingkup agar implementasi tidak menunggu pertanyaan rutin

- Lingkup awal **per tahun ajaran dan kelas**, tanpa semester. Semester belum disepakati; jangan menambahkan field, tab, atau migrasi semester sekarang.
- Gunakan master `TahunAjaran` dan `Kelas` existing. `Kelas` tetap master kelas lintas tahun; tidak perlu menduplikasi kelas setiap tahun atau mengubah seluruh model siswa.
- Satu `SubjectSchedule` tetap satu mata pelajaran, guru, kelas, ruangan, hari, dan rentang jam. Tambahkan identitas tahun ajaran pada jadwal tersebut.
- Pertahankan tab `jadwal_mata_pelajaran` existing. Tahun ajaran dan kelas menjadi pemilih di dalam halaman, bukan menu/tab baru untuk setiap tahun atau kelas.
- Pilih tahun yang mencakup tanggal hari ini menurut timezone sekolah bila tepat satu ditemukan. Jika tidak ada atau ambigu, minta pemilihan melalui kontrol halaman, tanpa menebak tahun terbaru. Pilihan kelas awal kosong; setelah dipilih, baru tampilkan jadwalnya.
- Data lama belum diketahui milik tahun mana. **Jangan menebak berdasarkan `created_at`, tahun siswa, atau tahun saat migrasi.** Gunakan penanganan legacy pada langkah 2.
- Tidak termasuk salin massal jadwal, otomatis naik kelas, riwayat keanggotaan siswa per tahun, penjadwalan otomatis, perubahan desain Mobile, atau otomatis Alpa.
- Jumlah siswa existing adalah hitungan relasi kelas saat ini, bukan arsip peserta per tahun. Jangan menampilkan angka itu sebagai jumlah historis yang pasti; hilangkan kolom dari halaman ini atau beri label/keterangan jelas sebagai jumlah siswa kelas saat ini. Jangan membangun sistem riwayat siswa untuk menutup batas tersebut.

## Temuan awal dan peta file

Semua path relatif terhadap `D:\PROJECT\Selanga`. Verifikasi kembali source aktual sebelum implementasi.

| Area | File atau direktori | Temuan awal |
| --- | --- | --- |
| Registry tab | `Frontend/src/views/sekolah/components/registry/tabComponents.ts` | Tab `jadwal_mata_pelajaran` sudah memuat halaman existing. |
| Halaman | `Frontend/src/modules/Sekolah/JadwalMataPelajaran/JadwalMataPelajaran.vue` | Satu tabel campuran, pencarian/pagination; belum ada pemilih tahun/kelas. |
| Form | `Frontend/src/modules/Sekolah/JadwalMataPelajaran/components/JadwalMataPelajaranFormModal.vue` | Kelas dipilih di modal, tahun belum ada; modal ditutup lewat `finally` meskipun simpan gagal. |
| Client API | `Frontend/src/service/sekolah/jadwal_mata_pelajaran.ts` | `getAll(search, limit, page)` belum mengirim filter tahun/kelas. |
| Master | `Frontend/src/service/sekolah/tahun_ajaran.ts`, `daftar_kelas.ts` | Gunakan endpoint options existing; periksa bentuk respons dan metadata tanggal aktual. |
| Backend CRUD | `Backend/src/sekolah/jadwal_mata_pelajaran/` | Daftar difilter sekolah/search/pegawai; urutan `created_at`; DTO belum punya tahun. |
| Database | `Backend/prisma/schema.prisma` | `SubjectSchedule` memiliki `kelas_id`, belum `tahun_ajaran_id`; `Kelas` belum terikat tahun; `TahunAjaran` punya rentang tanggal. |
| Jadwal guru | `Backend/src/sekolah/jadwal_mengajar_pegawai/` | Query berdasarkan sekolah/guru, belum periode. |
| Dashboard guru | `Backend/src/sekolah/dashboard_pegawai/dashboard_pegawai.service.ts` | Menghitung `subjectSchedule`; periksa agar angka tidak mencampur tahun. |
| Absensi web | `Frontend/src/modules/Sekolah/AbsensiSiswa/components/AbsensiSiswaFormModal.vue`, `Backend/src/sekolah/absensi_siswa/` | Pilihan jadwal memakai API sama; jangan mencampur jadwal lama/baru. |
| Absensi Mobile | `Backend/src/mobile/absensi/mobile-student-attendance.service.ts` dan DTO terkait | Membaca jadwal untuk kelas, roster, simpan, dan riwayat; seluruh jalur perlu ditelusuri. |
| Validasi tanggal | `Backend/src/sekolah/common/time/`, `Backend/src/sekolah/tahun_ajaran/` | Gunakan timezone sekolah dan aturan tanggal existing, termasuk issue 016. |

## Perilaku akhir yang harus terlihat

Contoh penggunaan:

1. Admin membuka tab **Jadwal Mata Pelajaran**.
2. Bagian atas halaman menampilkan pemilih **Tahun Ajaran** dan **Kelas** dengan label yang jelas.
3. Admin memilih `2026/2027`, kemudian `X IPA 1`.
4. Tabel hanya berisi jadwal pasangan tersebut, berurutan Senin sampai Minggu, lalu jam mulai.
5. **Tambah Jadwal** membuka modal dengan tahun dan kelas sudah terisi sebagai konteks tetap. Admin memilih mata pelajaran, guru, ruangan, hari, jam mulai, dan jam selesai.
6. Setelah simpan sukses, modal menutup dan tabel dimuat ulang tanpa kehilangan pilihan tahun/kelas. Jika gagal, modal tetap terbuka, isian tetap tersimpan, dan pesan kesalahan terlihat.
7. Berpindah ke `2027/2028` tidak menampilkan jadwal `2026/2027`. Membuat jadwal baru tidak mengubah jadwal tahun lama.
8. Kembali ke tahun lama tetap menampilkan data lama, termasuk akses riwayat absensi yang sudah tersimpan.

## Langkah implementasi berurutan

### Langkah 1 — Konfirmasi alur dan kontrak existing

1. Baca file pada peta di atas, guard tenant/admin existing, entity serializer, DTO create/update, dan tes terkait.
2. Cari seluruh pemakaian `subjectSchedule` dan client `jadwalMataPelajaranService`; jangan hanya mengubah halaman utama.
3. Pastikan bentuk respons options tahun ajaran. Jika options belum mengembalikan tanggal, perluas respons dengan tanggal secara kompatibel atau gunakan endpoint existing yang menyediakan rentang; jangan mengambil hanya halaman pertama dengan batas arbitrer sebagai seluruh pilihan.
4. Catat pemilik state filter pada halaman dan cara pagination berjalan. Identitas sekolah selalu berasal dari sesi/guard terverifikasi, bukan body klien.

### Langkah 2 — Migrasi additive dan perlindungan data lama

1. Tambahkan `tahun_ajaran_id Int?` pada `SubjectSchedule`, relasi opsional ke `TahunAjaran`, relasi balik, serta index yang cocok untuk query sekolah/tahun/kelas. Nullable khusus untuk jadwal legacy; create baru tetap wajib tahun.
2. Buat migrasi SQL additive. Pertahankan ID jadwal, semua baris lama, dan FK `PresensiSiswa`. Jangan drop/recreate tabel atau menghapus jadwal tanpa tahun.
3. Jadwal lama tetap `NULL` sampai admin menetapkan tahun. Dalam halaman yang sama, sediakan mode **Belum ditetapkan tahun ajaran** untuk admin; tampilkan jumlah/data legacy dan aksi penetapan per jadwal. Mode ini terpisah dari pilihan tahun normal.
4. Aksi penetapan memilih satu tahun milik sekolah yang sama dan memperbarui baris existing. Jangan membuat salinan baru. Tampilkan ringkasan jadwal dan tahun tujuan sebelum konfirmasi.
5. Bila jadwal sudah punya absensi, validasi seluruh tanggal absensi masuk rentang tahun tujuan. Jika ada tanggal di luar rentang, tolak dengan pesan yang dapat ditindaklanjuti; jangan memindahkan/menghapus absensi atau membagi jadwal otomatis.
6. Setelah tahun ditetapkan, identitas tahun/kelas jadwal tidak dapat dipindahkan melalui edit biasa. Membuat periode/kelas berbeda dilakukan dengan jadwal baru. Legacy hanya boleh transisi `NULL → tahun yang valid`; cegah dua penetapan bersamaan saling menimpa dengan update bersyarat dalam transaksi.
7. Tahun ajaran yang dipakai jadwal tidak boleh dihapus secara cascade. Gunakan FK restrict/no action dan petakan konflik menjadi pesan domain yang jelas pada endpoint hapus tahun.
8. Sediakan catatan penerapan dan rollback: backup sebelum penerapan nyata; rollback source saja tidak mengembalikan skema/data; jangan menjalankan down migration destruktif otomatis. Uji skema kosong dan skema berisi legacy/absensi pada PostgreSQL terisolasi.

### Langkah 3 — Kontrak API, validasi, dan urutan yang benar

1. Create jadwal wajib menerima `tahun_ajaran_id` serta field existing. Tambahkan field tahun dan nama/rentangnya pada serializer respons seperlunya; jangan membocorkan objek relasi sensitif.
2. Tambahkan filter `tahun_ajaran_id` dan `kelas_id` pada endpoint daftar existing. Tambahkan pemilih legacy eksplisit, misalnya `belum_tahun_ajaran=true`, yang tidak boleh digabung dengan ID tahun. Validasi query lewat DTO/pola existing, termasuk integer positif, boolean ketat, page/limit, dan kombinasi filter.
3. Filter tahun/kelas diterapkan pada query database **sebelum pagination**; query `count` memakai kondisi identik. Pertahankan search dan filter guru. Jangan mengambil satu halaman campuran lalu memfilter/mengurutkan hanya di browser.
4. Urutkan seluruh hasil Senin–Minggu, lalu `start_time`, lalu `id` sebagai pemecah seri sebelum pagination. Periksa urutan enum PostgreSQL existing; jangan berasumsi alfabetis sama dengan urutan hari. Gunakan kemampuan database/pola existing yang aman bila urutan enum belum sesuai; parameterisasi SQL bila diperlukan.
5. Create/update/penetapan legacy wajib memverifikasi tahun, kelas, guru, mapel, dan ruangan milik sekolah yang sama. Query berdasarkan ID saja atau FK global saja tidak cukup. Tolak relasi lintas sekolah dan jangan percaya `sekolah_id` dari klien.
6. Gunakan otorisasi admin sekolah existing untuk perubahan jadwal. Pertahankan jalur baca guru yang sah; pemilihan ID jadwal tidak boleh memberikan akses ke guru/tenant lain.
7. Validasi `HH:mm` dan `start_time < end_time`. Edit harus memvalidasi hasil gabungan data lama dan patch, bukan hanya field yang dikirim. Jangan menerima perubahan tahun/kelas terselubung pada edit biasa.
8. Untuk jadwal yang sudah digunakan absensi, cegah perubahan identitas mapel/guru/ruang/hari/jam yang akan menulis ulang makna riwayat, serta cegah penghapusan; berikan 409 dan arahkan membuat jadwal baru. Jadwal tanpa absensi tetap dapat diedit/dihapus sesuai aturan. Pemeriksaan dan mutasi harus aman terhadap simpan absensi bersamaan, menggunakan transaksi/locking yang tepat dan FK sebagai perlindungan akhir.
9. Pertahankan struktur respons existing agar konsumen kompatibel. Jangan menyembunyikan 400/403/404/409 menjadi 500 generik. Tambahkan tes pemetaan error yang relevan.

### Langkah 4 — Halaman, filter, dan modal

1. Gunakan komponen pilihan/form/tabel/notifikasi existing. Tambahkan tahun dan kelas di atas tabel; hindari tabel jadwal campuran pada tampilan awal.
2. Jika master kosong, tampilkan petunjuk menambah tahun/kelas. Jika options gagal dimuat, tampilkan error dan retry; jangan menyatakan data kosong seolah request berhasil.
3. Pilih tahun otomatis hanya menurut aturan lingkup. Pilihan kelas menggunakan master sekolah existing, termasuk kelas yang jadwalnya belum ada. Jangan menganggap kelas dimiliki tahun tertentu karena skemanya belum demikian.
4. Ganti tahun: kosongkan kelas, data tabel, dan total serta reset halaman ke 1. Ganti kelas/search: reset halaman ke 1. Pagination berikutnya tetap membawa semua filter.
5. Jangan kirim daftar normal sebelum tahun dan kelas dipilih. Nonaktifkan tambah sampai konteks lengkap. Tampilkan konteks tahun/kelas secara jelas; kolom kelas berulang boleh dihilangkan.
6. Tangani request berurutan cepat dengan pembatalan atau penanda request terkini agar respons lama tidak menimpa pilihan baru. Tampilkan state loading/kosong/gagal secara berbeda.
7. Teruskan konteks tahun/kelas ke modal; tampilkan sebagai informasi tetap dan kirim ID valid pada create. Saat edit, gunakan identitas jadwal sebenarnya. Menutup modal atau mengganti konteks jangan membuat submit berpindah ke pasangan lain.
8. Perbaiki submit yang sekarang menutup modal pada `finally`: tutup/reset hanya setelah sukses; `finally` hanya memulihkan loading. Cegah submit ganda, tampilkan kesalahan backend, dan pertahankan isian saat gagal.
9. Tambahkan mode/aksi legacy sesuai langkah 2; sesudah penetapan sukses, muat ulang daftar legacy dan beritahu tahun tujuan. Jangan menganggap semua legacy sudah selesai hanya karena UI normal tidak menampilkannya.
10. Pastikan label, keyboard/fokus modal, pesan error, dan layout mobile mengikuti komponen aksesibel existing. Jangan merombak shell tab atau menjalankan seed penuh hanya untuk fitur ini.

### Langkah 5 — Sesuaikan konsumen jadwal dan absensi

1. Perbarui client API dengan opsi filter bertipe sambil menjaga pemanggilan existing tetap kompatibel. Telusuri dan ubah setiap pemanggil yang membutuhkan periode; jangan membiarkan pemanggil lama tanpa sengaja meminta semua tahun.
2. Jadwal mengajar dan hitungan dashboard guru memakai tahun yang mencakup tanggal sekolah hari ini. Tidak ada periode yang cocok menghasilkan state kosong yang jelas, bukan fallback ke semua tahun. Jika data periode ambigu, tampilkan error yang jelas; jangan mengambil baris pertama secara diam-diam.
3. Pilihan jadwal absensi web mengikuti tanggal presensi dan kelas yang relevan; tampilkan konteks tahun/kelas agar opsi tidak ambigu. API simpan memvalidasi tanggal berada dalam tahun jadwal dan siswa termasuk kelas yang diperbolehkan berdasarkan aturan existing.
4. Pada backend Mobile, periksa query kelas, detail jadwal, roster, simpan presensi, dan riwayat. Daftar operasional menggunakan periode tanggal relevan; simpan presensi harus memeriksa periode lagi di server, walaupun klien mengirim ID langsung. Gunakan helper timezone sekolah existing, bukan tanggal UTC/browser sebagai patokan.
5. Legacy tanpa tahun tidak boleh dipakai untuk **presensi baru** sampai ditetapkan. Data presensi lama tetap dapat dibaca melalui jalur riwayat yang terotorisasi; jangan memfilter seluruh riwayat hanya ke tahun hari ini. Tampilkan alasan bila penetapan diperlukan.
6. Riwayat tahun sebelumnya harus tetap terbaca walau jadwal itu tidak lagi tampil di daftar operasional. Jangan menjanjikan roster historis akurat: model siswa sekarang belum menyimpan riwayat keanggotaan per tahun. Pertahankan rekaman absensi existing dan laporkan batas ini.
7. Jaga bentuk kontrak Mobile tetap kompatibel bila perubahan server cukup. Bila perubahan source Mobile benar-benar dibutuhkan untuk menangani state periode/legacy, lakukan perubahan minimum dan tes/analyze tanpa membuat APK; target build tunggal tetap Frontend.

### Langkah 6 — Bukti terarah sebelum build

Jalankan tes yang membuktikan perilaku berikut; tambah pada suite existing bila cocok, tanpa menjalankan seluruh suite berulang kali tanpa alasan.

| Bukti | Skenario minimum |
| --- | --- |
| Pemisahan periode | Kelas sama, dua tahun, jadwal masing-masing; query satu pasangan tidak mencampur tahun/kelas/tenant lain. |
| Query/pagination | Filter diterapkan sebelum pagination, total benar, urutan Senin–Minggu/jam stabil melintasi halaman. |
| Validasi/akses | Tahun wajib pada create; angka/boolean/query tidak valid ditolak; relasi tenant lain ditolak; guru tidak mendapat hak perubahan admin. |
| Migrasi/legacy | Baris lama dan ID/FK absensi tetap utuh; legacy terlihat di mode khusus; penetapan valid berhasil; tanggal di luar tahun ditolak; dua penetapan bersamaan tidak saling menimpa. |
| Riwayat | Tahun yang digunakan tidak bisa dihapus; jadwal berabsensi tidak bisa diubah maknanya/dihapus; riwayat tahun lama tetap terbaca. |
| Konsumen | Web/Mobile/guru tidak memakai jadwal tahun lain; tanggal di batas awal/akhir tahun benar; legacy ditolak untuk presensi baru; akses riwayat tetap sah. |
| UI | Pilihan konteks, reset page/kelas, pencarian, response request lama diabaikan, tambah/edit, loading ganda dicegah, gagal simpan mempertahankan modal/isian, legacy dapat ditetapkan. |

Urutan pemeriksaan:

1. Prisma validate/generate sesuai kebutuhan, lalu uji migrasi PostgreSQL terisolasi. Jangan mencetak secret/connection string ke log.
2. Tes Jest terarah untuk modul yang berubah; tes frontend mengikuti runner yang benar-benar tersedia dalam repository. Periksa konfigurasi sebelum menjalankan, jangan menginstal framework baru hanya untuk issue.
3. Dari `Backend`, jalankan `npx.cmd tsc --noEmit --incremental false -p tsconfig.build.json`.
4. Dari `Frontend`, jalankan `npx.cmd vue-tsc --noEmit -p tsconfig.app.json`; jangan gunakan script `type-check` yang memakai `--build`. Jika ada error lama di luar lingkup, catat file dan bedakan dari error baru; tetap perbaiki error akibat issue ini.
5. Smoke melalui dev server tanpa build: pilih dua tahun/kelas, tambah/edit/hapus jadwal tanpa absensi, gagal submit, mode legacy, dan cek tampilan desktop/mobile. Gunakan data uji terisolasi; jangan mengubah data pengguna untuk demonstrasi.
6. Review diff, invariant, dan checklist. Pastikan semua perbaikan source sudah selesai sebelum melanjutkan.

### Langkah 7 — Satu build final dan laporan

1. Pastikan belum ada build yang dijalankan untuk issue ini. Catat penghitung **0/1**.
2. Jalankan **sekali** `npm.cmd run build` dengan working directory `D:\PROJECT\Selanga\Frontend`.
3. Simpan exit code dan ringkasan log. Warning stderr saja tidak membuktikan build gagal; periksa exit code proses asli dan output Vite, tanpa mengulang build hanya untuk memperbaiki wrapper/log.
4. Catat penghitung **1/1**, hasil, warning material, serta apakah artefak sesuai source final. Ikuti instruksi kegagalan pada awal issue jika diperlukan.
5. Perbarui status/checklist dengan jujur dan laporkan perubahan, tes, migrasi yang sudah/belum diterapkan, batas riwayat roster, hasil build, dan pekerjaan yang benar-benar terhambat. Jangan melakukan push/deploy sebagai bagian verifikasi.

## Revisi pasca-review

- Mobile memakai endpoint `absensi-siswa/kelas-riwayat` untuk pilihan kelas pada tab Riwayat. Endpoint ini mengambil seluruh kelas dari jadwal milik guru tanpa membatasi tahun berjalan, sehingga kelas yang hanya memiliki penugasan lama tetap dapat dibuka.
- Notifikasi penetapan tahun ajaran pada halaman dan modal jadwal sekarang memakai `notificationMessage` sebagai teks biasa. Nama tahun dari API tidak lagi dirender melalui `v-html`.
- Pembacaan daftar, detail, dan opsi absensi jadwal menurunkan kepemilikan dari sesi. Akun pegawai selalu dibatasi ke `pegawai_id` miliknya; `pegawai_id` query tidak dapat dipakai untuk membaca jadwal guru lain. Admin sekolah tetap dapat membaca jadwal tenant.
- Perubahan tanggal tahun ajaran berjalan dalam transaksi yang mengunci baris tahun dan seluruh jadwal terkait. Absensi di luar rentang baru ditolak, dan penyimpanan absensi bersamaan diserialisasi melalui lock jadwal yang sama.
- Penetapan tahun jadwal legacy sekarang mengunci tahun tujuan **sebelum** membaca rentang atau mengunci jadwal. Urutannya sama dengan update rentang tahun (`TahunAjaran` lalu `SubjectSchedule`), sehingga validasi tidak dapat memakai rentang yang sudah berubah. Tes PostgreSQL deterministik menahan penetapan setelah tahun dibaca, menjalankan penyempitan rentang secara bersamaan, lalu membuktikan update rentang menunggu dan ditolak.

## Kriteria penerimaan

- [x] Tab existing menampilkan alur Tahun Ajaran → Kelas → Jadwal tanpa menduplikasi menu.
- [x] Create baru wajib tahun; kelas sama pada tahun berbeda tersimpan terpisah.
- [x] Filter, pencarian, total, pagination, dan urutan hari/jam bekerja pada seluruh dataset yang relevan.
- [x] Modal memakai konteks tetap, mencegah submit ganda, dan tetap terbuka beserta isian saat gagal.
- [x] Migrasi additive mempertahankan jadwal/absensi lama, tanpa menebak tahun legacy.
- [x] Admin dapat menemukan dan menetapkan tahun legacy dengan validasi tanggal dan proteksi konkurensi.
- [x] Relasi tenant, izin perubahan, larangan pemindahan identitas, dan proteksi riwayat ditegakkan server.
- [x] Jadwal guru/dashboard serta jalur absensi web/Mobile mengikuti periode yang benar; riwayat lama tetap bisa dibaca.
- [x] Batas jumlah/keanggotaan siswa historis dijelaskan tanpa klaim yang tidak didukung model data.
- [x] Tes terarah, typecheck tanpa emit, smoke UI, dan bukti PostgreSQL dicatat sesuai hasil nyata.
- [x] Hanya satu percobaan build total di akhir, target Frontend; tidak ada build Backend/Mobile/CI tambahan.
- [x] Catatan akhir lengkap; tidak ada commit, push, deploy, atau migrasi produksi tanpa instruksi pengguna.

## Catatan pelaksanaan — wajib diisi AI pelaksana

- Status source dan file utama: selesai di source termasuk empat revisi pasca-review dan perbaikan urutan lock pada penetapan legacy. Perubahan utama berada di schema dan migrasi, modul jadwal mata pelajaran, halaman/modal jadwal, modal penetapan legacy, tahun ajaran options, absensi web/Mobile, endpoint kelas historis Mobile, jadwal guru, dashboard guru, client API Frontend, serta repository/UI Mobile.
- Migrasi dan database uji yang digunakan: migrasi `20261122120000_add_subject_schedule_tahun_ajaran` berhasil diterapkan pada database PostgreSQL terisolasi `selanga_issue033_test`. Schema kosong, kolom nullable, FK `ON DELETE RESTRICT`, dua index, baris legacy, dan FK absensi diuji. Database aplikasi utama belum dimigrasikan.
- Jumlah jadwal legacy dan hasil penetapan: fixture smoke terisolasi berisi satu jadwal legacy. Penetapan tahun berhasil tanpa mengganti ID jadwal, sedangkan fixture dengan absensi di luar rentang ditolak dan tetap memiliki tahun `NULL`. Angka ini bukan angka data pengguna/produksi.
- Tes dan typecheck beserta hasil aktual: setelah revisi, 119 tes Jest terarah lulus; 6 tes integrasi jadwal PostgreSQL lulus; 5 tes integrasi rentang tahun ajaran PostgreSQL lulus; 2 tes integrasi Mobile PostgreSQL lulus; seluruh 56 tes Vitest Frontend lulus; `flutter analyze --no-pub` Mobile tanpa issue; 72 tes Flutter untuk API absensi dan dashboard Mobile lulus. Setelah perbaikan lock penetapan, 101 tes fokus Jadwal/Tahun Ajaran dan 7 tes integrasi jadwal PostgreSQL kembali lulus; skenario deterministik lock tahun tujuan juga lulus. `npx tsc --noEmit --incremental false -p tsconfig.build.json` Backend lulus. Tes XSS memastikan pesan berisi tag HTML tetap tampil sebagai teks dan tidak membuat elemen `<img>`. Tes race PostgreSQL memastikan penyimpanan absensi dan penyempitan tahun ajaran bersamaan tidak menghasilkan absensi di luar periode.
- Smoke UI dan konsumen guru/absensi: smoke UI nyata sebelumnya berhasil melalui dev server untuk login, tahun/kelas, tabel, legacy, desktop, dan mobile. Revisi notifikasi diverifikasi dengan tes komponen; revisi Mobile diverifikasi dengan API test dan widget test yang memakai kelas historis saat daftar tahun berjalan kosong. Tes konsumen mencakup pembatasan kepemilikan guru, periode guru/dashboard, absensi berdasarkan tanggal/kelas, penolakan legacy, dan riwayat tahun lama.
- Jumlah percobaan build: **3/3**. Build dijalankan ulang setiap kali instruksi review baru mengubah source setelah artefak sebelumnya.
- Hasil build dan kecocokan artefak dengan source final: build final `npm.cmd run build` dari `Frontend` berhasil dengan exit code 0 dalam 45,36 detik dan menghasilkan ulang `dist/`. Tidak ada perubahan source aplikasi setelah build ini. Warning material tetap hanya ukuran beberapa chunk di atas 1000 kB, warning Browserslist/baseline, dan asset runtime `pattern1.png`; Vite melaporkan build sukses.
- Hambatan/batas pembuktian: migrasi belum diterapkan ke database aplikasi; penerapan nyata memerlukan backup dan jendela rilis. Roster siswa historis tetap tidak dapat direkonstruksi karena model siswa belum menyimpan riwayat keanggotaan kelas per tahun. Frontend typecheck global masih terhalang error lama di luar issue.
- Pekerjaan dalam lingkup yang masih tersisa: tidak ada. Build final sudah digunakan; artefak sesuai source final. Tidak ada commit, push, deploy, atau migrasi database aplikasi.
