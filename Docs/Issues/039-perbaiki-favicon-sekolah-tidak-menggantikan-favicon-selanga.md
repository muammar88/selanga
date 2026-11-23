# Issue 039 - Perbaiki Favicon Sekolah yang Tidak Menggantikan Favicon Selanga

## Status dan tujuan

- Status: `SELESAI`.
- Prioritas: `MEDIUM`.
- Tanggal: 23 November 2026.
- Cakupan: branding dan metadata head frontend web untuk halaman sekolah.
- Referensi: Issue 003, Issue 005, screenshot tab
  `Dashboard Area || SMAN 9 ABDYA`, serta temuan source saat issue disusun.

Favicon pada tab dashboard sekolah masih menampilkan favicon default Selanga,
bukan icon sekolah yang tersimpan. Tujuan issue ini adalah memastikan seluruh
halaman sekolah memakai satu sumber favicon yang reaktif dan konsisten:

- halaman sekolah menampilkan icon tenant setelah metadata sekolah dimuat;
- perubahan icon dari Pengaturan Umum langsung memperbarui favicon tanpa reload;
- halaman administrator dan fallback tanpa icon tetap memakai branding Selanga;
- dokumen hanya memiliki satu `<link rel="icon">`, sehingga browser tidak memilih
  di antara beberapa favicon.

Issue ini hanya mengubah pengelolaan metadata favicon di frontend. Jangan
mengubah desain icon, file aset default, upload backend, schema, atau endpoint
API.

## Instruksi wajib untuk AI pelaksana

1. Baca issue ini sampai selesai, baca instruksi repository yang berlaku, lalu
   jalankan `git status --short` sebelum mengedit. Worktree dapat berisi
   perubahan pengguna. Pertahankan semua perubahan tersebut; jangan reset,
   clean, stash, checkout, atau menghapus berkas yang tidak terkait.
2. **Langsung kerjakan implementasi sampai selesai dan jangan terlalu banyak
   bertanya.** Gunakan keputusan dalam issue ini untuk nama berkas, pendekatan,
   selector, fallback, tes, dan urutan verifikasi. Ikuti pola repository untuk
   detail kecil yang tidak ditentukan.
3. Tanyakan hanya jika ada blocker material, akses wajib yang tidak tersedia,
   atau tindakan produksi yang tidak dapat dibatalkan. Jika satu bagian
   terhambat, kerjakan semua bagian independen dan catat hambatannya.
4. **Wajib melakukan tiga putaran pengecekan seperti pada bagian "Tiga putaran
   pengecekan".** Jika suatu putaran menemukan pekerjaan yang belum selesai,
   langsung kerjakan perbaikannya. Jangan berhenti pada rencana, laporan
   temuan, atau tawaran untuk melanjutkan.
5. **Build hanya boleh dilakukan satu kali di akhir, setelah tiga putaran
   pengecekan selesai.** Tes terarah dan pemeriksaan statis tidak dihitung
   sebagai build. Jangan menjalankan build saat investigasi, setelah setiap
   perubahan, atau sebagai pengganti review.
6. Jangan deploy, commit, push, mengubah database, atau mengakses sistem
   produksi.
7. Jika build final gagal, jangan mengulang build. Perbaiki masalah source yang
   jelas dengan tes/pemeriksaan tanpa emit, lalu laporkan bahwa hasil perbaikan
   setelah kegagalan tidak dibangun ulang. Jangan mengklaim build berhasil bila
   tidak terbukti.
8. Isi bagian "Catatan pelaksanaan" dengan hasil aktual. Bedakan pekerjaan yang
   selesai, tes yang lulus, smoke test yang tidak tersedia, dan build yang tidak
   dijalankan.

## Temuan source saat penyusunan

Periksa ulang source karena pekerjaan lain dapat mengubah kondisi ini.

