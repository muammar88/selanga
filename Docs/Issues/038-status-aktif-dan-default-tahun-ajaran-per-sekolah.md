# Issue 038 - Status Aktif dan Default Tahun Ajaran per Sekolah

## Status dan tujuan

- Status: `SELESAI DIIMPLEMENTASIKAN` - implementasi awal dan koreksi review
  (lock konkurensi absensi serta opsi siswa gagal dimuat) telah diverifikasi.
- Prioritas: `HIGH`.
- Tanggal: 23 November 2026.
- Cakupan: database, backend sekolah, frontend tahun ajaran, dan pemakai default tahun ajaran yang terdampak.
- Referensi: Issue 016 untuk validasi tanggal, Issue 033 untuk jadwal mata pelajaran.

Tambahkan kolom boolean `active` pada tahun ajaran. Dalam satu sekolah, maksimal satu tahun ajaran aktif. Tahun ajaran aktif menjadi default pada pemilihan tahun ajaran. Aktivasi tahun ajaran baru atau lama otomatis menonaktifkan tahun ajaran lain milik sekolah yang sama. Sediakan switch pada kolom **Aktif** di tabel, serta pilihan aktif dalam form tambah/edit. Tombol Edit dan Hapus tetap tersedia.

## Instruksi wajib untuk AI pelaksana

1. Baca issue sampai selesai, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Pertahankan perubahan pengguna; jangan reset, clean, stash, atau menghapus berkas yang tidak terkait.
2. **Langsung kerjakan implementasi sampai selesai dan jangan terlalu banyak bertanya.** Gunakan keputusan dan asumsi dalam issue ini. Nama variabel, detail komponen, fixture, serta pilihan rutin mengikuti pola repository tanpa meminta konfirmasi.
3. **Jika masih ada langkah/checklist dalam cakupan yang belum dikerjakan dan dapat dikerjakan, langsung kerjakan.** Jangan berhenti pada rencana, implementasi sebagian, atau tawaran untuk melanjutkan nanti. Checklist selesai harus memiliki bukti.
4. Tanyakan hanya untuk keputusan material baru yang belum tercakup, akses wajib yang tidak tersedia, atau tindakan data/produksi yang sulit dibalik. Bila terhalang, lanjutkan bagian independen dan catat hambatan yang nyata.
5. Telusuri perilaku dan semua penulis/pembaca data dahulu. Gunakan kembali implementasi yang sudah benar dan perluas lapisan pemilik aturan. Jangan membuat service generik, dependency baru, atau endpoint tambahan jika endpoint update existing memadai.
6. Jangan deploy, commit, push, reset database, atau mengakses/mengubah database produksi. Migrasi dan tes integrasi dijalankan hanya pada database lokal/pengujian terisolasi.
7. **Build hanya dalam satu tahap final setelah semua edit, tes terarah, pemeriksaan tanpa emit, dan review selesai. Jangan build saat investigasi, setelah tiap langkah, atau menjalankan tiga siklus build.** Rincian tahap final ada di langkah 7.
8. Jangan menandai selesai hanya karena source sudah ditulis. Laporkan hasil tes, hasil build, jumlah pemanggilan build, dan batas verifikasi dengan jujur.

## Temuan source saat penyusunan

Temuan berikut berasal dari pembacaan source, bukan pengujian API atau database berjalan. Periksa ulang jika source berubah.

