# Issue 007 — Redesain Theme sma9abdya dengan Mempertahankan Elemen dan Palet Warna

## Status

`IN PROGRESS`

## Ringkasan dan Hasil yang Diharapkan

Redesain theme sekolah di `Frontend/src/themes/sma9abdya` agar tampil lebih
modern, rapi, konsisten, dan nyaman digunakan pada desktop maupun mobile.
Pertahankan identitas sekolah, seluruh elemen informasi, palet warna, data,
menu, dan fungsi yang sudah tersedia. Perubahan harus terasa melalui komposisi,
hierarki teks, pengolahan foto, jarak, dan konsistensi komponen.

Ini adalah pekerjaan redesain visual, bukan laporan bahwa seluruh fungsi theme
rusak. Temuan source di bawah adalah titik awal audit, bukan bukti pengujian browser.

Default desain: **modern, formal, dan elegan untuk website sekolah**. Pilihan
formal atau ekspresif belum diputuskan secara khusus dalam diskusi; gunakan
default ini agar implementasi dapat langsung berjalan tanpa pertanyaan gaya tambahan.

## Instruksi Wajib untuk AI Pelaksana

1. Baca issue ini dan instruksi repository yang berlaku sebelum mengedit.
2. Periksa `git status --short`. Jangan menimpa atau merapikan perubahan pengguna
   yang tidak terkait. Saat issue dibuat ada perubahan di seed backend dan arsip
   deploy; perubahan tersebut bukan bagian dari issue ini.
3. **Kerjakan langsung sampai selesai dan jangan terlalu banyak bertanya.**
   Putuskan detail visual rutin berdasarkan arahan issue dan pola repository.
4. Jika masih ada langkah atau acceptance criteria dalam ruang lingkup yang
   belum selesai, langsung lanjutkan. Jangan berhenti pada rencana, mockup,
   satu section, atau kalimat menawarkan untuk melanjutkan.
5. Bertanya hanya untuk keputusan material yang tidak dapat disimpulkan,
   misalnya perubahan kontrak publik, keamanan, data produksi, atau tindakan
   sulit dibatalkan. Jangan meminta konfirmasi warna, radius kartu, atau spacing.
6. Telusuri alur data, route, komponen aktif, dan perilaku sebelum mengedit.
   Jika kebutuhan sudah benar, gunakan kembali implementasinya.
7. Gunakan Vue, Tailwind, CSS, font, dan ikon yang sudah tersedia. Jangan menambah
   dependency UI atau membuat sistem theme baru untuk pekerjaan ini.
8. **Production build hanya satu kali, di akhir seluruh pekerjaan kode dan
   pemeriksaan sebelum build.** Jangan build setiap halaman atau setiap tahap.
9. Jangan menjalankan build frontend melalui beberapa alias. `npm run build`,
   `npm run build-only`, dan `vite build` sama-sama dihitung sebagai build.
10. Jika satu build final gagal, baca seluruh error dan langsung perbaiki akar
    masalah yang masih dalam lingkup; verifikasi dengan pemeriksaan terarah
    tanpa build kedua. Laporkan hasil build gagal dan perbaikan sesudahnya
    secara jujur. Jangan mengklaim build berhasil atau status DONE. Pengulangan
    build hanya boleh setelah ada instruksi baru pengguna yang mengizinkannya.
11. Catat progres dan hasil aktual di issue ini. Jangan mencentang pemeriksaan
    yang tidak dijalankan. Hambatan eksternal harus disertai bukti singkat.

## Kondisi Source Saat Issue Dibuat

- `Landing.vue` merangkai `TopBar`, `HeaderNav`, hero, statistik, berita, agenda,
  galeri, pengumuman, prestasi, dan footer bersama.
- Data beranda berasal dari `LandingService.getLandingData(sekolahStore.uuid)`.
  Nama sekolah, logo, deskripsi, meta hero, dan konten mengikuti data sekolah.
- `components/Landing/HeroSection.vue` sudah memiliki foto latar, overlay biru,
  badge, judul, deskripsi, serta dua tombol. Tujuan tombol dan anchor perlu
  ditelusuri sebelum diubah, bukan ditebak dari label.
- Berita memiliki kartu utama dan daftar berita kecil; pola ini dapat digunakan
  kembali dengan proporsi dan hierarki yang diperbaiki.
