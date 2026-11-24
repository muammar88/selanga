# Issue 046 - Perbaiki Pagination Tabel untuk Data Banyak

## Status dan tujuan

**Status akhir: `SELESAI`.** Implementasi dan verifikasi diselesaikan pada 24 November 2026.

<!-- Riwayat status awal:
`BELUM DIKERJAKAN` — Dibuat pada 24 November 2026 dari diskusi pagination tabel web. Permintaan saat ini hanya membuat issue. Implementasi dimulai ketika pengguna meminta AI menjalankan issue ini.

-->

Tujuan: jumlah tombol pagination tetap terbatas walaupun data sangat banyak, dan kontrol navigasi tetap terlihat ketika isi tabel digulir horizontal. Perbaikan berlaku pada komponen tabel bersama agar halaman lain ikut mendapat perbaikan.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Pertahankan perubahan pengguna yang sudah ada. Jangan reset, restore massal, atau menghapus file di luar pekerjaan ini.
2. **Kerjakan sampai tuntas dan jangan terlalu banyak bertanya.** Gunakan keputusan di issue dan pola existing untuk pilihan teknis rutin. Jangan meminta konfirmasi ulang tentang ellipsis, posisi footer, warna, atau nama helper. Bertanya hanya jika ada keputusan material tentang keamanan, data, biaya, kontrak publik, atau tindakan sulit dibatalkan yang belum diizinkan.
3. Telusuri perilaku dan invariant sebelum mengedit. Reuse komponen, composable, dan mekanisme event yang sesuai. Jangan menambah dependency, endpoint, atau sistem pagination baru per halaman.
4. **Lakukan tepat TIGA putaran audit terhadap SELURUH issue sebelum build.** Pada setiap putaran, cocokkan implementasi dengan setiap langkah dan acceptance criteria. Jika ada yang belum dikerjakan atau belum benar, **langsung kerjakan dan verifikasi bagian yang terdampak**, bukan hanya menuliskannya sebagai saran.
5. Tiga putaran adalah tiga audit berurutan, **bukan tiga kali build dan bukan tiga kali seluruh test suite**. Gunakan kembali bukti yang masih valid. Ulang tes hanya jika perubahan atau temuan baru memerlukannya.
6. **Build hanya SATU percobaan TOTAL dan hanya di AKHIR**, setelah implementasi, pemeriksaan diff, tes terarah, dan ketiga audit selesai. Jalankan `npm.cmd run build` dengan working directory `Frontend`.
7. Sebelum tahap akhir jangan menjalankan `build`, `build-only`, `vite build`, build Backend/Mobile, atau perintah lain yang memicu build produksi. Pemeriksaan visual boleh memakai Vite dev server dan tes boleh memakai runner existing; keduanya bukan build produksi. Jangan push untuk memicu build CI.
8. Catat penghitung build `0/1 -> 1/1`, perintah, exit code, dan hasil sebenarnya. Jika build gagal, diagnosis dan perbaiki yang memungkinkan dengan pemeriksaan source/tes terarah; **jangan build ulang tanpa instruksi baru pengguna**. Jika source berubah setelah build, jelaskan bahwa hasil build tidak memvalidasi source final.
9. Jangan commit, push, deploy, menjalankan reset database/seed, atau mengubah data produksi. Jangan mengklaim tes/visual/build berhasil jika tidak dijalankan.

## Masalah dan reproduksi

Screenshot pengguna menunjukkan tabel riwayat absensi mata pelajaran berisi **461 data**. Dengan ukuran halaman 10, ada **47 halaman**. Footer menampilkan semua tombol `1 2 3 ... 47` secara berurutan sehingga sangat lebar, teks total terdesak, dan tombol Next berada jauh di kanan.

Cara reproduksi tanpa mengubah database:

1. Buka halaman riwayat absensi mata pelajaran yang memakai `BaseTable` dengan data lebih dari tujuh halaman. Jika data tersebut tidak tersedia, gunakan fixture lokal/tes dengan metadata 461 baris, 10 per halaman, dan 47 halaman.
2. Perhatikan footer di halaman pertama: seluruh nomor ditampilkan, bukan nomor terbatas dengan ellipsis.
3. Gulir tabel secara horizontal: footer ikut bergerak karena berada di dalam tabel dan container gulir yang sama.
4. Ulangi pada viewport kecil: kontrol menjadi sulit dijangkau.

