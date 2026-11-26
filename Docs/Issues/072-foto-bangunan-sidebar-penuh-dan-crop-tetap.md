# Issue 072 — Foto bangunan memenuhi lebar sidebar, gradasi menyatu, dan crop tetap

## Status dan tujuan

- Status: **DONE — kontras submenu dan footer profil ringkas sudah diimplementasikan dan diverifikasi**.
- Tanggal: 26 November 2026.
- Target utama: Frontend dashboard sekolah dan Pengaturan Umum.
- Lanjutan/koreksi desain dari [issue 071](071-foto-bangunan-sekolah-blur-di-footer-sidebar.md).
- Referensi visual pengguna: [gambar #1](072-evidence/referensi-foto-bangunan-sidebar.jpeg).

Gunakan aset **Foto Bangunan Sekolah** yang sudah tersedia di Pengaturan Umum untuk menampilkan foto lebar di bawah sidebar, tepat di atas profil Administrator. Foto harus menyatu dengan warna sidebar melalui gradasi seperti bagian foto sekolah pada referensi. Hentikan tampilan foto kecil, sangat samar, dan seperti thumbnail terpisah.

Fokus hanya foto bangunan dan pengalaman crop terkait. Jangan meniru seluruh dashboard pada referensi atau merombak menu, warna tema aplikasi, lebar sidebar, logo, maupun profil pengguna.

## Koreksi desain setelah diskusi terbaru

### Revisi terbaru: submenu terbaca di atas foto, blur existing tetap dipertahankan

Pengguna melaporkan teks submenu, terutama Sistem Log, sulit dibaca ketika berada di atas foto. Pengguna juga menegaskan: **penambahan background harus tetap menjaga blur yang sekarang**. Jangan mengorbankan transisi foto yang sudah menyatu untuk menyelesaikan kontras submenu.

Source saat laporan menunjukkan `.sidebar-sublink.inactive` hanya menetapkan warna teks; background baru tersedia pada active/hover. Akibatnya submenu dalam kondisi normal transparan di atas foto. Latar umum `.sidebar-menu-surface` yang memudar belum cukup menjamin kontras setiap baris submenu.

Langkah perbaikan wajib:

1. Berikan **latar biru transparan yang cukup pekat pada setiap tombol submenu, termasuk kondisi normal/inactive**. Terapkan pada pemilik style `.sidebar-sublink` existing, bukan menambah pengaturan atau sistem tema baru. Gunakan variabel tema sidebar; jangan hardcode warna putih/hitam yang mengabaikan tema sekolah.
2. Pertahankan blur latar existing dan mask/gradasi foto. Latar submenu boleh menambah `backdrop-filter` lokal bila diperlukan, tetapi jangan menghapus/mengurangi blur existing, menimpa mask foto, atau memblur teks/ikon. Jangan menggunakan `filter: blur()` pada tombol/wrapper yang berisi teks.
3. Latar submenu harus tetap memiliki transparansi sehingga kesan foto di belakang lapisan blur bertahan. Jangan menggunakan bidang solid pada seluruh area navigasi atau panel besar yang menutupi foto dan mengembalikan batas horizontal yang sudah dihilangkan.
4. Gunakan latar per baris dengan sudut membulat ringan mengikuti tombol existing. Titik awal warna: campuran warna dasar sidebar sekitar 85–90% dengan transparansi; sesuaikan setelah pemeriksaan kontras pada bagian foto terang dan gelap. Angka ini awal penyesuaian, bukan bukti kontras otomatis lulus.
5. Tentukan teks/ikon submenu menggunakan warna tema yang terbaca di atas latar baru. Target kontras teks normal minimal **4,5:1** terhadap latar komposit yang benar-benar tampil di atas foto. Jangan hanya menambahkan text-shadow atau mengganti teks menjadi putih sementara latarnya masih terlalu transparan.
6. Normal/inactive, hover, active, dan focus-visible semuanya harus terbaca. Kondisi aktif tetap mudah dibedakan dari baris normal; outline fokus tidak terpotong atau tertutup dekorasi. Periksa override CSS active/hover agar tidak mengganti latar yang sudah cukup kontras dengan warna yang terlalu samar.
7. Pertahankan indentasi, ikon, target klik, aria, dan perilaku buka/tutup existing. Selama animasi submenu muncul/hilang, latar mengikuti barisnya dan tidak meninggalkan kotak dekorasi setelah submenu ditutup.
8. Verifikasi Pengaturan terbuka sampai Sistem Log di atas foto, scroll atas/bawah, tema terang/gelap, serta foto dengan area terang/gelap. Bandingkan screenshot sebelum/sesudah: teks lebih jelas, foto masih terlihat di belakang blur, dan transisi atas foto tetap tanpa garis batas.
9. Perbarui tes perilaku/state yang memang terdampak dan gunakan browser untuk membuktikan hasil blur/kontras; tes class saja tidak membuktikan kualitas visual. Lakukan tiga audit dan satu build akhir bersama revisi issue lainnya.

### Revisi terbaru: footer Administrator/Main Server lebih pendek dan satu warna

Pengguna meminta area profil paling bawah diperkecil tingginya dan background menjadi satu warna. Perubahan ini hanya untuk footer Administrator/Main Server, bukan mengubah seluruh sidebar menjadi polos.

Kondisi source saat permintaan: footer memiliki wrapper `p-4`, lalu kartu `.sidebar-panel.rounded-xl.p-3`, serta avatar 32 px dengan shadow. Padding bertingkat membuat footer sekitar 104 px dan menghasilkan dua bidang warna (latar footer dan kartu).

Langkah perbaikan wajib:

1. Sederhanakan menjadi satu baris profil dengan **satu lapis padding**. Hilangkan kombinasi padding luar `p-4` dan padding kartu `p-3` yang bertumpuk. Wrapper boleh dipertahankan bila diperlukan tes/struktur, tetapi tidak boleh menambah padding atau warna kedua.
2. Gunakan titik awal padding horizontal 12 px dan vertikal 8 px, gap avatar-teks 10 px, serta avatar 28–32 px. Target tinggi footer sekitar **48–56 CSS px** pada ukuran teks default, menggantikan sekitar 104 px sebelumnya. Gunakan tinggi berdasarkan konten/min-height, bukan tinggi kaku yang memotong teks saat zoom atau pembesaran font.
3. Latar seluruh footer selebar sidebar menggunakan **satu warna solid** dari variabel tema yang sesuai, misalnya `var(--school-secondary-sidebar-end)`. Kartu bagian dalam harus transparan/mewarisi latar; hapus tampilan kartu membulat, gradasi, blur, shadow, dan warna lapisan kedua pada area profil.
4. Avatar inisial AD dan kedua teks tetap ada, rata tengah secara vertikal. Avatar tidak memerlukan shadow atau bidang warna kedua; inisial dapat menggunakan warna teks kontras di atas warna footer yang sama. Pertahankan ukuran teks yang terbaca dan dua baris Administrator/Main Server; jangan mengecilkan teks sebagai cara utama memendekkan footer.
5. Footer tetap `shrink-0`, berada di lapisan depan, dan tidak menjadi bagian scroll menu. Foto tetap ditambatkan ke batas atas footer baru secara alami lewat layout; jangan menambal posisi foto menggunakan offset 104 px lama atau offset baru yang hardcode.
6. Pastikan ruang yang dibebaskan footer menambah ruang navigasi. Pertahankan semua perbaikan foto, transisi batas atas, stacking, dan offset konten yang sudah benar.
7. Verifikasi desktop, mobile, viewport pendek, tema terang/gelap, serta pembesaran teks/zoom. Ukur tinggi footer aktual dan pastikan tidak ada dua bidang warna, teks terpotong, profil keluar viewport, atau celah antara foto dan footer.
8. Perbarui tes struktur profil yang terdampak dan dokumentasikan geometri browser. Jangan menganggap tes class saja membuktikan tinggi/warna aktual.

Revisi ini belum terbukti oleh laporan pelaksanaan sebelumnya. Pertahankan riwayat tersebut, tambahkan laporan revisi footer tersendiri, dan lakukan tiga audit serta satu build paling akhir sesuai aturan issue.

### Regresi layout: jarak kosong selebar sidebar sebelum konten

Lihat [screenshot ruang kosong antara sidebar dan konten](072-evidence/jarak-ganda-sidebar-konten.png). Source terbaru memperlihatkan konflik berikut:

- Root `<aside>` di `SidebarArea.vue` memiliki **`relative` dan `fixed` sekaligus**.
- Parent `DashboardArea.vue` memakai flex dan memberi panel konten `lg:ml-[260px]` ketika sidebar terbuka.
- Arsitektur existing mengharapkan sidebar `position: fixed`, sehingga tidak mengambil lebar dalam flex layout. Margin 260 px pada konten adalah satu-satunya offset untuk sidebar.
- Jika class `relative` menang pada CSS hasil Tailwind, sidebar ikut mengambil ruang flex dan konten masih memiliki margin 260 px. Akibatnya offset dihitung dua kali dan muncul ruang kosong sekitar satu lebar sidebar. Urutan class pada atribut HTML bukan jaminan class mana yang menang.

Langkah perbaikan wajib:

1. Periksa `getComputedStyle(aside).position` dan geometri sidebar/panel konten di browser untuk mengonfirmasi. Jangan menyebut screenshot saja sebagai bukti computed CSS.
2. Pertahankan arsitektur existing **sidebar fixed + satu offset konten**. Hapus utility `relative` yang bertentangan dari root aside; pertahankan `fixed` dan `isolate`. Elemen fixed sudah dapat menjadi containing block untuk anak absolut; `relative` tambahan tidak diperlukan untuk menambatkan dekorasi.
3. Pertahankan `position: relative` pada wrapper internal seperti `.sidebar-main` jika wrapper itulah pemilik posisi foto. Jangan menghapus semua posisi relatif secara global.
4. Jangan menambal dengan margin negatif, mengurangi lebar sidebar, atau menghapus margin konten sambil tetap memakai sidebar fixed: itu dapat membuat konten tertutup sidebar.
5. Pada desktop terbuka, tepi kiri **panel layout konten** harus berada tepat di tepi kanan sidebar, toleransi sekitar 1 px. Ukur wrapper yang memuat HeaderArea/ContentViews, bukan judul atau input yang memiliki padding internal normal.
6. Pada desktop tertutup, panel konten kembali ke kiri tanpa menyisakan ruang sidebar. Pada mobile, sidebar menjadi overlay dan konten tidak terdorong atau menyisakan offset 260 px.
7. Periksa toggle buka/tutup setelah transisi selesai, desktop/mobile, foto ada/tidak ada, dan submenu terbuka. Pastikan tidak muncul horizontal overflow.
8. Tambahkan pemeriksaan regresi yang sesuai pada layout existing; browser membuktikan computed position dan geometri, sedangkan tes DOM/class saja tidak membuktikan keduanya.

Perbaikan jarak ini bagian dari issue 072 karena muncul pada susunan lapisan sidebar. Tetap jalankan tiga audit dan hanya satu build akhir bersama perbaikan lain, bukan build terpisah untuk setiap temuan.

### Prioritas terbaru: batas atas foto harus hilang secara visual

Pada [screenshot umpan balik terbaru](072-evidence/batas-atas-foto-masih-terlihat.png), masih terlihat garis horizontal antara area menu biru dan foto. Pengguna meminta batas atas gambar **tidak kelihatan**. Ini bukan sekadar permintaan menambah radius blur: transisi opacity harus cukup panjang dan menyatu dengan latar yang benar.

Source saat umpan balik ini sudah memakai foto absolut 4:5 dan `.sidebar-menu-surface` dengan `backdrop-filter: blur(6px)`. Masalah visual masih ada. Gradasi warna yang memakai `--school-secondary-sidebar-start` belum tentu sama dengan warna aktual sidebar pada posisi pertemuan; permukaan menu juga berakhir tepat di bawah isi menu dan dapat menghasilkan batas kotak tersendiri. Periksa kedua sumber garis tersebut, jangan menganggap menaikkan blur menjadi solusi lengkap.

Langkah koreksi wajib:

1. Pertahankan foto sebagai latar absolut, menu di depan, dan tinggi navigasi yang tidak dipengaruhi foto. Jangan mengembalikan foto ke blok footer.
2. **Utamakan alpha mask pada lapisan dekorasi foto saja** (`mask-image` serta prefiks `-webkit-mask-image` sesuai dukungan browser proyek). Ini membuat bagian atas foto benar-benar transparan sehingga memperlihatkan latar sidebar yang sama, tanpa menebak warna penutup pada titik tersebut.
3. Titik awal mask: alpha 0 pada 0–15% tinggi foto, 0,1 sekitar 30%, 0,45 sekitar 50%, lalu 1 sekitar 75–100%. Sesuaikan dari pemeriksaan visual: transisinya panjang, foto muncul bertahap, dan bagian bangunan bawah tetap jelas. Jangan memakai alpha 1 pada tepi paling atas.
4. Mask diterapkan pada wrapper/lapisan foto dan dekorasinya, **bukan navigasi, teks menu, atau profil**. Gradasi warna tambahan boleh dipertahankan bila membantu, tetapi jangan sampai memunculkan garis baru karena warnanya berbeda dari latar.
5. Periksa batas bawah `.sidebar-menu-surface`. Bila garis berasal dari berakhirnya background/backdrop blur pada wrapper ini, pindahkan efek latar ke lapisan dekoratif tersendiri dan buat tepinya memudar. Jangan mem-mask seluruh wrapper menu karena itu ikut memudarkan teks, ikon, dan indikator fokus. Hindari border, shadow, atau strip solid pada pertemuan menu/foto.
6. Jangan menaikkan blur pada seluruh foto atau menurunkan opacity seluruh gambar sampai bangunan hilang. Fokus perbaikan adalah kemunculan bertahap pada bagian atas; bagian bawah tetap terbaca.
7. Bandingkan screenshot pada posisi Pengaturan tertutup dan terbuka, pada scroll atas/bawah, serta tema terang/gelap. Batas kotak tidak boleh berpindah mengikuti akhir isi menu atau kembali terlihat setelah submenu dibuka.
8. Kriteria lulus: pada ukuran tampilan normal tidak terlihat garis horizontal/tepi persegi yang menandai awal foto; warna sidebar mengalir bertahap menjadi foto. Simpan screenshot hasil dengan komposisi yang mendekati screenshot umpan balik, bukan hanya mengandalkan tes keberadaan class/mask.

Ketentuan ini memperjelas/menggantikan stop gradasi awal di bawah jika hasilnya masih menampakkan batas. Tidak perlu mengganti rasio crop atau meminta upload ulang untuk memperbaiki efek presentasi ini. Lakukan tiga audit dan satu build akhir sesuai aturan issue, bukan build setiap kali mencoba stop gradasi.

### Prioritas: foto di belakang menu, bukan menutup atau mempersempit menu

Pengguna melaporkan bahwa foto masih tampak di depan area submenu sehingga **Sistem Log tertutup/terpotong**. Pemeriksaan source saat laporan ini menunjukkan foto berada di footer `shrink-0` sebagai blok dalam alur layout; tingginya mengurangi tinggi navigasi. Screenshot saja belum membuktikan apakah ada tumpang tindih lapisan tambahan, jadi periksa keduanya di browser.

**Jangan menyelesaikannya hanya dengan menaikkan foto menjadi 4:5 dalam footer yang sama. Itu akan mengambil lebih banyak ruang menu dan memperburuk masalah.** Arsitektur lapisan di bawah menggantikan aturan sebelumnya yang menempatkan seluruh tinggi foto sebagai blok footer.

1. Foto adalah dekorasi latar pada bagian bawah sidebar, ditambatkan tepat di atas profil dan memanjang ke atas. Gunakan posisi absolut dalam pemilik area sidebar yang jelas. Foto **tidak mengambil tinggi dari flex layout navigasi**.
2. Pisahkan lapisan dekorasi dari konten interaktif: foto paling belakang; penutup gradasi di depannya; permukaan menu dan profil paling depan. Tetapkan stacking context di dalam sidebar agar foto tidak jatuh ke belakang halaman. Jangan memberi `z-index` negatif tanpa memahami stacking context induknya.
3. Header dan profil tetap dalam alur layout; navigasi mengisi sisa tinggi dengan `flex: 1`, `min-height: 0`, dan `overflow-y: auto`. Hanya profil yang memakai ruang footer tetap, bukan seluruh tinggi foto.
4. Lapisan biru samar di belakang isi menu harus cukup pekat agar label tetap terbaca meskipun foto berada di bawahnya. Permukaan menu boleh memakai transparansi dan blur latar bila diperlukan. Efek tersebut hanya pada latar, bukan `filter: blur()` pada elemen yang juga memuat teks/ikon.
5. Bila perlu wrapper khusus untuk isi menu, tempatkan permukaan biru pada wrapper tersebut agar ruang kosong di bawah menu masih memperlihatkan foto. Jangan memberi latar solid pada seluruh sisa sidebar yang membuat foto selalu hilang. Navigasi tetap pemilik scroll; wrapper dekorasi tidak menjadi pemilik scroll kedua.
6. Dekorasi dan overlay memakai `pointer-events: none`; menu, submenu, fokus keyboard, dan tombol profil berada di atasnya. Namun `pointer-events: none` saja tidak cukup: foto tidak boleh menutupi teks secara visual.
7. Buka Pengaturan sampai submenu **Sistem Log**, lalu verifikasi seluruh tombol terlihat setelah scroll, menerima klik, dan dapat difokuskan dengan keyboard. Periksa pada posisi scroll paling bawah, bukan hanya saat sidebar baru dibuka.
8. Pada viewport pendek, foto boleh disembunyikan sesuai aturan responsif. Ini bukan pengganti perbaikan layering pada viewport normal.

Pengguna mengamati bahwa foto pada referensi **memanjang ke atas dan berada di bawah lapisan/div yang tampak blur**. Yang dimaksud adalah urutan lapisan: gambar tinggi di belakang, penutup gradasi biru di depannya, lalu konten sidebar yang tetap terbaca. Jangan membuat foto landscape pendek dengan efek samar pada seluruh gambarnya.

- Ganti keputusan lama 4:3 dengan **4:5** sebagai ukuran kerja tetap: lebar 260 px dan tinggi sekitar 325 CSS px. Ukuran ini pilihan implementasi agar pekerjaan jelas, bukan ukuran yang diukur dari referensi.
- Foto ditambatkan ke bagian bawah area dekorasi tepat di atas profil, sehingga tambahan tingginya memanjang ke atas. Bagian atas gambar tetap ada, tetapi tertutup bertahap oleh lapisan gradasi.
- Urutan visual dari belakang ke depan: **foto → penutup gradasi → konten/profil**. `::after` existing boleh menjadi penutup; tidak wajib menambah div apabila pseudo-element sudah cukup.
- "Blur" pada diskusi berarti tampilan samar di bagian atas. Jangan menerapkan `filter: blur()` ke seluruh foto. Gradasi pekat di bagian atas menuju transparan sudah menjadi implementasi awal yang cukup; bagian bawah bangunan tetap tajam.
- Implementasi 4:3 sudah tercatat pada laporan lama di bawah. Laporan, tes, screenshot, dan build tersebut adalah riwayat, **bukan bukti bahwa revisi ini selesai**. Pertahankan riwayat dan tambahkan laporan revisi tersendiri.
- Tiga audit dan satu build akhir berlaku untuk pelaksanaan revisi ini. Jangan menjalankan build hanya untuk memperbarui dokumen issue.

## Instruksi wajib untuk AI pelaksana

1. Baca issue sampai akhir, instruksi repository yang berlaku, status Git, dan diff file sasaran sebelum mengedit. Pertahankan perubahan lokal pengguna, termasuk file upload yang tidak dilacak. Jangan reset, clean, restore massal, atau menghapus upload untuk merapikan workspace.
2. **Langsung kerjakan sampai selesai dan jangan terlalu banyak bertanya.** Keputusan rutin sudah ditetapkan di bawah. Tidak perlu meminta persetujuan mulai, melanjutkan audit, atau memperbaiki temuan. Bertanya hanya untuk keputusan material tentang keamanan, kehilangan data, biaya, produksi, atau tindakan sulit dibalik yang belum diizinkan.
3. Telusuri alur aktual sebelum mengedit; gunakan fasilitas pengaturan, metadata, modal crop, pemroses upload, dan store existing. Jangan membuat jalur upload/pengaturan baru.
4. **Setelah implementasi, lakukan tepat TIGA putaran pengecekan seluruh acceptance criteria. Pada setiap putaran, jika ada bagian belum dikerjakan atau keliru, langsung kerjakan/perbaiki dan verifikasi bagian yang berubah. Jangan hanya menuliskan saran atau menunggu pengguna.**
5. Tiga putaran adalah tiga audit, **bukan tiga build dan bukan tiga kali semua tes**. Gunakan kembali bukti yang masih berlaku; ulangi tes hanya karena perubahan, kegagalan, atau temuan baru.
6. **Build hanya SATU kali, paling akhir setelah implementasi, tes terarah, dan audit 1/3, 2/3, 3/3 selesai.** Jangan build saat eksplorasi atau di setiap audit. Aturan command dan penanganan gagal ada di bagian build.
7. Jangan commit, push, deploy, memicu CI, membangun Mobile/APK/Windows/Docker, menjalankan seed, atau mengubah data produksi. Tidak perlu dependency atau migrasi baru untuk perubahan presentasi ini.
8. Laporkan hasil nyata. Jangan mengklaim browser, penyimpanan API nyata, atau build sudah lulus bila belum dijalankan. Keterbatasan lingkungan harus ditulis, bukan disamarkan sebagai bukti lulus.

## Hubungan dengan issue 071

Untuk pekerjaan ini, spesifikasi desain issue 072 menggantikan aturan issue 071 tentang foto maksimal 180 × 90 px, rata tengah, blur 3 px, opacity 0,35, crop bebas, dan tampilan `contain` untuk semua foto sidebar. Jangan mempertahankan aturan tersebut karena bertentangan dengan permintaan terbaru pengguna.

Tetap pertahankan proteksi yang sudah dibuat pada issue 071: isolasi sekolah, validasi file, otorisasi, lifecycle simpan/ganti/hapus, cleanup aman, penanganan gagal muat, serta reset state ketika sekolah berubah. Tidak perlu mengulang implementasi backend jika perilakunya sudah benar.

## Kelemahan yang ditemukan pada source

| Lokasi | Kondisi saat penulisan issue | Dampak dan perbaikan |
| --- | --- | --- |
| `SidebarArea.vue`, `.sidebar-building-image` | Lebar dibatasi 180 px; berada dalam footer `p-4`. | Foto tidak memenuhi lebar sidebar. Pisahkan area foto dari padding kartu profil. |
| `.sidebar-building-image img` | Maksimal tinggi 90 px, `object-fit: contain`, `blur(3px)`, opacity 0,35. | Bangunan kecil dan sulit dikenali. Hilangkan blur dan pembatas thumbnail; pakai area foto tetap dengan gradasi. |
| Footer sidebar | Foto dan kartu berada dalam wrapper berpadding dan border atas. | Foto terlihat terpisah dari latar. Foto harus menempel ke tepi kiri/kanan sidebar; padding kartu tetap tersendiri. |
| `openCropModal` di `PengaturanUmum.vue` | Rasio hanya dikunci untuk icon; foto bangunan menerima `null`. | Modal menampilkan pilihan rasio bebas/asli. Kunci rasio khusus foto bangunan. |
| Bantuan dan preview foto di Pengaturan Umum | Teks masih menyebut "Tampil samar"; preview memakai `max-h-36` dan `object-contain`. | Tidak menjelaskan desain baru atau bentuk hasil akhirnya. Samakan rasio preview dengan area foto sidebar. |
| `ImageCropModal.vue` | Sudah ada prop `aspectRatio`; `isRatioLocked` menyembunyikan pemilih preset. | Reuse kemampuan ini. Jangan membuat modal baru atau menghapus preset secara global. |
| Backend controller pengaturan | Foto bangunan sudah diproses WebP kualitas 80, batas lebar 720, tanpa pasangan height tetap. | Sudah mempertahankan hasil crop. Jangan menambahkan pemotongan kedua di server. |

Tabel di atas mencatat baseline awal sebelum pelaksanaan desain 4:3. Source terbaru sudah memiliki foto penuh 4:3, pseudo-element gradasi, preview 4:3, dan crop terkunci 4:3. Kelemahan revisi terbaru adalah area foto masih pendek/landscape, sehingga belum memberikan komposisi tinggi di belakang penutup atas. Baca diff dan extend implementasi tersebut; jangan mengulang pekerjaan yang sudah benar. Laporan browser lama tersedia di bagian riwayat, tetapi belum membuktikan desain baru.

## Keputusan tampilan dan perilaku

### Foto di sidebar

1. Sumber tunggal tetap `sekolahStore.pageMeta.meta.sidebar_building_image`, dengan resolusi URL media existing. Jangan pakai logo, foto publik, contoh sekolah lain, atau fetch pengaturan tambahan saat sidebar render.
2. Foto berada **di lapisan belakang bagian bawah navigasi, ditambatkan tepat di atas panel profil Administrator/Main Server**. Foto boleh memanjang ke atas di belakang permukaan menu; tidak menjadi background seluruh sidebar. Jangan menaruh foto sebagai blok footer tinggi yang mengurangi ruang navigasi.
3. Foto membentang sampai tepi kiri dan kanan sidebar, tanpa margin horizontal, border thumbnail, bayangan kartu, atau sudut membulat tersendiri. Jangan mengubah lebar sidebar existing 260 px.
4. Tetapkan **rasio area foto 4:5**: pada sidebar 260 px, area foto sekitar **260 × 325 CSS px**. Foto harus lebih tinggi daripada lebarnya, ditambatkan ke bawah area dekorasi, dan memanjang ke atas di belakang penutup gradasi. Pada lebar sidebar berbeda, pertahankan 4:5 tanpa meregangkan foto. Jangan hanya memperbesar gambar di dalam kotak 4:3 lama.
5. Bangunan harus jelas dikenali. Hilangkan blur 3 px dan opacity gambar 0,35. Gambar dasar tampil tajam; gradasi boleh memberi warna biru lembut tanpa menutupi mayoritas bangunan.
6. Buat penutup gradasi **di depan gambar**, menutupi bagian atas foto: titik awal warna sidebar pekat pada 0–15% tinggi, memudar sepanjang sekitar 15–55%, lalu transparan pada bagian bawah agar bangunan jelas. Ini titik awal penyesuaian visual, bukan kewajiban angka persis. Tambahkan gradasi bawah tipis bila diperlukan untuk pertemuan dengan profil. Hindari garis batas keras. Gunakan wrapper relatif, gambar yang mengisi area, dan overlay absolut `inset: 0` dengan urutan lapisan eksplisit. Jangan meletakkan overlay di belakang gambar atau memblur wrapper yang juga berisi profil/menu.
7. Warna gradasi berasal dari variabel tema sidebar existing, bukan warna biru hardcode. Sesuaikan stop/opacity dengan pemeriksaan visual agar cocok pada tema terang dan gelap. Terapkan efek hanya pada foto, bukan menu/profil. Lapisan dekoratif memakai `pointer-events: none`.
8. Profil menggunakan satu lapis padding dan satu warna solid sesuai revisi footer terbaru, tanpa kartu berlatar kedua. Target tinggi default 48–56 px; profil tetap terbaca dan tidak tertutup foto atau gradasi.
9. Foto dekoratif menggunakan `alt=""`, tidak dapat difokuskan, dan tidak membuka halaman/modal ketika diklik.
10. Navigasi tetap `flex-1 min-h-0 overflow-y-auto`; foto absolut tidak mengambil ruang flex dan tidak menutupi submenu. Pertahankan strategi menyembunyikan foto pada viewport pendek (aturan existing `max-height: 680px`) kecuali pemeriksaan nyata membuktikan penyesuaian diperlukan. Profil dan semua menu tetap dapat diakses, termasuk Sistem Log pada posisi scroll paling bawah.
11. Tanpa foto, setelah penghapusan tersimpan, atau saat gagal muat: tidak ada broken image, placeholder, ruang foto kosong, atau gradasi dekorasi tanpa foto. Pertahankan mekanisme load/error existing untuk menyembunyikan dekorasi; tinggi area navigasi harus tetap sama sebelum dan sesudah foto berhasil dimuat.

### Crop dan Pengaturan Umum

1. Alur: **pilih/seret file → crop dengan rasio tetap → konfirmasi → preview draft → Simpan pengaturan**. Jangan melakukan autosave saat crop; tetap ikuti tombol Simpan dan penanda draft existing.
2. Untuk target `sidebar_building_image`, kirim `aspectRatio = 4 / 5` ke modal crop existing. Pastikan rasio terkunci saat modal pertama dibuka, saat reset crop, dan saat memilih file berikutnya.
3. Untuk foto bangunan, tidak ada pilihan Bebas, Gunakan gambar asli, 1:1, 2:1, 16:9, orientasi, atau ukuran output lain, baik sebelum maupun sesudah crop. Pengguna tetap boleh menggeser dan memperbesar/memperkecil area seleksi sambil mempertahankan 4:5.
4. Setelah konfirmasi, hasil crop langsung menjadi preview dengan rasio 4:5 yang tetap. Jangan menambahkan dialog pemilihan ukuran, resize manual, atau crop kedua.
5. "Ukuran tetap" berarti ukuran area tampilan dan rasio crop sudah ditentukan aplikasi. Resolusi file mengikuti hasil crop dan optimasi existing (batas lebar server 720 px); tidak perlu memaksa semua file menjadi 260 × 325 atau menambah pengaturan resolusi ekspor. Jangan memperbesar file kecil tanpa kebutuhan.
6. Crop logo dan icon tetap mengikuti perilaku masing-masing saat ini. Jangan mengunci semua pemakai modal menjadi 4:5.
7. Preview utama Pengaturan Umum harus tajam tanpa blur/gradasi agar komposisi hasil crop bisa diperiksa. Gunakan kotak 4:5; tidak perlu menambah preview dekoratif kedua.
8. Ubah bantuan menjadi penjelasan yang sesuai, misalnya: "Foto tampil memenuhi lebar bagian bawah sidebar dengan gradasi. Crop menggunakan rasio tetap 4:5. JPEG, PNG, atau WebP, maksimal 2 MiB."
9. Batalkan crop tidak mengganti file/foto lama atau menandai penghapusan. Simpan gagal mempertahankan draft dan menampilkan error sesuai alur existing. Ganti/hapus tetap menggunakan kontrol existing.
10. Foto lama dengan rasio bebas tetap bisa dimuat tanpa migrasi atau perubahan file diam-diam. Gunakan `object-fit: cover` pada area 4:5 untuk kompatibilitas visual foto lama; bagian pinggir foto lama mungkin terpotong. Foto baru yang dicrop 4:5 harus tampil sesuai komposisi crop, tanpa pemotongan kedua yang berarti. Di bantuan pengaturan, jelaskan singkat bahwa foto lama bisa diunggah ulang untuk menyesuaikan komposisi baru.

## File yang perlu dibaca

- `Frontend/src/views/sekolah/components/widgets/Sidebar/SidebarArea.vue`.
- `Frontend/src/views/sekolah/components/DashboardArea.vue` untuk kontrak posisi fixed dan offset konten desktop/mobile.
- `Frontend/src/views/sekolah/components/widgets/Sidebar/__tests__/SidebarArea.spec.ts`.
- `Frontend/src/modules/Sekolah/PengaturanUmum/PengaturanUmum.vue`.
- `Frontend/src/modules/Sekolah/PengaturanUmum/__tests__/PengaturanUmum.building.spec.ts`.
- `Frontend/src/components/Modal/ImageCropModal.vue` dan `__tests__/ImageCropModal.spec.ts`.
- `Frontend/src/utils/imageCropCoordinates.ts` dan tesnya jika perhitungan crop perlu diperbaiki.
- Store sekolah, service pengaturan, dan utilitas URL media existing untuk memastikan lifecycle tetap benar.
- `Backend/src/sekolah/pengaturan_umum/pengaturan-umum.controller.ts` sebagai verifikasi kontrak existing; jangan mengubah backend tanpa kebutuhan nyata.
- `Frontend/package.json`, `Frontend/vitest.config.ts`, serta `Backend/package.json` hanya bila backend benar-benar perlu diubah.

Jangan mengedit sidebar administrator pusat atau `dashboard_backup_dulu`; screenshot pengguna adalah dashboard sekolah.

## Langkah implementasi berurutan

### 1. Catat baseline dan telusuri alur

1. Jalankan `git status --short` dan baca diff file sasaran. Jangan menyentuh direktori upload tidak dilacak.
2. Buka referensi gambar pada issue ini. Amati hanya foto sekolah di bagian bawah sidebar.
3. Telusuri pilih/drop file → `openCropModal` → prop modal → `onCropDone` → preview draft → FormData → response → store → sidebar → refresh.
4. Identifikasi aturan CSS lama yang menyebabkan thumbnail dan teks bantuan lama. Pastikan tidak ada aturan global yang akan menimpa desain baru.

### 2. Kunci crop di pemilik alur

1. Ubah pemilihan rasio di `openCropModal`: icon tetap 1:1, foto bangunan 4:5, logo tetap perilaku existing.
2. Gunakan `isRatioLocked` existing untuk menyembunyikan selector. Periksa hasil crop, reset, dan pembukaan modal bergantian antara logo/icon/foto bangunan agar state rasio tidak tertinggal.
3. Bila ditemukan bug penguncian rasio pada drag/resize, perbaiki perhitungan di modal existing dan tambahkan tes perilakunya. Jangan hanya menyembunyikan selector sementara seleksi masih bisa berubah menjadi rasio bebas.
4. Sesuaikan preview dan bantuan di Pengaturan Umum. Pertahankan validasi file, penanda draft, batal, hapus, dan tombol Simpan.

### 3. Tata ulang area foto pada footer

1. Keluarkan dekorasi foto dari alur flex footer: jadikan foto lapisan absolut di bagian bawah, dengan pemilik posisi yang eksplisit. Footer profil tetap berpadding dan tidak memesan ruang setinggi foto.
2. Extend area dekorasi existing dari 4:3 menjadi 4:5. Hapus asumsi tinggi lama 195 px jika ada. Gambar mengisi area tinggi tersebut dan berada di bawah overlay; jangan mengubah file upload lama secara diam-diam.
3. Susun stacking context foto → overlay → permukaan/isi menu dan profil. Sesuaikan penutup atas agar foto menyatu dengan sidebar tetapi tidak mengurangi keterbacaan submenu. Jangan hanya mengatur z-index gambar tanpa memperbaiki ruang flex yang masih diambil foto.
4. Selaraskan crop, preview, bantuan, dan tes menjadi 4:5, termasuk label rasio terkunci yang mungkin belum mengenal preset 4:5. Pertahankan load/error/reset URL existing dan perbarui tes struktur DOM yang sebelumnya mengasumsikan foto selalu anak langsung footer.
5. Ukur tinggi navigasi sebelum load foto, sesudah load, sesudah error, dan setelah hapus. Tinggi harus tetap sama pada viewport yang sama. Pastikan footer hanya mengambil tinggi profil dan paddingnya.

### 4. Jalankan pembuktian terarah

1. Baca konfigurasi Vitest dan gunakan tes existing yang relevan. Contoh dari root:

   `npm.cmd --prefix Frontend run test -- src/views/sekolah/components/widgets/Sidebar/__tests__/SidebarArea.spec.ts src/modules/Sekolah/PengaturanUmum/__tests__/PengaturanUmum.building.spec.ts src/components/Modal/__tests__/ImageCropModal.spec.ts`

2. Perbarui stub modal pada tes Pengaturan Umum agar menerima/memeriksa prop `aspectRatio`; stub saat ini belum membuktikan rasio foto dikunci. Verifikasi foto 4:5, icon 1:1, dan logo tetap sesuai perilaku awal.
3. Verifikasi perilaku modal nyata untuk rasio terkunci: preset hilang, reset mempertahankan rasio, drag/resize tetap 4:5, dan hasil canvas sesuai area seleksi dengan toleransi pembulatan piksel. Jangan menyatakan stub membuktikan ekspor canvas nyata.
4. Pertahankan/ubah tes sidebar existing untuk load, error, ganti URL, hapus, serta pergantian sekolah. Sesuaikan asumsi struktur DOM bila wrapper foto dipindah.
5. Gunakan browser lokal bila tersedia untuk membuktikan CSS. Tes DOM saja tidak membuktikan lebar, gradasi, scroll, atau komposisi foto.
6. Periksa viewport desktop tinggi (misalnya 1440 × 900), desktop pendek (1366 × 650), dan sidebar mobile terbuka (390 × 844). Buka submenu panjang dan gulir hingga Pengaturan; pastikan profil dapat diakses. Periksa tema terang/gelap.
7. Bandingkan referensi dengan hasil: foto selebar sidebar dan memanjang ke atas di belakang permukaan menu, bangunan bawah jelas, transisi atas menyatu, serta Sistem Log tidak tertutup. Ukur tinggi navigasi sebelum/sesudah foto load dan lakukan hit-test pada tombol Sistem Log (misalnya `elementFromPoint` di tengah tombol setelah scroll) untuk membuktikan lapisan dekorasi tidak menjadi penghalang. Simpan screenshot dengan submenu Pengaturan terbuka di `072-evidence/` bila browser tersedia.
8. Periksa foto landscape, portrait yang dicrop menjadi 4:5, foto lama bukan 4:5, tanpa foto, dan URL rusak. Gunakan fixture lokal; jangan mengubah produksi.
9. Periksa simpan → sidebar diperbarui → refresh tetap benar jika lingkungan API lokal tersedia. Bila tidak tersedia, laporkan batas pembuktian dan gunakan tes service/store yang sesuai; jangan mengklaim integrasi nyata.

## Acceptance criteria dan tiga putaran audit

Isi status tiap baris pada setiap audit: **LULUS**, **DIPERBAIKI + bukti**, atau **BELUM TERVERIFIKASI + alasan lingkungan**. Status terakhir tidak boleh digunakan untuk mengabaikan implementasi yang masih bisa dikerjakan.

| ID | Kriteria yang wajib dicek pada setiap putaran |
| --- | --- |
| A1 | Foto berasal dari Foto Bangunan Sekolah sekolah aktif, tetap benar setelah simpan/refresh/pergantian sekolah. |
| A2 | Foto selebar sidebar, area 4:5, tepat di atas profil, tanpa batas thumbnail 180 × 90. |
| A3 | Foto memanjang ke atas di belakang menu; bagian atas muncul bertahap dari alpha 0 dan tidak memiliki batas horizontal/persegi yang terlihat, termasuk pada akhir permukaan menu saat submenu dibuka/ditutup. Bangunan bawah jelas; teks/profil/menu tidak ikut dimask atau diblur. |
| A4 | Crop bangunan terkunci 4:5 pada buka/reset/resize, tidak ada pemilih rasio atau ukuran tambahan. |
| A5 | Hasil crop langsung menjadi draft tetap; Simpan tetap diperlukan, batal tidak mengganti data. |
| A6 | Preview tajam 4:5, bantuan diperbarui, foto lama tetap didukung tanpa mengubah file diam-diam. |
| A7 | Crop logo/icon dan alur unggah/ganti/hapus/error existing tidak mengalami regresi. |
| A8 | Gagal muat/tanpa foto/hapus tidak menyisakan ruang foto atau broken image. |
| A9 | Foto tidak mengambil ruang flex navigasi; tinggi navigasi sama sebelum/sesudah load foto. Sistem Log terlihat setelah scroll, menerima klik/fokus, dan profil dapat diakses pada desktop/mobile/viewport pendek. |
| A10 | Dekorasi tidak menerima fokus atau menahan klik; tema terang/gelap tetap terbaca. |
| A11 | Kontrak upload, validasi, otorisasi, dan isolasi sekolah tetap utuh; tidak ada sistem/dependency baru tanpa alasan nyata. |
| A12 | Tes relevan diperbarui dan bukti dibedakan antara unit/stub/browser/API nyata. |
| A13 | Root sidebar hanya memakai posisi fixed, tanpa konflik relative; tidak ada offset ganda. Panel layout konten dimulai di tepi kanan sidebar pada desktop terbuka, kembali ke kiri saat ditutup, dan tidak terdorong sidebar overlay pada mobile. |
| A14 | Footer Administrator/Main Server lebih pendek (target 48–56 px pada teks default), hanya satu warna solid tanpa kartu berwarna kedua/padding bertingkat; teks tetap terbaca saat pembesaran dan foto tetap berakhir tepat di atas footer. |
| A15 | Semua baris submenu memiliki latar transparan yang cukup kontras pada normal/hover/active/fokus, termasuk Sistem Log di atas foto. Blur existing dan mask/gradasi foto tetap dipertahankan, foto masih terlihat samar di belakang, tanpa batas horizontal baru atau teks ikut diblur. |

Urutan wajib:

1. **Audit 1/3:** cocokkan semua A1–A15 dengan implementasi. Langsung selesaikan bagian yang terlewat, lalu jalankan tes yang terdampak.
2. **Audit 2/3:** ulangi seluruh A1–A15, fokus juga pada interaksi state, foto lama, pergantian target crop, dan viewport pendek. Temuan harus langsung diperbaiki dan diverifikasi.
3. **Audit 3/3:** ulangi seluruh A1–A15 terhadap revisi terakhir. Jika masih ada pekerjaan, langsung selesaikan dan cek ulang kriteria yang terpengaruh sebelum menyatakan audit selesai. Ini tetap bagian audit 3, bukan alasan menjalankan tiga build.
4. Catat hasil setiap putaran dan bukti ringkas di bagian laporan pelaksanaan. Jangan mengisi tiga audit sebagai lulus hanya dengan menyalin checklist.
5. Baru setelah ketiga audit dan tes yang diperlukan selesai, lakukan satu build akhir.

## Build akhir — tepat satu percobaan

Target default adalah Frontend karena perubahan ini cukup pada presentasi dan alur crop frontend. Dari root, jalankan **sekali**:

`npm.cmd --prefix Frontend run build`

Jika ternyata ada perubahan source backend yang memang diperlukan, tentukan sebelum build, lalu gunakan **satu command gabungan sebagai pengganti command default**, bukan tambahan:

`npm.cmd --prefix Frontend run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm.cmd --prefix Backend run build; exit $LASTEXITCODE`

- Pilih salah satu jalur di atas. Total satu percobaan build akhir; setiap target maksimal sekali. Jangan build backend bila tidak diubah.
- Bila build gagal, percobaan tetap dihitung **1/1**. Jangan mengulang dengan command/alias lain. Boleh perbaiki berdasarkan tes atau pemeriksaan tanpa emit, lalu laporkan bahwa revisi setelah build belum dibuktikan oleh build.
- Jangan menjalankan `type-check` existing sebagai cara memutar aturan karena script Frontend memakai `vue-tsc --build`. Jika membutuhkan cek tipe sebelum build, pilih command tanpa emit yang sesuai konfigurasi aktual.
- Jangan menjalankan build untuk sekadar menulis laporan atau di setiap putaran audit. Tes terarah tidak dihitung sebagai build.

## Laporan pelaksanaan yang harus diisi AI

- File/perilaku yang diubah dan alasan singkat.
- Audit 1/3: hasil A1–A15, temuan, perbaikan, bukti.
- Audit 2/3: hasil A1–A15, temuan, perbaikan, bukti.
- Audit 3/3: hasil A1–A15, temuan, perbaikan, bukti.
- Tes: command, hasil aktual, batas cakupan.
- Browser/API: viewport/skenario/screenshot yang benar-benar diperiksa, atau alasan belum dapat diverifikasi.
- Build: command yang dipilih, target, hasil **1/1**, serta apakah ada perubahan sesudahnya.
- Risiko atau batas verifikasi tersisa. Jangan menandai DONE jika masih ada implementasi wajib yang belum dikerjakan.

Revisi desain foto memanjang ke atas ini belum diimplementasikan, diuji, diaudit, atau dibuild. Riwayat berikut hanya berlaku untuk desain 4:3 sebelumnya. Tambahkan laporan revisi terbaru secara terpisah setelah pelaksanaan.

## Riwayat pelaksanaan desain lama 4:3 — bukan bukti revisi terbaru

### Perubahan

- `SidebarArea.vue`: memisahkan foto selebar sidebar dari wrapper profil berpadding, memakai area 4:3 dan `object-fit: cover`, menghapus blur/opacity lama, serta menambahkan gradasi dari variabel tema sidebar. Foto tetap dekoratif, tanpa fokus/klik, dan tetap tersembunyi saat gagal, tanpa foto, atau viewport maksimal 680 px.
- `PengaturanUmum.vue`: mengunci target `sidebar_building_image` ke 4:3, mempertahankan logo bebas dan icon 1:1, mengubah preview menjadi 4:3 tajam dengan `cover`, serta memperbarui bantuan dan dukungan foto lama.
- `ImageCropModal.vue`: preview hasil crop mengikuti rasio aktif, sehingga target bangunan menampilkan preview 4:3 dan tidak lagi memaksa preview ke kotak 1:1.
- Tes sidebar, Pengaturan Umum, dan modal crop diperluas untuk struktur foto, pergantian target/rasio, state muat/fail/tenant, drag/reset/resize, serta dimensi hasil canvas.
- Tidak ada perubahan backend, dependency, migrasi, controller, service upload, atau file di `Backend/uploads/`.

### Audit 1/3

| ID | Status | Temuan dan bukti |
| --- | --- | --- |
| A1 | LULUS | Sumber tetap `sekolahStore.pageMeta.meta.sidebar_building_image`; tes path berubah dan pergantian sekolah lulus. |
| A2 | DIPERBAIKI | Foto sekarang berada langsung di footer selebar sidebar. Chrome 1440×900: lebar foto 259 px dari 260 px aside setelah border, tinggi 194,25 px, rasio tepat 4:3. |
| A3 | DIPERBAIKI | `filter: none`, `opacity: 1`, dan gradasi tema terukur di Chrome; screenshot terang/gelap menunjukkan bangunan jelas dan menu/profil tidak terkena efek. |
| A4 | DIPERBAIKI | Pengaturan mengirim rasio 4:3; modal berlabel “Rasio terkunci 4:3” dan tidak menampilkan selector rasio. Tes default/drag/reset/resize lulus. |
| A5 | LULUS | Crop hanya menjadi draft; tes membuktikan tidak ada update sebelum Simpan, cancel mempertahankan foto lama, dan gagal Simpan mempertahankan draft. |
| A6 | DIPERBAIKI | Preview Pengaturan 4:3, `cover`, tanpa blur/gradasi; bantuan baru terlihat di browser dan menjelaskan unggah ulang foto lama. |
| A7 | LULUS | Tes pergantian target membuktikan logo `null`, icon `1`, bangunan `4/3`; alur lifecycle lama tetap lulus. |
| A8 | LULUS | Wrapper foto berukuran nol dan tidak terlihat sebelum load; tes load/error/hapus memastikan tidak ada broken image atau ruang kosong. |
| A9 | DIPERBAIKI | Navigasi tetap `flex-1 min-h-0 overflow-y-auto`. Chrome 1366×650: foto tersembunyi, submenu terjangkau setelah scroll, profil berakhir pada y=634. Mobile 390×844: profil berakhir pada y=828. |
| A10 | LULUS | Chrome mengukur gambar `alt=""`, `tabIndex=-1`, dan `pointer-events:none`; screenshot tema terang/gelap dapat dibaca. |
| A11 | LULUS | Tidak ada perubahan kontrak backend, otorisasi, validasi, isolasi sekolah, atau dependency. |
| A12 | DIPERBAIKI | Tes relevan diperbarui; audit membedakan unit/stub, browser headless, login API lokal, dan tidak mengklaim mutasi API yang tidak dijalankan. |

### Audit 2/3

| ID | Status | Temuan dan bukti |
| --- | --- | --- |
| A1 | LULUS | URL dan state direset saat path berubah/sekolah berganti; sinkronisasi response ke store tetap diuji. |
| A2 | LULUS | Struktur DOM final foto dan panel profil berada di footer yang sama; geometri Chrome tetap selebar sidebar dan 4:3. |
| A3 | LULUS | Gradasi memakai `--school-secondary-sidebar-start/end`; foto aktual tetap jelas pada kedua tema. |
| A4 | LULUS | Target bergantian bangunan → icon → logo → bangunan menghasilkan rasio 4:3 → 1 → bebas → 4:3; state rasio tidak tertinggal. |
| A5 | LULUS | Cancel crop di browser menutup modal tanpa menyimpan; tes draft, cancel, gagal, dan sukses tetap lulus. |
| A6 | LULUS | Foto lokal lama berukuran 720×648 (rasio 1,111) tetap dimuat sebagai foto 4:3 melalui `cover`; tidak ada file lama yang diubah. |
| A7 | LULUS | Crop logo/icon tetap menggunakan perilaku lama; lifecycle unggah/ganti/hapus tidak diubah. |
| A8 | LULUS | State tanpa foto, URL gagal, hapus draft, dan penghapusan tersimpan tercakup tes. |
| A9 | LULUS | Submenu Pengaturan panjang dapat digulir pada 1366×650; item terakhir terlihat di dalam navigasi dan profil tidak tertutup. |
| A10 | LULUS | Overlay dekoratif tidak menangkap event/fokus; portrait/landscape dan tema terang/gelap tetap terbaca. |
| A11 | LULUS | Backend controller/service hanya dibaca; tidak ada perubahan payload, guard, isolasi sekolah, atau pemotongan server kedua. |
| A12 | DIPERBAIKI | Bukti modal nyata dan komposisi browser digunakan bersama tes stub; klaim API nyata dibatasi pada login dan pembacaan halaman. |

### Audit 3/3

| ID | Status | Temuan dan bukti |
| --- | --- | --- |
| A1 | LULUS | Revisi final tetap bersumber dari store sekolah aktif; seluruh tes state/lifecycle yang relevan lulus. |
| A2 | LULUS | CSS final tidak mengandung batas 180×90, blur, opacity 0,35, atau `contain`; Chrome mengonfirmasi 4:3 selebar sidebar. |
| A3 | LULUS | Tidak ada perubahan setelah audit browser pada efek foto; gradasi hanya berada pada area foto. |
| A4 | LULUS | Selector tetap tidak tampil, dan tes final memastikan crop/drag/reset/resize mempertahankan 4:3. |
| A5 | LULUS | Tes final membuktikan ekspor canvas hanya terjadi setelah tombol crop dan Simpan tetap terpisah; tidak ada autosave. |
| A6 | LULUS | Preview 4:3 tajam, bantuan final sesuai, dan foto lama tetap kompatibel tanpa migrasi. |
| A7 | LULUS | Logo/icon tidak ikut terkunci; seluruh 7 tes Pengaturan Umum lulus. |
| A8 | LULUS | Tidak ditemukan state load/error/hapus yang meninggalkan wrapper terlihat. |
| A9 | LULUS | Bukti viewport panjang/pendek/mobile tetap berlaku; tidak ada perubahan setelah pengukuran. |
| A10 | LULUS | Bukti aksesibilitas dan gradasi tema tetap berlaku; tidak ada perubahan setelah pengukuran. |
| A11 | LULUS | Tidak ada source backend yang berubah. |
| A12 | DIPERBAIKI | Celah bukti ekspor offscreen ditutup: ukuran canvas hasil crop sekarang diuji ikut 4:3 dengan toleransi pembulatan, lalu seluruh tes dijalankan ulang. |

### Tes

Command final:

`npm.cmd run test -- src/views/sekolah/components/widgets/Sidebar/__tests__/SidebarArea.spec.ts src/modules/Sekolah/PengaturanUmum/__tests__/PengaturanUmum.building.spec.ts src/components/Modal/__tests__/ImageCropModal.spec.ts`

Hasil aktual: **3 file tes lulus, 13 tes lulus, 0 gagal**.

Pemeriksaan format final:

`npx.cmd prettier --check src/views/sekolah/components/widgets/Sidebar/SidebarArea.vue src/views/sekolah/components/widgets/Sidebar/__tests__/SidebarArea.spec.ts src/modules/Sekolah/PengaturanUmum/PengaturanUmum.vue src/modules/Sekolah/PengaturanUmum/__tests__/PengaturanUmum.building.spec.ts src/components/Modal/ImageCropModal.vue src/components/Modal/__tests__/ImageCropModal.spec.ts`

Hasil aktual: **semua file sesuai Prettier**.

### Browser dan API

- Browser: Chrome headless terhadap frontend lokal pada domain sekolah `sman9abdya.local:5173`.
- API: login sesi administrator ke backend lokal berhasil; halaman dashboard dan data foto sekolah aktif termuat.
- Viewport diperiksa: 1440×900, 1366×650, dan 390×844.
- Modal crop diperiksa dengan file WebP lokal yang sama, tanpa menekan Simpan.
- Bukti screenshot:
  - [Sidebar 1440×900 terang](072-evidence/072-sidebar-1440x900-light.png)
  - [Sidebar 1366×650 pendek](072-evidence/072-sidebar-1366x650-short.png)
  - [Sidebar 390×844 mobile](072-evidence/072-sidebar-390x844-mobile.png)
  - [Sidebar 1440×900 gelap](072-evidence/072-sidebar-1440x900-dark.png)
  - [Pengaturan Umum 1440×900](072-evidence/072-pengaturan-umum-1440x900.png)
  - [Pengaturan Umum 1366×650 pendek](072-evidence/072-pengaturan-umum-1366x650-short.png)
  - [Modal crop terkunci 4:3](072-evidence/072-crop-modal-1440x900.png)

Batas bukti: simpan foto nyata ke API lokal tidak dijalankan agar upload pengguna yang sudah tersedia tidak diganti/dihapus. Simpan, cancel, gagal, hapus, sinkronisasi store, dan refresh jalur frontend dibuktikan dengan tes terarah, bukan dengan mutasi fixture API.

### Build

Command yang dipilih dan dijalankan tepat sekali:

`npm.cmd --prefix Frontend run build`

Hasil aktual: **berhasil, 1/1 percobaan, target Frontend**. Build menghasilkan warning lama terkait resolusi runtime `pattern1.png` dan ukuran chunk; tidak ada kegagalan build. Tidak ada perubahan source setelah build ini.

## Laporan revisi foto memanjang ke atas — 4:5

### Perubahan revisi

- `SidebarArea.vue`: foto dipindahkan dari alur footer ke lapisan absolut di dasar `.sidebar-main`, memakai area 4:5 dan berakhir tepat di batas atas footer profil. Header dan profil tetap dalam alur; navigasi tetap pemilik scroll.
- Stacking context sekarang eksplisit: foto `z-index: 0`, gradasi `z-index: 1`, navigasi `z-index: 10`, lalu header/footer profil `z-index: 20`. Sidebar memakai `isolation: isolate`.
- Isi menu dibungkus `sidebar-menu-surface` dengan latar gradasi tema semi-transparan dan backdrop blur. Label memakai text shadow saat berada di atas foto, tanpa menerapkan `filter: blur()` pada elemen berisi teks.
- `PengaturanUmum.vue`: crop, preview, dan bantuan foto bangunan diubah dari 4:3 menjadi 4:5.
- `ImageCropModal.vue`: preset 4:5 ditambahkan agar label rasio terkunci dan preview hasil crop konsisten.
- Tes sidebar disesuaikan dengan wrapper `.sidebar-main`; tes Pengaturan Umum dan modal memeriksa 4:5 pada default, pergantian target, reset, drag, resize, serta ekspor canvas.

### Audit revisi 1/3

| ID | Status | Temuan dan bukti |
| --- | --- | --- |
| A1 | LULUS | Sumber foto tetap metadata sekolah aktif; tes URL berubah dan pergantian sekolah tetap lulus. |
| A2 | DIPERBAIKI | Chrome 1440×900 mengukur foto 259×323,75 px, rasio 0,8 atau 4:5, selebar area sidebar setelah border. |
| A3 | DIPERBAIKI | Foto absolut dimulai pada y=472,25 dan berakhir pada y=796; footer profil juga dimulai pada y=796. Lapisan terukur 0 → 1 → 10 → 20. |
| A4 | DIPERBAIKI | Modal nyata berlabel “Rasio terkunci 4:5”, selector rasio tidak ada, dan tes drag/reset/resize/ekspor mempertahankan 0,8. |
| A5 | LULUS | Crop tetap menghasilkan draft; Simpan dan cancel tetap menggunakan alur existing tanpa autosave. |
| A6 | DIPERBAIKI | Preview Pengaturan berasio 0,8, `object-fit: cover`, tanpa filter; bantuan menyebut 4:5. |
| A7 | LULUS | Pergantian target tetap 4:5 → 1 → bebas; lifecycle logo/icon tidak berubah. |
| A8 | LULUS | Foto absolut tidak memesan ruang. Tes error/hapus/URL baru memastikan dekorasi hilang tanpa broken image. |
| A9 | DIPERBAIKI | Tinggi navigasi Chrome sama pada 727 px sebelum load, sesudah load, dan sesudah error; footer hanya setinggi 104 px. |
| A10 | LULUS | Gambar `alt=""`, `tabIndex=-1`, dan `pointer-events:none`; foto tidak menjadi hit target. |
| A11 | LULUS | Tidak ada perubahan backend, upload, guard, dependency, atau migrasi. |
| A12 | DIPERBAIKI | Tes 4:5, browser headless, bukti layer, dan histori implementasi lama dipisahkan. |

### Audit revisi 2/3

| ID | Status | Temuan dan bukti |
| --- | --- | --- |
| A1 | LULUS | State URL/error/tenant masih mereset dekorasi dan sumber setelah response serta pergantian sekolah tetap benar. |
| A2 | LULUS | Foto ditambatkan ke bawah `.sidebar-main`; `photo.bottom`, `main.bottom`, dan `footer.top` sama-sama 796 px. |
| A3 | LULUS | Screenshot terang/gelap menunjukkan bagian bawah bangunan jelas, sisi atas melebur dengan gradasi tema, dan menu tetap terbaca. |
| A4 | LULUS | Target bangunan→icon→logo→bangunan tidak meninggalkan state rasio; seluruh interaksi memakai 4:5 untuk bangunan. |
| A5 | LULUS | Cancel crop di browser tidak menekan Simpan; tes cancel/gagal/sukses lama tetap lulus. |
| A6 | LULUS | Foto lama 720×648 dimuat tanpa perubahan file menggunakan area `cover` 4:5; komposisi baru tersedia lewat crop 4:5. |
| A7 | LULUS | Crop logo/icon dan alur upload/ganti/hapus tetap mengikuti perilaku sebelumnya. |
| A8 | LULUS | Navigasi tetap 727 px setelah foto dipaksa error dan wrapper dekorasi langsung hilang. |
| A9 | LULUS | Pada 1366×650 navigasi menjadi 477 px, scroll setinggi 604 px, Sistem Log terlihat setelah scroll, menjadi `elementFromPoint` target, menerima klik, dan dapat difokuskan. |
| A10 | LULUS | Overlay dekorasi berada di atas gambar tetapi tidak menangkap pointer/fokus; tema gelap tetap terbaca. |
| A11 | LULUS | Kontrak backend dan isolasi sekolah hanya dibaca dan tidak diubah. |
| A12 | DIPERBAIKI | Bukti browser membedakan sebelum load, sesudah load, error, viewport pendek/mobile, dan interaksi Sistem Log. |

### Audit revisi 3/3

| ID | Status | Temuan dan bukti |
| --- | --- | --- |
| A1 | LULUS | Revisi final tetap menggunakan sumber tunggal store sekolah aktif; tes state final lulus. |
| A2 | LULUS | CSS final memakai `aspect-ratio: 4 / 5`, tanpa batas thumbnail lama; browser mengonfirmasi 259×323,75 px. |
| A3 | LULUS | Stacking context dan gradasi final tetap sesuai; tidak ada perubahan source setelah pengukuran browser. |
| A4 | LULUS | Preset 4:5 tersedia untuk label/preview, tetapi selector tersembunyi pada target terkunci; tes ekspor final lulus. |
| A5 | LULUS | Ekspor crop tetap terpisah dari Simpan, dan draft tidak berubah menjadi tersimpan sebelum API dipanggil. |
| A6 | LULUS | Preview Pengaturan final berasio 0,8 dan bantuan 4:5; kompatibilitas foto lama tidak melakukan migrasi diam-diam. |
| A7 | LULUS | Seluruh 7 tes Pengaturan Umum dan alur logo/icon lulus. |
| A8 | LULUS | Tidak ada wrapper dekorasi saat error; navigasi tidak berubah tinggi. |
| A9 | LULUS | Foto tidak memengaruhi flex layout; Sistem Log pada scroll bawah lolos hit-test, klik, fokus, dan profil tetap dalam viewport. |
| A10 | LULUS | Dekorasi tidak menerima fokus/klik; screenshot terang dan gelap terbaca. |
| A11 | LULUS | Source backend tidak berubah. |
| A12 | DIPERBAIKI | Bukti unit/stub/browser/API dipisahkan; tidak ada klaim simpan foto API nyata. |

### Tes revisi

Command terakhir:

`npm.cmd run test -- src/views/sekolah/components/widgets/Sidebar/__tests__/SidebarArea.spec.ts src/modules/Sekolah/PengaturanUmum/__tests__/PengaturanUmum.building.spec.ts src/components/Modal/__tests__/ImageCropModal.spec.ts`

Hasil aktual: **3 file tes lulus, 13 tes lulus, 0 gagal**.

Format terakhir:

`npx.cmd prettier --check ...` untuk enam file sasaran.

Hasil aktual: **semua file sesuai Prettier**.

### Browser dan API revisi

- Chrome headless: dashboard dan Pengaturan Umum pada 1440×900, 1366×650, dan sidebar mobile terbuka 390×844.
- API lokal: login administrator dan pembacaan data sekolah/foto berhasil.
- Pengukuran utama: foto 4:5 selebar sidebar; navigasi 727 px konstan sebelum load/sesudah load/error; Sistem Log berhasil diklik dan difokuskan pada scroll bawah viewport pendek.
- Bukti screenshot:
  - [Sidebar revisi 1440×900 terang](072-evidence/072-revisi-sidebar-1440x900-light.png)
  - [Sidebar revisi 1366×650 pendek](072-evidence/072-revisi-sidebar-1366x650-short.png)
  - [Sidebar revisi 390×844 mobile](072-evidence/072-revisi-sidebar-390x844-mobile.png)
  - [Sidebar revisi 1440×900 gelap](072-evidence/072-revisi-sidebar-1440x900-dark.png)
  - [Pengaturan Umum revisi](072-evidence/072-revisi-pengaturan-umum-1440x900.png)
  - [Sistem Log terlihat setelah scroll](072-evidence/072-revisi-pengaturan-sistem-log-1366x650-short.png)
  - [Modal crop 4:5](072-evidence/072-revisi-crop-modal-1440x900.png)

Batas bukti: penyimpanan foto nyata tidak dijalankan agar upload lokal pengguna tidak diganti/dihapus. Lifecycle simpan/cancel/gagal/hapus tetap dibuktikan melalui tes terarah.

### Build revisi

`npm.cmd --prefix Frontend run build`

Hasil aktual: **berhasil, 1/1 percobaan revisi, target Frontend**. Warning `pattern1.png` dan ukuran chunk merupakan warning build existing. Setelah build hanya dokumen laporan ini yang diperbarui; source implementasi tidak berubah.

## Laporan koreksi offset ganda dan batas atas foto

### Perubahan koreksi

- `SidebarArea.vue`: utility `relative` dihapus dari root `<aside>` yang tetap `fixed` dan `isolate`; `.sidebar-main` tetap `relative` sebagai pemilik foto absolut.
- Foto dan overlay-nya memakai alpha mask bertahap: transparan 0–15%, alpha 0,1 pada 30%, 0,45 pada 50%, dan penuh pada 75–100%, dengan prefiks WebKit.
- Latar dan backdrop blur menu dipindahkan ke pseudo-element `sidebar-menu-surface::before`; latar menuju transparan dan pseudo tersebut juga diberi mask agar tepi bawah isi menu memudar.
- `DashboardArea.vue`: panel konten diberi penanda `school-dashboard-content-panel` untuk pengukuran regresi tanpa mengubah margin atau arsitektur fixed sidebar.
- Tes sidebar memastikan root memakai `fixed`/`isolate`, tidak memakai `relative`, dan foto berada di `.sidebar-main` bukan footer.

### Audit koreksi 1/3

| ID | Status | Temuan dan bukti |
| --- | --- | --- |
| A1 | LULUS | Sumber foto tetap metadata sekolah aktif; tes state URL dan tenant tetap lulus. |
| A2 | LULUS | Foto tetap 259×323,75 px pada sidebar 260 px, rasio 4:5, tepat di atas footer. |
| A3 | DIPERBAIKI | Chrome menghitung mask foto dan WebKit mask; screenshot dashboard, submenu terbuka, dan tema gelap tidak lagi menunjukkan garis kotak yang jelas. |
| A4 | LULUS | Crop tetap terkunci 4:5 pada buka/reset/drag/resize; hasil canvas lulus toleransi rasio. |
| A5 | LULUS | Draft, Simpan, cancel, dan gagal simpan tetap melalui alur existing. |
| A6 | LULUS | Preview tajam 4:5 dan bantuan tetap sesuai. |
| A7 | LULUS | Logo/icon dan lifecycle upload/ganti/hapus tidak mengalami regresi. |
| A8 | LULUS | Error foto menghapus dekorasi dan tinggi navigasi tetap sama. |
| A9 | LULUS | Navigasi tetap 727 px sebelum load, sesudah load, dan sesudah error; Sistem Log tetap dapat diklik/difokuskan pada viewport pendek. |
| A10 | LULUS | Gambar dan overlay tetap tidak menerima pointer/fokus; menu serta profil tidak ikut dimask. |
| A11 | LULUS | Tidak ada perubahan backend, dependency, atau otorisasi. |
| A12 | DIPERBAIKI | Tes class dan bukti browser dibedakan; screenshot koreksi disimpan terpisah. |
| A13 | DIPERBAIKI | Chrome mengukur aside `position: fixed`, aside kanan x=260, panel konten mulai x=260 saat terbuka; offset 0 px dan tanpa horizontal overflow. |

### Audit koreksi 2/3

| ID | Status | Temuan dan bukti |
| --- | --- | --- |
| A1 | LULUS | Reset URL, error, dan pergantian sekolah tetap menjaga sumber foto yang benar. |
| A2 | LULUS | Foto tetap absolut di dasar `.sidebar-main`; fotonya tidak mengambil tinggi flex. |
| A3 | LULUS | Mask berdurasi panjang dan pseudo-latar menu memudar sendiri; batas tidak berpindah saat submenu dibuka atau tema berubah. |
| A4 | LULUS | Pergantian target bangunan/icon/logo tidak meninggalkan rasio lama. |
| A5 | LULUS | Browser cancel crop tidak menyimpan; semua tes lifecycle draft/cancel/gagal lulus. |
| A6 | LULUS | Foto lama 720×648 tetap tampil melalui `cover` tanpa perubahan file. |
| A7 | LULUS | Seluruh 7 tes Pengaturan Umum lulus. |
| A8 | LULUS | Navigasi 727 px setelah foto dipaksa error; wrapper dekorasi hilang sepenuhnya. |
| A9 | LULUS | Navigasi 477 px pada 1366×650, scroll 604 px, Sistem Log lolos hit-test, klik, dan fokus. |
| A10 | LULUS | Overlay tidak menahan klik; mask hanya berada pada lapisan dekorasi. |
| A11 | LULUS | Kontrak backend dan isolasi sekolah tetap utuh. |
| A12 | DIPERBAIKI | Bukti browser mencakup foto load/error, submenu, toggle layout, dan mask computed CSS. |
| A13 | DIPERBAIKI | Saat desktop ditutup panel konten kembali ke x=0; setelah dibuka kembali panel mulai x≈260 dengan selisih <0,01 px. Mobile tetap x=0 dengan aside overlay dan tanpa horizontal overflow. |

### Audit koreksi 3/3

| ID | Status | Temuan dan bukti |
| --- | --- | --- |
| A1 | LULUS | Revisi final tetap memakai store sekolah aktif dan tes state final lulus. |
| A2 | LULUS | Geometri final tetap 4:5 selebar sidebar. |
| A3 | LULUS | Mask final memakai alpha 0 di atas, bangunan bawah tetap jelas, dan tidak ada mask pada menu teks/profil. |
| A4 | LULUS | Selector rasio tetap tersembunyi dan rasio ekspor 4:5 tetap teruji. |
| A5 | LULUS | Simpan tetap terpisah dari proses crop. |
| A6 | LULUS | Preview dan bantuan final tetap 4:5 serta tajam. |
| A7 | LULUS | Tidak ada regression pada logo/icon atau upload existing. |
| A8 | LULUS | Tidak ada ruang dekorasi saat foto tidak tersedia atau gagal. |
| A9 | LULUS | Navigasi, Sistem Log, dan profil tetap dapat diakses di semua viewport yang diuji. |
| A10 | LULUS | Mask dan overlay tidak menangkap event; tema terang/gelap terbaca. |
| A11 | LULUS | Tidak ada source backend yang berubah. |
| A12 | DIPERBAIKI | Tes terakhir 13/13 lulus dan screenshot koreksi tersedia. |
| A13 | LULUS | Root hanya `fixed`/`isolate`; offset konten terbuka, tertutup, mobile, dan reopen seluruhnya sesuai tanpa ruang ganda. |

### Tes koreksi

Command:

`npm.cmd run test -- src/views/sekolah/components/widgets/Sidebar/__tests__/SidebarArea.spec.ts src/modules/Sekolah/PengaturanUmum/__tests__/PengaturanUmum.building.spec.ts src/components/Modal/__tests__/ImageCropModal.spec.ts`

Hasil aktual: **3 file tes lulus, 13 tes lulus, 0 gagal**.

Pemeriksaan format untuk file sidebar, DashboardArea, Pengaturan Umum, modal crop, dan tes terkait: **semua sesuai Prettier**.

### Browser koreksi

- 1440×900 terbuka: aside `fixed`, kanan x=260, panel konten x=260, offset 0, tanpa horizontal overflow.
- 1440×900 tertutup: panel konten x=0, tanpa horizontal overflow.
- 1440×900 dibuka kembali setelah transisi: panel konten x≈260, selisih terhadap aside <0,01 px.
- 390×844 mobile: sidebar overlay di x=0–260, panel konten tetap x=0, tanpa horizontal overflow.
- Foto: 259×323,75 px; mask terhitung pada properti standar dan WebKit.
- Submenu Pengaturan terbuka: awalan foto dan akhir permukaan menu menyatu, tanpa garis kotak yang terlihat pada screenshot.
- Bukti screenshot:
  - [Dashboard koreksi 1440×900](072-evidence/072-koreksi-sidebar-1440x900-light.png)
  - [Layout desktop tertutup](072-evidence/072-koreksi-layout-desktop-tertutup.png)
  - [Sidebar koreksi 1366×650](072-evidence/072-koreksi-sidebar-1366x650-short.png)
  - [Sidebar koreksi mobile](072-evidence/072-koreksi-sidebar-390x844-mobile.png)
  - [Sidebar koreksi tema gelap](072-evidence/072-koreksi-sidebar-1440x900-dark.png)
  - [Pengaturan Umum dengan submenu terbuka](072-evidence/072-koreksi-pengaturan-umum-1440x900.png)
  - [Sistem Log pada scroll bawah](072-evidence/072-koreksi-pengaturan-sistem-log-1366x650-short.png)
  - [Modal crop 4:5](072-evidence/072-koreksi-crop-modal-1440x900.png)

### Build koreksi

`npm.cmd --prefix Frontend run build`

Hasil aktual: **berhasil, 1/1 percobaan koreksi, target Frontend**. Warning `pattern1.png` dan ukuran chunk merupakan warning build existing. Setelah build hanya dokumen laporan yang diperbarui; source implementasi tidak berubah.

## Laporan revisi kontras submenu dan footer ringkas

### Perubahan revisi

- Setiap `.sidebar-sublink` sekarang memiliki latar tema transparan 88% pada kondisi normal dan backdrop blur lokal 8 px. Hover memakai latar 96%, sedangkan active memakai `--school-secondary-active` 94%.
- Warna normal/hover/active submenu diarahkan ke `--school-on-secondary`; outline fokus 2 px tetap memakai warna tersebut. Tidak ada `filter: blur()` pada tombol, teks, ikon, atau wrapper konten.
- Footer profil disederhanakan menjadi satu row dengan satu padding `8px 12px`, gap 10 px, avatar 28 px tanpa warna/shadow tambahan, dan `min-height: 56px`.
- Footer selebar sidebar memakai satu warna solid `var(--school-secondary-sidebar-end)`; row profil transparan tanpa kartu, gradasi, blur, shadow, atau border.
- Line-height kedua baris teks diringkas khusus menjadi 16 px dan 12 px agar footer mencapai target tanpa memotong atau mengecilkan teks utama.
- Tes sidebar memastikan row profil langsung berada di footer, tidak memakai kartu `rounded-xl`/shadow lama, dan root tetap `fixed`/`isolate`.

### Audit revisi 1/3

| ID | Status | Temuan dan bukti |
| --- | --- | --- |
| A1 | LULUS | Sumber foto dan reset tenant/URL tetap memakai store sekolah aktif. |
| A2 | LULUS | Foto tetap 259×323,75 px, rasio 4:5, dan berakhir tepat di batas atas footer. |
| A3 | LULUS | Mask foto dan pseudo-mask permukaan menu tetap terhitung; transisi atas tidak kembali bergaris. |
| A4 | LULUS | Crop 4:5 dan seluruh state drag/reset/resize tetap teruji. |
| A5 | LULUS | Draft, Simpan, cancel, dan gagal simpan tidak berubah. |
| A6 | LULUS | Preview 4:5, bantuan, dan dukungan foto lama tetap utuh. |
| A7 | LULUS | Logo/icon serta lifecycle upload tidak mengalami regresi. |
| A8 | LULUS | Error foto tetap menghapus dekorasi tanpa mengubah tinggi navigasi. |
| A9 | LULUS | Footer baru menambah tinggi navigasi dari 727 menjadi 775 px pada 1440×900. Sistem Log tetap dapat diklik/difokuskan. |
| A10 | LULUS | Mask, overlay, dan latar submenu tidak menangkap pointer; foto tetap dekoratif. |
| A11 | LULUS | Tidak ada perubahan backend, dependency, atau otorisasi. |
| A12 | DIPERBAIKI | Tes struktur footer dan bukti browser kontras ditambahkan; bukti fixture/API dibedakan. |
| A13 | LULUS | Aside tetap `fixed`, panel konten mulai x=260 saat terbuka dan x=0 saat tertutup/mobile. |
| A14 | DIPERBAIKI | Footer terukur 56 px, satu warna `rgb(11,70,114)`, row transparan, padding 8×12, avatar 28 px, tanpa shadow. |
| A15 | DIPERBAIKI | Submenu normal/hover/active memiliki latar tema dan blur 8 px; kontras terukur 9,69:1 / 9,67:1 / 8,53:1. |

### Audit revisi 2/3

| ID | Status | Temuan dan bukti |
| --- | --- | --- |
| A1 | LULUS | Pergantian URL dan sekolah tetap mereset foto/state dengan benar. |
| A2 | LULUS | `photo.bottom`, `main.bottom`, dan `footer.top` sama-sama 844 px. |
| A3 | LULUS | Foto masih terlihat samar di belakang submenu ber-blur; mask/gradasi tidak dihapus. |
| A4 | LULUS | Pergantian target crop tetap 4:5 → 1 → bebas → 4:5. |
| A5 | LULUS | Browser cancel crop tidak menyimpan dan tes lifecycle tetap lulus. |
| A6 | LULUS | Foto lama tetap didukung melalui `cover`; tidak ada perubahan file. |
| A7 | LULUS | Seluruh 7 tes Pengaturan Umum lulus. |
| A8 | LULUS | Navigasi tetap 775 px setelah foto dipaksa error. |
| A9 | LULUS | Viewport pendek: navigasi naik ke 525 px, Sistem Log terlihat, hit-test/klik/fokus berhasil, profil berakhir di y=650. |
| A10 | LULUS | Focus outline 2 px terlihat; dekorasi tetap noninteraktif pada tema gelap. |
| A11 | LULUS | Kontrak upload dan isolasi sekolah tidak berubah. |
| A12 | DIPERBAIKI | Bukti mencakup normal, hover, active, focus, foto error, viewport pendek/mobile, dan teks diperbesar. |
| A13 | LULUS | Toggle terbuka/tertutup/reopen tidak menimbulkan horizontal overflow. |
| A14 | LULUS | Teks diperbesar menjadi 14/11 px; footer tetap 56 px, row tidak overflow, dan profil tetap di viewport. |
| A15 | LULUS | Focus outline tidak terpotong; backdrop blur 8 px dan latar per baris tidak meninggalkan kotak setelah submenu ditutup. |

### Audit revisi 3/3

| ID | Status | Temuan dan bukti |
| --- | --- | --- |
| A1 | LULUS | Revisi final memakai sumber sekolah aktif dan tes final lulus. |
| A2 | LULUS | Geometri foto final tidak berubah dan tetap menempel pada footer baru. |
| A3 | LULUS | Screenshot terang/gelap dan submenu terbuka tetap tanpa batas horizontal. |
| A4 | LULUS | Crop bangunan final tetap 4:5 dengan ekspor canvas sesuai rasio. |
| A5 | LULUS | Simpan tetap manual dan terpisah dari crop. |
| A6 | LULUS | Preview dan bantuan tetap 4:5 serta tajam. |
| A7 | LULUS | Tidak ada regression logo/icon, ganti, atau hapus. |
| A8 | LULUS | Tidak ada ruang dekorasi saat foto tidak tersedia/error. |
| A9 | LULUS | Navigasi bertambah 48 px dan Sistem Log tetap dapat diakses di semua viewport uji. |
| A10 | LULUS | Dekorasi noninteraktif; teks, ikon, dan fokus tidak ikut blurred/masked. |
| A11 | LULUS | Tidak ada perubahan source backend. |
| A12 | DIPERBAIKI | 13/13 tes lulus; screenshot dan pengukuran browser final tersedia. |
| A13 | LULUS | Root fixed/isolate dan offset konten tetap tepat setelah perubahan footer. |
| A14 | LULUS | Footer final tepat 56 px, satu warna, tanpa kartu kedua, shadow, atau celah foto. |
| A15 | LULUS | Kontras final seluruh state di atas 4,5:1, foto masih tampak di belakang blur, dan mask tetap aktif. |

### Tes revisi

`npm.cmd run test -- src/views/sekolah/components/widgets/Sidebar/__tests__/SidebarArea.spec.ts src/modules/Sekolah/PengaturanUmum/__tests__/PengaturanUmum.building.spec.ts src/components/Modal/__tests__/ImageCropModal.spec.ts`

Hasil aktual: **3 file tes lulus, 13 tes lulus, 0 gagal**.

Prettier untuk sidebar, DashboardArea, Pengaturan Umum, modal crop, dan tes terkait: **semua sesuai**.

### Browser revisi

- Footer: tinggi 56 px, background rgb(11,70,114), baris transparan, padding 8×12 px, avatar 28×28 px, shadow avatar/row `none`.
- Foto: 259×323,75 px, dari y=520,25 sampai y=844; footer mulai y=844.
- Navigasi: 775 px pada 1440×900 dan 525 px pada 1366×650; tidak berubah sebelum/sesudah load atau error.
- Submenu di atas foto: blur 8 px dan background alpha 0,88/0,96/0,94.
- Kontras teks aktual: normal **9,69:1**, hover **9,67:1**, active **8,53:1**; seluruhnya di atas target 4,5:1.
- Focus Sistem Log: outline solid 2 px, offset 2 px.
- Teks footer diperbesar: row tetap muat, tinggi 56 px, dan tidak keluar viewport.
- Data API lokal saat audit memiliki foto `null`; fixture bangunan dari evidence lama diinjeksi hanya pada respons browser, tanpa menulis database, upload, atau pengaturan.
- Bukti screenshot:
  - [Sidebar dan footer 1440×900](072-evidence/072-submenu-footer-sidebar-1440x900-light.png)
  - [Submenu normal](072-evidence/072-submenu-footer-pengaturan-1440x900.png)
  - [Submenu hover Sistem Log](072-evidence/072-submenu-footer-pengaturan-hover-1440x900.png)
  - [Sistem Log viewport pendek](072-evidence/072-submenu-footer-sistem-log-1366x650-short.png)
  - [Sidebar mobile](072-evidence/072-submenu-footer-sidebar-390x844-mobile.png)
  - [Sidebar tema gelap](072-evidence/072-submenu-footer-sidebar-1440x900-dark.png)
  - [Layout desktop tertutup](072-evidence/072-submenu-footer-layout-tertutup.png)
  - [Modal crop 4:5](072-evidence/072-submenu-footer-crop-modal-1440x900.png)

### Build revisi

`npm.cmd --prefix Frontend run build`

Hasil aktual: **berhasil, 1/1 percobaan revisi, target Frontend**. Setelah build hanya dokumen laporan ini yang diperbarui; source implementasi tidak berubah.
