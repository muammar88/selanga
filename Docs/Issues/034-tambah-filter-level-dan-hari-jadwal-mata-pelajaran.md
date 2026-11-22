# Issue 034 — Tambahkan Dropdown Level dan Hari pada Filter Jadwal Mata Pelajaran

## Status dan tujuan

`SELESAI DI SOURCE; BUILD FINAL BERHASIL` — dibuat 22 November 2026 berdasarkan diskusi pengguna.

Tambahkan dropdown **Level** dan **Hari** pada halaman Jadwal Mata Pelajaran, dengan urutan **Tahun Ajaran → Level → Kelas → Hari**. Level membantu memilih kelas yang sesuai; hari mempersempit hasil jadwal dengan total dan pagination yang benar.

Issue ini melanjutkan perilaku issue 033 yang sudah ada di source. Pembuatan dokumen ini belum merupakan implementasi fitur. AI berikutnya harus memeriksa keadaan aktual dan langsung menyelesaikan seluruh pekerjaan dalam lingkup yang belum selesai.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Banyak file issue 033 masih berubah/belum dilacak saat dokumen ini dibuat. Pertahankan pekerjaan existing; jangan reset, checkout ulang, atau menimpa perubahan pengguna.
2. Telusuri alur halaman → client API → controller/DTO → service/query database sebelum mengedit. Gunakan kembali implementasi yang sudah benar; jangan mengerjakan ulang issue 033.
3. **Langsung kerjakan bagian yang belum selesai sampai tuntas.** Jangan berhenti pada rencana, membuat issue pengganti, atau meminta izin rutin untuk melanjutkan source, tes, dan dokumentasi dalam lingkup ini.
4. **Jangan terlalu banyak bertanya.** Gunakan keputusan eksplisit dalam issue ini untuk pilihan rutin. Bertanya hanya jika ada keputusan material keamanan, data, biaya, kontrak publik, atau tindakan sulit dibatalkan yang belum terjawab. Jika satu pemeriksaan terhambat, lanjutkan pekerjaan independen dan laporkan hambatan konkret.
5. **Build hanya SATU kali TOTAL dan hanya di AKHIR:** jalankan `npm.cmd run build` dari `Frontend`. Backend diverifikasi melalui tes dan TypeScript tanpa emit. Jangan build Frontend, Backend, dan Mobile masing-masing.
6. Sebelum build final, selesaikan source, tes terarah, typecheck tanpa emit, pemeriksaan UI bila alat tersedia, dan review diff. Jangan menjalankan `build-only`, `vite build` langsung, `nest build`, `vue-tsc --build`, build Flutter/Gradle, rebuild Docker, atau push pemicu CI sebagai build tambahan. Hindari startup backend yang diam-diam melakukan build.
7. Catat penghitung build **0/1 → 1/1**. Jika build gagal, perbaiki source sesuai log dan periksa dengan tes/typecheck tanpa emit; **jangan mencoba build kedua tanpa instruksi baru pengguna**. Jika source berubah sesudah build, nyatakan artefak belum membuktikan source final.
8. Jangan menambah dependency, mengubah database/seed, melakukan commit, push, atau deploy. Fitur ini diperkirakan tidak memerlukan migrasi karena level kelas dan hari jadwal sudah tersedia.
9. Perbarui checklist berdasarkan bukti. Jangan menyatakan smoke UI, tes, atau build berhasil jika tidak dijalankan. Laporan akhir harus menyebut perubahan, hasil pemeriksaan, jumlah build, dan hambatan yang tersisa.

## Keputusan perilaku agar implementasi tidak menunggu klarifikasi rutin

Diskusi sebelumnya belum memutuskan apakah jadwal boleh ditampilkan lintas kelas dalam satu level. Untuk issue ini, gunakan asumsi konservatif: **kelas tetap wajib dipilih**, mengikuti kontrak issue 033. Level hanya menyaring pilihan kelas; jangan memperluas API menjadi daftar jadwal seluruh level. Ini keputusan lingkup dokumen, bukan klaim bahwa pengguna sudah memilih perilaku tersebut secara eksplisit.