Angka/nama siswa/tanggal pada screenshot hanya contoh reproduksi, **jangan di-hardcode ke aplikasi**. Screenshot percakapan mungkin tidak tersedia untuk AI berikutnya; spesifikasi teks ini cukup untuk implementasi.

## Temuan source dan peta tanggung jawab

Temuan berikut berdasarkan source ketika issue dibuat. Verifikasi ulang source terbaru sebelum mengedit.

| File | Perilaku/tanggung jawab |
| --- | --- |
| `Frontend/src/composables/usePaginations.ts` | `usePagination` menghitung `totalPages` minimal 1, membuat array seluruh halaman, memvalidasi batas lewat `setPage`, dan memanggil `fetchData`. |
| `Frontend/src/components/Pagination/Pagination.vue` | Pagination utama melakukan `v-for` atas seluruh prop `pages`. Root saat ini berupa `tr`/`td` dan menampilkan total data serta Previous/Next. |
| `Frontend/src/components/Table/BaseTable.vue` | Mengimpor pagination utama, memasangnya dalam `tfoot` di bawah `overflow-x-auto`, meneruskan metadata dan event. Mendukung metadata berupa ref maupun nilai biasa. |
| `Frontend/src/components/Pagination/PaginationCustom.vue` | Sudah memiliki contoh ellipsis, tetapi strukturnya masih baris tabel. Pencarian awal tidak menemukan pemakainya. Periksa seluruh referensi sebelum memutuskan reuse/konsolidasi; jangan langsung mengganti impor dengan komponen ini. |
| `Frontend/src/modules/Sekolah/AbsensiMataPelajaran/AbsensiMataPelajaran.vue` | Halaman utama untuk pembuktian integrasi. Menggunakan `BaseTable` dan `usePagination` dengan `perPage: 10`. |
| `Frontend/src/modules/Sekolah/AbsensiMataPelajaran/__tests__/AbsensiMataPelajaran.spec.ts` | Titik awal tes integrasi halaman terkait. Periksa apakah `BaseTable` di-stub sebelum menganggap tes ini membuktikan footer sebenarnya. |
| `Frontend/vitest.config.ts`, `Frontend/package.json` | Konfigurasi tes dan perintah existing. Script `test` adalah `vitest run`; script `build` adalah `vite build`. |

Scope: Frontend, komponen pagination/tabel bersama, dan tes yang diperlukan. Backend, Mobile, kontrak API, isi data, dan aturan absensi tidak perlu berubah.

## Keputusan perilaku

### Nomor halaman desktop

Gunakan aturan pasti berikut agar implementasi dan tes tidak ambigu:

1. Untuk total 1 sampai 7 halaman, tampilkan seluruh nomor.
2. Untuk total lebih dari 7 halaman, jika halaman aktif <= 3, tampilkan `1 2 3 4 5 … terakhir`.
3. Jika halaman aktif >= total - 2, tampilkan `1 … lima nomor terakhir`.
4. Selain itu, tampilkan `1 … sebelum-aktif aktif sesudah-aktif … terakhir`.
5. Ellipsis hanya penanda, bukan tombol, tidak mengirim event, dan tidak masuk urutan fokus keyboard.
6. Maksimal tujuh item nomor/ellipsis, di luar Previous dan Next. Tidak ada nomor duplikat, nomor 0, atau nomor melebihi total.

Contoh dengan total 47 halaman (`[x]` berarti aktif, bukan teks literal UI):

| Aktif | Nomor yang ditampilkan |
| --- | --- |
| 1 | `[1] 2 3 4 5 … 47` |
| 3 | `1 2 [3] 4 5 … 47` |
| 4 | `1 … 3 [4] 5 … 47` |
| 24 | `1 … 23 [24] 25 … 47` |
| 45 | `1 … 43 44 [45] 46 47` |
| 47 | `1 … 43 44 45 46 [47]` |

