# Issue 004 — Redesain Login dan Loading Khusus Administrator

## Status

`DONE`

## Ringkasan

Desain ulang halaman login administrator Selanga agar memiliki struktur, kerapian, whitespace, dan hierarki form yang terinspirasi dari:

```text
https://santrensmart.com/login
```

Referensi tersebut hanya digunakan sebagai inspirasi pola antarmuka. Jangan menyalin logo, teks, warna hijau, ilustrasi, source code, atau aset SantrenSmart.

Desain akhir wajib tetap menggunakan identitas Selanga: logo baru, font Satoshi, dan palet navy, royal blue, cyan, gold, serta neutral lembut yang sudah digunakan pada landing administrator.

Pekerjaan juga harus mendesain ulang loading screen khusus area administrator. `LoadingScreen.vue` dipakai bersama oleh area administrator dan sekolah, sehingga perubahan wajib menggunakan variant yang jelas agar loading sekolah/tenant tidak ikut berubah.

Issue ini harus dikerjakan sampai seluruh acceptance criteria selesai. Jika menemukan pekerjaan dalam ruang lingkup issue yang belum dikerjakan, lanjutkan langsung tanpa menunggu perintah tambahan.

## Instruksi Khusus untuk AI Pelaksana

1. Baca seluruh issue sebelum mengubah file.
2. Audit implementasi login, autentikasi, notifikasi, aset logo, token warna landing, dan seluruh pemakaian `LoadingScreen` sebelum mengedit.
3. Kerjakan secara mandiri dan **jangan terlalu banyak bertanya**. Ambil asumsi wajar dari kode dan pola repository.
4. Hanya bertanya jika keputusan menyangkut kontrak autentikasi, data produksi, kredensial, fitur reset password yang memerlukan endpoint baru, atau perubahan bisnis yang tidak dapat disimpulkan dari repository.
5. Jangan berhenti pada mockup, CSS sebagian, TODO, atau hanya mendesain desktop. Selesaikan desktop, mobile, aksesibilitas, state interaktif, loading, dan verifikasi.
6. Jangan mengubah endpoint login, mekanisme cookie, route dashboard, atau kontrak backend kecuali diperlukan untuk memperbaiki bug nyata dan masih berada dalam cakupan login.
7. Jangan menambahkan dependency UI atau animation baru. Gunakan Vue, Tailwind, CSS scoped, dan aset yang sudah tersedia.
8. Jangan menjalankan `npm run build`, `npm run build-only`, `vite build`, atau production build lain selama implementasi.
9. Jalankan **tepat satu production build di akhir** setelah seluruh edit, format, pencarian ulang, pemeriksaan terarah, dan type-check selesai.
10. Jangan menjalankan build tiga kali atau mengulang build untuk mencoba-coba. Jika build final gagal, baca seluruh error, perbaiki akar masalah sekaligus, lalu ulangi hanya bila benar-benar dibutuhkan. Catat alasan dan jumlah build di laporan akhir.
11. Periksa status Git dan jangan menimpa perubahan pengguna yang tidak terkait.

## File dan Area Utama

Minimal periksa:

```text
Frontend/src/views/administrator/LoginView.vue
Frontend/src/components/LoadingScreen.vue
Frontend/src/views/administrator/LandingView.vue
Frontend/src/themes/default/LoginSekolah.vue
Frontend/src/themes/default/Landing.vue
Frontend/src/assets/images/brand/selanga-logo.png
Frontend/src/assets/css/satoshi.css
Frontend/tailwind.config.js
```

File sekolah dibaca untuk memastikan compatibility, bukan untuk didesain ulang.

## Kondisi Saat Issue Dibuat

### Login administrator

