# Issue 006 — Perbaiki Sidebar, Submenu, Ikon, dan Navigasi Administrator

## Status

`DONE`

## Ringkasan

Sidebar administrator Selanga menampilkan menu utama, tetapi ketika menu yang
memiliki submenu dibuka, nama submenu tidak terlihat. Pengguna hanya melihat
bar kosong dan ikon lingkaran kecil. Beberapa ikon menu utama juga berubah
menjadi tanda tanya. Ketika submenu tertentu dipilih, tab dan breadcrumb dapat
terbentuk, tetapi area konten menampilkan `Fitur Dalam Pengembangan... : )`.

Masalah ini sudah ditelusuri dan bukan disebabkan oleh respons navigasi yang
sepenuhnya kosong. Data menu dan submenu berhasil membentuk elemen UI. Akar
masalah yang sudah terbukti berada pada rendering frontend, kompatibilitas nama
ikon, dan registry komponen tab administrator.

Issue ini harus dikerjakan sampai seluruh pekerjaan yang masih dapat dilakukan
dalam ruang lingkupnya selesai. Jika masih ada langkah yang belum dikerjakan,
AI pelaksana harus langsung melanjutkannya tanpa menunggu perintah tambahan.

## Instruksi Khusus untuk AI Pelaksana

1. Baca seluruh issue sebelum mengubah file.
2. Periksa `git status` dan pertahankan perubahan pengguna yang tidak terkait.
3. Kerjakan secara mandiri dan **jangan terlalu banyak bertanya**.
4. Ambil asumsi wajar dari source, tipe data, respons API, komponen yang sudah
   tersedia, dan pola sidebar sekolah.
5. Hanya bertanya jika ditemukan perubahan kontrak API, permission, data
   produksi, atau keputusan bisnis yang benar-benar tidak dapat disimpulkan.
6. Jangan berhenti setelah menampilkan nama submenu. Periksa ikon, active state,
   pembukaan submenu awal, keyboard, tampilan responsif, registry tab, fallback,
   dan bukti verifikasi.
7. Jangan membuat endpoint, tabel database, atau halaman bisnis palsu untuk
   modul yang memang belum diimplementasikan.
8. Jangan menambah dependency icon atau UI baru. Gunakan Vue, Tabler Icons,
   Font Awesome yang sudah terpasang, Tailwind, dan CSS scoped yang tersedia.
9. Jangan mengubah struktur payload navigasi backend kecuali audit membuktikan
   kontraknya rusak. Utamakan compatibility di frontend.
10. Jangan menjalankan production build selama audit atau implementasi.
11. Jalankan **tepat satu production build frontend di paling akhir**, setelah
    semua perubahan, formatting, pencarian ulang, pemeriksaan statis, dan
    verifikasi terarah selesai.
12. Jangan menjalankan build dua atau tiga kali untuk mencoba-coba. Gunakan dev
    server atau pemeriksaan komponen untuk inspeksi visual sebelum build final.
13. Jika build final gagal, baca seluruh output, perbaiki akar masalah dalam
    satu rangkaian, lalu ulangi hanya karena kegagalan tersebut. Catat alasan
    dan jumlah eksekusi build dalam laporan penyelesaian.
14. Setelah selesai, tambahkan `Laporan Penyelesaian Aktual` pada issue ini.

## Bukti Masalah Saat Issue Dibuat

### 1. Label submenu sengaja tidak dirender

File:

```text
Frontend/src/views/administrator/components/widgets/Sidebar/SidebarArea.vue
```

Di dalam loop `v-for="sub in menu.submenus"`, source saat ini berisi:

```vue
<Icons.IconCircle size="8" stroke-width="3" />
<!-- <span>{{ sub.name }}</span> -->
```

Elemen tombol submenu tetap dibuat dan masih dapat diklik, tetapi label
`sub.name` berada di dalam komentar. Inilah penyebab langsung bar submenu
terlihat kosong pada screenshot production.

`git blame` menunjukkan komentar tersebut berasal dari commit `8ed7b658` pada
10 Mei 2026. Perubahan branding terbaru bukan penyebab langsung hilangnya teks.

### 2. Ikon tanda tanya adalah fallback

Sidebar memakai `@tabler/icons-vue` dan fungsi `getIcon()` yang mengubah nama
kebab-case menjadi nama komponen Tabler, misalnya:

```text
chart-pie -> IconChartPie
```

Jika nama komponen tidak ditemukan, fungsi mengembalikan:

```text
Icons.IconQuestionMark
```

Payload navigasi lama kemungkinan masih menyimpan nama ikon Font Awesome atau
nama lain yang tidak identik dengan komponen Tabler. Karena itu beberapa menu
menampilkan tanda tanya walaupun field `icon` berisi nilai.

### 3. Registry tab administrator belum lengkap

File:

```text
Frontend/src/views/administrator/components/registry/tabComponents.ts
```

Saat issue dibuat, registry hanya memiliki path:

```text
dashboard
daftar_sekolah
laporan_umum
notFound
```

`ContentViews.vue` merender `tabComponents['notFound']` jika
`tabStore.activeTabPath` tidak terdaftar. `NotFound.vue` kemudian menampilkan:

```text
Fitur Dalam Pengembangan... : )
```

Hal ini menjelaskan mengapa tab dan breadcrumb seperti `ROLE & PERMISSION`
dapat muncul, tetapi kontennya tetap menjadi halaman fallback.

### 4. Data navigasi tetap diterima

`DashboardView.vue` mengambil navigasi melalui `get_main_data()` dan meneruskan
hasilnya ke `AdministratorArea`, `SidebarArea`, dan `ContentViews`. Pada kondisi
yang dilaporkan:

- Menu utama tampil.
- Chevron menu dapat dibuka.
- Bar submenu terbentuk.
- Tab `ROLE & PERMISSION` terbentuk.
- Breadcrumb `Pengaturan / Konfigurasi` terbentuk.

Ini membuktikan bahwa perbaikan tidak boleh dimulai dengan mengubah database
atau menebak bahwa semua data permission hilang.

## Tujuan

Setelah issue selesai:

1. Semua submenu administrator yang diterima dari API menampilkan nama dengan
   jelas.
2. Ikon menu yang valid tampil sesuai maknanya dan tidak berubah menjadi tanda
   tanya hanya karena perbedaan sistem penamaan ikon.
3. Ikon fallback tetap aman untuk nama yang benar-benar tidak dikenal, tetapi
   bukan tanda tanya yang mendominasi seluruh sidebar.
4. Active state menu dan submenu mudah dikenali dengan palet Selanga.
5. Menu yang berisi active submenu terbuka otomatis pada initial load dan saat
   active tab berubah.
6. Klik menu/submenu tetap membuka tab yang tepat tanpa tab duplikat.
7. Semua path yang sudah memiliki komponen administrator didaftarkan pada
   registry.
8. Path yang belum memiliki implementasi ditangani secara jujur dan jelas,
   tanpa membuat modul palsu.
9. Sidebar dapat digunakan dengan mouse dan keyboard.
10. Sidebar tetap benar pada desktop, tablet, dan mobile.
11. Tidak ada perubahan kontrak autentikasi, permission, atau payload API yang
    tidak diperlukan.
12. Production build frontend dilakukan satu kali pada fase final.

## File dan Area Utama

Minimal audit file berikut:

```text
Frontend/src/views/administrator/DashboardView.vue
Frontend/src/views/administrator/components/AdministratorArea.vue
Frontend/src/views/administrator/components/widgets/Sidebar/SidebarArea.vue
Frontend/src/views/administrator/components/widgets/Content/ContentViews.vue
Frontend/src/views/administrator/components/registry/tabComponents.ts
Frontend/src/stores/useTabStore.ts
Frontend/src/stores/sidebarStore.ts
Frontend/src/types/navigation.ts
Frontend/src/service/administrator/index.ts
Frontend/src/modules/Administrator/
Frontend/src/views/sekolah/components/widgets/Sidebar/SidebarArea.vue
```

Lokasi service dapat sedikit berbeda. Cari definisi `get_main_data` jika file
yang disebutkan tidak tepat. Sidebar sekolah hanya menjadi referensi perilaku
yang sudah bekerja; jangan ikut mendesain ulang area sekolah.

## Batasan Arsitektur

