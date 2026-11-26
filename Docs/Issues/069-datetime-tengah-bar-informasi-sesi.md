# Issue 069 - Datetime tepat di tengah bar informasi sesi

## Status dan tujuan

- Status: `DONE`.
- Tanggal: 26 November 2026.
- Area utama: bar informasi sesi di atas tab dashboard sekolah.
- Pemilik tampilan: `Frontend/src/components/Session/SessionInfoBar.vue`.
- Audit implementasi: `3/3`. Percobaan build implementasi: `1/1`.
- Dokumen ini adalah instruksi pelaksanaan. Pemeriksaan source saat menulis issue bukan bukti implementasi, audit pelaksanaan, tes, atau build sudah selesai.

Tambahkan tanggal dan jam di antara pesan sesi dan breadcrumb. **Titik tengah horizontal datetime harus sama dengan titik tengah bar informasi**, bukan titik tengah ruang kosong yang tersisa di antara kedua teks. Memendekkan breadcrumb, mengecilkan font breadcrumb, mengganti tab, atau mengubah panjang pesan tidak boleh menggeser titik tengah datetime selama lebar bar tetap.

## Hasil pelaksanaan

- Implementasi: satu `<time>` lokal browser dengan format Indonesia `HH:mm:ss`, snapshot ISO yang sama, pembaruan tiap detik, dan cleanup interval saat unmount.
- Layout: grid desktop `minmax(0, 1fr) auto minmax(0, 1fr)` dan satu kolom simetris pada `max-width: 900px`; pemanggil dashboard sekolah dan area pegawai tetap memakai komponen yang sama.
- Audit `1/3`: kelengkapan format, lifecycle, grid, seluruh pemanggil, serta integrasi dashboard/pegawai diperiksa.
- Audit `2/3`: edge case breadcrumb pendek/panjang/kosong/font kecil, layar sempit, tema gelap, tengah malam, tick, tab, dan unmount diuji. Ditemukan selektor scoped mode gelap yang tidak bekerja; diperbaiki ke `.dark ...` lalu diuji ulang.
- Audit `3/3`: acceptance criteria, diff, tes, browser, dan batas alat diperiksa. Dua error narrowing TypeScript pada tes lifecycle diperbaiki; file issue tidak lagi muncul dalam error type-check proyek.
- Tes terarah: `3` file lulus, `16` tes lulus pada putaran final.
- Browser: Edge headless memakai Vite source dan API sintetis. Selisih pusat bar/datetime `0 px` pada 1440, 1024, 901, 900, 768, 390, dan 320 px, saat sidebar membuka/menutup, semua variasi breadcrumb, mode gelap, dan area pegawai.
- Build: `npm.cmd run build` berhasil dengan exit code `0`; `8124` modul ditransformasi dan `dist` dirender. Build hanya dicoba satu kali.
- Batas verifikasi: zoom 200% direpresentasikan sebagai viewport CSS 720 px dengan `deviceScaleFactor: 2` dari viewport perangkat 1440 px; tidak memakai perangkat fisik atau Safari.
- Bukti: `Docs/Issues/069-evidence/browser-verification.json`, `browser-smoke.mjs`, dan enam screenshot desktop/mobile/gelap/pegawai.

## Keputusan tampilan dan batas pekerjaan

1. Pertahankan susunan existing dari issue 066: pesan sesi di kiri, datetime di tengah, breadcrumb di kanan. Penjelasan diskusi sebelumnya sempat menyebut breadcrumb di kiri; implementasi existing dan issue 066 menjadi acuan urutan. Permintaan terbaru adalah menambahkan datetime di antara keduanya, bukan menukar posisi sisi kiri/kanan.
2. Acuan tengah adalah lebar bar konten di atas tab, bukan lebar viewport yang termasuk sidebar. Saat sidebar mengubah lebar bar, datetime mengikuti titik tengah bar yang baru.
3. Format tanggal berbahasa Indonesia, jam 24 jam dengan detik. Contoh: `Kamis, 26 November 2026 · 14:35:08`. Angka contoh bukan nilai tetap.
4. Gunakan waktu lokal perangkat/browser, melalui `Intl.DateTimeFormat('id-ID', ...)`. Jangan hardcode WIB, WITA, WIT, atau zona Bangkok. Jika aplikasi ternyata sudah memiliki kebijakan zona waktu khusus untuk bar ini, gunakan sumber existing tersebut secara konsisten dan catat keputusannya. Jangan membuat pengaturan zona waktu baru.
5. Tanggal dan jam langsung tersedia saat komponen tampil dan diperbarui setiap detik. Ini jam informasi dari perangkat, bukan waktu otoritatif transaksi atau audit server.
6. Pertahankan teks pesan sesuai role, ikon, tema sekolah, mode gelap, hierarki breadcrumb, dan tab existing. Jam tidak boleh mengubah autentikasi, permission, atau audit log.
7. Komponen yang sama juga dipakai area pegawai. Perilaku datetime berlaku konsisten pada pemanggil existing; jangan menyalin implementasinya ke masing-masing halaman.
8. Tidak memerlukan perubahan Backend, database, Mobile, dependency baru, API jam, atau sinkronisasi waktu server.

