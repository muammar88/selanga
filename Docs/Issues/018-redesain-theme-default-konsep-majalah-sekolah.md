# Issue 018 — Redesain Theme Default dengan Konsep Majalah Sekolah

## Status

`IN PROGRESS` — implementasi theme default beserta perbaikan audit lanjutan sudah selesai.
Production build yang pernah dijalankan menghasilkan artefak, tetapi dilakukan sebelum empat
perbaikan terbaru sehingga belum menjadi build final source saat ini. Zoom 200% sudah diperiksa;
verifikasi tulis terhadap server nyata masih bergantung pada lingkungan uji. Status tidak dinaikkan
menjadi `DONE` sampai batas verifikasi tersebut diselesaikan.

## Tujuan

Desain ulang `Frontend/src/themes/default` agar memiliki identitas **Majalah Sekolah**: hangat, editorial, rapi, dan berbeda dari theme lain melalui komposisi, tipografi, pengolahan foto, serta hierarki informasi. Jangan hanya mengganti warna template lama.

Beranda menjadi acuan pertama, kemudian terapkan bahasa visual yang sama pada seluruh halaman aktif theme default. Selesaikan placeholder menggunakan data dan layanan yang sudah tersedia. Jangan berhenti setelah membuat mockup atau beranda saja.

Issue ini merupakan spesifikasi pekerjaan lanjutan. Pembuatan issue tidak berarti pekerjaan implementasinya sudah selesai.

## Instruksi wajib untuk AI pelaksana

1. Baca issue sampai selesai dan instruksi repository yang berlaku sebelum mengedit.
2. Jalankan `git status --short`. Pertahankan perubahan pengguna yang tidak terkait. Saat issue ditulis terdapat banyak perubahan backend, deployment, frontend lain, dan dokumen; jangan melakukan reset, checkout massal, atau format seluruh repository.
3. **Langsung kerjakan sampai selesai dan jangan terlalu banyak bertanya.** Gunakan keputusan desain dalam issue ini sebagai default. Tidak perlu meminta konfirmasi ulang tentang warna, jarak, bentuk tombol, font fallback, atau urutan pengerjaan.
4. **Jika masih ada langkah atau acceptance criteria yang belum dikerjakan dan bisa dikerjakan, langsung lanjutkan.** Jangan menutup pekerjaan dengan kalimat menawarkan untuk melanjutkan. Jika terhambat akses atau layanan eksternal, selesaikan dahulu pekerjaan lain yang tidak bergantung pada hambatan tersebut.
5. Bertanya hanya jika ada keputusan material tentang kontrak publik, keamanan, data, biaya, atau tindakan sulit dibatalkan yang belum mendapat otorisasi. Jelaskan kebutuhan secara spesifik dan singkat.
6. Telusuri route, wrapper view, sumber data, dan perilaku sebelum mengedit. Gunakan kembali implementasi yang benar. Perbaiki masalah pada lapisan yang memilikinya, jangan membuat sistem theme atau service paralel.
7. Gunakan Vue, Tailwind, CSS, ikon, dan dependency yang telah tersedia. Jangan memasang UI framework, dependency animasi, atau layanan font baru untuk redesain ini.
8. **Production build frontend hanya boleh dijalankan SATU KALI dan hanya di akhir**, setelah seluruh perubahan, pemeriksaan statis, serta pemeriksaan melalui dev server selesai. Jangan build per halaman, per tahap, atau tiga kali untuk mencoba-coba.
9. `npm run build`, `npm run build-only`, `vite build`, serta build yang dipanggil Docker/CI tetap dihitung sebagai build. Pilih satu jalur: untuk pekerjaan lokal ini gunakan `npm run build` dari folder `Frontend`. Jangan kemudian build ulang melalui alias, Docker, atau CI.
10. Jika build final gagal, baca error, perbaiki penyebab yang berada dalam lingkup, dan lakukan pemeriksaan terarah tanpa build kedua. Catat hasil build gagal dan perubahan setelahnya. Jangan klaim build lulus atau status DONE. Build ulang hanya setelah pengguna memberi instruksi baru yang mengizinkannya.
11. Gunakan pemeriksaan paling kecil yang cukup. Jangan menambah tes yang hanya menyalin class CSS atau markup implementasi. Tes logika diperlukan jika memperbaiki perilaku penting seperti pemetaan data, navigasi, atau pengiriman form.
12. Catat progres, hasil nyata, dan sisa pekerjaan di issue ini. Jangan mencentang pekerjaan yang belum diperiksa dan jangan mengarang screenshot, data sekolah, atau hasil login.

## Bukti awal dari source

Temuan berikut berasal dari pembacaan source, bukan hasil pemeriksaan browser:

- `default/Landing.vue` berupa halaman besar dengan navigasi, hero, section, dan footer dalam satu file. Tampilannya menggunakan gradasi biru, bentuk membulat, kartu mengambang, serta animasi.
- Beranda membaca `useSekolahStore().pageMeta` dan `SekolahMeta`, termasuk hero, statistik, profil singkat, guru, fasilitas, testimoni, serta kontak.
- Hero memiliki teks akreditasi `Terakreditasi A` dan rating `4.8` yang ditulis langsung. Nilai tersebut tidak boleh diperlakukan sebagai fakta setiap sekolah.
- `default/ProfilSekolah.vue` dan `default/Berita.vue` masih placeholder. Audit halaman lain; jangan menyimpulkan semuanya sudah berfungsi.
- `default/LoginSekolah.vue` sudah memiliki validasi dan request login. Telusuri payload, penyimpanan sesi, serta redirect sebelum mengubah tampilannya.
- `default/LoginPegawai.vue` memakai komentar `Simulating API call`, timeout, dan status sukses lokal. Ini bukan bukti autentikasi atau presensi tersimpan. Timer jam juga perlu diaudit cleanup-nya.
- Wrapper di `Frontend/src/views/sekolah/*View.vue` memuat theme secara dinamis dan banyak di antaranya memakai default saat import theme pilihan gagal. Perubahan default harus tetap aman sebagai fallback.
- `Frontend/src/service/public/landing.ts` sudah menyediakan `LandingService.getLandingData(uuid)` melalui `/public/landing/${uuid}`. Service publik lain untuk berita, agenda, galeri, pengumuman, dan struktur juga tersedia.
- Theme `sma9abdya` memiliki implementasi halaman dan komponen yang dapat dipelajari untuk kontrak data serta perilaku. Jangan mengimpor komponen visual khusus theme tersebut sebagai jalan pintas hingga default ikut tampil sama.
- `Frontend/src/main.ts` mengimpor stylesheet theme `sma9abdya`. Periksa potensi pengaruh style global; style baru default harus memiliki scope sendiri.
- `sman1langsa/Landing.vue` saat diperiksa masih berisi tampilan sederhana `Tes`. Tujuan issue adalah membangun identitas default, bukan memperbaiki theme tersebut.

## Ruang lingkup dan batasan

### Termasuk

- Seluruh file halaman aktif dalam `Frontend/src/themes/default` beserta komponen lokal yang diperlukan.
- Beranda, halaman informasi, daftar/detail konten, kontak, PPDB, login sekolah, login pegawai, dan halaman pegawai sesuai route yang benar-benar tersedia.
- Penyelesaian placeholder dengan kontrak API dan alur yang sudah ada; empty state yang benar ketika data belum tersedia.
- Perbaikan UI terkait: overflow, menu mobile, fokus keyboard, tautan rusak, loading/error, gambar gagal dimuat, dan cleanup efek yang disentuh.
- Penyesuaian kecil pada wrapper atau abstraksi bersama hanya bila terbukti diperlukan untuk integrasi default. Jaga kompatibilitas theme lain.

### Tidak termasuk

- Redesain administrator, aplikasi mobile, `sma9abdya`, atau `sman1langsa`.
- Perubahan schema database, kontrak API, permission, aturan pendaftaran, dan mekanisme autentikasi.
- Pembuatan fitur bisnis, endpoint baru, CMS, dark mode, carousel, atau konfigurator theme.
- Deployment, restart production, commit, dan push tanpa instruksi tersendiri.
- Menggunakan berita, rating, akreditasi, testimoni, kontak, atau statistik karangan sebagai data produksi.

Jika suatu halaman belum memiliki kemampuan backend, tampilkan keterbatasan secara jujur dan catat dependensinya. Jangan mengirim request ke endpoint hasil tebakan atau menampilkan sukses palsu untuk membuat halaman tampak selesai.

## Arah desain yang sudah ditetapkan

### Palet dan tipografi

Gunakan nilai berikut sebagai awal tetap, bukan konfigurasi baru untuk pengguna:

| Peran | Nilai | Penggunaan |
| --- | --- | --- |
| Kanvas | `#F7F4ED` | Latar putih gading |
| Permukaan | `#FFFFFF` | Panel dan form |
| Utama | `#173F35` | Header teks, tombol utama, footer |
| Aksen | `#9A4F32` | Penanda editorial dan aksen tembaga |
| Teks | `#202A25` | Isi utama |
| Teks sekunder | `#59635D` | Metadata dan keterangan |
| Garis | `#DCDDD3` | Pemisah dan batas panel |

- Judul besar menggunakan serif yang berkarakter. Pakai font lokal bila sesuai; jika tidak tersedia, gunakan stack native `Georgia, 'Times New Roman', serif` tanpa unduhan baru.
- Isi dan form menggunakan font sans-serif proyek yang tersedia; periksa hasil konsolidasi font pada Issue 003 sebelum menambahkan deklarasi.
- Periksa kontras pada kombinasi yang benar-benar dipakai. Teks normal minimal 4.5:1 dan teks besar minimal 3:1. Aksen atau garis tipis tidak boleh menjadi satu-satunya penanda status/fokus.
- Batasi area isi sekitar 1200–1280 px, ruang horizontal mobile minimal 16 px, dan panjang baris artikel agar nyaman dibaca.
- Tombol dan kartu lebih tegas: radius kecil sekitar 4–8 px, bayangan seperlunya, pemisah tipis. Hindari dominasi kartu bulat, efek kaca, glow, serta gradasi biru lama.

