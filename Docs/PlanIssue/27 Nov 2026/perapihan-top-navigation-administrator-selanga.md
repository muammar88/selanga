# Planning issue — Perapihan top navigation administrator Selanga

Tanggal: 27 November 2026.
Status: PLANNED — dokumen rencana; belum mengubah kode aplikasi.
Target: header top navigation administrator platform Selanga, sesuai screenshot pengguna.

## 1. Permintaan, keputusan, dan hasil yang dituju

Pengguna menilai desain area atas yang berisi tombol X, `SELANGA MANAGEMENT PORTAL`, dan `Admin Area Dashboard` masih kurang bagus. Pengguna meminta diskusi terlebih dahulu, kemudian meminta planning issue yang rinci agar dapat dijalankan AI lain dengan mudah.

Permintaan saat ini hanya membuat dokumen. Jangan menganggap dokumen ini sebagai instruksi untuk langsung mengubah aplikasi pada sesi penyusunannya.

Usulan desain dalam diskusi:

1. Latar polos agar tampilan lebih bersih.
2. Satu judul utama `Administrator Selanga`.
3. Hilangkan tulisan kecil `SELANGA MANAGEMENT PORTAL` yang berulang.
4. Rapikan tampilan tombol toggle sidebar, jarak, dan perataan vertikal.
5. Pertahankan fungsi akun di kanan.

**Status keputusan warna:** pengguna belum memilih antara navy dan terang. Permintaan sebelumnya untuk menyamakan warna dengan sidebar berlaku pada header di dalam sidebar, bukan top navigation ini. Jangan memindahkan keputusan tersebut ke top navigation secara otomatis.

**Rekomendasi default untuk rencana ini:** latar putih solid pada mode terang dan `gray-900` solid pada mode gelap. Ini meneruskan keluarga warna existing sambil menghapus transparansi dan dekorasi. Judul tunggal dan ukuran pada bagian 4 adalah rekomendasi implementasi, belum hasil persetujuan visual pengguna. Jika pengguna memberi arahan baru saat implementasi, arahan tersebut mengungguli default dokumen ini. Tidak perlu membangun dua varian atau pengaturan tema tambahan untuk pilihan yang belum dipilih.

Hasil visual yang dituju:

```text
[toggle sidebar]  Administrator Selanga                  [menu akun existing]
```

Di mobile sangat sempit, judul boleh disembunyikan untuk menjaga kedua kontrol tetap utuh, mengikuti pola responsif existing.

## 2. Temuan source dan alur perilaku

Semua path relatif terhadap root `D:\PROJECT\Selanga`. Baca ulang sebelum implementasi karena source dapat berubah.

| File | Temuan | Tanggung jawab dalam issue |
| --- | --- | --- |
| `Frontend/src/views/administrator/components/widgets/Header/HeaderArea.vue` | Pemilik markup top navigation. Root memakai `h-20`, latar transparan, backdrop blur, border, sticky, dan `z-40`. Ada satu lapisan titik serta tiga lingkaran blur besar. | Pemilik utama perubahan visual. |
| File yang sama, tombol sidebar | Sudah memakai `sidebarStore.toggleSidebar`, ikon `xmark` saat terbuka dan `bars` saat tertutup, `aria-controls`, `aria-expanded`, dan label dinamis. | Reuse perilaku ini; jangan membuat state atau handler baru. |
| File yang sama, judul | `Selanga Management Portal` memakai uppercase dan tracking 0,3 em. `Admin Area Dashboard` berada pada baris berikutnya. Wrapper `hidden sm:block`. | Ganti dengan judul tunggal dan jarak yang lebih rapi. |
| `Frontend/src/stores/sidebarStore.ts` | Satu store menyimpan status sidebar. Status awal berdasarkan lebar viewport >=1024. | Referensi perilaku; tidak perlu diubah. |
| `Frontend/src/views/administrator/components/AdministratorArea.vue` | Menggabungkan sidebar, overlay mobile, header, konten, dan modal. Offset desktop 260 px ditentukan di sini. | Referensi layout dan event; pertahankan. |
| `Frontend/src/views/administrator/components/widgets/Header/DropdownUser.vue` | Wrapper `AccountDropdown`, meneruskan event profil/logout. | Pertahankan kontrak event. |
| `Frontend/src/components/AccountDropdown.vue` | Komponen menu akun bersama. | Referensi ukuran/responsif, bukan target redesign. |
| `Frontend/src/views/administrator/components/widgets/Header/__tests__/HeaderArea.spec.ts` | Tes existing memeriksa menu akun, event profil/logout, dan tidak adanya tombol logout terpisah. | Jalankan dan perluas seperlunya untuk toggle. |
| `Frontend/src/views/sekolah/components/widgets/Header/HeaderArea.vue` | Memiliki markup `.dot-pattern` dan definisi CSS global dengan nama sama. | Jangan diubah atau dirusak karena pembersihan CSS administrator. |

