# Issue 056 - Perbaiki error seeding ulang dan Prisma generate terkunci

## Status dan tujuan

- Status: `DONE`.
- Tanggal: 25 November 2026.
- Cakupan: seed tab sekolah/admin, integrasi seed lengkap, `resetdb.ps1`, dan dokumentasi/pengujian terkait.
- Audit pelaksanaan issue ini: `3/3`.
- Percobaan build pelaksanaan issue ini: `1/1`.

Pengguna melaporkan error ketika mencoba seeding setelah perubahan jadwal absensi multi hari. Penelusuran menemukan dua masalah berbeda: seed tab menambahkan path yang sama ketika diulang, dan Windows menolak penggantian DLL Prisma yang masih digunakan backend.

Tujuan issue adalah memastikan seed tab dapat diulang tanpa menambah duplikat, seed lengkap tetap berjalan, jadwal absensi tetap mengikuti struktur grup multi hari, dan kegagalan generate tidak pernah diteruskan menjadi reset database.

**Sebagian perbaikan sudah ada di working tree.** Jangan menulis ulang implementasi yang sudah benar. Audit, lengkapi bukti yang kurang, dan perbaiki temuan yang masih ada. Pembuatan issue ini tidak berarti seluruh kriteria sudah terbukti.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, serta `git status --short` sebelum mengedit. Periksa diff pada file terkait. Pertahankan perubahan lokal pengguna; jangan reset, clean, restore massal, stash, atau menimpa pekerjaan lain.
2. **Langsung kerjakan sampai selesai dan jangan terlalu banyak bertanya.** Keputusan perilaku sudah ditetapkan di sini. Tentukan detail rutin menggunakan pola existing tanpa meminta konfirmasi lagi.
3. Bertanya hanya untuk keputusan material tentang keamanan, penghapusan data nyata, produksi, biaya, atau tindakan sulit dibalik yang belum diizinkan. Jangan meminta izin berulang untuk pembacaan source, perbaikan kode, atau tes terisolasi yang sudah termasuk lingkup ini.
4. Telusuri alur sebelum mengedit. Gunakan helper dan pemilik perilaku existing; jangan menambah framework, dependency, konfigurasi baru, atau abstraksi generik tanpa kebutuhan nyata.
5. **Lakukan tepat TIGA putaran pengecekan seluruh issue sebelum build.** Ini tiga audit berurutan, bukan tiga build dan bukan kewajiban menjalankan seluruh test suite tiga kali.
6. **Jika pada audit masih ada langkah yang belum dikerjakan atau perilaku salah, langsung kerjakan dan verifikasi bagian terdampak.** Jangan hanya menulis saran atau menawarkan kelanjutan. Perbaikan tidak memulai hitungan audit dari awal.
7. **Build hanya SATU percobaan TOTAL di AKHIR**, setelah implementasi, formatter, tes, typecheck, verifikasi database uji, dan tiga audit selesai. Satu-satunya build untuk issue ini adalah `npm run build` dari `Backend` (`npm.cmd run build` pada Windows). Kegagalan tetap memakai jatah `1/1`.
8. Jangan menjalankan build Frontend/Mobile/Docker, `nest build` terpisah, `tsc` yang menghasilkan artefak, build IDE/CI, atau `start:dev` yang memicu kompilasi aplikasi tambahan. Tes, `tsc --noEmit`, dan `prisma generate` bukan build aplikasi final. Jangan menghitung build issue lama sebagai build issue ini.
9. **Jangan menjalankan `resetdb.ps1`, reset, seed lengkap, seed ulang, atau perbaikan duplikat terhadap database utama/produksi.** Seed lengkap memiliki bagian yang menghapus/membuat ulang data. Gunakan database PostgreSQL uji terpisah yang dibuat khusus untuk pekerjaan ini. Jangan menggunakan Docker lokal karena pengguna sebelumnya melarangnya.
10. Jangan mematikan semua proses Node.js, menghentikan proses pengguna otomatis, menghapus DLL Prisma, mengubah ACL, atau memaksa generate dengan `--no-engine`. Jangan commit, push, deploy, atau mencetak `.env`, password, token, maupun connection string.

