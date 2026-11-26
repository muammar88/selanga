# Issue 065 - Gunakan ikon dari seed pada submenu sidebar

## Status dan tujuan

- Status: `DONE` - implementasi, tiga audit, tes terarah, dan satu build final selesai.
- Tanggal: 26 November 2026.
- Cakupan: sidebar frontend administrator platform dan sekolah.
- Audit pelaksanaan: `3/3`.
- Build pelaksanaan: `1/1`.

Submenu harus menampilkan ikon miliknya sendiri dari field `icon` yang ditentukan seed dan dikirim API. Gaya ikon mengikuti menu utama, tetapi ukuran dan indentasi tetap membedakan hierarki. Maksud "sama seperti menu" adalah menggunakan mekanisme render/pemetaan ikon menu, bukan menyalin ikon parent ke semua submenu.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, `git status --short`, dan diff file terkait sebelum mengedit. Jangan menimpa perubahan pekerjaan lain, menjalankan reset/clean/stash, atau merapikan seluruh repository.
2. Langsung implementasikan sampai selesai. Jangan berhenti pada rencana atau terlalu banyak bertanya. Gunakan keputusan dalam issue ini dan pola existing untuk pilihan teknis rutin.
3. Bertanya hanya bila ada keputusan material tentang keamanan, data nyata, biaya, atau tindakan sulit dibalik yang belum diizinkan. Tidak perlu menanyakan ulang ukuran ikon, pilihan helper existing, atau izin mengedit dan menjalankan tes lokal terisolasi.
4. Telusuri alur seed -> database -> respons API -> tipe frontend -> sidebar sebelum mengedit. Perluas pemilik perilaku existing; jangan menambah dependency, sistem ikon kedua, atau refactor besar tanpa kebutuhan.
5. Setelah implementasi awal, lakukan tepat **TIGA putaran pengecekan seluruh issue**, berurutan. Jika menemukan langkah yang belum dikerjakan atau hasil salah, **langsung kerjakan dan verifikasi bagian terdampak**. Jangan hanya menuliskan saran untuk dikerjakan nanti. Perbaikan tidak mengulang hitungan audit dari nol.
6. Tiga putaran adalah tiga audit, **bukan tiga build**. Tidak perlu mengulang tes yang sama tanpa perubahan atau temuan baru.
7. Jalankan **SATU percobaan build aplikasi TOTAL, hanya di akhir**, setelah implementasi, tiga audit, dan tes relevan selesai: `npm.cmd run build` dari direktori `Frontend` pada Windows. Di Linux gunakan `npm run build` sebagai pengganti, bukan tambahan.
8. Jangan menjalankan build selama audit, `build-only`, `vite build` terpisah, build Backend/Mobile/Docker, atau memicu CI sebagai build tambahan. Tes terarah dan pemeriksaan tanpa menghasilkan bundle diperbolehkan sebelum build akhir.
9. Jika build akhir gagal, hitungan tetap `1/1`. Perbaiki penyebab dalam lingkup issue dan lakukan pemeriksaan tanpa build; jangan diam-diam build kedua. Laporkan bahwa build setelah perbaikan belum terverifikasi dan jangan mengklaim verifikasi penuh.
10. Jangan commit, push, deploy, menjalankan reset database, seed lengkap, atau menulis database produksi. Issue ini meminta implementasi lokal dan bukti lokal. Tidak perlu menjalankan database sungguhan untuk membuktikan pemetaan ikon.

## Temuan awal dan lokasi yang perlu dibaca

Temuan berikut berasal dari pembacaan source saat issue dibuat. Periksa kembali karena pekerjaan lain dapat mengubah source.

