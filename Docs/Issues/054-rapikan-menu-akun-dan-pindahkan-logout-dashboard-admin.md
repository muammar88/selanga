# 054 - Rapikan menu akun dan pindahkan Logout ke dropdown dashboard admin

## Tujuan

Rapikan area nama pengguna di kanan top navigation dashboard administrator platform. Pindahkan Logout yang sekarang berupa tombol terpisah menjadi item dropdown tepat di bawah Edit Profil. Gunakan palet dashboard admin yang sudah tersedia.

Issue ini adalah panduan implementasi untuk AI pelaksana. Pembuatan issue tidak berarti implementasi sudah dilakukan. Semua checklist awal sengaja belum dicentang.

- Status: source menu akun administrator platform dan administrator sekolah selesai, termasuk tindak lanjut dan tiga audit tambahan. Tes terarah lulus; artefak build tahap awal belum memuat tindak lanjut. Lihat batas verifikasi di bawah.

## Koreksi cakupan dan tindak lanjut administrator sekolah

Bagian ini mengoreksi batas cakupan awal di bawah: menu akun **administrator platform dan administrator sekolah** sama-sama harus diperbaiki. Larangan mengubah dashboard sekolah pada rencana awal tidak berlaku untuk menu akun sekolah yang diminta pengguna ini. Catatan/checklist pelaksanaan awal tetap merupakan bukti tahap awal, bukan bukti bahwa tahap tambahan sudah selesai.

- Terapkan struktur, responsivitas, urutan Edit Profil lalu Logout, akses keyboard, dan konfirmasi logout yang sama pada kedua area.
- Administrator platform memakai token `seulanga`; administrator sekolah memakai tema sekolah existing (`--school-secondary`, `--school-on-secondary`, serta varian ink terang/gelap). Jangan membuat pengaturan warna baru atau membocorkan tema sekolah ke administrator platform.
- Telusuri `Frontend/src/views/sekolah/components/widgets/Header/{HeaderArea,DropdownUser,ModalLogout}.vue` dan `Frontend/src/views/sekolah/components/DashboardArea.vue`. Header meneruskan event ke modal layout existing. Handler sekolah tetap menggunakan API sekolah, membersihkan sesi/tema sekolah setelah konfirmasi, dan memakai redirect existing.
- Hapus tombol logout terpisah di header sekolah. Jangan mengubah informasi berlangganan atau navigasi sidebar.
- Gunakan satu komponen menu akun bersama bila sesuai agar kedua area tidak menduplikasi state, fallback, aksesibilitas, dan struktur menu. Wrapper masing-masing area tetap meneruskan event existing.
- Saat membuka modal, fokuskan pemicu akun sebelum emit agar modal menyimpan elemen yang tetap terpasang. Setelah batal/tutup modal, fokus harus kembali ke pemicu, bukan elemen dropdown yang sudah dihapus.
- Tambahkan tes integrasi header sekolah dengan modal logout: urutan item, event profil, konfirmasi tidak langsung memanggil API, batal mempertahankan sesi/tema, dan fokus kembali ke pemicu. Jalankan juga tes administrator platform dan tes tema sekolah terkait.
- Ulangi tiga audit kelengkapan/regresi/kesiapan pada cakupan tambahan, langsung perbaiki temuan, dan hindari pengulangan tes tanpa alasan.
- **Jatah build issue ini sudah terpakai `1/1` pada tahap awal. Jangan menjalankan build tambahan.** Verifikasi tindak lanjut dengan tes dan pemeriksaan non-build; laporkan bahwa `Frontend/dist` tahap awal belum memuat tindak lanjut ini. Jangan mengklaim artefak terbaru atau melakukan deploy.

Hasil pemeriksaan ulang tahap awal: 3 file / 9 tes lulus; ditemukan kekurangan pemulihan fokus setelah batal modal, yang ditangani pada komponen bersama. Pemeriksaan tipe repository gagal pada sejumlah file di luar perubahan menu (antara lain `InputCKEditor.vue`, `Logo.vue`, service API, dan modul laporan); hasil keseluruhan tidak boleh disebut lulus. Tampilan browser/mobile belum diverifikasi.