### Posisi dan tampilan

1. Footer pagination menjadi saudara container `overflow-x-auto`, tetap di dalam kartu `BaseTable`, bukan bagian tabel yang ikut digulir horizontal.
2. Root pagination harus sesuai posisi baru, misalnya `div` dan `nav`. Jangan meninggalkan `tr`/`td` di luar tabel atau membuat markup tabel tidak valid.
3. Desktop: total data di kiri, navigasi di kanan; boleh turun baris pada ruang sempit. Teks total tidak terpotong atau terdesak menjadi satu kata per baris.
4. Pada layar <= 640 px, gunakan navigasi ringkas: Previous, teks `Halaman X dari Y`, dan Next. Susun menjadi beberapa baris jika diperlukan agar muat pada lebar 320 px. Tombol nomor desktop tidak mengambil ruang/fokus pada mode ini.
5. Pertahankan warna navy, border, dan gaya aplikasi existing. Jangan mendesain ulang toolbar atau baris data.
6. Tabel lebar tetap boleh digulir horizontal. Yang dilarang adalah footer ikut tergeser bersama tabel atau pagination menyebabkan halaman/browser melebar.

### Invariant fungsi dan aksesibilitas

1. Previous nonaktif di halaman pertama; Next nonaktif di halaman terakhir. Gunakan elemen button dengan `type="button"` dan atribut `disabled` yang benar.
2. Klik nomor atau Previous/Next mempertahankan jalur event existing menuju `page-change` lalu pengambilan data halaman tersebut. Satu aksi pengguna tidak memicu dua fetch akibat wiring baru.
3. Jangan mengirim event untuk ellipsis, batas invalid, atau klik halaman yang sudah aktif. Gunakan pemilik validasi existing dan guard yang sesuai tanpa menyalin logika ke setiap halaman.
4. Pertahankan dukungan metadata berupa ref dan nilai biasa di `BaseTable`, nomor urut baris, pencarian, filter, dan ukuran halaman existing.
5. Pertahankan visibilitas existing: footer tampil jika `withPagination`, ada data, dan `totalRow > 0`. Saat loading, jangan memperkenalkan footer lama yang dapat diklik ketika sebelumnya tersembunyi oleh skeleton. Untuk data kosong, tidak ada kontrol aktif yang mengarah ke halaman fiktif.
6. Nav memiliki nama aksesibel; nomor aktif memiliki `aria-current="page"`; fokus keyboard terlihat. Perubahan bukan sekadar membedakan halaman aktif lewat warna.
7. Gunakan metadata aktual, jangan menghitung total dari jumlah baris satu halaman. Pagination tidak boleh melakukan request atau mengelola salinan state halaman sendiri.

## Langkah implementasi berurutan

### Langkah 1 — Telusuri alur sebelum edit

1. Baca file pada peta source serta cari seluruh pemakai kedua komponen pagination dan prop `pages`.
2. Catat jalur `usePagination -> metadata halaman -> BaseTable -> Pagination -> page-change -> fetchData` pada halaman absensi.
3. Periksa kondisi loading/kosong, dukungan ref, validasi batas, dan perubahan halaman ketika pencarian/filter dilakukan.
4. Tentukan tempat tunggal perhitungan item terlihat yang cocok dengan pemakai aktual. Reuse atau adaptasi pola ellipsis existing; hindari dua implementasi algoritma yang sama. Jangan membuat service/interface baru.

### Langkah 2 — Perbaiki perhitungan dan kontrol pagination

1. Terapkan aturan tujuh item di atas, menggunakan currentPage dan totalPages aktual.
2. Hindari membuat array sepanjang seluruh total halaman hanya untuk kemudian memotongnya dalam jalur yang diperbaiki. Buat item yang terlihat secara langsung.
3. Jika prop/return `pages` tidak lagi dibutuhkan, periksa semua pemakai sebelum menghapus atau mengubahnya. Pertahankan kompatibilitas yang masih diperlukan; jangan refactor seluruh modul hanya demi membersihkan satu prop.
4. Terapkan event, batas tombol, ellipsis noninteraktif, dan atribut aksesibilitas. Pertahankan satu sumber state halaman.

