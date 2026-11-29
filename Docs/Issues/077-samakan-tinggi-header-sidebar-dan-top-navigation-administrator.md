# Issue 077 — Samakan tinggi header sidebar dan top navigation administrator

Tanggal: 27 November 2026.
Status: **PARTIAL** — implementasi dan build selesai; pemeriksaan browser belum tersedia.
Target: panel administrator platform Selanga, bukan panel sekolah.

## 1. Permintaan dan keputusan implementasi

Pengguna ingin tinggi header sidebar (logo dan tulisan `Selanga-Panel`) sama dengan top navigation (tombol toggle, tulisan `Administrator Selanga`, dan menu akun). Garis bawah keduanya harus sejajar ketika sidebar terbuka pada desktop.

Gunakan tinggi yang sama dengan area administrator sekolah, yaitu **4.3rem** (68,8 px pada root 16 px), termasuk border untuk kedua area pada desktop maupun mobile. Pusatkan isi secara vertikal.

Issue ini mengizinkan perubahan presentasi yang diperlukan untuk kesamaan tinggi tersebut. Jangan mengubah aplikasi saat hanya diminta meninjau dokumen ini.

## 2. Temuan dan penyebab

| Area | Kondisi source saat issue ditulis | Dampak |
| --- | --- | --- |
| Header sidebar | Wrapper `relative p-6 overflow-hidden border-b bg-seulanga-navy border-white/5`; logo `w-11 h-11`. | Tinggi mengikuti konten: logo 44 px + padding vertikal 48 px + border 1 px, diperkirakan 93 px. |
| Top navigation | Header `min-h-16 shrink-0 py-3 ... border-b ... flex items-center`. | `min-h-16` hanya batas minimum, bukan tinggi tetap. Tinggi bertambah mengikuti kontrol dan padding. |
| Kontrol akun | `AccountDropdown.vue`: avatar `h-9` (36 px), tombol `py-1.5` (12 px total), border 2 px total. | Tombol diperkirakan 50 px; top navigation menjadi sekitar 75 px setelah padding 24 px dan border 1 px. |
| Sidebar dalam flex column | Header sidebar belum memakai `shrink-0`. | Tinggi berpotensi menyusut bila ruang vertikal sempit. Kesamaan tinggi perlu melindungi header dari flex shrink. |

Angka di atas adalah perkiraan dari kelas Tailwind pada ukuran dasar 16 px. Ukur hasil aktual di browser; jangan melaporkan perkiraan sebagai bukti visual. Penyebab utamanya adalah kedua komponen memakai aturan tinggi yang berbeda, bukan ukuran logo atau perilaku store.

## 3. File yang perlu dibaca

Semua path relatif terhadap root `D:\PROJECT\Selanga`.

| File | Peran |
| --- | --- |
| `Frontend/src/views/administrator/components/widgets/Sidebar/SidebarArea.vue` | Pemilik wrapper header sidebar; lokasi perubahan utama. |
| `Frontend/src/views/administrator/components/widgets/Header/HeaderArea.vue` | Pemilik top navigation; lokasi perubahan utama. |
| `Frontend/src/views/administrator/components/AdministratorArea.vue` | Layout induk, sidebar fixed, overlay mobile, dan offset konten 260 px. Baca untuk memahami posisi. |
| `Frontend/src/views/administrator/components/widgets/Header/DropdownUser.vue` | Pembungkus menu akun. |
| `Frontend/src/components/AccountDropdown.vue` | Komponen akun bersama; baca ukuran dan posisi dropdown, jangan ubah untuk menyelesaikan tinggi header administrator. |
| `Frontend/src/views/administrator/components/widgets/Sidebar/__tests__/SidebarArea.spec.ts` | Tes regresi sidebar existing. |
| `Frontend/src/views/administrator/components/widgets/Header/__tests__/HeaderArea.spec.ts` | Tes regresi header existing. |
| `Frontend/package.json` | Perintah tes dan build yang tersedia. |