| Lokasi | Kondisi dan implikasi |
| --- | --- |
| `Backend/prisma/schema.prisma`, model `TahunAjaran` | Belum ada field `active`. Field `active` pada `Ppdb` adalah status entitas berbeda dan tidak boleh dipakai sebagai pengganti. |
| `Backend/src/sekolah/tahun_ajaran/tahun-ajaran.service.ts` | `create()` belum menyimpan status; `update()` belum mengatur pergantian aktif. `findAllOption()` menghitung `is_current` dari tanggal hari ini menurut zona waktu sekolah. |
| Service yang sama | Update tanggal sudah memakai transaksi dan lock tahun ajaran/jadwal untuk melindungi absensi. Penghapusan sudah menolak relasi jadwal, siswa, dan PPDB. Perlindungan ini harus dipertahankan. |
| `Backend/src/sekolah/tahun_ajaran/tahun-ajaran.controller.ts` | Sudah ada `POST`, `PUT :id`, list, detail, options, dan delete; dilindungi `JwtSekolahAuthGuard` serta `SekolahTenantGuard`. Gunakan endpoint update existing untuk switch. |
| `dto/create.dto.ts`, `dto/update.dto.ts`, `entities/tahun-ajaran.entity.ts`, `entities/find-all-option.entity.ts` pada modul tersebut | Kontrak input/output perlu diperluas. Serializer options memakai expose whitelist; field baru harus benar-benar muncul pada JSON. |
| `Frontend/src/modules/Sekolah/TahunAjaran/TahunAjaran.vue` | Tabel berisi nama, tanggal mulai/akhir, dan aksi Edit/Hapus. Belum ada switch. |
| `Frontend/src/modules/Sekolah/TahunAjaran/components/TahunAjaranFormModal.vue` | Form/payload/fallback edit belum membawa status aktif. |
| `Frontend/src/service/sekolah/tahun_ajaran` | Client API existing; telusuri file aktual dan tipe payload/options di sini. |
| `Frontend/src/modules/Sekolah/JadwalMataPelajaran/utils.ts` dan tes modul tersebut | Pemilihan default memakai `is_current`. Jangan hanya menambah kolom tanpa memperbaiki pemakai default. |
| `Backend/package.json`, `Frontend/package.json` | Build backend `npm run build` menjalankan Nest; frontend menjalankan Vite. Tes memakai Jest/Vitest. Script type-check frontend saat ini memakai `vue-tsc --build`; hindari untuk pemeriksaan tanpa build. |

## Keputusan perilaku dan asumsi kerja

1. Invariant: untuk setiap `sekolah_id`, jumlah record dengan `active = true` adalah **0 atau 1**. Tidak ada batasan bahwa status aktif harus cocok dengan tanggal hari ini.
2. **Asumsi kerja yang perlu dicantumkan pada hasil implementasi:** sekolah boleh tidak memiliki tahun ajaran aktif. Ini mengikuti permintaan agar switch dapat menonaktifkan. Tidak perlu menunggu pertanyaan tambahan untuk menerapkannya.
3. Tambah melalui UI: pilihan **Jadikan tahun ajaran aktif/default** awalnya menyala. Pengguna bisa mematikannya sebelum menyimpan. Dengan demikian penambahan normal langsung mengganti default.
4. Create API tanpa `active` diperlakukan sebagai `true`, sesuai perilaku tambah normal; create dengan `false` tidak mengubah tahun ajaran aktif sebelumnya. Default kolom database tetap `false` agar insert lama/seed yang melewati service tidak mengaktifkan banyak record diam-diam. Perbedaan kedua default ini harus ditulis pada dokumentasi kontrak.
5. Update API tanpa `active` mempertahankan status tersimpan. `active: false` hanya menonaktifkan target. `active: true` menonaktifkan semua tahun ajaran lain di sekolah tersebut lalu mengaktifkan target, secara atomik.
6. Mengirim nilai yang sama bersifat idempoten. Switch mengirim nilai tujuan eksplisit, bukan instruksi membalik status server secara buta.
7. Hanya boolean JSON `true`/`false` yang diterima. `null`, string `"false"`, angka, dan string kosong ditolak dengan 400; jangan memakai konversi `Boolean(value)`.
8. Jika tidak ada yang aktif, pemilih default dibiarkan kosong dan memberi petunjuk memilih tahun ajaran. Jangan fallback otomatis ke record terbaru, item pertama, atau rentang tanggal.
9. Default hanya diterapkan saat inisialisasi pemilih yang belum memiliki pilihan. Pilihan eksplisit pengguna dan relasi tahun ajaran pada data edit/historis tetap dipertahankan. Mengganti aktif tidak memindahkan siswa, PPDB, jadwal, atau absensi.
10. Untuk kompatibilitas endpoint options, pertahankan `is_current` sebagai alias status `active` dan `current_count` sebagai jumlah aktif (0/1); tambahkan `active` secara eksplisit. Dokumentasikan bahwa keduanya tidak lagi dihitung dari tanggal. Pemakai internal yang diubah memilih berdasarkan `active`.
11. Hapus tahun ajaran aktif boleh jika seluruh aturan relasi existing mengizinkan; hasilnya bisa nol aktif. Jangan memilih pengganti otomatis. Jangan mengubah perlindungan penghapusan relasi.
12. Data lama dimigrasikan dengan `active = false` tanpa menebak tahun ajaran yang harus aktif. Operator sekolah memilih melalui switch setelah rilis. Riwayat dan relasi tidak berubah.
13. Sekolah A tidak boleh membaca/mengubah status sekolah B, termasuk melalui manipulasi UUID URL, ID target, atau payload `sekolah_id`. Identitas sekolah berasal dari konteks otorisasi server.