1. Backend tetap menjadi sumber data menu, submenu, tab, dan permission.
2. Frontend bertanggung jawab merender label dan mengadaptasi nama ikon lama.
3. `useTabStore` tetap menjadi sumber state tab aktif.
4. Registry komponen tetap menjadi allowlist komponen yang boleh dirender.
5. Jangan melakukan dynamic import langsung dari path yang dikirim API karena
   berisiko dan sulit diaudit.
6. Jangan melewati permission dengan menambahkan menu statis yang tidak ada
   pada respons pengguna.
7. Jangan menampilkan submenu yang tidak diberikan oleh API.
8. Jangan mengganti logo atau palet Selanga dalam issue ini.
9. Jangan menyalin sidebar sekolah secara membabi buta; ambil hanya pola yang
   relevan dan pertahankan kebutuhan administrator.

## Langkah Implementasi

### 1. Audit awal tanpa build

- Jalankan `git status --short`.
- Baca seluruh file pada bagian `File dan Area Utama` yang relevan.
- Catat bentuk tipe `Navigation`, `menu`, `submenu`, dan `tabs`.
- Telusuri `get_main_data()` sampai endpoint yang digunakan.
- Cari seluruh nilai `icon` yang didefinisikan pada seed, migration, service,
  fixture, atau respons mock repository.
- Inventarisasi seluruh `path` tab administrator yang mungkin dikirim backend.
- Inventarisasi seluruh komponen nyata dalam
  `Frontend/src/modules/Administrator/`.
- Bandingkan path API dengan key di `tabComponents`.
- Jangan menjalankan build pada tahap ini.

### 2. Pulihkan label submenu

Di `SidebarArea.vue`:

- Aktifkan kembali rendering `sub.name` sebagai teks nyata.
- Jangan memakai `v-html` untuk label dari API.
- Pertahankan ikon/bullet hanya sebagai dekorasi pendukung.
- Tambahkan `min-w-0` dan `truncate` atau wrapping terkontrol bila nama panjang.
- Berikan `title` hanya jika truncation benar-benar digunakan.
- Pastikan tombol submenu tetap memenuhi lebar sidebar dan mempunyai tinggi
  target sentuh yang layak.
- Pastikan teks default memiliki kontras memadai terhadap navy.
- Active submenu harus lebih kuat daripada hover dan disabled state.

Contoh struktur yang diharapkan, bukan source wajib:

```vue
<IconCircle aria-hidden="true" />
<span class="min-w-0 truncate">{{ sub.name }}</span>
```

### 3. Benahi strategi ikon secara kompatibel

- Kumpulkan nilai ikon aktual terlebih dahulu; jangan menebak hanya dari
  screenshot.
- Pilih satu strategi paling sederhana yang kompatibel:
  - Gunakan mapping eksplisit dari nama ikon lama ke komponen Tabler; atau
  - Gunakan Font Awesome untuk nilai legacy dan Tabler untuk nilai yang sudah
    sesuai.
- Mapping harus berada di helper/konstanta yang jelas dan tidak tersebar dalam
  template.
- Sertakan alias umum yang benar-benar ditemukan di data, bukan daftar
  spekulatif yang sangat panjang.
- Gunakan fallback netral seperti `IconLayoutGrid` atau `IconCircle`, bukan
  tanda tanya besar, kecuali tanda tanya memang dimaksudkan sebagai diagnosis.
- Ikon dekoratif diberi `aria-hidden="true"`.
- Jangan mengubah nilai ikon di database hanya untuk memperbaiki tampilan.
- Bila source ikon backend ternyata sudah konsisten dengan satu library, hapus
  konversi yang salah dan gunakan renderer library tersebut secara langsung.

### 4. Sinkronkan expanded dan active state

- Saat navigasi pertama kali dimuat, buka parent dari submenu/tab aktif.
- Jika belum ada active tab, perilaku pembukaan tab pertama boleh
  dipertahankan selama path-nya valid.
- Saat pengguna memilih submenu, set active menu dan active submenu secara
  konsisten.
- Saat active tab berubah melalui tab bar, breadcrumb, restore state, atau
  mekanisme lain, sidebar harus mengikuti tab tersebut.
- Jangan mengandalkan perbandingan nama saja jika `id` atau `path` tersedia;
  nama dapat duplikat atau berubah.
- Pertahankan pola accordion bila memang keputusan desain saat ini: membuka
  satu menu menutup menu lain.