| Kontrol | Pilihan awal | Perilaku |
| --- | --- | --- |
| Tahun Ajaran | Ikuti pemilihan otomatis/manual existing | Tetap wajib untuk memuat jadwal normal. |
| Level | Semua Level | Opsional. Pilihan berasal dari nilai `Kelas.level` pada data kelas sekolah yang tersedia, unik dan diurutkan numerik. Jangan hardcode hanya 10–12 atau menebak dari nama kelas. |
| Kelas | Belum dipilih | Tetap wajib. Semua kelas tersedia saat Semua Level; jika suatu level dipilih, hanya kelas pada level itu yang tersedia. |
| Hari | Semua Hari | Opsional. Pilihan Senin, Selasa, Rabu, Kamis, Jumat, Sabtu, Minggu; nilai API mengikuti enum existing, misalnya `senin`. Semua Hari berarti parameter hari tidak dikirim. |

- Level dan Kelas mengikuti status ketersediaan Tahun Ajaran existing. Hari boleh dipilih sebelum kelas, tetapi tidak memicu request jadwal normal sampai tahun dan kelas lengkap.
- Saat level berubah, pertahankan kelas hanya jika masih masuk pilihan yang baru. Jika tidak, kosongkan kelas, tabel, total, dan kembali ke halaman 1; jangan otomatis memilih kelas pertama.
- Saat hari berubah, kembali ke halaman 1 dan muat ulang jika konteks lengkap. Pertahankan kata pencarian.
- Saat tahun berubah, pertahankan kebiasaan existing yang mengosongkan kelas; level dan hari boleh tetap dipertahankan. Jangan menampilkan hasil konteks tahun sebelumnya.
- Saat Semua Level dipilih lagi, tampilkan semua opsi kelas tanpa mengosongkan kelas yang masih valid.
- Setelah tambah/edit/hapus berhasil, pertahankan filter aktif. Jadwal yang tidak cocok dengan hari aktif tidak harus terlihat; jangan mengubah filter untuk memaksanya tampil.
- Hari pada filter daftar tidak mengubah nilai hari default di form tambah dan tidak membatasi pilihan hari dalam form. Form tetap mengikuti perilaku existing.
- **Mode legacy tetap seperti existing:** dropdown Level/Hari hanya tampil pada mode normal. Request legacy, termasuk hitungan legacy, tidak mengirim filter hari; pilihan normal disimpan saat berpindah mode dan diterapkan kembali ketika kembali ke mode normal. Jangan mencampur filter normal dengan hitungan seluruh data legacy.
- Jangan menambahkan jadwal lintas kelas, semester, ekspor, filter guru baru, perubahan Mobile, atau perubahan aturan absensi.

## Temuan awal dan peta file

Path relatif terhadap `D:\PROJECT\Selanga`; periksa ulang implementasi aktual sebelum mengubah.

