# Issue 003 — Konsolidasi Logo, Favicon, dan Font Frontend Selanga

## Status

`TODO`

## Ringkasan

Samakan identitas visual platform Selanga di seluruh frontend dengan tiga pekerjaan utama:

1. Ganti seluruh pemakaian logo platform lama dengan logo Selanga baru.
2. Buat dan pasang favicon baru yang berasal dari logo tersebut.
3. Seragamkan font teks aplikasi menjadi **Satoshi**.

Logo sumber tersedia di:

```text
C:\Users\ASUS Vivobook\Downloads\Logo Selanga.png
```

Salinan logo baru juga sudah tersedia dari pekerjaan landing sebelumnya di:

```text
Frontend/src/assets/images/brand/selanga-logo.png
```

Gunakan salinan dalam repository sebagai sumber kanonis jika file tersebut valid dan sama dengan logo sumber. Jangan bergantung pada folder Downloads saat aplikasi berjalan atau dibangun.

Issue ini harus diselesaikan sampai seluruh acceptance criteria terpenuhi. Jika masih ada pekerjaan dalam ruang lingkup issue yang belum dikerjakan, AI harus langsung melanjutkannya tanpa menunggu perintah tambahan.

## Instruksi Khusus untuk AI Pelaksana

1. Baca seluruh issue sebelum mengubah file.
2. Audit semua referensi logo, favicon, metadata icon, dan font sebelum melakukan penggantian.
3. Kerjakan secara mandiri dan **jangan terlalu banyak bertanya**. Ambil asumsi wajar dari kode, struktur aset, dan konvensi repository.
4. Hanya bertanya jika keputusan menyangkut data produksi, aset sekolah milik pengguna, perubahan bisnis, atau perubahan publik yang sulit dibalik dan tidak dapat disimpulkan dari repository.
5. Jangan berhenti setelah memperbaiki satu atau dua halaman. Cari ulang seluruh repository dan tuntaskan semua referensi aktif dalam ruang lingkup.
6. Jangan mengganti logo sekolah/tenant yang berasal dari API, database, upload pengguna, atau konfigurasi sekolah. Logo baru adalah logo **platform Selanga**, bukan logo sekolah.
7. Jangan menambah dependency baru hanya untuk memproses gambar atau font. Gunakan alat yang sudah tersedia atau native platform.
8. Jangan melakukan redesign halaman. Pertahankan layout dan perilaku; ubah hanya integrasi logo, favicon, dan font yang diperlukan.
9. Jangan menjalankan `npm run build`, `npm run build-only`, `vite build`, atau build penuh lain selama implementasi.
10. Jalankan **tepat satu production build di akhir**, setelah seluruh edit, pencarian ulang, format, dan type-check selesai.
11. Jangan menjalankan build tiga kali atau mengulang build untuk mencoba-coba. Jika build final gagal, baca seluruh error, perbaiki akar masalah dalam satu rangkaian, kemudian ulangi hanya bila benar-benar diperlukan. Catat alasan dan jumlah build pada laporan.
12. Periksa status Git dan jangan menimpa perubahan pengguna yang tidak terkait.

## Kondisi Saat Issue Dibuat

### Logo baru

- Logo baru berbentuk persegi dengan background transparan.
- Warna utamanya navy, royal blue, cyan, kuning, dan oranye.
- `Frontend/src/views/administrator/LandingView.vue` sudah mengimpor `selanga-logo.png` dan menggunakannya pada navbar serta footer.

### Referensi logo lama yang diketahui

Audit awal menemukan referensi platform lama berikut:

```text
Frontend/src/views/administrator/LoginView.vue
Frontend/src/views/administrator/components/widgets/Sidebar/SidebarArea.vue
Frontend/src/views/sekolah/components/widgets/Sidebar/SidebarArea.vue
Frontend/src/themes/default/Pegawai.vue
Frontend/src/themes/sma9abdya/components/Pegawai/PegawaiSidebar.vue
Frontend/src/components/dashboard_backup_dulu/Sidebar.vue
```

Referensi tersebut memakai `/logo.png` atau `/logo-blue.png`. Daftar ini adalah titik awal, bukan daftar final. AI wajib melakukan pencarian ulang karena repository dapat berubah setelah issue dibuat.

### Favicon dan metadata