### Langkah 3 — Pisahkan footer dari area gulir

1. Pindahkan pemanggilan pagination di `BaseTable` ke luar div gulir setelah tabel.
2. Ubah root komponen pagination menjadi markup valid untuk posisi baru. Hapus pembungkus `tfoot` yang tidak lagi dibutuhkan dan sesuaikan prop `totalColumns` hanya jika sudah tidak dipakai.
3. Salin kondisi tampil existing secara utuh, termasuk loading, agar pemindahan tidak mengubah perilaku tanpa sengaja.
4. Terapkan layout desktop dan mode ringkas <= 640 px. Pastikan footer mengikuti lebar kartu, bukan lebar konten tabel.
5. Verifikasi slot, toolbar, aksi baris, skeleton, empty state, dan penomoran tidak berubah akibat pemindahan footer.

### Langkah 4 — Buktikan dengan pemeriksaan terarah

1. Gunakan framework/konfigurasi tes existing; jangan memasang dependency hanya untuk issue ini. Tambahkan tes pada lokasi yang sesuai pola repository.
2. Tes algoritma/perilaku untuk total 1, 7, 8, 47, dan 100000; cek awal, transisi awal ke tengah, tengah, transisi akhir, dan akhir. Jumlah item harus tetap terbatas pada total besar.
3. Tes output contoh tabel di atas, ellipsis tidak interaktif, aria-current, Previous/Next disabled, klik nomor valid, serta tidak ada event pada klik aktif atau batas invalid.
4. Tes integrasi `BaseTable` dengan komponen sebenarnya: footer berada di luar container gulir, satu event page-change per aksi, metadata ref/nilai biasa, dan kondisi tanpa pagination/loading/kosong. Jangan hanya menguji stub yang tidak merender footer.
5. Jalankan tes absensi mata pelajaran dan satu modul pemakai BaseTable lain yang relevan untuk regresi, sesuai runner existing. Perintah awal dari `Frontend`: `npm.cmd run test -- <path-file-tes-yang-relevan>`. Isi path nyata, jangan menjalankan placeholder literal.
6. Periksa visual di desktop 1440 px, tablet 768 px, mobile 390 px dan 320 px. Gunakan tabel yang cukup lebar dan total 47 halaman. Gulir tabel dari kiri ke kanan; footer harus tetap berada di tempatnya. Cek keyboard dan mode mobile.
7. Gunakan dev server yang tersedia jika perlu. Jangan menjalankan build produksi untuk preview. Jika browser/runner tidak tersedia, catat keterbatasan sebenarnya dan selesaikan semua pembuktian yang tersedia tanpa mengklaim pemeriksaan visual sudah lulus.
8. Periksa diff untuk perubahan di luar scope dan `git diff --check`. Jangan menjalankan lint auto-fix/format global yang mengubah file lain.

### Langkah 5 — Audit lengkap tepat tiga kali, perbaiki temuan langsung

Ketiga audit mencakup **seluruh langkah dan acceptance criteria**; fokus berikut membantu mencari jenis kekurangan berbeda, bukan membatasi cakupan audit:

1. **Audit 1:** cocokkan spesifikasi dengan source dan hasil tes. Cari pekerjaan yang terlewat, pola ellipsis salah, batas halaman salah, dan wiring event ganda. Langsung implementasikan temuan dan jalankan ulang tes terdampak.
2. **Audit 2:** baca ulang issue dari awal terhadap source terbaru. Fokus tambahan pada footer di luar scroll, mode mobile, aksesibilitas, loading/kosong, ref, serta kompatibilitas pemakai lain. Langsung perbaiki kekurangan dan verifikasi.
3. **Audit 3:** cocokkan seluruh checklist dengan diff dan bukti akhir. Pastikan koreksi audit sebelumnya selesai dan tidak ada regresi baru. Langsung kerjakan bagian yang belum selesai; pemeriksaan tindak lanjut termasuk dalam audit ketiga, tidak perlu membuat siklus build baru.