- Token warna `sma` sudah tersedia di `Frontend/tailwind.config.js`.
- Class bernama `font-poppins` di `Landing.vue` justru memakai font `Satoshi`.
  Periksa sumber font sebenarnya dan pemakaian lintas halaman sebelum merapikan;
  jangan mengunduh font baru berdasarkan nama class tersebut.
- Ada `components/FooterSection.vue` serta `components/Landing/FooterSection.vue`,
  juga beberapa komponen PPDB khusus header/footer. Telusuri import aktual agar
  tidak mengedit komponen yang tidak dipakai atau menduplikasi pekerjaan.
- Animasi scroll di `Landing.vue` memakai `IntersectionObserver`. Jika disentuh,
  pastikan cleanup dan reduced motion benar serta konten tetap terlihat.

## Ruang Lingkup

### Wajib

- Seluruh halaman aktif dan komponen visual theme `sma9abdya`.
- Beranda sebagai acuan visual pertama, kemudian konsistensi halaman publik:
  berita/detail, agenda, profil sekolah, visi/misi/tujuan, struktur organisasi,
  galeri/detail, pengumuman/detail, prestasi, ekstrakurikuler, kontak, dan PPDB.
- Login sekolah, login pegawai, serta halaman pegawai: sesuaikan visual dengan
  sistem yang sama sambil menjaga autentikasi, validasi, dan seluruh fungsi.
- Header, footer, navigasi mobile, tombol, kartu, judul section, form, loading,
  error, dan empty state yang ada pada halaman aktif tersebut.
- Perbaikan bug UI yang terbukti menghambat redesain, termasuk overflow,
  fokus keyboard, tautan internal rusak, dan teks tidak terbaca.

### Batasan

- Jangan mengubah backend, schema database, payload API, permission, atau alur
  autentikasi dan pendaftaran sebagai bagian redesain.
- Jangan mendesain ulang theme lain, administrator, atau aplikasi mobile.
- Jangan mengubah nilai token global agar halaman lain ikut berubah. Utamakan
  token `sma` yang ada dan style scoped atau root theme untuk penyesuaian lokal.
- Jangan mengganti logo, foto sekolah, isi berita, angka statistik, kontak,
  maupun identitas sekolah dengan data karangan untuk mempercantik tampilan.
- Jangan menambah dark mode, fitur bisnis, carousel, CMS, atau animasi kompleks.
- Jangan melakukan deployment, commit, atau push tanpa instruksi tersendiri.

## Acuan Desain yang Harus Diikuti

### Palet tetap

| Token Tailwind | Nilai | Penggunaan utama |
| --- | --- | --- |
| `sma-biru` | `#1a7abf` | Tautan dan identitas utama |
| `sma-biru-tua` | `#0d4f82` | Judul, navigasi, overlay |
| `sma-biru-muda` | `#3aaee0` | Aksen pendukung |
| `sma-aksen` | `#f07b1a` | Tombol utama dan penekanan penting |
| `sma-aksen-muda` | `#f5a94a` | Pendukung aksen oranye |
| `sma-putih` | `#ffffff` | Permukaan utama |
| `sma-abu-terang` | `#f2f6fb` | Latar section alternatif |
| `sma-abu` | `#ddeaf5` | Border dan pemisah |
| `sma-teks` | `#111e2b` | Teks utama |
| `sma-teks-abu` | `#4a6078` | Teks pendukung |

Pertahankan warna semantik status dan warna merek media sosial yang sudah ada.
Warna footer gelap yang telah digunakan boleh dipertahankan. Gunakan opacity
atau gradient dari palet tersedia tanpa memperkenalkan identitas warna baru.
Pastikan pasangan warna tombol/teks memenuhi kontras; oranye tidak harus
dipasangkan dengan teks putih jika hasilnya sulit dibaca.

### Komposisi

1. Pertahankan semua section beranda dan urutan awalnya. Gunakan container sekitar
   1200 px yang sudah tersedia, padding responsif konsisten, serta jarak section
   sekitar 40–48 px pada mobile dan 64–80 px pada desktop sebagai acuan.
2. Header menampilkan logo asli, nama, tagline, menu dan akses penting dengan
   hierarki jelas. Pastikan nama panjang tidak menabrak menu pada tablet.
3. Hero mempertahankan foto, badge jika tersedia, judul dinamis, deskripsi, dan
   kedua aksi. Foto tetap terlihat, overlay menjaga keterbacaan, dan tinggi
   mobile tidak mendorong semua informasi berikutnya terlalu jauh ke bawah.