Contoh: sekolah A memiliki TA-1 aktif dan TA-2 nonaktif; sekolah B memiliki TB-1 aktif. Aktivasi TA-2 menghasilkan TA-1 nonaktif, TA-2 aktif, TB-1 tetap aktif. Mematikan TA-2 menghasilkan nol aktif hanya pada sekolah A.

## Langkah implementasi berurutan

### 1. Audit alur sebelum mengedit

1. Baca file pada tabel temuan dan tes modul tahun ajaran/jadwal yang tersedia.
2. Cari seluruh operasi `tahunAjaran.create/update/upsert/createMany/updateMany`, SQL langsung, seed, serta pemilih tahun ajaran di backend/frontend/mobile. Cari `is_current`, `current_count`, pemilihan item pertama, urutan tanggal, dan default berbasis tanggal.
3. Bedakan default pemilih dari aturan tanggal bisnis. Hanya default yang mengikuti `active`; validasi tanggal presensi, rentang tahun ajaran, dan periode PPDB tetap berlaku.
4. Catat pemakai yang perlu diperbarui dan pilih satu alur mutasi service yang dipakai create, edit, dan switch. Jangan menduplikasi logika pergantian aktif di controller/frontend.

### 2. Schema, migrasi, dan perlindungan database

1. Tambahkan `active Boolean @default(false)` pada model `TahunAjaran`.
2. Buat migrasi baru; jangan mengedit migrasi lama. Tambahkan kolom boolean non-null dengan default false, lalu partial unique index PostgreSQL, misalnya:

   ```sql
   CREATE UNIQUE INDEX "TahunAjaran_one_active_per_school"
   ON "TahunAjaran" ("sekolah_id") WHERE "active" = true;
   ```

3. Jangan gunakan unique `(sekolah_id, active)`, karena itu juga membatasi record nonaktif menjadi satu. Jangan hanya mengandalkan frontend atau pengecekan `findFirst()` sebelum tulis.
4. Prisma versi terpasang mungkin tidak merepresentasikan partial index pada schema. Simpan SQL pada migrasi dan dokumentasikan; jangan menggantinya dengan constraint yang keliru.
5. Periksa seed/fixture/import yang ditemukan: status harus eksplisit bila memang ingin aktif dan tidak boleh menghasilkan dua aktif pada sekolah sama. Hindari perubahan seed yang tidak terkait.
6. Generate Prisma Client dan verifikasi migrasi di DB pengujian. Generate bukan build aplikasi. Catat query audit `SELECT sekolah_id, COUNT(*) FROM "TahunAjaran" WHERE active = true GROUP BY sekolah_id HAVING COUNT(*) > 1;` yang harus menghasilkan nol baris.
7. Dokumentasikan rollback index/kolom beserta konsekuensi hilangnya konfigurasi aktif. Jangan menjalankannya otomatis atau merusak data produksi.

### 3. Transaksi dan concurrency di service