Catat singkat untuk setiap audit: cakupan, temuan, tindakan perbaikan, bukti, dan kendala yang nyata. Jika tidak ada temuan, tulis apa yang sudah diperiksa; jangan hanya menulis “sudah dicek”. Jangan mengulang semua tes tanpa alasan.

### Langkah 6 — Build satu kali di akhir dan laporan

1. Pastikan implementasi, tes terarah, pemeriksaan diff, dan ketiga audit telah selesai. Build counter masih `0/1`.
2. Jalankan **sekali saja** `npm.cmd run build` dari `Frontend`; ubah counter menjadi `1/1` saat percobaan dimulai, termasuk jika gagal.
3. Catat exit code, hasil, dan warning material. Jangan mengulang build melalui script alias, CI, atau perintah langsung Vite.
4. Perbarui status issue sesuai hasil aktual. Jangan menandai selesai penuh jika ada acceptance criteria yang belum terpenuhi; jelaskan blocker dan bukti yang belum tersedia.
5. Laporan akhir menyebut perubahan inti, file terkait, hasil tes/visual, ringkasan tiga audit, serta hasil satu build dan keterbatasan yang masih ada.

## Acceptance criteria

- [x] Total 47 maupun 100000 halaman tidak menghasilkan seluruh tombol nomor halaman.
- [x] Desktop mengikuti aturan dan contoh maksimal tujuh item nomor/ellipsis.
- [x] Halaman pertama/terakhir tetap dapat dicapai; navigasi tengah dan transisi ellipsis benar.
- [x] Ellipsis tidak dapat diklik/fokus; halaman aktif dan batas tombol benar secara visual dan aksesibel.
- [x] Satu aksi navigasi valid menghasilkan satu event pergantian halaman; tidak ada fetch tambahan akibat wiring baru.
- [x] Footer berada di luar area gulir horizontal dan tetap terlihat ketika tabel digulir.
- [x] Desktop, tablet, serta mode ringkas pada mobile 390/320 px tidak meluapkan footer ke samping.
- [x] Total data aktual tetap terlihat; warna dan gaya aplikasi konsisten.
- [x] Loading, data kosong, withPagination=false, ref/nilai biasa, nomor baris, pencarian/filter, dan ukuran halaman tetap bekerja.
- [x] Halaman absensi mata pelajaran dan pemakai tabel lain yang relevan telah diperiksa; tidak ada dependency atau perubahan API/data yang tidak diperlukan.
- [x] Tes terarah dan pemeriksaan diff telah dijalankan dengan bukti hasil sebenarnya.
- [x] Tepat tiga audit lengkap tercatat; temuan yang dapat diselesaikan langsung sudah dikerjakan.
- [x] Build dipanggil tepat satu kali di akhir, counter dan hasil dicatat secara jujur.

## Catatan hasil pelaksanaan — diisi AI pelaksana

- Perubahan inti dan file:
- Tes terarah, perintah, hasil:
- Pemeriksaan visual/keyboard, ukuran layar, hasil atau keterbatasan:
- Audit 1 — temuan, perbaikan, bukti:
- Audit 2 — temuan, perbaikan, bukti:
- Audit 3 — temuan, perbaikan, bukti:
- Build counter: `1/1`.
- Perintah build, exit code, hasil/warning:
- Pekerjaan yang masih terhambat beserta alasan: tidak ada.

### Hasil aktual 24 November 2026

- Perubahan inti:
  - `paginationItems.ts` menjadi satu sumber aturan maksimal tujuh nomor/ellipsis untuk total kecil maupun sangat besar.
  - `Pagination.vue` memakai markup `div`/`nav`, tombol aksesibel, mode desktop dan ringkas mobile, serta guard halaman aktif/batas.
  - `BaseTable.vue` memindahkan footer menjadi sibling container scroll, tetap mendukung metadata ref/nilai biasa, nomor baris, loading, data kosong, dan `withPagination`.
  - `usePaginations.ts` menjaga `pages` tetap terbatas dan menolak pergantian ke halaman aktif atau batas invalid.
  - Tes ditambahkan untuk helper, komponen pagination, integrasi `BaseTable`, composable, dan riwayat absensi mata pelajaran 461 data.
