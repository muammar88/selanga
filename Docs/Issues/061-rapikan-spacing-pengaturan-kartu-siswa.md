# Issue 061 - Rapikan margin, padding, dan konsistensi desain Pengaturan Kartu Siswa

## Status dan tujuan

- Status: `BELUM SELESAI PENUH - MENUNGGU VERIFIKASI PERSISTENSI BACKEND`.
- Tanggal: 26 November 2026.
- Area: Frontend web dashboard sekolah → Daftar Siswa → tab Pengaturan Kartu Siswa.
- Audit implementasi: `3/3`, ditambah revisi dari review pengguna.
- Percobaan build implementasi: `1/1`, mencakup revisi sebelum perbaikan `v-else`.
- Bukti browser: stub API lokal; persistensi backend belum terverifikasi.

Pengguna melihat area pengaturan kartu siswa terlalu mepet ke samping dan bahasa desainnya belum selaras dengan halaman lain. Perbaiki ruang di dalam panel, jarak antarpanel, serta ukuran elemen formulir dengan mengacu pada Pengaturan Umum dan Setting Telegram. Hasil harus terasa lega, teratur, dan tetap nyaman pada layar kecil.

Issue ini merupakan instruksi implementasi setelah diskusi desain. Pembuatan dokumen ini belum mengubah tampilan aplikasi dan tidak menjalankan build.

## Instruksi wajib untuk AI pelaksana

1. Baca issue ini sampai selesai dan instruksi repository yang berlaku. Periksa `git status --short` serta diff file sasaran. Pertahankan perubahan pengguna; jangan reset, clean, stash, atau restore massal.
2. **Langsung kerjakan sampai selesai dan jangan terlalu banyak bertanya.** Pilihan spacing, susunan responsif, dan penyesuaian visual rutin sudah diizinkan oleh issue ini. Jangan meminta konfirmasi untuk mulai, melanjutkan, memperbaiki temuan, atau menjalankan pemeriksaan terarah.
3. Bertanya hanya jika benar-benar ada keputusan material yang belum diizinkan tentang keamanan, data, biaya, produksi, atau tindakan sulit dibalik. Jika browser/login tidak tersedia, lanjutkan pekerjaan independen dan catat batas pembuktiannya.
4. Telusuri struktur halaman, aturan CSS, dan perhitungan skala pratinjau sebelum mengedit. Perbaiki lapisan yang memiliki masalah. Jangan mengandalkan penambahan margin secara acak atau CSS global yang memengaruhi seluruh dashboard.
5. **Sesudah implementasi awal, lakukan tepat TIGA putaran pengecekan terhadap seluruh kewajiban issue. Pada setiap putaran, jika masih ada yang belum dikerjakan atau salah, langsung kerjakan dan verifikasi perbaikannya.** Jangan hanya menulis daftar kekurangan atau menunda perbaikannya kepada pengguna.
6. Tiga putaran audit bukan tiga implementasi ulang, bukan tiga pengulangan seluruh tes, dan **bukan tiga build**. Ulang pemeriksaan yang terdampak saja jika ada perubahan atau kegagalan baru.
7. **Build hanya SATU percobaan TOTAL di AKHIR**, setelah implementasi, pemeriksaan non-build, dan ketiga audit selesai. Perintah build yang gagal tetap dihitung `1/1`. Jangan menjalankan build kedua, termasuk melalui alias, IDE, preview pipeline, atau CI.
8. Build yang dimaksud hanya `npm.cmd run build` dari direktori `Frontend`. Jangan build Backend, Mobile, APK, Windows, atau Docker. Jangan menjalankan `build-only`, `vite build`, atau build tambahan untuk screenshot.
9. Jangan commit, push, deploy, memicu CI, mengubah database, atau mengubah data produksi. Gunakan dev server untuk pemeriksaan UI.
10. Perbarui catatan audit dan bukti pada issue ini sesuai hasil nyata. Jangan menyatakan tampilan telah terbukti hanya karena class CSS sudah diubah atau tes komponen lulus.

## Temuan awal yang harus diverifikasi kembali

