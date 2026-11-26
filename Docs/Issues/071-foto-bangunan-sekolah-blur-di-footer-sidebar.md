# Issue 071 - Foto bangunan sekolah di footer sidebar, dengan crop dan preview di Pengaturan Umum

## Status dan tujuan

- Status: `DONE - TIGA TEMUAN REVIEW DIPERBAIKI, 3 AUDIT REVISI LULUS, BUILD REVISI 1/1 BERHASIL`.
- Tanggal: 26 November 2026.
- Area: sidebar dashboard sekolah, Pengaturan Umum, penyimpanan aset sekolah.
- Audit implementasi: `3/3`.
- Percobaan build: `2/2` total setelah revisi review.

Dokumen ini merupakan instruksi implementasi. Penulisan issue tidak berarti fitur sudah dibuat atau build sudah dijalankan.

Tambahkan foto bangunan sekolah yang kecil dan samar tepat di atas kartu **Administrator / Main Server** pada sidebar sekolah. Sekolah dapat mengunggah, melakukan crop sebelum upload, melihat preview, mengganti, dan menghapus foto melalui **Pengaturan Umum**. Tanpa foto, sidebar tetap polos seperti sekarang.

## Keputusan perilaku dan desain

1. Foto hanya berada di bagian bawah sidebar sekolah, tepat di atas kartu Administrator / Main Server. Jangan menjadikannya background seluruh sidebar, mengisi ruang kosong sidebar, atau memasangnya di area menu.
2. Lebar maksimal foto **180 px**, tinggi maksimal **90 px**, rata tengah; tetap menyusut mengikuti ruang yang tersedia. Beri jarak sekitar **12 px** ke kartu administrator. Jangan memperbesar footer lebih dari kebutuhan foto dan jaraknya.
3. Tampilkan foto secara utuh sesuai rasio hasil crop yang disetujui pengguna. Gunakan perilaku `object-fit: contain`, tanpa distorsi dan tanpa pemotongan kedua di sidebar atau server. Jika pengguna memilih gambar asli tanpa crop, rasio asli harus tetap utuh.
4. Terapkan blur lembut, titik awal `filter: blur(3px)` dan `opacity: 0.35`; sesuaikan sedikit berdasarkan pemeriksaan visual agar bangunan hanya tampak samar. Efek hanya pada gambar, bukan menu, kartu administrator, atau seluruh footer. Jangan menyimpan file yang sudah diblur; blur merupakan efek presentasi sidebar.
5. Gunakan sudut membulat ringan tanpa bingkai/kartu/label mencolok. Jangan tambahkan judul atau caption di sidebar. Foto bersifat dekoratif: gunakan `alt=""` dan jangan menjadikannya target fokus/interaksi.
6. Foto tidak boleh menutupi atau bertumpuk dengan menu Pengaturan. Pertahankan area navigasi yang bisa di-scroll. Pada viewport pendek ketika foto mengurangi ruang menu secara berlebihan, sembunyikan dekorasi foto melalui aturan responsif yang sederhana; kartu administrator dan akses menu tetap tersedia. Verifikasi juga submenu yang sedang terbuka.
7. Tanpa foto, setelah hapus tersimpan, atau jika gambar sidebar gagal dimuat: jangan tampilkan broken image, placeholder, skeleton permanen, bingkai, maupun ruang khusus foto. Tata letak kembali seperti sebelum fitur. Kegagalan gambar sidebar tidak mengganggu navigasi. Di Pengaturan Umum, kegagalan gambar tetap dijelaskan dengan pesan dan tindakan yang relevan.
8. Pengaturan memakai label **Foto Bangunan Sekolah**, kontrol unggah/ganti, crop sebelum upload, preview, dan hapus. Terangkan bahwa foto tampil samar di bagian bawah sidebar.
9. Preview utama di pengaturan harus jelas/tidak blur agar pengguna dapat memeriksa hasil crop. Beri label kondisi draft bila belum disimpan. Preview mini efek sidebar boleh dipakai bila sederhana, tetapi bukan syarat dan jangan menambah fitur yang tidak diperlukan.
10. Semua aset dan state mengikuti sekolah aktif. Jangan memakai foto sekolah lain, foto hero publik, logo, atau foto contoh sebagai fallback.

## Instruksi wajib untuk AI pelaksana