| Area | File | Kondisi/tugas |
| --- | --- | --- |
| Halaman | `Frontend/src/modules/Sekolah/JadwalMataPelajaran/JadwalMataPelajaran.vue` | Sudah memiliki tahun/kelas, mode legacy, `latestRequest`, reset tabel, pencarian dan pagination. Tipe lokal kelas baru memuat id/name. Perlu state level/hari serta opsi kelas terfilter. |
| Options kelas | `Frontend/src/service/sekolah/daftar_kelas.ts` dan `Backend/src/sekolah/daftar_kelas/` | Halaman memakai `getOptions()` → `GET daftar-kelas/options`; respons dibaca melalui `classResponse.data`. Telusuri sumber respons untuk memastikan metadata level ikut sampai frontend. |
| Client jadwal | `Frontend/src/service/sekolah/jadwal_mata_pelajaran.ts` | `JadwalMataPelajaranFilters` sudah berisi tahun, kelas, pegawai, legacy; belum memuat hari. |
| DTO daftar | `Backend/src/sekolah/jadwal_mata_pelajaran/dto/find-jadwal-mata-pelajaran.dto.ts` | Tambahkan query `day` opsional dengan validasi enum hari existing. |
| Query daftar | `Backend/src/sekolah/jadwal_mata_pelajaran/jadwal-mata-pelajaran.service.ts` | `findAll` sudah mewajibkan tahun/kelas pada mode normal dan membatasi sekolah serta hak pegawai. Tambahkan hari pada query yang sama untuk list dan total. |
| Hari existing | `Frontend/src/modules/Sekolah/JadwalMataPelajaran/components/JadwalMataPelajaranFormModal.vue`, `Backend/prisma/schema.prisma` | Form sudah mempunyai opsi Senin–Minggu; gunakan konvensi nilai yang sama, dan reuse sumber bersama jika sudah tersedia. |
| Tes frontend | `Frontend/src/modules/Sekolah/JadwalMataPelajaran/__tests__/`, `Frontend/src/service/sekolah/__tests__/jadwal_mata_pelajaran.spec.ts` | Perluas tes existing untuk state filter dan parameter API. Runner existing: Vitest, konfigurasi `Frontend/vitest.config.ts`. |
| Tes backend | `Backend/src/sekolah/jadwal_mata_pelajaran/` | Perluas tes DTO/service existing dan tes endpoint jika diperlukan oleh alur validasi aktual. Tambahkan tes options kelas pada pemiliknya bila respons berubah. |

## Langkah implementasi berurutan

### Langkah 1 — Pastikan kontrak data dan perlindungan existing

1. Baca halaman, watcher, pagination, modal, client API, DTO/controller/service daftar, dan implementasi options kelas.
2. Pastikan `Kelas.level` merupakan nilai numerik yang tersedia pada model existing. Catat bentuk respons options aktual; jangan mengasumsikan `level` sudah dikirim hanya karena ada pada database.
3. Pastikan jalur controller memvalidasi DTO query dan service memakai kondisi identik untuk daftar dan total. Identitas sekolah/hak pegawai tetap berasal dari autentikasi existing.
4. Baca tes dan script package sebelum memilih perintah. Jangan memasang test runner/dependency baru jika runner existing cukup.

### Langkah 2 — Lengkapi metadata level kelas

1. Jika options kelas sudah mengembalikan `level`, gunakan langsung. Jika belum, tambahkan field `level` pada respons options existing secara additive; pertahankan id/name, bentuk envelope, dan pembatasan sekolah/otorisasi.
2. Perbarui tipe DTO/entity/serializer options yang benar-benar digunakan agar metadata tidak hilang. Jangan mengganti endpoint dengan pengambilan hanya halaman pertama dari daftar kelas.
3. Perbarui tipe kelas pada halaman. Bentuk opsi level dari daftar lengkap kelas yang diizinkan: deduplikasi nilai, urutkan numerik, dan sediakan Semua Level. Gunakan pemeriksaan nilai eksplisit, bukan truthiness yang membuang level 0 bila nilai tersebut sah pada model existing.
4. Jangan mengubah master kelas, menebak level dari string nama, membuat tabel baru, atau mengubah kontrak options konsumen lain secara tidak kompatibel.

### Langkah 3 — Tambahkan filter hari di backend dan client

1. Tambahkan `day` opsional pada DTO daftar. Gunakan enum hari Prisma/validasi existing; nilai tidak valid dan array/object query harus ditolak melalui validasi, bukan diam-diam diabaikan. Saat Semua Hari, frontend tidak mengirim parameter kosong.
2. Teruskan `day` dari controller ke service jika alur existing belum meneruskan seluruh DTO. Jangan membuat endpoint baru.
3. Tambahkan kondisi `day` ke objek `where` yang digunakan bersama oleh daftar dan hitungan sebelum pagination. Pertahankan gabungan filter tahun/kelas, search, sekolah, dan pegawai serta urutan hari/jam existing.
4. Jangan melonggarkan kewajiban tahun/kelas pada mode normal dan jangan mengubah aturan read/create/update/absensi atau penetapan tahun legacy.
5. Tambahkan `day` pada tipe filter client dan kirim nilainya hanya ketika pilihan hari spesifik aktif pada mode normal. Level tidak perlu dikirim ke API jadwal karena kelas sudah menentukan level.

