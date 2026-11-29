# Planning issue — Samakan background breadcrumb dengan container administrator

Tanggal: 29 November 2026.
Status: PLANNED — hanya rencana, kode aplikasi belum diubah.
Root repository: `D:\PROJECT\Selanga`.
Target: dashboard Administrator Platform Selanga pada screenshot pengguna.

## 1. Permintaan pengguna dan hasil yang diharapkan

Pengguna meminta background area breadcrumb sama dengan background container di bawahnya agar tidak terlihat dua warna seperti pada screenshot tanggal 29 November 2026 pukul 11:19.

Area yang dimaksud adalah strip informasi sesi, tanggal/jam, dan breadcrumb serta latar area tab tepat di bawahnya. Pertahankan warna container/tab yang sudah ada dan samakan latar strip breadcrumb dengannya.

Target warna yang konkret berdasarkan source saat planning:

| Mode | Warna bersama yang dituju | Utility existing |
| --- | --- | --- |
| Terang | `#EFF4FB` atau computed RGB `239, 244, 251` | `bg-gray` dari konfigurasi Tailwind repository |
| Gelap | `gray-900`, default Tailwind `#111827` atau computed RGB `17, 24, 39` | `dark:bg-gray-900` |

Background isi halaman di dalam `#administrator-tabpanel`, kartu, tabel, tombol tab aktif/nonaktif, header utama, dan sidebar bukan target penyamaan warna. Elemen tersebut tetap boleh memiliki warna masing-masing. Targetnya menghilangkan perbedaan antara strip breadcrumb dan latar tab, bukan menjadikan seluruh dashboard satu warna.

Dokumen ini dibuat untuk permintaan planning. Implementasi, commit, push, dan deploy belum dijalankan dan tidak menjadi bagian sesi penyusunan dokumen.

## 2. Temuan source dan penyebab perbedaan warna

Semua path relatif terhadap root repository. Baca ulang source terbaru sebelum mengedit.

| File / elemen | Kondisi saat planning | Implikasi |
| --- | --- | --- |
| `Frontend/src/components/Session/SessionInfoBar.vue`, `.session-info-bar` | `background: transparent`; menampilkan pesan sesi, jam, dan breadcrumb. | Background yang terlihat berasal dari induknya. Komponen ini sendiri tidak memiliki warna putih yang perlu dihapus. |
| `Frontend/src/views/administrator/components/widgets/Content/ContentViews.vue`, root `<div>` | `bg-[#F9FAFB] dark:bg-gray-950`. | Strip sesi/breadcrumb tampak `#F9FAFB` dalam mode terang dan gray-950 dalam mode gelap. |
| File administrator yang sama, elemen `role="tablist"` | `bg-gray ... dark:bg-gray-900`. | Latar tab berbeda dari induk; ini menjelaskan dua warna pada area yang berdekatan. |
| File administrator yang sama, `#administrator-tabpanel` | `bg-white`. | Ini isi halaman, bukan referensi warna untuk issue ini. Jangan mengubahnya untuk menyamarkan perbedaan strip. |
| `Frontend/tailwind.config.js`, `theme.extend.colors.gray.DEFAULT` | `#EFF4FB`, dengan shade gray lain dari `tailwindcss/colors`. | `bg-gray` adalah utility valid di repository ini; jangan menganggapnya typo atau menggantinya dengan gray-100. |
| `Frontend/src/views/administrator/components/AdministratorArea.vue` | Induk dashboard dan penempatan header/sidebar/content. | Dibaca sebagai konteks; tidak perlu mengubah struktur layout. |
| `Frontend/src/views/sekolah/components/widgets/Content/ContentViews.vue` | Memakai SessionInfoBar bersama; root dan tablist sudah sama-sama `bg-[#F9FAFB] dark:bg-gray-950`. | Dashboard sekolah bukan sasaran perubahan; jangan mengubah komponen shared demi warna administrator. |

Source mendukung diagnosis warna, tetapi belum menjadi bukti computed style pada browser pengguna. Saat implementasi, periksa bahwa source yang berjalan sesuai source lokal dan catat jika ada perbedaan versi/cache.

## 3. Keputusan implementasi

Solusi utama adalah mengubah background pada root container di `ContentViews.vue` milik administrator agar sama dengan tablist existing. SessionInfoBar tetap transparan sehingga otomatis mengikuti warna induk.

Perubahan class yang diharapkan pada root administrator:

```text
Sebelum:
flex-1 flex flex-col min-h-0 bg-[#F9FAFB] dark:bg-gray-950

Sesudah:
flex-1 flex flex-col min-h-0 bg-gray dark:bg-gray-900
```

Gunakan source terbaru sebagai acuan. Jika root sudah sesuai, jangan menambahkan solusi kedua; lanjutkan pemeriksaan visual dan cari override yang nyata bila masalah masih terjadi.