### Komposisi desktop dan mobile

Urutan beranda: **identitas sekolah → foto dan pesan utama → akses cepat → kabar sekolah → agenda dan pengumuman → kehidupan sekolah → kontak/footer**.

- Header terang, logo dan nama sekolah, navigasi terbaca, tombol portal yang jelas. Menu mobile tidak boleh menutupi kontrol penutup atau keluar layar.
- Hero editorial: judul dan ringkasan di satu sisi, foto kegiatan besar di sisi lain. Pengumuman terbaru bisa menjadi strip atau ringkasan di dekat hero jika ada data.
- Di mobile, susun teks, tindakan utama, lalu foto; jangan mengecilkan seluruh desktop menjadi dua kolom sempit.
- Akses cepat hanya berisi route yang tersedia, misalnya profil, PPDB, agenda, dan portal. Jangan menaruh tombol mati atau `href="#"`.
- Berita: satu berita utama besar dan beberapa berita ringkas dengan tanggal/kategori bila tersedia. Pada mobile berubah menjadi satu kolom.
- Agenda: daftar kronologis dengan tanggal yang mudah dipindai. Pengumuman mendapat hierarki jelas, bukan salinan tampilan kartu berita.
- Galeri: foto bervariasi ukuran pada desktop dengan crop yang wajar; mobile tetap rapi dan memiliki tautan detail yang bisa diakses.
- Kehidupan sekolah dapat memuat fasilitas, guru, ekstrakurikuler, prestasi, dan testimoni yang benar-benar memiliki data. Pertahankan informasi lama yang valid; konsolidasikan penyajiannya tanpa menghilangkan informasi penting.
- Footer memuat identitas sekolah, navigasi berguna, dan kontak/sosial yang tersedia. Jangan mengganti alamat dengan deskripsi sekolah.
- Animasi ringan saja; hormati `prefers-reduced-motion`. Informasi harus tetap terlihat jika animasi atau observer tidak berjalan.

## Urutan pengerjaan

### Langkah 1 — Audit route dan perilaku yang harus dipertahankan

1. Periksa status git dan instruksi lokal. Jangan menjalankan build.
2. Baca `Frontend/src/router/index.ts`, wrapper di `Frontend/src/views/sekolah`, store sekolah, helper branding, dan service yang dipakai.
3. Catat route aktual, parameter route, wrapper, sumber data, dan status setiap halaman dalam tabel inventaris di bagian progres. Jangan menebak path dari nama file.
4. Telusuri alur hostname/domain → UUID sekolah → meta/theme → wrapper → komponen → service. Pastikan tidak membaca data sekolah lain atau memakai UUID hardcoded.
5. Catat perilaku penting: tautan daftar/detail, filter/paginasi yang tersedia, login/redirect, PPDB, serta halaman pegawai. Pertahankan perilaku yang benar.
6. Tandai placeholder, simulasi, dan data hardcoded. Tentukan penanganannya memakai layanan yang sudah ada.

Hasil langkah: daftar halaman dan dependensi cukup jelas untuk mulai implementasi tanpa pertanyaan rutin.

### Langkah 2 — Tetapkan sumber data dan fallback

1. Gunakan store untuk identitas/meta dan service publik yang sudah ada untuk konten yang sesuai.
2. Periksa bentuk respons aktual melalui type, pemakai yang sudah berfungsi, atau respons API yang tersedia. Tentukan sumber utama per jenis data; jangan membuat request duplikat atau menggabungkan daftar yang sama dua kali.
3. Jika perlu adapter kecil untuk data API/meta, tempatkan di lapisan yang bertanggung jawab dan beri tipe yang jelas. Jangan menambah registry/service generik untuk satu penggunaan.
4. Jangan mengganti metadata sekolah yang valid dengan teks demo. Foto sekolah mendapat prioritas; bila tidak tersedia, gunakan placeholder netral atau komposisi tanpa foto.
5. Data opsional kosong: sembunyikan section dekoratif. Pada halaman daftar, tampilkan pesan kosong yang membantu. Data wajib gagal: tampilkan error dan tombol coba lagi bila relevan.
6. Hapus klaim rating/akreditasi hardcoded. Tampilkan hanya bila ada field terverifikasi dalam kontrak yang tersedia; jika tidak ada, hilangkan elemen tersebut.
7. Pisahkan loading, data kosong, dan request gagal. Jangan memakai spinner tanpa batas atau membuat kegagalan satu section opsional merusak seluruh halaman.

Hasil langkah: data yang ditampilkan selalu dapat ditelusuri asalnya dan fallback tidak mengarang fakta.

### Langkah 3 — Bangun fondasi visual lokal