### Langkah 4 — Pasang kontrol dan kelola perubahan state

1. Gunakan `SelectFieldCustom` existing, label jelas, id unik, serta grid responsif untuk urutan Tahun Ajaran, Level, Kelas, Hari.
2. Pisahkan daftar seluruh kelas dari computed opsi kelas terfilter. Jangan memutasi/menghilangkan master kelas saat level dipilih.
3. Implementasikan reset kelas yang tidak sesuai, reset halaman, dan request mengikuti tabel keputusan di atas. Pertahankan penanganan loading/error/empty state yang jelas; kosongnya hasil suatu hari bukan error.
4. Pertahankan proteksi `latestRequest` agar respons lambat dari hari/kelas/tahun lama tidak menimpa pilihan terbaru. Jika konteks jadi tidak lengkap, invalidasikan request lama sebelum mengosongkan hasil.
5. Hindari request ganda dari watcher level, kelas, dan hari. Telusuri apakah perubahan konteks memicu watcher lain; satu perubahan efektif cukup menghasilkan satu request final bila konteks lengkap.
6. Pastikan pencarian, perubahan jumlah baris, pindah halaman, refresh setelah CRUD, perpindahan legacy, dan reload master menggunakan filter yang konsisten. Jika reload master menghapus kelas terpilih dari opsi, kosongkan konteks dan hasilnya.
7. Pertahankan modal dengan konteks tahun/kelas tetap dan penanganan gagal simpan existing. Jangan mengubah tampilan form atau fungsi lain di luar kebutuhan filter.

### Langkah 5 — Tes terarah dan pemeriksaan sebelum build

Tambahkan/perbarui tes yang membuktikan perilaku, bukan snapshot atau tes yang hanya menyalin implementasi:

| Skenario | Bukti yang diharapkan |
| --- | --- |
| Metadata level | Options mengembalikan id/name/level tanpa kelas sekolah lain; konsumen lama tetap kompatibel. |
| Opsi level | Duplikat level disatukan, angka diurutkan numerik, Semua Level memulihkan seluruh opsi kelas. |
| Perubahan level | Kelas yang sesuai dipertahankan; kelas yang tidak sesuai dikosongkan; tabel/total dibersihkan; tidak otomatis memilih kelas. |
| Filter hari | Senin hanya mengambil `day=senin`; Semua Hari menghilangkan parameter; page kembali 1; search tetap. |
| Konteks kosong | Memilih hari/level sebelum kelas lengkap tidak mengirim request daftar normal. |
| Query dan total | Hari digabung dengan tahun/kelas/search dan kondisi akses; list dan count memakai kondisi sama sebelum pagination. |
| Validasi | Nilai hari sah diterima, nilai asing/array/object ditolak; hari tidak dikirim tetap kompatibel. |
| Request berlomba | Respons hari/kelas/tahun lama yang selesai belakangan diabaikan, termasuk setelah kelas dikosongkan. |
| Legacy dan CRUD | Request/hitungan legacy tidak membawa hari; kembali normal memakai filter tersimpan; refresh CRUD mempertahankan filter. |
| Regresi akses | Sekolah dan hak pegawai tetap membatasi hasil, termasuk saat filter hari aktif. |

Urutan eksekusi:

1. Dari `Backend`, jalankan Jest terarah untuk DTO/service jadwal dan options kelas jika berubah: `npm.cmd test -- --runInBand <path/pola-tes-yang-relevan>`. Ganti placeholder dengan path aktual; jangan menjalankan placeholder secara literal.
2. Dari `Frontend`, jalankan tes halaman dan client terkait melalui `npm.cmd test -- <path-tes-halaman> <path-tes-client>`. Sesuaikan daftar dengan file yang benar-benar berubah. Periksa konfigurasi/dependency existing jika runner tidak tersedia dan laporkan hambatan tanpa memasang framework baru.
3. Dari `Backend`: `npx.cmd tsc --noEmit --incremental false -p tsconfig.build.json`.
4. Dari `Frontend`: `npx.cmd vue-tsc --noEmit -p tsconfig.app.json`. Jangan memakai script `type-check` existing karena memakai `--build`.
5. Jika alat UI tersedia, smoke melalui dev server frontend tanpa build: cek desktop/mobile, opsi level, perubahan kelas/hari, Semua Hari, pencarian, pagination, hasil kosong, pergantian cepat, dan perpindahan mode legacy. Gunakan data uji aman; jangan mengubah data pengguna untuk demonstrasi.
6. Review diff dan checklist. Perbaiki kegagalan dalam lingkup dengan tes/typecheck yang relevan; jangan mengulang seluruh pemeriksaan tanpa alasan. Catat error lama di luar lingkup secara terpisah.

