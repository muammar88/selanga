# Planning issue — Warna header sidebar administrator menyatu dengan sidebar

Tanggal: 27 November 2026.
Status: PLANNED — hanya rencana; belum mengubah kode aplikasi.
Target: sidebar administrator platform Selanga.

## 1. Permintaan dan hasil akhir

Pengguna meminta warna header sidebar disamakan dengan warna sidebar sendiri. Header yang dimaksud adalah area logo dan tulisan `Selanga-Panel` di bagian atas sidebar, bukan top navigation yang berisi `SELANGA MANAGEMENT PORTAL` dan `Admin Area Dashboard`.

Hasil yang dituju:

- Header memakai warna navy sidebar existing, tanpa blok putih atau sorotan warna dekoratif.
- Logo existing tetap digunakan; tulisan `Selanga-Panel` berwarna putih agar terbaca.
- Tombol tutup mobile tetap terlihat, dapat dioperasikan, dan memiliki indikator fokus.
- Ukuran, posisi, navigasi, dan perilaku sidebar tetap mengikuti implementasi existing.

Dokumen ini tidak mencakup desain top navigation. Permintaan diskusi top navigation berikutnya adalah pekerjaan berbeda.

## 2. Temuan kode dan pemilik perubahan

Semua path berikut relatif terhadap `D:\PROJECT\Selanga`. Baca ulang sebelum implementasi karena source dapat berubah.

| File | Kondisi saat perencanaan | Tindakan |
| --- | --- | --- |
| `Frontend/src/views/administrator/components/widgets/Sidebar/SidebarArea.vue` | Root aside memakai `bg-seulanga-navy`. Header memakai `p-6 overflow-hidden border-b bg-white border-white/5`. | Ubah presentasi header pada komponen ini. |
| File yang sama, dekorasi di dalam header | Ada lingkaran absolut dengan `bg-blue-400/20` dan `blur-[100px]`. | Hapus elemen dekorasi agar warna header sama dengan sidebar. |
| File yang sama, teks merek | Teks `Selanga-Panel` memakai `text-seulanga-navy`. | Ganti menjadi `text-white`. |
| File yang sama, tombol `.sidebar-close` | Ikon X, label aksesibel, handler close, dan `lg:hidden` sudah tersedia. Ada aturan `:focus-visible`. | Pertahankan perilaku dan indikator fokus; sesuaikan background tombol untuk navy. |
| `Frontend/tailwind.config.js` | Token `seulanga.navy` bernilai `#0f2155`. | Referensi warna saja, tidak perlu diubah. |
| `Frontend/src/assets/images/brand/selanga-logo.png` | Aset logo yang diimpor komponen saat ini. | Pertahankan file dan import. |
| `Frontend/src/views/administrator/components/widgets/Sidebar/__tests__/SidebarArea.spec.ts` | Tes existing menguji ikon submenu, tab aktif, aria, dan penutupan sidebar mobile setelah navigasi. | Jalankan sebagai pemeriksaan regresi. |
| `Frontend/vitest.config.ts` | Tes Vue memakai Vitest dan jsdom. | Gunakan runner existing. |

Alur perilaku existing: store menentukan status buka/tutup aside; tombol X memanggil `sidebarStore.closeSidebar`; tombol X hanya tampil di bawah breakpoint `lg`; tombol menu/submenu mengatur tab serta penutupan pada mobile. Perubahan warna tidak membutuhkan perubahan alur tersebut.

## 3. Batas cakupan dan invariant

1. Hanya presentasi header sidebar administrator platform yang diubah.
2. Jangan mengubah sidebar sekolah, top navigation, footer profil, menu, tab, store, breakpoint, lebar 260 px, offset konten, atau posisi fixed aside.
3. Jangan menambahkan library, komponen bersama, konfigurasi tema, API, atau aset logo baru untuk perubahan ini.
4. Jangan mengubah nama merek, ukuran logo 44 × 44 px, tipografi, atau padding header tanpa temuan nyata bahwa diperlukan untuk mencegah pemotongan.
5. Alt logo, label tombol tutup, native button, handler close, visibilitas mobile, dan fokus keyboard harus tetap bekerja.
6. Tidak mencakup backend, database, commit, push, atau deploy.
7. Jangan membawa kewajiban audit/build dari issue lain yang tidak termasuk pekerjaan ini.