### Checklist cakupan tambahan

- [x] Kedua area memakai `Frontend/src/components/AccountDropdown.vue` melalui wrapper masing-masing, dengan identitas/fallback sesuai area.
- [x] Header sekolah meneruskan logout dari dropdown; tombol logout terpisah dihapus.
- [x] Avatar/aksen/fokus sekolah memakai token tema dan varian dark mode existing, sedangkan warna semantik Logout tetap merah.
- [x] Fokus pemicu dipertahankan sebelum modal dibuka; handler logout kedua area tetap existing.
- [x] Tes terarah kedua area dan integrasi sekolah lulus; catat hasil aktual.
- [x] Audit tambahan 1: cocokkan seluruh keputusan perilaku dan alur event kedua area.
- [x] Audit tambahan 2: periksa tema, isolasi sesi, fokus, keyboard, responsivitas dan regresi; langsung perbaiki temuan.
- [x] Audit tambahan 3: periksa diff, hasil verifikasi, keterbatasan visual dan status artefak; kerjakan sisa yang memungkinkan.
- [x] Laporkan build tetap `1/1` dan artefak tahap awal belum memuat cakupan tambahan.

| Tahap tambahan | Bukti dan hasil |
| --- | --- |
| Implementasi | `AccountDropdown.vue` menjadi pemilik state/markup menu; wrapper administrator/sekolah meneruskan event existing. Header sekolah menghapus tombol logout terpisah. Tidak ada perubahan handler/API logout, auth store, atau modal pada tindak lanjut ini. |
| Audit 1 | Telusuri kedua wrapper -> kedua header -> state modal layout -> handler existing. Urutan Edit Profil/Logout, fallback identitas, dan konfirmasi sesuai. |
| Audit 2 | Reproduksi kehilangan fokus setelah batal modal; perbaiki dengan fokus pemicu sebelum emit. Tes integrasi sekolah membuktikan modal mendapat fokus dan setelah batal fokus kembali ke pemicu, request tidak dipanggil, user/tema tidak dibersihkan. Periksa CSS terkompilasi dan koreksi selector dark agar tidak bocor ke elemen `.dark` global. |
| Audit 3 | Tinjau source akhir, batas panel viewport, native button/ARIA, Escape/klik luar, varian tema, ikon global existing, diff, dan hasil tes/tipe. Verifikasi dengan `compileStyle` Vue membuktikan seluruh selector CSS tetap memiliki `.school-account` dan atribut scope, termasuk dark mode. Pemeriksaan visual browser belum tersedia/dijalankan; tidak mengklaim pembuktian layout pixel atau kontras browser aktual. |
| Tes | Vitest 6 file / 25 tes lulus: tiga spec header administrator, `AccountMenu.spec.ts`, `DashboardArea.spec.ts`, dan `schoolBranding.spec.ts`. Test harness dashboard lama memberi warning stub ikon FontAwesome belum terdaftar; aplikasi mendaftarkan ikon di `main.ts`, dan tes menu mendaftarkan stub. |
| Tipe | `npx.cmd vue-tsc --noEmit -p tsconfig.app.json` exit 1 pada error di luar file perubahan menu yang juga muncul pada pemeriksaan sebelum implementasi tambahan. Tidak ada error yang dilaporkan pada komponen/wrapper/header menu baru. |
| Build | Tetap `1/1`, tidak dijalankan ulang. `Frontend/dist` berasal dari build tahap awal; belum memuat komponen bersama, perubahan sekolah, dan perbaikan fokus tambahan. Tidak ada deploy. |

## Cara bekerja yang wajib diikuti