| Lokasi | Temuan dan implikasi |
| --- | --- |
| `Frontend/index.html` | Memuat tiga tag default: `favicon.ico`, `favicon-32x32.png`, dan `apple-touch-icon.png`. Tag ini tetap berada di DOM setelah aplikasi Vue berjalan. |
| `Frontend/src/views/sekolah/DashboardView.vue` | Menambahkan dua `rel="icon"` dan satu `rel="apple-touch-icon"` reaktif dari store. Data sekolah baru tersedia setelah request dashboard selesai. |
| Seluruh `Frontend/src/views/sekolah/*View.vue` | Banyak halaman menambahkan `rel="icon"` sendiri melalui `useHead`, sementara tag default dari `index.html` tidak diganti. |
| `Frontend/src/views/administrator/LandingView.vue` | Kembali menambahkan `/favicon.ico` melalui `useHead`; canonical harus dipertahankan, icon tidak perlu ditambahkan lagi. |
| `Frontend/src/views/administrator/LoginView.vue` | Menambahkan `/favicon.ico` melalui `useHead`. |
| `Frontend/src/stores/sekolahStore.ts` | Getter `faviconUrl` dan `iconUrl` sudah membentuk URL icon sekolah dan fallback Selanga. Jangan menduplikasi logika URL di komponen. |
| `Frontend/src/utils/schoolBranding.ts` | `getSchoolIconUrl()` sudah menangani fallback dan URL API. Endpoint icon sekolah saat issue disusun merespons `200` dengan ICO valid, sehingga fokus perbaikan ada pada pengelolaan tag head. |
| `Frontend/src/modules/Sekolah/PengaturanUmum/PengaturanUmum.vue` | Setelah upload berhasil, store menerima `icon` baru. Favicon dapat bereaksi tanpa perubahan tambahan bila composable global memantau store. |
| `Frontend/package.json` | Memakai `@vueuse/head` 2.0.0 yang dibungkus `@unhead/vue` 1.x. Link dengan `rel="icon"` tidak otomatis dideduplikasi berdasarkan rel saja. Jangan mengandalkan `useHead` untuk mengganti tag default yang sudah ada. |

Bukti visual saat issue disusun: favicon pada screenshot sama dengan
`Frontend/public/favicon.ico`, bukan crest SMAN 9 Abdya. Penyebab utama bukan
data `icon` atau URL upload, melainkan beberapa tag favicon yang aktif
bersamaan.

## Keputusan implementasi

1. Gunakan **satu pengelola favicon global** yang dipanggil sekali dari
   `Frontend/src/App.vue`.
2. `index.html` tetap menyediakan fallback sebelum Vue mount, tetapi hanya
   memiliki:
   - satu `<link rel="icon">` dengan ID stabil;
   - satu `<link rel="apple-touch-icon">` dengan ID stabil.
3. Composable global memperbarui atribut `href` pada dua tag tersebut ketika
   `sekolahStore.faviconUrl` berubah. Composable **tidak boleh membuat tag baru**.
4. Seluruh pemasangan icon melalui `useHead` di view sekolah dan administrator
   dihapus. `title`, deskripsi, canonical, dan metadata lain yang tidak terkait
   favicon tetap dipertahankan.
5. Satu tag browser favicon lebih baik daripada mempertahankan dua tag ukuran
   `any` dan `32x32` yang menunjuk file yang sama. Browser dapat menyesuaikan
   ukuran icon. Jangan menambahkan `type` statis yang dapat bertentangan dengan
   ekstensi icon sekolah (ICO, PNG, WebP, atau SVG).
6. Jangan menambah query cache-busting tanpa bukti cache gagal pada URL yang
   sama. Upload sekolah sudah memakai nama berkas baru; default dan icon sekolah
   juga memiliki URL berbeda. Perbaiki duplikasi DOM terlebih dahulu.
7. Jangan mengubah `getSchoolIconUrl()`, `faviconUrl`, atau fallback asset kecuali
   audit menemukan bug langsung yang membuat URL icon tidak valid. Jika
   perubahan tersebut diperlukan, tambahkan tes dan jelaskan alasannya.
8. Jangan mengubah `useHead` lain yang tidak berkaitan. Perubahan harus tetap
   kecil, mudah direview, dan tidak menulis ulang seluruh halaman.

## Langkah implementasi berurutan

### 1. Audit baseline sebelum mengedit