## Error yang berhasil direproduksi dan temuan awal

### Error A - Tab duplikat saat seed lengkap diulang

```text
menuAdmin.seed.ts: path tab admin "ringkasan" ambigu; ditemukan lebih dari satu record.
```

- `tabAdmin.seed.ts` dan `tab.seed.ts` sebelumnya memakai `createMany` dengan `skipDuplicates: true`.
- Model `TabAdmin` dan `Tab` belum mempunyai unique constraint pada `path`. Karena insert menghasilkan ID baru, `skipDuplicates` tidak mencegah duplikasi path.
- Seed menu memakai `indexUniqueReferences` dan menolak path ambigu. Penolakan ini benar; jangan mengubahnya menjadi pemilihan record pertama secara sembarang.
- Perbaikan awal: cari tab berdasarkan path, validasi keunikan referensi existing, lalu hanya buat path yang belum ada dalam transaksi `Serializable`.

### Error B - DLL Prisma terkunci di Windows

```text
EPERM: operation not permitted, rename
...query_engine-windows.dll.node.tmp... -> ...query_engine-windows.dll.node
```

- Error ditemukan pada `prisma generate`, sebelum seed/reset.
- Saat reproduksi, proses backend proyek yang menjalankan `dist/main` memuat DLL tersebut. Nomor PID berubah-ubah; jangan hardcode PID dari sesi sebelumnya.
- Solusi operasional adalah menghentikan backend/Prisma Studio milik proyek yang memegang DLL sebelum generate/reset. Kegagalan generate harus tetap menghentikan reset.
- `resetdb.ps1` sudah menempatkan generate sebelum reset dan sudah mempunyai pesan bantuan EPERM. Jangan menganggap pesan bantuan melepaskan lock atau bahwa generate sudah berhasil.

### Bukti sesi sebelumnya, bukan pengganti pemeriksaan saat pelaksanaan

- Seed absensi mandiri pada database lokal berhasil dengan exit code 0.
- Seluruh 13 migrasi dan seed lengkap berhasil pada database uji kosong.
- Sebelum perbaikan tab, pengulangan seed lengkap menghasilkan error path ambigu.
- Setelah perbaikan, `prisma db seed` berhasil dua kali berturut-turut pada database PostgreSQL uji: 49 tab sekolah, 8 tab admin, 2 grup jadwal umum, dan 10 anggota hari.
- Tiga suite seed/31 tes dan typecheck file seed terkait lulus pada sesi tersebut.
- Database uji sesi itu sudah dihapus. Jangan menganggapnya masih tersedia atau menggunakan nama database yang kebetulan sama tanpa memeriksa kepemilikannya.
- Database utama saat diperiksa tidak mempunyai path tab sekolah/admin duplikat; tidak ada deduplikasi atau reset database utama yang dilakukan.

## Lokasi kerja

| File/lokasi | Peran |
| --- | --- |
| `Backend/seeds/tab.seed.ts` | Fixture tab sekolah dan pencegahan insert path yang sudah ada. |
| `Backend/seeds/tabAdmin.seed.ts` | Fixture tab administrator platform dengan aturan yang sama. |
| `Backend/seeds/seedReference.ts` | `indexUniqueReferences` dan `requireReference`; pertahankan penolakan referensi ambigu/hilang. |
| `Backend/seeds/menu.seed.ts`, `menuAdmin.seed.ts`, `subMenu.seed.ts`, `subMenuAdmin.seed.ts` | Konsumen ID tab. Jangan kembali ke ID tetap atau indeks array. |
| `Backend/prisma/seed.ts` | Urutan seed lengkap; `studentAttendanceSeed` dipanggil terakhir. |
| `Backend/seeds/studentAttendance.seed.ts` | Jadwal absensi umum memakai grup multi hari; pengulangan tidak boleh menambah jadwal yang sama. |
| `Backend/package.json`, `Backend/prisma.config.ts` | Konfigurasi perintah seed, schema, datasource, dan versi Prisma. Periksa prioritas konfigurasi aktual. |
| `resetdb.ps1` | Generate dahulu, lalu migrate reset dengan seed otomatis satu kali; pengelolaan exit code, lokasi, dan `NODE_OPTIONS`. |
| `Backend/test/seeds/tab-seeds.spec.ts` | Tes tab berulang, preservasi ID/metadata, dan penolakan path ambigu. |
| `Backend/test/seeds/menu-seeds.spec.ts` | Tes pemetaan menu/tab aktual; riwayat mata pelajaran sekarang berada di Absensi Siswa. |
| `Backend/test/seeds/student-attendance-seed.spec.ts`, `Backend/test/jest-seeds.json` | Tes seed absensi dan konfigurasi suite seed. |
| `Docs/Operations/043-reset-dummy-absensi-sman9.md` | Cara menjalankan, risiko reset, penyebab EPERM, dan struktur dataset. |