- Favicon lama berada di `Frontend/public/favicon.ico`.
- Landing administrator memakai `/favicon.ico` melalui `useHead`.
- Login administrator memakai path `/public/favicon.ico`, yang tidak sesuai aturan aset public Vite. Path yang benar adalah `/favicon.ico`.
- Beberapa halaman sekolah memakai icon sekolah dari API dan fallback `favicon.ico`.
- `Frontend/public/og-image.png` adalah gambar social sharing dan bukan favicon.

### Font

- Satoshi sudah tersedia secara lokal di `Frontend/src/assets/fonts/`.
- Definisi `@font-face` Satoshi sudah dimuat dari `Frontend/src/assets/css/satoshi.css` melalui `main.ts`.
- Tailwind saat ini menetapkan `font-sans` dan `font-satoshi` ke Satoshi.
- Masih terdapat penggunaan dan import Poppins, DM Sans, serta Playfair Display di berbagai Vue/CSS dan `Frontend/index.html`.
- Sebagian halaman mendefinisikan `.font-display` atau `.font-body` sendiri-sendiri.
- Font ikon seperti `tabler-icons`, Font Awesome, dan PrimeIcons bukan font teks dan tidak boleh diubah menjadi Satoshi.

## Tujuan

Setelah issue selesai:

1. Semua area frontend yang menampilkan identitas platform menggunakan logo Selanga baru.
2. Logo sekolah/tenant tetap menggunakan data sekolah dan tidak tertimpa.
3. Fallback ketika logo sekolah tidak tersedia menggunakan logo atau favicon Selanga baru sesuai konteks.
4. Browser tab menampilkan favicon baru.
5. Semua metadata icon statis memakai path public yang benar.
6. Seluruh teks antarmuka memakai Satoshi secara konsisten.
7. Tidak ada request Google Fonts yang tersisa hanya untuk Poppins, DM Sans, atau Playfair Display.
8. Font ikon dan font monospace teknis tetap bekerja.
9. Tidak ada referensi aktif ke logo platform lama.
10. Production build frontend berhasil dan hanya dijalankan pada fase akhir.

## Definisi “Seragam Semua” untuk Font

Gunakan **Satoshi** untuk seluruh teks UI, termasuk:

- Body dan paragraf.
- Heading dan display text.
- Navbar, sidebar, menu, tab, dan breadcrumb.
- Tombol, input, label, select, textarea, dialog, dan toast.
- Tabel, kartu, statistik, landing page, login, dan halaman tema sekolah.
- Konten teks yang sebelumnya menggunakan Poppins, DM Sans, atau Playfair Display.

Pengecualian yang wajib dipertahankan:

- Font ikon (`tabler-icons`, Font Awesome, PrimeIcons, dan sejenisnya).
- `monospace` pada code block, token, UUID, atau tampilan teknis bila memang disengaja.
- Font internal editor pihak ketiga bila menggantinya berisiko merusak editor; wrapper dan UI aplikasi di sekelilingnya tetap Satoshi.
- Dokumen cetak/PDF yang mempunyai kebutuhan font khusus dan tidak dirender sebagai UI web, kecuali saat ini secara eksplisit mewarisi font aplikasi.

Jangan mengubah semua deklarasi `font-family` secara buta. Bedakan font teks dari font ikon dan font teknis.

## Keputusan Implementasi yang Harus Diikuti

### Sumber kanonis logo

Gunakan:

```text
Frontend/src/assets/images/brand/selanga-logo.png
```

sebagai aset logo platform dalam komponen Vue. Import melalui script, misalnya:

```ts
import selangaLogo from '@/assets/images/brand/selanga-logo.png';
```

Lalu gunakan binding:

```vue
<img :src="selangaLogo" alt="Logo Selanga" />
```

Jangan menulis path absolut Windows di source code. Jangan membuat salinan logo yang berbeda untuk setiap halaman.

Jika banyak komponen perlu import yang sama, import langsung dari aset kanonis masih lebih sederhana daripada membuat service atau abstraction baru. Komponen logo bersama hanya boleh dibuat jika benar-benar mengurangi duplikasi markup dan cocok dengan pola repository.

### Logo platform versus logo sekolah

Ikuti aturan berikut:

- Logo statis `/logo.png` dan `/logo-blue.png` adalah logo platform lama dan harus diganti.
- Logo dari `sekolah.logo`, `sekolah.icon`, response API, atau URL upload adalah branding tenant dan harus dipertahankan.
- Bila kode berbentuk `logoSekolah || '/logo-blue.png'`, pertahankan sumber logo sekolah dan ganti hanya fallback-nya dengan aset Selanga baru.
- Logo pada marquee “Dipercaya oleh…” adalah logo lembaga mitra dan tidak boleh diganti.
- Jangan mengganti gambar dashboard, avatar, foto, atau icon fitur yang bukan logo platform.