1. Baca issue ini sampai selesai, instruksi repository yang berlaku, status Git, dan diff file sasaran sebelum mengedit. Workspace memiliki banyak perubahan lokal; pertahankan pekerjaan pengguna. Jangan reset, clean, stash, atau restore massal.
2. **Langsung kerjakan hingga selesai dan jangan terlalu banyak bertanya.** Gunakan keputusan dalam issue untuk detail rutin. Tidak perlu bertanya izin mulai, memakai komponen existing, melanjutkan audit, memperbaiki temuan, atau menjalankan tes lokal terarah.
3. Bertanya hanya jika ada keputusan material yang belum diizinkan tentang keamanan, kehilangan data, biaya, produksi, atau tindakan sulit dibalik. Jika lingkungan verifikasi tidak tersedia, lanjutkan bagian yang bisa dikerjakan dan catat batasan sebenarnya.
4. Telusuri alur aktual sebelum mengedit. Reuse komponen crop, pola upload, resolusi URL media, state sekolah, otorisasi, dan pola pengaturan existing. Jangan membuat sistem pengaturan/upload/crop paralel.
5. **Setelah implementasi awal, lakukan tepat TIGA putaran audit seluruh acceptance criteria. Pada setiap putaran, jika ada bagian belum dikerjakan atau salah, langsung implementasikan/perbaiki dan periksa hasilnya. Jangan berhenti pada daftar saran dan jangan menunggu instruksi berikutnya.**
6. Tiga putaran adalah tiga pemeriksaan, bukan tiga kali seluruh tes atau tiga build. Pakai hasil tes yang masih relevan; ulangi hanya tes yang terpengaruh perubahan, kegagalan, atau temuan baru.
7. **Build dilakukan hanya SATU kali di AKHIR, setelah implementasi, tes terarah, dan audit 1/3, 2/3, 3/3 selesai.** Jangan build saat eksplorasi, setiap langkah, atau setiap putaran audit.
8. Pilih satu perintah build gabungan yang menjalankan build Frontend dan Backend masing-masing sekali secara berurutan, karena fitur mencakup keduanya. Jalankan satu kali dari root menggunakan PowerShell: `npm.cmd --prefix Frontend run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm.cmd --prefix Backend run build; exit $LASTEXITCODE`. Catat sebagai satu percobaan build total `1/1`; setiap target maksimal sekali. Jangan jalankan target kedua bila target pertama gagal.
9. Build gagal tetap dihitung `1/1`; jangan mengulang build maupun memakai alias/command alternatif untuk mengulanginya. Perbaiki dengan tes atau pemeriksaan tanpa emit bila memungkinkan. Jika ada perubahan kode sesudah build, laporkan bahwa revisi akhir belum terbukti oleh build. Laporkan target yang tidak sempat dijalankan.
10. Sebelum tahap build akhir, gunakan tes terarah dan pemeriksaan tipe tanpa emit bila sesuai konfigurasi. Jangan memakai pemeriksaan yang diam-diam menjalankan build, misalnya script `type-check` yang memakai `vue-tsc --build`. Baca scripts aktual dahulu.
11. Jangan build Mobile/APK/Windows/Docker, memicu CI, commit, push, deploy, reset database, menjalankan seed penuh, atau mengubah data produksi. Jangan menambah dependency atau migrasi jika fasilitas existing sudah cukup.
12. Catat bukti nyata, masalah yang diperbaiki, hasil tes, dan batasan. Jangan mengklaim tes browser/server nyata jika hanya fixture atau mock.

## Temuan awal dari source