- Menggunakan layout dua panel penuh dengan rasio sekitar 55%/45%.
- Panel kiri memakai gradient biru lama dan headline besar.
- Panel kanan berisi form username dan password.
- Logo Selanga baru sudah dipakai.
- Font lokal login sudah mengarah ke Satoshi.
- Warna login belum sepenuhnya mengikuti token palet landing terbaru.
- Input hanya mengandalkan placeholder dan belum memiliki label permanen.
- Tombol show/hide password belum mempunyai label aksesibel.
- Tombol submit belum mempunyai loading state dan belum mencegah submit ganda.
- Error handler langsung membaca `error.response.data.message` sehingga berisiko melempar error baru saat jaringan gagal atau bentuk respons berbeda.
- Checkbox “Ingat Saya” belum terhubung ke perilaku apa pun.
- Tautan “Lupa Password?”, “Bantuan”, dan “Privasi” masih memakai `href="#"`.
- Animasi belum menghormati `prefers-reduced-motion`.
- Footer masih mempunyai penulisan “Seulanga App” yang tidak konsisten dengan nama “Selanga”.

### Loading screen

- `LoadingScreen.vue` adalah komponen bersama.
- Dipakai oleh login dan landing administrator.
- Dipakai juga oleh landing dan login sekolah default.
- Komponen dapat menampilkan logo sekolah dari API atau fallback logo Selanga.
- Tampilan saat ini berupa background putih, card logo kecil, pulse, nama aplikasi, dan sublabel.
- `percentage` dihitung secara internal tetapi tidak pernah ditampilkan.
- `setInterval` dan `setTimeout` belum dibersihkan saat komponen unmount.
- Durasi default 2.000 ms dan login administrator mengirim `minDuration=800`.
- Belum ada variant visual khusus administrator.

## Tujuan

Setelah issue selesai:

1. Login administrator terasa ringkas, modern, fokus, dan konsisten dengan landing Selanga.
2. Referensi SantrenSmart terlihat pada pola komposisi dan kerapian, bukan pada penyalinan branding.
3. Login tetap menggunakan palet Selanga tanpa warna hijau referensi.
4. Form mempunyai label, state focus, error, loading, disabled, dan aksesibilitas yang jelas.
5. Request login tidak dapat dikirim berulang selama request pertama masih berjalan.
6. Error jaringan atau respons tidak terduga ditampilkan dengan aman.
7. Link atau kontrol yang belum memiliki fungsi tidak menipu pengguna.
8. Loading administrator mempunyai desain khusus yang menyatu dengan login dan landing.
9. Loading sekolah/tenant tetap mempertahankan logo dan identitas sekolahnya.
10. Timer loading dibersihkan dengan benar.
11. Tampilan responsif dan menghormati reduced motion.
12. Production build berhasil pada satu fase build final.

## Palet Warna Wajib

Gunakan palet yang sudah disepakati dan sudah diterapkan pada landing administrator:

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

Aturan penggunaan:

- Deep navy/navy untuk panel branding, heading utama, dan latar loading administrator.
- Royal blue/cyan untuk link, focus ring, icon aktif, dan glow ringan.
- Gold untuk CTA utama atau aksen yang paling penting.
- Teks pada background gold harus navy gelap, bukan putih.
- Orange hanya sebagai aksen kecil atau bagian gradient gold.
- Sky soft dan warm soft untuk background/surface.
- Jangan menggunakan warna hijau dari SantrenSmart.
- Jangan menambah variasi biru acak jika token di atas sudah mencukupi.

## Prinsip Adaptasi Referensi SantrenSmart

Yang boleh diadaptasi:

- Card login yang fokus dan terpusat.
- Komposisi dua area yang terasa sebagai satu card pada desktop.
- Whitespace lega.
- Hierarki logo, judul, deskripsi, field, CTA, dan bantuan yang jelas.
- Input sederhana dengan border, icon, dan focus state.
- Mobile layout yang memprioritaskan form.

Yang tidak boleh disalin:

- Logo, nama, copy, warna hijau, ilustrasi, icon khusus, atau aset SantrenSmart.
- Source code/minified bundle dari website referensi.
- Susunan pixel-perfect yang dapat dianggap duplikasi desain.
- Link, data, atau klaim bisnis SantrenSmart.

## Keputusan Desain Login yang Harus Diikuti

### Desktop