## Keputusan perilaku

1. Identitas tab seed adalah `path` pada tabelnya masing-masing. Path sekolah dan admin boleh sama karena berbeda tabel.
2. Record existing dengan path yang sama dipakai kembali tanpa mengubah ID, nama, deskripsi, ikon, dan timestamps. Tambahkan hanya tab yang belum ada. Jangan mengandalkan urutan hasil query.
3. Jika path yang dibutuhkan sudah mempunyai lebih dari satu record, seed tab harus gagal dengan pesan jelas **sebelum menulis tab baru**. Jangan menghapus/merge otomatis, memilih ID terkecil, atau mengganti referensi menu/izin tanpa audit data terpisah.
4. Jangan menambahkan unique constraint `path` pada issue ini hanya untuk menghindari logika seed. Constraint baru memerlukan audit data existing dan keputusan migrasi yang lebih luas. Gunakan transaksi `Serializable` existing untuk mencegah dua seed bersamaan berhasil menulis duplikat; jika terjadi serialization conflict, operasi harus rollback, bukan menghasilkan data parsial.
5. Tidak perlu membangun mekanisme retry generik. Jangan menangkap seluruh error lalu menganggap seed berhasil.
6. Semua tahap `resetdb.ps1` harus memperhatikan exit code proses asli. Jika generate gagal karena lock maupun sebab lain, jangan menjalankan reset/seed. Kegagalan migrasi/seed juga harus menghasilkan exit code gagal, bukan pesan sukses.
7. Generate berhasil → satu `prisma migrate reset --force --skip-generate` → seed otomatis satu kali melalui konfigurasi Prisma. Jangan menambahkan seed manual kedua sesudah reset.
8. Script selalu mengembalikan lokasi kerja dan `NODE_OPTIONS` milik pemanggil, termasuk ketika gagal. Jangan mengganti konfigurasi permanen atau mengandalkan direktori tempat pengguna menjalankan perintah.
9. Pesan EPERM harus menyebut kemungkinan DLL dipakai backend/Prisma Studio dan tindakan menghentikan proses proyek tersebut. Jangan menyarankan menghapus DLL, menjalankan sebagai Administrator sebagai solusi default, atau melewati generate.
10. Jadwal umum baru tetap dua grup, masing-masing Senin-Jumat. Pengaturan berbeda tetap terpisah. Perubahan tab/reset tidak boleh merusak riwayat, QR, tahun ajaran, hak tenant, atau idempotensi seed absensi.
11. Keberhasilan seed lengkap dua kali tidak berarti seluruh isi database identik. Beberapa seed lain memang memperbarui atau membentuk ulang data. Bukti idempotensi dalam issue ini khusus tab, referensi navigasi, dan jadwal umum yang ditetapkan; jangan memperluas perombakan semua seed tanpa temuan terkait.

## Langkah implementasi berurutan

### Langkah 1 - Audit source dan konfigurasi