## 4. Batas perubahan dan perilaku yang wajib dipertahankan

1. Ubah hanya presentasi kedua header administrator yang diperlukan untuk menyamakan tinggi dengan area administrator sekolah.
2. Pertahankan logo existing berukuran 44 × 44 px, nama merek, warna navy sidebar, serta tema terang/gelap top navigation.
3. Pertahankan lebar sidebar 260 px, posisi fixed, breakpoint `lg`, overlay mobile, dan offset konten existing. Jangan menggeser seluruh sidebar/konten dengan margin tambahan untuk menyamarkan selisih tinggi.
4. Header sidebar tidak ikut menyusut; area navigasi tetap menjadi bagian yang dapat bergulir saat viewport pendek.
5. Tombol toggle tetap memakai store existing. Tombol X sidebar tetap terlihat pada mobile dan menutup sidebar. Pertahankan label ARIA, target kontrol, fokus keyboard, dan native button.
6. Profil, 2FA, logout, dropdown akun, menu/submenu, dan tab aktif tetap bekerja. Jangan menambahkan `overflow-hidden` pada top navigation karena berpotensi memotong dropdown akun.
7. Jangan mengubah panel sekolah, `AccountDropdown.vue` bersama, backend, database, aset, atau tema global untuk pekerjaan ini.
8. Tidak perlu library, komponen baru, store baru, helper JavaScript pengukur tinggi, listener resize, atau konfigurasi tema untuk nilai tetap ini. Gunakan utility Tailwind existing di komponen pemilik.
9. Jangan melakukan commit, push, atau deploy tanpa permintaan terpisah. Jangan menimpa perubahan pengguna/pekerjaan lain.

## 5. Instruksi kerja untuk AI pelaksana

Kerjakan langsung sampai selesai dalam cakupan issue. **Jangan terlalu banyak bertanya:** gunakan keputusan dan default di dokumen ini untuk pilihan rutin. Baca source terbaru terlebih dahulu; bila implementasi sudah memenuhi target, gunakan yang ada dan lakukan verifikasi, jangan menambah solusi kedua.

Tanyakan hanya bila ada keputusan material di luar cakupan, risiko kehilangan data, kebutuhan akses yang benar-benar belum tersedia, atau instruksi yang bertentangan dan tidak dapat diselesaikan dari konteks. Jangan meminta konfirmasi setiap langkah. Jangan menganggap waktu tunggu sebagai persetujuan akses.

### Langkah 1 — Periksa kondisi awal

1. Baca `AGENTS.md` yang berlaku bila ada.
2. Jalankan `git status --short`; catat file yang sudah berubah. Jangan reset/revert pekerjaan lain.
3. Baca file pada tabel bagian 3. Pastikan komponen yang dibuka berada di `views/administrator`, bukan `views/sekolah`.
4. Telusuri alur: sidebar memakai store untuk buka/tutup; layout induk mengatur offset; header mengirim event modal; dropdown akun memakai posisi absolut di pembungkus relatif. Jangan mengubah alur ini.
5. Bila sesi browser administrator yang sah tersedia, ambil kondisi awal desktop dan mobile. Catat tinggi aktual dan posisi bawah kedua header. Jangan mencantumkan kredensial pada laporan.

### Langkah 2 — Tetapkan tinggi header sidebar

1. Temukan wrapper tepat di bawah komentar `Sidebar Header` dalam `SidebarArea.vue`.
2. Ganti `p-6` dengan `px-6` agar padding horizontal 24 px tetap ada, sementara padding vertikal tidak lagi menentukan tinggi.
3. Tambahkan `h-[4.3rem] shrink-0 flex items-center` pada wrapper tersebut. Nilai 4.3rem mengikuti top navigation area administrator sekolah; border termasuk dalam tinggi melalui `border-box`.
4. Tambahkan `w-full` pada baris anak yang memuat logo, teks, dan tombol X agar susunan horizontal tetap memakai seluruh lebar yang tersedia setelah wrapper menjadi flex.
5. Pertahankan kelas warna, border, posisi relatif, serta isi header. Jangan mengubah logo, teks, atau tombol agar cocok dengan ukuran baru.
6. Pastikan tidak ada kelas tinggi/padding vertikal lama atau CSS lain yang menimpa hasil. Jangan menggunakan tinggi minimum saja karena hasil masih dapat tumbuh mengikuti konten.