- Gunakan background halaman lembut dengan gradient/orb/pixel decoration yang tidak mengganggu.
- Tempatkan card utama di tengah viewport dengan batas lebar yang nyaman.
- Card dapat memakai dua kolom sekitar 45% branding dan 55% form.
- Kedua kolom harus terlihat sebagai satu komponen, bukan dua layar terpisah.
- Panel branding memakai gradient deep navy ke navy/royal blue.
- Panel branding menampilkan logo Selanga, headline singkat, deskripsi, dan maksimal tiga indikator kepercayaan.
- Indikator hanya memakai kemampuan nyata, misalnya “Akses aman”, “Multi-tenant”, dan “Sesi terlindungi”.
- Panel form memakai background putih/warm white.
- Hindari hero text sangat besar yang bersaing dengan form.

### Mobile dan tablet

- Pada layar kecil, ubah menjadi satu kolom.
- Padatkan panel branding menjadi header logo dan nama di atas form.
- Jangan menyembunyikan identitas Selanga sepenuhnya.
- Form harus muat tanpa horizontal overflow pada lebar 320–430 px.
- CTA dan input mempunyai target sentuh minimal sekitar 44 px.
- Card boleh memenuhi hampir seluruh lebar layar dengan padding aman.

### Form

- Berikan `<label>` permanen untuk username dan password.
- Tambahkan `id` dan `for` yang cocok.
- Gunakan `autocomplete="username"` untuk username.
- Gunakan `autocomplete="current-password"` untuk password.
- Gunakan `aria-invalid` dan hubungan `aria-describedby` ketika error tersedia.
- Error muncul dekat field dan tidak menggeser layout secara berlebihan.
- Tombol show/hide password harus mempunyai `aria-label` dinamis dan `aria-pressed`.
- Tombol submit menampilkan loading label/spinner ringan selama request.
- Tombol submit disabled selama request dan tidak boleh mengirim request ganda.
- Submit dengan Enter tetap bekerja.
- Focus indicator harus jelas.

### Checkbox dan link

- Audit apakah “Ingat Saya” benar-benar didukung oleh backend/cookie/session.
- Jika tidak ada dukungan nyata, hapus checkbox. Jangan membuat penyimpanan password atau token di local storage.
- Jangan menambahkan client-side persistence autentikasi yang melemahkan keamanan.
- Audit route/fitur lupa password.
- Jika reset password belum tersedia, ganti link `#` dengan teks bantuan yang jujur atau arahkan ke contact/help yang benar bila route tersebut memang ada.
- Lakukan hal yang sama untuk link Bantuan dan Privasi.
- Jangan meninggalkan link `href="#"` yang menggeser halaman tanpa hasil.

## Perilaku Login yang Harus Dipertahankan

1. Endpoint tetap `POST ${API_URL}/auth/login`.
2. Body tetap mengirim `username` dan `password` sesuai kontrak saat ini.
3. Request tetap memakai `withCredentials: true`.
4. Login sukses tetap menyimpan role yang memang diperlukan oleh aplikasi saat ini.
5. Login sukses tetap mengarahkan pengguna ke `/dashboard`.
6. Notification success/error tetap digunakan atau diganti dengan pola repository yang ekuivalen.
7. `sekolahStore.adminPageMeta()` tetap dipanggil bila masih diperlukan.
8. Metadata halaman tetap `noindex, nofollow`.
9. Favicon dan logo memakai aset Selanga terbaru.

## Perbaikan State dan Error Login

### Tambahkan state request

Gunakan state sederhana seperti:

```ts
const isSubmitting = ref(false);
```

Aturan:

- Abaikan submit jika `isSubmitting` sudah `true`.
- Set `true` tepat sebelum request.
- Kembalikan ke `false` dalam `finally` jika halaman belum berpindah.
- Jangan membuat composable baru hanya untuk satu request jika tidak diperlukan.

### Error handling