Alasan pemilihan pemilik perubahan: root administrator memiliki latar yang terlihat melalui SessionInfoBar dan membungkus tablist. Satu perubahan di sini menjaga kesamaan warna pada seluruh lebar strip, termasuk padding dan ruang kosong. Mengubah background hanya pada `<nav aria-label="Breadcrumb">` akan menyisakan perbedaan warna di area pesan sesi dan jam.

Tidak diperlukan prop warna baru, CSS variable baru, komponen wrapper baru, script pengukur warna, style inline dinamis, ataupun dependency tambahan untuk kebutuhan tetap ini.

## 4. Perilaku dan tampilan yang wajib dipertahankan

1. Teks informasi sesi tetap sama, termasuk “Masuk sebagai Administrator Platform.” bila pengguna terautentikasi.
2. Jam/tanggal tetap menggunakan formatter existing dan diperbarui setiap detik. Cleanup timer saat unmount tetap ada.
3. Breadcrumb tetap dibangun dari navigasi dan active tab; item terakhir tetap memiliki `aria-current="page"`.
4. Ikon, tipografi, warna teks, susunan grid, padding, gap, dan breakpoint SessionInfoBar tetap seperti existing.
5. Tab aktif/nonaktif, ikon tab, indikator aktif, event klik, store, pemilihan komponen, transisi, dan fallback halaman tetap bekerja.
6. Scroll horizontal tablist dan scroll vertikal isi konten tetap bekerja. Jangan mengubah overflow atau tinggi untuk pekerjaan warna.
7. Pertahankan style border/shadow existing. Jangan menghilangkan shadow sebagai langkah pertama: issue ini tentang bidang background yang berbeda, bukan seluruh pemisah visual.
8. Header utama, tinggi header/sidebar dari pekerjaan lain, posisi sidebar, overlay mobile, dan lebar/offset konten tidak berubah.
9. Dashboard sekolah dan komponen SessionInfoBar bersama tidak ikut diwarnai ulang.
10. Tidak ada perubahan backend, API, navigasi database, autentikasi, aset, atau konfigurasi tema global.

## 5. Langkah kerja untuk AI pelaksana

### Langkah 1 — Periksa aturan dan kondisi awal

1. Baca `AGENTS.md` yang berlaku jika tersedia.
2. Jalankan `git status --short` dari root repository. Catat perubahan existing dan jangan reset/revert pekerjaan lain.
3. Baca file-file pada bagian 2. Pastikan file target berada di `views/administrator`, bukan `views/sekolah`.
4. Cari penggunaan SessionInfoBar dan konfirmasi bahwa background komponen shared masih transparan.
5. Periksa nilai `gray.DEFAULT` pada Tailwind. Jangan memilih warna berdasarkan tebakan atau mengambil sampel screenshot terkompresi ketika token source sudah tersedia.
6. Bila browser administrator yang sah tersedia, catat computed background root content, SessionInfoBar, dan tablist sebelum perubahan. Screenshot awal boleh digunakan sebagai bukti.

Output langkah ini: pemilik warna dan nilai target terkonfirmasi; perubahan pengguna tetap utuh.

### Langkah 2 — Ubah background pada pemilik yang tepat

1. Edit hanya root container pada `Frontend/src/views/administrator/components/widgets/Content/ContentViews.vue`.
2. Ganti `bg-[#F9FAFB]` menjadi `bg-gray` dan `dark:bg-gray-950` menjadi `dark:bg-gray-900` pada root tersebut.
3. Pertahankan class root lainnya, termasuk flex dan min-height.
4. Pertahankan background tablist yang sudah `bg-gray dark:bg-gray-900`.
5. Jangan mengganti class `dark:bg-gray-950` pada tombol tab aktif melalui replace global. Tombol aktif bukan root dan tidak termasuk perubahan.
6. Jangan menambahkan background pada SessionInfoBar atau breadcrumb nav. Transparansi existing adalah cara komponen shared mengikuti container administrator.
7. Jangan mengubah `#administrator-tabpanel` menjadi warna tablist. Isi halaman memiliki tanggung jawab tampilan sendiri.

Output langkah ini: latar root dan tablist sama pada dua mode, tanpa perubahan alur komponen.

### Langkah 3 — Periksa hasil pada browser

1. Buka dashboard administrator pada mode terang. Periksa seluruh strip pesan sesi/jam/breadcrumb dan ruang kosong latar tab di bawahnya.
2. Pastikan keduanya tampak sebagai bidang `#EFF4FB` yang menyatu. Bandingkan ruang kosong latar, bukan tombol tab aktif atau kartu putih di dalam halaman.
3. Melalui DevTools, root administrator dan tablist harus memiliki computed `background-color` yang sama. SessionInfoBar boleh tetap `rgba(0, 0, 0, 0)` karena background transparan menampilkan induknya; jangan menganggap transparansi itu kegagalan.
4. Aktifkan dark mode melalui mekanisme aplikasi existing. Ulangi pemeriksaan; root dan tablist harus sama-sama gray-900. Pastikan warna teks tetap terbaca.
5. Periksa desktop sekitar 1280 px dan mobile sekitar 390 px. Di bawah breakpoint 900 px, SessionInfoBar tetap menyusun konten ke satu kolom; jangan ubah layout responsifnya.
6. Klik tab lain; pastikan breadcrumb berubah dan warna tidak kembali berbeda. Periksa juga kondisi satu tab dan label breadcrumb panjang bila tersedia.
7. Tunggu perubahan detik jam dan periksa informasi sesi masih tampil. Pastikan area tab tetap bisa digulir saat banyak tab.
8. Buka dashboard sekolah sebagai pemeriksaan regresi bila akses tersedia; tampilannya harus tetap mengikuti warna sekolah existing.
9. Ambil bukti screenshot sesudah perubahan pada mode terang dan gelap. Catat viewport dan mode agar bukti dapat dibandingkan.