| File | Temuan / tanggung jawab |
| --- | --- |
| `Frontend/src/views/administrator/components/widgets/Sidebar/SidebarArea.vue` | Menu memakai `resolveNavigationIcon(menu.icon)`, tetapi submenu memakai `<IconCircle size="8" ... />` secara tetap. |
| `Frontend/src/views/administrator/components/widgets/Sidebar/navigationIcons.ts` | Pemetaan eksplisit nama ikon, normalisasi nama, dan fallback `IconLayoutGrid`. Sudah memiliki padanan untuk keempat nama ikon seed submenu admin. |
| `Frontend/src/views/sekolah/components/widgets/Sidebar/SidebarArea.vue` | Menu memakai `resolveTablerIcon(menu.icon)`, tetapi submenu memakai `<IconCircle size="8" ... />` secara tetap. |
| `Frontend/src/utils/tablerIcon.ts` | Resolver Tabler dinamis dengan normalisasi, cache komponen stabil, dan fallback `IconQuestionMark`. Jangan merusak referensi komponen stabil atau pemakai lain. |
| `Frontend/src/types/navigation.ts` | `NavigationSubmenu` sudah memiliki `icon: string`. |
| `Backend/seeds/subMenu.seed.ts` | Seed submenu sekolah sudah mengisi `icon`, dan membawa nilainya saat create/update. |
| `Backend/seeds/subMenuAdmin.seed.ts` | Seed submenu admin sudah mengisi `icon`: `building`, `money-bill`, `computer`, `screwdriver-wrench`. |
| `Backend/src/administrator/administrator.service.ts` | Pemetaan submenu memakai spread `...sub`, sehingga field ikon existing ikut dikirim. |
| `Backend/src/sekolah/sekolah.service.ts` | Pemetaan submenu memakai spread `...sub`, dengan filter akses existing. |
| `Frontend/src/utils/__tests__/tablerIcon.spec.ts` | Tes resolver existing mencakup referensi stabil dan fallback; belum membuktikan seluruh ikon seed submenu. |
| `Frontend/vitest.config.ts`, `Frontend/package.json` | Vitest dengan jsdom, pola tes `src/**/__tests__/**/*.spec.ts`; build aplikasi menggunakan Vite. |

Kelemahan yang harus diselesaikan:

1. Field ikon submenu tersedia tetapi diabaikan tampilan pada kedua sidebar.
2. Dukungan semua nama ikon seed belum dibuktikan. Resolver admin menggunakan alias nama lama, sedangkan resolver sekolah mengubah nama menjadi export Tabler; keduanya tidak boleh dianggap saling menggantikan begitu saja.
3. Fallback dapat menyembunyikan nama ikon yang tidak didukung. Tes tidak boleh hanya membuktikan bahwa resolver mengembalikan suatu komponen.

## Batas perilaku

- Gunakan `sub.icon` dari respons navigasi sebagai sumber ikon submenu, bukan ikon parent, nama submenu, ID, atau array indeks.
- Semua nilai ikon submenu seed yang sah harus menghasilkan ikon yang dimaksud, bukan fallback.
- Untuk nilai kosong, null/undefined saat runtime, atau tidak dikenal, gunakan fallback existing dengan aman. Jangan mengosongkan seluruh sidebar atau melempar error render.
- Pertahankan label, urutan menu/submenu, route/tab yang dibuka, penanda aktif, buka/tutup sidebar, dan filter hak akses.
- Jangan mengubah ID, nama, path, parent, relasi tab, maupun aturan akses seed hanya untuk mengganti tampilan ikon.
- Tidak perlu migrasi database atau perubahan API jika pemeriksaan ulang membuktikan field ikon sudah diteruskan.
- Pertahankan resolver masing-masing area selama sudah mencukupi. Jangan menggabungkannya menjadi refactor besar untuk issue kecil ini.

## Langkah implementasi

### 1. Pastikan alur data dan daftar ikon aktual