## 4. Langkah implementasi

### Langkah 1 — Periksa instruksi dan kondisi awal

1. Baca instruksi repository/ancestor yang berlaku, termasuk `AGENTS.md` bila tersedia.
2. Jalankan `git status --short`. Catat perubahan yang sudah ada dan jangan menimpanya.
3. Baca komponen administrator dan token warna pada tabel bagian 2. Pastikan tidak salah membuka komponen sekolah yang namanya serupa.
4. Periksa apakah perubahan ini sudah diterapkan oleh pekerjaan lain. Bila sudah memenuhi kriteria, jangan menambah implementasi kedua.
5. Jika browser aplikasi tersedia, ambil screenshot awal sidebar terbuka di desktop dan mobile. Gunakan sesi administrator yang sah; jangan menaruh kredensial dalam dokumen/screenshot.

Output: konfirmasi komponen pemilik, warna sidebar aktual, serta kondisi awal.

### Langkah 2 — Samakan latar header dengan sidebar

1. Cari komentar `<!-- Sidebar Header -->` pada komponen administrator.
2. Pada wrapper header, ganti `bg-white` dengan `bg-seulanga-navy`. Gunakan token yang sama dengan root aside, jangan menyalin nilai hex ke CSS baru.
3. Hapus elemen lingkaran dekoratif yang memiliki `absolute -top-24`, `bg-blue-400/20`, dan blur. Mengganti background saja belum cukup bila sorotan ini masih tampil.
4. Pertahankan padding dan susunan flex existing. Border bawah tipis `border-white/5` boleh tetap sebagai pemisah halus; tidak perlu menambah border/shadow baru.
5. Jangan menambahkan gradasi, glow, gambar latar, atau kartu berwarna lain pada header.

Output: bidang utama header dan sidebar menggunakan navy yang sama.

### Langkah 3 — Sesuaikan tulisan dan tombol tutup

1. Pada span `Selanga-Panel`, ganti `text-seulanga-navy` menjadi `text-white`; pertahankan teks dan kelas tipografi existing.
2. Pertahankan aset logo, `alt="Logo Selanga"`, serta `w-11 h-11 object-contain`. Jangan memberi filter yang mengubah warna logo.
3. Pada `.sidebar-close`, ganti latar normal `bg-seulanga-navy` menjadi `bg-white/10`, pertahankan `text-white`, dan gunakan `hover:bg-white/20` menggantikan hover biru existing agar tombol selaras dengan header.
4. Pertahankan `type="button"`, aria-label, `IconX`, `lg:hidden`, ukuran tombol, dan handler `sidebarStore.closeSidebar`.
5. Pertahankan aturan `.sidebar-close:focus-visible` existing. Jangan menghapus outline atau menjadikan ikon dekoratif sebagai target klik pengganti button.
6. Periksa hasil di lebar mobile. Bila merek terpotong, cek flex shrink logo; tambahkan `shrink-0` pada gambar hanya bila penyusutan benar-benar ditemukan. Jangan memperlebar sidebar atau mengubah teks untuk menyelesaikannya.

Output: merek terbaca dan kontrol mobile terlihat di atas navy.

### Langkah 4 — Tinjau diff

1. Baca diff komponen. Perubahan normal cukup pada template header dan penghapusan dekorasi.
2. Pastikan tidak ada perubahan script/store atau markup menu/footer yang tidak diperlukan.
3. Pastikan tidak ada konflik utility seperti dua kelas background pada elemen yang sama.
4. Jangan menjalankan formatter seluruh repository. Format hanya file yang berubah bila diperlukan.

Output: diff kecil dengan kepemilikan jelas pada komponen sidebar administrator.

## 5. Verifikasi

### Pemeriksaan otomatis

Dari direktori `Frontend`, jalankan:

```powershell
npm.cmd run test -- src/views/administrator/components/widgets/Sidebar/__tests__/SidebarArea.spec.ts
npm.cmd run build
```