1. Jalankan pemeriksaan referensi favicon:

   ```powershell
   rg -n "rel:\s*['\"]icon['\"]|apple-touch-icon|faviconUrl|iconUrl" `
     Frontend/src Frontend/index.html
   ```

2. Pastikan semua penulis tag favicon ditemukan. Saat issue disusun, daftar
   view yang memasang `rel: 'icon'` adalah:

   - `Frontend/src/views/sekolah/DashboardView.vue`
   - `Frontend/src/views/sekolah/LandingView.vue`
   - `Frontend/src/views/sekolah/LoginView.vue`
   - `Frontend/src/views/sekolah/LoginPegawaiView.vue`
   - `Frontend/src/views/sekolah/PegawaiView.vue`
   - `Frontend/src/views/sekolah/PPDBView.vue`
   - `Frontend/src/views/sekolah/BeritaView.vue`
   - `Frontend/src/views/sekolah/PengumumanView.vue`
   - `Frontend/src/views/sekolah/DetailPengumumanView.vue`
   - `Frontend/src/views/sekolah/PrestasiView.vue`
   - `Frontend/src/views/sekolah/AgendaView.vue`
   - `Frontend/src/views/sekolah/EkstrakurikulerView.vue`
   - `Frontend/src/views/sekolah/GalleryView.vue`
   - `Frontend/src/views/sekolah/DetailGalleryView.vue`
   - `Frontend/src/views/sekolah/VisiMisiTujuanView.vue`
   - `Frontend/src/views/sekolah/ProfilView.vue`
   - `Frontend/src/views/sekolah/StrukturOrganisasiView.vue`
   - `Frontend/src/views/sekolah/KontakView.vue`
   - `Frontend/src/views/administrator/LandingView.vue`
   - `Frontend/src/views/administrator/LoginView.vue`

3. Periksa `Frontend/src/App.vue`, store sekolah, `schoolBranding.ts`,
   `index.html`, dan tes frontend yang sudah ada.
4. Catat jumlah awal tag favicon dan pemasangan `useHead` di source. Jangan
   mengedit sebelum semua jalur penulis ditemukan.

### 2. Jadikan markup awal sebagai satu-satunya pemilik tag

Ubah `Frontend/index.html` sehingga bagian icon hanya berisi dua tag stabil.
Gunakan bentuk berikut atau padanan yang setara:

```html
<link
  id="app-favicon"
  data-app-favicon="browser"
  rel="icon"
  href="/favicon.ico"
  sizes="any"
/>
<link
  id="app-apple-touch-icon"
  data-app-favicon="apple"
  rel="apple-touch-icon"
  href="/apple-touch-icon.png"
/>
```

Aturan:

1. Jangan mempertahankan `favicon-32x32.png` sebagai tag `rel="icon"` kedua.
2. Jangan menambahkan atribut `type` statis.
3. ID dan `data-app-favicon` harus unik serta stabil karena dipakai composable.
4. Aset default tidak boleh dihapus.
5. Tag fallback harus tetap ada saat JavaScript belum berjalan.

### 3. Buat composable global pengubah href favicon

Buat `Frontend/src/composables/useSchoolFavicon.ts`.

Perilaku wajib:

1. Panggil `useSekolahStore()`.
2. Gunakan `watchEffect()` agar perubahan `pageMeta.icon` dan getter
   `faviconUrl` langsung terdeteksi.
3. Ambil tepat dua elemen:

   ```ts
   document.head.querySelector<HTMLLinkElement>(
     'link[data-app-favicon="browser"]',
   );

   document.head.querySelector<HTMLLinkElement>(
     'link[data-app-favicon="apple"]',
   );
   ```

4. Gunakan `sekolahStore.faviconUrl` untuk kedua `href`. Jangan memanggil API
   atau membentuk ulang URL di composable.
5. Perbarui `href` hanya jika nilainya berbeda. Jangan membuat elemen baru bila
   elemen canonical tidak ditemukan.
6. Guard akses `document` agar composable aman pada lingkungan tanpa DOM:

   ```ts
   if (typeof document === 'undefined') return;
   ```

7. Jangan memasang event listener global, polling, interval, atau request
   jaringan. `watchEffect` yang dibersihkan otomatis oleh scope Vue sudah cukup.
8. Jangan memperbarui `rel`, `sizes`, `id`, atau atribut DOM lain. Hanya `href`
   yang perlu berubah.
9. Urutan efek harus aman untuk fallback awal Selanga, data sekolah async, icon
   hasil upload, `clearPageMeta()`, dan `adminPageMeta()`.

### 4. Pasang composable satu kali di root aplikasi

1. Import `useSchoolFavicon` di `Frontend/src/App.vue`.
2. Panggil tepat sekali dalam `<script setup>` sebelum `<RouterView>`
   dirender.
3. Jangan memanggil composable dari setiap halaman atau dari Pinia store.
4. Jangan menambahkan tag icon di template `App.vue`.

### 5. Hapus penulisan favicon dari seluruh view

1. Hapus hanya objek `rel: 'icon'` dan `rel: 'apple-touch-icon'` dari semua
   `useHead` yang ditemukan pada langkah 1.
2. Pertahankan `title`, description, Open Graph, canonical, dan metadata lain.
3. Pada `DashboardView.vue`, hapus `link` favicon dari `useHead` reaktif di
   awal setup. Jangan memindahkan favicon ke panggilan `useHead` kedua.
4. Pada `LandingView.vue` administrator, hapus objek favicon tetapi pertahankan
   canonical `https://selanga.com`.