### Strategi font

- Jadikan Satoshi font teks default pada root/body melalui stylesheet global yang sudah dimuat.
- Pastikan Tailwind `fontFamily.sans`, `fontFamily.satoshi`, dan alias teks yang masih diperlukan mengarah ke Satoshi.
- Ubah `.font-display`, `.font-body`, dan `.font-poppins` yang masih dipakai menjadi Satoshi atau hapus class lokal bila inheritance global sudah cukup.
- Hapus import Google Fonts yang menjadi tidak terpakai.
- Jangan mengganti nama class secara besar-besaran bila cukup mengubah satu sumber definisi.
- Pertahankan bobot visual menggunakan `font-weight`; tidak perlu memakai keluarga font berbeda untuk membedakan heading dan body.

## Langkah Implementasi

### 1. Audit awal dan lindungi perubahan pengguna

- Jalankan `git status --short`.
- Catat file yang sudah berubah sebelum pekerjaan dimulai.
- Cari semua file gambar yang namanya mengandung `logo`, `favicon`, `icon`, dan `og-image`.
- Cari semua referensi:

  ```text
  /logo.png
  /logo-blue.png
  logo.svg
  favicon.ico
  /public/favicon.ico
  selanga-logo
  ```

- Cari semua `font-family`, `@font-face`, Google Fonts import, dan class `font-*` khusus.
- Jangan menjalankan build pada tahap ini.

### 2. Validasi aset logo baru

- Pastikan `Frontend/src/assets/images/brand/selanga-logo.png` dapat dibuka.
- Pastikan background transparan, rasio tidak berubah, dan file bukan hasil corrupt.
- Bandingkan secara visual dengan file sumber di Downloads bila dapat diakses.
- Jika aset repository belum ada atau berbeda, salin dari file sumber tanpa mengubah file aslinya.
- Gunakan satu file ini sebagai logo platform kanonis.

### 3. Ganti logo platform pada halaman administrator

Periksa dan perbarui minimal:

- `Frontend/src/views/administrator/LoginView.vue`.
- `Frontend/src/views/administrator/LandingView.vue` untuk memastikan integrasi yang sudah ada tetap benar.
- `Frontend/src/views/administrator/components/widgets/Sidebar/SidebarArea.vue`.

Ketentuan:

- Import aset logo baru dari lokasi kanonis.
- Gunakan alt text `Logo Selanga` atau label yang sama jelasnya.
- Hapus filter CSS seperti `brightness-*`, invert, atau tint bila filter tersebut merusak warna asli logo.
- Sesuaikan `object-contain`, padding, dan ukuran container seperlunya agar logo tidak terpotong.
- Jangan mengubah layout besar atau perilaku login/sidebar.

### 4. Ganti fallback logo platform pada area sekolah dan pegawai

Periksa minimal:

- `Frontend/src/views/sekolah/components/widgets/Sidebar/SidebarArea.vue`.
- `Frontend/src/themes/default/Pegawai.vue`.
- `Frontend/src/themes/sma9abdya/components/Pegawai/PegawaiSidebar.vue`.

Ketentuan:

- Bila logo sekolah tersedia, logo sekolah tetap menjadi prioritas.
- Bila logo sekolah kosong/gagal, gunakan logo Selanga baru.
- Jangan mengubah endpoint atau struktur data sekolah.
- Jangan mengganti logo sekolah hard-coded yang merupakan contoh branding tema kecuali terbukti sebenarnya logo platform lama.
- Pastikan fallback tidak menghasilkan `[object Module]`, URL salah, atau broken image.

### 5. Tangani kode backup dan referensi mati secara aman

- Periksa `Frontend/src/components/dashboard_backup_dulu/Sidebar.vue`.
- Jika file masih dapat masuk dependency graph atau digunakan, ganti referensinya.
- Jika benar-benar tidak digunakan, jangan menghapus seluruh folder hanya karena namanya “backup”. Penghapusan berada di luar cakupan kecuali repository membuktikan aman dan perubahan itu diperlukan.
- Tujuan akhirnya adalah tidak ada referensi source aktif ke `/logo.png` dan `/logo-blue.png`.