Sketsa desktop, teks dipendekkan hanya untuk ilustrasi:

```text
| [perisai] Sesi administrator ... | Kamis, 26 November 2026 · 14:35:08 | Dashboard / Ringkasan |
|<-------------------------------- lebar bar informasi --------------------------------->|
                                           ^
                           titik tengah bar dan datetime sama
```

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, `git status --short`, dan diff file sasaran sebelum mengedit. Banyak perubahan lokal lain aktif; pertahankan semuanya. Jangan reset, clean, stash, restore massal, atau format seluruh project.
2. **Langsung kerjakan sampai selesai dan jangan terlalu banyak bertanya.** Gunakan keputusan di issue ini dan pola existing untuk ukuran, spacing, nama variabel, serta pilihan teknis rutin. Tidak perlu meminta izin ulang untuk mulai mengedit atau melanjutkan perbaikan lokal.
3. Bertanya hanya untuk keputusan material tentang keamanan, data, biaya, atau tindakan sulit dibalik yang belum diizinkan. Bila alat verifikasi tidak tersedia, lanjutkan bagian lain yang bisa dikerjakan dan laporkan keterbatasannya secara jujur.
4. Telusuri perilaku dan invariant sebelum mengedit. Perluas komponen pemilik bar; jangan membuat sistem header, navigasi, role, atau jam global baru.
5. Setelah implementasi awal, lakukan **tepat TIGA putaran pengecekan seluruh issue**: audit `1/3`, `2/3`, dan `3/3`. Pada setiap putaran, jika masih ada pekerjaan wajib yang belum dikerjakan atau perilaku salah, **langsung implementasikan dan verifikasi perbaikannya pada putaran itu**. Jangan hanya menuliskan saran atau meminta pengguna mengerjakan sisanya.
6. Tiga putaran bukan kewajiban mengulang seluruh tes tiga kali. Ulangi pemeriksaan terdampak jika ada perubahan, kegagalan, atau temuan baru. Perbaikan tidak mengulang hitungan audit dari nol.
7. **Build hanya SATU percobaan TOTAL dan hanya di AKHIR**, setelah implementasi, tes terarah, dan audit `3/3` selesai. Jalankan `npm.cmd run build` dari `D:\PROJECT\Selanga\Frontend`. Di lingkungan non-Windows gunakan `npm run build` sebagai pengganti, bukan tambahan.
8. Jangan melakukan build baseline, build per putaran, `build-only`, `vite build` tambahan, build Backend/Mobile/Docker, atau memicu CI sebagai pengganti build tambahan. Baca script/config sebelum menjalankan pemeriksaan agar tidak memicu bundling tersembunyi.
9. Build gagal tetap dihitung `1/1`. Perbaiki penyebab yang berada dalam lingkup issue dan verifikasi tanpa build ulang. Laporkan bahwa revisi setelah kegagalan belum dibuktikan dengan build; jangan mengklaim build berhasil. Build kedua memerlukan instruksi baru dari pengguna.
10. Jangan commit, push, deploy, mengubah data produksi, atau menjalankan reset/seed database. Pekerjaan ini implementasi dan bukti lokal.

## Temuan source dan kelemahan yang harus ditangani

Temuan berikut berdasarkan file lokal saat penulisan; baca ulang sebelum implementasi karena ada pekerjaan lain yang sedang berjalan.