- Kerjakan sampai selesai, jangan berhenti pada rencana atau saran. Baca instruksi repository yang berlaku sebelum mengedit.
- Jangan terlalu banyak bertanya. Keputusan perilaku dan desain di bawah sudah menjadi acuan; tentukan sendiri detail rutin yang konsisten dengan komponen existing.
- Bertanya hanya jika ada keputusan material terkait keamanan, data, perubahan publik, atau tindakan sulit dibatalkan yang belum tercakup. Untuk hambatan teknis, cari solusi dalam scope terlebih dahulu dan laporkan bukti jika tetap terhambat.
- Telusuri alur event dan perilaku existing sebelum mengedit. Gunakan komponen, token warna, ikon, dan pola pengujian yang sudah tersedia. Jangan menambah dependency atau membuat sistem menu/tema baru.
- Setelah implementasi, lakukan **tiga putaran pengecekan terhadap seluruh issue**. Jika ditemukan pekerjaan yang belum selesai atau regresi dalam scope, **langsung kerjakan**, lalu periksa kembali bagian terdampak.
- Tiga putaran tersebut adalah audit, bukan tiga kali menjalankan seluruh tes atau build. Gunakan kembali hasil tes yang masih valid; ulangi hanya jika ada perubahan, kegagalan, atau risiko yang belum terjawab.
- **Build hanya satu percobaan, di akhir setelah tiga audit dan semua pemeriksaan non-build selesai.** Build gagal tetap dihitung satu percobaan; tidak boleh diulang lewat perintah lain.
- Jangan mengubah pekerjaan lain yang sudah ada di working tree. Tidak perlu commit, push, deploy, atau perubahan produksi untuk menyelesaikan issue ini.

## Kondisi awal yang telah ditemukan

Periksa ulang source karena implementasi dapat berubah setelah issue ditulis.

| File relatif dari root repository | Peran/kondisi awal |
| --- | --- |
| `Frontend/src/views/administrator/components/widgets/Header/HeaderArea.vue` | Menampilkan `DropdownUser` dan tombol logout terpisah. Meneruskan event `open-profile` dan `open-logout` ke layout. |
| `Frontend/src/views/administrator/components/widgets/Header/DropdownUser.vue` | Menampilkan avatar inisial, nama, peran, dan dropdown. Item awal: `Edit Profile` serta `Security Settings`. Security Settings belum mempunyai aksi. Dropdown sudah menutup saat klik di luar menggunakan `onClickOutside`. |
| `Frontend/src/views/administrator/components/AdministratorArea.vue` | Memiliki state modal profil/logout. Mendengarkan event header dan merender kedua modal. |
| `Frontend/src/views/administrator/components/widgets/Header/ModalEditProfile.vue` | Modal edit profil existing yang harus tetap dapat dibuka. |
| `Frontend/src/views/administrator/components/widgets/Header/ModalLogout.vue` | Modal konfirmasi existing; proses logout hanya dijalankan setelah submit modal. |
| `Frontend/tailwind.config.js` | Menyediakan token `seulanga` yang sesuai palet dashboard administrator. |

Alur logout saat ini: tombol header -> event `open-logout` -> `AdministratorArea` membuka `ModalLogout` -> pengguna mengonfirmasi -> handler logout existing berjalan.

Alur yang diinginkan: item Logout di dropdown -> dropdown ditutup dan event diteruskan ke header/layout -> modal konfirmasi existing terbuka -> pengguna mengonfirmasi -> handler logout existing berjalan.

## Keputusan perilaku dan desain