### 6. Buat favicon baru

Gunakan logo Selanga baru untuk menghasilkan aset favicon yang terbaca pada ukuran kecil.

Minimal hasil:

```text
Frontend/public/favicon.ico
Frontend/public/favicon-32x32.png
Frontend/public/apple-touch-icon.png
```

Panduan:

- Pertahankan background transparan bila format mendukung.
- Logo harus berada di tengah dan tidak menyentuh tepi.
- Gunakan ruang aman sekitar 8–12% agar bentuk tidak terpotong browser.
- `favicon.ico` sebaiknya memuat ukuran umum 16x16, 32x32, dan 48x48 bila alat yang tersedia mendukung.
- `favicon-32x32.png` berukuran 32x32.
- `apple-touch-icon.png` berukuran 180x180.
- Jangan sekadar mengganti ekstensi PNG menjadi `.ico`; hasil harus merupakan file ICO yang valid.
- Karena logo detail, lakukan inspeksi visual pada 16/32 px. Jika detail kecil tidak terbaca, gunakan crop simbol utama yang tetap setia pada logo, bukan menggambar logo baru.
- Jangan memasang background warna baru tanpa kebutuhan. Bila transparansi membuat favicon tidak terbaca pada tab gelap/terang, gunakan bidang navy sederhana dengan ruang aman dan dokumentasikan keputusan.

Gunakan alat lokal/native yang sudah tersedia. Jangan menambah package runtime frontend untuk menghasilkan favicon.

### 7. Perbaiki deklarasi favicon dan metadata icon

- Tambahkan fallback statis di `Frontend/index.html` agar favicon tersedia sebelum Vue mount:

  ```html
  <link rel="icon" href="/favicon.ico" sizes="any" />
  <link rel="icon" type="image/png" href="/favicon-32x32.png" sizes="32x32" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  ```

- Perbaiki `Frontend/src/views/administrator/LoginView.vue` dari `/public/favicon.ico` menjadi `/favicon.ico`.
- Pertahankan deklarasi landing administrator dengan path `/favicon.ico` atau konsolidasikan tanpa membuat duplikasi head yang bermasalah.
- Halaman sekolah yang menerima icon dari API tetap menggunakan icon sekolah.
- Fallback halaman sekolah harus menunjuk favicon Selanga baru.
- Jangan mengganti `og-image.png` dalam issue ini. OG image membutuhkan komposisi landscape tersendiri.

### 8. Tetapkan Satoshi sebagai font teks global

- Baca `Frontend/src/assets/css/satoshi.css` dan pastikan `@font-face` mencakup bobot yang benar-benar dipakai.
- Gunakan font lokal; jangan mengambil Satoshi dari Google Fonts.
- Pastikan stylesheet global yang dimuat `main.ts` menetapkan:

  ```css
  html,
  body,
  button,
  input,
  select,
  textarea {
    font-family: 'Satoshi', sans-serif;
  }
  ```

- Terapkan melalui layer base Tailwind atau CSS global yang sudah menjadi pemilik style dasar. Jangan mendefinisikan aturan global yang sama di banyak file.
- Jangan memakai selector universal `*` bila dapat mengganggu font ikon.
- Pastikan komponen PrimeVue dan elemen form mewarisi Satoshi.

### 9. Konsolidasikan alias font Tailwind dan class lokal

- Pertahankan `font-sans` dan `font-satoshi` sebagai Satoshi.
- Jika `font-poppins` masih banyak digunakan, arahkan alias tersebut ke Satoshi sementara untuk kompatibilitas, lalu hapus import Poppins. Jangan melakukan rename ratusan class jika tidak memberi manfaat.
- Ubah definisi `.font-display` dan `.font-body` dari Playfair Display/DM Sans/Poppins menjadi Satoshi atau hapus bila redundant.
- Pastikan heading tetap mempunyai hierarki melalui weight, size, line-height, dan spacing.
- Cari kembali seluruh penggunaan setelah perubahan.

### 10. Hapus import font teks lama yang tidak diperlukan

Periksa dan bersihkan:

- Google Fonts Poppins di `Frontend/index.html`.
- Import Playfair Display dan DM Sans di CSS global/landing.
- `@import` Google Fonts pada file Vue scoped.
- Import Poppins pada theme SMA jika semua teks sudah memakai Satoshi.