1. Validasi input, tenant, dan keberadaan target sebelum perubahan dapat tersimpan. Jangan mempercayai snapshot lama dari pipe sebagai satu-satunya validasi saat transaksi berjalan.
2. Untuk mutasi create/update status, gunakan transaksi Prisma dan lock baris induk `Sekolah` milik tenant (`SELECT ... FOR UPDATE` dengan SQL berparameter). Lock induk tetap bekerja ketika sekolah belum memiliki tahun ajaran. Sesuaikan nama tabel/kolom dengan schema aktual.
3. Seluruh jalur pergantian status memakai urutan lock konsisten: sekolah, tahun ajaran, lalu jadwal jika diperlukan. Periksa helper transaksi update tanggal existing dan hindari transaksi bersarang atau urutan lock terbalik.
4. Dalam transaksi yang sama, baca ulang target dengan lingkup sekolah. Jika mengaktifkan, nonaktifkan record aktif lain pada sekolah tersebut sebelum insert/update target. Bila bagian mana pun gagal, rollback seluruh perubahan termasuk penonaktifan sebelumnya.
5. Satukan perubahan nama/tanggal/status dalam operasi atomik ketika dikirim bersama. Validasi tanggal dan penjagaan absensi existing tetap bekerja. Jangan sampai perubahan tanggal ditolak tetapi status sebelumnya sudah dinonaktifkan.
6. Dengan dua request aktivasi bersamaan, serialisasi menentukan hasil; maksimal satu tetap aktif. Jangan menjanjikan request terakhir menurut waktu klik sebagai pemenang. Partial index menjadi perlindungan tambahan terhadap penulis di luar service.
7. Pertahankan 400/404/409 yang sesuai dan pesan aman. Tangani hanya pelanggaran index aktif yang dikenali sebagai konflik; jangan mengubah semua error menjadi 400 atau membocorkan SQL. Catch existing tidak boleh mengubah exception bisnis menjadi 500.

### 4. Kontrak API dan default

1. Perluas DTO create/update dengan aturan boolean dan semantik field tidak dikirim dari bagian keputusan. Pastikan validasi null tidak terlewat oleh decorator optional.
2. Gunakan `PUT /sekolah/:uuid/tahun-ajaran/:id` dengan body `{ "active": true }` atau `{ "active": false }` untuk switch. Nama/tanggal tidak wajib dikirim ulang pada mutasi status saja.
3. Sertakan `active` pada respons create, update, detail, list, dan options; perbarui entity/type/serializer dan dokumentasi API existing.
4. Ubah options agar `is_current === active` dan `current_count` menghitung aktif. Hapus kalkulasi zona waktu dari alur ini jika tidak lagi dipakai; jangan menghapus helper zona waktu yang dipakai fitur lain.
5. Perbarui resolver default dan tipe client yang terdampak. Nilai aktif tetap default meskipun tanggalnya di masa depan atau sudah lewat; aturan validasi tanggal transaksi tetap terpisah.
6. Pastikan pemilih mengambil options seluruh sekolah, bukan hanya baris hasil pencarian/halaman tabel yang sedang terlihat. Jika tidak ada aktif, pengguna harus memilih sendiri.

### 5. Form dan switch tabel

1. Tambahkan kolom **Aktif** dengan switch per baris dan teks/label aksesibel **Aktif** atau **Nonaktif**. Gunakan komponen switch/pola existing; dukung keyboard, fokus terlihat, dan accessible name yang menyebut tahun ajaran.
2. Pertahankan tombol Edit/Hapus. Sesuaikan lebar kolom agar tetap terbaca pada layar kecil.
3. Switch mengirim nilai boolean tujuan. Selama request berjalan, cegah mutasi status lain pada tabel yang sama agar pengguna tidak mengirim aksi bertumpuk dari state lama; tampilkan indikator proses.
4. Setelah sukses, muat ulang list dari server dengan pencarian/pagination tetap dipertahankan. Jangan hanya mengganti switch target, karena baris aktif sebelumnya juga berubah, termasuk bila ada di halaman berbeda.
5. Jika request gagal, tampilkan pesan dan pertahankan/pulihkan state server. Jika mutasi berhasil tetapi refresh gagal, bedakan kedua hasil dan sediakan muat ulang; jangan mengklaim mutasi gagal atau menampilkan data lama sebagai pasti benar.
6. Tambahkan pilihan aktif pada form tambah/edit. Tambah dimulai true; edit mengisi status aktual. Perbarui default form, pemuatan detail, fallback initialData, reset, tipe, dan payload agar false tidak hilang karena pengecekan truthy.
7. Setelah form berhasil, segarkan tabel dan options/default yang masih tersimpan dalam state/cache terkait menurut pola aplikasi. Hindari respons request lama menimpa state baru; tidak perlu menambah polling atau websocket.

### 6. Tes terarah dan pemeriksaan tanpa build

Gunakan Jest/Vitest serta pola integrasi repository yang sudah tersedia. Mock service saja tidak membuktikan transaksi, index, atau concurrency; sertakan bukti PostgreSQL terisolasi untuk ketiganya.