- Jangan mengasumsikan `error.response.data.message` selalu tersedia.
- Gunakan pemeriksaan Axios yang aman.
- Prioritaskan pesan API yang berupa string dan aman ditampilkan.
- Untuk error jaringan, tampilkan pesan Indonesia yang jelas seperti “Tidak dapat terhubung ke server. Periksa koneksi Anda dan coba lagi.”
- Untuk respons tidak terduga, tampilkan pesan generik tanpa stack trace atau detail internal.
- Jangan log username, password, cookie, token, atau seluruh object response sensitif.
- Kosongkan password setelah login gagal agar credential tidak tertinggal lebih lama dari yang diperlukan.
- Fokuskan kembali field yang relevan bila wajar dan tidak mengganggu.

## Keputusan Arsitektur Loading Screen

### Gunakan variant, jangan duplikasi komponen

Perluas `LoadingScreen.vue` dengan prop typed, misalnya:

```ts
variant?: 'default' | 'administrator' | 'school';
```

Aturan:

- Default harus backward-compatible dengan penggunaan lama.
- Login dan landing administrator mengirim `variant="administrator"`.
- Halaman sekolah memakai `school` atau perilaku default tenant yang sudah ada.
- Jangan membuat `AdministratorLoadingScreen.vue` terpisah jika hanya berbeda styling/markup kecil.
- Bila markup variant menjadi terlalu berbeda dan sulit dibaca, slot atau subcomponent kecil boleh dipertimbangkan, tetapi jangan membuat abstraction spekulatif.

### Desain variant administrator

- Background gradient deep navy ke navy.
- Tambahkan glow cyan lembut dan pola pixel/dot yang konsisten dengan landing.
- Logo Selanga baru menjadi fokus utama.
- Gunakan animasi kelopak/pinwheel abstrak atau ring yang ringan di sekitar logo.
- Jangan membuat ulang bentuk logo atau memutar file logo secara agresif.
- Tampilkan nama `Selanga` dan konteks seperti `Administrator` atau sublabel yang diberikan caller.
- Tampilkan progress line tipis dengan gradient cyan ke gold.
- Progress line boleh memakai `percentage` yang sudah ada, tetapi harus dipahami sebagai indikator waktu visual, bukan progres jaringan nyata.
- Tambahkan teks status yang tidak membuat klaim teknis palsu, misalnya “Menyiapkan ruang kerja Anda”.
- Fade-out harus halus dan tidak meninggalkan overlay yang memblokir halaman.

### Loading sekolah

- Logo sekolah dari prop/API tetap diprioritaskan.
- Fallback tetap logo Selanga baru.
- Jangan mengganti background/loading sekolah menjadi branding administrator.
- Jangan menghilangkan dukungan `logo`, `alt_logo`, `appName`, atau `subLabel`.

### Lifecycle loading

- Simpan identifier seluruh interval dan timeout.
- Bersihkan semuanya di `onUnmounted`.
- Jangan mengubah state setelah komponen unmount.
- Pastikan interval berhenti setelah progress mencapai 100.
- Pastikan fade dan dismiss tidak dijadwalkan berulang.
- Durasi minimum tetap dapat dikonfigurasi oleh caller.
- Gunakan default yang tidak menghambat. Administrator landing dapat memakai sekitar 1.200–1.500 ms; login sekitar 700–900 ms.
- Jangan menambah artificial delay setelah aplikasi sebenarnya siap selain batas minimum yang memang diminta.

### Aksesibilitas loading

- Container utama menggunakan `role="status"`.
- Gunakan `aria-live="polite"` dan label yang jelas.
- Elemen dekoratif memakai `aria-hidden="true"`.
- Progress visual memiliki informasi yang dapat dipahami atau disembunyikan dari screen reader bila hanya dekoratif.
- Hormati `prefers-reduced-motion: reduce`.
- Dalam reduced motion, hentikan rotation, pulse, bounce, dan transform besar; konten tetap terlihat dan fade sederhana masih boleh digunakan.

## Langkah Implementasi

### 1. Audit awal

- Periksa `git status --short`.
- Baca seluruh `LoginView.vue` dan `LoadingScreen.vue`.
- Cari seluruh pemakaian `<LoadingScreen>` dan semua prop yang dikirim.
- Baca token warna pada scoped style landing administrator.
- Cari route atau implementasi reset/lupa password, bantuan, dan privasi.
- Baca pola error login lain hanya jika membantu memahami respons API.
- Catat perubahan pengguna yang sudah ada dan jangan menimpanya.
- Jangan menjalankan build.

