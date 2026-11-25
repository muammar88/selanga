# Issue 058 - Tambahkan tab Pengaturan Kartu Siswa pada Daftar Siswa

## Status dan tujuan

- Status: `IMPLEMENTED DENGAN BATASAN VERIFIKASI` — seluruh temuan review sudah diperbaiki; artefak build terakhir dibuat sebelum koreksi ini.
- Tanggal: 25 November 2026.
- Cakupan: aplikasi web Selanga, Frontend Vue dan Backend NestJS, beserta penyimpanan template per sekolah.
- Audit implementasi: `3/3`.
- Percobaan build: `1/1` berhasil, tetapi dilakukan sebelum koreksi review terakhir dan bukan bukti build atas revisi terbaru.

Pengguna ingin menambahkan tab untuk mengatur kartu siswa di dalam submenu **Daftar Siswa**. Referensi bentuk dan perilakunya adalah:

`D:\PROJECT\NODEJS\santrensmart\apps\Frontend\src\modules\Pesantren\PengaturanCetak`

**Syarat utama: tab harus benar-benar muncul dan bisa digunakan dari aplikasi yang berjalan.** Membuat komponen atau endpoint tanpa memasangnya pada halaman aktif tidak memenuhi issue ini.

Alur hasil yang diharapkan: pengguna sekolah masuk ke aplikasi → membuka submenu Daftar Siswa → melihat tab Data Siswa dan Pengaturan Kartu Siswa → membuka pengaturan → mengubah desain → menyimpan → memuat ulang halaman → desain tetap tersimpan untuk sekolah tersebut.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue dan instruksi repository yang berlaku sebelum bekerja. Periksa `git status --short` dan diff file sasaran. Banyak file sudah memiliki perubahan lokal, termasuk DaftarSiswa dan komponen dashboard. Pertahankan pekerjaan tersebut; jangan reset, clean, stash, atau restore massal.
2. **Langsung kerjakan sampai selesai; jangan terlalu banyak bertanya.** Gunakan keputusan dalam issue ini untuk rincian rutin. Jangan bertanya untuk mulai, melanjutkan langkah, menjalankan tes terarah, atau memperbaiki temuan.
3. Bertanya hanya jika ada keputusan material yang belum diizinkan tentang keamanan, kehilangan data, biaya, produksi, atau tindakan sulit dibalik. Jika alat verifikasi tidak tersedia, lanjutkan pekerjaan lain dan catat keterbatasannya dengan jujur.
4. Telusuri perilaku dan pemilik data sebelum mengedit. Reuse pola autentikasi sekolah, client API, upload, notifikasi, editor, dan branding yang sesuai. Hindari refactor yang tidak terkait dan dependency baru bila dependency terpasang sudah cukup.
5. **Setelah implementasi awal, lakukan tepat TIGA putaran pengecekan terhadap seluruh kewajiban issue. Pada setiap putaran, jika ada yang belum dikerjakan atau salah, langsung kerjakan dan verifikasi.** Jangan berhenti pada daftar saran.
6. Tiga audit bukan tiga implementasi, bukan mengulang semua tes tiga kali, dan **bukan tiga build**. Ulang tes hanya untuk perubahan, kegagalan, atau risiko baru yang relevan.
7. **Build hanya SATU percobaan TOTAL di AKHIR**, setelah implementasi, tes, pemeriksaan tipe, dan ketiga audit selesai. Perintah build yang gagal tetap dihitung `1/1`; perbaiki penyebab bila aman tetapi jangan menjalankan build kedua. Laporkan hasil sebenarnya.
8. Satu build tersebut adalah **Frontend web** dengan `npm.cmd run build` dari direktori Frontend. Jangan build Backend, Flutter/APK, Windows, Docker, atau memicu build lain lewat alias/IDE/CI. Pemeriksaan Backend memakai tes dan TypeScript tanpa emit.
9. Jangan commit, push, deploy, memicu CI, reset database, seed penuh, atau mengubah database/data produksi. Migrasi baru boleh dibuat dan diuji hanya pada database pengujian terisolasi yang diizinkan. Jangan menampilkan kredensial.
10. Perbarui issue ini dengan bukti nyata. Jangan mengklaim tab terlihat hanya karena komponen ada atau build berhasil. Jangan menandai selesai penuh jika perilaku wajib belum bekerja atau bukti wajib belum tersedia.

## Keputusan cakupan agar pelaksana tidak perlu bertanya ulang