Alur toggle: klik native button → `sidebarStore.toggleSidebar` → status berubah → ikon/aria header dan posisi sidebar mengikuti store → parent menyesuaikan offset desktop atau overlay mobile.

Alur akun: `AccountDropdown` → wrapper `DropdownUser` → emit `open-profile` / `open-logout` dari header → parent membuka modal terkait. Redesign tidak boleh memutus alur ini.

## 3. Batas cakupan dan invariant

- Hanya top navigation administrator platform yang dirapikan. Bukan sidebar, breadcrumb/session bar, halaman konten, atau header sekolah.
- Pertahankan store dan sumber status existing. Jangan menambahkan state lokal untuk ikon atau status sidebar.
- Pertahankan ikon X/bars yang sudah berfungsi; usulan ikon sesuai status sudah tersedia pada kode.
- Jangan menambahkan nama pengguna, jam, breadcrumb, badge role, pencarian, notifikasi, atau fitur lain di header ini.
- Pertahankan menu akun, event profil/logout, modal, aksesibilitas, dan perilaku di luar klik.
- Pertahankan root sticky, posisi top, dan urutan lapisan. Jangan menaikkan header di atas sidebar/overlay mobile untuk membuat tombol lebih mudah diklik.
- Jangan mengubah lebar sidebar, margin 260 px, breakpoint navigasi, atau routing.
- Gunakan utility/theme existing; tidak perlu library, aset gambar, komponen abstraksi, atau konfigurasi baru.
- Tidak mencakup backend, migrasi, autentikasi, commit, push, atau deploy.

## 4. Langkah implementasi berurutan

### Langkah 1 — Periksa kondisi awal dan instruksi

1. Baca instruksi repository/ancestor yang berlaku, termasuk `AGENTS.md` bila tersedia.
2. Jalankan `git status --short`; catat pekerjaan existing. Jangan melakukan reset atau menimpa perubahan pengguna.
3. Baca file pada bagian 2. Pastikan yang dibuka adalah header administrator, bukan header sekolah.
4. Pastikan top navigation belum diperbaiki oleh pekerjaan lain. Jika sudah, evaluasi kekurangan tersisa tanpa membuat implementasi kedua.
5. Cari penggunaan `.dot-pattern` di seluruh `Frontend/src` sebelum menghapus CSS global.
6. Jika browser/sesi tersedia, ambil screenshot awal desktop dan mobile. Catat kondisi sidebar terbuka/tertutup dan tema yang sedang aktif.

Output: daftar file yang perlu diubah dan konfirmasi batas issue. Jangan menjalankan build baseline hanya untuk mendokumentasikan desain.

### Langkah 2 — Sederhanakan latar pada pemiliknya

1. Edit `HeaderArea.vue` milik administrator.
2. Pada root header, ganti `bg-white/80 dark:bg-gray-900/80 backdrop-blur-md` menjadi `bg-white dark:bg-gray-900`.
3. Hapus elemen dekoratif `.dot-pattern` dari template header administrator.
4. Hapus ketiga elemen lingkaran absolut berukuran 700/500/900 px dan blur. Jangan sekadar mengurangi opacity karena lapisan besar tersebut tidak dibutuhkan lagi.
5. Pertahankan border bawah existing yang halus. Jangan menambahkan gradasi, glow, shadow besar, atau kartu latar baru.
6. Hapus blok style `.dot-pattern` dari file administrator jika sudah tidak digunakan di file tersebut. Jangan menghapus definisi/markup di header sekolah atau menambahkan aturan global yang mematikan `.dot-pattern` di seluruh aplikasi.

Output: top navigation berlatar solid, tanpa titik dan sorotan dekoratif.

### Langkah 3 — Rapikan tinggi dan layout

1. Ganti tinggi kaku `h-20` dengan layout berbasis konten: titik awal `min-h-16 shrink-0 py-3`. Ini menargetkan tinggi normal sekitar 64 px sekaligus memberi ruang bila teks membesar.
2. Pertahankan `px-4 lg:px-8`, `flex items-center justify-between`, `sticky top-0`, `z-40`, dan border existing.
3. Tambahkan gap antarkelompok, misalnya `gap-3`, agar area kiri tidak bertabrakan dengan akun.
4. Kelompok kiri memakai `flex min-w-0 items-center gap-3`. Kelompok akun kanan memakai `shrink-0` dan tetap mengikuti komponen akun existing.
5. Jangan menambahkan `overflow-hidden` pada root header karena berisiko memotong panel dropdown dan indikator fokus.
6. Jangan mengubah parent layout atau menambahkan offset baru untuk mengompensasi tinggi header.