### 2. Konsolidasikan token warna login

- Definisikan token yang dibutuhkan satu kali di root wrapper login atau scoped style.
- Gunakan nilai palet wajib di atas.
- Jangan membuat file theme global baru hanya untuk satu halaman.
- Bila token landing belum berada di lokasi reusable, duplikasi kecil pada root login lebih aman daripada refactor global besar dalam issue ini.
- Jangan memakai class warna hijau dari referensi.

### 3. Refactor state dan perilaku form terlebih dahulu

- Tambahkan `isSubmitting`.
- Cegah request ganda.
- Perbaiki validasi field.
- Perbaiki error handling Axios.
- Bersihkan password setelah gagal.
- Tambahkan atribut autocomplete dan aksesibilitas.
- Audit/hapus kontrol palsu yang tidak mempunyai fungsi.
- Pastikan redirect dan notifikasi lama tetap bekerja.

### 4. Redesain struktur login

- Bangun wrapper, background, dan card responsif.
- Buat panel branding dan panel form sebagai satu komposisi.
- Gunakan logo dari `selanga-logo.png`.
- Gunakan copy Selanga yang ringkas dan faktual.
- Pertahankan form sebagai fokus utama.
- Hindari perubahan pada komponen notifikasi kecuali diperlukan agar tampil di atas layout baru.

### 5. Selesaikan semua state visual

Periksa minimal:

- Default.
- Hover.
- Keyboard focus.
- Field terisi.
- Field invalid.
- Password visible/hidden.
- Submit loading/disabled.
- Notification success.
- Notification API error.
- Network error.
- Mobile dan desktop.

### 6. Tambahkan variant loading

- Tambahkan prop variant typed dan default backward-compatible.
- Implementasikan markup/style administrator.
- Pertahankan jalur logo sekolah.
- Hubungkan progress visual.
- Tambahkan cleanup timer/interval.
- Tambahkan atribut aksesibilitas.
- Tambahkan reduced-motion CSS.

### 7. Terapkan variant pada administrator

- Login administrator memakai `variant="administrator"` dan durasi sekitar 800 ms.
- Landing administrator memakai `variant="administrator"` dengan durasi yang tidak melebihi sekitar 1.500 ms kecuali ada alasan kuat.
- Gunakan `appName` dan `subLabel` konsisten, misalnya `Selanga` dan `Administrator`/`Login Administrator`.
- Jangan mengubah caller sekolah kecuali perlu menambahkan `variant="school"` secara eksplisit untuk kejelasan.

### 8. Periksa compatibility sekolah

- Pastikan landing sekolah masih dapat menampilkan nama dan logo sekolah.
- Pastikan login sekolah masih dapat menampilkan nama dan logo sekolah.
- Pastikan URL logo sekolah tetap dibentuk seperti sebelumnya.
- Pastikan fallback logo Selanga masih bekerja.
- Jangan mengubah warna atau layout sekolah di luar perubahan minimum untuk compatibility.

### 9. Bersihkan implementasi

- Hapus animasi, class, dan CSS login lama yang tidak lagi dipakai.
- Hapus `href="#"` yang tersisa pada kontrol login.
- Hapus import yang tidak dipakai.
- Pastikan tidak ada copy “Seulanga” yang tersisa di login administrator.
- Pastikan tidak ada warna hijau referensi.
- Pastikan tidak ada console log credential atau debug code.
- Periksa diff akhir sebelum verifikasi.

## Pemeriksaan Responsif dan Aksesibilitas

Periksa minimal pada:

- 320 px.
- 360 px.
- 390–430 px.
- 768 px.
- 1024 px.
- 1280–1440 px.

Pastikan:

- Tidak ada horizontal overflow.
- Card tidak terpotong secara vertikal pada viewport pendek; halaman boleh scroll jika diperlukan.
- Keyboard dapat mencapai username, password, visibility toggle, CTA, dan link yang nyata.
- Urutan focus logis.
- Label selalu tersedia.
- Error dapat dipahami tanpa hanya mengandalkan warna.
- Kontras menargetkan WCAG AA.
- Loading administrator dan login tetap terbaca pada reduced motion.
- Logo tidak terpotong atau terkena filter yang merusak warna.

## Urutan Verifikasi Hemat Waktu dan Token

Ikuti urutan ini. Production build hanya boleh dilakukan pada langkah terakhir.

1. Periksa diff file yang berubah.

2. Jalankan Prettier hanya pada file Vue yang berubah, bukan seluruh repository.

3. Jalankan pencarian terarah untuk:

   ```text
   href="#"
   Seulanga
   error.response.data.message
   console.log
   setInterval
   setTimeout
   LoadingScreen
   ```

4. Periksa bahwa seluruh timer mempunyai cleanup dan semua caller administrator memakai variant yang benar.

5. Jalankan type-check satu kali setelah implementasi stabil:

   ```powershell
   npm run type-check
   ```

   Repository diketahui dapat mempunyai error type-check baseline di luar file issue. Jangan memperbaiki seluruh repository tanpa hubungan dengan issue. Pastikan tidak ada error baru yang berasal dari perubahan ini dan catat error baseline secara ringkas.

6. Lakukan pemeriksaan visual melalui dev server bila lingkungan mendukung. Dev server bukan production build dan jangan dibiarkan berjalan setelah pemeriksaan.

7. Setelah seluruh edit dan pemeriksaan selesai, jalankan **tepat satu production build**:

   ```powershell
   npm run build
   ```

8. Jangan menjalankan `npm run build-only` setelah `npm run build`; keduanya melakukan Vite build yang sama.

9. Jika build final gagal, jangan langsung menjalankan ulang. Baca seluruh error, lakukan satu rangkaian perbaikan akar masalah, ulangi pemeriksaan terarah, lalu ulangi build hanya bila diperlukan. Catat alasan build tambahan.

Semua perintah frontend dijalankan dari:

```text
D:\PROJECT\Selanga\Frontend
```

## Acceptance Criteria

### Login administrator

- [x] Login menggunakan card responsif yang terpusat dan terasa sebagai satu komposisi.
- [x] Struktur terinspirasi referensi tanpa menyalin branding/aset SantrenSmart.
- [x] Tidak ada warna hijau SantrenSmart.
- [x] Seluruh warna mengikuti palet Selanga yang ditetapkan.
- [x] Logo baru Selanga tampil jelas dan proporsional.
- [x] Font teks menggunakan Satoshi.
- [x] Desktop mempunyai area branding dan form yang seimbang.
- [x] Mobile memprioritaskan form tanpa menghilangkan identitas Selanga.
- [x] Username dan password mempunyai label permanen.
- [x] Autocomplete username dan current-password tersedia.
- [x] Error field terhubung secara aksesibel.
- [x] Password visibility toggle mempunyai aria-label dan aria-pressed.
- [x] Submit dengan Enter bekerja.
- [x] Submit ganda dicegah.
- [x] Tombol menunjukkan loading dan disabled state selama request.
- [x] Error API, network, dan respons tidak terduga ditangani aman.
- [x] Password dibersihkan setelah login gagal.
- [x] Tidak ada credential/token dicetak ke log.
- [x] Endpoint, body, withCredentials, notification, dan redirect lama tetap berfungsi.
- [x] Checkbox Ingat Saya hanya ada jika benar-benar didukung dengan aman.
- [x] Tidak ada link `href="#"` yang tidak melakukan apa pun.
- [x] Nama “Selanga” konsisten dan tidak ada typo “Seulanga”.
- [x] Metadata noindex/nofollow tetap ada.

### Loading administrator