1. Kanan header hanya menampilkan satu pemicu menu akun: avatar inisial, nama/peran pada layar lebar, dan ikon panah. Hapus tombol logout yang berdiri sendiri.
2. Dropdown menampilkan ringkasan identitas, lalu **Edit Profil**, garis pemisah tipis, lalu **Logout**. Logout harus menjadi item tindakan tepat di bawah Edit Profil.
3. Hilangkan item **Security Settings** yang saat ini belum memiliki aksi. Jangan membangun fitur pengaturan keamanan untuk issue ini.
4. Edit Profil menutup dropdown lalu membuka modal profil existing. Logout menutup dropdown lalu membuka modal konfirmasi logout existing; memilih item tidak boleh langsung mengakhiri sesi.
5. Membatalkan modal logout mempertahankan sesi dan halaman. Pertahankan implementasi request, pembersihan tab, dan redirect pada handler logout existing; jangan memindahkan logika logout ke dropdown.
6. Pertahankan sumber nama/peran dari auth store dan fallback yang aman. Hindari `@undefined`, avatar kosong, error pada nama dengan spasi berlebih, serta nama panjang yang merusak header.
7. Pada layar kecil, cukup tampilkan avatar dan panah; identitas lengkap tetap tersedia di dropdown. Batasi panel agar tidak keluar viewport dan pastikan nama panjang dapat dipotong atau dibungkus dengan rapi.
8. Klik di luar atau tombol Escape menutup dropdown. Pemicu dapat dipakai dengan keyboard; fokus terlihat. Saat ditutup melalui Escape, fokus kembali ke pemicu. Saat item membuka modal, biarkan pengelolaan fokus modal existing bekerja.
9. Gunakan button native dengan `type="button"`. Sediakan nama aksesibel pada pemicu ketika teks identitas disembunyikan dan `aria-expanded` sesuai state. Gunakan atribut ARIA sesuai interaksi yang benar-benar diterapkan; jangan memasang `role="menu"` tanpa perilaku keyboard menu lengkap. Pola disclosure dengan tombol native dan navigasi Tab sudah cukup.

### Arah visual yang harus diterapkan

| Elemen | Arahan |
| --- | --- |
| Palet utama | Gunakan token existing: `seulanga-navy` `#0F2155`, `seulanga-blue` `#2563EB`, `seulanga-blue-soft` `#BFDBFE`, dan `seulanga-bg-light` `#F8FAFF`. Jangan menambah palet baru atau menggunakan tema dinamis dashboard sekolah. |
| Pemicu akun | Bentuk kompak dengan sudut membulat, avatar biru, nama jelas, peran lebih kecil dengan kontras cukup, dan jarak seimbang. Hindari teks terlalu kecil seperti 9px untuk informasi penting. |
| State pemicu | Hover dan saat terbuka memakai latar biru lembut serta border halus. Panah berputar sesuai state, dengan transisi singkat dan dukungan reduced motion bila dianimasikan. |
| Panel dropdown | Latar putih pada mode terang, border tipis, sudut membulat sekitar 12–16px, bayangan lembut, lebar sekitar 256–288px dengan batas viewport. Hindari bayangan berlebihan. |
| Identitas dalam panel | Nama lebih menonjol, username/peran sebagai informasi pendamping. Jangan tampilkan field kosong sebagai teks rusak. |
| Item tindakan | Ikon dan label sejajar, padding lega, target sentuh minimal 44px tinggi. Edit Profil memakai aksen navy/biru dan hover biru tipis. |
| Logout | Ikon dan label merah sebagai warna semantik aksi keluar, hover merah lembut, dipisahkan garis tipis dari Edit Profil. Warna status ini tidak perlu diganti menjadi biru. |
| Dark mode | Gunakan latar/border gelap existing, teks dan ikon tetap terbaca. Hover, fokus, dan pemisah tetap terlihat. |

Teks biasa harus cukup kontras terhadap latar aktual, sasaran minimal 4,5:1. Indikator fokus dan kontrol penting minimal 3:1. Jangan merombak seluruh header, sidebar, atau desain dashboard; perbaikan visual berfokus pada pemicu akun dan dropdown.

## Langkah implementasi

### 1. Petakan source dan kondisi kerja

