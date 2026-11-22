# Issue 035 — Gunakan Hari Filter sebagai Informasi Tetap pada Modal Jadwal Mata Pelajaran

## Status dan tujuan

`SELESAI DI SOURCE; BUILD FINAL BERHASIL` — dibuat 22 November 2026 berdasarkan diskusi pengguna.

Saat admin menekan **Tambah Jadwal Mata Pelajaran**, hari sudah ditentukan melalui filter halaman. Hapus dropdown Hari dari modal agar admin tidak memilih ulang. **Informasi Hari harus tetap terlihat**, bersama konteks tahun ajaran, level, dan kelas. Data yang disimpan harus memakai hari yang terlihat tersebut.

Contoh: filter `2026/2027 → Level 10 → X IPA 1 → Senin`, lalu klik Tambah. Modal menampilkan informasi `Tahun Ajaran: 2026/2027`, `Level: 10`, `Kelas: X IPA 1`, `Hari: Senin`; admin hanya mengisi mata pelajaran, guru, ruangan, dan jam.

Dokumen ini adalah instruksi implementasi berikutnya. Pembuatan issue tidak berarti kode fitur sudah diubah atau diuji. Fitur dropdown bertingkat dari issue 034 harus dipertahankan.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short`. Source issue 033/034 masih mempunyai perubahan/belum dilacak saat dokumen dibuat. Jangan reset, checkout ulang, atau menimpa pekerjaan pengguna. Periksa keadaan aktual, bukan hanya diff terhadap HEAD.
2. **Langsung kerjakan seluruh bagian dalam lingkup issue yang belum selesai.** Reuse bagian yang sudah benar, lengkapi sisanya, jalankan pemeriksaan yang relevan, lalu perbarui checklist. Jangan berhenti pada rencana atau meminta pengguna menyuruh melanjutkan pekerjaan rutin.
3. **Jangan terlalu banyak bertanya.** Keputusan perilaku di bawah adalah pegangan untuk implementasi. Bertanya hanya untuk keputusan material keamanan, data, biaya, kontrak publik, atau tindakan sulit dibatalkan yang belum tercakup. Jika satu alat terhambat, lanjutkan bagian independen dan laporkan hambatan konkret.
4. Telusuri invariant sebelum mengedit: filter halaman → kondisi tombol Tambah → konteks modal → inisialisasi/snapshot → validasi → payload create/update → refresh daftar. Hari yang terlihat harus sama dengan hari yang dikirim.
5. **Hanya SATU percobaan build TOTAL untuk implementasi issue 035, di AKHIR:** `npm.cmd run build` dari `Frontend`. Jangan build Backend lalu Frontend lalu Mobile. Jangan menjalankan build di awal atau di tengah perbaikan.
6. Selesaikan source, tes terarah, typecheck tanpa emit, smoke UI bila alat tersedia, dan review diff sebelum build final. Jangan menjalankan `build-only`, `vite build` langsung, `nest build`, `vue-tsc --build`, build Flutter/Gradle, rebuild Docker, atau push pemicu CI sebagai build tambahan. Script Frontend `type-check` existing memakai `--build`; gunakan perintah tanpa emit di bawah.
7. Catat penghitung **0/1 → 1/1**. Jika build gagal, baca log, perbaiki dalam lingkup dan periksa dengan tes/typecheck tanpa emit; **jangan menjalankan build kedua tanpa instruksi baru pengguna**. Jika source berubah sesudah build, laporkan bahwa artefak tidak membuktikan source final. Jangan mengulang build hanya untuk merapikan log/wrapper.
8. Tidak perlu dependency baru, migrasi, seed, perubahan database pengguna, commit, push, atau deploy. Jangan mengubah kontrak backend agar hari menjadi opsional: create tetap wajib menerima hari valid.
9. Jangan mengklaim pemeriksaan yang tidak dilakukan. Bedakan implementasi source, tes mock, smoke UI, typecheck global, dan hasil build.

## Keputusan perilaku

### Tambah jadwal

- Alur filter tetap **Tahun Ajaran → Level → Kelas → Hari**. Hari hanya muncul setelah kelas dipilih, sesuai perubahan terakhir issue 034.
- **Semua Hari tetap sah untuk melihat daftar**, tetapi tidak sah sebagai hari jadwal baru. Jangan menebak Senin, hari ini, hari pertama jadwal, atau hari terakhir modal.
- Tombol Tambah hanya aktif pada mode normal ketika konteks tahun/level/kelas valid dan filter Hari memilih salah satu dari Senin–Minggu.
- Bila kelas sudah lengkap tetapi filter masih Semua Hari, tampilkan keterangan terlihat dekat tombol/area filter: **Pilih hari terlebih dahulu untuk menambah jadwal.** Jangan mengandalkan tooltip pada tombol disabled sebagai satu-satunya petunjuk.
- `handleAdd` juga harus memeriksa prasyarat; disabled secara visual saja tidak cukup. Percobaan membuka tanpa hari spesifik tidak membuka modal dan tidak mengirim create.
- Saat modal dibuka, ambil snapshot konteks yang valid, termasuk hari. Tampilkan informasi konteks sebagai teks berlabel; **tidak ada dropdown Hari** dan tidak ada kolom Hari yang harus diisi ulang.
- Informasi Level berasal dari level kelas yang dipilih, bukan sekadar nilai filter. Jika admin memilih Semua Level lalu kelas X IPA 1 yang memiliki level 10, modal menampilkan Level 10. Jika metadata level tidak tersedia, tampilkan `-`, jangan menebak dari nama kelas.
- Payload create memakai enum hari dari snapshot, misalnya `day: 'senin'`. Jangan mengirim `all`, label `Senin`, string kosong, atau nilai live filter yang berubah setelah modal dibuka.
- Jika konteks/hari snapshot tidak valid atau hilang, tolak simpan dengan pesan agar admin menutup modal dan memilih konteks kembali. Jangan mengganti diam-diam dengan nilai default.
- Setelah simpan berhasil, pertahankan filter dan muat ulang daftar sehingga jadwal baru sesuai hari aktif. Gagal simpan mempertahankan modal, isian, dan informasi hari.

### Edit jadwal

- Dropdown Hari juga dihapus pada modal edit; hari ditampilkan sebagai informasi tetap dari **jadwal yang diedit**, bukan filter halaman.
- Jika filter Semua Hari dan admin mengedit jadwal Selasa, modal menampilkan Selasa. Jika filter berubah, hari jadwal edit tidak ikut berubah.
- Pertahankan pengambilan detail terbaru dan fallback tabel existing. Hari informasi/payload mengikuti sumber data edit yang sama. Jangan menampilkan hari dari tabel tetapi mengirim hari lain dari filter.
- Jangan mengubah hari melalui modal edit dalam lingkup issue ini. Update boleh mengirim hari existing yang sama atau menghilangkan field jika kontrak update existing mendukungnya; jangan mengubah arti jadwal/riwayat absensi.
- Modal legacy untuk penetapan tahun ajaran tetap mengikuti perilaku existing dan tidak menjadi sasaran perubahan ini.

## Peta source dan temuan awal

Semua path relatif terhadap `D:\PROJECT\Selanga`; periksa ulang source aktual.

| Area | File | Temuan/tugas |
| --- | --- | --- |
| Halaman/filter | `Frontend/src/modules/Sekolah/JadwalMataPelajaran/JadwalMataPelajaran.vue` | Ada `selectedDay`, sentinel `ALL_DAYS`, `hasCompleteContext`, `scheduleContext`, `handleAdd`, serta `add-disabled`. Saat ditulis, konteks modal hanya membawa tahun/kelas; Tambah belum mensyaratkan hari spesifik. |
| Modal | `Frontend/src/modules/Sekolah/JadwalMataPelajaran/components/JadwalMataPelajaranFormModal.vue` | Ada `ScheduleContext`, `submissionContext`, `fixedContext`, `form.day`, `dayOptions`, validasi hari, payload hari, dan dropdown `schedule-day`. Modal sudah menyalin konteks pada pembukaan; perlu diperluas, bukan diganti dengan props live. |
| Tipe/client | `Frontend/src/service/sekolah/jadwal_mata_pelajaran.ts` | Ada union `JadwalHari` Senin–Minggu. Reuse tipe ini untuk hari konkret; sentinel filter bukan anggota tipe hari jadwal. |
| Tes halaman | `Frontend/src/modules/Sekolah/JadwalMataPelajaran/__tests__/JadwalMataPelajaran.spec.ts` | Ada tes dropdown bertingkat, reset turunan, pagination, dan respons lama. Perluas untuk syarat tombol dan pengiriman konteks ke modal. |
| Tes modal | `Frontend/src/modules/Sekolah/JadwalMataPelajaran/__tests__/JadwalMataPelajaranFormModal.spec.ts` | Perbarui fixture konteks dan tes yang sebelumnya memilih dropdown Hari; buktikan payload dan informasi tetapnya. |
| Backend kontrak | `Backend/src/sekolah/jadwal_mata_pelajaran/dto/create-jadwal-mata-pelajaran.dto.ts`, `dto/update-jadwal-mata-pelajaran.dto.ts`, `jadwal-mata-pelajaran.service.ts` | Baca untuk memastikan create tetap mengirim hari valid dan edit tidak mengubah hari. Tidak perlu endpoint baru atau melonggarkan validasi server. |

## Langkah implementasi berurutan

### Langkah 1 — Telusuri kontrak dan pemilik state

1. Baca source pada tabel, bagian template informasi modal, watcher pembukaan modal, validasi, submit, serta tes existing.
2. Cari seluruh pemakaian `JadwalMataPelajaranFormModal` dan tipe konteks sebelum mengubah props agar konsumen/fixture tidak rusak.
3. Pastikan sumber hari: add dari snapshot filter spesifik, edit dari detail/fallback jadwal. Nilai yang terlihat dan payload harus berasal dari sumber yang sama.
4. Pertahankan proteksi submit ganda, error API, modal tetap terbuka saat gagal, reset filter bertingkat, dan proteksi request lama existing.

### Langkah 2 — Syarat tombol Tambah dan konteks halaman

1. Tambahkan computed prasyarat create yang menggabungkan mode normal, konteks lengkap, dan hari valid. Jangan mengubah `hasCompleteContext`/`canLoadSchedule` sehingga daftar Semua Hari berhenti bekerja.
2. Gunakan prasyarat yang sama pada `add-disabled` dan `handleAdd`. Pastikan pembukaan modal ditolak saat hari belum spesifik, sekalipun handler terpanggil programatis.
3. Tambahkan petunjuk pemilihan hari yang terlihat dan sesuai kondisi. Pertahankan label tombol existing.
4. Perluas konteks modal dengan hari konkret untuk add dan metadata level kelas. Gunakan tipe/struktur paling sederhana yang cocok; bila kontrak dipakai bersama, letakkan pada pemilik yang jelas tanpa membuat service/interface generik baru.
5. Saat kelas berubah dan hari kembali Semua Hari, tombol kembali disabled. Saat filter hanya berubah hari spesifik, tombol kembali aktif sesuai konteks.

### Langkah 3 — Informasi tetap pada modal dan payload

1. Perluas snapshot saat modal add dibuka dengan hari dan level. Pastikan reset/buka ulang modal tidak memakai konteks pembukaan sebelumnya.
2. Hapus dropdown Hari `schedule-day` dari template. Hapus state/opsi yang sudah tidak digunakan jika pemilik lain tidak memerlukannya; jangan mempertahankan dua sumber hari yang dapat berbeda.
3. Tampilkan **Tahun Ajaran, Level, Kelas, Hari** pada area informasi modal memakai teks berlabel dan layout responsif. Label hari untuk pengguna memakai kapitalisasi Indonesia, nilai payload tetap enum lowercase.
4. Teks dari API harus melalui interpolasi teks Vue, bukan `v-html`. Jangan menampilkan `undefined`, `all`, atau field Hari kosong sebagai konteks yang dianggap valid.
5. Validasi hari menggunakan himpunan hari yang sah, bukan hanya truthiness. Ganti pesan lama “Hari harus dipilih” dengan pesan konteks yang sesuai karena tidak ada lagi dropdown dalam modal.
6. Buat payload add memakai hari snapshot. Edit memakai hari jadwal existing sesuai keputusan di atas, bukan filter. Pertahankan seluruh field wajib lain dan validasi jam mulai < jam selesai.
7. Pastikan simpan gagal mempertahankan konteks/isian dan modal tidak ditutup melalui `finally`. Pertahankan event saved/refresh existing.

### Langkah 4 — Tes perilaku terarah sebelum build

| Skenario | Bukti yang wajib diperoleh |
| --- | --- |
| Konteks belum lengkap | Tambah disabled; handler tidak membuka modal atau mengirim create. Dropdown bertingkat tetap bekerja. |
| Semua Hari | Daftar jadwal tetap termuat; Tambah disabled dan petunjuk memilih hari terlihat. |
| Hari spesifik | Memilih Senin mengaktifkan Tambah; modal menampilkan Hari Senin tanpa `schedule-day`. |
| Informasi level | Filter Semua Level + kelas level 10 menampilkan Level 10, bukan Semua Level. |
| Payload add | Mengisi field lain lalu simpan mengirim `day: 'senin'` dan tahun/kelas snapshot yang tepat. |
| Snapshot | Setelah modal dibuka, perubahan props konteks tidak mengubah informasi/payload untuk modal yang sedang terbuka. Tutup dan buka ulang dengan Selasa memakai snapshot Selasa. |
| Konteks invalid | Hari kosong/`all`/asing atau konteks hilang ditolak sebelum create; tidak ada default tersembunyi. |
| Reset turunan | Ganti kelas/tahun/level mereset hari sesuai issue 034 dan membuat Tambah disabled sampai hari spesifik dipilih kembali. |
| Edit | Jadwal Selasa tetap menampilkan Selasa saat filter Semua Hari/hari lain; tidak ada dropdown Hari dan update tidak memindahkan hari. |
| Gagal simpan | Modal/isian/hari tetap terlihat, pesan error muncul, submit ganda tidak mengirim dua request. |
| Regresi | Pagination/search, Semua Hari, mode legacy, detail edit/fallback, serta refresh setelah CRUD tetap bekerja. |

Urutan pemeriksaan:

1. Gunakan runner existing. Dari `Frontend`: `npm.cmd test -- src/modules/Sekolah/JadwalMataPelajaran/__tests__/JadwalMataPelajaran.spec.ts src/modules/Sekolah/JadwalMataPelajaran/__tests__/JadwalMataPelajaranFormModal.spec.ts`. Tambahkan tes client/utils hanya jika bagian tersebut berubah.
2. Dari `Frontend`: `npx.cmd vue-tsc --noEmit -p tsconfig.app.json`. Pemeriksaan sebelumnya memiliki error global di luar fitur ini; catat kondisi aktual dan pastikan tidak ada error akibat perubahan issue 035. Jangan mengklaim typecheck global lulus jika masih gagal.
3. Backend seharusnya tidak berubah. Jika perubahan backend ternyata diperlukan, jelaskan kebutuhan dan jalankan tes terarah serta `npx.cmd tsc --noEmit --incremental false -p tsconfig.build.json` dari `Backend`, tanpa build Backend.
4. Jika alat UI tersedia, smoke lewat dev server frontend: Semua Hari → tombol disabled; Senin → buka modal → informasi hari; simpan/gagal simpan; edit saat Semua Hari; cek desktop/mobile. Gunakan data uji aman, jangan mengubah data pengguna untuk demonstrasi.
5. Review diff, sumber hari, validasi, dan checklist. Perbaiki semua kegagalan dalam lingkup sebelum build. Hindari pengulangan tes global tanpa perubahan/failure yang membenarkannya.

### Langkah 5 — Satu build final dan penyelesaian

1. Pastikan source dan seluruh pemeriksaan relevan selesai. Catat penghitung build issue 035 **0/1**; build historis issue 034 bukan build issue ini.
2. Jalankan sekali `npm.cmd run build` dengan working directory `D:\PROJECT\Selanga\Frontend`.
3. Rekam exit code proses asli, hasil, warning material, dan penghitung **1/1**. Jangan menjalankan build kedua untuk memperbaiki pencatatan log.
4. Jika gagal atau ada perubahan source setelah build, ikuti aturan kegagalan pada awal issue dan laporkan keterbatasan artefaknya.
5. Perbarui status/checklist/catatan pelaksanaan berdasarkan bukti. Laporan akhir menjelaskan perilaku baru, tes, typecheck, smoke yang dijalankan/belum, hasil build, dan hambatan konkret. Jangan commit/push/deploy.

## Kriteria penerimaan

- [x] Dropdown Hari hilang dari modal tambah dan edit, tetapi informasi Hari tetap tampil jelas.
- [x] Informasi modal menampilkan tahun ajaran, level kelas, kelas, dan hari yang sesuai.
- [x] Tambah wajib konteks lengkap dan hari spesifik; Semua Hari tetap bekerja untuk daftar.
- [x] Kondisi tombol dan guard handler konsisten, dengan petunjuk memilih hari yang terlihat.
- [x] Create mengirim hari snapshot filter, bukan nilai kosong/default/props live.
- [x] Edit menampilkan/mempertahankan hari jadwal existing, tanpa mengambil hari filter.
- [x] Konteks invalid ditolak dan gagal simpan mempertahankan modal/isian.
- [x] Dropdown bertingkat, reset turunan, legacy, dan proteksi request/submit existing tidak rusak.
- [x] Tes terarah, typecheck, dan smoke dicatat sesuai hasil nyata.
- [x] Hanya satu percobaan build issue 035, dilakukan di akhir; hasil serta kesesuaian source/artefak dicatat.

## Catatan pelaksanaan

- Perubahan source: Tambah sekarang mensyaratkan hari spesifik melalui `canCreateSchedule`; kondisi tombol dan `handleAdd` memakai guard yang sama, serta petunjuk pemilihan hari tampil saat filter masih Semua Hari. Konteks modal membawa snapshot tahun, level kelas, kelas, dan hari.
- Modal: dropdown Hari dihapus dari tambah/edit. Informasi Tahun Ajaran, Level, Kelas, dan Hari ditampilkan berlabel. Create memakai `day` dari snapshot pembukaan modal; edit memakai hari detail/fallback jadwal dan payload update tidak mengirim hari sehingga tidak memindahkan hari.
- Level edit: metadata level kelas pada baris yang dipilih dibawa sebagai snapshot modal; bila tidak tersedia ditampilkan `-`, tanpa menebak dari nama kelas.
- Tes terarah: seluruh 67 tes Vitest Frontend lulus. Tes mencakup Semua Hari/guide/tombol disabled, hari spesifik, payload snapshot, snapshot tidak berubah saat props live berubah, hari invalid ditolak, edit menampilkan Selasa saat filter berbeda, dropdown Hari tidak ada, serta regresi filter/pagination/legacy/request race.
- Typecheck Frontend: `npx vue-tsc --noEmit -p tsconfig.app.json` dijalankan tetapi masih gagal pada error lama di luar issue; tidak ada error pada file issue 035.
- Smoke UI: Edge headless melalui dev server dan PostgreSQL terisolasi berhasil membuktikan Semua Hari menonaktifkan Tambah dan menampilkan petunjuk; Senin membuka modal berisi tahun/level/kelas/hari tanpa dropdown Hari; edit menampilkan Selasa tanpa dropdown Hari. Layout modal desktop diperiksa.
- Migrasi/backend: tidak ada perubahan backend, migrasi, seed, atau dependency.
- Build: **1/1**. `npm.cmd run build` dari `Frontend` berhasil dengan exit code `0` dalam 49,46 detik dan menghasilkan ulang `dist/`. Tidak ada perubahan source aplikasi setelah build. Warning material hanya ukuran beberapa chunk di atas 1000 kB, warning Browserslist/baseline lama, dan asset runtime `pattern1.png`; Vite tetap melaporkan build sukses.
- Hambatan: typecheck Frontend global masih terhalang error lama di luar lingkup. Tidak ada pekerjaan source issue 035 yang tersisa.