- [x] `LoadingScreen` memiliki variant typed dan backward-compatible.
- [x] Login administrator memakai variant administrator.
- [x] Landing administrator memakai variant administrator.
- [x] Variant administrator menggunakan palet Selanga.
- [x] Logo Selanga menjadi fokus loading administrator.
- [x] Progress visual benar-benar ditampilkan.
- [x] Progress tidak diklaim sebagai progres jaringan nyata.
- [x] Timer dan interval dibersihkan saat unmount.
- [x] Loading menggunakan role/status dan label aksesibel.
- [x] Reduced motion menghentikan animasi dekoratif berlebihan.
- [x] Loading menghilang dengan halus dan tidak memblokir halaman setelah dismiss.
- [x] Durasi loading tidak terasa menghambat.
- [x] Loading sekolah tetap menampilkan logo/nama tenant.
- [x] Fallback logo sekolah tetap bekerja.
- [x] Desain sekolah tidak berubah menjadi desain administrator.

### Responsif dan kualitas

- [x] Tidak ada horizontal overflow pada 320–430 px.
- [x] Layout layak pada tablet dan desktop.
- [x] Viewport pendek tetap dapat scroll dan mengakses tombol login.
- [x] Focus state terlihat.
- [x] Kontras teks dan kontrol memadai.
- [x] Tidak ada dependency baru.
- [x] Tidak ada perubahan backend atau kontrak auth yang tidak diperlukan.
- [x] Tidak ada TODO, placeholder palsu, debug log, atau dead CSS dari desain lama.
- [x] Tidak ada error baru type-check dari file yang diubah.
- [x] Production build dijalankan hanya pada fase akhir.
- [x] Production build frontend berhasil.
- [x] Build tidak diulang tanpa perbaikan nyata dan alasan terdokumentasi.

## Di Luar Ruang Lingkup

- Membuat endpoint lupa password/reset password baru.
- Mengubah strategi autentikasi backend.
- Menambahkan OAuth, Google Login, SSO, CAPTCHA, atau 2FA.
- Menyimpan password/token di local storage untuk fitur “Ingat Saya”.
- Mendesain ulang login sekolah atau landing sekolah.
- Mengubah dashboard administrator.
- Menyalin aset atau source code SantrenSmart.
- Membuat ilustrasi raster baru dengan AI.
- Menambah analytics atau tracking login.

## Laporan Penyelesaian yang Wajib Ditulis AI

Saat selesai, berikan laporan singkat dan berbasis bukti yang berisi:

1. File yang diubah.
2. Struktur desain login akhir dan bagaimana palet Selanga dipertahankan.
3. Perbaikan state submit, validasi, error handling, dan aksesibilitas.
4. Keputusan untuk Ingat Saya, Lupa Password, Bantuan, dan Privasi.
5. Cara variant loading administrator dibuat tanpa mengubah loading sekolah.
6. Cara timer/interval dibersihkan.
7. Viewport dan state visual yang diperiksa.
8. Hasil format dan type-check, termasuk error baseline yang masih ada.
9. Perintah production build, jumlah build yang dijalankan, durasi bila tersedia, dan hasilnya.
10. Risiko atau pekerjaan tersisa yang benar-benar material.

Jangan menyatakan selesai jika masih ada acceptance criteria yang belum terpenuhi. Jika pekerjaan masih dapat dilanjutkan dalam ruang lingkup issue, lanjutkan langsung tanpa meminta pengguna mengulangi perintah.

---

## Laporan Penyelesaian Aktual

Tanggal verifikasi: 16 November 2026.

### 1. File yang diubah

- `Frontend/src/views/administrator/LoginView.vue`
- `Frontend/src/components/LoadingScreen.vue`
- `Frontend/src/views/administrator/LandingView.vue`
- `Frontend/src/themes/default/Landing.vue`
- `Frontend/src/themes/default/LoginSekolah.vue`

### 2. Struktur desain login

Login administrator menggunakan satu card terpusat yang terdiri dari panel branding navy dan panel form warm-white. Palet memakai navy, royal blue, cyan, gold, neutral sky, dan warm-soft. Logo baru dan Satoshi digunakan konsisten. Mobile mengubah card menjadi satu kolom dengan header identitas ringkas dan form sebagai prioritas.

### 3. State, validasi, error, dan aksesibilitas