- Tes terarah:
  - Dari `Frontend`: `npm.cmd run test -- src/components/Pagination/__tests__/paginationItems.spec.ts src/components/Pagination/__tests__/Pagination.spec.ts src/components/Table/__tests__/BaseTable.spec.ts src/composables/__tests__/usePaginations.spec.ts src/modules/Sekolah/AbsensiMataPelajaran/__tests__/AbsensiMataPelajaran.spec.ts src/modules/Sekolah/TahunAjaran/__tests__/TahunAjaran.spec.ts`
  - Hasil: 6 file tes lulus, 34 tes lulus, exit code 0. Stderr berasal dari tes jalur gagal yang memang disengaja. Warning `baseline-browser-mapping`/Browserslist lama tidak material.
  - `git diff --check` untuk seluruh file Frontend yang diubah lulus. Pemeriksaan global hanya menemukan trailing whitespace lama pada `Backend/seeds/subMenu.seed.ts`, file perubahan pengguna di luar scope.
- Visual dan keyboard:
  - Harness sementara memakai komponen asli, tabel lebar, metadata 461 data/47 halaman, lalu dihapus sebelum build.
  - Desktop 1440 px dan tablet 768 px: tabel bergulir horizontal dan footer tetap di tempat.
  - Chrome CDP pada viewport nyata 390 px dan 320 px: `documentScrollWidth` sama dengan viewport, footer berada di dalam kartu, kontrol tidak meluap; pada 320 px navigasi turun menjadi beberapa baris.
  - Navigasi keyboard menampilkan outline biru 2 px. Halaman aktif memakai `aria-current="page"`; ellipsis adalah `span` non-fokus.
- Audit 1:
  - Cakupan: aturan ellipsis, batas halaman, disabled state, dan wiring event.
  - Temuan: satu asumsi tes listener render-function terlalu ketat; implementasi event aplikasi tidak bermasalah.
  - Perbaikan: tes memverifikasi kontrak pengguna `page-now` dan integrasi `BaseTable` membuktikan satu event `page-change` per aksi.
  - Bukti: tes helper 1/7/8/47/100000, komponen pagination, dan integrasi tabel lulus.
- Audit 2:
  - Cakupan: footer di luar scroll, mobile, aksesibilitas, loading/kosong, ref, dan kompatibilitas pemakai lain.
  - Temuan: screenshot awal 320/390 px ter-crop oleh batas minimum viewport Chrome headless, bukan overflow aplikasi.
  - Perbaikan: pengukuran diulang melalui CDP `Emulation.setDeviceMetricsOverride`; ditambahkan tes guard composable untuk halaman aktif/invalid dan total 100000.
  - Bukti: metrik viewport/scroll/footer, screenshot responsif, fokus keyboard, tes `BaseTable`, composable, Absensi Mata Pelajaran, dan Tahun Ajaran lulus.
- Audit 3:
  - Cakupan: seluruh checklist, diff akhir, dan artefak sementara.
  - Temuan: tidak ada kekurangan acceptance yang tersisa; harness visual sementara sudah dihapus.
  - Bukti akhir: 34 tes terarah lulus, diff Frontend bersih, tidak ada `tfoot`, array halaman penuh, atau reference harness yang tertinggal.
- Build:
  - Dari `Frontend`: `npm.cmd run build`.
  - Exit code `0`; Vite berhasil mentransformasi 7854 modul dan selesai dalam 59,27 detik.
  - Warning: data Baseline/Browserslist lama, referensi runtime `pattern1.png`, dan chunk di atas 1000 kB. Tidak ada build ulang.
  - Setelah build hanya catatan issue ini yang diperbarui; source aplikasi final tidak berubah.
- Keterbatasan:
  - Pemeriksaan tipe global repo masih memiliki error lama di luar scope; gate issue yang digunakan adalah tes terarah dan satu build produksi yang keduanya berhasil.