1. Fitur ini berada di **web dashboard sekolah**, di dalam halaman Daftar Siswa. Tidak membuat tab Flutter Mobile atau submenu sidebar baru. Kata aplikasi pada issue ini merujuk web Selanga yang memuat submenu tersebut.
2. Halaman memiliki tab **Data Siswa** dan **Pengaturan Kartu Siswa**. Tab awal adalah Data Siswa. CRUD, pencarian, pagination, kenaikan kelas, dan modal QR yang tersedia harus tetap bekerja.
3. Tab pengaturan langsung terlihat bagi pengguna yang memang berhak membuka Daftar Siswa. Tidak bergantung pada data siswa tersedia, template pernah dibuat, flag tersembunyi, atau menu baru yang belum diregistrasikan. Kegagalan API template tidak boleh menyembunyikan tombol tab atau merusak Data Siswa.
4. Satu template kartu siswa per sekolah. Template memuat sisi depan dan belakang, latar masing-masing, layout, warna teks masing-masing sisi, konten belakang, serta identitas penandatangan yang diperlukan. Tidak menambah jenis kartu kesehatan, pegawai, wali, atau identitas bendahara dari aplikasi referensi.
5. Default kartu horizontal dengan rasio CR80, pratinjau desain `648 × 408 px`. Ini ukuran koordinat desain, bukan ukuran elemen yang harus memaksa layar kecil menjadi lebar. Pratinjau diskalakan responsif tanpa mengubah koordinat tersimpan.
6. Komponen depan: identitas sekolah/logo, foto siswa, nama, NIS, kelas, tempat/tanggal lahir, alamat, dan QR. Komponen belakang: konten ketentuan, tempat/tanggal penerbitan berupa teks pengaturan, jabatan/nama kepala sekolah, tanda tangan, dan stempel. Setiap komponen dapat ditampilkan/disembunyikan, digeser, dan diatur X/Y serta lebarnya. Warna teks diatur per sisi seperti referensi; tidak perlu editor font bebas.
7. Nama/logo/alamat sekolah memakai sumber identitas sekolah existing. Nama/jabatan penandatangan, tanda tangan, dan stempel reuse sumber existing jika makna dan otorisasinya cocok; jika belum ada, simpan dalam pengaturan kartu. Jangan menyalin rahasia atau seluruh metadata sekolah ke respons.
8. Pratinjau memakai data contoh yang jelas diberi label **Data contoh**, sehingga editor tetap berguna saat belum ada siswa. Data kosong memiliki fallback yang rapi. QR contoh bukan token siswa nyata.
9. Bila pratinjau memakai siswa nyata, ambil QR melalui alur QR existing. Format existing adalah `selanga:student:v1:<qr_token>`; jangan membuat token kedua, mengganti payload, atau membuat QR hanya dari NIS/ID. QR tetap hanya identifikasi siswa, bukan akses mencatat absensi tanpa autentikasi petugas.
10. Ada aksi Simpan Pengaturan dan Kembalikan ke Bawaan. Reset memerlukan konfirmasi karena menghapus penyesuaian desain. Reset hanya menyentuh pengaturan kartu sekolah aktif, tidak data siswa/QR/identitas umum sekolah.
11. Tahap ini mencakup **pengaturan, persistensi, dan pratinjau**. Cetak kartu per siswa, cetak massal, PDF, dan ekspor belum diputuskan pengguna dan berada di luar issue. Jangan membuat tombol cetak yang belum berfungsi atau mengklaim fitur cetak selesai.
12. Jangan menyimpan template hanya di localStorage/memori atau mengandalkan file source aplikasi referensi saat runtime. Aplikasi referensi hanya dibaca sebagai contoh dan tidak boleh diubah.

## Peta source awal

Verifikasi source terbaru sebelum mengedit; lokasi berikut adalah petunjuk, bukan jaminan kontrak tidak berubah.