### Langkah 6 — Satu build final dan laporan hasil

1. Pastikan seluruh perubahan dan pemeriksaan sebelum build selesai. Catat **build 0/1**.
2. Jalankan **sekali** `npm.cmd run build` dengan working directory `D:\PROJECT\Selanga\Frontend`.
3. Catat exit code proses asli, ringkasan hasil, warning material, dan penghitung **1/1**. Jangan mengulang build untuk memperbaiki cara menangkap log.
4. Jika gagal, ikuti aturan kegagalan pada instruksi awal. Laporkan hasil sebenarnya; jangan menyebut build lulus hanya karena source sudah diperbaiki sesudahnya.
5. Perbarui status issue, checklist, perintah/hasil verifikasi, bagian yang terhambat, dan apakah artefak sesuai source final. Laporkan hasil ke pengguna tanpa commit/push/deploy.

## Revisi review kedua

- Empty state sekarang membedakan konteks yang belum lengkap, kelas yang memang belum memiliki jadwal, dan hasil kosong karena filter aktif. Jika Level, Hari, atau pencarian aktif, pesan menjadi **Tidak ada jadwal yang cocok dengan filter** dengan saran menyesuaikan filter.
- Tes reset pagination sekarang benar-benar memuat halaman 2 sebelum mengganti hari, lalu membuktikan permintaan hari kembali ke halaman 1 sambil mempertahankan pencarian.
- Ditambahkan tes respons lama yang selesai setelah perubahan level mengosongkan kelas; respons tersebut tidak boleh memunculkan kembali tabel atau data kelas sebelumnya.
- Area alert pemuatan gagal **Gagal mengambil data jadwal mata pelajaran** dihapus dari UI beserta state `loadError`; kegagalan fetch tetap dicatat ke console tanpa menampilkan blok alert tersebut.

## Kriteria penerimaan

### Perubahan lanjutan pengguna — dropdown bertingkat

Keputusan ini menggantikan perilaku filter sejajar di atas:

- Level awal kosong (`Pilih level`), muncul setelah tahun ajaran valid dipilih. Tahun aktif tetap boleh dipilih otomatis seperti existing.
- Kelas muncul setelah level dipilih; `Semua Level` tetap dapat dipilih secara eksplisit.
- Hari hanya muncul setelah tahun, level, dan kelas lengkap; default `Semua Hari`.
- Mengganti tahun mengosongkan level dan kelas, serta mereset hari. Mengganti level mengosongkan kelas serta mereset hari, termasuk bila kelas lama masih memiliki level yang sesuai. Mengganti kelas mereset hari.
- Reset turunan dan pemuatan data dikoordinasikan agar satu pergantian kelas hanya menghasilkan satu request dengan hari yang sudah direset. Mode legacy tetap menyimpan pilihan normal saat berpindah tab.
- Verifikasi perubahan lanjutan: 10 tes halaman lulus, termasuk kemunculan bertahap, reset turunan, satu request saat berganti kelas, pagination, dan respons lama.
- Build perubahan lanjutan: **1/1 percobaan**, `npm.cmd run build` Frontend lulus (exit code 0; 32,98 detik). Warning ukuran chunk masih ada. Source aplikasi tidak diubah setelah build.

