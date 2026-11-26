# Issue 062 - Tab Cetak Kartu Siswa massal di Daftar Siswa

## Status dan tujuan

- Status: `IMPLEMENTED - VERIFIKASI STUB; PEMINDAIAN QR FISIK BELUM TERSEDIA`.
- Tanggal: 26 November 2026.
- Area: dashboard web sekolah, submenu **Daftar Siswa**.
- Terkait: issue 058 (pengaturan/desain kartu) dan 061 (spacing editor).
- Dokumen ini adalah instruksi implementasi. Pembuatan issue ini tidak berarti fitur sudah dibuat atau diuji.

Pengguna meminta halaman/tab **Cetak Kartu Siswa** untuk mencetak kartu secara massal. Tab harus tampil dan dibuka seperti tab lain pada halaman yang sama. Komponen yang hanya dibuat tetapi tidak dapat dibuka melalui aplikasi tidak memenuhi permintaan.

Alur akhir: login sekolah → buka Daftar Siswa → buka Cetak Kartu Siswa → filter siswa → pilih siswa tertentu atau seluruh hasil filter → siapkan pratinjau memakai desain tersimpan dan data siswa nyata → cetak beberapa kartu sekaligus pada A4.

## Instruksi wajib untuk AI pelaksana

1. Baca issue sampai selesai, instruksi repository yang berlaku, status Git, dan diff file sasaran sebelum mengedit. Pertahankan perubahan lokal pengguna. Jangan reset, clean, stash, atau restore massal.
2. **Langsung kerjakan sampai selesai dan jangan terlalu banyak bertanya.** Gunakan keputusan operasional di bawah untuk detail rutin. Tidak perlu menanyakan izin mulai, melanjutkan langkah, menjalankan tes terarah, atau memperbaiki temuan dalam cakupan.
3. Bertanya hanya untuk keputusan material terkait keamanan, kehilangan data, biaya, produksi, atau tindakan yang sulit dibalik dan belum diizinkan. Jika verifikasi tertentu tidak tersedia, lanjutkan pekerjaan lain dan laporkan batasannya secara jujur.
4. Telusuri perilaku, kontrak data, dan invariant sebelum mengubah kode. Reuse pemilik perilaku yang sudah tepat. Jangan membuat editor kartu, sistem QR, auth, atau sistem navigasi kedua.
5. **Setelah implementasi awal, lakukan tepat TIGA putaran pengecekan seluruh issue. Jika menemukan kewajiban belum dikerjakan, bug, atau regresi, langsung implementasikan perbaikannya dan verifikasi.** Jangan hanya memberikan daftar saran atau meminta pengguna menyuruh lagi.
6. Tiga putaran adalah tiga audit atas hasil pekerjaan, bukan tiga build, bukan tiga implementasi ulang, dan bukan mengulang semua tes tanpa alasan. Ulangi tes hanya jika ada perubahan, kegagalan, atau risiko baru yang relevan.
7. **Build hanya SATU percobaan total, di AKHIR setelah implementasi, tes terarah, pemeriksaan tipe, dan audit 1/3, 2/3, 3/3 selesai.** Perintah: `npm.cmd run build`, working directory `D:\PROJECT\Selanga\Frontend`.
8. Build gagal tetap dihitung `1/1`. Jangan mencoba build kedua. Perbaikan setelah build boleh diverifikasi dengan tes/tipe tanpa build; laporkan bahwa revisi setelah build belum memiliki bukti build. Jangan mengklaim build lama membuktikan kode terbaru.
9. Jangan build Backend, Mobile/APK, Windows, Docker, atau menjalankan build melalui alias, IDE, sub-agent, maupun CI. Gunakan tes dan TypeScript tanpa emit untuk Backend bila disentuh. Jangan memakai `vue-tsc --build` sebagai pemeriksaan tipe; gunakan `--noEmit`.
10. Jangan commit, push, deploy, memicu CI, reset database, seed penuh, atau mengubah data produksi. Fitur ini tidak memerlukan perubahan skema database secara default.
11. Catat bukti nyata pada tabel pelaksanaan di akhir issue. Jangan menandai selesai penuh jika kewajiban atau bukti penting belum terpenuhi. Jangan memasukkan token QR siswa nyata, kredensial, atau data pribadi nyata ke log/screenshot dokumentasi.

## Keputusan cakupan dan default implementasi

Keputusan berikut menjadi acuan agar pelaksana dapat bekerja tanpa banyak pertanyaan. Ini default implementasi issue, bukan klaim bahwa pengguna sudah menentukan setiap rincian desain.