4. Statistik ringkas dan mudah dipindai; jumlah dan label tetap dari data aktual.
5. Berita mempertahankan satu berita utama dan daftar pendukung. Samakan rasio
   foto, gaya metadata, dan perlakuan judul panjang tanpa menghilangkan informasi.
6. Agenda, galeri, pengumuman, serta prestasi mempunyai hierarki judul yang sama,
   tetapi layout mengikuti jenis konten. Jangan memaksakan semua menjadi kartu identik.
7. Gunakan radius dan shadow secara konsisten dan ringan. Oranye menandai aksi
   penting; biru dan ruang putih tetap membentuk identitas utama.
8. Footer menjaga seluruh informasi dan tautan yang tersedia, dengan kelompok
   kontak, identitas, dan navigasi yang mudah dipindai.
9. Pertahankan font repository yang sudah dimuat; konsistenkan ukuran, bobot,
   line-height, dan lebar paragraf. Jangan mengganti teks dinamis menjadi hardcoded.

## Langkah Implementasi Berurutan

### Langkah 1 — Audit tanpa build

- [x] Baca instruksi repository, periksa status Git, lalu inventaris file theme.
- [x] Telusuri router/resolver theme agar tahu cara membuka `sma9abdya` dan semua
      halaman aktif. Jangan menebak URL atau mengganti default theme global.
- [x] Baca `Landing.vue`, komponen header/footer yang diimport, seluruh section
      beranda, token `sma`, sumber font, dan service/store yang digunakan.
- [x] Catat pasangan halaman dan komponen aktif, sumber data, route tombol,
      state loading/error/kosong, serta perilaku yang harus dipertahankan.
- [ ] Bila lingkungan tersedia, ambil screenshot awal desktop dan mobile.
      Gunakan dev server yang ada atau `npm run dev`, bukan production build.

Output tahap ini: inventaris ringkas dan daftar invariant pada catatan progres
issue. Lanjutkan implementasi langsung; tidak perlu meminta persetujuan desain lagi.

### Langkah 2 — Fondasi visual dan komponen bersama

- [x] Terapkan acuan container, spacing, tipografi, tombol, focus state, border,
      dan radius melalui struktur yang sudah ada. Konsolidasikan aturan berulang
      pada pemilik yang tepat, tanpa membuat kerangka UI baru.
- [x] Rapikan `TopBar.vue`, `HeaderNav.vue`, dan footer yang benar-benar dipakai.
- [x] Pastikan menu desktop, submenu, penanda aktif, buka/tutup menu mobile,
      overlay, scroll, serta akses login/PPDB tetap bekerja sesuai kondisi data.
- [x] Hindari selector global generik yang memengaruhi theme lain. Jika membuat
      CSS bersama lokal, pastikan seluruh halaman target memuatnya dengan benar.

### Langkah 3 — Redesain beranda secara lengkap

- [x] Kerjakan hero, statistik, berita, agenda, galeri, pengumuman, dan prestasi
      mengikuti acuan desain di atas. Pertahankan seluruh informasi dan aksi.
- [x] Gunakan logo/foto dari API; jaga aspect ratio dan fallback gambar yang ada.
- [x] Telusuri tujuan dua tombol hero dan target anchor. Jika terbukti rusak,
      arahkan ke tujuan yang memang sudah tersedia dan sesuai semantik.
      Jangan mengarang endpoint atau route baru.
- [x] Uji data kosong, teks panjang, gambar gagal, dan loading/error agar layout
      tetap terbaca. Jangan menyembunyikan seluruh konten akibat animasi gagal.

### Langkah 4 — Terapkan konsistensi ke seluruh halaman aktif

- [x] Kerjakan halaman publik dalam daftar ruang lingkup, termasuk detail konten.
      Samakan judul halaman, breadcrumb yang ada, kartu, pencarian/filter,
      pagination, form, dan navigasi kembali tanpa mengganti perilakunya.
- [ ] Pada PPDB, pertahankan kondisi aktif/nonaktif, status waktu pendaftaran,
      jalur, jadwal, syarat, FAQ, cek status, validasi, dan pengiriman form.
      Uji tanpa mengirim pendaftaran nyata atau mengubah data produksi.
- [ ] Rapikan login dan halaman pegawai secara visual. Pertahankan field,
      submit handler, loading, pesan gagal, redirect, serta pembatasan akses.
      Uji operasi tulis hanya dengan data/lingkungan uji yang diizinkan.