1. Baca semua lokasi kerja dan diff existing. Pastikan dua error di atas masih relevan pada source terbaru.
2. Telusuri `resetdb.ps1` → generate → migrate reset → seed Prisma → seed tab → seed menu → seed absensi. Catat kapan database dapat berubah dan di mana proses harus berhenti jika gagal.
3. Periksa versi Prisma, script `prisma.seed`, dan `prisma.config.ts`. Pastikan perintah seed aktual tetap menunjuk `prisma/seed.ts`. Warning deprecation bukan bukti kegagalan; jangan melakukan upgrade Prisma dalam issue ini.
4. Periksa database target hanya melalui metadata yang diperlukan dan tanpa membocorkan URL/kredensial. Validasi host/nama database uji sebelum melakukan write.

### Langkah 2 - Tuntaskan pencegahan duplikasi tab

1. Pertahankan fixture tab existing. Gunakan set path fixture untuk query hanya path yang relevan pada tabel yang tepat.
2. Dalam transaksi `Serializable`, baca record existing, panggil `indexUniqueReferences`, dan hitung fixture yang belum ada.
3. Validasi ambiguitas seluruh path yang dibutuhkan sebelum insert pertama. Jika tidak ada yang kurang, jangan menulis apa pun.
4. Tambahkan tab yang kurang; jangan memperbarui record existing. Pastikan rollback atomik pada konflik/error.
5. Audit konsumen ID tab agar seluruh pemetaan tetap memakai path/nama sesuai pola existing. Jangan menutupi duplicate reference dengan fallback positional.
6. Verifikasi tes navigasi mengikuti source sekarang: riwayat absensi mata pelajaran berada pada submenu Absensi Siswa. Jangan membuat ulang submenu lama hanya untuk meluluskan tes yang tertinggal.

### Langkah 3 - Tuntaskan alur gagal generate/reset

1. Pertahankan generate sebelum operasi reset destruktif. Jangan menambahkan `--skip-seed` atau pemanggilan seed kedua.
2. Periksa hasil setiap native command melalui `$LASTEXITCODE` segera setelah perintah tersebut. Pesan bantuan harus mempertahankan exit code gagal dan tidak menyembunyikan output error asli.
3. Saat generate gagal, tampilkan bantuan EPERM sebagai petunjuk bersyarat, karena generate juga dapat gagal karena sebab lain. Jelaskan bahwa database belum di-reset pada titik ini.
4. Saat migrasi/seed gagal, jangan menyatakan database belum berubah; reset mungkin sudah berjalan. Pesan harus membedakan kegagalan generate dari kegagalan reset/seed.
5. Pastikan blok `finally` memulihkan lokasi dan `NODE_OPTIONS` sebelumnya, termasuk nilai awal kosong/tidak disetel. Pertahankan pemanggilan relatif terhadap `$PSScriptRoot`.
6. Jangan mematikan proses apa pun secara otomatis. Bila perlu mereproduksi lock, gunakan proses uji milik sendiri; backend pengguna yang sedang aktif tidak boleh dihentikan oleh script reset.

### Langkah 4 - Tambahkan bukti otomatis yang belum ada

Gunakan tes existing jika sudah membuktikan kebutuhan. Tambahkan hanya tes perilaku yang belum tercakup.

| Skenario | Hasil wajib |
| --- | --- |
| Seed tab sekolah/admin pada tabel kosong | Seluruh fixture yang diperlukan dibuat, tanpa path berulang. |
| Tab existing dan sebagian fixture hilang | ID/metadata existing tetap; hanya yang kurang ditambahkan. |
| Seed tab dijalankan dua kali | Jumlah, ID, dan metadata tab stabil pada run kedua. |
| Path existing ambigu | Pesan menyebut path dan sumber; tidak ada insert tab baru. |
| Urutan query acak dan ID tidak berurutan | Pemetaan menu/submenu tetap benar. |
| Dua seed tab bersamaan pada PostgreSQL | Tidak ada duplikat path; konflik transaksi boleh gagal dengan rollback yang jelas. |
| Generate gagal | Reset dan seed tidak dipanggil; script gagal; lokasi/env pulih. |
| Generate sukses, reset/seed gagal | Script gagal tanpa pesan sukses; lokasi/env pulih. |
| Semua tahap script sukses | Generate satu kali, reset satu kali, tidak ada seed manual tambahan. |
| Script dipanggil dari direktori lain | Tetap memakai folder Backend proyek yang benar. |
| Seed lengkap dua kali pada database uji | Kedua run sukses; tidak muncul tab ambigu; tetap dua grup/10 hari jadwal umum. |