1. Tambahkan tab internal **Cetak Kartu Siswa** setelah **Pengaturan Kartu Siswa**. Pertahankan Data Siswa sebagai tab awal. Tidak membuat submenu sidebar baru, route paralel, atau fitur Mobile.
2. Ikuti tablist, ikon, warna tema sekolah, padding, panel, dark mode, fokus, dan perilaku keyboard yang sudah ada. Tiga tab tetap dapat dijangkau di layar kecil dengan pola scroll tab existing.
3. Fitur meliputi pencarian nama/NIS, filter kelas, pagination, checkbox siswa, pilih halaman ini, pilih seluruh hasil filter, hapus pilihan, penghitung pilihan, pratinjau, dan cetak massal.
4. Filter kelas: **Semua kelas**, kelas sekolah aktif, dan **Belum ada kelas**. Default pencarian kosong dan Semua kelas; tidak menambahkan filter status/tahun ajaran yang belum diminta. Data tetap mengikuti pembatasan siswa existing.
5. Kartu memakai pengaturan yang sudah tersimpan untuk sekolah aktif: sisi depan/belakang, komponen yang terlihat, posisi, warna, latar, logo, tanda tangan, stempel, dan teks. Draft editor yang belum disimpan tidak menjadi sumber cetak. Jika belum ada template, gunakan default resmi yang dikembalikan API pengaturan; jika API gagal, tampilkan error/retry dan jangan mencetak template buatan diam-diam.
6. Isi siswa menggunakan data nyata sesuai komponen template: nama, NIS, kelas, foto, tempat/tanggal lahir, alamat, dan QR. Tidak menambahkan NISN atau field baru tanpa kebutuhan. Data opsional kosong memakai `-` atau placeholder netral; jangan mencetak identitas/foto/data contoh editor pada kartu nyata.
7. Pilihan sisi: **Depan saja** (default) dan **Belakang saja**. Dengan dua pilihan ini, pengguna dapat mencetak kedua sisi dalam dua pekerjaan terpisah. Otomatisasi duplex, mirror, booklet, dan kalibrasi printer di luar cakupan. Jangan menjanjikan penyelarasan dua sisi otomatis.
8. Gunakan dialog cetak browser dengan layout A4 portrait. Browser dapat menyediakan Simpan sebagai PDF; tidak wajib membuat tombol ekspor PDF terpisah atau dependency baru.
9. Ukuran cetak ditetapkan 85,6 × 53,9 mm, mempertahankan rasio desain existing 648 × 408 dengan pembulatan fisik yang wajar. A4 memakai margin 10 mm, 2 kolom × 4 baris, gap 4 mm: maksimal 8 kartu per halaman. Kartu terakhir tidak perlu mengisi slot kosong dengan kartu duplikat.
10. Tampilkan petunjuk cetak ringkas: A4 portrait, skala 100%/actual size, matikan header/footer browser, dan aktifkan background graphics agar latar tercetak. Tidak perlu dialog konfirmasi tambahan sebelum setiap langkah rutin.
11. Tidak mencatat kartu sebagai 'sudah tercetak' hanya karena dialog dibuka atau `afterprint` terpanggil. Pembatalan dialog bukan kegagalan data dan tidak menghapus pilihan.

## Temuan source awal dan peta file

Verifikasi kembali saat mulai; path berikut adalah petunjuk source yang diperiksa saat menulis issue.