5. Jangan menghapus `useHead` jika masih memiliki metadata lain.
6. Jalankan pencarian ulang setelah edit:

   ```powershell
   rg -n "rel:\s*['\"]icon['\"]|apple-touch-icon" Frontend/src Frontend/index.html
   ```

   Hasil yang diharapkan:

   - `index.html`: hanya satu `rel="icon"` dan satu
     `rel="apple-touch-icon"`;
   - source lain: tidak ada penambahan favicon melalui view/composable selain
     `useSchoolFavicon.ts`.

### 6. Pertahankan alur update dan fallback yang sudah ada

1. `sekolahStore.setPageMeta({ icon })` tetap menjadi sumber data.
2. `faviconUrl` tetap menangani fallback `/favicon.ico`.
3. `PengaturanUmum.vue` tidak perlu request khusus favicon. Pastikan perubahan
   `icon` di store memicu composable.
4. `clearPageMeta()` dan `adminPageMeta()` harus menghasilkan favicon Selanga.
5. Jika audit menemukan halaman administrator dashboard dapat mempertahankan
   store tenant lama saat reload langsung, panggil pola
   `sekolahStore.adminPageMeta()` yang sudah ada pada inisialisasi halaman
   administrator terkait. Lakukan hanya jika masalah tersebut dapat dibuktikan
   dari alur kode atau smoke test.
6. Jangan mengubah endpoint backend dan jangan menambah field `updated_at` ke
   API hanya untuk favicon.

### 7. Tambahkan tes terarah

Buat `Frontend/src/composables/__tests__/useSchoolFavicon.spec.ts`. Repository
sudah memakai Vitest dengan environment `jsdom`.

Test minimum:

| Skenario | Hasil wajib |
| --- | --- |
| Mount awal | Dua link canonical ditemukan; tidak ada link baru dibuat. |
| Store memakai fallback | Kedua `href` menunjuk favicon Selanga yang dikembalikan `faviconUrl`. |
| Store memakai icon sekolah | Kedua `href` berubah ke URL icon sekolah tanpa reload. |
| Nilai icon berubah lagi | Kedua `href` mengikuti nilai terbaru; tidak bertambah tag icon. |
| `clearPageMeta()` atau fallback | Kedua `href` kembali ke fallback Selanga. |
| Jumlah tag setelah seluruh perubahan | Tepat satu `link[rel~="icon"]` dan satu `link[rel="apple-touch-icon"]`. |

Instruksi test:

1. Siapkan tag canonical di `document.head` pada `beforeEach`.
2. Mount komponen kecil yang memanggil `useSchoolFavicon()` dan gunakan Pinia
   test instance.
3. Ubah store, panggil `await nextTick()`, lalu periksa `href`.
4. Bandingkan hasil dengan `sekolahStore.faviconUrl`, bukan URL hardcoded,
   karena `API_URL` bergantung pada mode dan host.
5. Setelah test selesai, unmount app dan bersihkan `document.head`/`body`.
6. Jangan menggunakan snapshot visual sebagai satu-satunya bukti.

Tes ini tidak boleh memanggil endpoint nyata atau bergantung pada backend.

### 8. Lakukan smoke test browser tanpa build

Jika server dev dan akun/domain pengujian tersedia, lakukan smoke test sebelum
build final:

1. Buka dashboard sekolah.
2. Jalankan di console browser:

   ```js
   Array.from(document.querySelectorAll('link[rel~="icon"]')).map((link) => ({
     id: link.id,
     href: link.href,
     sizes: link.sizes?.value,
   }));
   ```

3. Pastikan hasil array berisi tepat satu link dan `href` menunjuk
   `/public/sekolah/icon/<nama-file-icon-sekolah>`.