- [x] Baca instruksi repository yang berlaku dan cek `git status --short` untuk mengenali perubahan milik pengguna.
- [x] Baca file pada tabel kondisi awal, auth store yang dipakai, dan pola tes komponen Vue existing yang relevan.
- [x] Pastikan alur profil dan logout existing; catat bahwa dropdown hanya mengirim event dan layout tetap memiliki state modal.
- [x] Periksa token warna dan ikon yang sudah terdaftar. Gunakan ikon existing `user-gear`, `right-from-bracket`, dan panah jika tersedia; jangan menambah dependency.
- [x] Catat penghitung build issue ini: `0/1`. Jangan menjalankan build untuk eksplorasi.

### 2. Perbaiki perilaku DropdownUser

- [x] Tambahkan event logout pada deklarasi emit dengan penamaan yang konsisten dengan pola Vue existing; pertahankan event profil.
- [x] Ubah label menjadi `Edit Profil`, hapus Security Settings, dan tambahkan item `Logout` di bawah Edit Profil dengan pemisah.
- [x] Pada masing-masing klik item, tutup dropdown dan emit event yang sesuai. Jangan panggil API logout atau redirect dari komponen ini.
- [x] Pertahankan klik di luar untuk menutup; tambahkan Escape dan pengembalian fokus pemicu sesuai keputusan perilaku. Bersihkan listener bila menambahkan listener manual.
- [x] Tambahkan atribut aksesibilitas, button type, fokus terlihat, serta interaksi keyboard native yang benar.
- [x] Pertahankan sumber identitas existing. Jika perlu, normalisasi spasi nama dalam computed agar avatar dan fallback aman tanpa mengubah data tersimpan.

### 3. Hubungkan event di HeaderArea

- [x] Dengarkan event logout dari `DropdownUser` dan teruskan menjadi event `open-logout` header yang sudah digunakan layout.
- [x] Pertahankan penerusan event profil.
- [x] Hapus tombol logout terpisah beserta markup/komentar yang tidak lagi relevan.
- [x] Pastikan `AdministratorArea` tetap membuka modal existing melalui event header. Ubah layout hanya bila diperlukan untuk integrasi, bukan membuat jalur logout kedua.

### 4. Terapkan desain menu akun

- [x] Terapkan arahan visual pada pemicu akun, identitas, panel, dan kedua item memakai token existing.
- [x] Pastikan nama panjang, data identitas kosong, mode terang/gelap, state hover/terbuka/fokus, serta layar kecil tetap rapi.
- [x] Pastikan dropdown berada di atas konten dan tidak terpotong oleh overflow atau dekorasi header.
- [x] Jangan mengubah endpoint, auth store, handler logout, komponen modal bersama, dashboard sekolah, atau CSS global kecuali ada kebutuhan nyata dalam scope yang dibuktikan.

### 5. Verifikasi terarah tanpa build

- [x] Gunakan pola Vitest existing. Tambahkan atau perluas tes perilaku komponen untuk membuka/menutup dropdown, urutan item, tidak adanya Security Settings, dan emit profil/logout setelah panel ditutup.
- [x] Buktikan penerusan event melalui HeaderArea: Logout membuka jalur modal existing dan tidak memiliki tombol header terpisah. Gunakan stub terarah jika mounting layout penuh terlalu berat.
- [x] Uji klik di luar, Escape, atribut expanded, dan pemulihan fokus yang relevan. Hindari tes snapshot besar atau tes yang hanya mencocokkan string source.
- [x] Buktikan fallback identitas dan nama panjang melalui tes atau pemeriksaan browser yang sesuai. Jangan mengubah akun nyata untuk membuat data uji.
- [x] Jalankan Vitest hanya pada path tes yang benar-benar terkait, dari `Frontend`: `npm.cmd run test -- <path-tes-aktual>`. Ganti placeholder dengan path nyata; jangan menyalinnya mentah.
- [x] Jalankan pemeriksaan tipe tanpa emit dari `Frontend`: `npx.cmd vue-tsc --noEmit -p tsconfig.app.json`. Jika ada error existing di luar scope, catat file dan bukti; jangan klaim lulus.
- [x] Bila browser/sesi lokal tersedia, periksa desktop dan viewport 390px: posisi dropdown, keterbacaan, dark mode, keyboard, Edit Profil, dan batal konfirmasi Logout. Jangan logout akun produksi untuk pengujian. Jika tidak tersedia, catat batas verifikasi visual secara jujur.
- [x] Format hanya file yang diubah, lalu jalankan `git diff --check` dan tinjau diff. Jangan menjalankan script lint/format yang menulis seluruh repository.

