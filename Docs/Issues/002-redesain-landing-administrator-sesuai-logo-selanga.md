# Issue 002 — Redesain Landing Administrator Sesuai Identitas Logo Selanga

## Status

`TODO`

## Ringkasan

Ganti logo pada landing administrator dengan logo baru dari:

```text
C:\Users\ASUS Vivobook\Downloads\Logo Selanga.png
```

Kemudian desain ulang tampilan:

```text
Frontend/src/views/administrator/LandingView.vue
```

Desain baru harus mengikuti identitas warna logo: biru navy/royal sebagai fondasi, cyan sebagai aksen digital, serta kuning–emas dan sedikit oranye sebagai aksen utama. Pertahankan isi, alur, fungsi, SEO, dan perilaku responsif halaman yang sudah ada kecuali perubahan kecil diperlukan untuk keterbacaan atau konsistensi visual.

Issue ini harus dikerjakan sampai seluruh acceptance criteria selesai. Jika AI menemukan pekerjaan dalam ruang lingkup issue yang belum selesai, lanjutkan langsung tanpa menunggu perintah tambahan.

## Instruksi Khusus untuk AI Pelaksana

1. Baca seluruh issue sebelum mengubah file.
2. Audit kode dan aset yang sudah ada terlebih dahulu. Gunakan kembali composable, komponen, dan pola yang sesuai.
3. Kerjakan secara mandiri dan **jangan terlalu banyak bertanya**. Ambil asumsi wajar dari kode dan konvensi repository.
4. Hanya bertanya jika keputusan menyangkut data produksi, kredensial, perubahan global di luar landing page, atau pilihan bisnis yang tidak dapat disimpulkan dari repository.
5. Jangan berhenti pada sebagian section, placeholder, mockup, TODO, atau rekomendasi. Selesaikan implementasi, pemeriksaan visual, type-check, dan build akhir.
6. Jangan mengubah copy, statistik, tautan, route, atau klaim bisnis hanya untuk menyesuaikan desain. Bila menemukan data yang tampak belum nyata, catat dalam laporan; jangan mengarang pengganti.
7. Jangan menambah dependency UI baru. Vue, Tailwind, CSS scoped, dan dependency yang sudah terpasang mencukupi.
8. Jangan menjalankan `npm run build`, `vite build`, atau build penuh lain selama proses implementasi.
9. Jalankan **build hanya satu kali dan hanya di akhir**, setelah semua edit, format/check, type-check, dan pemeriksaan terarah selesai.
10. Jangan menjalankan build tiga kali atau mengulang build untuk mencoba-coba. Jika build final gagal, baca seluruh error, lakukan satu rangkaian perbaikan akar masalah, lalu hanya ulangi bila benar-benar diperlukan. Catat alasan pengulangan tersebut.
11. Jangan menimpa perubahan pengguna yang tidak terkait. Periksa status Git sebelum dan sesudah pekerjaan.

## Kondisi Saat Issue Dibuat

- Landing administrator berada di `Frontend/src/views/administrator/LandingView.vue` dan berukuran sekitar 1.400 baris.
- Halaman sudah memiliki navbar, mobile menu, hero, statistik, preview dashboard, logo sekolah, fitur, hierarki akses, kontak, tentang, FAQ, CTA, dan footer.
- Perilaku yang sudah ada meliputi navbar saat scroll, mobile menu, FAQ accordion, counter statistik, scroll reveal, dan metadata SEO melalui `useHead`.
- Desain saat ini didominasi Tailwind `blue-*`, `#0f2155`, dan gradient biru pada `.hero-bg`.
- Logo landing saat ini memakai `/logo.png` dan `/logo-blue.png` pada navbar, serta `/logo.png` pada footer.
- Kedua aset lama juga dipakai oleh login dan beberapa sidebar. Karena itu, jangan menimpa aset global tersebut untuk issue ini.
- Logo baru berbentuk persegi, berlatar transparan, dan memiliki detail bunga/pinwheel dengan warna navy, royal blue, cyan, kuning, dan oranye.
- Logo baru cukup detail sehingga ukuran tampil 40 px dapat menghilangkan karakter visualnya. Gunakan ukuran yang tetap proporsional dan terbaca pada desktop maupun mobile.