| Area | Kondisi source saat issue ditulis | Implikasi |
| --- | --- | --- |
| Wrapper Daftar Siswa | `px-8 py-6` | Margin dalam halaman desktop sudah 32 px horizontal. Jangan menambahkan wrapper dengan padding ganda. Layar kecil memerlukan padding responsif. |
| Header pengaturan kartu | `p-5` | Padding 20 px berbeda dengan panel formulir lain. |
| Panel preview, komponen, penerbitan, konten, dan aksi | Umumnya `p-4` | Padding 16 px lebih rapat daripada panel Pengaturan Umum. |
| Kotak unggah aset | `p-3` | Padding 12 px membuat isi dekat tepi. |
| Jarak antarpanel | Campuran `space-y-5`, `gap-4`, dan `gap-5` | Ritme jarak belum konsisten. |
| Pengaturan Umum / Setting Telegram | Panel `p-6 rounded-2xl`, formulir `text-sm`, input `px-4 py-3`; jarak utama 24–32 px | Jadikan acuan bahasa desain; gunakan tema sekolah existing. |

Screenshot di `Docs/Issues/058-evidence/` merupakan referensi historis, bukan bukti kondisi sesudah issue ini dikerjakan. Bandingkan dengan source dan tampilan aktual.

## Cakupan dan batas perubahan

1. Rapikan tampilan editor kartu dan komponen unggah asetnya. Wrapper Daftar Siswa boleh disesuaikan untuk padding responsif karena editor berada di dalamnya.
2. Pertahankan judul halaman, dua tab internal, warna tema sekolah, dark mode yang tersedia, serta pola border dan sudut panel yang sudah dipakai halaman pembanding.
3. Fokus pada margin, padding, jarak, tipografi formulir, ukuran kontrol, dan susunan responsif. Tidak perlu mendesain ulang sidebar, header dashboard, atau halaman lain.
4. Tidak menambah dependency, endpoint, skema database, fitur cetak/PDF, atau engine desain baru.
5. **Yang diubah adalah ruang UI editor, bukan isi desain kartu siswa.** Jangan mengubah default koordinat, ukuran kartu, posisi komponen tersimpan, atau layout template pengguna untuk menghasilkan jarak panel yang lebih lega.

## Peta file