1. Baca file dalam tabel dan import/helper navigasi yang dipakai kedua sidebar.
2. Pastikan `icon` tidak dibuang oleh normalisasi data frontend sebelum sampai ke `menu.submenus`. Jika ada pembuangan yang benar-benar terjadi, perbaiki pada pemilik transformasi tersebut.
3. Kumpulkan semua nama ikon unik dari kedua seed submenu, bukan hanya contoh pertama. Saat ditulis, seed sekolah berisi `user-check`, `calendar-check`, `users-group`, `school`, `building-community`, `books`, `cash`, `news`, `building-bank`, `user-plus`, `report-analytics`, `report`, `settings`, `users`, `logs`, `brand-telegram`, dan `api`.
4. Cocokkan masing-masing nama dengan export komponen dalam versi `@tabler/icons-vue` yang benar-benar terpasang atau terkunci. Nama yang terlihat masuk akal belum tentu tersedia. Jangan menganggap `logs` atau nama lainnya bermasalah tanpa pemeriksaan.
5. Catat tabel singkat nama seed -> komponen yang diharapkan -> resolver yang digunakan dalam bukti pelaksanaan.

### 2. Pastikan resolver mendukung nama seed

1. Untuk administrator, gunakan `resolveNavigationIcon` existing. Verifikasi `building` -> `IconBuilding`, `money-bill` -> `IconCash`, `computer` -> `IconDeviceDesktop`, dan `screwdriver-wrench` -> `IconTools`.
2. Untuk sekolah, gunakan `resolveTablerIcon` existing. Jika semua nama seed dikenali dengan benar, tidak perlu mengubah helper.
3. Jika ada nama seed lama/tidak tersedia, tambahkan alias terbatas pada resolver yang bertanggung jawab menuju ikon Tabler terpasang yang paling sesuai. Pertahankan nama seed existing bila alias cukup, agar data database lama langsung didukung tanpa reseed.
4. Jangan mengganti resolver admin begitu saja dengan resolver dinamis: nama seperti `computer` dan `money-bill` memerlukan padanan eksplisit. Jangan menyalin tabel alias ke komponen sidebar.
5. Pertahankan normalisasi dan fallback existing. Perubahan helper harus kompatibel dengan menu utama dan pemakai lain.

### 3. Render ikon submenu di dua sidebar

1. Di sidebar administrator, ganti elemen lingkaran tetap dengan komponen dinamis yang memanggil `resolveNavigationIcon(sub.icon)`.
2. Di sidebar sekolah, lakukan hal setara menggunakan `resolveTablerIcon(sub.icon)`.
3. Gunakan ukuran awal 16 px untuk submenu; pertahankan ikon menu utama existing. Gunakan ketebalan garis yang konsisten dengan ikon menu. Sesuaikan kecil hanya jika pemeriksaan tampilan membuktikan perlu.
4. Pastikan ikon tidak menyusut (`shrink-0` atau pola setara), teks panjang tetap rapi, dan indentasi submenu tetap terlihat.
5. Ikon mengikuti warna normal/hover/aktif melalui `currentColor`. Pertahankan kontras dan indikator aktif existing.
6. Ikon bersifat dekoratif: beri `aria-hidden="true"`; label teks tombol tetap menjadi nama yang dibaca pembaca layar.
7. Hapus import `IconCircle` hanya jika sudah tidak dipakai di file tersebut. Pertahankan ikon chevron/tutup dan atribut aksesibilitas existing.
8. Jangan mengubah event klik, `openTabGroup`, status expanded, `aria-expanded`, `aria-controls`, `aria-current`, atau perilaku keyboard yang sudah ada.

### 4. Tambahkan bukti regresi terarah