| Area | Fakta saat issue ditulis | Tindakan yang diperlukan |
| --- | --- | --- |
| Sidebar sekolah | `SidebarArea.vue` memiliki header, `nav.flex-1.overflow-y-auto`, dan footer kartu Administrator / Main Server; belum ada foto bangunan di footer. | Tambahkan dekorasi di pemilik footer existing; jaga scroll dan tinggi minimum navigasi. |
| Pengaturan Umum API | PUT menerima upload `logo` dan `icon`; controller memiliki guard sekolah/tenant dan admin untuk mutasi. | Perluas alur existing untuk aset baru tanpa mengurangi guard. |
| Metadata sekolah | Store memiliki `pageMeta.meta`, state persisted, `setUuid`, `clearPageMeta`, dan `adminPageMeta`; service pengaturan meneruskan `meta`. | Pakai metadata aset khusus; telusuri pemuatan awal dan reset agar foto tidak bocor/stale saat pindah sekolah. |
| Crop | `Frontend/src/components/Modal/ImageCropModal.vue` sudah tersedia. | Baca props/events dan pemakainya; reuse dan perluas seperlunya tanpa merusak crop logo/icon atau pemakai lain. |
| Pemrosesan gambar | `ImageProcessorInterceptor` memakai resize `cover` jika width dan height terisi bersamaan. | Jangan memakai konfigurasi itu untuk aset ini karena bisa memotong hasil crop pengguna lagi. Gunakan resize yang mempertahankan rasio, misalnya batas lebar saja. |
| Validasi upload | Interceptor dapat memeriksa byte asli, piksel, format hasil decode, dan animasi; pemeriksaan controller berjalan setelah pemrosesan. | Validasi input asli sebelum transformasi, jangan hanya mengandalkan MIME/nama file/ukuran hasil konversi. |

Ini temuan source, bukan klaim eksploitasi atau hasil pengujian runtime. Periksa ulang karena workspace dapat berubah.

## File awal yang perlu dibaca

- `Frontend/src/views/sekolah/components/widgets/Sidebar/SidebarArea.vue` dan `__tests__/SidebarArea.spec.ts`.
- `Frontend/src/modules/Sekolah/PengaturanUmum/PengaturanUmum.vue`, `pengaturanUmum.utils.ts`, dan `__tests__/`.
- `Frontend/src/components/Modal/ImageCropModal.vue` serta pemakai existing-nya.
- `Frontend/src/service/sekolah/pengaturan_umum.ts` dan `__tests__/pengaturan_umum.spec.ts`.
- `Frontend/src/stores/sekolahStore.ts`, pemuat metadata sekolah, dan utilitas URL media/branding existing.
- `Backend/src/sekolah/pengaturan_umum/pengaturan-umum.controller.ts`, `pengaturan-umum.service.ts`, `dto/update.dto.ts`, `entities/pengaturan-umum.entity.ts`, dan tes terkait.
- `Backend/src/common/interceptors/image-processor.interceptor.ts`, pola penyimpanan/penghapusan aset tenant existing, dan metadata `sekolah` dalam `Backend/prisma/schema.prisma`.
- `Frontend/package.json` dan `Backend/package.json` untuk perintah tes/build aktual.

Jangan mengedit sidebar administrator pusat atau file `dashboard_backup_dulu`; targetnya dashboard sekolah pada screenshot.

## Langkah implementasi

### 1. Petakan kontrak dan lifecycle

1. Catat baseline Git dan baca alur pengaturan dari GET, draft UI, crop, FormData, PUT, penyimpanan file, response, pembaruan store, sampai sidebar dan reload.
2. Telusuri metadata saat login/domain sekolah, refresh, logout, dan pindah sekolah. Tentukan sumber foto yang sama untuk semua jalur; jangan fetch ulang pengaturan pada setiap render sidebar.
3. Utamakan metadata existing: gunakan key khusus `meta.sidebar_building_image`, bernilai path aset terkelola atau `null`. Jangan menambah kolom database bila JSON existing cukup. Sesuaikan tipe dan pemetaan response secara konsisten.
4. Kontrak multipart yang dianjurkan: file `sidebar_building_image` dan flag `remove_sidebar_building_image`. Tidak mengirim keduanya berarti mempertahankan foto; remove true berarti hapus; file baru berarti ganti. Jika keduanya dikirim bersamaan, tolak sebagai request ambigu. Jangan izinkan klien menetapkan path file mentah sebagai pengganti validasi upload.
5. Periksa endpoint PATCH meta existing agar key aset tidak dapat ditimpa dengan path arbitrer atau tertimpa payload metadata lama. Gabungkan metadata tanpa menghapus key lain; pertahankan kontrol kepemilikan file.

### 2. Backend: upload, simpan, ganti, hapus