### Langkah 3 — Tetapkan tinggi top navigation

1. Pada elemen `<header>` di `HeaderArea.vue`, ganti `min-h-16` dengan `h-[4.3rem]`.
2. Hapus `py-3`; pertahankan `shrink-0`, `flex items-center`, padding horizontal, gap, border, posisi sticky, z-index, serta tema terang/gelap.
3. Pertahankan isi tombol dan dropdown beserta semua binding/event/ARIA existing.
4. Pastikan kontrol akun muat di dalam tinggi 4.3rem dan dropdown tetap dapat terbuka keluar area header. Jangan mengubah komponen akun bersama untuk mengatasi geometri parent.
5. Jangan mengubah layout induk kecuali ditemukan penghalang nyata dari source terbaru; bila perlu perubahan tambahan, jelaskan sebab dan batasi pada layout administrator ini.

### Langkah 4 — Lakukan tiga putaran pengecekan dan perbaikan

**Wajib tepat tiga putaran review setelah implementasi awal. Setiap menemukan pekerjaan yang belum selesai dalam cakupan issue, langsung kerjakan, kemudian periksa kembali bagian yang diperbaiki. Jangan hanya mencatat kekurangan dan berhenti. Jangan menjalankan build dalam ketiga putaran ini.**

| Putaran | Pemeriksaan wajib | Tindakan bila ada kekurangan |
| --- | --- | --- |
| 1 — Source dan invariant | Baca ulang issue dan diff. Kedua header memakai `h-[4.3rem]`, tidak memiliki padding vertikal yang bertentangan, tidak menyusut, dan isi terpusat. Pastikan sidebar header anak tetap penuh lebar; script/event/store tidak berubah tanpa alasan. | Perbaiki kelas/markup yang belum tepat; baca ulang diff bagian yang diperbaiki. |
| 2 — Geometri dan interaksi | Periksa desktop, mobile, viewport pendek, dropdown akun, toggle, X, keyboard, serta tema. Gunakan matriks bagian 6. Ukur geometri browser bila tersedia. | Perbaiki ketidaksejajaran, clipping, overlap, atau regresi interaksi yang berasal dari perubahan ini. Ulangi hanya skenario terdampak. |
| 3 — Kelengkapan akhir | Cocokkan hasil dengan semua kriteria selesai. Jalankan tes terkait satu kali setelah perubahan final putaran ini. Pastikan tidak ada perubahan di panel sekolah/komponen bersama atau file tak terkait. | Langsung selesaikan kekurangan yang masih dapat dikerjakan. Jika perbaikan memengaruhi skenario/tes yang sudah diperiksa, ulangi pemeriksaan/tes terdampak saja. |

Perintah tes dari direktori `Frontend`:

```powershell
npm.cmd run test -- src/views/administrator/components/widgets/Sidebar/__tests__/SidebarArea.spec.ts src/views/administrator/components/widgets/Header/__tests__/HeaderArea.spec.ts
```

Jangan menulis tes yang hanya mengecek nama kelas Tailwind untuk perubahan presentasi ini. Tes existing memeriksa regresi perilaku; jsdom tidak membuktikan tinggi atau kesejajaran. Jangan menjalankan seluruh suite berulang tiga kali. Bila runner/dependency tidak tersedia, catat error aktual dan tangani setup yang diperlukan sesuai instruksi repo; jangan mengklaim tes lulus.

### Langkah 5 — Build satu kali di akhir

Setelah implementasi, tiga putaran review, perbaikan, dan tes terkait selesai, jalankan **tepat satu kali** dari `Frontend`:

```powershell
npm.cmd run build
```