## Tujuan

Setelah issue selesai:

1. Landing administrator menampilkan logo baru pada navbar dan footer.
2. Logo tersimpan sebagai aset repository, bukan dibaca dari folder Downloads saat runtime.
3. Seluruh landing page memiliki sistem warna konsisten yang berasal dari karakter logo.
4. Biru tetap menjadi warna dominan profesional, sedangkan emas dipakai terukur untuk CTA dan penekanan utama.
5. Semua section terasa sebagai satu desain yang kohesif, bukan kumpulan class warna yang diganti secara acak.
6. Teks memiliki kontras yang baik dan seluruh kontrol interaktif memiliki focus state yang terlihat.
7. Halaman tetap responsif, dapat dinavigasi dengan keyboard, dan tidak mengalami horizontal overflow.
8. Semua perilaku lama yang masih relevan tetap berfungsi.
9. Build frontend berhasil pada satu fase verifikasi final.

## Batas Ruang Lingkup

### Wajib dikerjakan

- `Frontend/src/views/administrator/LandingView.vue`.
- Satu salinan logo baru di lokasi aset frontend yang sesuai.
- Navbar dan footer pada landing administrator.
- Palet, background, typography treatment, kartu, tombol, form, FAQ, CTA, hover, focus, dan responsive layout pada halaman tersebut.
- Penyesuaian metadata `theme-color` agar sesuai warna brand baru.
- Pemeriksaan aksesibilitas dasar dan reduced motion.

### Jangan dikerjakan dalam issue ini

- Jangan mengganti `/logo.png` atau `/logo-blue.png` secara global karena file tersebut dipakai halaman lain.
- Jangan mengubah login administrator, sidebar, landing sekolah, dashboard, atau theme sekolah.
- Jangan membuat favicon atau OG image baru.
- Jangan mengubah backend, API, database, maupun form contact menjadi integrasi baru.
- Jangan mengubah dashboard screenshot kecuali asetnya rusak atau tidak dapat tampil.
- Jangan membuat ulang logo dengan AI, SVG tracing, atau modifikasi bentuk logo.
- Jangan menambahkan dark mode, CMS, analytics, carousel baru, atau fitur spekulatif.

Jika pengguna kemudian menginginkan logo baru berlaku ke seluruh aplikasi, buat issue terpisah agar seluruh konteks background dan ukuran logo dapat diperiksa dengan aman.

## Keputusan Desain yang Harus Diikuti

### Palet dasar

Gunakan warna berikut sebagai titik awal. AI boleh melakukan koreksi kecil untuk kontras, tetapi tidak boleh mengganti arah palet:

```css
--brand-navy: #082d78;
--brand-navy-deep: #051e52;
--brand-blue: #075bcb;
--brand-cyan: #04aeea;
--brand-gold: #ffc928;
--brand-orange: #f59e0b;
--brand-sky-soft: #eff8ff;
--brand-warm-soft: #fffcf5;
--brand-ink: #10213f;
--brand-muted: #5f6f86;
```

Ketentuan penggunaan:

- Navy/deep navy adalah fondasi hero, footer, section gelap, dan teks heading.
- Royal blue adalah warna brand utama untuk link, ikon, dan state interaktif.
- Cyan hanya sebagai aksen digital, glow, garis, atau detail kecil.
- Gold adalah CTA utama dan penanda penting. Pastikan teks di atas gold memakai navy gelap, bukan putih, agar kontras baik.
- Orange hanya mendampingi gold dalam gradient atau aksen kecil; jangan mendominasi halaman.
- Gunakan neutral/soft background agar halaman tidak menjadi terlalu ramai.
- Hindari mengganti setiap elemen biru menjadi kuning. Rasio visual harus tetap profesional dan nyaman dibaca.

### Sumber warna

Definisikan token warna landing satu kali pada `<style scoped>` atau pendekatan sederhana yang sesuai arsitektur sekarang. Gunakan token tersebut untuk nilai brand yang berulang. Tailwind utility tetap boleh digunakan untuk layout, spacing, neutral color, responsive behavior, dan state sederhana.