1. Gunakan root class seperti `.default-theme` dan token CSS lokal. Scope seluruh selector baru; jangan mengubah `body`, `h1`, `button`, atau token global untuk seluruh aplikasi.
2. Buat header/footer bersama untuk halaman default bila memang dipakai ulang. Pisahkan section beranda seperlunya agar pemilik data dan tampilannya jelas.
3. Gunakan router link untuk navigasi internal sesuai pola proyek. Sediakan active state, fokus keyboard, label tombol ikon, dan status menu `aria-expanded`/`aria-controls`.
4. Buat pola konsisten untuk judul halaman, breadcrumb bila relevan, tombol, input, loading, error, dan empty state. Jangan membuat komponen kecil untuk setiap pembungkus tanpa kebutuhan reuse.
5. Pastikan mekanisme import style tetap bekerja ketika default dipilih langsung maupun sebagai fallback wrapper theme lain.

Hasil langkah: fondasi dapat digunakan oleh seluruh halaman default tanpa memengaruhi theme lain.

### Langkah 4 — Implementasikan beranda sebagai acuan

1. Ganti komposisi lama dengan arah editorial yang dijelaskan di atas.
2. Sambungkan setiap section ke sumber data yang telah dipilih. Pertahankan isi sekolah yang valid dari implementasi lama.
3. Pasang tindakan utama dan akses cepat ke tujuan aktual. PPDB mengikuti ketersediaan/status dari alur yang ada.
4. Periksa judul panjang, logo dengan proporsi berbeda, foto portrait/landscape, dan daftar kosong.
5. Periksa melalui dev server pada mobile dan desktop. Selesaikan masalah visual serta navigasi sebelum melanjutkan; jangan menjalankan build pada tahap ini.

Hasil langkah: beranda lengkap menjadi acuan visual, bukan mockup berisi data palsu.

### Langkah 5 — Selesaikan halaman dalam

Audit seluruh file berikut. Tandai selesai hanya sesudah route dan tampilannya diperiksa:

| File | Pekerjaan minimum |
| --- | --- |
| `ProfilSekolah.vue` | Ganti placeholder dengan profil aktual, logo/foto yang tersedia, dan struktur isi yang terbaca |
| `VisiMisiTujuan.vue` | Susun visi, misi, tujuan dari sumber yang tersedia; tangani field kosong |
| `StrukturOrganisasi.vue` | Tampilkan struktur yang tersedia; bagan/gambar tidak membuat halaman overflow |
| `Berita.vue` | Daftar berita dan detail mengikuti mekanisme route yang sudah ada; jangan mengasumsikan file DetailBerita terpisah |
| `Agenda.vue` | Daftar agenda, tanggal/lokasi/status sesuai data dan alur aktual |
| `Pengumuman.vue`, `DetailPengumuman.vue` | Daftar/detail, lampiran bila tersedia, parameter tidak valid atau konten tidak ditemukan |
| `Gallery.vue`, `DetailGallery.vue` | Daftar/detail foto, alt text, gambar gagal dimuat, dan navigasi kembali |
| `Prestasi.vue` | Prestasi sesuai data dengan tahun/kategori bila tersedia |
| `Ekstrakurikuler.vue` | Informasi kegiatan sesuai data yang tersedia |
| `Kontak.vue` | Kontak asli; tautan telepon/email hanya untuk nilai valid; tidak membuat form kirim palsu |
| `PPDB.vue` | Visual editorial sambil menjaga periode, status, alur, syarat, tautan, dan aturan yang sudah berlaku |
| `LoginSekolah.vue` | Terapkan visual baru sambil mempertahankan validasi, payload, sesi, notifikasi, dan redirect |
| `LoginPegawai.vue` | Audit tujuan route dan simulasi; gunakan alur nyata yang sesuai jika tersedia; jangan tampilkan presensi/login sukses tanpa hasil server |
| `Pegawai.vue` | Audit apakah halaman nyata/placeholder; pertahankan alur pegawai yang tersedia dan tampilkan batas kemampuan secara jujur |

Untuk `LoginPegawai.vue`, jangan menganggap login dan presensi sebagai tindakan yang sama. Jika kontrak yang dibutuhkan belum tersedia, hapus keberhasilan simulasi, tampilkan status fitur yang jujur, nonaktifkan tindakan yang belum didukung, dan catat dependensi spesifik. Jangan merancang autentikasi atau endpoint baru dalam issue visual ini.

Gunakan kembali logika domain dari lapisan bersama yang sudah tepat. Jika hanya ada implementasi di theme lain, telusuri dahulu apakah logika dapat digunakan melalui service/composable yang ada; jangan menyalin satu theme penuh atau mengubah tampilannya secara tidak sengaja.

### Langkah 6 — Pemeriksaan sebelum build