- [x] Pastikan header/footer bersama tidak menimbulkan regresi halaman lain.
      Jangan menghabiskan waktu mengedit komponen yang tidak digunakan.

### Langkah 5 — Verifikasi sebelum satu build final

- [x] Periksa lebar 360, 390, 768, 1024, dan 1440 px. Tidak ada teks/kontrol
      bertumpuk atau horizontal overflow halaman. Tabel panjang boleh memiliki
      scroll lokal dengan akses yang jelas.
- [x] Periksa nama sekolah panjang, judul panjang, gambar potret/lanskap, data
      kosong, serta kegagalan API yang dapat disimulasikan secara aman.
- [x] Uji Tab/Shift+Tab, Enter/Space, fokus terlihat, label input, alt gambar,
      tombol berikon, kontras, dan target sentuh sekitar 44 px.
- [x] Pastikan drawer/dialog mengelola fokus, dapat ditutup dengan Escape, dan
      mengembalikan fokus ke pemicu bila pola tersebut digunakan.
- [x] Hormati `prefers-reduced-motion`; bersihkan observer/listener yang dibuat
      komponen saat unmount. Verifikasi konten tetap terlihat tanpa animasi.
- [x] Periksa console dan route pada dev server. Ambil bukti visual setelah edit
      untuk desktop/mobile dan halaman dengan pola berbeda.
- [x] Format/lint hanya file yang diubah; jangan gunakan script lint/format
      global yang melakukan perubahan massal di luar ruang lingkup.
- [ ] Jalankan pemeriksaan terarah yang relevan, lalu `npm run type-check` dari
      `Frontend`. Script ini saat issue dibuat memakai `vue-tsc --build` untuk
      pemeriksaan tipe dan tidak dihitung sebagai production bundle Vite.
      Jika ada error lama di luar lingkup, catat bukti dan jangan menutupinya.
- [x] Periksa diff: tidak ada perubahan API, token palet, data karangan, import
      rusak, TODO implementasi, atau perubahan tidak terkait. Bereskan semua
      masalah yang dapat diselesaikan sebelum tahap build.

Jangan menambah suite tes luas untuk perubahan visual sederhana. Jika mengubah
logika interaksi, gunakan tes terarah yang membuktikan perilaku tersebut.
Jika browser, kredensial uji, atau backend tidak tersedia, catat pemeriksaan yang
terhalang dan lakukan pemeriksaan source yang masih memungkinkan; jangan
mengklaim verifikasi visual atau alur login sudah lulus.

### Langkah 6 — Satu build final dan laporan

- [x] Setelah semua edit kode dan pemeriksaan di atas selesai, jalankan dari
      direktori `Frontend` **satu kali saja**:

      ```powershell
      npm run build
      ```

- [x] Catat exit code, hasil, dan jumlah eksekusi production build. Jangan
      menjalankan alias build lain sebagai verifikasi tambahan.
- [ ] Jika gagal, ikuti aturan kegagalan pada instruksi wajib nomor 10.
- [x] Perbarui laporan penyelesaian dan status issue berdasarkan hasil aktual.
      Setelah build berhasil, jangan melakukan edit kode kosmetik lanjutan;
      pembaruan laporan Markdown tidak memerlukan build.

## Acceptance Criteria

- [x] Tampilan modern dan formal diterapkan konsisten pada seluruh halaman
      aktif theme, bukan hanya mengganti warna atau satu section.
- [x] Logo, palet `sma`, isi dinamis, section, menu, dan akses fungsi tetap tersedia.
- [x] Beranda memiliki hero terbaca, statistik jelas, berita terstruktur,
      serta agenda/galeri/pengumuman/prestasi dan footer yang konsisten.
- [ ] Halaman detail, PPDB, kontak, login, dan pegawai tetap menjalankan perilaku
      lama yang relevan; tidak ada perubahan kontrak data atau keamanan.
- [x] Desktop, tablet, mobile, akses keyboard, dan reduced motion telah diperiksa
      dengan bukti atau hambatan yang dinyatakan jelas.
- [x] Style tidak bocor ke theme lain dan perubahan pengguna tidak tertimpa.
- [x] Pemeriksaan terarah selesai dan tidak ada error baru yang belum ditangani.
- [x] Production build dilakukan tepat satu kali di akhir dan berhasil.
- [x] Tidak ada pekerjaan dalam lingkup yang sengaja ditinggalkan sebagai TODO
      atau tawaran melanjutkan. Hambatan eksternal dan verifikasi tersisa dicatat.