## Tiga putaran pengecekan wajib sebelum build

Pada **setiap putaran**, baca ulang **seluruh issue**, lalu cocokkan checklist dengan source dan bukti aktual. Checklist belum selesai dalam scope harus langsung dikerjakan, bukan ditinggalkan sebagai saran untuk pengguna. Jangan mencentang tanpa bukti. Jika perbaikan menimbulkan perubahan, jalankan kembali hanya verifikasi yang terdampak dan pastikan hasil audit sebelumnya tetap berlaku.

### Putaran 1 — Kelengkapan implementasi

- [x] Periksa seluruh keputusan perilaku, arahan visual, dan langkah implementasi satu per satu.
- [x] Pastikan Logout tepat di bawah Edit Profil, Security Settings hilang, dan tombol logout terpisah sudah dihapus.
- [x] Pastikan alur event lengkap sampai modal existing, dropdown menutup saat memilih item, dan klik Logout belum menjalankan request.
- [x] Langsung selesaikan kekurangan yang ditemukan dan catat hasilnya pada tabel pelaksanaan.

### Putaran 2 — Regresi dan aksesibilitas

- [x] Baca seluruh issue lagi setelah perbaikan putaran pertama.
- [x] Periksa klik di luar, Escape, fokus, akses keyboard, identitas kosong/panjang, mobile, dark mode, overflow, stacking, dan kontras.
- [x] Pastikan Edit Profil tetap bekerja, batal logout mempertahankan sesi, serta handler logout dan area di luar scope tidak berubah tanpa alasan.
- [x] Langsung perbaiki temuan dan jalankan verifikasi terdampak; gunakan kembali hasil tes lain yang masih valid.

### Putaran 3 — Kesiapan akhir

- [x] Baca seluruh issue lagi setelah perbaikan putaran kedua.
- [x] Cocokkan acceptance criteria, diff akhir, hasil tes, pemeriksaan tipe, serta batas verifikasi browser dengan bukti aktual.
- [x] Kerjakan sisa yang masih dapat diselesaikan. Jangan berhenti hanya karena tiga audit telah dihitung jika masih ada kekurangan dalam scope.
- [x] Pastikan semua perubahan source selesai dan penghitung build masih `0/1`. Baru setelah itu jalankan satu build final.

## Satu build final — bukan bagian dari tiga pengulangan

Setelah implementasi dan ketiga audit selesai, dari direktori `Frontend` jalankan hanya:

```powershell
npm.cmd run build
```

- [x] Sebelum memulai, pastikan dependency, konfigurasi, dan jalur tool sudah diperiksa tanpa build.
- [x] Saat perintah dimulai, catat penghitung `0/1 -> 1/1`, waktu, perintah, exit code, dan lokasi artefak bila sukses (umumnya `Frontend/dist`; pastikan konfigurasi aktual).
- [x] Build gagal tetap `1/1`. Jangan mencoba ulang menggunakan `build-only`, `vite build`, IDE, CI, atau perintah alternatif. Jangan membangun Backend, Mobile, atau Docker.
- [x] Jika build menemukan masalah dalam scope, perbaiki source yang memungkinkan dan jalankan pemeriksaan non-build relevan. Nyatakan build gagal atau artefak belum memuat source akhir; jangan mengklaim artefak terbaru tanpa bukti.
- [x] Jika build sukses dan tidak ada temuan baru, hentikan perubahan source dan laporkan hasil. Tidak perlu audit atau seluruh suite tambahan tanpa alasan.