| Skenario | Hasil wajib |
| --- | --- |
| Create tanpa active; create dengan true | Record baru aktif, aktif lama sekolah sama nonaktif. |
| Create dengan false | Record baru nonaktif; aktif lama tetap. |
| Update true pada record nonaktif | Target aktif, record lain nonaktif, sekolah lain tidak berubah. |
| Update false; update tanpa active | False mematikan target saja; field tidak dikirim mempertahankan status. |
| Aktivasi/nonaktivasi berulang | Idempoten, tidak ada duplikasi aktif. |
| Null/string/angka sebagai active | 400, tidak ada perubahan database. |
| ID target/UUID milik sekolah lain, tanpa sesi | Ditolak sesuai kontrak auth/404 existing; tidak mengubah tenant mana pun. |
| Target hilang; tanggal tidak valid; guard absensi menolak; operasi tulis gagal | Status aktif sebelumnya dan seluruh data tetap utuh karena rollback. |
| Dua aktivasi/create aktif bersamaan pada sekolah sama | Semua transaksi sukses yang terserialisasi menghasilkan maksimal satu aktif; invariant tetap benar. |
| Dua aktivasi pada sekolah berbeda | Masing-masing boleh memiliki satu aktif. |
| Tulis langsung dua active=true pada tenant sama | Partial index menolak; beberapa record nonaktif tetap diizinkan. |
| Nol aktif; tanggal overlap; aktif di luar tanggal hari ini | Default kosong pada nol aktif; selebihnya default hanya berdasarkan active. |
| Pilihan manual dan edit data historis | Tidak ditimpa oleh default baru dan relasi tidak berubah. |
| Options/list/detail/create/update | Boolean tampil benar; alias dan count konsisten. |
| Switch/form sukses, gagal, klik ganda, refresh gagal | Loading/error benar, false terkirim, semua status disinkronkan ulang. |
| Search/pagination; keyboard; layar kecil | State tabel tetap sesuai, switch dapat dioperasikan, Edit/Hapus tetap berfungsi. |
| Hapus aktif | Aturan relasi lama tetap berlaku; jika boleh dihapus tidak ada pengganti otomatis. |

Jalankan tes relevan saja dan ulangi hanya bila ada perubahan/kegagalan terkait. Lakukan format/lint terbatas pada berkas berubah, validasi Prisma, serta typecheck tanpa emit sesuai config proyek. Jangan menjalankan script yang ternyata melakukan build aplikasi. Pemeriksaan mobile hanya diperlukan jika audit menemukan dan mengubah pemakai mobile; jangan build APK untuk issue ini.

### 7. Review dan satu tahap build final

1. Review diff, keamanan tenant, transaksi, migrasi, serializer, pemakai default, dan checklist. Kerjakan semua kekurangan yang masih dapat diselesaikan sebelum build.
2. Catat penghitung build awal: backend `0/1`, frontend `0/1`, tahap build final `0/1`.
3. **Lakukan satu tahap build final saja:** jalankan `npm run build` sekali dari `Backend` dan sekali dari `Frontend`. Kedua perintah diperlukan karena dua aplikasi berubah; ini satu tahap verifikasi akhir, bukan tiga siklus build. Jangan menjalankan varian build tambahan, Docker build, APK build, atau build ulang melalui script lain.
4. Setelah pemanggilan masing-masing, catat hasil dan penghitung aktual. Jangan mengulang build otomatis jika gagal. Diagnosis/perbaikan dalam cakupan tetap dikerjakan dengan tes/pemeriksaan tanpa emit; laporkan bahwa hasil perbaikan setelah build gagal belum dibuild ulang. Jangan mengklaim sukses bila tidak terbukti.
5. Smoke melalui server/perangkat yang sudah tersedia bila memungkinkan tanpa memicu build lagi. Ketiadaan lingkungan smoke tidak menghentikan perbaikan source/tes; catat keterbatasannya.
6. Perbarui issue dengan file utama, hasil tes/typecheck/migrasi, hasil dan jumlah build, asumsi nol aktif, serta hambatan nyata. Bedakan selesai implementasi dari verifikasi yang belum tersedia.

## Checklist penerimaan