1. Dari `Backend`, jalankan `npx jest --config test/jest-seeds.json --runInBand`.
2. Verifikasi file seed dengan `npx tsc --noEmit --esModuleInterop --experimentalDecorators --emitDecoratorMetadata --target ES2023 --module commonjs --moduleResolution node --skipLibCheck seeds/studentAttendance.seed.ts seeds/tab.seed.ts seeds/tabAdmin.seed.ts`.
3. Jalankan typecheck aplikasi Backend `npx tsc --noEmit --incremental false -p tsconfig.build.json` bila file/config aplikasi ikut terdampak. Jangan menggantinya dengan build awal.
4. Untuk script PowerShell, gunakan harness atau fasilitas tes yang sudah terpasang. Jalankan `resetdb.ps1` sebagai proses anak karena script memakai `exit`. Simulasikan `npx.cmd` di direktori uji agar dapat menguji exit code dan urutan perintah tanpa menyentuh database utama.
5. Harness harus membuktikan reset tidak dipanggil setelah generate gagal. Periksa log argumen shim, exit code proses anak, dan pemulihan lokasi/env dari harness yang tepat. Jangan menyatakan mock membuktikan DLL Windows benar-benar tidak terkunci.
6. Tidak perlu memasang framework tes baru. Verifikasi parser PowerShell dan harness terarah cukup bila Pester tidak tersedia. Jangan menonaktifkan kebijakan keamanan mesin secara permanen.

### Langkah 5 - Buktikan dengan PostgreSQL terisolasi

1. Buat database uji baru bernama jelas, misalnya `selanga_issue056_test_<timestamp>`, pada instance pengembangan yang tersedia. Pastikan database baru milik pengujian ini dan berbeda dari database utama sebelum write/reset/drop.
2. Jangan memakai Docker lokal. Bila PostgreSQL uji benar-benar tidak tersedia, selesaikan source/tes lainnya dan laporkan verifikasi runtime tertunda; jangan mencentang bukti PostgreSQL.
3. Terapkan migrasi pada database uji. Gunakan URL uji secara eksplisit bila tool mendukung `--url`; jika memakai env, berikan hanya kepada proses anak dan pastikan config Prisma tidak mengarah kembali ke database utama.
4. Jalankan seed lengkap melalui **perintah Prisma yang sama dengan konfigurasi proyek**, bukan hanya memanggil fungsi seed absensi. Pada Windows gunakan `npx.cmd prisma db seed` atau invocation ekuivalen dengan `node_modules/.bin` ada di PATH. Menjalankan CLI Prisma langsung dengan Node tanpa PATH npm dapat menghasilkan error palsu `ts-node is not recognized`.
5. Jalankan dua kali pada database uji yang sama tanpa reset di antaranya. Simpan exit code dan ringkasan hasil kedua run. Jangan mencetak connection string.
6. Bandingkan snapshot tab setelah run pertama dan kedua: jumlah, ID, path, metadata, serta tidak adanya path duplikat. Audit referensi menu/submenu hasil seed.
7. Periksa sekolah target berdasarkan UUID yang dipakai seed absensi, bukan asumsi numeric ID. Verifikasi dua grup, masing-masing lima hari 1–5 dengan pengaturan konsisten, dan tidak ada grup kosong.
8. Uji konflik seed tab bersamaan secara terarah pada database uji, tanpa menjalankan seluruh seed lengkap secara paralel. Pastikan jumlah path tetap unik dan kegagalan serialization tidak meninggalkan insert parsial.
9. Uji jalur reset/seed otomatis hanya terhadap database uji milik pekerjaan ini, tanpa berhenti/memulai backend aplikasi. Pastikan script tidak memicu generate/build tambahan secara tersembunyi di luar yang telah dicatat.
10. Setelah bukti diambil dan semua koneksi uji ditutup, hapus hanya database uji yang dibuat pekerjaan ini. Validasi nama/target lagi sebelum penghapusan. Jangan menghapus instance PostgreSQL, database lain, atau instalasi/tool pengguna.