Jangan membuat file theme global baru hanya untuk satu halaman. Jangan meninggalkan banyak salinan hex brand yang sama di template.

### Tipografi dan bentuk

- Pertahankan font yang sudah digunakan kecuali audit membuktikan font tidak tersedia.
- Heading boleh mempertahankan karakter editorial, tetapi body harus mudah dibaca.
- Gunakan radius dan shadow secara konsisten. Hindari shadow berat pada semua kartu.
- Dekorasi harus berasal dari bentuk aliran kelopak/pinwheel dan pixel digital secara abstrak menggunakan CSS sederhana; jangan menduplikasi logo besar sebagai watermark berulang.
- Pastikan tampilan tetap rapi ketika animasi dimatikan.

## Invariant Perilaku yang Harus Dipertahankan

1. Route `/login` pada tombol masuk tetap sama.
2. Anchor `#beranda`, `#fitur`, `#hubungi`, `#tentang`, dan `#faq` tetap tersedia.
3. Navbar tetap berubah ketika halaman di-scroll.
4. Mobile menu tetap dapat dibuka, ditutup, dan menutup setelah link dipilih.
5. Tombol mobile menu memiliki label aksesibel dan state `aria-expanded` yang benar.
6. FAQ tetap dapat dibuka dan ditutup. Tombol FAQ harus memiliki `aria-expanded` dan hubungan aksesibel dengan panel jawaban.
7. Counter statistik dan scroll reveal tidak boleh rusak.
8. Preview dashboard tetap menggunakan import `superadminDashboard` dan mempunyai alt text yang bermakna.
9. Marquee logo sekolah tetap berjalan dan link tetap berfungsi seperti sebelumnya.
10. Metadata title, description, canonical, Open Graph, dan Twitter tetap ada.
11. Tidak boleh ada horizontal overflow pada viewport mobile umum.
12. Focus indicator keyboard tidak boleh dihilangkan.
13. Animasi harus menghormati `prefers-reduced-motion: reduce`.
14. Jangan memperkenalkan watcher, event listener, atau observer yang tidak dibersihkan.

## Langkah Implementasi

### 1. Audit awal

- Baca seluruh `LandingView.vue`, bukan hanya bagian hero.
- Baca `Frontend/package.json`, `tailwind.config.js`, `LoadingScreen.vue`, dan `useScrollReveal.ts` bila berkaitan.
- Cari seluruh penggunaan `/logo.png` dan `/logo-blue.png` sebelum mengubah aset.
- Periksa status Git dan bedakan perubahan pengguna dari pekerjaan issue.
- Catat struktur section, perilaku interaktif, hard-coded color, dan potensi masalah responsif.
- Jangan menjalankan build pada tahap ini.

### 2. Siapkan aset logo khusus landing

- Salin file sumber `C:\Users\ASUS Vivobook\Downloads\Logo Selanga.png` ke folder aset frontend dengan nama jelas, misalnya:

  ```text
  Frontend/src/assets/images/brand/selanga-logo.png
  ```

- Jangan mengubah file sumber di Downloads.
- Pertahankan transparansi dan rasio aspek logo.
- Jangan mengompres ulang bila tidak diperlukan.
- Import logo dari `<script setup>` agar Vite mengelola aset; jangan menggunakan path absolut Windows di template.
- Gunakan aset yang sama untuk navbar dan footer landing.
- Jangan menimpa `Frontend/public/logo.png` dan `Frontend/public/logo-blue.png`.

### 3. Konsolidasikan identitas warna

- Tambahkan token brand di scoped style.
- Ganti nilai brand lama seperti `#0f2155` dan pemakaian `blue-*` yang memegang identitas halaman dengan token/pola baru.
- Utility neutral seperti gray/white boleh dipertahankan bila sesuai.
- Perbarui `.hero-bg`, dot pattern, glow, glass card, shadow, hover, dan border agar menggunakan palet baru.
- Perbarui `theme-color` dari `#1b45bd` ke navy/royal brand yang dipakai pada browser chrome.

### 4. Redesain navbar dan mobile menu