1. Jalankan formatting hanya pada file yang diubah dengan tool yang sudah tersedia.
2. Periksa diff untuk import rusak, style global bocor, hardcoded tenant, endpoint tebakan, tautan `#`, placeholder lama, dan data palsu.
3. Jalankan type-check menggunakan `npm run type-check` dari `Frontend`. Jika error sudah ada di luar lingkup, catat file/error dan bedakan dari error yang diperkenalkan perubahan ini. Jangan merombak area lain untuk merapikan semua error lama.
4. Jalankan lint terarah bila konfigurasi mendukung. Jangan menjalankan `npm run lint` secara membabi buta karena skrip saat ini memakai `eslint . --fix` dan dapat mengubah file tidak terkait.
5. Jalankan tes terarah yang relevan bila logika penting diubah. Tidak perlu full test suite berulang untuk perubahan CSS.
6. Gunakan dev server yang sudah berjalan bila ada; jika perlu, jalankan `npm run dev`. Dev server bukan production build. Jangan menggunakan dependency baru lewat `npx` hanya untuk pemeriksaan.
7. Periksa viewport 360 px, 768 px, dan 1440 px; menu mobile, keyboard, fokus, teks panjang, serta zoom 200% tanpa hilangnya fungsi.
8. Periksa data lengkap, kosong, request gagal, gambar rusak, URL detail tidak valid, dan meta minimal. Jangan mengubah data produksi untuk menciptakan skenario; gunakan sarana lokal yang tersedia.
9. Uji login dengan akun uji jika tersedia. Jangan mengarang hasil autentikasi atau membuat presensi/pendaftaran nyata tanpa kewenangan. Bila akses tidak ada, catat batas verifikasinya.
10. Periksa setidaknya satu halaman theme lain untuk memastikan style default tidak bocor dan mekanisme fallback masih benar. Gunakan skenario fallback lokal yang aman, bukan mengubah konfigurasi sekolah produksi.
11. Bereskan seluruh temuan yang bisa diperbaiki sebelum melanjutkan. Catat screenshot representatif bila alat tersedia; jangan memasang dependency besar hanya untuk bukti.

Hasil langkah: perubahan siap build final, dengan keterbatasan eksternal sudah tercatat.

### Langkah 7 — Satu build final dan penutupan

1. Pastikan tidak ada pekerjaan kode dalam lingkup yang masih bisa diselesaikan sebelum build.
2. Dari folder `Frontend`, jalankan **`npm run build` tepat satu kali**. Jangan menjalankan build backend, mobile, Docker, alias build lain, atau CI untuk issue ini.
3. Catat command, waktu, exit code, dan ringkasan output tanpa secret. Jangan membuat log panjang yang memenuhi issue.
4. Jika sukses, gunakan artefak yang sama untuk preview bila diperlukan. Jangan rebuild untuk mengambil screenshot atau sekadar memastikan lagi.
5. Jika gagal, ikuti aturan satu build di atas: perbaiki yang dapat diperbaiki, verifikasi terarah, lalu tulis bahwa build final belum lulus. Jangan mencentang build atau DONE.
6. Perbarui inventaris, checklist, daftar file penting, bukti verifikasi, dan pekerjaan tersisa. Jangan menyatakan selesai jika hanya beranda yang dikerjakan.
7. Laporan akhir singkat: perubahan utama, pemeriksaan yang benar-benar dijalankan, hasil satu build, dan hambatan material. Jangan melakukan commit/push/deploy otomatis.

## Acceptance criteria

- [x] Beranda memiliki karakter Majalah Sekolah yang jelas melalui tipografi serif, kanvas gading, hijau tua/tembaga, komposisi editorial, dan hierarki konten.
- [x] Default tidak sekadar mengganti warna tampilan lama atau menyalin visual `sma9abdya`.
- [x] Seluruh halaman aktif dalam tabel diaudit dan memiliki visual konsisten; placeholder diselesaikan dengan kemampuan yang tersedia.
- [x] Header/footer/menu mobile berfungsi, semua tindakan memiliki tujuan valid, dan daftar/detail mengikuti parameter route aktual.
- [x] Identitas, logo, dan konten mengikuti tenant aktif; tidak ada UUID, rating, akreditasi, atau informasi sekolah karangan.
- [x] Tidak ada keberhasilan login/presensi/pendaftaran/kirim pesan yang disimulasikan sebagai hasil nyata.
- [x] Loading, empty state, error, data tidak ditemukan, serta foto rusak ditangani sesuai konteks.
- [x] Form dan alur nyata mempertahankan validasi, kontrak API, sesi, redirect, serta aturan domain yang berlaku.
- [x] Mobile 360 px, tablet 768 px, desktop 1440 px, keyboard, fokus, kontras, alt text, reduced motion, dan zoom 200% diperiksa.
- [x] Tidak ada overflow horizontal yang menghalangi isi atau kontrol pada viewport yang diperiksa.
- [x] Style default tidak bocor dan default tetap dapat dipakai sebagai fallback wrapper.
- [x] Tidak ada perubahan tak terkait pada theme lain, backend, database, deployment, atau file pengguna.
- [x] Pemeriksaan statis serta tes terarah yang relevan dilakukan sebelum build; hasil dan batasannya dicatat.
- [ ] Production build dilakukan satu kali di akhir dan hasilnya dicatat jujur. Build yang sudah ada dilakukan sebelum perbaikan audit lanjutan, sehingga belum mewakili source terbaru.
- [x] Pekerjaan dalam lingkup yang masih dapat dilakukan langsung dilanjutkan; hambatan eksternal menyebutkan dependensi yang spesifik.