### Langkah 6 - Dokumentasikan hasil dan cara pemulihan

1. Perbarui `Docs/Operations/043-reset-dummy-absensi-sman9.md` seperlunya: reset destruktif, hentikan proses pemakai Prisma sebelum reset, generate gagal berarti reset belum berjalan, dan seed penuh berbeda dari seed absensi mandiri.
2. Jelaskan bahwa perbaikan tab mencegah duplikat baru, bukan membersihkan duplikat existing otomatis. Deduplikasi existing memerlukan audit referensi ID pada menu dan hak akses; jangan membuat script delete massal dalam issue ini.
3. Catat hasil aktual, exit code, jumlah tab/grup, serta keterbatasan. Jangan menyatakan seluruh seed idempotent jika yang dibuktikan hanya bagian tertentu.

### Langkah 7 - Audit seluruh issue tepat tiga putaran

Pada setiap putaran, baca ulang **seluruh issue** dan cocokkan setiap langkah/kriteria dengan source, diff, serta hasil pengujian. Fokus berikut membantu audit, bukan membatasi cakupannya.

1. **Audit 1 - Alur dan kelengkapan.** Periksa seed tab, pemetaan navigasi, seed jadwal multi hari, urutan generate/reset/seed, dan semua jalur berhasil/gagal. Kerjakan langsung langkah yang belum selesai.
2. **Audit 2 - Data dan kegagalan.** Periksa preservasi ID/metadata, ambiguous path, transaksi/konkurensi, isolasi database uji, DLL terkunci, exit code, dan pemulihan env/lokasi. Langsung perbaiki lalu uji bagian terdampak.
3. **Audit 3 - Bukti akhir.** Cocokkan semua kriteria dengan bukti setelah perbaikan terakhir; periksa diff, secret, file sementara, dan cleanup database uji. Pastikan penghitung build masih `0/1` dan seluruh pekerjaan non-build yang memungkinkan sudah dituntaskan.

Catat per audit: temuan, tindakan/file, bukti verifikasi, dan kendala nyata. Jangan hanya menulis `sudah dicek`. Perbaikan pada audit ketiga diverifikasi dalam audit tersebut; tidak perlu memulai tiga putaran baru. Jangan mengulang seluruh tes jika tidak ada perubahan atau kegagalan yang membenarkannya.

### Langkah 8 - Satu build final dan laporan

1. Setelah source selesai, seluruh pemeriksaan non-build yang memungkinkan selesai, dan audit `3/3`, naikkan penghitung build menjadi `1/1`.
2. Dari `Backend`, jalankan **satu kali** `npm run build`. Simpan exit code asli dan ringkasan warning/error. Tidak ada build Frontend/Mobile/Docker atau build Backend kedua.
3. Jika gagal, catat error dan jangan mengulang build. Perbaikan source yang jelas masih boleh dilakukan lalu diverifikasi lewat tes/typecheck, tetapi laporkan bahwa artefak belum memuat perbaikan tersebut.
4. Build Backend tidak menggantikan pemeriksaan seed atau script PowerShell. Jangan menandai migrasi/seed aman hanya karena build lulus.
5. Perbarui status/checklist berdasarkan bukti. Laporkan perbaikan, tes/runtime, tiga audit, jumlah build, dan batas yang masih ada. Jangan menyatakan selesai penuh bila bukti wajib masih tertunda.

## Kriteria penerimaan