1. Perluas controller/DTO/service/entity existing sesuai kontrak; semua mutasi tetap membutuhkan admin sekolah yang sah dan tenant aktif. Sekolah A tidak boleh memodifikasi foto sekolah B.
2. Terima JPEG/PNG/WebP statis yang valid, maksimal **2 MiB input asli** dan **20 juta piksel**. Periksa byte asli sebelum konversi, format hasil decode, dimensi, file rusak, dan animasi. Batasi upload di Multer juga agar input besar tidak seluruhnya diproses dahulu. Pesan batas ukuran harus sesuai 2 MiB, jangan mewarisi pesan 5 MiB dari helper tanpa penyesuaian.
3. Gunakan pemroses existing untuk orientasi dan optimasi, misalnya WebP kualitas sekitar 80 dengan batas lebar 720 px tanpa enlargement. Pertahankan rasio dan seluruh hasil crop. Jangan menambahkan blur permanen atau `cover` kedua.
4. Simpan di lokasi khusus tenant menggunakan nama unik yang dibuat server dan URL media existing. Jangan percaya nama/path dari request untuk membaca, menulis, atau menghapus file.
5. Simpan file baru, lalu persist metadata. Jika persist gagal, bersihkan file baru dan pertahankan referensi/file lama. Setelah persist berhasil, baru bersihkan file lama milik aset dan tenant tersebut. Jangan meniru helper yang menghapus file lama sebelum penyimpanan baru sukses.
6. Penghapusan harus idempotent; sekolah lama yang belum memiliki key tetap valid. Jangan menghapus logo/icon/hero atau aset sekolah lain. Catat kegagalan cleanup secara aman sesuai pola existing tanpa membatalkan metadata yang sudah berhasil disimpan.
7. Gunakan path/nama unik untuk penggantian agar browser menampilkan foto baru, bukan cache lama. Pastikan GET/reload mengembalikan referensi terbaru.

### 3. Pengaturan Umum: pilih, crop, preview, simpan

1. Tambahkan field Foto Bangunan Sekolah di kelompok identitas/branding yang sesuai. Sediakan petunjuk format, ukuran maksimal, dan tujuan tampilan samar di sidebar.
2. Saat halaman dibuka, tampilkan preview foto tersimpan tanpa blur; jika kosong, tampilkan area unggah yang jelas. Kondisi kosong pada pengaturan boleh memiliki petunjuk, sedangkan sidebar tetap polos.
3. Memilih file valid membuka crop modal sebelum upload jaringan. Reuse `ImageCropModal.vue`; sediakan pemilihan area crop dengan mouse dan sentuhan serta tombol aksesibel. Rekomendasi rasio landscape 2:1; jangan memaksa pengguna kehilangan bagian foto: sediakan opsi **Gunakan gambar asli** atau rasio bebas sesuai kemampuan komponen existing.
4. Konfirmasi crop menghasilkan Blob/File dan preview draft lokal. Yang dikirim server adalah hasil crop yang disetujui, bukan file asli secara tidak sengaja. Preview harus cocok dengan isi file yang dikirim. Crop kosong/tidak valid tidak boleh dikonfirmasi.
5. Batalkan crop atau batalkan file picker: pertahankan draft sebelumnya dan foto tersimpan. Memilih file berikutnya tidak boleh menerima hasil async crop/load file sebelumnya. Reset input agar file yang sama bisa dipilih ulang.
6. Preview hasil crop harus terlihat di tempat upload sebelum Simpan. Kontrol **Ganti foto** membuka alur pilih/crop kembali. Kontrol **Hapus foto** mengosongkan draft dengan status yang jelas.
7. Upload dan penghapusan permanen mengikuti tombol Simpan existing. Jangan upload saat file baru dipilih atau ketika crop dibatalkan. Jangan mengubah sidebar memakai draft sebelum simpan berhasil.
8. Selama simpan, cegah request ganda. Gagal simpan: tampilkan pesan, pertahankan draft untuk retry, dan pertahankan foto sidebar terakhir yang berhasil disimpan. Sukses: sinkronkan respons ke store sehingga sidebar berubah tanpa reload; reload harus menampilkan hasil sama.
9. Bersihkan object URL dan resource modal saat diganti, dibatalkan, atau unmount. Jangan mencabut object URL yang masih dipakai preview. Tangani kegagalan decode dan preview tanpa crash.

### 4. Sidebar dan state sekolah