Jangan menghapus file font lokal Poppins pada issue ini kecuali terbukti tidak dipakai oleh build dan penghapusannya benar-benar diperlukan. Menghentikan pemakaian/import sudah cukup; penghapusan aset besar dapat dibuat sebagai cleanup terpisah.

### 11. Lindungi font ikon dan komponen pihak ketiga

- Pastikan `.ti` tetap memakai `tabler-icons`.
- Pastikan Font Awesome SVG tidak terpengaruh.
- Pastikan PrimeIcons tetap tampil.
- Jangan menimpa deklarasi font icon dengan `!important` Satoshi.
- Periksa paling tidak satu sidebar, satu tombol berikon, satu form, dan satu halaman dengan icon setelah perubahan.

### 12. Cari ulang dan bersihkan referensi tersisa

Setelah seluruh edit:

- Cari `/logo.png` dan `/logo-blue.png` di `Frontend/src`.
- Cari `/public/favicon.ico`.
- Cari `Playfair Display`, `DM Sans`, `Poppins`, `fonts.googleapis.com`, dan `fonts.gstatic.com`.
- Klasifikasikan setiap hasil tersisa. Hasil hanya boleh tersisa jika termasuk pengecualian yang jelas dan dicatat.
- Cari `font-family` yang dapat menimpa Satoshi.
- Pastikan tidak ada path `C:\Users\...` pada source frontend.
- Hapus import, class, dan CSS yang menjadi mati akibat perubahan.

### 13. Pemeriksaan visual terarah

Tanpa menjalankan production build, periksa melalui dev server atau preview development bila lingkungan mendukung:

- Landing administrator.
- Login administrator.
- Sidebar administrator.
- Sidebar sekolah dengan logo sekolah tersedia.
- Sidebar sekolah tanpa logo sekolah/fallback.
- Area pegawai default.
- Satu halaman tema SMA.
- Browser tab/favicon.

Pastikan:

- Logo tidak terpotong, gepeng, terlalu kecil, atau tertimpa filter warna.
- Logo sekolah masih tampil saat tersedia.
- Fallback Selanga tampil saat logo sekolah kosong.
- Favicon terbaca pada tab terang dan gelap.
- Heading, body, form, tabel, dan tombol memakai Satoshi.
- Icon font tidak berubah menjadi kotak atau karakter rusak.
- Tidak ada layout shift material hanya karena perubahan font.

## Urutan Verifikasi Hemat Waktu dan Token

Ikuti urutan ini. Jangan menjalankan production build sebelum langkah terakhir.

1. Periksa seluruh diff dan pastikan tidak ada perubahan di luar ruang lingkup.

2. Jalankan Prettier hanya pada file source teks yang berubah. Jangan memasukkan PNG/ICO dan jangan memformat seluruh repository.

3. Jalankan pencarian final untuk logo/font lama seperti dijelaskan pada langkah 12.

4. Jalankan type-check satu kali setelah implementasi stabil dari folder `Frontend`:

   ```powershell
   npm run type-check
   ```

5. Lakukan pemeriksaan visual terarah melalui dev server bila memungkinkan. Jangan menjalankan production build untuk setiap halaman.

6. Setelah seluruh edit, pencarian, type-check, dan inspeksi selesai, jalankan **tepat satu production build**:

   ```powershell
   npm run build
   ```

7. Jangan menjalankan `npm run build-only` setelah `npm run build`; keduanya menjalankan Vite build yang sama.

8. Jika build final gagal, jangan langsung mengulang. Baca seluruh error, kumpulkan penyebabnya, lakukan satu rangkaian perbaikan, ulangi type-check yang relevan, lalu ulangi build hanya jika dibutuhkan untuk membuktikan hasil. Laporan wajib menyebut alasan build tambahan.

Semua perintah frontend dijalankan dari:

```text
D:\PROJECT\Selanga\Frontend
```

## Acceptance Criteria

### Logo platform

- [ ] `selanga-logo.png` menjadi satu-satunya sumber kanonis logo platform dalam komponen aktif.
- [ ] Landing administrator tetap menggunakan logo baru.
- [ ] Login administrator menggunakan logo baru.
- [ ] Sidebar administrator menggunakan logo baru.
- [ ] Area sekolah menggunakan logo baru hanya sebagai fallback platform.
- [ ] Area pegawai default menggunakan logo baru sebagai identitas/fallback platform.
- [ ] Tema SMA tidak lagi menampilkan logo platform lama.
- [ ] Logo sekolah dari API/upload tetap diprioritaskan dan tidak tertimpa.
- [ ] Logo mitra pada marquee tidak berubah.
- [ ] Tidak ada referensi aktif ke `/logo.png` dan `/logo-blue.png` di `Frontend/src`.
- [ ] Logo baru tidak terkena filter yang merusak warna aslinya.
- [ ] Semua logo platform mempunyai alt text yang jelas.