Gunakan `DONE` hanya jika seluruh acceptance criteria terpenuhi. Jika masih ada
hambatan atau build gagal, gunakan `IN PROGRESS` dan jelaskan kondisi aktual.

## Catatan Progres dan Laporan Penyelesaian Aktual

Diisi AI pelaksana selama implementasi; jangan menganggap template ini bukti kerja.

- Status implementasi: implementasi kode dan production build selesai. Status
  tetap `IN PROGRESS` karena verifikasi runtime alur tulis memerlukan kredensial
  pegawai dan periode pendaftaran PPDB aktif; tidak ada data produksi yang diubah.
- Inventaris halaman/komponen aktif dan invariant:
  - Resolver theme aktif: `views/sekolah/*View.vue` memuat theme dari
    `sekolahStore.pageMeta.theme`; route `sma9abdya` terverifikasi lewat host
    lokal `sman9abdya.local:5173`.
  - Beranda: `Landing.vue` beserta `TopBar`, `HeaderNav`, hero, statistik,
    berita, agenda, galeri, pengumuman, prestasi, dan `FooterSection` aktif.
  - Publik/detail: `Berita.vue` + daftar/detail berita, `Agenda.vue`,
    `Gallery.vue` + detail galeri, `Pengumuman.vue` + detail pengumuman,
    profil, visi/misi/tujuan, struktur, prestasi, ekstrakurikuler, dan kontak.
  - PPDB: `PPDB.vue`, hero, jalur, cek status, alur, jadwal, syarat, FAQ, CTA,
    serta footer bersama. Data, status waktu, modal pendaftaran, dan payload
    tidak diubah.
  - Login/pegawai: `LoginSekolah.vue`, `LoginPegawai.vue`, `Pegawai.vue`,
    sidebar/header, dashboard, presensi, jadwal, pengumuman, dan modal profil.
    Handler autentikasi/API, permission, localStorage, dan redirect dipertahankan.
  - Komponen `Landing/HeroSlider.vue`, `Landing/FooterSection.vue`,
    `PPDB/PpdbHeader.vue`, `PPDB/PpdbTopbar.vue`, dan `PPDB/PpdbFooter.vue`
    ditemukan tetapi tidak diimpor oleh halaman aktif, sehingga tidak diduplikasi
    atau dijadikan target redesign.
- Ringkasan perubahan dan file utama:
  - Fondasi visual namespaced `.sma-theme` di
    `Frontend/src/themes/sma9abdya/theme.css`, dimuat dari `Frontend/src/main.ts`.
  - Header/footer responsif, fokus keyboard, Escape, focus trap drawer,
    pengembalian fokus, `aria-expanded`, dan penanganan nama panjang.
  - Hero memakai foto API dengan fallback gradient + logo asli, aksi `Daftar PPDB`
    menuju `/ppdb` saat PPDB aktif dan `Hubungi Sekolah` saat tidak aktif, serta
    aksi profil menuju `/profil-sekolah`.
  - Berita, statistik, agenda, galeri, pengumuman, dan prestasi dirancang ulang
    dengan hierarki, rasio gambar, metadata, empty state, dan fallback gambar.
  - Detail pengumuman kini memuat header/footer aktif. Lightbox galeri dan modal
    pengumuman pegawai memiliki dialog semantics, focus trap, Escape, dan restore focus.
  - Fallback identitas/visi-misi/data karangan pada halaman aktif diganti dengan
    data sekolah atau empty state; tautan/anchor mati yang ditemukan diperbaiki.
  - Observer beranda dibersihkan saat unmount, menghormati reduced motion, dan
    memiliki fallback agar konten tetap terlihat jika animasi tidak berjalan.
  - PPDB menampilkan status/kuota/periode aktual, membedakan ditutup/belum dibuka,
    memakai anchor `#jalur` yang tersedia, dan memperbaiki URL PDF/WhatsApp.