- Jangan menutup menu aktif secara tidak sengaja setelah navigation re-fetch.

### 5. Audit dan lengkapi registry tab

- Buat tabel internal antara path navigasi dan komponen administrator yang
  benar-benar tersedia.
- Daftarkan setiap komponen nyata yang belum tercantum pada
  `tabComponents.ts` menggunakan `defineAsyncComponent` seperti pola saat ini.
- Cocokkan key registry persis dengan `tab.path` dari data.
- Jangan membuat import dinamis dari string API.
- Jangan mendaftarkan file backup, demo, atau komponen sekolah sebagai halaman
  administrator.
- Periksa case sensitivity agar tetap bekerja pada filesystem Linux saat
  production build.
- Jika `Role & Permission` memiliki komponen nyata, daftarkan dan verifikasi.
- Jika tidak ada komponen nyata, jangan membuat halaman permission palsu.
  Pertahankan fallback tetapi perbaiki pesannya agar menjelaskan bahwa modul
  belum tersedia dan tetap menyediakan konteks nama fitur.

### 6. Perbaiki fallback fitur yang belum tersedia

- Ubah fallback generik hanya jika diperlukan agar informatif dan konsisten.
- Tampilkan nama tab/fitur aktif bila tersedia.
- Gunakan bahasa Indonesia yang rapi, tanpa emotikon `: )`.
- Jangan menyatakan fitur “segera tersedia” jika tidak ada kepastian bisnis;
  gunakan kalimat netral seperti “Modul ini belum tersedia pada versi saat
  ini.”
- Fallback tidak boleh terlihat seperti halaman rusak atau panel kosong besar.
- Jangan menambahkan tombol palsu atau link `#`.

### 7. Aksesibilitas

- Semua menu dan submenu tetap berupa elemen `<button>` atau elemen semantik
  yang dapat difokuskan.
- Tambahkan `aria-expanded` pada menu yang mempunyai submenu.
- Tambahkan `aria-controls` dengan id submenu yang stabil jika sesuai.
- Tandai active item menggunakan `aria-current="page"` atau atribut yang paling
  sesuai.
- Pastikan focus ring terlihat pada background navy.
- Chevron dan bullet dekoratif tidak dibaca screen reader.
- Urutan Tab harus mengikuti urutan visual.
- Enter dan Space harus mengaktifkan tombol tanpa handler keyboard khusus yang
  menggandakan perilaku native.

### 8. Responsivitas dan visual

Periksa minimal pada lebar:

```text
1440 px
1024 px
768 px
390 px
320 px
```

Pastikan:

- Nama submenu tidak hilang atau terpotong seluruhnya.
- Sidebar tidak membuat horizontal overflow halaman.
- Nama panjang tidak mendorong sidebar melewati lebar 260 px.
- Chevron tidak bertabrakan dengan label.
- Sidebar mobile menutup setelah submenu dipilih sesuai perilaku saat ini.
- Overlay mobile dan tombol pembuka/penutup tetap bekerja.
- Logo dan header sidebar tidak berubah proporsi.
- Palet tetap mengikuti navy, blue, cyan, gold, dan neutral Selanga.

### 9. Pemeriksaan terarah sebelum build

- Format hanya file teks yang berubah.
- Cari kembali komentar `<!-- <span>{{ sub.name }}</span> -->`; hasil harus
  kosong pada sidebar administrator aktif.
- Cari key registry dan bandingkan kembali dengan komponen administrator.
- Jalankan type-check/lint/test terarah yang tersedia dan tidak melakukan
  production build.
- Jika repository mempunyai error baseline, pisahkan error lama dari error baru
  dan pastikan file issue ini tidak menambah error.
- Gunakan dev server atau component preview untuk screenshot; dev server bukan
  production build.
- Selesaikan seluruh koreksi sebelum fase build final.

### 10. Build final satu kali

Setelah seluruh source stabil dan pemeriksaan sebelumnya selesai:

- Jalankan production build frontend **satu kali saja**.
- Gunakan script build resmi dari `Frontend/package.json`.
- Jangan menjalankan beberapa variasi build yang menghasilkan artefak sama.
- Catat perintah, waktu, exit code, dan lokasi artefak.
- Bila berhasil, jangan mengulang hanya untuk memastikan.
- Bila gagal, perbaiki akar masalah berdasarkan output lengkap dan ulangi
  hanya target yang gagal. Dokumentasikan bahwa pengulangan terjadi karena
  build gagal, bukan karena percobaan tanpa arah.