- [x] Seed tab sekolah/admin berulang tidak menambah duplikat dan mempertahankan ID/metadata existing.
- [x] Path ambigu ditolak sebelum insert; tidak ada deduplikasi atau pemilihan ID sewenang-wenang.
- [x] Transaksi/konkurensi seed tab dibuktikan tanpa data parsial atau path ganda.
- [x] Pemetaan menu/submenu tetap memakai identitas aktual dan sesuai struktur navigasi sekarang.
- [x] Generate gagal selalu menghentikan reset; pesan EPERM jelas dan tidak mematikan proses otomatis.
- [x] Kegagalan reset/seed menghasilkan exit code gagal dan tidak mengklaim database belum berubah.
- [x] Lokasi kerja dan `NODE_OPTIONS` pulih pada seluruh jalur; script dapat dipanggil dari direktori lain.
- [x] Reset sukses menjalankan seed otomatis satu kali tanpa seed manual tambahan.
- [x] Seed lengkap dua kali berhasil pada PostgreSQL uji; snapshot tab stabil dan jadwal umum tetap dua grup/10 hari.
- [x] Database utama tidak di-reset/seed penuh; database uji dan proses milik pengguna tetap ditangani sesuai batas lingkup.
- [x] Tes seed, harness PowerShell, dan typecheck relevan lulus atau kendala nyata dicatat tanpa klaim berlebihan.
- [x] Tiga audit selesai; seluruh temuan yang dapat dikerjakan langsung dituntaskan.
- [x] Hanya satu percobaan build Backend di akhir; hasilnya dilaporkan jujur.
- [x] Dokumentasi operasi dan catatan pelaksanaan sesuai perilaku serta bukti akhir.

## Catatan pelaksanaan - diisi AI pelaksana

- Kondisi awal/diff yang dipertahankan:
  Perbaikan path-based tab, fixture seed absensi grup multi-hari, urutan seed,
  dan `resetdb.ps1` yang sudah ada dipertahankan. Proses backend pengguna tidak
  dihentikan dan DLL Prisma tidak dihapus.
- Akar masalah yang masih ada dan perubahan yang dilakukan:
  `resetdb.ps1` sebelumnya mengganti exit code native menjadi `1`. Sekarang
  exit code generate/reset asli dipertahankan dan pesan reset gagal menjelaskan
  bahwa database dapat sudah berubah. Referensi submenu lama
  `absensi_mata_pelajaran` dihapus dari akses guru, karena riwayat mata pelajaran
  sekarang menjadi tab di halaman Absensi Siswa.
- Bukti seed tab berulang/preservasi metadata/ambiguitas:
  Test PostgreSQL nyata mempertahankan ID, nama, deskripsi, ikon, dan timestamp
  record existing, hanya menambahkan path yang hilang, dan stabil saat diulang.
  Path `ringkasan` ganda ditolak sebelum insert; record tetap dua dan tidak ada
  tab fixture lain yang ditulis.
- Bukti konkurensi PostgreSQL:
  Dua seed sekolah/admin dijalankan bersamaan pada client Prisma berbeda.
  Suite lulus; hasil akhir tetap 49 path tab sekolah dan 8 path tab admin,
  seluruh path unik, dengan hasil serialization conflict yang rollback bila
  salah satu transaksi dibatalkan.
- Bukti harness reset/exit code/env/lokasi:
  `Backend/test/resetdb-harness.ps1` lulus tiga skenario: generate gagal
  mengembalikan exit `17` tanpa reset, reset gagal mengembalikan exit `23`
  setelah generate, dan jalur sukses mengembalikan `0` dengan tepat dua
  perintah Prisma. Setiap perintah berjalan dari folder Backend, mewarisi
  `NODE_OPTIONS` pemanggil, dan mendapat tambahan heap 2048 MB.
- Bukti seed lengkap dua kali dan hasil tab/grup:
  `npx prisma db seed` berhasil dua kali berturut-turut dengan exit code `0`
  pada database uji. Snapshot run pertama dan kedua identik untuk tab sekolah
  (49), tab admin (8), referensi menu/submenu, dan grup jadwal. Dua grup jadwal
  masing-masing memiliki hari 1-5 dan satu variasi pengaturan bersama.
- Bukti isolasi serta cleanup database uji:
  Database `selanga_issue056_test_20261125_1` dibuat khusus, target divalidasi
  sebelum write, lalu dihapus setelah semua bukti diambil. Database aplikasi
  tidak di-reset atau di-seed.