Jalankan tes terkait lalu satu build setelah perubahan final. Bila dependency runner belum terpasang, laporkan kondisi aktual; jangan menganggap test berhasil atau menambahkan dependency tanpa menilai setup repository. Jangan menulis tes hanya untuk mencocokkan nama kelas warna. Tidak diperlukan tes baru untuk perubahan presentasi ini kecuali ditemukan perubahan perilaku yang memang harus diuji.

Tes jsdom tidak membuktikan warna, kontras, atau geometri visual. Bukti browser tetap diperlukan.

### Pemeriksaan browser

| Skenario | Tindakan | Hasil wajib |
| --- | --- | --- |
| Desktop 1440 × 900 | Buka sidebar administrator. | Header navy menyatu dengan sidebar; tidak ada blok putih atau glow; logo dan merek terlihat. |
| Mobile 390 × 844 | Buka sidebar, amati header, tekan X. | Tombol terlihat, tidak menimpa merek, dan sidebar menutup. |
| Keyboard mobile | Buka sidebar dan fokuskan tombol X dengan keyboard, lalu Enter/Space. | Outline terlihat dan tombol menutup sidebar. |
| Desktop buka/tutup | Gunakan kontrol toggle existing. | Posisi/sidebar dan offset konten tetap seperti sebelum perubahan. |
| Navigasi | Buka submenu dan pilih tab. | Menu, tab aktif, dan penutupan pada mobile tetap bekerja. |
| Mode terang/gelap bila tersedia | Ulangi tampilan sidebar terbuka. | Header dan sidebar tetap memakai warna yang sama, teks terbaca. |
| Zoom 200% | Periksa header dan tombol mobile. | Kontrol tetap dapat digunakan; tidak saling menimpa atau keluar viewport. |

Cara membuktikan warna: di DevTools, bandingkan computed `background-color` wrapper header dengan root `#administrator-sidebar`. Pada token saat perencanaan, keduanya diharapkan `rgb(15, 33, 85)`. Jika token berubah secara sah, keduanya harus mengikuti nilai token terbaru. Periksa juga hasil visual karena computed background saja tidak mendeteksi dekorasi yang menutupi bidang tersebut.

Periksa kontras tulisan putih terhadap navy minimal 4,5:1 dan ikon/kontrol minimal 3:1 terhadap latarnya. Pastikan outline fokus tidak terpotong.

Simpan screenshot sesudah untuk desktop dan mobile jika browser tersedia. Jika browser/sesi tidak tersedia, tulis pemeriksaan visual sebagai BELUM DIVERIFIKASI; jangan menyatakan seluruh kriteria lulus hanya dari build atau pembacaan kode.

## 6. Kriteria selesai

- [ ] Header menggunakan token navy yang sama dengan root sidebar.
- [ ] Blok putih dan lingkaran glow pada header sudah hilang.
- [ ] Logo existing tetap digunakan; tulisan merek putih dan terbaca.
- [ ] Tombol X mobile terlihat, fokus keyboard jelas, dan aksi menutup bekerja.
- [ ] Menu, tab, footer, lebar sidebar, dan layout konten tidak mengalami regresi.
- [ ] Tes terkait dan build berhasil, atau hambatan nyata dicatat secara spesifik.
- [ ] Bukti browser desktop/mobile tersedia; pemeriksaan yang belum dilakukan diberi status jujur.
- [ ] Tidak ada perubahan pada top navigation atau sidebar sekolah.

## 7. Pelaporan dan pemulihan

Setelah implementasi, tambahkan laporan singkat berisi file yang berubah, hasil tes/build, lokasi screenshot, dan pemeriksaan yang belum dapat dilakukan. Ubah status menjadi DONE hanya setelah kriteria wajib benar-benar terpenuhi.

Jika perubahan perlu dibatalkan, balikkan hanya diff header milik issue ini: latar, warna teks/tombol, dan penghapusan dekorasi. Jangan menggunakan reset keseluruhan file karena dapat menghapus pekerjaan lain. Tidak ada migrasi data atau tindakan server dalam issue ini.