4. Pastikan tab browser menampilkan icon sekolah, bukan logo Selanga.
5. Buka landing/login sekolah dan pastikan icon yang sama dipertahankan.
6. Buka halaman administrator/fallback dan pastikan logo Selanga kembali.
7. Ganti icon dari Pengaturan Umum jika aman menggunakan data pengujian.
   Pastikan favicon berubah tanpa full reload. Jangan mengubah data produksi.
8. Ulangi di incognito atau hard reload sekali untuk membedakan hasil DOM dari
   cache favicon browser lama.

Jika smoke test tidak dapat dilakukan, jangan menghentikan implementasi.
Catat halaman yang tidak teruji, alasan, dan bukti tes otomatis yang tersedia.
Jangan mengklaim favicon sudah terlihat benar tanpa bukti browser.

## Tiga putaran pengecekan

Tiga putaran ini wajib dan harus dicatat pada bagian hasil. Pengecekan bukan
sekadar membaca checklist. Setiap putaran harus memeriksa source/test/diff dan
langsung memperbaiki kekurangan yang ditemukan.

### Pengecekan 1 - Kelengkapan implementasi

1. Pastikan `index.html` hanya memiliki satu tag browser favicon dan satu Apple
   touch icon.
2. Pastikan composable dipanggil tepat sekali di `App.vue`.
3. Pastikan seluruh view pada daftar audit sudah tidak memasang favicon melalui
   `useHead`.
4. Jalankan pencarian source dan catat hasilnya.
5. Jalankan tes composable terarah.
6. Jika ada view terlewat, tag tambahan, atau tes gagal, langsung perbaiki.
7. Catat status `LULUS` hanya jika semua butir di atas terpenuhi.

### Pengecekan 2 - Siklus data dan regresi

1. Trace alur: fallback Selanga -> domain/router -> `uuid_check` atau dashboard
   -> `setPageMeta` -> `faviconUrl` -> `watchEffect` -> `href`.
2. Pastikan update icon dari Pengaturan Umum bereaksi tanpa reload.
3. Pastikan `clearPageMeta()` dan `adminPageMeta()` kembali ke Selanga.
4. Pastikan tidak ada kode yang masih membuat link favicon baru setelah mount.
5. Jalankan ulang tes terarah setelah koreksi.
6. Periksa diff untuk perubahan di luar cakupan, terutama metadata canonical
   atau deskripsi halaman yang tidak sengaja terhapus.
7. Jika ada kekurangan, langsung kerjakan dan catat koreksinya.
8. Catat status `LULUS` hanya jika siklus async dan fallback terbukti dari
   source/test atau smoke test.

### Pengecekan 3 - Penerimaan akhir sebelum build

1. Jalankan pemeriksaan seluruh checklist penerimaan.
2. Jalankan `git diff --check`.
3. Jalankan tes terarah sekali lagi bila source berubah pada putaran 2.
4. Jalankan lint hanya pada berkas yang diubah bila konfigurasi repository
   memungkinkan. Abaikan kegagalan lint lama dari berkas yang tidak diubah dan
   laporkan dengan jujur.
5. Pastikan tidak ada `TODO`, komentar debug, `console.log` sementara, atau
   artefak screenshot/test yang tidak diperlukan.
6. Pastikan build belum dipanggil sama sekali. Jika sudah dipanggil sebelum
   titik ini, catat pelanggaran aturan dan jangan menambah build ulang.
7. Jika masih ada pekerjaan yang belum selesai, langsung kerjakan sebelum
   build.
8. Catat status `LULUS` dan baru lanjut ke satu build final.

Jika putaran ketiga menemukan masalah, perbaiki dan verifikasi bagian tersebut
tanpa menjalankan build. Build baru boleh dimulai setelah seluruh temuan pada
ketiga putaran sudah ditutup.

## Satu build final

Build hanya untuk frontend karena issue ini tidak boleh mengubah backend.

1. Sebelum build, catat penghitung:

   ```text
   Frontend build: 0/1
   Backend build: 0/1 (tidak diperlukan)
   ```

2. Dari direktori `Frontend`, jalankan tepat sekali:

   ```powershell
   npm run build
   ```