Status `DONE` hanya jika implementasi dan verifikasi wajib telah selesai. Jika alur nyata belum bisa disambungkan atau pemeriksaan penting terhambat, catat status yang sesuai beserta sisa pekerjaan; jangan menyamakan fallback jujur dengan fitur lengkap.

## Catatan pelaksanaan — diisi AI saat mengerjakan

### Inventaris route dan data

| Halaman/file | Route aktual dan parameter | Sumber data/perilaku | Status awal | Hasil dan bukti |
| --- | --- | --- | --- | --- |
| `Landing.vue` | `/` | `LandingService.getLandingData(uuid)`; identitas dari `sekolah`; berita, agenda, pengumuman, galeri, ekstrakurikuler, PPDB, statistik, dan metadata dari respons tenant aktif | Gradasi biru, kartu bulat, foto Unsplash, rating/akreditasi hardcoded, form kontak palsu, tautan `#` | Dibangun ulang sebagai beranda editorial dengan foto tenant/fallback netral, strip pengumuman, akses ke route nyata, berita utama, agenda, pengumuman, kehidupan sekolah, kontak, dan footer. |
| `ProfilSekolah.vue` | `/profil-sekolah` | Profil, kontak, statistik, dan fasilitas dari respons landing | Placeholder | Menampilkan identitas, deskripsi, kontak, statistik, fasilitas, dan empty state bila data tidak tersedia. |
| `VisiMisiTujuan.vue` | `/visi-misi-tujuan` | `sekolah.meta.visi_misi.visi`, `misi`, dan `tujuan` | Placeholder | Visi, misi, tujuan dinormalisasi dari string/array; state kosong tersedia. |
| `StrukturOrganisasi.vue` | `/struktur-organisasi` | `StrukturService.getStruktur(uuid)` | Placeholder | Bagan responsif dengan foto/fallback, jabatan, nama, NIP, loading, error, dan empty state. |
| `Berita.vue` | `/berita` dan `/berita/:slug` | `BeritaService.getList` dan `getDetail`; filter pencarian/tag/sort/pagination | Placeholder; detail diasumsikan file terpisah | Satu komponen menangani daftar dan detail sesuai route aktual, termasuk berita utama, popular, 404, error, gambar gagal, dan konten HTML. |
| `Agenda.vue` | `/agenda/` | `AgendaService.getList`; parameter page, search, filter status | Placeholder | Daftar kronologis, status, pencarian, filter, pagination, loading/error/empty. Status memakai timestamp `end_date` persis seperti backend dan diperbarui berkala. Route `/agenda/:slug` terdaftar tetapi belum memiliki resolver/tema detail dan tidak ditautkan dari theme. |
| `Pengumuman.vue`, `DetailPengumuman.vue` | `/pengumuman/` dan `/pengumuman/:slug?` | `PengumumanService.getList/getDetail` | Placeholder | Daftar/detail, pencarian, pagination, tanggal kedaluwarsa, error dan item tidak ditemukan. |
| `Gallery.vue`, `DetailGallery.vue` | `/gallery/` dan `/gallery/:slug?`; detail memakai ID album | `GalleryService.getList/getDetail` | Placeholder | Album, cover/empty album, detail foto, gambar gagal, lightbox keyboard/focus trap/Escape, dan pengembalian fokus. |
| `Prestasi.vue` | `/prestasi/` | `sekolah.meta.prestasi` | Placeholder | Prestasi dikelompokkan per tahun dengan state kosong. Route `/prestasi/:slug` terdaftar tetapi belum memiliki resolver/tema detail. |
| `Ekstrakurikuler.vue` | `/ekstrakurikuler/` | `landingData.ekstrakurikuler` | Placeholder berbasis data landing | Kartu kegiatan dengan pembina, jadwal, deskripsi, gambar/fallback, dan empty state. |
| `Kontak.vue` | `/kontak` | `sekolah.meta.contact`, alamat, jam operasional, koordinat, sosial | Placeholder | Kontak asli, telepon/email/WhatsApp valid, peta bila tersedia, catatan bahwa form pesan daring belum tersedia, dan tombol `Coba lagi` pada error. |
| `PPDB.vue` | `/ppdb` | `/sekolah/:uuid/public/ppdb/landing`, `/register`, `/check-status` | Form/timeline lokal dengan data dan nomor pendaftaran contoh | Periode/status memakai tanggal kalender backend dan hari WIB, diperbarui tiap 30 detik serta saat tab kembali terlihat. Jalur, kuota, syarat, alur, jadwal, FAQ, form multipart tervalidasi, cek status server, PDF/WhatsApp, dan empty state tersedia. |
| `LoginSekolah.vue` | `/login` | `POST /sekolah/:uuid/auth/login`; cookie sesi dan redirect `/dashboard` | Request asli, visual lama, link bantuan mati | Validasi, payload, role, cookie credentials, error server, notifikasi, dan redirect dipertahankan; tautan mati dihapus. |
| `LoginPegawai.vue` | `/login-pegawai` | `POST /sekolah/:uuid/login_pegawai`; cookie pegawai dan redirect `/pegawai` | Timer dan sukses login/presensi disimulasikan | Simulasi dihapus; login nyata, auto-isi sesi, error server, password toggle, dan cleanup timer. |
| `Pegawai.vue` | `/pegawai/:subPage?` | `/pegawai/profil`, `/dashboard`, `/jadwal-mengajar`, `/pengumuman`, `/presensi` | Identitas, statistik, riwayat, dan presensi hardcoded | Memakai profil/statistik/aktivitas/jadwal/pengumuman server; presensi hanya sukses setelah respons server. Tanpa sesi diarahkan ke `/login-pegawai`. Tindakan keluar diberi label jujur karena hanya membersihkan tampilan/local cache; cookie sesi server tetap berlaku sampai endpoint logout pegawai tersedia. |