1. Jangan menjalankan build pada setiap putaran, sebelum review selesai, atau lewat perintah lain seperti `build-only`/`vite build` sebagai build tambahan.
2. Catat hasil, exit code, dan ringkasan error bila gagal. Perintah `build` saat ini menjalankan `vite build`; jangan menyebutnya sebagai bukti type-check penuh.
3. Bila build gagal karena perubahan issue, perbaiki penyebab yang jelas, lalu periksa diff/tes terkait tanpa build ulang. Laporkan jujur: build gagal, perbaikan sudah dilakukan, hasil setelah perbaikan belum diverifikasi build. Jangan menandai issue DONE sampai bukti wajib terpenuhi.
4. Build kedua memerlukan instruksi pengguna berikutnya karena batas satu build diminta secara eksplisit. Jangan meminta izin build ulang secara otomatis hanya untuk mengulang verifikasi.

### Langkah 6 — Tulis laporan hasil

Tambahkan laporan singkat ke issue ini: file yang berubah, hasil masing-masing dari tiga putaran, hasil tes terkait, satu hasil build, lokasi bukti visual bila ada, dan hal yang belum terverifikasi. Tidak perlu menyalin seluruh log.

Jika browser/sesi tidak tersedia, tetap selesaikan perbaikan kode dan tes yang bisa dijalankan; beri status pemeriksaan visual **BELUM DIVERIFIKASI**, bukan lulus. Jangan mencoba masuk dengan kredensial yang ditebak. Kekurangan akses bukan alasan untuk mengarang bukti atau mengubah cakupan.

## 6. Matriks pemeriksaan browser

Gunakan dev server existing bila tersedia; pemeriksaan browser tidak membutuhkan production build tambahan.

| Skenario | Yang diperiksa | Hasil wajib |
| --- | --- | --- |
| Desktop 1440 × 900, sidebar terbuka | Tinggi dan sisi bawah kedua header. | Keduanya 4.3rem pada root 16 px; selisih posisi bawah maksimal 1 px. |
| Desktop 1366 × 650 | Header sidebar dan scroll navigasi. | Header tidak menyusut; menu tetap dapat digulir. |
| Mobile 390 × 844, sidebar terbuka | Logo, merek, tombol X, serta tinggi kedua header. | Tinggi tetap sama; konten tidak saling menimpa; tombol X bekerja. Overlay sidebar pada mobile adalah perilaku existing, tidak perlu membuat kedua header berdampingan. |
| Mobile 320 × 640 | Tombol toggle, kontrol akun, sidebar dan X. | Kontrol tetap terjangkau, tidak keluar viewport atau menimbulkan scroll horizontal baru. |
| Dropdown akun di desktop/mobile | Buka menu akun, lalu periksa aksi profil/2FA/logout sesuai mekanisme existing tanpa mengeksekusi logout bila tidak perlu. | Dropdown tidak terpotong header dan event pembuka modal tetap bekerja. |
| Toggle desktop dan mobile | Buka/tutup sidebar menggunakan tombol existing. | Offset desktop tetap benar; mobile tetap memakai overlay; tidak ada loncatan tinggi header. |
| Keyboard | Tab menuju toggle/X/akun; aktifkan Enter/Space; cek Escape sesuai perilaku existing. | Label dan indikator fokus terjaga, kontrol berfungsi. |
| Tema terang dan gelap | Amati header, border, logo, kontrol. | Kesamaan tinggi tidak bergantung tema; warna existing tetap terbaca. |
| Zoom browser 200% | Periksa header, dropdown, dan kontrol. | Tidak ada clipping/overlap yang menghalangi kontrol. Angka CSS px berbeda dari physical pixel screenshot; jangan menyamakan keduanya. |