1. Perluas tes resolver existing dan tambahkan tes resolver admin bila belum ada, mengikuti pola Vitest repository.
2. Buktikan setiap nama ikon seed submenu saat ini menghasilkan komponen yang diharapkan. Bandingkan dengan export Tabler yang benar; jangan hanya memakai `toBeTruthy()` atau membandingkan resolver dengan dirinya sendiri.
3. Sertakan kasus ikon tidak dikenal, string kosong, null, dan undefined yang jatuh ke fallback aman. Pertahankan tes komponen stabil existing.
4. Gunakan data seed sebagai sumber cakupan bila dapat dilakukan secara kecil dan terisolasi. Jangan mengimpor entry point seed yang membuka database atau mengeksekusi seed otomatis. Alternatif sederhana: fixture daftar nama aktual yang jelas asalnya dan dibandingkan dengan definisi seed lewat pemeriksaan source terarah.
5. Tambahkan pengujian render terarah untuk masing-masing sidebar memakai pola tes Vue existing. Gunakan dua submenu dengan ikon berbeda; buktikan komponen yang benar tampil dari `sub.icon`, label tetap ada, dan klik tetap membuka tab yang sama. Isolasi router/store/layanan dengan mock yang diperlukan; jangan mengakses API nyata.
6. Sertakan minimal satu submenu dengan ikon tidak dikenal dalam bukti render agar fallback terbukti tidak merusak tampilan.
7. Jalankan tes yang diubah/ditambahkan dan tes resolver existing dengan `npm.cmd run test -- <path-tes-1> <path-tes-2> ...` dari `Frontend`. Isi path nyata, jangan mengeksekusi placeholder. Tes sidebar boleh disertakan dalam satu pemanggilan yang sama.
8. Jangan menjalankan seluruh suite tiga kali. Ulangi tes terdampak hanya setelah perubahan, kegagalan, atau temuan baru yang membutuhkan pembuktian.

### 5. Periksa tampilan dan interaksi tanpa build

1. Jika browser/runtime lokal tersedia, gunakan dev server existing untuk memeriksa sidebar administrator dan sekolah. Dev server bukan build produksi.
2. Periksa desktop serta layar sempit sekitar 360 px, menu terbuka/tertutup, submenu aktif/nonaktif, hover, fokus keyboard, dan label panjang.
3. Pastikan ikon berbeda sesuai submenu, sejajar, tidak terpotong, dan tidak menghilangkan area klik atau indikator aktif.
4. Pastikan menu utama tetap benar dan chevron masih menunjukkan buka/tutup menu. Tidak ada perubahan akses menu untuk pengguna terbatas.
5. Jangan mengklaim pemeriksaan browser dilakukan jika tidak tersedia. Gunakan tes render sebagai bukti yang tersedia dan catat keterbatasan visual secara jujur.

## Tiga putaran pengecekan wajib sebelum build

Pada **setiap** putaran, baca ulang seluruh langkah dan kriteria penerimaan. Fokus di bawah membantu pemeriksaan, tetapi tidak menggantikan pemeriksaan seluruh issue. Temuan yang bisa ditangani dalam lingkup pekerjaan harus langsung diperbaiki, kemudian diverifikasi tanpa build.

### Audit 1 - kelengkapan fungsi

- Telusuri lagi seed -> API -> data frontend -> kedua sidebar.
- Cocokkan semua nama ikon aktual dengan komponen yang benar, termasuk alias admin.
- Pastikan submenu membaca `sub.icon`, bukan ikon parent atau lingkaran tetap.
- Selesaikan pekerjaan tertinggal, catat bukti dan temuan, lalu ubah penghitung menjadi `1/3`.

### Audit 2 - regresi dan ketahanan

- Periksa fallback untuk data tidak dikenal/kosong dan kompatibilitas resolver dengan pemakai existing.
- Periksa klik tab, aktif/expanded, akses pengguna, label, keyboard, dan atribut aksesibilitas.
- Periksa ukuran, warna, indentasi, label panjang, serta desktop/mobile dari bukti yang tersedia.
- Langsung perbaiki temuan dan jalankan tes terdampak; catat hasil `2/3`.

### Audit 3 - kesiapan final

- Baca ulang seluruh issue dan diff final, bukan hanya daftar perubahan yang diingat.
- Pastikan tes membuktikan komponen ikon yang dimaksud dan kedua sidebar benar-benar menggunakan field submenu.
- Pastikan tidak ada perubahan database/seed bisnis, akses, route, dependency, atau pekerjaan lain yang tidak diperlukan.
- Tutup langkah yang masih tertinggal dan dapat dikerjakan; catat hambatan nyata serta hasil `3/3`.
- Pastikan penghitung build masih `0/1`. Jangan menjalankan build di dalam audit.

## Satu build final

Setelah ketiga audit selesai dan tes relevan lulus, jalankan **sekali** dari `Frontend`:

```powershell
npm.cmd run build
```