| Lokasi | Kondisi yang ditemukan | Tindakan yang diperlukan |
| --- | --- | --- |
| `Frontend/src/components/Session/SessionInfoBar.vue` | Baru memiliki pesan dan breadcrumb. Bar memakai `display: flex`, `justify-content: space-between`; pesan memiliki `flex: 1 1 34rem`. | Tambahkan datetime dan tata letak dengan pusat geometris independen dari panjang kedua sisi. Menambah anak ketiga pada flex existing saja tidak menjamin pusat tetap. |
| CSS komponen yang sama | Pada `max-width: 900px`, layout berubah menjadi kolom. Breadcrumb dapat wrap dan label memakai `overflow-wrap: anywhere`. | Perbarui responsivitas tanpa teks bertabrakan atau overflow. Pertahankan datetime di tengah horizontal ketika baris berubah. |
| `Frontend/src/views/sekolah/components/widgets/Content/ContentViews.vue` | Mengimpor `SessionInfoBar`, memberi role dan breadcrumb dari state existing. | Jadikan titik uji integrasi dashboard sekolah; jangan menambahkan jam kedua di sini. |
| `Frontend/src/components/Pegawai/EmployeeAttendanceWorkspace.vue` | Juga menggunakan `SessionInfoBar` dengan role profil dan breadcrumb pegawai. | Pastikan perubahan shared component tidak merusak area pegawai. |
| `Frontend/src/utils/sessionInfo.ts` | Memiliki mapping pesan role dan builder breadcrumb. | Reuse apa adanya bila tidak membutuhkan perubahan. Jam tidak perlu masuk ke helper role. |
| `Frontend/src/views/administrator/components/widgets/Content/ContentViews.vue` | Memiliki breadcrumb terpisah dan tidak memakai bar pesan ini. | Jangan salah mengedit layout administrator global hanya karena pesan menyebut administrator. Target permintaan adalah bar yang benar-benar menampilkan pesan sesi tersebut. |
| `Frontend/src/views/sekolah/components/widgets/Content/__tests__/ContentViews.spec.ts` | Sudah ada tes pesan administrator dan breadcrumb; menggunakan Vue `createApp`, Pinia, dan Vitest. | Ikuti pola tes existing, pertahankan regresi pesan/tab. |
| `Frontend/vitest.config.ts`, `Frontend/package.json` | Vitest memakai jsdom; script build menjalankan Vite. | Tes DOM tidak membuktikan posisi CSS. Gunakan browser untuk bukti geometri; build hanya sekali di akhir. |

Risiko tambahan yang perlu dicegah saat menambah jam: timer tertinggal setelah unmount, interval berlipat saat berganti halaman, loncatan lebar angka, pembaruan jam yang mengganggu pembaca layar, dan tanggal tidak ikut berubah setelah tengah malam.

## Langkah implementasi

### 1. Petakan perilaku existing dan catat invariant

1. Baca file pada tabel, seluruh pemanggil `SessionInfoBar`, serta tes terkait. Cari dengan `rg` sebelum menambah helper baru.
2. Periksa diff lokal agar penambahan tidak membatalkan pekerjaan issue 066/064 atau perubahan pengguna.
3. Catat: sumber pesan tetap role existing; sumber breadcrumb tetap navigasi/tab existing; satu bar memiliki satu datetime; pusat datetime mengikuti bar; jam tidak memicu API atau remount konten.
4. Periksa sumber zona waktu existing yang benar-benar berlaku pada bar ini. Default yang sudah diputuskan adalah waktu lokal browser; zona waktu khusus absensi tidak otomatis berlaku pada jam informasi.

### 2. Tambahkan jam reaktif dengan lifecycle yang benar

1. Simpan satu nilai waktu reaktif yang langsung diinisialisasi dari `new Date()`; jangan menunggu interval pertama agar jam muncul.
2. Gunakan `Intl.DateTimeFormat` dengan locale `id-ID`, tanggal lengkap, dan jam 24 jam berisi detik. Format jam agar pemisah sesuai contoh `HH:mm:ss`, misalnya memakai `formatToParts`; jangan mengandalkan pemisah bawaan locale yang mungkin berupa titik.
3. Gunakan formatter yang dipakai ulang, bukan membuatnya pada setiap render. Nilai tanggal dan jam harus berasal dari snapshot waktu yang sama.
4. Setiap tick baca kembali waktu aktual perangkat. Jangan sekadar menambah detik pada counter karena tab browser bisa tertunda saat berada di background.
5. Mulai satu interval per instance komponen saat mount, lalu bersihkan saat unmount. Bila memakai utilitas existing yang sesuai, pastikan cleanup lifecycle-nya jelas. Jangan memasang interval di computed, template, watcher breadcrumb, atau handler pergantian tab.
6. Tampilkan dengan elemen semantik `<time>` dan atribut `datetime` berisi ISO dari instant yang ditampilkan. Jangan memakai `aria-live` untuk perubahan setiap detik.
7. Gunakan angka tabular agar angka jam tidak membuat lebar tampilan bergoyang. Sesuaikan warna dengan tema existing dan mode gelap.

### 3. Buat pusat layout yang tidak bergantung pada breadcrumb