1. Tambahkan gambar kondisional di footer existing sebelum kartu administrator, mengikuti batas 180 x 90 px, jarak 12 px, contain, blur, dan opacity di atas.
2. Gunakan resolusi URL media existing. Reset status error saat path foto berubah agar upload baru dapat muncul setelah foto lama gagal dimuat.
3. Jangan sisakan padding/margin/tinggi dekorasi saat foto tidak tersedia atau gagal. Pertahankan ukuran/posisi kartu administrator sebagaimana layout footer mengizinkan.
4. Pastikan flex layout mempunyai batas penyusutan yang benar untuk nav dan footer. Uji viewport pendek, submenu terbuka, dan sidebar mobile; foto tidak boleh overlay menu atau menyulitkan akses Pengaturan. Terapkan aturan menyembunyikan foto pada tinggi pendek dan catat breakpoint yang dipilih berdasarkan hasil ukur.
5. Perbarui tipe, pemuatan metadata, dan lifecycle reset seperlunya. Perpindahan sekolah/logout tidak boleh sekejap menampilkan foto sekolah sebelumnya, termasuk state persisted.

### 5. Tes terarah sebelum audit

1. Frontend pengaturan: foto tersimpan tampil; pilih file membuka crop tanpa request; konfirmasi menghasilkan preview dan file hasil crop; batal mempertahankan state; ganti/hapus/simpan/gagal/retry berjalan; file sama bisa dipilih ulang.
2. Sidebar/store: kosong tidak menyisakan dekorasi; foto valid berada sebelum kartu administrator; gambar gagal disembunyikan; path baru pulih; sukses simpan/hapus langsung tersinkron; pindah sekolah tidak membawa foto lama.
3. Backend: tenant/admin guard, file valid, input >2 MiB sebelum transform, file palsu/rusak, piksel berlebih, animasi, konflik remove+file, no-op tanpa field, ganti/hapus idempotent, preservasi metadata lain, dan kegagalan persist tidak kehilangan foto lama. Pastikan hasil resize mempertahankan rasio hasil crop.
4. Tes browser/visual terarah: desktop sekitar 1440x900, layar sekelas screenshot sekitar 1366x768, viewport pendek sekitar 1280x600, mobile sekitar 390x844; submenu tertutup/terbuka, tema terang/gelap. Gunakan foto landscape dan portrait sintetis. Periksa ukuran aktual, posisi, scroll menu, utuhnya foto, blur, preview/crop mouse dan sentuhan.
5. Gunakan suite existing dan tes yang membuktikan perilaku, bukan snapshot besar atau tes yang hanya menyalin implementasi. Jangan mengulang seluruh suite di setiap audit.

## Acceptance criteria untuk diperiksa pada SETIAP putaran

- [x] Foto kecil hanya tepat di atas Administrator / Main Server; maksimal 180 x 90 px, tidak mengisi sidebar dan tidak bertumpuk dengan Pengaturan.
- [x] Foto utuh sesuai hasil crop/asli, rasio terjaga, blur lembut dan samar; teks/menu tetap tajam.
- [x] Tanpa foto/hapus tersimpan/error sidebar: polos, tanpa placeholder atau ruang foto tersisa.
- [x] Pengaturan memiliki unggah, crop sebelum upload, preview jelas di tempat upload, ganti, hapus, dan penjelasan singkat.
- [x] Preview tersimpan tersedia saat halaman dibuka; hasil crop tersedia sebelum Simpan; preview sesuai file yang dikirim.
- [x] Crop dapat disesuaikan; ada pilihan menjaga gambar asli; batal tidak mengganti foto; tidak ada upload sebelum Simpan.
- [x] Simpan/ganti/hapus tersimpan setelah reload dan langsung menyinkronkan sidebar setelah sukses; gagal simpan tidak menghilangkan foto lama.
- [x] Batas input/format/decode/piksel/animasi ditegakkan server sebelum transform; otorisasi dan isolasi tenant teruji.
- [x] Tidak ada pemotongan kedua oleh server/sidebar; tidak ada blur permanen di file.
- [x] Metadata lain dan logo/icon/hero tetap terjaga; penggantian gagal tidak menghapus file lama; penghapusan hanya aset milik tenant.
- [x] Gambar tidak stale setelah ganti dan tidak terbawa lintas sekolah/logout; object URL dibersihkan.
- [x] Navigasi tetap dapat diakses pada desktop, layar pendek, mobile, submenu terbuka, dan tema terang/gelap; kontrol pengaturan/crop memiliki nama aksesibel.
- [x] Tes terarah relevan lulus atau hambatan dibuktikan dengan jelas; tidak ada perubahan pengguna yang tertimpa.