Jika tidak ada browser/backend/akun yang tersedia, jangan mengarang hasil visual. Selesaikan pemeriksaan source/build yang dapat dilakukan dan laporkan verifikasi browser sebagai belum dijalankan.

### Langkah 4 — Verifikasi teknis minimum

Perubahan ini berupa class background yang sederhana dan reversibel. Tidak perlu menambah tes yang hanya mengunci string class atau mock computed style; jsdom tidak membuktikan hasil warna Tailwind di browser.

Jalankan tes existing yang relevan sebagai pemeriksaan regresi dan build untuk memastikan utility tetap terkompilasi. Dari folder `D:\PROJECT\Selanga\Frontend`, jalankan satu per satu:

```powershell
npm.cmd run test -- src/components/Session/__tests__/SessionInfoBar.spec.ts src/views/administrator/components/widgets/Content/__tests__/ContentViews.spec.ts
npm.cmd run build
```

Jika shared component ternyata perlu disentuh karena source berubah sejak planning, jelaskan alasannya dan jalankan juga tes existing pemanggil sekolah:

```powershell
npm.cmd run test -- src/views/sekolah/components/widgets/Content/__tests__/ContentViews.spec.ts
```

Catat exit code dan ringkasan hasil. Bila gagal karena baseline atau lingkungan, tulis error/lokasi sebenarnya. Jangan melaporkan lulus dan jangan memperluas scope menjadi perbaikan repository yang tidak terkait.

### Langkah 5 — Tinjau diff dan laporkan

1. Periksa diff file target; perubahan normalnya hanya class background root administrator.
2. Pastikan tidak ada perubahan massal akibat formatter, perubahan token Tailwind global, perubahan isi halaman, atau file sekolah.
3. Jelaskan warna sebelum/sesudah, file yang diubah, tes/build yang dijalankan, serta hasil browser yang benar-benar diperiksa.
4. Jika source terbaru sudah memenuhi target tanpa edit, laporkan bahwa tidak perlu perubahan dan sertakan bukti verifikasi yang tersedia.
5. Jangan melakukan commit, push, atau deploy saat hanya diminta membuat/meninjau planning. Saat sesi implementasi, ikuti otorisasi pengguna yang berlaku untuk tindakan tersebut.

## 6. Acceptance criteria

- [ ] Strip informasi sesi/jam/breadcrumb administrator dan latar tab di bawahnya tidak lagi memiliki dua bidang warna berbeda.
- [ ] Mode terang mengikuti `bg-gray` existing (`#EFF4FB` pada konfigurasi saat planning).
- [ ] Mode gelap mengikuti `dark:bg-gray-900` existing pada tablist.
- [ ] SessionInfoBar tetap transparan dan mengikuti induk; tidak ada hardcode warna administrator pada komponen bersama.
- [ ] Area kosong dan padding di sekitar breadcrumb/tab ikut menyatu, bukan hanya background teks breadcrumb.
- [ ] Background tabpanel, kartu/tabel, dan tombol tab aktif/nonaktif tidak ikut diseragamkan.
- [ ] Teks, breadcrumb aktif, jam, navigasi tab, transisi, scroll, dan layout responsif tetap berfungsi.
- [ ] Dashboard sekolah, header utama, dan sidebar tetap seperti existing.
- [ ] Tes existing yang relevan dan build berhasil, atau kendala baseline/lingkungan dicatat secara spesifik.
- [ ] Bukti browser terang/gelap tersedia, atau status belum diverifikasi dinyatakan dengan jelas.
- [ ] Tidak ada perubahan backend, database, dependency, konfigurasi warna global, atau refactor yang tidak dibutuhkan.

## 7. Batas cakupan dan rollback

Issue ini terpisah dari planning standardisasi BaseTable dan perbaikan ikon tab. Jangan memasukkan migrasi tabel, perubahan icon resolver, penyesuaian tinggi header, atau redesign dashboard ke perubahan warna ini.

Rollback cukup mengembalikan class background root administrator yang diubah dalam issue ini. Tidak ada rollback database. Jangan menggunakan reset/revert luas yang membatalkan pekerjaan pengguna atau issue lain.

Risiko utama adalah efek visual pada area kosong root container karena warnanya juga mengikuti latar baru. Itu harus diperiksa pada browser; tidak memerlukan mekanisme konfigurasi atau perubahan struktur layout.