1. Ganti layout desktop menjadi CSS Grid tiga kolom: `minmax(0, 1fr) auto minmax(0, 1fr)`, dengan padding kiri/kanan simetris. Kedua kolom sisi harus selalu sama lebar; datetime berada di kolom tengah.
2. Tempatkan pesan di kolom kiri, datetime di tengah dengan alignment horizontal ke tengah, dan breadcrumb di kolom kanan dengan alignment ke kanan. Jika breadcrumb kosong, penempatan kolom harus tetap eksplisit agar jam tidak berpindah ke kolom sisi.
3. Hilangkan atau sesuaikan aturan flex lama yang bertentangan, seperti `flex-basis` pesan dan `margin-left: auto` yang tidak lagi diperlukan. Jangan menumpuk override tanpa memahami layout akhir.
4. Beri sisi kiri/kanan `min-width: 0`; izinkan teks panjang membungkus di kolomnya tanpa menutup datetime. Pertahankan teks pesan lengkap dan aksesibilitas breadcrumb.
5. Jika ruang tengah tidak cukup pada layar sempit, gunakan satu kolom dengan urutan pesan, datetime, breadcrumb; datetime tetap berada di tengah horizontal bar dan menempati baris sendiri. Izinkan bagian tanggal/jam membungkus secara rapi bila perlu; jangan mengecilkan font sampai sulit dibaca.
6. Gunakan breakpoint existing 900px sebagai titik awal, lalu sesuaikan hanya bila bukti browser menunjukkan kebutuhan. Jangan memakai nilai offset tetap yang bergantung pada panjang breadcrumb, spacer tersembunyi, atau pengukuran JavaScript per detik untuk menengahkan jam.
7. Pertahankan background menyatu, spacing terhadap tab, serta perilaku wrapping breadcrumb yang sudah benar. Jangan membuat horizontal scroll halaman.

### 4. Jalankan pembuktian terarah tanpa build

1. Tambahkan tes komponen terarah, misalnya `Frontend/src/components/Session/__tests__/SessionInfoBar.spec.ts`, mengikuti pola mount dan cleanup existing. Tidak perlu dependency tes baru.
2. Gunakan fake timer dan waktu deterministik. Buktikan jam langsung tampil, maju setelah satu detik, format jam 24 jam benar, dan tanggal berubah saat melewati tengah malam. Kembalikan real timer setelah tes.
3. Buktikan unmount menghentikan timer komponen dan mount ulang tidak meninggalkan timer instance lama. Hindari assertion jumlah timer global yang ikut menghitung timer milik dependency lain.
4. Buktikan pesan role dan breadcrumb tetap benar; perubahan breadcrumb tidak mereset jam; hanya satu elemen datetime tampil. Uji breadcrumb kosong dan label panjang.
5. Jalankan tes baru serta regresi terkait. Contoh dari direktori `Frontend`:

   ```powershell
   npm.cmd test -- src/components/Session/__tests__/SessionInfoBar.spec.ts src/views/sekolah/components/widgets/Content/__tests__/ContentViews.spec.ts src/components/Pegawai/__tests__/EmployeeAttendanceWorkspace.spec.ts
   ```

6. Verifikasi visual memakai dev server/browser yang tersedia, tanpa production build. Periksa desktop 1440px dan 1024px, sekitar breakpoint 900px, serta layar 768px, 390px, dan 320px. Uji juga zoom 200%, tema terang/gelap, dan perubahan lebar karena sidebar.
7. Pada desktop, hitung pusat dengan `getBoundingClientRect()`: `bar.left + bar.width / 2` dibandingkan `time.left + time.width / 2`. Selisih maksimal **1 CSS pixel**. Ambil ukuran setelah layout/font stabil.
8. Pada lebar bar tetap, ulangi pengukuran setelah breadcrumb pendek diganti panjang dan font breadcrumb diperkecil. Pusat datetime harus tetap sama. Gunakan manipulasi DOM sementara di browser bila tidak ada interaksi produk untuk mengecilkan font; jangan membuat kontrol baru di produk.
9. Pastikan pada layar sempit datetime tetap di tengah, tidak menimpa pesan/breadcrumb, dan tidak membuat overflow horizontal. Uji pergantian tab dan area pegawai agar interval tidak memicu remount konten.
10. jsdom tidak menghitung layout browser nyata. Jika browser tidak tersedia, catat pemeriksaan geometri/visual sebagai belum terverifikasi; jangan mengklaim lulus berdasarkan class CSS atau screenshot yang tidak dibuat. Tetap selesaikan implementasi dan tes yang tersedia.

### 5. Audit seluruh issue tepat tiga kali

Pada tiap putaran, baca ulang langkah dan acceptance criteria. Catat temuan konkret, tindakan perbaikan, serta bukti; jangan menandai selesai hanya karena kodenya sudah ditulis.