- Hasil tes/typecheck:
  `jest --config test/jest-seeds.json --runInBand`: 3 suite/31 tes lulus;
  suite PostgreSQL dilewati ketika env tidak diberikan. Suite PostgreSQL
  terarah dengan env: 1 suite/3 tes lulus. Typecheck file seed dan aplikasi
  Backend lulus.
- Audit 1 - temuan, tindakan, bukti:
  Dokumentasi sempat menyebut urutan generate setelah migrasi dan menu lama
  Absensi Mata Pelajaran. Dokumentasi diperbaiki; seed akses guru dibersihkan
  dari path submenu lama. Tes seed dan typecheck lulus.
- Audit 2 - temuan, tindakan, bukti:
  Exit code native sebelumnya tidak dipertahankan. Implementasi dan harness
  diperbaiki untuk generate/reset gagal. PostgreSQL nyata membuktikan
  preservasi, ambiguitas, dan race seed tanpa data parsial.
- Audit 3 - temuan, tindakan, bukti:
  Diff, secret, file sementara, database uji, dan proses pemilik DLL diperiksa.
  Tidak ada kredensial baru atau file snapshot sementara yang tertinggal.
  Pekerjaan non-build selesai dan build dijalankan setelah audit.
- Tindak lanjut review - race per tabel:
  Empat operasi seed dijalankan terpisah dalam satu `Promise.allSettled`.
  Keberhasilan tab sekolah dan tab admin diperiksa per tabel, sehingga client
  berbeda boleh menang pada tabel berbeda selama hasil akhir masing-masing
  lengkap dan seluruh path unik. Recheck PostgreSQL lulus 3/3.
- Tindak lanjut review - pemulihan di proses yang sama:
  Logika reset dipindahkan ke `Invoke-DatabaseReset`. Script normal tetap
  memanggil fungsi lalu `exit`; harness melakukan dot-source dan memanggil
  fungsi dalam proses yang sama. Setelah setiap skenario, harness langsung
  memeriksa lokasi dan `NODE_OPTIONS`, sehingga blok pemulihan yang rusak akan
  menggagalkan harness. Eksekusi normal setelah refactor juga diuji terhadap
  database guard; EPERM tetap menghentikan reset dengan exit code `1`.
- Tindak lanjut review - normalisasi path Windows:
  Perbandingan lokasi tidak lagi mencoba mengubah alias melalui `Get-Item`.
  Harness menyimpan `(Get-Location).Path` tepat setelah `Push-Location` dan
  memakai nilai aktual tersebut sebagai pembanding setelah setiap fungsi reset
  kembali. Ini membandingkan representasi path dari proses yang sama, sehingga
  alias pendek pada direktori induk tidak memengaruhi hasil. Tiga skenario
  harness lulus di lingkungan dengan alias `ASUSVI~1`.
- Build `0/1` atau `1/1`, perintah, exit code asli, warning/error:
  `1/1`, `npm.cmd run build` dari `Backend`, exit code asli `0`, tanpa warning
  atau error build. Tidak ada build Frontend/Mobile/Docker dan tidak ada build
  ulang. Perubahan tindak lanjut hanya berada pada reset PowerShell, seed, dan
  test; tidak ada input `tsconfig.build.json` yang berubah setelah build.
  Perbaikan normalisasi path terakhir hanya menyentuh harness, sehingga build
  tidak diulang.
- Dokumentasi dan batas verifikasi yang masih ada:
  Test reset/seed otomatis dijalankan langsung dengan
  `prisma migrate reset --force --skip-generate` pada database uji terpisah:
  exit code `0`, 13 migrasi diterapkan, dan seed Prisma dijalankan satu kali.
  Jalur sukses script dengan generate nyata tidak dapat dijalankan tanpa
  menghentikan backend pemilik DLL, sesuai larangan issue; jalur tersebut
  dibuktikan dengan shim yang mencatat argumen, urutan, exit code asli, lokasi,
  dan NODE_OPTIONS. Generate nyata dengan DLL terkunci direproduksi dengan
  EPERM, dan `resetdb.ps1` nyata berhenti dengan exit code `1` sebelum reset.
  Database utama tidak disentuh. Kedua database uji sudah dihapus.