- Tampilkan logo sekitar 48–56 px di desktop dan 44–48 px di mobile, lalu sesuaikan berdasarkan hasil visual.
- Logo tidak boleh terpotong atau diregangkan.
- Pertahankan nama “Selanga” agar brand tetap terbaca saat detail logo mengecil.
- Pastikan navbar pada hero dan navbar setelah scroll sama-sama memiliki kontras cukup.
- Gunakan gold secara halus untuk CTA atau indikator aktif, bukan untuk semua link.
- Rapikan mobile menu, focus state, `aria-expanded`, dan target sentuh minimal sekitar 44 px.

### 5. Redesain hero

- Gunakan gradient navy ke royal blue sebagai latar utama.
- Gunakan cyan untuk glow/digital accent dan gold untuk CTA utama atau highlight kalimat.
- Pertahankan headline, deskripsi, statistik, tombol, dan preview dashboard.
- Pastikan gold CTA memakai teks navy dengan kontras baik.
- Dekorasi tidak boleh mengganggu teks atau menerima pointer event.
- Pada mobile, statistik boleh menjadi grid 2 kolom bila 4 kolom terlalu sempit.
- Preview dashboard dan floating badge tidak boleh keluar viewport atau menutupi informasi penting.

### 6. Redesain seluruh section isi

Kerjakan semua section berikut, jangan berhenti setelah hero:

- Trusted schools/logo strip.
- Fitur/keunggulan.
- Hierarki akses.
- Hubungi kami dan contact card.
- Tentang Selanga.
- FAQ.
- CTA akhir.
- Footer.

Untuk setiap section:

- Tetapkan satu tujuan visual yang jelas.
- Gunakan pergantian background `white`, sky-soft, atau warm-soft agar ritme halaman terasa.
- Gunakan kartu navy hanya untuk penekanan, bukan seluruh kartu.
- Gunakan cyan dan gold sebagai aksen konsisten pada icon container, badge, progress, atau border.
- Pastikan label form tetap terlihat dan focus ring jelas.
- Pastikan FAQ mempunyai state hover, focus, open, dan closed yang konsisten.
- Footer harus memakai deep navy, logo baru, dan warna teks yang tetap terbaca.

### 7. Periksa responsivitas dan aksesibilitas

Periksa setidaknya kondisi berikut melalui browser/dev server atau inspeksi terarah tanpa melakukan production build:

- Mobile sekitar 360 px.
- Mobile lebar sekitar 390–430 px.
- Tablet sekitar 768 px.
- Desktop sekitar 1280–1440 px.

Pastikan:

- Tidak ada horizontal scrollbar.
- Tidak ada teks, logo, badge, atau tombol yang terpotong.
- Grid berubah secara masuk akal.
- Tombol dan link dapat difokuskan dengan keyboard.
- Alt text logo berbunyi jelas, misalnya `Logo Selanga`.
- Kontras teks normal menargetkan WCAG AA.
- `prefers-reduced-motion` mematikan atau meminimalkan animasi dekoratif dan scroll reveal tanpa menyembunyikan konten.

### 8. Bersihkan implementasi

- Hapus class atau CSS lama yang tidak lagi digunakan.
- Jangan melakukan refactor komponen besar yang tidak diperlukan.
- Jangan memecah setiap section menjadi komponen baru hanya untuk mengurangi panjang file. Ekstraksi hanya dilakukan bila benar-benar memperjelas kepemilikan dan dipakai ulang.
- Pastikan tidak ada path Downloads, warna brand lama yang terlewat tanpa alasan, TODO, debug log, atau aset duplikat.
- Periksa diff akhir sebelum verifikasi.

## Urutan Verifikasi Hemat Waktu dan Token

Ikuti urutan ini. **Production build hanya boleh dilakukan pada langkah terakhir.**

1. Periksa diff dan file yang berubah:

   ```powershell
   git diff -- Frontend/src/views/administrator/LandingView.vue Frontend/src/assets/images/brand
   ```

2. Jalankan format hanya pada file Vue yang berubah, bukan seluruh repository:

   ```powershell
   npx prettier --write src/views/administrator/LandingView.vue
   ```