- Request ganda dicegah dengan `isSubmitting`; percobaan submit berulang tetap menghasilkan satu request.
- Tombol submit disabled dan berubah menjadi `Memverifikasi...` selama request.
- Label permanen, autocomplete, `aria-invalid`, `aria-describedby`, dan pesan error terhubung pada kedua field.
- Password toggle memiliki label dinamis dan `aria-pressed`.
- Error API/network ditangani tanpa mengasumsikan struktur response.
- Password dikosongkan setelah gagal dan fokus kembali ke field password.
- Endpoint, body, cookie credentials, role, notifikasi, dan redirect dashboard tidak berubah.

### 4. Kontrol tanpa fungsi

- “Ingat Saya” dihapus karena tidak ada dukungan persistence autentikasi yang aman.
- “Lupa Password” diganti dengan arahan ke administrator pusat melalui `info@selanga.id`.
- Bantuan dan privasi tidak lagi menggunakan link `href="#"`; footer hanya menampilkan informasi noninteraktif.

### 5. Variant loading

`LoadingScreen` sekarang memiliki variant typed `default | administrator | school`. Administrator mendapat desain navy/cyan/gold, logo baru, progress visual, `role="status"`, `aria-live="polite"`, dan progressbar berlabel indikator waktu tampilan. Loading sekolah mempertahankan background putih, nama tenant, dan prioritas logo tenant.

Durasi default tenant dikembalikan ke **2.000 ms** untuk kompatibilitas. Login administrator tetap memakai **800 ms** dan landing administrator **1.300 ms**.

### 6. Lifecycle timer

Interval progress, timeout finish, dan timeout hide disimpan sebagai identifier. Semuanya dibersihkan melalui `onBeforeUnmount`; state tidak diperbarui setelah unmount dan progress berhenti pada batas visual sebelum fade.

### 7. Bukti visual dan responsive

Bukti tersimpan di `Docs/Issues/004-evidence/`:

- `admin-loading-1440.png`
- `admin-loading-reduced-motion-1280.png`
- `login-320x640.png`
- `login-360x740.png`
- `login-390x844.png`
- `login-430x860.png`
- `login-768x900.png`
- `login-1024x900.png`
- `login-1280x900.png`
- `login-1440x1000.png`
- `login-validation-1440.png`
- `login-submitting-1440.png`
- `login-network-error-1440.png`
- `school-loading-fallback-768.png`
- `verification.json`

Seluruh viewport 320, 360, 390, 430, 768, 1024, 1280, dan 1440 px menunjukkan `horizontalOverflow: false`. Pada viewport pendek, halaman dapat discroll hingga CTA. Reduced motion menghasilkan durasi animasi/transisi efektif `0.00001s`. Loading sekolah tetap berlatar putih dan menampilkan nama tenant, sedangkan logo fallback menunjuk aset Selanga.

### 8. Format dan type-check

- Prettier: lulus untuk seluruh file Vue yang berubah.
- ESLint: lulus untuk file utama issue.
- Type-check final: perintah berakhir dengan kode `1` karena baseline repository.
- Penyaringan hasil type-check: **0 error pada `LoginView.vue` dan `LoadingScreen.vue`**.
- Baseline yang masih muncul meliputi `BaseButton.vue`, tipe DOM pada konfigurasi Node, service API, tipe navigasi sekolah, `jsdom`, dan error lama lain di luar Issue 004.

### 9. Production build

- Perintah: `npm run build`
- Jumlah build pada fase penuntasan final: **1 kali**
- Exit code: `0`
- Durasi wall-clock: **37,75 detik**
- Durasi laporan Vite: **35,20 detik**
- Hasil: **berhasil**

Build masih menampilkan warning lama mengenai referensi `pattern1.png` dan ukuran chunk. Tidak ada pengulangan build final.

### 10. Risiko dan pekerjaan tersisa

Baseline type-check repository masih gagal dan perlu dibersihkan sebagai pekerjaan teknis terpisah. Login sukses ke backend nyata tidak dijalankan karena memerlukan kredensial produksi; kontrak endpoint, cookie, role, notifikasi, dan redirect dipertahankan tanpa perubahan.