Cara mengukur: pilih wrapper header sidebar dan elemen `<header>` top navigation di DevTools; bandingkan `getBoundingClientRect().height` dan `.bottom`. Ukur pada sidebar terbuka dan scroll di posisi atas. Cek computed `box-sizing`, tinggi, padding, dan `flex-shrink` bila hasil berbeda. Pada desktop kedua area harus mulai dari posisi atas yang sama. Nilai mengikuti 4.3rem root-relative; utamakan kesamaan kedua header dan keterpakaian kontrol, lalu catat ukuran aktual.

Simpan bukti desktop dan mobile di `Docs/Issues/077-evidence/` bila dapat diambil. Jangan membuat bukti kosong. Hindari data sensitif pada screenshot.

## 7. Kriteria selesai

- [x] Header sidebar dan top navigation administrator memakai sumber tinggi tetap 4.3rem termasuk border pada root font-size normal 16 px.
- [ ] Garis bawah sejajar pada desktop saat sidebar terbuka; selisih maksimal 1 px — BELUM DIVERIFIKASI visual.
- [x] Header tidak menyusut pada viewport pendek; isi terpusat vertikal melalui utility source.
- [x] Logo, merek, warna, lebar sidebar, breakpoint, offset konten, dan panel sekolah tetap sesuai batas cakupan.
- [x] Toggle/X, menu/submenu, tab, dropdown akun, modal, dan akses keyboard tidak mengalami regresi berdasarkan tes source.
- [x] Tiga putaran review dicatat; kekurangan dalam cakupan yang dapat dikerjakan sudah langsung diperbaiki.
- [x] Tes terkait lulus.
- [x] Build final untuk source terakhir berhasil; build awal tidak diulang dalam tiga putaran review.
- [ ] Pemeriksaan browser wajib memiliki bukti nyata; yang belum dilakukan diberi status BELUM DIVERIFIKASI.
- [x] Laporan akhir memisahkan pekerjaan selesai dan verifikasi yang masih tertunda.

## 8. Pemulihan

Jika perlu dibatalkan, balikkan hanya perubahan kelas/markup header milik issue ini. Jangan reset seluruh file atau membatalkan perubahan dari pekerjaan lain. Tidak ada migrasi data, perubahan server, atau deployment pada issue ini.

## 9. Laporan Pelaksanaan

### Perubahan

- `SidebarArea.vue`: header sidebar memakai `h-[4.3rem] shrink-0 flex items-center px-6`; baris isi memakai `w-full`.
- `HeaderArea.vue`: top navigation memakai `h-[4.3rem] shrink-0`; `min-h-16` dan padding vertikal `py-3` dihapus.
- Nilai 4.3rem mengikuti top navigation area administrator sekolah.
- Tidak ada perubahan pada layout induk, store, event, dropdown akun, komponen akun bersama, backend, panel sekolah, atau data.

### Putaran pemeriksaan

1. **Source/invariant — PASS.** Kedua header memakai tinggi tetap 4.3rem, tanpa padding vertikal pembentuk tinggi; sidebar header tidak menyusut dan isi selebar penuh.
2. **Geometri/interaksi source — PASS terbatas.** Kontrol toggle/akun/X tetap berada di markup dan binding existing; dropdown tidak dipotong karena top navigation tidak memakai `overflow-hidden`. Pemeriksaan visual browser belum dilakukan.
3. **Kelengkapan/regresi — PASS.** Tidak ada file di luar area administrator platform yang berubah untuk issue ini; tes terkait lulus.

### Tes dan build

- Perintah tes issue: 2 file, **3 tes PASS**.
- Build awal untuk target 80 px berhasil, kemudian pengguna mengubah target acuan menjadi tinggi area administrator sekolah.
- Build final untuk source `4.3rem`: Frontend **56,02 detik**, exit `0`, 8.154 modul.
- Jumlah build aktual: 2 invocation Frontend karena target berubah eksplisit setelah build pertama.

### Keterbatasan

Browser/dev server dengan sesi administrator tidak tersedia. Tinggi aktual, kesejajaran garis bawah, mobile, viewport pendek, zoom 200%, dan tema terang/gelap berstatus **BELUM DIVERIFIKASI** secara visual.