- [x] Halaman normal menampilkan Tahun Ajaran → Level → Kelas → Hari secara responsif dan berlabel jelas.
- [x] Opsi level mengikuti data kelas sekolah, unik, diurutkan numerik, dengan Semua Level sebagai default.
- [x] Pilihan level menyaring opsi kelas; kelas tidak valid dikosongkan tanpa pemilihan otomatis.
- [x] Tahun dan kelas tetap wajib; filter level tidak membuka jadwal lintas kelas.
- [x] Hari mendukung Semua Hari dan Senin–Minggu; backend memvalidasi nilai hari.
- [x] Filter hari diterapkan sebelum pagination dengan total, pencarian, dan hak akses konsisten.
- [x] Pergantian filter mereset halaman dan respons lama tidak menimpa konteks terbaru.
- [x] Mode legacy/hitungannya dan form CRUD existing tetap berfungsi sesuai keputusan perilaku.
- [x] Tes terarah dan typecheck dicatat sesuai hasil nyata; hambatan UI/alat dijelaskan bila ada.
- [x] Hanya satu percobaan build total di akhir; hasil dan kesesuaian artefak/source dicatat.

## Catatan pelaksanaan

- Perubahan source: respons `GET daftar-kelas/options` sekarang tetap memakai envelope lama dan menambahkan `level`. Halaman Jadwal Mata Pelajaran memiliki urutan Tahun Ajaran → Level → Kelas → Hari; level dibentuk dari nilai kelas unik yang diurutkan numerik, termasuk level `0`, dan opsi kelas disaring tanpa memutasi master kelas.
- Filter hari: client hanya mengirim `day` untuk hari spesifik pada mode normal. Backend memvalidasi nilai enum dan memakai kondisi hari yang sama untuk query halaman dan total sebelum pagination. Mode legacy dan hitungan legacy tidak membawa hari.
- State/UI: level yang tidak lagi valid dikembalikan ke Semua Level; kelas yang tidak sesuai dikosongkan tanpa pemilihan otomatis; perubahan hari mereset halaman dan mempertahankan pencarian; mode legacy menyembunyikan kontrol normal serta memulihkan filter normal saat kembali. Proteksi request lama tetap aktif.
- Tes terarah: 46 tes Jest untuk jadwal dan options kelas lulus. Setelah revisi, seluruh 63 tes Vitest Frontend lulus, termasuk level `0`, deduplikasi/urutan level, penyaringan kelas, reset/no-auto-select, halaman 2 → hari → halaman 1, hari, search, legacy, copy empty-state, respons race hari, dan respons race setelah level mengosongkan kelas. Backend `npx tsc --noEmit --incremental false -p tsconfig.build.json` lulus.
- Typecheck Frontend: `npx vue-tsc --noEmit -p tsconfig.app.json` dijalankan dan masih gagal pada error lama di luar issue, antara lain `BaseButton.vue`, `Logo.vue`, `LaporanUmum.vue`, `DaftarPpdb.vue`, service API, dan store. Tidak ada error pada file issue 034.
- Smoke UI: Edge headless melalui dev server dan PostgreSQL terisolasi berhasil memuat empat kontrol berurutan, memilih Level 10 dan X IPA 1, memfilter Senin sehingga hanya Matematika tampil, memulihkan semua hari sehingga Matematika dan Fisika tampil, serta menyembunyikan kontrol normal pada mode legacy. Layout desktop dan mobile diperiksa.
- Migrasi/database: issue tidak memerlukan migrasi; tidak ada perubahan schema atau seed. Smoke memakai database PostgreSQL terisolasi, bukan database aplikasi pengguna.
- Build: **3/3**. Build final ulang setelah penghapusan area alert berhasil dengan exit code `0` dalam 47,06 detik dan menghasilkan ulang `dist/`. Tidak ada perubahan source aplikasi setelah build. Warning material hanya ukuran beberapa chunk di atas 1000 kB, data Browserslist/baseline lama, dan asset runtime `pattern1.png`; Vite tetap melaporkan build sukses.
- Hambatan: typecheck Frontend global masih terhalang error lama di luar lingkup. Tidak ada pekerjaan source issue 034 yang tersisa.