Alur tenant yang dipertahankan: hostname -> `/site/check-domain` -> UUID pada `sekolahStore` ->
`uuid_check` di wrapper -> `pageMeta.theme` -> dynamic import komponen theme -> service publik
tenant. Tidak ada UUID tenant hardcoded di source theme default.

### Progres

- [x] Langkah 1: audit route, tenant, perilaku, dan placeholder.
- [x] Langkah 2: sumber data dan fallback.
- [x] Langkah 3: fondasi visual lokal.
- [x] Langkah 4: beranda editorial.
- [x] Langkah 5: seluruh halaman dalam dan alur terkait.
- [x] Langkah 6: pemeriksaan sebelum build dan perbaikan temuannya.
- [ ] Langkah 7: satu build final dan laporan. Build sebelumnya berhasil menghasilkan artefak, tetapi source berubah setelah audit lanjutan; build final untuk source terbaru belum dijalankan.

### Ringkasan implementasi

- Fondasi `.default-theme` di `Frontend/src/themes/default/theme.css` memuat token warna,
  tipografi, spacing, fokus, tombol, form, state, pagination, dan breakpoint tanpa selector DOM
  global.
- `ThemeHeader`, `ThemeFooter`, `PageHero`, `ThemeState`, `themeData`, dan
  `useDefaultLandingData` menjadi komponen/helper lokal reusable.
- Header mendukung `aria-expanded`, `aria-controls`, penutupan Escape, label kontrol, fokus
  keyboard, nama panjang, dan menu mobile tanpa overflow.
- Foto tenant diprioritaskan; gambar gagal memakai fallback netral. Rating/akreditasi hardcoded dan
  data demo lama dihapus.
- Wrapper sekolah diubah dari `status !== 200` menjadi `status && status !== 200`, sehingga
  kegagalan dynamic import theme memakai default, sedangkan kegagalan request tetap ke halaman error.
- Ditambahkan `Frontend/src/service/public/ppdb.ts` untuk tiga endpoint PPDB yang sudah diverifikasi.
- `ppdbCalendar.ts` meniru aturan kalender backend: tanggal database dibaca sebagai kalender UTC dan
  hari berjalan dihitung pada zona `Asia/Jakarta`.
- `agendaTimeline.ts` memakai timestamp `end_date` persis tanpa menambahkan satu hari.
- Tidak ada perubahan backend, schema, dependency, theme lain, deployment, atau data sekolah.

### Hasil verifikasi