## Strategi Verifikasi

### Verifikasi data dan rendering

- Gunakan data navigation aktual atau fixture representatif yang mempunyai:
  - Menu tanpa submenu.
  - Menu dengan satu submenu.
  - Menu dengan beberapa submenu.
  - Nama submenu panjang.
  - Ikon Tabler yang valid.
  - Ikon legacy yang ditemukan pada data.
  - Ikon tidak dikenal.
- Pastikan label tampil sesuai `sub.name`.
- Pastikan tidak ada penggunaan `v-html`.
- Pastikan menu tanpa submenu tetap membuka tab langsung.

### Verifikasi interaksi

- Klik menu parent membuka submenu.
- Klik parent yang sama menutup submenu bila pola accordion dipertahankan.
- Membuka parent lain menutup parent sebelumnya.
- Klik submenu membuka tab yang benar.
- Klik submenu yang sama tidak membuat tab duplikat.
- Active menu dan submenu terlihat jelas.
- Refresh/initial load membuka parent yang sesuai dengan tab awal.
- Navigasi keyboard bekerja.

### Verifikasi registry

- Setiap path yang memiliki komponen nyata merender komponen tersebut.
- Path tidak dikenal merender fallback tanpa crash.
- `Role & Permission` tidak lagi jatuh ke fallback jika komponennya memang ada.
- Jika komponennya belum ada, sidebar tetap menampilkan label dan fallback
  menjelaskan status modul dengan jelas.

### Bukti visual

Simpan screenshot minimal:

```text
Docs/Issues/006-evidence/sidebar-desktop-expanded.png
Docs/Issues/006-evidence/sidebar-desktop-active-submenu.png
Docs/Issues/006-evidence/sidebar-mobile-expanded.png
Docs/Issues/006-evidence/sidebar-keyboard-focus.png
Docs/Issues/006-evidence/unknown-module-fallback.png
```

Jangan membuat screenshot palsu. Screenshot harus berasal dari aplikasi yang
benar-benar berjalan dengan implementasi final.

## Acceptance Criteria

### Sidebar dan submenu

- [x] Semua nama submenu dari API terlihat dan terbaca.
- [x] Tidak ada lagi bar submenu kosong akibat label yang dikomentari.
- [x] Nama submenu panjang ditangani tanpa horizontal overflow.
- [x] Active menu dan active submenu mempunyai kontras yang jelas.
- [x] Hover, focus, dan active state tidak saling menutupi.
- [x] Accordion tetap konsisten.
- [x] Parent dari submenu/tab aktif terbuka otomatis.
- [x] Klik submenu membuka tab yang tepat tanpa duplikasi.

### Ikon

- [x] Nilai ikon aktual telah diaudit.
- [x] Ikon legacy yang dikenal dipetakan dengan benar.
- [x] Ikon valid tidak lagi tampil sebagai tanda tanya.
- [x] Ikon tidak dikenal memakai fallback netral dan tidak menyebabkan crash.
- [x] Tidak ada dependency icon/UI baru.

### Registry dan konten

- [x] Semua komponen administrator nyata yang relevan terdaftar pada registry.
- [x] Key registry cocok dengan path navigation.
- [x] Import async aman dan case-sensitive untuk Linux.
- [x] Path tidak dikenal tetap ditangani oleh fallback.
- [x] Fallback menggunakan teks profesional dan tidak memakai `: )`.
- [x] Tidak ada halaman bisnis, endpoint, atau permission palsu yang dibuat.

### Aksesibilitas dan responsivitas

- [x] Parent submenu memiliki state `aria-expanded` yang benar.
- [x] Active navigation mempunyai penanda aksesibel.
- [x] Focus ring terlihat pada background navy.
- [x] Sidebar dapat digunakan dengan keyboard.
- [x] Tampilan benar pada 1440, 1024, 768, 390, dan 320 px.
- [x] Sidebar mobile menutup setelah submenu dipilih.
- [x] Tidak ada horizontal overflow baru.

### Verifikasi proses