| Lokasi | Peran |
| --- | --- |
| `Frontend/src/modules/Sekolah/DaftarSiswa/DaftarSiswa.vue` | Halaman yang harus menampilkan dua tab. Sudah memiliki perubahan lokal. |
| `Frontend/src/views/sekolah/components/registry/tabComponents.ts` | Registry dashboard: key `daftar_siswa` memuat DaftarSiswa.vue. Ini titik penting untuk memastikan halaman aktif benar. |
| `Frontend/src/views/sekolah/components/widgets/Content/ContentViews.vue` dan `widgets/Sidebar/SidebarArea.vue` | Telusuri pembukaan submenu dan render konten aktual; jangan mengganti arsitektur dashboard dengan route paralel. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/components/SiswaQrModal.vue` | Memuat QR melalui service existing. |
| `Frontend/src/service/sekolah/siswa.ts`, `Frontend/src/service/api_sekolah*` | Client API sekolah dan konvensi response envelope. |
| `Frontend/src/utils/qr-code.ts` | Renderer QR existing. |
| `Frontend/src/components/Form/InputCKEditor.vue` | Editor rich text terpasang yang perlu ditinjau untuk konten belakang. |
| `Frontend/src/modules/Sekolah/PengaturanUmum/`, `Frontend/src/stores/sekolahStore.ts` | Sumber branding/identitas sekolah dan pola pengaturan. |
| `Backend/src/sekolah/siswa/` | Otorisasi siswa dan endpoint QR. |
| `Backend/src/sekolah/pengaturan_umum/`, `Backend/src/sekolah/sekolah.module.ts` | Pola service/controller dan registrasi modul sekolah. |
| `Backend/prisma/schema.prisma` dan direktori migrasi | Model Sekolah, Siswa, dan penyimpanan template yang perlu ditentukan. |
| `Backend/src/common/interceptors/image-processor.interceptor.ts` | Tinjau pola pemrosesan gambar; jangan memotong latar kartu menjadi foto persegi. |

Referensi yang harus dibaca:

- `D:\PROJECT\NODEJS\santrensmart\apps\Frontend\src\modules\Pesantren\PengaturanCetak\PengaturanCetak.vue`.
- `Components\EditTemplateEditor.vue` pada direktori yang sama.
- `D:\PROJECT\NODEJS\santrensmart\apps\Frontend\src\services\pesantren\pengaturan-cetak.service.ts`.
- Renderer dan helper layout yang diimpor editor referensi, seperlunya untuk memahami koordinat, komponen, dan sisi kartu.

Jangan menyalin import alias, endpoint pesantren, jenis kartu santri, pola penyimpanan privat, atau komponen UI referensi secara buta. Sesuaikan dengan Selanga.

## Langkah 1 - Telusuri alur aplikasi dan invariant

1. Baca instruksi repository, status Git, dan diff file yang akan disentuh.
2. Telusuri sidebar → key `daftar_siswa` → registry → konten dashboard → DaftarSiswa.vue. Catat komponen yang benar-benar dirender; jangan hanya melihat router.
3. Telusuri auth sekolah, permission Daftar Siswa, base URL API, envelope respons, serta sumber identitas sekolah.
4. Baca referensi editor dan renderer yang digunakannya. Daftar fitur yang diadaptasi harus cocok dengan keputusan cakupan di atas.
5. Periksa tempat penyimpanan pengaturan dan aset existing. Pilih tempat yang memiliki tanggung jawab jelas, bukan menumpuk JSON ke kolom tidak terkait atau mengganti seluruh `Sekolah.meta`.
6. Catat invariant: satu template per sekolah; semua baca/tulis/reset/aset dibatasi tenant sesi; koordinat memakai satu ukuran dasar; layout dan upload divalidasi server; tab selalu dapat dibuka melalui UI sekolah yang berhak.

Hasil: peta file yang akan diubah dan kontrak data yang jelas sebelum implementasi.

## Langkah 2 - Penyimpanan dan kontrak API

1. Reuse model pengaturan khusus kartu jika memang sudah ada. Jika belum, buat model sederhana misalnya `PengaturanKartuSiswa` dengan relasi unik `sekolah_id` ke Sekolah, konfigurasi layout JSON tervalidasi, konten belakang, referensi aset depan/belakang/ttd/stempel, dan field identitas penandatangan yang belum tersedia.
2. Gunakan migrasi aditif; jangan menghapus kolom/data existing. Tidak memerlukan seed siswa atau reset DB. Dokumentasikan cara menerapkan migrasi pada lingkungan target tanpa menjalankannya di produksi.
3. Tetapkan default layout deterministik di pemilik yang jelas. GET sekolah tanpa record mengembalikan konfigurasi bawaan yang lengkap; tidak gagal dan tidak perlu membuat data ketika hanya membaca jika tidak diperlukan.
4. Buat service/controller pengaturan kartu pada modul sekolah dan registrasikan pada modul yang benar. Usulan path: `GET/PUT sekolah/:sekolah_uuid/pengaturan-kartu-siswa` dan `POST .../reset`; ikuti konvensi repository jika berbeda. Frontend dan Backend harus memakai kontrak yang sama.
5. Ambil `sekolah_id` dari konteks sesi yang sudah divalidasi. Jangan percaya `sekolah_id`, UUID tenant, path file, atau URL aset bebas dari body. Terapkan permission existing; jangan hanya mengandalkan tab tersembunyi.
6. PUT mendukung menyimpan layout/konten dan unggahan yang berubah. Bedakan aset tidak diubah, diganti, dan dihapus secara eksplisit. FormData perlu parsing boolean/JSON yang benar; string `false` bukan true.
7. Validasi schema layout: hanya key komponen yang dikenal, angka finite, posisi/ukuran dalam batas kartu, warna valid, boolean asli setelah parsing, serta batas panjang konten. Jangan menerima JSON bebas tanpa validasi bertingkat.
8. Simpan perubahan konfigurasi secara konsisten. Cegah dua penyimpanan awal menciptakan dua record lewat unique constraint dan upsert/pola existing. Jangan menimpa pengaturan sekolah lain.
9. Respons hanya mengandung data editor yang diperlukan dengan bentuk stabil. Jangan bocorkan token sesi, password, secret sekolah, atau data siswa lain.

Hasil: load/save/reset bekerja dan terisolasi per sekolah, termasuk sekolah tanpa template awal.

## Langkah 3 - Unggahan dan keamanan konten

1. Reuse mekanisme upload/storage Selanga yang sesuai. Izinkan PNG/JPEG/WebP, maksimal 2 MB per file, untuk latar depan/belakang, tanda tangan, dan stempel. Periksa isi gambar server-side, bukan ekstensi atau MIME dari browser saja. Tolak SVG, file rusak, dan gambar dengan dimensi/dekode berlebihan mengikuti batas aman pemrosesan existing.
2. Pertahankan rasio latar dan transparansi PNG tanda tangan/stempel. Latar tidak dipotong oleh helper foto siswa persegi. Berikan petunjuk rekomendasi 648 × 408 px dan pratinjau hasil sebenarnya.
3. Nama/path aset dibuat server; klien tidak boleh memilih file sistem atau menghapus aset tenant lain. Untuk tanda tangan/stempel, gunakan akses aset terotorisasi/bertanda tangan bila tersedia; jangan otomatis menaruh dokumen sensitif ini pada URL publik tanpa pembatasan. Validasi kepemilikan saat membaca maupun menghapus aset.
4. Jangan hapus aset lama sebelum perubahan database berhasil. Bersihkan unggahan baru jika simpan gagal. Setelah sukses, hapus hanya aset tergantikan yang dimiliki template ini dan tidak direferensikan lagi. Reset tidak boleh menghapus logo sekolah bersama.
5. Jika konten belakang memakai rich text, sanitasi dengan allowlist aman pada batas server dan renderer. Tolak script, event handler, URL berbahaya, iframe, dan HTML aktif lainnya. Reuse sanitizer yang layak jika ada; jangan membuat sanitizer berbasis regex. Jika tidak ada sanitizer yang layak, gunakan teks biasa dengan baris baru secara aman dan jelaskan pilihan tersebut; jangan render HTML mentah dengan `v-html`.
6. Pada Frontend, revoke object URL saat diganti/unmount dan lepaskan event drag. Jangan membiarkan request lama menimpa sekolah/preview terbaru. Hindari menampilkan token QR nyata pada log atau screenshot bukti.

Hasil: upload, penggantian, penghapusan, reset, dan render konten tidak melewati batas tenant atau menimbulkan eksekusi HTML aktif.

## Langkah 4 - Editor dan pratinjau kartu

1. Buat komponen editor pada modul DaftarSiswa sesuai pola repository. Pisahkan renderer kartu dari panel pengaturan jika diperlukan agar layout preview memiliki satu interpretasi; jangan buat engine desain umum atau framework berbagai kartu.
2. Tampilkan area unggah latar depan/belakang, pemilih sisi, panel komponen, warna teks per sisi, dan pratinjau kartu yang langsung memperlihatkan perubahan lokal.
3. Komponen yang dipilih dapat digeser serta diubah X/Y/lebar melalui input berlabel. Konversi perpindahan pointer menggunakan skala preview: delta layar dibagi skala aktual kartu. Batasi posisi dan ukuran agar tetap di dalam kartu.
4. Berikan alternatif input angka untuk pengguna keyboard/touch; drag bukan satu-satunya cara mengubah layout. Gunakan kontrol berlabel dan fokus terlihat.
5. Pastikan foto/logo tidak melar, teks panjang tetap terbaca/terbatas area, dan QR memiliki bidang putih serta ruang kosong di sekelilingnya. Jangan memotong QR atau membuat ukuran begitu kecil hingga tidak berguna; validasi batasnya.
6. Sediakan default lengkap untuk semua komponen yang disebut di cakupan. Komponen opsional boleh tersembunyi secara default dan tetap bisa diaktifkan. Data kosong tidak merusak preview.
7. Sediakan editor konten belakang dan identitas penandatangan; gunakan istilah sekolah/siswa/kepala sekolah, bukan pesantren/santri/bendahara.
8. Simpan mengirim perubahan melalui API, memperlihatkan loading, mencegah submit ganda, menampilkan keberhasilan/kegagalan dengan notifikasi existing, dan mempertahankan perubahan lokal saat gagal.
9. Reset menampilkan konfirmasi, memanggil API reset, lalu memuat konfigurasi bawaan yang benar. Batal reset tidak mengubah data.
10. Muat ulang hasil simpan dari respons server. Tangani perpindahan tab/unmount saat load/save, dan cegah perubahan yang belum disimpan hilang diam-diam dengan konfirmasi atau pola dirty-state existing.

Hasil: editor dapat digunakan tanpa siswa, responsif, aksesibel, dan mencerminkan data yang benar-benar tersimpan.

## Langkah 5 - Pasang tab pada halaman yang benar-benar aktif

1. Pada DaftarSiswa.vue, letakkan dua tombol tab yang jelas di bawah judul halaman. Gunakan gaya dan warna tema sekolah yang sudah ada. Gunakan semantik tab yang benar termasuk status aktif, relasi panel, navigasi keyboard, dan fokus.
2. Pindahkan/kelompokkan tabel existing ke panel Data Siswa tanpa mengubah perilaku CRUD. Panel Pengaturan Kartu Siswa merender komponen editor yang diimpor dengan benar.
3. Pastikan registry `daftar_siswa` tetap memuat halaman tersebut. Jika dashboard menggunakan keep-alive/tab dinamis, pastikan klik tab internal tidak bertabrakan dengan tab dashboard atau kehilangan state secara tidak terduga.
4. Akses submenu melalui sidebar aplikasi. Pastikan tab pengaturan terlihat pada sekolah tanpa siswa/template, dapat diklik, dan request API mencapai endpoint yang benar. Jangan hanya membuka komponen terisolasi.
5. Pastikan tidak ada syarat `v-if` yang menyembunyikan seluruh tab saat API gagal. Panel harus menunjukkan pesan gagal dan Coba Lagi, sementara Data Siswa tetap tersedia.
6. Uji lebar desktop dan layar sempit sekitar 390 px: tombol dapat dijangkau, panel tidak tertutup, tidak ada overflow halaman akibat canvas 648 px, form tetap terbaca.

Hasil: syarat pengguna bahwa fitur/tab muncul di aplikasi telah dibuktikan melalui jalur penggunaan nyata.

## Langkah 6 - Tes dan bukti sebelum build

Gunakan tes perilaku yang relevan. Jangan menulis tes yang hanya menyalin implementasi atau snapshot besar tanpa tujuan.

1. Backend: tes default tanpa record, simpan dan baca kembali, unique per sekolah, sekolah A tidak dapat membaca/mengubah/reset/aset sekolah B, tanpa auth ditolak, dan permission mengikuti Daftar Siswa.
2. Backend: tes layout di luar batas/NaN/key asing/boolean salah ditolak, upload bukan gambar atau terlalu besar ditolak, serta konten aktif tidak dapat dieksekusi. Uji rollback simpan gagal dan aset lama tidak terhapus prematur.
3. Persistensi: jika ada migrasi, jalankan validasi Prisma dan uji migrasi pada database terisolasi yang diizinkan tanpa reset data pengguna. Unit test mock saja bukan bukti migrasi bekerja. Jika DB uji tidak tersedia, catat batas verifikasi dan tetap selesaikan bagian lain.
4. Frontend: tes halaman Daftar Siswa menampilkan kedua tab; klik pengaturan benar-benar merender editor. Tes loading, gagal API/retry, default tanpa siswa, simpan berhasil/gagal, reset batal/berhasil, serta posisi pointer saat preview diskalakan.
5. Regresi: Data Siswa tetap bisa dicari, dipaginasi, diedit, ditambah, dinaikkan kelas, dan membuka QR. Jalankan tes QR existing yang relevan. Preview QR nyata jika digunakan tetap memakai payload endpoint existing.
6. Jalankan suite terarah sesuai konfigurasi terpasang, misalnya `npm.cmd run test -- <file-tes-terkait>` pada Frontend dan `npx.cmd jest <file-tes-terkait> --runInBand` pada Backend. Tentukan path aktual; jangan menjalankan placeholder literal.
7. Periksa tipe tanpa build/emit: Frontend `npx.cmd vue-tsc --noEmit -p tsconfig.app.json`; Backend `npx.cmd tsc --noEmit --incremental false`. Jangan memakai script `type-check` Frontend yang menggunakan `--build` untuk menggandakan proses build.
8. Buka aplikasi melalui dev server existing atau satu dev server yang diperlukan. Catat langkah: login sekolah → submenu Daftar Siswa → tab pengaturan → edit → simpan → reload. Ambil screenshot tab terlihat dan preview depan/belakang dengan data contoh; simpan di `Docs/Issues/058-evidence/` tanpa kredensial/token/data pribadi nyata.
9. Jika browser/login/backend/database tidak tersedia, laporkan langkah yang benar-benar belum terbukti. Tes komponen dapat menjadi bukti tambahan tetapi tidak boleh diklaim sebagai bukti browser nyata.

Hasil: catatan perintah, hasil tes/pemeriksaan tipe, bukti tampilan, dan batasan yang sebenarnya; belum ada build.

## Langkah 7 - Tepat tiga putaran audit dan perbaikan langsung

Ketiga putaran berikut **wajib selesai sebelum build**. Baca kembali seluruh checklist di setiap putaran, lalu fokus lebih dalam sesuai tabel. Jika ada bagian belum selesai, langsung implementasikan dan jalankan verifikasi terdampak. Perbaikan tidak mengulang nomor audit dari awal.

| Putaran | Fokus utama | Tindakan wajib |
| --- | --- | --- |
| 1/3 | Kelengkapan perilaku dan kemunculan UI | Ikuti submenu nyata sampai editor, periksa semua komponen kartu, default sekolah baru, kedua sisi, simpan/reload/reset. Selesaikan wiring, kontrol, atau persistensi yang tertinggal. |
| 2/3 | Batas tenant, upload, konten, dan kegagalan | Periksa auth/permission, akses aset, validasi layout, sanitasi, rollback file, double submit, respons lama, dirty state, error/retry. Perbaiki celah lalu tes terarah. |
| 3/3 | Regresi dan kesiapan akhir | Baca diff akhir, cocokkan seluruh checklist, uji jalur Data Siswa/QR, tema/responsivitas/keyboard, registrasi modul, migrasi dan kontrak API. Selesaikan semua kekurangan yang dapat dikerjakan sebelum build. |

Catat tiap putaran: bagian diperiksa, temuan, perbaikan, dan bukti verifikasi. Bila tidak ada temuan, tulis bagian dan bukti pemeriksaannya. Jangan menulis tiga baris lulus tanpa pemeriksaan. Jangan menjalankan build pada putaran mana pun atau mengulang semua tes tiga kali tanpa alasan.

## Langkah 8 - Satu build final dan laporan

1. Setelah implementasi, tes, pemeriksaan tipe, dan audit `3/3` selesai, periksa prasyarat build dan konfigurasi nonrahasia yang diperlukan. Jangan mencetak `.env` atau menimpa konfigurasi pengguna.
2. Dari direktori `Frontend`, jalankan **satu kali**: `npm.cmd run build`. Catat penghitung `0/1 → 1/1`, exit code, dan lokasi artefak jika berhasil.
3. Jangan menjalankan build Backend/Mobile/platform lain, `build-only`, `vite build` tambahan, atau build melalui CI. Jika gagal, catat penyebab dan perbaikan aman, tetapi jangan mengulang build; hasil akhir tetap build belum terbukti berhasil.
4. Jika prasyarat membuat build sama sekali tidak dapat dijalankan, catat `0/1` dan alasan sebenarnya. Jangan mengklaim berhasil atau selesai penuh.
5. Perbarui status issue, checklist, ringkasan perubahan, migrasi yang perlu diterapkan operator, hasil tes/pemeriksaan tipe, screenshot, audit `3/3`, dan hasil build berdasarkan bukti.
6. Laporan akhir ringkas: tab muncul di mana, fitur yang bekerja, file utama, hasil verifikasi, build satu kali, dan keterbatasan nyata. Jangan sekadar menawarkan mengerjakan temuan yang masih bisa diselesaikan.

## Checklist penerimaan

- [x] Dua tab Data Siswa dan Pengaturan Kartu Siswa terlihat dari submenu Daftar Siswa pada aplikasi web yang berjalan melalui smoke test browser.
- [x] Registry dashboard memuat halaman yang telah diubah; tidak ada komponen pengaturan yang terlepas dari UI.
- [x] Tab pengaturan tersedia walaupun belum ada siswa/template atau load API gagal.
- [x] Editor depan/belakang mengikuti bentuk referensi dan istilah sekolah/siswa.
- [x] Upload latar, tanda tangan, stempel; perubahan posisi/lebar/visibilitas; warna teks; konten dan teks penerbitan bekerja.
- [x] Default dan data contoh tersedia; preview responsif, input angka/keyboard berfungsi, QR tidak terpotong.
- [x] Simpan bertahan setelah reload; reset hanya memulihkan pengaturan kartu sekolah aktif.
- [x] Template, endpoint, aset, dan reset terisolasi per sekolah serta mengikuti autentikasi/permission.
- [x] Upload/layout/konten divalidasi server; HTML aktif tidak dapat dieksekusi; penggantian aset aman saat gagal.
- [x] QR siswa existing dan seluruh perilaku utama Data Siswa tidak rusak.
- [x] Migrasi aditif tersedia dan berhasil diterapkan pada database PostgreSQL uji terisolasi.
- [x] Tes terarah dan pemeriksaan tipe tanpa emit dijalankan; kegagalan global lama dibedakan dari masalah baru.
- [x] Bukti jalur browser dan screenshot tersedia; batas bahwa API browser memakai stub dicatat di bawah.
- [x] Tepat tiga audit selesai; setiap temuan yang bisa ditangani langsung diselesaikan.
- [ ] Build Frontend atas revisi terakhir belum tersedia karena satu-satunya percobaan build sudah digunakan sebelum koreksi review.
- [x] Tidak ada perubahan Mobile, cetak massal, commit/push/deploy, reset DB, atau penimpaan perubahan lokal pengguna.

## Catatan pelaksanaan — diisi AI pelaksana

### Koreksi navigasi seed sesuai permintaan pengguna

- Pengaturan Kartu Siswa sekarang juga terdaftar sebagai tab dashboard `pengaturan_kartu_siswa` melalui `Backend/seeds/tab.seed.ts` dan dipasang pada menu **Siswa → Daftar Siswa** melalui `Backend/seeds/subMenu.seed.ts`, bersama Daftar Siswa dan Orang Tua / Wali. Permintaan pengguna ini memperluas keputusan awal yang hanya memasang tab internal halaman.
- Registry frontend memuat editor existing untuk key tersebut. Akses tab internal yang sudah tersedia tetap dipertahankan.
- Tab baru ditambahkan pada akhir seed tab agar urutan ID tab lama pada database hasil reset tetap terjaga. Seed navigasi yang dijalankan saat deploy juga memakai definisi yang sama.
- `resetdb.ps1` menerapkan migrasi dan menjalankan `Backend/prisma/seed.ts` sekali; seed utama sudah memanggil tab, menu, dan submenu berurutan. Script diperjelas bahwa alur ini mencakup migrasi serta navigasi Pengaturan Kartu Siswa, tanpa pemanggilan seed kedua.
- Verifikasi: `npx.cmd jest --config test/jest-seeds.json --runInBand`: 42 tes lulus, 5 tes PostgreSQL dilewati karena database integrasi tidak dikonfigurasi. Cakupan mencakup referensi submenu, seed tab yang idempotent, dan sinkronisasi navigasi.
- Harness reset dengan perintah Prisma tiruan: `powershell.exe -NoProfile -ExecutionPolicy Bypass -File Backend/test/resetdb-harness.ps1` lulus 3 skenario. Regresi frontend: `npm.cmd test -- src/modules/Sekolah/DaftarSiswa/__tests__ --threads false` lulus 16 tes; percobaan dengan worker paralel sebelumnya gagal karena kehabisan memori. `git diff --check` lulus.
- Database tidak di-reset, seed tidak diterapkan ke database pengguna/produksi, dan build tambahan tidak dijalankan.

### Ringkasan implementasi

Tab **Data Siswa** dan **Pengaturan Kartu Siswa** sudah dipasang langsung pada `Frontend/src/modules/Sekolah/DaftarSiswa/DaftarSiswa.vue`. Registry dashboard tetap memuat `daftar_siswa`, sehingga fitur dibuka melalui jalur sidebar/dashboard yang ada, bukan route paralel atau komponen lepas.

Editor kartu menyediakan:

- dua sisi kartu horizontal CR80 dengan koordinat desain `648 x 408`;
- pratinjau responsif berbasis data contoh dan QR contoh yang tidak memakai token siswa;
- upload latar depan/belakang, tanda tangan, dan stempel;
- visibilitas, posisi X/Y, serta lebar setiap komponen;
- warna teks per sisi, konten ketentuan, teks tempat/tanggal penerbitan, nama dan jabatan penandatangan;
- simpan, reset dengan konfirmasi, loading, notifikasi, pencegahan submit ganda, serta perlindungan dirty state saat pindah tab/halaman.

Backend menambahkan model satu-template-per-sekolah `PengaturanKartuSiswa`, endpoint GET/PUT/reset dan aset privat di `Backend/src/sekolah/pengaturan_kartu_siswa/`. Tenant diambil dari sesi, mutasi memakai guard admin sekolah, layout divalidasi terhadap key/angka/batas horizontal/vertikal, konten disimpan sebagai teks biasa, dan aset divalidasi serta diproses server-side. Konten belakang sengaja memakai textarea dan interpolasi Vue, bukan `v-html`, sehingga HTML aktif tidak dieksekusi.

File utama:

- `Frontend/src/modules/Sekolah/DaftarSiswa/DaftarSiswa.vue`
- `Frontend/src/modules/Sekolah/DaftarSiswa/components/PengaturanKartuSiswa.vue`
- `Frontend/src/modules/Sekolah/DaftarSiswa/components/KartuSiswaPreview.vue`
- `Frontend/src/modules/Sekolah/DaftarSiswa/components/KartuSiswaAssetField.vue`
- `Frontend/src/modules/Sekolah/DaftarSiswa/pengaturanKartuSiswa.ts`
- `Frontend/src/service/sekolah/pengaturan_kartu_siswa.ts`
- `Backend/src/sekolah/pengaturan_kartu_siswa/`
- `Backend/prisma/migrations/20261125150000_add_pengaturan_kartu_siswa/`
- `Backend/prisma/schema.prisma`
- `Backend/src/sekolah/sekolah.module.ts`

### Migrasi operator

Jalankan dari direktori `Backend` pada lingkungan target:

```powershell
npx.cmd prisma migrate deploy
```

Direktori `private-uploads/pengaturan-kartu-siswa/` harus writable dan persisten. Migrasi produksi tidak dijalankan dalam pengerjaan ini.

### Bukti verifikasi

| Pemeriksaan | Perintah/langkah dan hasil sebenarnya |
| --- | --- |
| Tes Backend | `npx.cmd jest` untuk layout, service, HTTP tenant/permission, dan QR siswa: 4 suite, 33 tes lulus. Termasuk regresi save bersamaan dan save teks tanpa menulis ulang referensi aset. |
| Tes Frontend | `npm.cmd test --` untuk tab Daftar Siswa, editor, preview dua sisi, layout math, dan QR existing: 5 file, 16 tes lulus. Termasuk edit saat request simpan berjalan, respons save setelah unmount, dan observer preview setelah retry berhasil. |
| Pemeriksaan tipe tanpa emit | `npx.cmd vue-tsc --noEmit -p tsconfig.app.json` dan `npx.cmd tsc --noEmit --incremental false` dijalankan. Keduanya masih exit 1 karena error lama di file di luar Issue 058; tidak ada error pada file yang diubah issue ini. |
| Prisma/migrasi pada database terisolasi | `prisma format`, `prisma generate`, dan `prisma validate` berhasil. Seluruh 14 migrasi diterapkan berurutan pada database PostgreSQL uji baru `selanga_issue058_verify_20261125_tx`; kolom `teks_penerbitan`, foreign key `sekolah_id -> Sekolah.id`, dan indeks unik `PengaturanKartuSiswa_sekolah_id_key` terverifikasi. |
| Browser: submenu → tab → simpan → reload | Smoke test Edge headless membuka dashboard, menu Akademik/Data Siswa, tab Pengaturan Kartu Siswa, sisi depan/belakang, mengubah konten dan teks penerbitan, menyimpan, reload, lalu memastikan nilai dan pratinjau kembali sama. Lebar 390 px menghasilkan `documentWidth = 390`, tab tetap terlihat, preview terskala 292 px tanpa overflow halaman. |
| Screenshot tampilan | [tab-pengaturan-1440.png](058-evidence/tab-pengaturan-1440.png), [kartu-depan-1440.png](058-evidence/kartu-depan-1440.png), [kartu-belakang-1440.png](058-evidence/kartu-belakang-1440.png), [kartu-setelah-reload-1440.png](058-evidence/kartu-setelah-reload-1440.png), dan [kartu-belakang-390.png](058-evidence/kartu-belakang-390.png). Ringkasan mesin: [browser-verification.json](058-evidence/browser-verification.json). |
| Build Frontend | `npm.cmd run build` dari `Frontend`: `0/1 -> 1/1`, exit code 0, 7.873 modul, artefak di `Frontend/dist`. Ada warning non-fatal data Browserlist lama, aset runtime `pattern1.png`, dan chunk lebih dari 1.000 kB. Build ini mendahului koreksi review dan tidak dijalankan ulang karena batas satu build issue. |
| Format/diff | Prettier check untuk seluruh file Issue 058 lulus dan `git diff --check` tidak menemukan whitespace error. |

### Catatan tiga audit

| Audit | Bagian diperiksa dan temuan | Perbaikan serta bukti |
| --- | --- | --- |
| 1/3 | Jalur dashboard → sidebar → Daftar Siswa → dua tab → editor; default tanpa siswa/template, kedua sisi, data contoh, simpan/reload/reset. Visual browser menemukan QR sisi depan ikut dirender di sisi belakang dan menutupi konten. Teks tempat/tanggal penerbitan juga belum menjadi pengaturan tersimpan. | Visibility renderer dibatasi ke daftar komponen per sisi dan diregresikan dengan `KartuSiswaPreview.spec.ts`. Field `teks_penerbitan` ditambahkan ke UI, kontrak, migrasi, dan persistensi. Browser ulang menunjukkan sisi belakang bersih dan teks baru bertahan setelah reload. |
| 2/3 | Auth/permission tenant, endpoint aset privat, upload gambar, validasi layout, konten aktif, rollback DB, penggantian aset, submit ganda, request lama, dan dirty state. Ditemukan validasi hanya membatasi sisi kanan; komponen aspek tinggi masih dapat keluar dari bawah kartu. | Tinggi dan lebar maksimum komponen dihitung sama di frontend/backend. Drag dan input Y/width di-clamp, server menolak layout vertikal di luar batas. Ditambah tes cross-tenant mutation/asset, penggantian aset setelah commit, gambar invalid/oversized, serta konten `<script>` yang dirender sebagai teks aman. Semua tes terarah lulus. |
| 3/3 | Diff akhir, registry `daftar_siswa`, registrasi `PengaturanKartuSiswaModule`, kontrak GET/PUT/reset/aset, migrasi, QR existing, Data Siswa, responsivitas 390 px, keyboard/tab semantics, format, dan kesiapan build. Tidak ditemukan wiring terlepas atau regresi QR baru. | Browser final mencatat dua tab, persistensi setelah reload, dan `documentWidth = 390`. QR existing lulus 2 tes frontend dan 1 suite backend. Prettier, Prisma validate, dan `git diff --check` lulus. Error type-check global yang tersisa sudah ada di modul lain dan tidak menyentuh file Issue 058. Satu-satunya percobaan build berhasil sebelum koreksi review. |

### Tindak lanjut review

| Temuan | Perbaikan | Bukti |
| --- | --- | --- |
| Save bersamaan dapat menulis kembali nama aset lama setelah file lama dihapus. | Update/reset sekarang diserialkan per sekolah. Kolom aset hanya dikirim ke Prisma bila file benar-benar diganti atau dihapus, sehingga request text-only tidak dapat menulis ulang referensi lama. | `pengaturan-kartu-siswa.service.spec.ts`: tes text-only tidak menulis ulang `background_depan` serta tes dua save bersamaan memastikan database menunjuk file baru yang ada dan file lama sudah hilang. |
| Respons save dapat menimpa edit yang dilakukan selama request berjalan. | Submission menyimpan draf, referensi file, dan flag hapus saat tombol diklik. Respons hanya diterapkan pada field yang belum berubah; edit yang lebih baru tetap dipertahankan dan baseline server diperbarui sehingga editor tetap dirty serta dapat disimpan lagi. | `PengaturanKartuSiswa.editor.spec.ts`: edit setelah tombol Simpan diklik tetap ada, notifikasi memperingatkan perubahan terbaru belum disimpan, dan tombol Simpan kembali aktif. |
| Retry setelah load gagal tidak memasang ulang pengukuran/ResizeObserver. | Observer dipindahkan ke watcher `previewFrame`; setiap elemen preview muncul atau berubah, skala dihitung dan observer lama dilepas lalu dipasang pada elemen baru. | `PengaturanKartuSiswa.editor.spec.ts`: load pertama gagal, Coba Lagi berhasil, lalu tepat satu observer memasang preview frame. |
| Respons save/reset dapat diproses setelah editor di-unmount dan memuat aset/buatan object URL baru. | Versi request mutasi dinaikkan saat save/reset dimulai dan saat `onBeforeUnmount`. Respons, error, notifikasi, pemuatan aset, dan perubahan loading hanya diproses bila versinya masih aktif. | `PengaturanKartuSiswa.editor.spec.ts`: request save ditahan, editor di-unmount, lalu respons sukses dengan aset diresolusikan; `getAsset` tidak dipanggil sehingga tidak ada object URL baru. |

### Keterbatasan dan pekerjaan tersisa

- Smoke test browser memakai API stub deterministik karena sesi login sekolah dan backend lokal yang memuat build terbaru tidak tersedia. Yang terbukti di browser adalah dashboard/sidebar aktif, komponen sebenarnya, interaksi editor, serta persistensi kontrak setelah reload; bukan login dan persistensi PostgreSQL melalui browser penuh.
- Pemeriksaan tipe global belum hijau karena error lama di modul lain. Seluruh tes terarah untuk perubahan Issue 058 berhasil dan tidak ada error tipe pada file Issue 058.
- Artefak `Frontend/dist` tidak memuat koreksi review terakhir karena issue membatasi build hanya satu kali dan percobaan tersebut sudah dipakai sebelumnya. Verifikasi revisi terbaru dilakukan melalui tes terarah dan pemeriksaan tipe.
- Migrasi dan aset tidak diterapkan ke database atau penyimpanan produksi. Commit, push, deploy, CI, build backend/mobile, dan reset database tidak dilakukan.