| Pemeriksaan | Command/skenario | Hasil aktual | Bukti/keterbatasan |
| --- | --- | --- | --- |
| Format terarah | `npx prettier --write` pada theme default, service PPDB, `main.ts`, wrapper sekolah, dan skrip evidence | Exit `0`; hanya file target yang diformat | Prettier tidak dijalankan pada seluruh repository. |
| Diff hygiene | `git diff --check` | Bersih | Perubahan pengguna di backend/deployment/theme lain tetap dipertahankan. |
| Regresi logika | `node --experimental-strip-types Docs/Issues/018-evidence/logic-regression.mts` | Exit `0`; 9 assertion | Batas pergantian hari WIB, status upcoming/open/closed, agenda berakhir 11.00, agenda masih berlangsung, dan agenda tanpa `end_date` lulus. |
| Type-check proyek | `npm run type-check` dari `Frontend` | Exit `1`; 332 baris error lama | Log: `Docs/Issues/018-evidence/typecheck-output.txt`. Referensi test mencari `jsdom` yang tidak tersedia dan banyak modul lama memiliki error tipe. |
| Type-check aplikasi terarah | `npx vue-tsc --noEmit -p tsconfig.app.json` | Exit `1`; 76 error lama di komponen/admin/navigation | Tidak ada error pada `src/themes/default/**` atau `src/service/public/ppdb.ts`. Log: `typecheck-app-output.txt`. |
| Lint terarah | `npx eslint "src/themes/default/**/*.{ts,vue}" src/service/public/ppdb.ts` | Exit `1`; 57 error konfigurasi | Error berasal dari nama file halaman satu kata yang diwajibkan resolver theme dan aturan `no-explicit-any`; tidak ada unused import atau error sintaks. |
| Browser smoke | Skrip CDP dengan fetch interception di dev server; 17 route x 360/768/1440 px | 51 pemeriksaan; 0 route gagal, 0 overflow, 0 runtime exception tak terduga | `verification.json`; data fixture browser, bukan data produksi. |
| Zoom 200% | Desktop 1440 px fisik diemulasikan sebagai viewport CSS 720 px dengan `devicePixelRatio = 2`; 7 route utama | 0 overflow halaman, 0 kontrol keluar viewport, menu tetap dapat ditutup dan berada dalam viewport | Beranda, berita, agenda, kontak, PPDB, login pegawai, dan area pegawai lulus; bukti di `verification.json`. |
| Interaksi/aksesibilitas | Menu mobile, Escape, fokus Tab, form PPDB, lightbox galeri | Menu terbuka/tertutup dan fokus terlihat; form PPDB fokus ke `ppdb-name`; lightbox membuka/menutup dan mengembalikan fokus | Tidak ada overflow pada 360 px. |
| State | Data kosong agenda, error berita/kontak, PPDB upcoming/closed, detail invalid, pegawai tanpa sesi | Empty state, retry berita/kontak, 404, status PPDB sesuai WIB, dan redirect `/login-pegawai` tampil | Satu `AxiosError` console berasal dari respons 500 yang sengaja dibuat untuk menguji error state. |
| Isolasi theme/fallback | Render `sma9abdya` lalu theme module yang tidak ada | `.default-theme` tidak muncul pada theme lain; dynamic import gagal kembali ke default dan bukan NotFound | Dibuktikan di `verification.json`. |
| Theme pegawai | Tanpa sesi lalu dengan data pegawai mock | Tanpa sesi redirect; dengan sesi profil/jadwal tampil; teks presensi/statistik hardcoded tidak ada | Tidak menekan aksi presensi pada server nyata. |
| API live | `/site/check-domain` pada dev API | Gagal `P2022`: kolom `Sekolah.timezone` tidak ada di database lokal | Hambatan lingkungan di luar file frontend; tidak melakukan migrasi/perubahan database. |
| Production build sebelumnya | `npm run build` dari `Frontend`, satu kali sebelum audit lanjutan | Vite 6.3.6 mentransformasi 7.772 modul dan mencetak `built in 33.88s`; `dist/index.html` dihasilkan | Log: `build-output.txt`. Build ini tidak memuat empat perbaikan terbaru dan bukan build final source saat ini. Tidak ada build kedua setelah perbaikan. |

Jumlah eksekusi production build: **1** (sebelum perbaikan audit lanjutan).

Screenshot representatif:

- `Docs/Issues/018-evidence/landing-desktop-1440.png`
- `Docs/Issues/018-evidence/landing-mobile-360.png`
- `Docs/Issues/018-evidence/mobile-menu-360.png`
- `Docs/Issues/018-evidence/ppdb-desktop-1440.png`

### Sisa pekerjaan atau hambatan

1. API lokal saat ini gagal membaca `Sekolah.timezone` (`P2022`). Perlu menerapkan migrasi/schema
   lingkungan uji yang relevan di luar issue visual ini sebelum smoke test data tenant nyata.
2. Login/presensi dengan akun nyata serta submit PPDB tidak dijalankan karena kredensial uji dan
   periode aman tidak tersedia. Kontrak, validasi, cookie, dan handler sudah dipertahankan serta
   diuji dengan respons mock.
3. Endpoint logout pegawai belum ada di backend. Tindakan `Keluar dari tampilan pegawai` hanya
   membersihkan data lokal dan tidak mengakhiri cookie sesi server; UI dan laporan menyatakan batas
   ini secara eksplisit.
4. Route legacy `/agenda/:slug` dan `/prestasi/:slug` terdaftar di router tetapi belum dipetakan
   oleh `Resolver.vue` dan tidak memiliki kontrak detail yang jelas. Theme baru tidak menautkan
   route tersebut.
5. `/pegawai/:subPage?` saat ini menampilkan dashboard pegawai terpadu; pemisahan sub-halaman
   khusus memerlukan keputusan/route contract lanjutan bila tetap diperlukan.
6. Build final untuk source terbaru belum dijalankan. Sesuai aturan issue, build tambahan menunggu
   instruksi pengguna baru.

Karena pemeriksaan runtime server nyata dan build final untuk source terbaru belum selesai, status
tetap `IN PROGRESS`. Tidak ada build kedua atau deployment yang dilakukan.