- [x] Field active non-null dan migrasi partial unique index tersedia; data lama tidak diaktifkan berdasarkan tebakan.
- [x] Maksimal satu aktif per sekolah terlindungi oleh transaksi dan database, termasuk request bersamaan.
- [x] Create, update parsial, aktivasi, nonaktivasi, dan rollback sesuai keputusan issue.
- [x] Seluruh mutasi mempertahankan otorisasi tenant dan validasi tanggal/absensi existing.
- [x] Respons dan options menyertakan active; alias is_current/current_count konsisten.
- [x] Default mengikuti active, nol aktif tidak memilih otomatis, pilihan manual/historis tetap utuh.
- [x] Form tambah/edit membawa boolean benar dan switch tabel dapat dipakai dengan keyboard.
- [x] Loading, error, refresh, pagination, dan status record aktif sebelumnya ditangani.
- [x] Update tanggal dan penyimpanan absensi bersamaan tidak deadlock pada lock sekolah.
- [x] Opsi siswa lama dibersihkan ketika pemuatan opsi gagal.
- [x] Retry opsi siswa mempertahankan seluruh isian yang sudah diketik pengguna.
- [x] Respons opsi/detail dari sesi form lama tidak dapat mereset sesi terbaru.
- [x] Aturan hapus/relasi existing tetap berlaku; tidak ada pemindahan data historis.
- [x] Tes terarah serta bukti database/concurrency dicatat tanpa menganggap tes yang dilewati sebagai lulus.
- [x] Semua edit/review/check non-build selesai sebelum satu tahap build final.
- [x] Build backend maksimal sekali dan frontend maksimal sekali pada tahap final; tidak ada tiga siklus build.
- [x] Status akhir, jumlah build, hasil aktual, asumsi, dan hambatan dicatat secara jujur.

## Catatan pelaksanaan (diisi AI pelaksana)

- File utama yang diubah:
  - `Backend/prisma/schema.prisma`
  - `Backend/prisma/migrations/20261123100000_add_tahun_ajaran_active/migration.sql`
  - `Backend/src/sekolah/tahun_ajaran/`
  - `Backend/src/sekolah/common/time/academic-year.ts`
  - `Frontend/src/modules/Sekolah/TahunAjaran/`
  - `Frontend/src/components/Button/ToggleSwitch.vue`
  - `Frontend/src/modules/Sekolah/JadwalMataPelajaran/`
  - `Frontend/src/modules/Sekolah/DaftarPpdb/components/DaftarPpdbFormModal.vue`
  - `Frontend/src/modules/Sekolah/DaftarSiswa/components/SiswaFormModal.vue`
  - `Frontend/src/service/sekolah/tahun_ajaran.ts`
  - `Frontend/src/utils/tahun-ajaran.ts`
  - `Docs/Operations/038-status-aktif-tahun-ajaran.md`
- Migrasi dan audit DB pengujian: database terisolasi
  `selanga_issue038_test_20261123` berhasil menerapkan seluruh 10 migrasi.
  Kolom `active` non-null dan partial unique index terverifikasi. Query audit
  `SELECT sekolah_id, COUNT(*) ... HAVING COUNT(*) > 1` menghasilkan nol baris.
  Database uji kemudian dihapus. Database aplikasi utama tidak dimigrasikan.
- Tes PostgreSQL: 1 suite integrasi, 7/7 tes lulus. Bukti mencakup direct index
  conflict, create/update/status/default lintas sekolah, dua aktivasi/create
  bersamaan, options di luar tanggal hari ini, tenant target asing, dan rollback
  transaksi nyata saat insert dipaksa gagal.
- Tes backend terarah: 5 suite, 90/90 tes lulus untuk tahun ajaran dan resolver
  tahun ajaran. Regresi konsumen Mobile/dashboard/jadwal: 9 suite lulus, 42 tes
  lulus, 2 suite/4 tes integrasi dilewati oleh konfigurasi existing.
- Tes frontend terarah: 4 file, 32/32 tes lulus. Cakupan mencakup switch
  aksesibel, klik ganda, refresh gagal, form false, default nol/aktif, serta
  preservasi pilihan historis pada PPDB/siswa.
- Prisma `validate` lulus. Backend `tsc --noEmit --incremental false -p
  tsconfig.build.json` lulus. ESLint source backend yang berubah lulus.
- Frontend `vue-tsc --noEmit` masih gagal karena error lama di modul lain;
  filter nama file yang berubah tidak menemukan error. ESLint frontend terarah
  juga masih gagal karena `any`/unused lama pada halaman terkait.