Output: header lebih ringkas, sejajar vertikal, dan tidak mengurangi ruang akun.

### Langkah 4 — Jadikan identitas area satu judul

1. Hapus dua baris judul existing dalam kelompok kiri.
2. Tampilkan satu judul statis `Administrator Selanga`, tanpa uppercase, tanpa tracking lebar, dan tanpa subjudul pengganti.
3. Titik awal kelas: `hidden sm:block min-w-0 truncate text-sm font-semibold text-gray-800 dark:text-gray-100`.
4. Gunakan elemen teks biasa seperti `<p>` karena ini identitas area, bukan pengganti judul halaman konten.
5. Pertahankan kebijakan `hidden sm:block` agar judul tidak memaksa kontrol berdempetan di mobile sempit. Pada lebar >=640 px judul tampil jika ruang mencukupi; cek juga saat sidebar desktop terbuka.
6. Jangan mengubah judul menjadi breadcrumb dinamis; pekerjaan informasi sesi/breadcrumb memiliki planning tersendiri.

Output: satu identitas area yang mudah dibaca dan tidak berulang.

### Langkah 5 — Rapikan tombol tanpa mengganti perilaku

1. Pertahankan native `<button type="button">` dan handler `sidebarStore.toggleSidebar`.
2. Pertahankan target klik minimal 40 × 40 px. Tampilan ringkas tidak berarti mengecilkan area interaksi.
3. Gunakan `shrink-0 rounded-lg`, ikon sekitar 16–18 px, warna ikon `text-gray-600 dark:text-gray-300`, serta hover ringan dari utility existing.
4. Gunakan latar normal transparan dan hover `hover:bg-gray-100 dark:hover:bg-gray-800`; hilangkan border/latar kartu existing agar tombol tidak terlalu dominan.
5. Pertahankan ekspresi ikon existing (`xmark` saat terbuka, `bars` saat tertutup). Tidak perlu memasang dependency ikon atau membuat handler kedua.
6. Pertahankan `aria-controls="administrator-sidebar"`, `:aria-expanded`, dan kedua label dinamis existing.
7. Pastikan ikon dekoratif tidak menambah nama aksesibel yang berulang; label tombol menjadi nama aksesibelnya.
8. Tambahkan indikator `focus-visible` yang jelas, misalnya ring biru 2 px dengan offset dan warna offset sesuai tema. Jangan menghapus outline tanpa pengganti.
9. Jangan mengubah overlay mobile supaya toggle di top navigation bisa diklik ketika sidebar terbuka. Pengguna tetap memakai X dalam sidebar atau overlay untuk menutup sesuai desain existing.

Output: toggle lebih tenang secara visual, tetapi status, klik, keyboard, dan aria tetap konsisten.

### Langkah 6 — Tinjau integrasi akun dan diff

1. Pastikan pemanggilan `DropdownUser` beserta kedua event forwarding tetap ada dan hanya sekali.
2. Buka menu akun di browser; pastikan panel tidak terpotong oleh header atau tertutup konten.
3. Pastikan root header tidak membuat stacking context baru yang menutupi sidebar, overlay, atau modal.
4. Baca diff. Perubahan normal cukup pada template/style header dan tes perilaku terkait.
5. Jangan mengubah store, akun bersama, header sekolah, atau parent layout tanpa menemukan regresi konkret. Jika perlu perubahan tambahan, jelaskan penyebabnya dalam laporan.

Output: diff yang hanya menyelesaikan desain top navigation dan menjaga kontrak existing.

## 5. Verifikasi otomatis

Tambahkan satu pengujian perilaku toggle ke `HeaderArea.spec.ts`, menggunakan mount helper/pola createApp dan Pinia existing:

1. Gunakan instance Pinia yang sama untuk komponen dan `useSidebarStore`.
2. Atur status awal sidebar tertutup secara eksplisit agar tes tidak tergantung lebar window test runner.
3. Cari tombol berdasarkan `aria-controls="administrator-sidebar"`.
4. Periksa `aria-expanded="false"` dan label `Buka navigasi administrator`.
5. Klik, tunggu `nextTick`, lalu periksa store terbuka, `aria-expanded="true"`, dan label `Tutup navigasi administrator`.
6. Klik lagi, tunggu update, lalu periksa status kembali tertutup.
7. Pertahankan tes profil/logout existing. Jangan membuat tes snapshot besar atau tes yang hanya mencocokkan nama kelas dekorasi.

Dari direktori `Frontend`, jalankan:

```powershell
npm.cmd run test -- src/views/administrator/components/widgets/Header/__tests__/HeaderArea.spec.ts src/views/administrator/components/widgets/Header/__tests__/DropdownUser.spec.ts src/views/administrator/components/widgets/Sidebar/__tests__/SidebarArea.spec.ts
npm.cmd run build
```

Jalankan tes terarah lalu satu build setelah perubahan final. Jika runner/dependency gagal tersedia, catat error aktual; jangan menyebut tes lulus. Jangan menambah dependency hanya untuk memeriksa perubahan warna.

Tes jsdom membuktikan kontrak interaksi dan event, bukan hasil visual. Pemeriksaan browser berikut tetap diperlukan.

## 6. Verifikasi browser dan bukti

| Skenario | Langkah | Hasil yang harus terlihat |
| --- | --- | --- |
| Desktop 1440 × 900, sidebar terbuka | Lihat header dan toggle. | Satu judul, latar polos, tinggi ringkas, kontrol sejajar, akun tetap di kanan. |
| Desktop sidebar tertutup | Klik toggle dan tunggu transisi. | Konten melebar tanpa celah baru; ikon dan label status mengikuti store. |
| Mobile 390 × 844 dan lebar 320 px | Buka/tutup sidebar dan lihat header saat tertutup. | Toggle serta akun utuh, judul tersembunyi sesuai breakpoint, tidak ada overflow horizontal. |
| Lebar 640 dan 1024 px | Periksa sekitar breakpoint judul/sidebar. | Judul tidak menabrak akun; layout tidak meloncat menjadi bertumpuk. |
| Menu akun | Buka dropdown, pilih Edit Profil; tutup modal; ulangi membuka dialog Logout tanpa mengonfirmasi logout. | Panel dan modal terlihat; masing-masing aksi terbuka sekali; perilaku akun tetap sama. |
| Keyboard | Tab ke toggle/akun, aktifkan dengan Enter/Space, periksa Escape pada dropdown sesuai kontrak existing. | Fokus terlihat dan tidak terpotong; kontrol dapat digunakan. |
| Tema terang/gelap | Ulangi tampilan dan dropdown. | Latar/teks/hover/fokus kontras; tidak ada sisa glow atau titik. |
| Zoom 200% | Periksa judul, toggle, akun, dan panel dropdown. | Header dapat tumbuh bila diperlukan, kontrol tidak bertabrakan atau terpotong. |
| Header sekolah | Buka area sekolah jika tersedia. | Desain existing tidak ikut berubah karena penghapusan CSS administrator. |

Periksa computed background header: rekomendasi default adalah putih solid pada mode terang dan `gray-900` pada gelap. Periksa minimal kontras teks 4,5:1 serta ikon/kontrol 3:1 terhadap latar aktual. Gunakan hasil browser, bukan asumsi dari nama kelas saja.

Simpan screenshot sebelum/sesudah desktop serta sesudah mobile dan gelap, misalnya dalam subfolder `top-navigation-administrator-evidence` di folder planning ini. Hindari menampilkan data akun sensitif.

Jika browser atau sesi tidak tersedia, tulis pemeriksaan visual sebagai BELUM DIVERIFIKASI dan sebutkan skenario yang belum dijalankan. Jangan menyamakan build berhasil dengan desain yang sudah terbukti di browser.

## 7. Kriteria selesai

- [ ] Latar polos, tanpa pola titik dan tiga lingkaran glow di header administrator.
- [ ] Satu judul `Administrator Selanga`, tanpa subjudul berulang atau tracking berlebihan.
- [ ] Tinggi/layout lebih ringkas dan tetap aman saat zoom.
- [ ] Toggle tetap minimal 40 × 40 px, dapat dioperasikan lewat keyboard, dan status/ikon/aria sinkron dengan store.
- [ ] Akun, dropdown, profil, dan dialog logout tetap bekerja.
- [ ] Desktop/mobile/tema terang/gelap diperiksa tanpa overflow atau overlap.
- [ ] Tidak ada regresi pada sidebar, breadcrumb, header sekolah, atau layout konten.
- [ ] Tes terarah dan build berhasil; keterbatasan verifikasi dicatat secara jujur.
- [ ] Bukti visual dan ringkasan implementasi ditambahkan setelah pekerjaan dilakukan.

## 8. Laporan akhir dan rollback

Setelah implementasi, laporkan file yang berubah, desain final yang dipakai, hasil tes/build, lokasi screenshot, dan keterbatasan yang masih ada. Jangan mengklaim warna default sebagai keputusan eksplisit pengguna. Ubah status menjadi DONE hanya bila kriteria wajib sudah terbukti.

Rollback hanya diff milik issue ini pada header dan tes terkait. Jangan reset keseluruhan file jika ada perubahan lain. Tidak ada perubahan data atau prosedur server pada pekerjaan ini.