3. Setelah perintah dipanggil:

   - jika berhasil, catat durasi bila tersedia dan ubah penghitung menjadi
     `Frontend build: 1/1`;
   - jika gagal, catat error dan jangan menjalankan build ulang;
   - jangan menjalankan `vite build`, `npm run build-only`, Docker build, atau
     varian build lain sebagai percobaan tambahan.
4. Jangan menjalankan `npm run build` dari `Backend`.
5. Setelah build, smoke test boot/preview boleh dilakukan melalui server yang
   sudah ada bila tidak memicu build baru. Jika perlu menjalankan preview,
   gunakan hasil build yang sama dan jangan build ulang.

## Checklist penerimaan

- [x] `index.html` memiliki tepat satu tag browser favicon dan satu Apple touch
      icon dengan ID stabil.
- [x] `useSchoolFavicon` adalah satu-satunya pengelola perubahan favicon.
- [x] Composable dipanggil tepat sekali dari `App.vue`.
- [x] Semua view sekolah dan administrator tidak lagi menambahkan favicon
      melalui `useHead`.
- [x] Setelah data sekolah dimuat, kedua `href` menunjuk
      `sekolahStore.faviconUrl`.
- [x] Icon dari Pengaturan Umum dapat memperbarui favicon tanpa reload.
- [x] Fallback administrator/tanpa sekolah kembali ke aset Selanga.
- [x] Tidak ada tag favicon baru yang dibuat saat store berubah.
- [x] Composable aman jika `document` tidak tersedia.
- [x] Tidak ada perubahan backend, endpoint, schema, desain aset, atau data.
- [x] Tes composable mencakup fallback, icon sekolah, pergantian nilai, dan
      jumlah tag.
- [x] Tes terarah lulus, atau kegagalan lama yang tidak terkait dijelaskan.
- [x] Smoke test browser dilakukan dan hasilnya dicatat; jika tidak tersedia,
      batasannya dicatat.
- [x] Tiga putaran pengecekan selesai dan setiap temuan langsung dikerjakan.
- [x] Build frontend dipanggil maksimal satu kali setelah semua pengecekan.
- [x] Backend tidak dibangun karena tidak berubah.
- [x] Status akhir, jumlah build, hasil aktual, dan hambatan dicatat jujur.

## Catatan pelaksanaan (diisi AI pelaksana)

### Ringkasan perubahan

- File utama: `Frontend/index.html`, `Frontend/src/App.vue`, composable
  `useSchoolFavicon.ts`, tes composable, dan 21 view sekolah/administrator.
- Markup awal menjadi pemilik satu browser favicon dan satu Apple touch icon
  dengan ID/data attribute stabil. Composable hanya mengganti href menggunakan
  getter store melalui watchEffect; tidak membuat tag, request, atau cache-buster.
- Audit awal: index memiliki dua browser favicon dan satu Apple icon; 20 view
  menambahkan 21 browser favicon dan satu Apple icon melalui useHead.
- Pengelola icon di seluruh 20 view dihapus. Metadata title, description, Open
  Graph, dan canonical tetap dipertahankan.
- Dashboard administrator sebelumnya tidak memanggil adminPageMeta(), sementara
  store menggunakan persist. Resolver dapat memilih administrator ketika uuid
  kosong meskipun pageMeta masih menyimpan icon sekolah. Tambahkan reset metadata
  pada setup dashboard, mengikuti action existing di landing/login administrator.
- Asumsi: upload menghasilkan nama berkas baru sesuai kontrak existing.
- Perubahan di luar cakupan: Tidak ada. Perubahan pengguna yang sudah ada pada
  backend dan modul lain dipertahankan; tidak ada perubahan database dalam issue ini.

### Pengecekan 1

- Pencarian seluruh source Vue/TS/HTML: semua 20 view penulis favicon ditemukan
  dan dibersihkan. Tersisa satu browser icon dan satu Apple icon pada index;
  composable dipanggil tepat sekali dari App.vue.
- Tes memakai markup index yang sebenarnya, Pinia, dan mount komponen kecil.
- Temuan: Vitest terpasang versi 0.22.1 belum mendukung unstubAllGlobals.
  Cleanup tes disesuaikan agar document dipulihkan secara eksplisit dalam finally.
- Tes: vitest run src/composables/__tests__/useSchoolFavicon.spec.ts, 9/9 lulus.
- Status: `LULUS`.

### Pengecekan 2