## Acceptance criteria

- [x] Top navigation admin memiliki satu pemicu akun tanpa tombol logout terpisah.
- [x] Dropdown berisi identitas, Edit Profil, pemisah, dan Logout; Security Settings tidak ditampilkan.
- [x] Edit Profil membuka modal existing, Logout membuka konfirmasi existing, dan keduanya menutup dropdown terlebih dahulu.
- [x] Batal logout mempertahankan sesi; proses logout existing hanya terjadi setelah konfirmasi.
- [x] Desain memakai palet dashboard admin existing, konsisten pada mode terang/gelap, terbaca, dan rapi pada desktop maupun mobile.
- [x] Identitas kosong/panjang aman, panel tidak keluar viewport/terpotong, akses keyboard dan fokus bekerja.
- [x] Tes relevan, pemeriksaan tipe, dan diff memiliki hasil aktual; keterbatasan dilaporkan tanpa disamarkan.
- [x] Ketiga audit seluruh issue selesai dan temuan dalam scope langsung ditangani.
- [x] Build hanya satu percobaan di akhir, hasilnya dilaporkan jujur, tanpa build lain atau deploy.

## Catatan pelaksanaan — diisi AI pelaksana

| Tahap | Temuan | Tindakan langsung | Bukti/hasil dan batas |
| --- | --- | --- | --- |
| Pemetaan alur | Header memiliki trigger akun dan tombol logout terpisah; layout memegang state kedua modal. | Pertahankan state/modal existing dan ubah hanya jalur event header/dropdown. | Source HeaderArea, AdministratorArea, ModalEditProfile, ModalLogout, authStore, dan token/ikon diperiksa. |
| Implementasi | Security Settings tidak beraksi dan logout terpisah memenuhi header. | Tambah disclosure tunggal, Edit Profil, pemisah, Logout, Escape/fokus, fallback identitas, dan responsif/dark mode. | DropdownUser dan HeaderArea; layout/modal/handler logout existing tidak diubah. |
| Verifikasi non-build | Perlu bukti event, urutan item, aksesibilitas, identitas, dan cancel logout. | Jalankan 3 file Vitest, type-check tanpa emit, format, dan diff check terarah. | 3 file / 9 tes lulus; type-check tidak melaporkan file Issue 054; diff check lulus. Browser visual tidak dijalankan. |
| Audit 1 | Urutan menu dan jalur emit sudah sesuai issue. | Tidak ada kekurangan tambahan. | Header tanpa tombol logout terpisah; event profil/logout lulus tes. |
| Audit 2 | Fallback fullname whitespace dapat mengabaikan name valid. | Normalisasi tiap kandidat identitas sebelum fallback; uji Escape dari item dan cancel logout. | Nama parsial, panjang, kosong, fokus, klik luar, dan cancel lulus tes. |
| Audit 3 | Checklist, diff, tes/tipe, dan batas visual diperiksa ulang. | Perbarui dokumentasi; pertahankan build 0/1 sampai percobaan final. | 9 tes lulus; tidak ada perubahan layout/auth response; browser/mobile visual belum diverifikasi. |
| Build final | Source final dan tiga audit selesai. | Jalankan satu percobaan `npm.cmd run build` dari `Frontend`; tidak ada build ulang. | Penghitung `0/1 -> 1/1`; exit code 0; selesai 2026-11-25 14:19:04 +07:00; artefak `Frontend/dist` (`index.html` 1.122 byte) dan chunk `DashboardView-81jtUx03.js` memuat menu akun baru. Tidak ada deploy/restart. |

Laporan akhir cukup menyebut perubahan utama, file penting, hasil tes/tipe, hasil tiga audit, jumlah percobaan build dan hasilnya, lokasi artefak jika ada, serta hambatan nyata. Jangan menawarkan melanjutkan pekerjaan wajib yang masih bisa diselesaikan dalam scope.