### Favicon

- [ ] `Frontend/public/favicon.ico` merupakan ICO valid dari identitas baru.
- [ ] `Frontend/public/favicon-32x32.png` tersedia dan valid.
- [ ] `Frontend/public/apple-touch-icon.png` tersedia dan valid.
- [ ] `Frontend/index.html` mendeklarasikan favicon dan apple-touch icon.
- [ ] Tidak ada path `/public/favicon.ico` dalam source.
- [ ] Metadata landing/login memakai path public yang benar.
- [ ] Fallback favicon halaman sekolah menggunakan favicon baru tanpa mengganti icon sekolah dari API.
- [ ] Favicon diperiksa pada ukuran kecil dan tidak terpotong.
- [ ] `og-image.png` tidak diubah dalam issue ini.

### Font

- [ ] Satoshi menjadi font default global untuk teks UI.
- [ ] Heading dan body sama-sama memakai keluarga Satoshi.
- [ ] Button, input, select, textarea, dialog, tabel, dan navigasi memakai Satoshi.
- [ ] Alias Tailwind font teks mengarah ke Satoshi.
- [ ] Import Google Fonts Poppins, DM Sans, dan Playfair Display yang tidak diperlukan telah dihapus.
- [ ] Tidak ada deklarasi aktif yang membuat teks UI kembali ke Poppins, DM Sans, atau Playfair Display.
- [ ] Tabler Icons, Font Awesome, PrimeIcons, dan icon font lain tetap bekerja.
- [ ] Font monospace teknis yang disengaja tidak diubah.
- [ ] Tidak ada layout rusak material akibat perubahan metrik font.

### Kualitas dan verifikasi

- [ ] Tidak ada dependency runtime baru.
- [ ] Tidak ada path absolut Downloads di source frontend.
- [ ] Tidak ada perubahan backend, database, atau API.
- [ ] Tidak ada redesign atau perubahan perilaku halaman di luar kebutuhan logo/font.
- [ ] Type-check lulus.
- [ ] Pemeriksaan visual mencakup landing, login, sidebar admin, sidebar sekolah, pegawai, tema SMA, dan favicon.
- [ ] Production build hanya dilakukan pada fase akhir.
- [ ] Production build frontend berhasil.
- [ ] Build tidak diulang tanpa perbaikan nyata dan alasan terdokumentasi.
- [ ] AI memberikan laporan penyelesaian berbasis bukti.

## Di Luar Ruang Lingkup

- Mendesain ulang halaman atau dashboard.
- Mengubah logo sekolah yang diunggah pengguna.
- Mengubah logo mitra/lembaga pada marquee.
- Membuat ulang logo Selanga dengan AI atau tracing SVG.
- Membuat OG image/social sharing banner baru.
- Mengubah branding aplikasi Mobile/Flutter.
- Mengubah backend, database, upload, atau kontrak API sekolah.
- Menghapus seluruh aset font lama hanya untuk mengurangi ukuran repository.
- Mengganti icon library atau desain icon.

## Laporan Penyelesaian yang Wajib Ditulis AI

Saat selesai, berikan laporan singkat dan konkret yang berisi:

1. File logo/favicon yang dibuat atau diganti.
2. Komponen/halaman yang dipindahkan dari logo lama ke logo baru.
3. Cara logo sekolah tetap dilindungi dan kapan fallback Selanga digunakan.
4. Lokasi sumber font global dan import font lama yang dihapus.
5. Bukti bahwa font ikon tetap bekerja.
6. Pencarian final untuk referensi logo dan font lama beserta hasilnya.
7. Hasil type-check.
8. Perintah production build, jumlah build yang dijalankan, dan hasilnya.
9. Risiko atau pekerjaan tersisa yang benar-benar material.

Jangan menyatakan selesai apabila masih ada acceptance criteria yang belum terpenuhi. Jika pekerjaan masih dapat dilanjutkan dalam ruang lingkup issue, lanjutkan langsung tanpa meminta pengguna mengulangi perintah.