Catat command, exit code, dan ringkasan hasil; ubah penghitung menjadi `1/1` baik sukses maupun gagal. Jangan menjalankan build kedua atau build proyek lain. Jika gagal karena kondisi existing/lingkungan, jelaskan bukti penyebab dan batas verifikasi; tangani perbaikan yang memang termasuk lingkup issue tanpa menyatakan build lulus setelah perubahan yang belum dibuild.

## Kriteria penerimaan

- [x] Sidebar administrator dan sekolah menampilkan ikon submenu dari `sub.icon` dengan mekanisme yang sama seperti menu masing-masing area.
- [x] Semua nama ikon seed submenu aktual dipetakan ke komponen yang dimaksud; tidak ada yang diam-diam memakai fallback.
- [x] Nama ikon kosong/tidak dikenal aman dan memakai fallback existing.
- [x] Ukuran submenu, indentasi, warna aktif/hover, label panjang, serta tampilan desktop/mobile diperiksa sesuai bukti yang tersedia.
- [x] Klik submenu, pembukaan tab, status aktif/expanded, keyboard, dan atribut aksesibilitas tetap benar.
- [x] Menu utama dan pemakai resolver existing tidak mengalami regresi.
- [x] Tidak ada perubahan ID, route, parent, relasi tab, hak akses, atau reseed yang tidak diperlukan.
- [x] Tes resolver dan render kedua sidebar memberikan bukti terarah dan hasil aktual dicatat.
- [x] Tiga audit seluruh issue selesai; pekerjaan tertinggal langsung ditangani sejauh dapat dikerjakan dalam lingkup izin.
- [x] Hanya satu percobaan build Frontend dilakukan di akhir; hasilnya dilaporkan jujur.

## Bukti pelaksanaan

### Perubahan

- `Frontend/src/views/administrator/components/widgets/Sidebar/SidebarArea.vue` memakai `resolveNavigationIcon(sub.icon)`, ukuran 16, `shrink-0`, dan `aria-hidden`.
- `Frontend/src/views/sekolah/components/widgets/Sidebar/SidebarArea.vue` memakai `resolveTablerIcon(sub.icon)` dengan perilaku visual dan aksesibilitas yang setara; label panjang memakai `truncate` dan container navigasi mencegah overflow horizontal.
- Resolver, seed bisnis, service API, tipe navigasi, route, ID, relasi tab, dan aturan akses tidak diubah.
- Tes baru mencakup resolver admin, seluruh ikon seed sekolah, fallback, render kedua sidebar, status aktif/expanded, klik tab, label panjang, serta penutupan sidebar pada viewport 360 px.

### Pemetaan ikon seed

| Area | Nilai seed | Komponen yang diharapkan | Resolver |
| --- | --- | --- | --- |
| Administrator | `building` | `IconBuilding` | `resolveNavigationIcon` |
| Administrator | `money-bill` | `IconCash` | `resolveNavigationIcon` |
| Administrator | `computer` | `IconDeviceDesktop` | `resolveNavigationIcon` |
| Administrator | `screwdriver-wrench` | `IconTools` | `resolveNavigationIcon` |
| Sekolah | `user-check` | `IconUserCheck` | `resolveTablerIcon` |
| Sekolah | `calendar-check` | `IconCalendarCheck` | `resolveTablerIcon` |
| Sekolah | `users-group` | `IconUsersGroup` | `resolveTablerIcon` |
| Sekolah | `school` | `IconSchool` | `resolveTablerIcon` |
| Sekolah | `building-community` | `IconBuildingCommunity` | `resolveTablerIcon` |
| Sekolah | `books` | `IconBooks` | `resolveTablerIcon` |
| Sekolah | `cash` | `IconCash` | `resolveTablerIcon` |
| Sekolah | `news` | `IconNews` | `resolveTablerIcon` |
| Sekolah | `building-bank` | `IconBuildingBank` | `resolveTablerIcon` |
| Sekolah | `user-plus` | `IconUserPlus` | `resolveTablerIcon` |
| Sekolah | `report-analytics` | `IconReportAnalytics` | `resolveTablerIcon` |
| Sekolah | `report` | `IconReport` | `resolveTablerIcon` |
| Sekolah | `settings` | `IconSettings` | `resolveTablerIcon` |
| Sekolah | `users` | `IconUsers` | `resolveTablerIcon` |
| Sekolah | `logs` | `IconLogs` | `resolveTablerIcon` |
| Sekolah | `brand-telegram` | `IconBrandTelegram` | `resolveTablerIcon` |
| Sekolah | `api` | `IconApi` | `resolveTablerIcon` |