| Lokasi | Peran dan hal yang perlu diperhatikan |
| --- | --- |
| `Frontend/src/modules/Sekolah/DaftarSiswa/DaftarSiswa.vue` | Sudah memiliki `internalTabs`, union key `siswa/kartu`, navigasi keyboard, dan guard draft editor. Tambahkan key/panel cetak pada alur ini. Ada perubahan lokal issue 061; pertahankan. |
| `Frontend/src/views/sekolah/components/registry/tabComponents.ts` | Key `daftar_siswa` memuat DaftarSiswa.vue. Verifikasi dari dashboard nyata, bukan hanya mounting komponen cetak terpisah. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/components/PengaturanKartuSiswa.vue` | Load pengaturan, aset privat, preview, dan penjagaan draft existing. Pelajari tanpa menggandakan seluruh editor. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/components/KartuSiswaPreview.vue` | Renderer saat ini memakai `sampleStudent` dan placeholder foto. Perlu menerima data siswa nyata secara eksplisit dengan tetap mempertahankan contoh untuk editor. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/pengaturanKartuSiswa.ts` | Tipe, koordinat 648 × 408, komponen, dan default layout. Jadikan satu interpretasi untuk editor dan cetak. |
| `Frontend/src/service/sekolah/pengaturan_kartu_siswa.ts` | GET template dan GET aset terautentikasi sebagai Blob. Jangan mengganti aset privat menjadi URL publik. |
| `Frontend/src/service/sekolah/siswa.ts` | `getAll(search, limit, page)`, `getById`, `getQr`, dan `getOptions`. Saat ini getAll belum menerima filter kelas. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/components/SiswaQrModal.vue`, `Frontend/src/utils/qr-code.ts` | Alur penerbitan dan renderer QR yang harus digunakan kembali. |
| `Backend/src/sekolah/siswa/siswa.controller.ts`, `siswa.service.ts` | Listing tenant sekolah dan QR existing. Listing saat ini hanya search/page/limit, tidak memuat TTL/alamat/QR, urut created_at desc. Jangan mengasumsikan semua data cetak sudah ada. |
| `Backend/src/sekolah/siswa/pipes/siswa-find.pipe.ts` | Pembatasan detail siswa terhadap sesi. Semua jalur data baru tetap wajib tenant-scoped. |
| `Backend/src/sekolah/pengaturan_kartu_siswa/` | Kontrak template dan aset. Reuse tanpa mengubah kepemilikan atau akses aset. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/__tests__/` | Tes tab, editor, renderer, dan matematika layout existing. Tambahkan pengujian perilaku cetak dan regresi di area ini. |

## Invariant yang wajib dipertahankan

- Siswa, kelas, template, dan aset hanya milik sekolah dari sesi terautentikasi; ID/UUID dari klien bukan bukti kepemilikan.
- Jumlah kartu sama dengan jumlah ID siswa unik yang dipilih; tidak kehilangan halaman, menggandakan siswa, atau diam-diam melewatkan kegagalan.
- Pratinjau dan dokumen cetak menggunakan snapshot siswa, urutan, sisi, dan template yang sama. Jangan mengambil ulang data diam-diam di tengah pencetakan.
- QR memakai payload resmi `selanga:student:v1:<qr_token>`. Cetak ulang tidak mengganti token. Penerbitan pertama tetap aman terhadap request bersamaan seperti alur existing.
- Cetak tidak mengubah data akademik, template, atau status siswa. Penerbitan QR yang belum ada hanya melalui mekanisme existing.
- Tampilan cetak tidak membawa sidebar, tombol, label Data contoh, kontrol editor, outline drag, atau watermark contoh.
- Perpindahan tab/sekolah dan request terlambat tidak boleh mencampur data tenant atau membuat kartu lama siap dicetak.

## Langkah 1 - Telusuri alur dan tentukan kontrak minimum

1. Baca instruksi repository, issue 058/061 seperlunya, status Git, dan diff file sasaran.
2. Telusuri dashboard → submenu Daftar Siswa → registry → tab internal → komponen aktif. Catat integrasi yang diperlukan agar tab terlihat.
3. Telusuri response envelope API sekolah, pilihan kelas, daftar siswa, detail siswa, QR, template, sumber logo/foto, serta aset privat.
4. Tentukan sumber setiap field kartu. Gunakan nama field database/DTO yang benar; jangan mengasumsikan TTL atau foto sudah berupa URL siap pakai.
5. Pilih perluasan terkecil pada service siswa existing untuk filter kelas dan data cetak. Gunakan endpoint existing jika aman dan cukup; bila belum cukup, buat endpoint khusus data cetak dalam modul siswa yang sama. Hindari satu request detail/QR untuk semua siswa secara paralel tanpa batas.
6. Catat rencana file dan kontrak request/response singkat pada catatan pelaksanaan sebelum mengedit.

Hasil langkah: jalur UI, pemilik data, pembatasan tenant, dan kontrak pilihan/cetak jelas.

## Langkah 2 - Lengkapi data/filter dengan aman

1. Tambahkan filter kelas pada client dan Backend siswa sesuai kontrak repository. Terapkan kondisi filter yang sama pada daftar dan total hasil, serta alur pilih semua hasil.
2. Validasi page/limit sebagai integer positif dengan batas server yang wajar; validasi kelas milik sekolah sesi. Bedakan Semua kelas dari kelas null tanpa mengirim string ambigu sebagai ID.
3. Sediakan field kartu yang diperlukan melalui respons minimum. Jangan mengirim seluruh record siswa/keluarga, secret, atau token pada listing umum hanya untuk memudahkan cetak.
4. Jika menerima daftar ID untuk persiapan cetak, validasi integer positif, deduplikasi, batasi ukuran batch, dan pastikan SEMUA ID milik sekolah sesi. Request ID lintas tenant harus ditolak tanpa membocorkan detail. Untuk ID hilang/tidak lagi tersedia, hentikan persiapan dan minta refresh; jangan mencetak hasil parsial diam-diam.
5. Gunakan urutan stabil, misalnya nama lalu ID sebagai tie-breaker, untuk daftar cetak dan snapshot hasil. Hindari offset tanpa urutan deterministik. Jika mengambil semua halaman, lakukan bertahap dengan batas request, cek duplikat/jumlah, dan hentikan dengan pesan refresh bila hasil berubah sehingga kelengkapannya tidak dapat dipastikan.
6. Reuse logika QR existing termasuk conditional issuance. Jangan membuat QR dari NIS, ID, atau UUID siswa, dan jangan melakukan rotasi token saat cetak ulang.
7. Jangan menambahkan migrasi atau dependency apabila source existing cukup. Tangani kegagalan API secara jelas dan pertahankan kontrak Data Siswa existing.

Hasil langkah: filter konsisten, data kartu lengkap, pilihan massal mencakup lintas halaman, dan akses tenant teruji.

## Langkah 3 - Pasang tab dan alur pemilihan siswa

1. Tambahkan tab/panel cetak ke array dan tipe tab existing, termasuk keyboard ArrowLeft/ArrowRight/Home/End, aria-selected, aria-controls, dan fokus. Ikuti tampilan tab existing; jangan hardcode warna tema berbeda.
2. Tab terlihat untuk pengguna yang berhak membuka Daftar Siswa meskipun siswa kosong atau template gagal dimuat. Error data tampil di panel, tidak menyembunyikan tab.
3. Saat keluar dari editor yang memiliki draft, guard yang sama harus berlaku baik menuju Data Siswa maupun Cetak Kartu Siswa. Perbarui pesan yang saat ini menyebut Data Siswa secara khusus. Batal pada konfirmasi mempertahankan editor/draft.
4. Buat panel cetak dengan pencarian nama/NIS, filter kelas, tabel/daftar ringkas, pagination, checkbox, jumlah terpilih, pilihan sisi, dan aksi Siapkan Pratinjau/Cetak. Gunakan komponen repository yang sesuai.
5. Pilihan manual disimpan berdasarkan ID unik dan tetap terjaga ketika pagination berubah. Label **Pilih halaman ini** hanya memilih data halaman tersebut; label **Pilih seluruh hasil filter (N siswa)** mencakup SEMUA halaman hasil filter aktif. Sediakan Hapus pilihan.
6. Perubahan pencarian/filter kelas menghapus pilihan dan pratinjau lama; kembali ke halaman pertama. Beri informasi ringkas bahwa pilihan direset. Jangan menggabungkan ID dari filter sebelumnya secara tersembunyi.
7. Setelah pilih seluruh hasil, izinkan membatalkan centang siswa tertentu dan perbarui jumlah. Jangan menyebut 'semua hasil' jika implementasi hanya memilih halaman aktif.
8. Selama persiapan, tampilkan loading/progres yang sesuai dan cegah klik ganda. Cegah perubahan filter/pilihan ketika snapshot sedang disiapkan atau batalkan pekerjaan lama secara aman. Setelah pilihan/sisi berubah, bangun ulang atau invalidasi pratinjau sebelum cetak.
9. Sediakan state loading, error dengan retry, hasil kosong, dan belum ada pilihan. Aksi cetak dinonaktifkan sampai snapshot dan aset siap.

Hasil langkah: pengguna dapat membuka fitur dari aplikasi dan memilih siswa lintas halaman tanpa ambigu.

## Langkah 4 - Satukan renderer contoh dan data nyata

1. Perluas renderer existing atau ekstrak renderer murninya supaya editor dan cetak memakai layout yang sama. Pilih perubahan dengan kepemilikan jelas; jangan menyalin seluruh markup kartu ke komponen cetak.
2. Berikan data siswa nyata sebagai prop/tipe yang jelas. Editor boleh tetap memakai fixture contoh eksplisit. Mode cetak harus mewajibkan data nyata dan tidak melakukan fallback ke nama/foto/alamat contoh.
3. Render foto asli dengan rasio yang benar; placeholder netral hanya untuk siswa tanpa foto. Format tanggal Indonesia tanpa pergeseran tanggal akibat timezone. Tangani nama/alamat panjang tanpa keluar batas kartu.
4. Terapkan seluruh komponen visible, layout per sisi, teks, logo, latar, tanda tangan, dan stempel dari pengaturan tersimpan. Hindari HTML aktif; pertahankan sanitasi/render teks aman existing.
5. Muat aset privat lewat client terautentikasi menjadi Blob/object URL. Tunggu gambar, QR, dan font siap sebelum mencetak. File yang memang tidak diatur memakai fallback resmi; aset yang seharusnya ada tetapi gagal dimuat menyebabkan error/retry, bukan cetak kartu rusak diam-diam.
6. Reuse aset/template per snapshot, jangan download ulang latar/tanda tangan untuk tiap kartu. Batasi concurrency persiapan data/QR dan lepaskan object URL, iframe/window, listener, serta pekerjaan async saat selesai atau unmount.
7. QR tetap tajam, tidak melar/terpotong, memiliki quiet zone dan kontras yang benar. Verifikasi payload hasil render memakai decoder/alat yang tersedia atau scan pada data uji.

Hasil langkah: pratinjau kartu nyata sesuai template, editor contoh tetap bekerja, tidak ada kebocoran resource atau tenant.

## Langkah 5 - Pratinjau A4 dan cetak massal

1. Susun snapshot menjadi halaman berisi maksimal 8 kartu, 2 kolom × 4 baris, margin/gap dan ukuran fisik sesuai keputusan cakupan. Pratinjau dapat diskalakan responsif; ukuran fisik dokumen cetak tetap.
2. Render tiap halaman secara eksplisit; gunakan page break hanya antarhalaman dan larang kartu terbelah. Hindari halaman kosong tambahan pada akhir dokumen, khususnya saat jumlah tepat kelipatan 8.
3. Pastikan urutan siswa identik untuk cetak depan dan belakang. Tampilkan pilihan sisi dan jumlah siswa/halaman dengan jelas. Beri petunjuk bahwa penjajaran dua sisi manual bergantung printer.
4. Gunakan `window.print()` pada dokumen print yang terisolasi (misalnya iframe same-origin) dengan CSS dan font tersedia, atau pola existing yang setara. Jangan mengubah CSS global dashboard secara permanen. Jika memakai window baru, tangani popup diblokir dan jangan membuka window baru sesudah await tanpa menjaga user gesture.
5. Terapkan `@page` A4 portrait, ukuran mm, `break-inside: avoid`, warna cetak yang sesuai, dan hanya konten kartu pada dokumen cetak. Jangan mengandalkan CSS dashboard atau tema gelap layar untuk warna kartu.
6. Tunggu DOM/gambar/font siap, baru buka dialog cetak. Saat dibatalkan atau dicetak ulang, pilihan dan data tetap konsisten. Jangan menghapus dokumen/object URL sebelum browser selesai menggunakannya; cleanup aman saat setelah cetak atau saat panel ditutup.
7. Cetak satu kartu maupun ratusan kartu tetap memakai alur yang sama; jangan membatasi hasil ke perPage tabel. Bila resource/batch gagal, hentikan dan tampilkan retry; jangan diam-diam mencetak subset.

Hasil langkah: satu pekerjaan cetak dapat memuat seluruh siswa terpilih pada beberapa halaman A4.

## Langkah 6 - Tes dan bukti sebelum tiga audit

Jalankan tes terkecil yang membuktikan perilaku. Tidak perlu mengulang seluruh suite pada setiap audit.

1. Tes tab: tab cetak terdaftar pada DaftarSiswa aktif, dapat dibuka, keyboard/ARIA benar, dan guard draft editor berlaku saat menuju cetak.
2. Tes pemilihan: pilihan lintas pagination, pilih halaman vs seluruh hasil (gunakan fixture lebih dari satu halaman), pembatalan satu pilihan, deduplikasi, penghitung, reset saat filter berubah, hasil kosong, dan request terlambat.
3. Tes data/security bila Backend diubah: filter/total cocok, kelas dan siswa lintas tenant ditolak, input invalid ditolak, ID hilang tidak menghasilkan sukses parsial, serta QR ulang tidak merotasi token dan penerbitan serentak aman.
4. Tes renderer: identitas/foto nyata, optional field kosong tanpa data contoh, template per sisi, komponen tersembunyi, dan QR resmi. Pertahankan tes editor existing.
5. Tes paginasi cetak untuk 0, 1, 8, 9, dan 17 siswa: jumlah halaman 0, 1, 1, 2, dan 3; setiap siswa muncul tepat sekali per sisi; tidak ada halaman kosong tambahan atau kartu terpotong.
6. Tes lifecycle: cetak dicegah saat belum siap/error, gambar gagal memicu retry, klik ganda tidak membuat pekerjaan ganda, unmount/tenant berubah membatalkan hasil lama, dan object URL dibersihkan pada waktu aman.
7. Tes Frontend terarah: `npm.cmd run test -- src/modules/Sekolah/DaftarSiswa/__tests__` dari Frontend. Sesuaikan daftar file bila kontrak tes repository berubah.
8. Tipe Frontend tanpa build: `npx.cmd vue-tsc --noEmit -p tsconfig.app.json` dari Frontend. Backend bila disentuh: tes Jest file sasaran dengan `--runInBand`, lalu `npx.cmd tsc --noEmit --incremental false -p tsconfig.json` dari Backend. Periksa konfigurasi terbaru sebelum menjalankan.
9. Jika tipe global gagal karena masalah existing, pisahkan temuan lama dari perubahan issue dengan bukti file/diagnostik. Jangan menutupi error baru atau memperluas perbaikan ke seluruh repository tanpa kebutuhan.
10. Jalankan browser memakai dev server, bukan production build. Buktikan dashboard → Daftar Siswa → tab cetak, desktop sekitar 1440 px dan layar sempit sekitar 390 px, pilihan lintas halaman, pratinjau A4 multipage, serta kembali ke Data Siswa/editor.
11. Periksa output cetak dengan print preview atau PDF sementara dari browser: ukuran A4, ukuran kartu, background, font, foto, QR, break halaman, dan ketiadaan UI dashboard. PDF browser untuk pengujian bukan build aplikasi.
12. Gunakan data sintetis untuk screenshot. Bila API di-stub, labeli sebagai bukti UI stub; itu bukan bukti integrasi Backend/database nyata. Bila browser/scan/DB tidak tersedia, laporkan keterbatasan spesifik tanpa mengarang hasil.

## Langkah 7 - Audit wajib tepat tiga putaran

Untuk SETIAP putaran: baca ulang seluruh acceptance checklist → cocokkan dengan kode dan bukti → **langsung kerjakan kekurangan yang ditemukan** → jalankan verifikasi terarah untuk perbaikan → catat hasil. Setelah perbaikan, tutup temuan pada putaran itu sebelum beralih. Jangan menunggu pengguna memerintah ulang.

| Putaran | Fokus tambahan selain memeriksa seluruh checklist | Tindakan bila ada temuan |
| --- | --- | --- |
| Audit 1/3 | Kelengkapan alur UI, integrasi tab, konsistensi dengan editor, seluruh hasil filter benar-benar lintas halaman. | Implementasikan kewajiban yang tertinggal dan tes perilakunya. |
| Audit 2/3 | Batas tenant, validasi, QR, data kosong, race request, error aset, batch gagal, resource cleanup. | Perbaiki akar masalah pada pemilik logika dan jalankan tes relevan. |
| Audit 3/3 | Cocokkan diff akhir dengan seluruh checklist; buktikan hasil cetak, regresi Data Siswa/editor, bukti dan catatan akurat. | Selesaikan sisa temuan dan verifikasi tanpa build. Baru lanjut ke satu build akhir. |

Tidak perlu meminta AI lain, menambah sub-agent, atau mengulang seluruh pekerjaan untuk memenuhi tiga audit; AI pelaksana dapat melakukan tiga putaran sendiri.

## Acceptance checklist

- [x] Tiga tab Data Siswa, Pengaturan Kartu Siswa, Cetak Kartu Siswa tampil pada Daftar Siswa yang dibuka lewat dashboard.
- [x] Tab cetak konsisten secara visual, responsif, mendukung keyboard/ARIA, dan terlihat saat data kosong/error.
- [x] Guard draft editor bekerja untuk kedua tujuan tab; Data Siswa, CRUD, pagination, promosi, QR modal, dan pengaturan tetap bekerja.
- [x] Pencarian nama/NIS dan filter kelas bekerja; daftar, total, dan pilihan semua hasil memakai kondisi yang sama.
- [x] Pilih halaman dan pilih seluruh hasil berbeda secara jelas; pilihan lintas halaman, deselect, jumlah, dan reset filter benar.
- [x] Tidak ada ID duplikat, hasil terlewat, atau sukses parsial ketika persiapan gagal/data berubah.
- [x] Data nyata dan template tersimpan/default resmi digunakan; tidak ada identitas/foto contoh pada cetak.
- [x] Aset privat, logo/foto, QR, dan font siap sebelum dialog cetak; error dapat dipulihkan.
- [ ] QR resmi stabil saat cetak ulang dan dapat dibaca dari output uji. Payload stabil dan 17 gambar QR terverifikasi; decoder/scan fisik tidak tersedia.
- [x] Semua jalur data dan aset dibatasi sekolah sesi; input dan batch tervalidasi.
- [x] Pilihan depan/belakang bekerja, urutannya sama, dan batasan duplex manual dijelaskan.
- [x] A4 portrait 2 × 4, ukuran kartu 85,6 × 53,9 mm, gap 4 mm, margin 10 mm; tanpa kartu terpotong atau halaman akhir kosong.
- [x] Pratinjau dan cetak cocok; sidebar/kontrol editor/dashboard tidak tercetak.
- [x] Loading/error/empty/retry, klik ganda, stale request, cancel print, unmount, dan cleanup aman.
- [x] Tes terarah, tipe tanpa emit, bukti browser/output cetak, serta keterbatasan dicatat jujur.
- [x] Audit 1/3, 2/3, 3/3 selesai dan semua temuan yang dapat dikerjakan langsung diselesaikan.
- [x] Hanya SATU percobaan build Frontend, dilakukan paling akhir; tidak ada build Backend/Mobile/CI.

## Langkah 8 - Satu build akhir dan laporan

1. Setelah tiga audit selesai, periksa diff dan pastikan tidak ada pekerjaan implementasi yang sengaja ditunda.
2. Jalankan **sekali saja** `npm.cmd run build` dari Frontend. Catat hasil, warning relevan, dan apakah hasil tersebut mencakup revisi kode terakhir. Jangan jalankan build kedua, termasuk ketika percobaan pertama gagal.
3. Isi catatan pelaksanaan/checklist berdasarkan bukti aktual. Perubahan dokumentasi laporan setelah build diperbolehkan.
4. Laporan akhir ringkas: fitur/file utama, tes dan tipe, hasil tiga audit, hasil build 1/1, lokasi bukti, dan keterbatasan yang tersisa. Tidak perlu meminta konfirmasi untuk menutup langkah rutin yang sudah diizinkan.

## Catatan pelaksanaan - diisi AI pelaksana

| Item | Status awal | Temuan, tindakan, dan bukti aktual |
| --- | --- | --- |
| Penelusuran alur dan kontrak | Selesai sebelum edit | Jalur terkonfirmasi: registry dashboard `daftar_siswa` → `DaftarSiswa.vue` → tab/panel internal → `PengaturanKartuSiswa.vue`/renderer `KartuSiswaPreview.vue`. Kontrak minimum: `GET /siswa` menerima `kelas_id` numerik atau sentinel eksplisit `unassigned`; `POST /siswa/print-data` menerima maksimum 500 ID unik dan mengembalikan hanya identitas/kartu, kelas, TTL, alamat, foto, serta `qr_payload` resmi. Frontend menyimpan pilihan per ID, mengambil seluruh halaman filter secara bertahap saat "pilih semua", memuat template/aset privat sekali, dan membekukan snapshot siswa + sisi + template untuk pratinjau/cetak. ID hilang atau milik tenant lain menggagalkan seluruh persiapan. File utama yang direncanakan: service/controller/DTO siswa, service siswa Frontend, `DaftarSiswa.vue`, renderer kartu, helper paginasi cetak, komponen tab cetak, serta tes terarah. |
| Implementasi | Selesai | Tab ketiga ditambahkan ke `DaftarSiswa.vue`; panel `CetakKartuSiswa.vue` menangani pencarian/filter kelas/pagination/pemilihan lintas halaman, snapshot, error/retry, A4 preview, iframe print, object URL cleanup, dan stale request guard. `KartuSiswaPrintPages.vue` memakai renderer `KartuSiswaPreview.vue` yang sama dengan mode data nyata. Backend menambahkan filter `kelas_id` dan endpoint `POST /siswa/print-data`; QR tetap memakai token existing dengan conditional issuance. Detail file tercatat di bagian akhir. |
| Tes terarah | Lulus | Frontend: `npm.cmd run test -- src/modules/Sekolah/DaftarSiswa/__tests__` → 8 file/44 tes lulus. Backend: `npm.cmd test -- --runInBand src/sekolah/siswa/siswa.service.spec.ts src/sekolah/siswa/siswa.controller.spec.ts` → 2 suite/35 tes lulus. Mencakup tab/keyboard/guard, pilihan, filter, deduplikasi, missing ID, QR stabil, A4 pagination, renderer nyata, aset gagal, dan cleanup. |
| Pemeriksaan tipe tanpa emit | Gagal karena error existing | `npx.cmd vue-tsc --noEmit -p tsconfig.app.json` tidak menghasilkan error pada file Issue 062, tetapi gagal karena modul CKEditor, Logo, PPDB, LaporanUmum, service auth, store backup, dan Dashboard administrator. `npx.cmd tsc --noEmit --incremental false -p tsconfig.json` di Backend juga gagal hanya pada file existing di luar `src/sekolah/siswa/` (scratch seed, spec auth/sekolah/PPDB/activity-logger/SPP/waktu-kerja/update-profile, dan integration test). Jest TypeScript file sasaran lulus. |
| Browser dan output cetak | Berhasil dengan stub sintetis | Edge headless pada dashboard → Daftar Siswa → Cetak Kartu Siswa. 17 siswa menghasilkan 3 halaman; 8+8+1 kartu dan 17 QR. Desktop 1440 px dan mobile 390 px tanpa overflow dokumen; tab kecil memakai scroll. PDF output 3 halaman A4, MediaBox `594.96 × 841.92 pt`. Bukti di `062-evidence/`: 4 screenshot, `cetak-kartu-17-siswa-a4.pdf`, `browser-verification.json`, dan script `browser-smoke.mjs`. API/data adalah stub sintetis. |
| Audit 1/3 | Selesai | Fokus alur UI, tiga tab, keyboard, pemilihan halaman vs seluruh hasil, reset filter, dan guard. Ditambahkan regresi navigasi keyboard serta bukti browser bahwa aktif pada Data Siswa, pilihan lintas halaman berfungsi, dan seluruh 17 hasil filter dapat dipilih. |
| Audit 2/3 | Selesai | Fokus tenant, validasi, QR, race, aset, dan cleanup. Temuan: respons batch membawa field tidak terpakai, dan kegagalan satu aset paralel dapat meninggalkan object URL. Field dikurangi ke minimum kartu; worker sekarang menunggu seluruh hasil, lalu me-revoke URL yang sudah dibuat. Tes validasi batch, missing ID, QR conditional, filter kelas tenant, dan cleanup lulus. |
| Audit 3/3 | Selesai | Diff/checklist dicocokkan. Pratinjau dan dokumen cetak memakai snapshot yang sama; dokumen terisolasi tidak memuat sidebar/kontrol/data contoh. PDF 3 halaman tanpa halaman kosong; pengukuran CSS cocok 210 × 297 mm, padding 10 mm, gap 4 mm, kartu 85,6 × 53,9 mm. Kembali ke Data Siswa/editor berhasil. QR decoder browser tidak tersedia sehingga pemindaian QR tetap keterbatasan. |
| Build akhir 1/1 | Berhasil - 1/1 | `npm.cmd run build` dari `Frontend` berhasil, 8131 modul, selesai dalam 40,01 detik. Build mencakup revisi kode terakhir sebelum dokumentasi laporan ini. Warning: data Browserslist lama, dua referensi runtime `images/pattern1.png`, dua warning compiler `defineEmits`/`defineProps`, dan chunk `DashboardView`/vendor editor di atas 1000 kB. |
| Risiko/keterbatasan | Ada, tidak menghambat implementasi | (1) Browser memakai stub sintetis sehingga integrasi UI ke PostgreSQL/backend nyata belum dibuktikan end-to-end. (2) Pemindaian/decode QR fisik tidak tersedia; payload resmi, stabilitas token, jumlah QR, dan visual QR terverifikasi. (3) PDF diuji lewat Chromium print-to-PDF, bukan printer fisik; margin/printer driver dapat berbeda. (4) Type-check global Frontend/Backend masih gagal karena error existing di luar file Issue 062. |
| Follow-up bug review | Selesai | Dua regresi diperbaiki di `CetakKartuSiswa.vue`: (1) perubahan pencarian/filter langsung mengaktifkan `loading` dan `selectionLocked`, sehingga baris lama tidak dapat dicentang selama debounce/request baru; (2) logo kini memakai `getSchoolLogoUrl`, termasuk filename seed seperti `logo-seed.webp`. Regresi ditambahkan ke `CetakKartuSiswa.spec.ts`: filter mengunci tabel lama dan logo seed menghasilkan `${API_URL}/public/sekolah/logo/logo-seed.webp`. Seluruh direktori tes Daftar Siswa lulus 8 file/46 tes. Build tidak dijalankan ulang karena jatah build 1/1 sudah terpakai; revisi follow-up ini memiliki bukti tes/tipe tetapi belum memiliki bukti build baru. |
| Follow-up P2 - lebih dari 500 siswa | Selesai | Batas 500 kini hanya berlaku per request Backend, bukan per pekerjaan cetak. `loadKartuSiswaPrintDataInBatches` memecah pilihan unik menjadi batch maksimum 500 secara berurutan, menjaga urutan ID, dan membatalkan seluruh snapshot bila batch mana pun gagal. Batas pemilihan 500 pada "seluruh hasil filter" dihapus. Regresi 501 siswa membuktikan request 500 + 1, penggabungan lengkap, kegagalan batch kedua tanpa hasil parsial, dan pemilihan seluruh 501 hasil filter. Seluruh direktori tes Daftar Siswa lulus 8 file/49 tes. Build tetap tidak dijalankan ulang karena jatah build 1/1 sudah terpakai. |