## Tiga putaran pemeriksaan dan satu tahap build akhir

Jalankan berurutan; tabel ini harus diisi dengan hasil nyata. Jangan tandai lulus hanya berdasarkan pembacaan issue.

| Tahap | Fokus wajib | Temuan, tindakan langsung, dan bukti |
| --- | --- | --- |
| Audit 1/3 | Cocokkan semua acceptance criteria dengan implementasi dan alur upload–crop–preview–simpan–sidebar–reload. Kerjakan bagian yang terlewat saat ditemukan. | Lulus setelah perbaikan fokus keyboard kontrol unggah dan perilaku `Reset Crop` saat opsi gambar asli aktif. Alur draft tidak mengunggah sebelum Simpan; bukti tes Frontend `17/17`. |
| Audit 2/3 | Periksa semua criteria kembali; fokus batal/error, validasi input, otorisasi, tenant, metadata, dan integritas file saat persist gagal. Langsung perbaiki temuan. | Lulus. Tes mencakup batal crop, retry gagal simpan, konflik unggah+hapus, tenant/admin, batas 2 MiB, format/piksel/animasi, preservasi metadata, cleanup file baru saat persist gagal, dan larangan PATCH path langsung. Bukti Backend `53/53`. |
| Audit 3/3 | Periksa semua criteria kembali; fokus hasil visual, viewport pendek, submenu, aksesibilitas, cache, state persisted, dan diff akhir. Langsung selesaikan sisa pekerjaan dan verifikasi terarah. | Lulus setelah memperbaiki endpoint dashboard agar mengembalikan `meta` dan membatasi kartu media agar dapat digulir pada layar pendek. Audit DOM/CSS menegaskan 180x90 px, contain, blur 3 px, opacity 0.35, reset state saat path berubah, breakpoint foto `max-height: 680px`, serta tidak ada kontainer foto tanpa foto. |
| Build akhir 1/1 | Hanya setelah tiga audit selesai: jalankan satu perintah gabungan pada instruksi wajib; Frontend lalu Backend, masing-masing maksimal sekali. | Implementasi awal berhasil, lalu dinyatakan belum layak dalam review. Build revisi dijalankan sekali lagi setelah semua temuan diperbaiki: Frontend `vite build` dan Backend `nest build` berhasil, tanpa target gagal atau terlewat. |

Setelah semua selesai, perbarui status issue sesuai bukti. Laporan akhir harus menyebut perubahan utama, hasil tiga audit, tes yang dijalankan, hasil satu tahap build (termasuk target yang gagal/tidak dijalankan), dan batasan yang masih ada. Jangan menandai selesai jika acceptance criteria wajib masih belum terpenuhi; jelaskan penghambat yang nyata.

## Tindak lanjut review pengguna

Review setelah implementasi awal menemukan tiga masalah yang membuat issue belum layak selesai. Ketiganya sudah diperbaiki:

1. **Canvas diinisialisasi sebelum render.** `ImageCropModal.vue` sekarang menunggu `nextTick()` setelah `loadedImage` memunculkan canvas. Tes komponen memvalidasi canvas `680x340` berhasil dibuat tanpa error null.
2. **Koordinat crop tidak mengikuti skala CSS.** Konversi pointer dipindahkan ke `imageCropCoordinates.ts` dan mengalikan selisih koordinat dengan rasio ukuran internal canvas terhadap ukuran tampilan. Tes mencakup desktop, canvas yang diperkecil, dan clamping sentuhan.
3. **Lost update pada metadata JSON.** `update`, `updateMeta`, dan `uploadHero` sekarang berjalan dalam transaksi PostgreSQL dengan advisory lock per sekolah. Pembacaan, merge, dan penulisan metadata terjadi di dalam lock yang sama. File foto lama baru dihapus setelah transaksi berhasil; file baru dibersihkan bila transaksi gagal.

Verifikasi revisi:

- Frontend terarah: `14/14` tes lulus.
- Backend terarah: `37/37` tes lulus.
- Audit revisi 1/3, 2/3, dan 3/3 lulus.
- Build revisi gabungan: `1/1`, Frontend dan Backend berhasil.
- Batasan: pembuktian konkurensi dilakukan melalui transaksi dan advisory lock nyata di kode serta tes jalur lock; uji kontensi multi-proses dengan database PostgreSQL nyata tidak dijalankan pada kesempatan ini.