3. Jalankan pemeriksaan format terarah bila diperlukan. Ini bukan build.

4. Jalankan type-check satu kali setelah implementasi stabil:

   ```powershell
   npm run type-check
   ```

5. Lakukan pemeriksaan visual/responsive melalui dev server bila lingkungan mendukung. Menjalankan dev server bukan pengganti build final dan jangan meninggalkan prosesnya berjalan.

6. Setelah seluruh edit dan pemeriksaan selesai, jalankan **tepat satu production build**:

   ```powershell
   npm run build
   ```

7. Jangan menjalankan `npm run build-only` setelah `npm run build`, karena keduanya menjalankan Vite build yang sama.

8. Jika build final gagal, jangan langsung mengulang. Kumpulkan seluruh error, perbaiki akar masalah sekaligus, jalankan pemeriksaan terarah yang relevan, lalu ulangi build hanya bila diperlukan untuk membuktikan hasil akhir. Laporan harus menyebutkan jumlah build dan alasan setiap pengulangan.

Semua perintah frontend dijalankan dari folder:

```text
D:\PROJECT\Selanga\Frontend
```

## Acceptance Criteria

- [ ] Logo baru disalin ke aset frontend dengan nama dan lokasi yang jelas.
- [ ] Transparansi dan rasio logo tetap terjaga.
- [ ] Landing administrator mengimpor logo melalui source code/Vite.
- [ ] Navbar dan footer landing menggunakan logo baru.
- [ ] `/logo.png` dan `/logo-blue.png` global tidak ditimpa.
- [ ] Login, sidebar, landing sekolah, dan halaman lain tidak berubah.
- [ ] Palet navy, royal blue, cyan, gold, dan orange diterapkan secara konsisten.
- [ ] Token warna brand mempunyai satu sumber yang jelas.
- [ ] Hero, seluruh section isi, CTA, dan footer telah didesain ulang; tidak hanya hero/navbar.
- [ ] Gold dipakai terukur dan teks pada background gold mempunyai kontras baik.
- [ ] Konten, statistik, link, route, dan klaim bisnis tetap sama kecuali koreksi teknis yang terdokumentasi.
- [ ] Navbar scroll state tetap bekerja.
- [ ] Mobile menu tetap bekerja dan mempunyai `aria-expanded` yang benar.
- [ ] FAQ tetap bekerja dan mempunyai state aksesibel.
- [ ] Counter, scroll reveal, marquee, dan preview dashboard tetap bekerja.
- [ ] Focus state keyboard terlihat pada link, tombol, input, dan FAQ.
- [ ] Animasi menghormati `prefers-reduced-motion` tanpa membuat konten tersembunyi.
- [ ] Tidak ada horizontal overflow pada mobile.
- [ ] Layout layak pada lebar 360, 390–430, 768, dan 1280–1440 px.
- [ ] Metadata SEO lama tetap ada dan `theme-color` sesuai brand baru.
- [ ] Tidak ada dependency baru, TODO, debug log, path absolut Downloads, atau perubahan backend.
- [ ] Type-check lulus.
- [ ] Production build dilakukan hanya pada fase akhir dan tidak dijalankan berulang tanpa perbaikan nyata.
- [ ] Production build frontend berhasil.
- [ ] AI memberikan laporan penyelesaian berbasis bukti.

## Laporan Penyelesaian yang Wajib Ditulis AI

Saat selesai, laporkan secara singkat dan konkret:

1. File yang dibuat dan diubah.
2. Cara logo baru diintegrasikan tanpa memengaruhi halaman lain.
3. Token warna dan arah desain akhir.
4. Pemeriksaan responsive/accessibility yang dilakukan.
5. Hasil type-check.
6. Perintah build final, jumlah build yang dijalankan, dan hasilnya.
7. Risiko atau pekerjaan tersisa yang benar-benar material.

Jangan menyatakan issue selesai jika masih ada acceptance criteria yang belum terpenuhi. Jika pekerjaan masih dapat dilanjutkan dalam ruang lingkup issue, lanjutkan langsung tanpa meminta pengguna mengulangi perintah.