Fallback administrator adalah `IconLayoutGrid`; fallback sekolah adalah `IconQuestionMark`. Keduanya diuji untuk string kosong, `null`, `undefined`, dan nama tidak dikenal.

### Tes dan pemeriksaan

```powershell
npm.cmd run test -- src/views/administrator/components/widgets/Sidebar/__tests__/navigationIcons.spec.ts src/views/administrator/components/widgets/Sidebar/__tests__/SidebarArea.spec.ts src/views/sekolah/components/widgets/Sidebar/__tests__/SidebarArea.spec.ts src/utils/__tests__/tablerIcon.spec.ts src/views/administrator/components/widgets/Content/__tests__/ContentViews.spec.ts src/views/sekolah/components/widgets/Content/__tests__/ContentViews.spec.ts src/views/sekolah/components/__tests__/DashboardArea.spec.ts
```

Hasil akhir: exit code `0`, `7` file tes lulus, `32/32` tes lulus. Pemeriksaan render memakai jsdom pada viewport 1280 px dan 360 px; browser visual/dev server tidak tersedia, sehingga hover dan tampilan piksel tidak diklaim telah diperiksa secara manual.

Pemeriksaan tambahan `npm.cmd run type-check` masih gagal pada error lama di banyak file di luar perubahan issue ini. Tidak ada error yang menunjuk file sidebar/resolver yang diubah; pemeriksaan ini bukan bagian dari satu build final.

### Hasil audit

- Audit 1 `1/3`: alur seed -> service -> respons -> tipe -> sidebar lengkap karena service memakai spread `...sub`; semua ikon seed memiliki pemetaan eksak dan tidak ada lagi `IconCircle` pada submenu.
- Audit 2 `2/3`: satu ekspektasi kelas SVG admin salah saat tes awal (`computer` memang menjadi `IconDeviceDesktop`), langsung diperbaiki. Bukti tambahan untuk aksesibilitas, label panjang, dan penutupan sidebar mobile ditambahkan; tes relevan lulus 32/32.
- Audit 3 `3/3`: diff dan seluruh kriteria dibaca ulang. Tidak ada perubahan database/seed bisnis, akses, route, dependency, atau pekerjaan lain yang tidak diperlukan. Build saat audit masih `0/1`.

### Build final

```powershell
npm.cmd run build
```

Dijalankan satu kali dari `Frontend` setelah audit `3/3`: exit code `0`, Vite berhasil mentransformasi `8.116` modul dan menyelesaikan build dalam sekitar `1m 9s`. Peringatan yang muncul hanya terkait resolusi runtime `pattern1.png`, browser data yang usang, dan ukuran chunk; tidak ada kegagalan build.

## Laporan akhir AI pelaksana

Perbarui status dan checklist sesuai bukti aktual. Laporkan secara ringkas:

1. Perilaku dan file yang berubah serta tabel kecocokan ikon seed.
2. Command tes dan hasilnya; bukti render/browser serta keterbatasannya.
3. Temuan dan tindakan perbaikan Audit 1, Audit 2, dan Audit 3.
4. Command dan hasil satu build final (`1/1`).
5. Pekerjaan yang benar-benar terhambat bila ada, tanpa mengklaim semua selesai ketika kriteria belum terpenuhi.

Jangan berhenti hanya dengan daftar "perlu diperbaiki" jika perbaikannya dapat langsung dilakukan. Jangan meminta pengguna mengulang keputusan rutin yang sudah ditetapkan dalam issue ini.