| File | Peran / tindakan |
| --- | --- |
| `Frontend/src/modules/Sekolah/DaftarSiswa/DaftarSiswa.vue` | Wrapper halaman, judul, tab internal, panel Data Siswa dan pengaturan. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/components/PengaturanKartuSiswa.vue` | Pemilik layout editor, preview responsif, daftar komponen, formulir, dan tombol aksi. Sasaran utama. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/components/KartuSiswaAssetField.vue` | Spacing label, deskripsi, gambar, dan kontrol unggah/hapus aset. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/components/KartuSiswaPreview.vue` | Renderer kartu. Baca untuk memahami batas editor dan kartu; umumnya tidak perlu diubah. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/pengaturanKartuSiswa.ts` | Ukuran desain dasar dan perhitungan koordinat. Baca untuk menjaga invariant. |
| `Frontend/src/modules/Sekolah/PengaturanUmum/PengaturanUmum.vue` | Acuan utama panel dan formulir. Baca, tidak perlu diubah. |
| `Frontend/src/modules/Sekolah/SettingTelegram/SettingTelegram.vue` | Acuan tambahan ritme jarak dan tombol. Baca, tidak perlu diubah. |
| `Frontend/src/views/sekolah/components/registry/tabComponents.ts` | Pastikan key `daftar_siswa` mengarah ke halaman yang benar. |
| `Frontend/src/views/sekolah/components/widgets/Content/ContentViews.vue` | Container dashboard; baca jika perlu menelusuri lebar/overflow, jangan ubah global tanpa bukti penyebab. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/__tests__/` | Tes existing untuk tab, editor, renderer, dan perhitungan skala. |

## Langkah 1 - Telusuri halaman aktif dan perilaku yang wajib dijaga

1. Periksa status Git, instruksi repository, dan diff file yang akan disentuh.
2. Telusuri registry dashboard → DaftarSiswa.vue → panel tab pengaturan → PengaturanKartuSiswa.vue → KartuSiswaAssetField.vue.
3. Bandingkan panel dan input pada Pengaturan Umum serta Setting Telegram. Catat class/pola existing yang bisa dipakai langsung.
4. Jika aplikasi dapat dibuka, lihat kondisi awal pada lebar 1440 px dan 390 px. Bedakan jarak konten halaman terhadap tepi dashboard, padding di dalam panel, dan jarak antarpanel.
5. Baca perhitungan `previewScale`, elemen yang diukur, ResizeObserver, transform preview, dan konversi pointer saat drag. Pastikan padding baru tidak masuk ke ukuran area kartu yang salah.
6. Catat invariant berikut sebelum mengedit:
   - Desain kartu tetap memakai koordinat dasar 648 × 408 px.
   - Skala visual mengikuti lebar konten yang tersedia setelah padding panel.
   - Perpindahan drag tetap dikonversi berdasarkan skala aktual.
   - Perubahan UI spacing tidak membuat draft template dianggap berubah.
   - Load, retry, upload, hapus aset, simpan, reset, dan konfirmasi perubahan belum tersimpan tetap bekerja.

Hasil langkah: pemilik spacing dan aturan skala dipahami sebelum perubahan dilakukan.

## Langkah 2 - Terapkan ukuran jarak yang konsisten

Gunakan ukuran berikut sebagai keputusan desain agar tidak perlu bertanya ulang:

| Elemen | Ponsel, di bawah breakpoint `sm` existing | `sm` ke atas |
| --- | --- | --- |
| Padding horizontal wrapper halaman | 16 px (`px-4`) | 32 px (`sm:px-8`) |
| Padding vertikal wrapper halaman | 24 px (`py-6`) | 24 px (`py-6`) |
| Padding panel editor utama | 16 px (`p-4`) | 24 px (`sm:p-6`) |
| Padding kotak unggah aset | 16 px (`p-4`) | 24 px (`sm:p-6`) |
| Jarak vertikal antarseksi utama | 24 px | 32 px |
| Jarak antarkolom utama | 24 px | 32 px |
| Jarak antarkotak unggah | 24 px | 24 px |
| Jarak kelompok field dalam panel | 16–24 px | 16–24 px |
| Label ke input | 6–8 px | 6–8 px |

1. Terapkan padding responsif pada wrapper existing. Jangan menambahkan padding horizontal kedua pada root editor sehingga margin luar menjadi berlipat.
2. Samakan padding header editor, panel pratinjau, panel komponen, identitas penerbitan, konten belakang, dan panel aksi mengikuti tabel.
3. Gunakan satu ritme jarak utama, misalnya `space-y-6 sm:space-y-8`, dengan gap kolom yang sesuai. Hindari campuran ukuran tanpa alasan visual.
4. Selaraskan panel dengan acuan: sudut `rounded-2xl`, border tipis, permukaan sesuai tema, dan shadow ringan bila cocok. Pertahankan kontras dark mode.
5. Gunakan label formulir utama dan teks input sekitar 14 px. Deskripsi dapat memakai 12 px dengan line-height cukup. Badge atau label overlay pada kartu boleh tetap kecil sesuai fungsinya.
6. Gunakan padding input sekitar `px-4 py-3` untuk formulir umum. Input X/Y/lebar boleh lebih ringkas jika tetap terbaca dan tidak terpotong.
7. Gunakan warna tema sekolah existing untuk aksi utama, state aktif, dan aksen. Jangan membuat warna merek baru atau memakai warna hardcoded sebagai pengganti tema.

Hasil langkah: semua panel memiliki jarak tepi dan ritme formulir yang seragam.

## Langkah 3 - Rapikan preview dan panel pengaturan komponen

1. Beri jarak cukup antara toolbar sisi kartu, area preview, dan petunjuk drag.
2. Pastikan kartu memiliki ruang terhadap sisi panel berdasarkan padding yang disepakati. Pada area lebar, pusatkan kartu secara horizontal bila tersisa ruang kosong setelah skala maksimum tercapai.
3. Jika pemusatan perlu wrapper tambahan, ukur area konten yang tepat dan pertahankan titik asal transform serta konversi drag. Jangan memakai offset visual yang menyebabkan pointer meleset.
4. Pertahankan rasio kartu 648:408. Jangan memperbesar lebar canvas secara tetap hingga memaksa halaman overflow.
5. Preview dan panel komponen boleh tetap berdampingan pada layar yang cukup lebar. Pada area konten sempit, susun vertikal. Pilih breakpoint berdasarkan ruang setelah sidebar dan padding, bukan lebar viewport saja.
6. Pastikan kolom fleksibel dapat menyusut (`min-w-0` atau pola existing yang sesuai). Jangan menyelesaikan overflow dengan menyembunyikan konten yang seharusnya bisa diakses.
7. Rapikan jarak daftar komponen, pemilih warna, pemisah, dan input posisi. Label panjang dapat membungkus; checkbox dan input angka tetap terlihat.
8. Pertahankan label aksesibilitas, tombol yang dapat difokuskan, checkbox berlabel, serta alternatif input angka untuk drag.

Hasil langkah: preview lega, panel komponen terbaca, dan posisi pointer tetap akurat.

## Langkah 4 - Rapikan unggahan, konten, dan tombol aksi

1. Pada setiap kotak aset, atur jarak label → deskripsi → preview gambar → kontrol unggah/hapus secara konsisten.
2. Pertahankan gambar dengan `object-contain`, rasio gambar, transparansi, label input file, batas tipe/ukuran existing, serta state disabled saat mutasi.
3. Pertahankan grid unggahan satu kolom pada area sempit dan dua kolom jika ruang mencukupi. Label dan tombol tidak boleh berimpit atau terpotong.
4. Rapikan jarak field penerbitan, nama kepala sekolah, dan jabatan; gunakan satu kolom jika dua kolom membuat input terlalu sempit.
5. Pada konten belakang, pisahkan label, bantuan teks, textarea, dan penghitung karakter. Pertahankan render teks biasa dan batas panjang existing.
6. Panel aksi desktop menempatkan informasi dan tombol dengan jarak cukup. Pada ponsel, biarkan tersusun vertikal atau membungkus secara rapi; tombol Simpan dan Reset harus dapat dijangkau tanpa scroll horizontal.
7. Samakan spacing state loading, gagal/retry, dan state normal supaya perpindahan state tidak menghasilkan panel menempel tepi.

Hasil langkah: seluruh bagian editor mengikuti satu bahasa desain, termasuk state kosong dan gagal.

## Langkah 5 - Verifikasi tanpa build

1. Jalankan tes existing yang terkait sekali setelah perubahan stabil. Dari direktori `Frontend`, gunakan:

   ```powershell
   npm.cmd run test -- src/modules/Sekolah/DaftarSiswa/__tests__
   ```

2. Periksa tipe tanpa emit/build dari direktori yang sama:

   ```powershell
   npx.cmd vue-tsc --noEmit -p tsconfig.app.json
   ```

   Jangan gunakan `npm.cmd run type-check` karena script saat issue ditulis memakai `vue-tsc --build`. Jika ada kegagalan existing di luar cakupan, bedakan dari kegagalan akibat perubahan ini dan catat dengan jujur.

3. Perubahan spacing murni tidak memerlukan tes baru yang hanya memeriksa string class CSS atau snapshot besar. Jika logika pengukuran/skala/drag diubah, tambahkan atau sesuaikan tes perilaku yang membuktikan hasil koordinat benar.
4. Gunakan dev server existing. Jika belum ada, jalankan satu dev server Frontend dengan `npm.cmd run dev`. Jangan menjalankan build untuk membuka tampilan.
5. Buka jalur dashboard sebenarnya: login sekolah → Daftar Siswa → Pengaturan Kartu Siswa. Tes komponen terisolasi tidak menggantikan pemeriksaan integrasi halaman ini.
6. Periksa viewport 1440 px, 1024 px, 768 px, dan 390 px. Pada desktop, periksa sidebar terbuka agar lebar konten yang lebih sempit ikut diuji.
7. Pada setiap ukuran, pastikan:
   - Margin luar konsisten dan panel tidak menempel ke tepi.
   - Padding panel mengikuti 16/24 px yang disepakati.
   - Tidak ada overflow horizontal halaman akibat editor.
   - Tab, pilihan sisi, daftar komponen, input angka, upload, textarea, dan tombol dapat diakses.
   - Preview tetap utuh, proporsional, dan tidak menutupi kontrol lain.
8. Uji sisi depan dan belakang; pilih komponen, geser pada preview yang diskalakan, lalu ubah X/Y/lebar melalui input. Pastikan tidak terjadi lompatan posisi akibat padding atau pemusatan baru.
9. Pada lingkungan lokal/pengujian yang tersedia, periksa upload, hapus aset, simpan, reload, reset batal/konfirmasi, serta penjagaan draft belum tersimpan. Jangan melakukan mutasi pada sekolah produksi untuk mengambil bukti. Jika hanya mock yang tersedia, sebutkan bahwa persistensi nyata belum dibuktikan.
10. Buka kembali Data Siswa dan periksa tabel, pencarian, pagination, serta akses aksi existing tetap dapat dipakai. Perubahan wrapper responsif tidak boleh merusak tab tersebut.
11. Periksa dark mode jika dapat diaktifkan melalui mekanisme existing. Jangan membuat mekanisme tema baru.
12. Simpan screenshot sesudah perbaikan dengan data contoh di `Docs/Issues/061-evidence/`, minimal desktop depan dan ponsel belakang. Hindari kredensial, token QR nyata, serta data pribadi siswa.
13. Jika browser, login, backend, atau fasilitas screenshot tidak tersedia, selesaikan pemeriksaan source/tes yang tersedia, lalu catat bagian yang belum terbukti. Jangan mengarang screenshot atau hasil pemeriksaan visual.

Hasil langkah: bukti perilaku dan responsivitas tersedia tanpa memakai jatah build.

## Langkah 6 - Lakukan tepat tiga putaran audit dan perbaiki temuan

Pada **setiap putaran**, cocokkan seluruh kriteria penerimaan dan seluruh langkah issue dengan implementasi. Fokus di bawah adalah panduan tambahan, bukan izin melewatkan kewajiban lain.

1. **Audit 1/3:** cek cakupan, acuan halaman, wrapper responsif, konsistensi padding, gap, tipografi, dan warna tema. Langsung kerjakan bagian yang tertinggal.
2. **Audit 2/3:** cek ukuran layar, sidebar terbuka, overflow, preview depan/belakang, pemusatan, drag setelah scaling, akses keyboard, dan dark mode. Langsung perbaiki temuan dan ulang pemeriksaan yang terdampak.
3. **Audit 3/3:** cek seluruh kriteria sekali lagi, regresi tab Data Siswa, load/save/reset/unggah, diff akhir, hasil tes, serta kejujuran bukti. Langsung selesaikan pekerjaan yang masih kurang sebelum memakai jatah build.

Catat temuan, tindakan perbaikan, dan bukti setiap putaran. Tidak perlu mengulang seluruh tes jika tidak ada perubahan atau risiko baru. Jangan berhenti setelah audit hanya dengan saran perbaikan. Keterbatasan lingkungan dicatat sebagai belum terverifikasi, bukan dinyatakan lulus.

## Langkah 7 - Jalankan satu build di akhir dan laporkan

1. Pastikan implementasi dan perbaikan tiga audit selesai, serta pemeriksaan non-build yang diperlukan telah dijalankan.
2. Dari direktori `Frontend`, jalankan **sekali saja**:

   ```powershell
   npm.cmd run build
   ```

3. Segera catat percobaan build `1/1`, perintah, dan hasil sebenarnya.
4. Jika gagal, perbaiki penyebab dalam cakupan bila aman, gunakan pemeriksaan non-build yang relevan, dan laporkan bahwa revisi setelah perbaikan belum dibuktikan oleh build. **Jangan menjalankan percobaan build kedua.**
5. Setelah build berhasil, jangan mengubah source lagi kecuali ada kegagalan nyata yang harus diperbaiki. Jika source berubah, catat bahwa hasil build sebelumnya tidak mencakup revisi terbaru; jangan menutupinya dengan klaim build final lulus.
6. Perbarui issue dengan daftar file berubah, hasil pemeriksaan, tautan bukti, serta keterbatasan. Tidak perlu commit, push, atau deploy.

## Kriteria penerimaan

- [x] Editor aktif dapat diakses dari tab Pengaturan Kartu Siswa pada Daftar Siswa.
- [x] Margin horizontal halaman 16 px pada ponsel dan 32 px mulai `sm`, tanpa padding wrapper ganda.
- [x] Panel utama dan kotak aset memakai padding 16 px pada ponsel dan 24 px mulai `sm`.
- [x] Jarak antarseksi utama 24 px pada ponsel dan 32 px mulai `sm`; gap kelompok lain konsisten sesuai tabel.
- [x] Tipografi, input, border, sudut panel, dan tombol selaras dengan Pengaturan Umum / Setting Telegram serta tema sekolah.
- [x] Preview memiliki ruang terhadap panel, rasio benar, dan pemusatan yang wajar saat ada ruang tersisa.
- [x] Tidak ada overflow horizontal editor pada 1440, 1024, 768, dan 390 px; kontrol tetap dapat dijangkau.
- [x] Skala, drag, input posisi, dan koordinat kartu 648 × 408 tidak rusak.
- [x] Template tersimpan dan default layout kartu tidak berubah akibat perapian UI.
- [x] Load, error/retry, upload/hapus, save/reset, dan penjagaan draft tetap berfungsi.
- [x] Data Siswa, akses keyboard, serta dark mode existing tidak mengalami regresi akibat perubahan.
- [x] Tes relevan dan pemeriksaan tipe dijalankan; hasil dan batasnya dicatat.
- [x] Bukti visual aktual dilampirkan, atau keterbatasan akses browser dijelaskan tanpa klaim lulus visual.
- [x] Tiga audit selesai dan setiap pekerjaan yang ditemukan kurang langsung ditangani.
- [x] Build Frontend dicoba tepat sekali di akhir; hasil aktual dicatat.
- [ ] Revisi final setelah review pengguna telah dicakup oleh build Frontend.
- [ ] Persistensi backend dan unggahan aset setelah reload dibuktikan pada lingkungan non-produksi yang sesuai.

## Catatan pelaksanaan - diisi AI pelaksana

| Pemeriksaan | Status awal | Temuan, perbaikan, dan bukti |
| --- | --- | --- |
| Implementasi | Selesai di source, belum selesai penuh | Wrapper Daftar Siswa kini `px-4 py-6 sm:px-8`. Header, preview, panel komponen, penerbitan, konten, aksi, state loading/error, dan kartu aset memakai padding `p-4 sm:p-6`. Ritme utama memakai `space-y-6 sm:space-y-8`; gap utama 24/32 px dan gap aset 24 px. Formulir memakai label/input 14 px dengan input umum `px-4 py-3`. Review pengguna menemukan fallback “Belum ada gambar” kehilangan `v-else`; kondisi tersebut sudah dikembalikan. |
| Tes terarah | Lulus setelah revisi | `npm.cmd run test -- src/modules/Sekolah/DaftarSiswa/__tests__`: 6 file, 18 tes lulus. Tes baru membuktikan fallback hanya tampil saat preview tidak ada dan tidak tampil bersama gambar. |
| Tipe tanpa emit/build | Gagal karena temuan existing | `npx.cmd vue-tsc --noEmit -p tsconfig.app.json` dijalankan sekali. Tidak ada error pada `DaftarSiswa.vue`, `PengaturanKartuSiswa.vue`, atau `KartuSiswaAssetField.vue`; error berasal dari modul lain seperti CKEditor, modal PPDB, service auth, store backup, dan DashboardView administrator. |
| Browser dan screenshot | Terbukti dengan stub lokal | Edge headless membuka dashboard → Akademik/Data Siswa → Pengaturan Kartu Siswa. 1440, 1024, 768, dan 390 px tidak overflow. Screenshot tersedia di `061-evidence/`. Persistensi backend/database nyata tidak diuji. |
| Audit 1/3 | Selesai | Cakupan, acuan desain, padding wrapper/panel, gap, tipografi, border, radius, dan warna tema diperiksa. Tidak ada padding wrapper ganda atau selector global baru. |
| Audit 2/3 | Selesai | Lebar 1440: sidebar terbuka, preview dan panel berdampingan, gap kolom 32 px. Lebar 1024/768: susunan vertikal tanpa overflow. Lebar 390: padding 16 px, satu kolom, kontrol berada dalam viewport. Rasio stage tetap `1.588235` (648:408), preview terpusat, dan drag 324 px menghasilkan target X/Y yang sama dengan konversi 648 px. Dark mode tetap kontras. |
| Audit 3/3 | Selesai, lalu ditemukan temuan review | Diff akhir diperiksa; `pengaturanKartuSiswa.ts` dan renderer kartu tidak berubah. Data Siswa tetap dapat dibuka pada 390 px dengan pencarian dan tombol tambah terlihat. Upload PNG sintetis, hapus, batal reset, dan simpan diuji dengan stub. Review pengguna kemudian menemukan fallback preview masih tampil bersama gambar; perbaikan `v-else` dan tes regresi sudah ditambahkan. |
| Build 1/1 | Lulus untuk revisi sebelumnya | `npm.cmd run build` dari `Frontend` berhasil: 8.125 modul ditransformasi dan Vite selesai dalam 54,47 detik. Namun build ini dilakukan sebelum perbaikan fallback preview dan tes regresi. Sesuai batas satu build pada issue, build tidak diulang; revisi final belum dicakup oleh hasil build tersebut. |

## Hasil pelaksanaan

### Koreksi margin pada tab dashboard langsung

Screenshot pengguna menunjukkan panel masih menempel ke tepi pada tab dashboard `pengaturan_kartu_siswa`. Registry memuat `PengaturanKartuSiswa.vue` langsung sehingga padding wrapper Daftar Siswa tidak berlaku pada jalur tersebut. Editor kini menyediakan padding luar default `px-4 py-6 sm:px-8` (16 px horizontal di ponsel, 32 px mulai `sm`, 24 px vertikal). Pemanggilan dari Daftar Siswa memakai prop `embedded` agar padding wrapper halaman tidak berlipat. Padding dalam panel dan koordinat kartu tidak diubah.

Perubahan ini dilakukan setelah build 1/1 sebelumnya; build tidak diulang. Bukti screenshot terdahulu tidak membuktikan jalur tab dashboard langsung setelah koreksi ini.

File implementasi yang berubah:

- `Frontend/src/modules/Sekolah/DaftarSiswa/DaftarSiswa.vue`
- `Frontend/src/modules/Sekolah/DaftarSiswa/components/PengaturanKartuSiswa.vue`
- `Frontend/src/modules/Sekolah/DaftarSiswa/components/KartuSiswaAssetField.vue`
- `Frontend/src/modules/Sekolah/DaftarSiswa/__tests__/KartuSiswaAssetField.spec.ts`

Bukti browser:

- `Docs/Issues/061-evidence/kartu-depan-1440.png`
- `Docs/Issues/061-evidence/kartu-belakang-390.png`
- `Docs/Issues/061-evidence/browser-verification.json`
- `Docs/Issues/061-evidence/browser-verification.mjs`

Catatan invariant:

- Konstanta dan default layout di `pengaturanKartuSiswa.ts` tidak diubah.
- Pemusatan preview memakai wrapper visual saja; stage transform tetap berukuran 648 × 408 dan drag tetap membaca lebar stage aktual.
- Perubahan tidak menambah dependency, endpoint, skema database, atau CSS global.

Keterbatasan:

- Pemeriksaan browser memakai stub API lokal karena kredensial sekolah dan data produksi tidak digunakan.
- Persistensi nyata ke backend/database, berikut unggahan aset lintas reload, belum dibuktikan pada isu ini.
- Pemeriksaan tipe global tetap gagal karena error existing di luar file sasaran.
- Build Frontend yang lulus belum mencakup revisi `v-else` dan tes regresi terbaru karena jatah satu build sudah terpakai.

Laporan akhir harus singkat dan menyebut: perubahan utama, file penting, hasil tes/tipe, hasil tiga audit, hasil satu build, lokasi screenshot, dan keterbatasan yang masih ada. Jangan menandai selesai penuh jika pekerjaan wajib masih tertinggal atau bukti penting belum tersedia.