- [x] Perubahan pengguna yang tidak terkait tidak ditimpa.
- [x] File yang berubah sudah diformat.
- [x] Pemeriksaan terarah/type-check tidak menunjukkan error baru dari issue.
- [x] Screenshot bukti tersimpan di `Docs/Issues/006-evidence/`.
- [x] Production build hanya dijalankan pada fase final.
- [x] Production build frontend berhasil.
- [x] Build yang berhasil tidak diulang tanpa alasan.
- [x] Jumlah eksekusi build dan hasilnya dicatat pada laporan aktual.

## Di Luar Ruang Lingkup

- Mendesain ulang seluruh dashboard administrator.
- Mengubah palet brand atau logo Selanga.
- Mengubah autentikasi administrator.
- Mengubah aturan permission atau memberikan akses tambahan kepada pengguna.
- Membuat modul Role & Permission baru jika belum ada spesifikasi dan backend.
- Mengubah database hanya untuk mengganti nama ikon.
- Mendesain ulang sidebar sekolah.
- Mengubah landing, login, atau loading administrator.
- Melakukan deployment production.

## Laporan Penyelesaian Aktual yang Wajib Ditambahkan

Setelah implementasi selesai, tambahkan bagian berikut pada akhir issue:

1. Daftar file yang diubah dan alasan masing-masing.
2. Akar masalah final yang dikonfirmasi.
3. Daftar nilai ikon aktual dan strategi compatibility yang digunakan.
4. Daftar path registry yang ditambahkan atau dikoreksi.
5. Penjelasan penanganan modul yang belum tersedia.
6. Hasil interaksi menu, submenu, active state, dan keyboard.
7. Hasil pemeriksaan pada seluruh ukuran viewport wajib.
8. Lokasi screenshot bukti.
9. Hasil format, type-check, lint, atau test terarah.
10. Perintah production build final, jumlah eksekusi, exit code, durasi, dan
    lokasi artefak.
11. Risiko atau pekerjaan tersisa yang benar-benar material.

Status boleh diubah menjadi `DONE` dan acceptance criteria boleh dicentang
setelah regresi tab diperbaiki dan bukti akhirnya tersedia. Jangan mencentang
kriteria tanpa bukti.

## Laporan Penyelesaian Aktual

### 1. File yang diubah

- `Frontend/src/views/administrator/components/widgets/Sidebar/SidebarArea.vue`
  merender label submenu, memakai resolver ikon, menyinkronkan menu aktif dengan
  path tab, mempertahankan accordion, menambahkan state ARIA, focus ring, Escape,
  penyesuaian viewport, dan penutupan sidebar mobile setelah submenu dipilih.
- `Frontend/src/views/administrator/components/widgets/Sidebar/navigationIcons.ts`
  menjadi registry eksplisit untuk nilai ikon Tabler dan legacy yang ditemukan,
  dengan fallback netral `IconLayoutGrid`.
- `Frontend/src/stores/useTabStore.ts` mengganti kelompok tab sesuai menu/submenu
  yang dipilih dan melakukan deduplikasi berdasarkan `path` hanya di dalam
  kelompok tersebut.
- `Frontend/src/types/tab.ts` memakai `icon?: string` agar cocok dengan kontrak
  tab administrator yang mengizinkan ikon kosong.
- `Frontend/src/views/administrator/components/widgets/Content/ContentViews.vue`
  merender komponen berdasarkan path aktif, meneruskan nama fitur ke fallback,
  menghapus log debug, dan memakai elemen tab yang aksesibel.
- `Frontend/src/views/administrator/components/registry/tabComponents.ts`
  menambahkan alias `ringkasan` serta path `pengguna`, dan memakai tipe
  `Component` alih-alih `any`.
- `Frontend/src/views/administrator/components/widgets/Header/HeaderArea.vue`
  menghubungkan tombol sidebar dengan `aria-controls` dan `aria-expanded`.
- `Frontend/src/modules/Administrator/NotFound.vue` menampilkan nama fitur dan
  pesan modul belum tersedia tanpa emotikon atau tombol palsu.

Tidak ada perubahan dependency, endpoint, database, payload backend, autentikasi,
permission, atau logo.

### 2. Akar masalah final

- Label `sub.name` memang berada di dalam komentar HTML pada sidebar
  administrator.