- Trace: fallback index -> router check-domain/uuid -> Resolver -> uuid_check
  atau dashboard -> setPageMeta({ icon }) -> faviconUrl -> watchEffect -> href
  dua link yang sama. Pinia dipasang sebelum root aplikasi mount.
- PengaturanUmum.vue menerima icon hasil simpan lalu memanggil setPageMeta;
  perubahan getter memicu efek tanpa reload. Tidak perlu perubahan modul upload.
- clearPageMeta() dan adminPageMeta() mengembalikan kedua href ke /favicon.ico.
  Kasus tanpa icon dan nama icon baru ICO/PNG/WebP/SVG tercakup tes.
- Audit createElement/appendChild: router mendukung metadata link generik, tetapi
  tidak ada route yang memberikan favicon; link Leaflet hanya stylesheet.
  Tidak ada penulis favicon tambahan setelah mount.
- Review diff dan perbandingan baris metadata seluruh 21 view membuktikan title,
  description, Open Graph, dan canonical tetap sama dengan HEAD.
- Tidak ada temuan baru atau koreksi source pada putaran ini.
- Tes terarah dijalankan ulang: 9/9 lulus.
- Status: `LULUS`.

### Pengecekan 3

- Checklist penerimaan diperiksa; git diff --check lulus. Source baru tidak
  memiliki TODO, console.log, screenshot, atau artefak tes sementara.
- ESLint melalui API lintFiles pada 24 berkas TS/Vue yang terkait perubahan:
  composable dan tes baru bersih; 22 berkas existing memiliki 20 error lama.
  Pembandingan lintText terhadap source HEAD pada path yang sama membuktikan
  20 error itu sudah ada; tidak ada pesan lint baru dari perubahan ini.
- Typecheck global tidak dijalankan; verifikasi statis menggunakan lint dan tes
  terarah. Tidak ada source berubah pada putaran 2 sehingga tes tidak diulang
  lagi pada putaran 3.
- Sisa temuan implementasi: tidak ada. Smoke test visual dibatasi alat tersedia.
- Penghitung sebelum build: Frontend build: `0/1`;
  Backend build: `0/1 (tidak diperlukan)`. Belum ada build selama investigasi
  maupun ketiga putaran pengecekan.
- Status: `LULUS`.

### Verifikasi

- Tes terarah: 9/9 lulus, termasuk fallback awal, update metadata async,
  pergantian icon, clear/admin, jumlah/identitas tag, href yang tetap tidak
  ditulis ulang, canonical tidak tersedia, cleanup unmount, dan tanpa document.
- Smoke test browser: tidak dilakukan; sesi ini tidak menyediakan alat browser.
  Dashboard sekolah, landing/login sekolah, administrator, upload melalui UI,
  hard reload/incognito, dan tampilan icon di tab belum diverifikasi visual.
- Jumlah tag favicon pada smoke test: tidak tersedia. Dalam tes DOM jsdom,
  tepat satu link browser favicon dan satu Apple icon sepanjang pergantian store.
- URL favicon sekolah yang teramati di browser: tidak tersedia; tes DOM
  membandingkan href dengan sekolahStore.faviconUrl tanpa endpoint nyata.
- Keterbatasan: tes membuktikan reaktivitas DOM, bukan rendering/cache favicon
  browser. Pengujian upload memakai perubahan store, tidak mengirim berkas nyata.

### Build

- Frontend build: `1/1`
- Perintah: `npm run build` dari Frontend, tepat sekali setelah tiga pengecekan.
- Hasil: BERHASIL, exit code 0, 7.798 modul ditransformasi.
- Durasi: 59,93 detik menurut Vite.
- Peringatan build: database Baseline/Browserslist lama, dua referensi pattern1.png
  diselesaikan saat runtime, import macro defineProps/defineEmits yang tidak perlu,
  dan beberapa chunk lebih dari 1000 kB. Tidak ada error build.
- Backend build: `0/1 (tidak dijalankan)`
- Build ulang: `Tidak ada`

### Status akhir

- Status implementasi: `SELESAI`; tiga pengecekan dan satu build frontend final berhasil.
- Batasan: smoke test visual browser belum tersedia; lint existing masih
  memiliki 20 error yang tidak diperkenalkan oleh issue ini.
- Tidak ada deploy, commit, push, perubahan backend/aset/API/schema/database,
  atau akses produksi pada pelaksanaan issue ini.