- Build backend: `1/1`, berhasil (`npm run build` / `nest build`).
  Build frontend: `1/1`, berhasil (`npm run build` / `vite build`, 1m 26s).
  Tahap build final: `1/1`; tidak ada build ulang.
- Asumsi kerja: sekolah boleh memiliki nol tahun ajaran aktif; tambah melalui
  UI/API tanpa `active` menjadikan record baru aktif. Default database tetap
  `false`. Status aktif tidak dipaksa cocok dengan tanggal hari ini.
- Hambatan nyata: smoke terautentikasi melalui browser/perangkat tidak dijalankan.
  Build frontend hanya memberi warning asset/chunk existing. Proses backend dev
  dipulihkan setelah Prisma Client di-generate normal.

### Koreksi review

- Lock sekolah pada transaksi tahun ajaran diubah dari `FOR UPDATE` menjadi
  `FOR NO KEY UPDATE`. Ini mempertahankan serialisasi antar-mutasi tahun ajaran
  tetapi tidak bertentangan dengan key-share FK saat transaksi absensi melakukan
  insert `PresensiSiswa`.
- Tes PostgreSQL deterministik baru menjalankan kedua alur sebenarnya:
  `MobileStudentAttendanceService.saveRoster` memegang lock jadwal dan berhenti
  pada trigger sebelum insert, lalu `TahunAjaranService.update` memegang lock
  sekolah dan menunggu jadwal. Keduanya selesai setelah lock koordinasi dilepas.
  Integrasi pada database terisolasi `selanga_issue038_review_test_20261123`:
  8/8 tes lulus. Query audit duplikasi aktif menghasilkan nol baris. Database uji
  kemudian dihapus.
- Form siswa sekarang mengosongkan opsi orang tua, kelas, dan tahun ajaran pada
  awal setiap request, mengabaikan respons lama, menampilkan error/retry, dan
  tidak mengaktifkan fallback tahun lama ketika reload gagal. Regresi menutup
  skenario buka form dengan tahun aktif lama, tutup, reload gagal, lalu buka
  kembali: pilihan menjadi kosong dan opsi lama tidak tampil.
- Dokumentasi audit diperbaiki: pre-migrasi memeriksa
  `information_schema.columns`; query yang membaca `active` baru dijalankan
  setelah migrasi.
- Verifikasi ulang koreksi: backend tahun ajaran dan resolver **5 suite,
  91/91 tes lulus**; frontend terarah **4 file, 33/33 tes lulus**; regresi
  Mobile/dashboard/jadwal **9 suite, 42 tes lulus**, 2 suite/4 tes integrasi
  lama dilewati konfigurasi; Prisma validate, backend typecheck, dan ESLint
  source/integration backend lulus.
- Build koreksi review: backend `1/1` berhasil, frontend `1/1` berhasil
  (`vite build`, 1m 10s). Tidak ada build ulang setelah tahap ini.

### Koreksi review form siswa

- `retryOptions` tidak lagi memanggil reset/load form penuh. Setelah opsi berhasil
  dimuat, hanya tahun ajaran aktif yang diterapkan jika `tahun_ajaran_id` masih
  kosong. Nama, NIS, tanggal, kelas, orang tua, status, dan isian lain tetap.
- Satu generation ID sekarang melindungi seluruh inisialisasi: pemuatan opsi,
  penerapan default, dan pemuatan detail edit. Menutup form, membuka sesi baru,
  atau menekan retry membatalkan request lama. Watcher tidak lagi melanjutkan
  `loadFormData()` ketika request sudah kedaluwarsa.
- Regresi baru membuktikan retry setelah error mempertahankan nama yang diketik
  dan hanya mengisi tahun aktif yang belum dipilih.
- Regresi kedua menahan respons opsi sesi pertama, menutup lalu membuka sesi
  baru, mengisi nama, kemudian menyelesaikan respons lama. Isian sesi baru tetap
  utuh dan tahun yang dipakai tetap milik respons sesi terbaru.
- Verifikasi frontend terarah: **4 file, 35/35 tes lulus**. Filter type-check
  perubahan tidak menemukan error; full `vue-tsc` masih memiliki error lama di
  modul lain.
- Build koreksi form siswa: backend `0/1` (tidak berubah pada siklus ini dan build
  backend terakhir masih mewakili source backend), frontend `1/1` berhasil
  (`vite build`, 1m 15s). Tidak ada build ulang.