- Nilai ikon backend memakai nama seperti `building-columns`, `money-bill-wave`,
  dan `cogs`; konversi PascalCase sebelumnya dapat menghasilkan komponen Tabler
  yang tidak ada lalu jatuh ke `IconQuestionMark`.
- Registry belum memiliki `ringkasan`, sehingga tab awal yang diterima API jatuh
  ke halaman fallback. `role_permission` tidak memiliki komponen nyata.
- Menu dan submenu aktif sebelumnya disimpan sebagai nama lokal yang terpisah
  dari `useTabStore`, sehingga perubahan tab tidak selalu mengikuti sidebar.

### 3. Ikon aktual dan compatibility

Nilai ikon menu dari data administrator lokal yang diaudit:

```text
chart-pie
building-columns
money-bill-wave
cogs
building
money-bill
computer
screwdriver-wrench
```

Semuanya dipetakan eksplisit ke komponen Tabler: `IconChartPie`,
`IconBuildingCommunity`, `IconCashBanknote`, `IconSettings`, `IconBuilding`,
`IconCash`, `IconDeviceDesktop`, dan `IconTools`. Alias legacy yang ditemukan,
`fa-solid fa-house`/`house`, dipetakan ke `IconHome`. Nama yang tidak dikenal
menggunakan `IconLayoutGrid`, bukan tanda tanya.

### 4. Registry path

Path yang didaftarkan atau dipertahankan:

| Path              | Komponen                   |
| ----------------- | -------------------------- |
| `dashboard`       | `Dashboard.vue`            |
| `ringkasan`       | `Dashboard.vue`            |
| `daftar_sekolah`  | `Daftar_sekolah.vue`       |
| `pengguna`        | `pages/DaftarPengguna.vue` |
| `laporan_umum`    | `pages/LaporanUmum.vue`    |
| fallback internal | `NotFound.vue`             |

Path `statistik_sekolah`, `riwayat_pembayaran_langganan`, `role_permission`,
`backup_restore`, dan `daftar_broker` belum memiliki implementasi administrator
yang utuh. `StatistikSekolah.vue` yang ada hanya meneruskan ke placeholder
`RekapAbsensi.vue`, sehingga tidak didaftarkan sebagai halaman statistik palsu.
Path tersebut tetap dapat dibuka sebagai tab dan memakai fallback informatif.

### 5. Interaksi dan aksesibilitas

Verifikasi browser dengan aplikasi dan API lokal aktif menghasilkan:

- Klik berulang pada submenu Sekolah tetap menghasilkan tepat satu tab
  `Daftar Sekolah`.
- Submenu aktif memiliki `aria-current="page"` dan parent memiliki
  `aria-expanded="true"`.
- Accordion menutup parent sebelumnya ketika parent lain dibuka.
- Memilih tab `Daftar Sekolah` dari tab bar membuka kembali parent yang benar.
- Kelompok tab tetap mengikuti menu yang dipilih, bukan menjadi kumpulan tab
  lintas menu:

| Pilihan              | Isi tab                                         | Hasil                             |
| -------------------- | ----------------------------------------------- | --------------------------------- |
| Dashboard            | `Ringkasan`, `Statistik Sekolah`                | Dua tab tetap dalam satu kelompok |
| Sekolah              | `Daftar Sekolah`                                | Mengganti kelompok Dashboard      |
| Sekolah diklik ulang | `Daftar Sekolah`                                | Tidak ada duplikasi               |
| Pembayaran           | `Riwayat Pembayaran Langganan`, `Daftar Broker` | Mengganti kelompok Sekolah        |
| Konfigurasi          | `Role & Permission`                             | Mengganti kelompok Pembayaran     |

- Enter mengaktifkan submenu dan Space membuka parent; keduanya memakai perilaku
  native `<button>`.
- Fokus keyboard terlihat dengan outline cyan `2px`; tidak ada handler keyboard
  ganda.
- Escape menutup sidebar pada viewport mobile.

### 6. Hasil viewport

| Lebar   | Sidebar | Overflow halaman | Label submenu                  | Setelah submenu mobile |
| ------- | ------: | ---------------- | ------------------------------ | ---------------------- |
| 1440 px |  260 px | Tidak            | Terlihat dan dapat di-truncate | Tidak berlaku          |
| 1024 px |  260 px | Tidak            | Terlihat dan dapat di-truncate | Tidak berlaku          |
| 768 px  |  260 px | Tidak            | Terlihat dan dapat di-truncate | Sidebar tertutup       |
| 390 px  |  260 px | Tidak            | Terlihat dan dapat di-truncate | Sidebar tertutup       |
| 320 px  |  260 px | Tidak            | Terlihat dan dapat di-truncate | Sidebar tertutup       |