| Putaran | Fokus minimum | Tindakan jika ada kekurangan |
| --- | --- | --- |
| Audit 1/3 | Kelengkapan implementasi: format, sumber waktu, lifecycle, pusat grid, dan semua pemanggil shared component. | Langsung implementasikan bagian yang belum ada dan jalankan tes bagian terdampak. |
| Audit 2/3 | Edge case: breadcrumb kosong/panjang/kecil, tengah malam, layar sempit, tema gelap, zoom, timer setelah unmount. | Langsung perbaiki penyebab, lalu buktikan ulang kasus terdampak. |
| Audit 3/3 | Seluruh acceptance criteria, diff akhir, bukti tes/browser, tidak ada perubahan di luar lingkup, dan build masih `0/1`. | Selesaikan sisa wajib yang bisa dikerjakan; tulis batas alat yang benar-benar tidak tersedia. Jangan menyembunyikan pekerjaan yang belum terbukti. |

Gunakan tabel hasil dalam dokumen ini atau bukti lokal `Docs/Issues/069-evidence/` jika diperlukan. Tidak wajib membuat banyak file bukti untuk perubahan kecil.

### 6. Build satu kali dan laporkan hasil akhir

1. Setelah audit `3/3`, periksa bahwa perubahan source sudah selesai dan belum ada build pada pelaksanaan issue ini.
2. Jalankan satu-satunya percobaan build:

   ```powershell
   Set-Location D:\PROJECT\Selanga\Frontend
   npm.cmd run build
   ```

3. Catat exit code dan hasil ringkas; perbarui penghitung menjadi `1/1` walaupun gagal. Jangan menjalankan perintah yang sama lagi untuk mengambil log; simpan output pada percobaan pertama bila diperlukan.
4. Jika gagal karena masalah dalam lingkup issue, perbaiki dan gunakan pemeriksaan non-build yang relevan. Jika gagal karena masalah existing di luar lingkup, catat file/pesan error dan jangan memperluas pekerjaan tanpa kebutuhan.
5. Perbarui status issue sesuai bukti nyata. Gunakan `DONE` hanya jika implementasi dan seluruh verifikasi wajib berhasil. Bila tes/visual/build belum terverifikasi, gunakan status yang menjelaskan bagian yang tertunda.
6. Laporan akhir singkat memuat file/perilaku yang berubah, hasil tes, audit `3/3`, build `1/1` beserta hasilnya, dan keterbatasan nyata. Jangan menyatakan semua selesai bila masih ada acceptance criteria yang belum terbukti.

## Acceptance criteria

- [x] Tepat satu datetime terlihat di antara pesan sesi kiri dan breadcrumb kanan pada bar existing.
- [x] Tanggal Indonesia dan jam 24 jam dengan detik langsung tampil dan mengikuti waktu perangkat/browser sesuai keputusan zona waktu di atas.
- [x] Tanggal dan jam memakai snapshot yang sama dan berubah benar saat pergantian hari.
- [x] Pada desktop, pusat datetime sama dengan pusat bar dengan toleransi maksimal 1 CSS pixel, dibuktikan melalui browser.
- [x] Breadcrumb dipendekkan, dipanjangkan, font-nya diperkecil, atau dikosongkan tidak menggeser pusat datetime pada lebar bar yang sama.
- [x] Perubahan lebar sidebar mengubah pusat mengikuti bar, bukan viewport penuh.
- [x] Tidak ada overlap atau horizontal overflow pada ukuran uji, sekitar breakpoint, dan zoom 200%; datetime tetap di tengah horizontal saat layout menumpuk.
- [x] Pesan role, breadcrumb, tema sekolah, mode gelap, dan perilaku tab existing tetap benar; area pegawai tidak mengalami regresi.
- [x] Timer dibersihkan saat unmount; mount ulang tidak menggandakan interval; jam tidak memicu API atau remount halaman setiap detik.
- [x] Elemen `<time>` memiliki `datetime` valid, tidak mengumumkan update setiap detik melalui live region, dan angka jam stabil secara visual.
- [x] Tes terarah lulus dan bukti browser dicatat; batas verifikasi dicantumkan bila alat tidak tersedia.
- [x] Audit `1/3`, `2/3`, `3/3` benar-benar dilakukan dan kekurangan yang ditemukan langsung ditangani.
- [x] Hanya satu percobaan build total, dilakukan di akhir setelah tiga audit; hasil dilaporkan tanpa klaim yang melebihi bukti.
- [x] Tidak ada commit/push/deploy atau perubahan Backend/database/Mobile yang tidak diperlukan.