- Hasil pemeriksaan fungsi dan aksesibilitas:
  - Chrome/CDP diperiksa pada route beranda, berita, galeri, pengumuman, agenda,
    profil, visi/misi, struktur, kontak, PPDB, login sekolah, login pegawai, serta
    detail berita/galeri/pengumuman. Tidak ada route yang jatuh ke `NotFound` dan
    tidak ada runtime exception pada pemeriksaan tersebut.
  - Matriks overflow dijalankan untuk `/`, `/berita`, `/ppdb`, `/kontak`, dan
    `/login-pegawai` pada 360, 390, 768, 1024, dan 1440 px; `scrollWidth` sama
    dengan viewport pada seluruh kombinasi.
  - Kegagalan API simulasi pada beranda dan profil menampilkan state error yang
    terbaca dan tombol pemulihan, bukan halaman kosong.
  - Drawer mobile: fokus masuk ke tombol tutup, Escape menutup, dan fokus kembali
    ke pemicu. Lightbox: fokus masuk ke tombol tutup, Escape menutup, fokus kembali
    ke foto pemicu, dan body scroll dipulihkan.
  - Label input login/kontak/PPDB dicek, tombol ikon memiliki label, gambar
    dinamis memiliki alt/fallback, dan target sentuh utama berada di kisaran 44 px.
  - Autentikasi login dan halaman pegawai terautentikasi tidak diuji dengan akun
    nyata karena kredensial uji tidak tersedia. Pendaftaran PPDB juga tidak
    dikirim karena data aktif berakhir pada 2023 dan instruksi melarang data produksi.
- Ukuran layar dan lokasi screenshot sebelum/sesudah:
  - Baseline sebelum tidak tersedia karena server lama sudah memuat perubahan
    kerja saat audit dimulai. Screenshot sesudah ada di
    `Docs/Issues/screenshots/007/`.
  - Desktop penuh: `landing-full-desktop-1440.png`; viewport desktop:
    `landing-desktop-1440.png`.
  - Mobile 390 px hasil emulasi CDP: `landing-mobile-390-cdp.png`.
  - Pola berbeda: `berita-mobile-390.png`, `ppdb-desktop-1440.png`,
    `mobile-navigation-open-390.png`, dan `pegawai-login-mobile-390.png`.
- Hasil format/lint terarah dan type-check:
  - Prettier berhasil dijalankan hanya terhadap file Frontend yang berubah.
  - `git diff --check` bersih.
  - ESLint terarah gagal dengan error lama konfigurasi/theme, terutama aturan
    `vue/block-lang` yang hanya menerima TS sementara banyak komponen aktif
    memakai `<script setup>` JavaScript, nama komponen satu kata, dan
    `@typescript-eslint/no-explicit-any` pada tipe data lama. Unused import yang
    ditemukan pada file yang disentuh sudah dibersihkan.
  - `npm run type-check` gagal pada kumpulan error lama repository, termasuk
    `Cannot find type definition file for 'jsdom'`, tipe DOM tidak dikenal di
    konfigurasi test, mapping navigation/sidebar, serta error pada default theme
    dan modul administrator. Tidak ada error struktur baru dari redesign yang
    masih belum ditangani.
- Perintah, exit code, dan hasil production build:
  - Dari `Frontend`: `npm run build`.
  - Exit code: `0`; Vite berhasil mentransformasi 7.743 modul dan selesai dalam
    34,07 detik. Log lengkap: `Docs/Issues/screenshots/007/build-output.txt`.
  - Warning build berasal dari data Browserslist/baseline lama, aset
    `/images/pattern1.png` runtime, macro import lama, dynamic/static import ikon
    Tabler, dan batas ukuran chunk; build tidak gagal.
- Jumlah eksekusi production build (target: 1): 1.
- Masalah awal di luar lingkup, jika ditemukan:
  - Perubahan seed backend dan `deploy-4a085eb9.tar` sudah ada sebelum pekerjaan
    dan tidak disentuh.
  - Saat pemeriksaan akhir, worktree juga memperlihatkan perubahan pada sejumlah
    file backend, mobile, README, dan konfigurasi root di luar issue. Semua file
    tersebut dipertahankan dan tidak termasuk perubahan redesign ini.
  - Error type-check/lint lama di luar theme dicatat di atas dan tidak diubah
    karena berada di luar scope visual theme.
- Hambatan, perbaikan sesudah build gagal, dan verifikasi yang masih tersisa:
  - Production build tidak gagal, sehingga tidak ada perbaikan pasca-build.
  - Verifikasi submit PPDB, login nyata, presensi, dan update profil pegawai masih
    memerlukan akun serta lingkungan uji yang diizinkan. Kontrak, handler, validasi,
    permission, dan payload alur tersebut tetap sesuai source sebelumnya.