Label panjang diuji dengan teks 75 karakter. Lebar visual label dibatasi
`159 px` dengan `scrollWidth` `409 px`; sidebar dan navigasi tetap memiliki
`scrollWidth` `259 px`, sehingga tidak menambah overflow.

### 7. Screenshot bukti

- `Docs/Issues/006-evidence/sidebar-desktop-expanded.png`
- `Docs/Issues/006-evidence/sidebar-desktop-active-submenu.png`
- `Docs/Issues/006-evidence/sidebar-mobile-expanded.png`
- `Docs/Issues/006-evidence/sidebar-keyboard-focus.png`
- `Docs/Issues/006-evidence/unknown-module-fallback.png`
- `Docs/Issues/006-evidence/verification.json`

Screenshot diambil dari aplikasi final yang benar-benar berjalan dan login
administrator, bukan mockup.

### 8. Hasil pemeriksaan

- Prettier `--check` pada seluruh file source yang berubah: berhasil.
- ESLint terarah pada seluruh file source yang berubah: berhasil tanpa temuan.
- Pencarian komentar label submenu lama: tidak ditemukan pada sidebar
  administrator.
- `vue-tsc --build`: masih gagal karena baseline error proyek di banyak modul
  lain. Pemeriksaan output terfilter untuk seluruh file issue tidak menemukan
  error baru.
- Build Vite melaporkan peringatan non-fatal mengenai data browser lawas,
  referensi `/images/pattern1.png`, dan chunk di atas 1000 kB. Tidak ada kegagalan
  kompilasi.

### 9. Production build final

Perintah resmi:

```text
npm run build
```

Koreksi regresi tab yang dilakukan setelah audit awal memerlukan satu build
final tambahan. Build pertama pada fase implementasi awal dan build kedua pada
fase koreksi masing-masing dijalankan satu kali tanpa pengulangan karena gagal.

```text
Build implementasi awal: 1 eksekusi, exit code 0, durasi dinding 53.04 detik
Build final koreksi: 1 eksekusi, exit code 0
Total eksekusi build issue: 2
Exit code: 0
Mulai build final koreksi: 2026-11-16T21:28:17.0062662+07:00
Selesai build final koreksi: 2026-11-16T21:29:19.1129017+07:00
Durasi dinding build final koreksi: 62.11 detik
Durasi Vite build final koreksi: 57.36 detik
Artefak: Frontend/dist/
```

Build final koreksi tidak diulang.

### 10. Pekerjaan tersisa dan risiko material

- Implementasi bisnis untuk statistik sekolah, riwayat pembayaran langganan,
  Role & Permission, backup/restore, dan daftar broker tetap berada di luar
  cakupan sampai spesifikasi dan backend tersedia.
- Baseline error type-check lintas proyek perlu ditangani pada issue terpisah.
- Peringatan ukuran chunk dan data browser lawas tetap ada dan tidak berasal dari
  perubahan navigasi ini.

### 11. Koreksi regresi tab setelah audit

Audit lanjutan menemukan bahwa `addTab()` sempat menggabungkan kelompok tab baru
dengan seluruh tab lama. Implementasi dikoreksi agar setiap pemilihan
menu/submenu tetap menjadi pergantian kelompok tab. Deduplikasi dilakukan pada
kelompok baru berdasarkan `path`, sehingga klik berulang tidak menambah tab.

Verifikasi browser aktual menghasilkan:

```text
Dashboard -> [Ringkasan, Statistik Sekolah]
Sekolah -> [Daftar Sekolah]
Sekolah diklik ulang -> [Daftar Sekolah]
Pembayaran -> [Riwayat Pembayaran Langganan, Daftar Broker]
Konfigurasi -> [Role & Permission]
```

Screenshot bukti telah diperbarui dari aplikasi final setelah koreksi. Dengan
demikian seluruh acceptance criteria yang tercantum di atas memiliki bukti akhir
dan issue dinyatakan selesai.
