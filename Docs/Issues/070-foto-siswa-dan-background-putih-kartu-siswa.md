# Issue 070 - Pastikan foto siswa tampil dan background kartu dapat menjadi putih polos

## Status dan tujuan

- Status: `SELESAI - KODE, TES, TIGA AUDIT, DAN SATU BUILD FRONTEND LULUS`.
- Tanggal: 26 November 2026.
- Area: dashboard sekolah, Pengaturan Kartu Siswa dan Cetak Kartu Siswa.
- Terkait: issue 058, 061, 062, 063, dan 067. Pertahankan fungsi yang sudah dibuat melalui issue tersebut.
- Audit pelaksanaan: `3/3`.
- Percobaan build pelaksanaan: `1/1`.

Dokumen ini hanya instruksi pekerjaan. Penulisan issue tidak berarti kode sudah diperbaiki, diuji, atau dibangun.

Pengguna melihat pratinjau snapshot tiga kartu siswa dengan kotak foto berisi inisial `SD`. Pengguna mengharapkan foto masing-masing siswa tampil apabila memang ada foto. Pengguna juga meminta tombol untuk menghapus background depan di Pengaturan Kartu Siswa agar kartu dapat memakai dasar putih pada sisi depan dan belakang.

## Keputusan perilaku yang harus diikuti

1. Foto kartu berasal dari foto siswa yang sama dengan data Daftar Siswa, bukan foto contoh, foto siswa lain, atau gambar yang diunggah melalui pengaturan desain kartu.
2. Foto tersedia dan dapat dimuat: tampilkan foto pada kotak foto di pratinjau snapshot dan hasil cetak. Pertahankan rasio kotak foto dan pemotongan `object-cover` existing.
3. Foto memang tidak tersedia: tampilkan inisial siswa seperti perilaku existing. Ini kondisi normal dan tidak boleh menghalangi cetak.
4. URL foto tersedia tetapi file gagal dimuat: tampilkan pesan yang dapat ditindaklanjuti dan jangan menyatakan snapshot siap cetak. Gunakan alur error/retry existing; jangan diam-diam memperlakukan kegagalan sebagai siswa tanpa foto.
5. Background gambar depan maupun belakang dapat dihapus melalui kontrol pada aset masing-masing. Kontrol depan harus mudah dikenali sebagai **Hapus background depan**, dan kontrol belakang sebagai **Hapus background belakang**, termasuk nama aksesibel yang jelas.
6. Tanpa gambar background, dasar kartu pada kedua sisi adalah putih murni `#ffffff`, tanpa gradasi atau overlay berwarna. Ini berlaku pada editor, snapshot, dan hasil cetak, termasuk mode gelap dashboard.
7. Menghapus background depan hanya menghapus aset depan. Jika belakang masih memiliki gambar, hapus melalui kontrol belakang agar keduanya putih. Jangan menghapus aset belakang, logo, stempel, atau tanda tangan secara tersembunyi.
8. Menghapus background adalah perubahan draft. Pratinjau draft langsung berubah; perubahan permanen mengikuti tombol Simpan existing. Setelah berhasil disimpan dan dimuat ulang, sisi tersebut tetap putih. Batal/peringatan draft mengikuti mekanisme existing.
9. Teks pada dasar putih harus terbaca. Saat pengguna menghapus background suatu sisi, jika warna teks sisi tersebut tidak memenuhi kontras minimal 4,5:1 terhadap putih, ubah warna teks draft sisi itu menjadi warna gelap existing yang memenuhi kontras. Beri keterangan singkat bahwa warna teks disesuaikan. Pertahankan warna yang sudah memenuhi kontras dan posisi/ukuran blok. Kontrol warna existing tetap dapat digunakan.
10. Untuk data tersimpan lama tanpa background tetapi warna teksnya terang, tampilkan peringatan keterbacaan dan tindakan koreksi melalui editor; jangan mengubah data tersimpan hanya karena halaman dibuka. Default kartu baru tanpa background harus memakai warna teks gelap. Jangan membalik warna semua desain yang masih memakai gambar background.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, status Git, dan diff file terkait sebelum mengedit. Banyak perubahan lokal sudah ada, termasuk file belum terlacak. Pertahankan pekerjaan pengguna; jangan reset, clean, stash, restore massal, atau menimpa perubahan lain.
2. **Langsung kerjakan sampai selesai dan jangan terlalu banyak bertanya.** Keputusan rutin sudah dijelaskan di sini. Tidak perlu meminta izin mulai, melanjutkan audit, memperbaiki temuan, atau menjalankan tes lokal terarah.
3. Bertanya hanya untuk keputusan material tentang keamanan, kehilangan data, biaya, produksi, atau tindakan sulit dibalik yang belum diizinkan. Jika suatu bukti tidak tersedia, lanjutkan pekerjaan yang dapat dilakukan dan tulis batasan secara jujur.
4. Telusuri perilaku aktual sebelum mengedit. Reuse pemilik state aset, kontrak API, renderer kartu, dan lifecycle snapshot existing. Jika perilaku sudah benar, pertahankan dan buktikan; jangan membuat implementasi paralel.
5. **Sesudah implementasi awal, lakukan tepat TIGA putaran pengecekan terhadap seluruh acceptance criteria. Jika ada bagian belum dikerjakan atau salah pada putaran mana pun, langsung kerjakan dan verifikasi perbaikannya. Jangan berhenti pada daftar saran dan jangan menunggu perintah tambahan.**
6. Tiga putaran berarti tiga audit, bukan menjalankan seluruh tes tiga kali dan bukan tiga build. Gunakan hasil tes yang masih berlaku; ulangi hanya tes yang terpengaruh perubahan, kegagalan, atau temuan baru.
7. **Build hanya SATU percobaan TOTAL dan dilakukan di AKHIR**, setelah implementasi, tes terarah, pemeriksaan tipe tanpa emit, dan audit 1/3, 2/3, 3/3 selesai. Jalankan `npm.cmd run build` dari `D:\PROJECT\Selanga\Frontend`.
8. Build gagal tetap dihitung `1/1`. Jangan mengulang build. Perbaiki masalah dengan tes/pemeriksaan tanpa emit bila memungkinkan dan laporkan status sebenarnya. Jika ada perubahan kode setelah build, sebutkan bahwa revisi terakhir belum dibuktikan oleh build tersebut.
9. Jangan menjalankan build Backend, Mobile, APK, Windows, Docker, alias `build-only`, `vite build`, CI, atau build alternatif. Jangan memakai script `type-check` jika berisi `vue-tsc --build`; pilih pemeriksaan `--noEmit` sesuai konfigurasi repository. Tes backend terarah boleh dijalankan jika kode backend berubah.
10. Jangan commit, push, deploy, memicu CI, reset database, menjalankan seed penuh, atau mengubah data produksi. Jangan menambahkan dependency/schema/migrasi kecuali terbukti perlu; kontrak foto dan hapus aset sudah tersedia.
11. Catat hasil nyata dan temuan yang langsung diperbaiki pada tabel pelaksanaan. Jangan mengklaim verifikasi server nyata jika hanya memakai fixture/stub. Bukti tidak boleh berisi kredensial, QR nyata, atau data pribadi siswa nyata.

## Temuan awal: fakta dan dugaan harus dibedakan

| Area | Fakta dari source saat issue ditulis | Implikasi |
| --- | --- | --- |
| `KartuSiswaPreview.vue` | Memiliki `img` ketika `studentData.photoUrl` terisi; inisial dipakai bila kosong. | Kemampuan menampilkan foto sudah ada. Screenshot `SD` saja tidak membuktikan bug pengambilan foto; siswa contoh bisa memang tidak punya foto. |
| `CetakKartuSiswa.vue` | `toStudent()` memetakan `student.photo` melalui `resolveMediaUrl()`; snapshot menunggu gambar lewat `waitForImages()`. | Telusuri respons API, path, host media, dan readiness sebelum mengubah renderer. Penanganan gagal gambar juga sudah ada dan perlu diuji, bukan dibuat ulang. |
| `Backend/src/sekolah/siswa/siswa.service.ts` | Jalur data cetak sudah memilih dan meneruskan `photo`. Upload menyimpan path seperti `/public/sekolah/{sekolah_id}/siswa/{filename}`. | Verifikasi kontrak dan static serving; jangan menyimpulkan field foto belum dikirim tanpa reproduksi. |
| `KartuSiswaPreview.vue` | `defaultBackground()` mengembalikan gradasi gelap untuk depan dan gradasi terang untuk belakang. | Kelemahan yang terbukti: mengosongkan gambar tidak menghasilkan putih polos. |
| `KartuSiswaAssetField.vue` | Tombol `Hapus` sudah tersedia ketika `canRemove` benar. | Perjelas/benahi kontrol existing, jangan membuat tombol dengan state penghapusan kedua. |
| `PengaturanKartuSiswa.vue` | Sudah ada `removeFlags`, local files, remote previews, status error, dan effective asset per sisi. | Gunakan lifecycle draft/simpan/request existing dan pertahankan pemisahan kedua sisi. |

Temuan ini harus diperiksa ulang sebelum implementasi karena workspace memiliki perubahan lokal aktif.

## Peta file yang perlu dibaca

- `Frontend/src/modules/Sekolah/DaftarSiswa/components/KartuSiswaPreview.vue`: renderer bersama editor dan cetak, foto, dasar kartu, dan warna teks.
- `Frontend/src/modules/Sekolah/DaftarSiswa/components/PengaturanKartuSiswa.vue`: draft, hapus aset, simpan, reset, request, dan kontrol warna.
- `Frontend/src/modules/Sekolah/DaftarSiswa/components/KartuSiswaAssetField.vue`: kontrol upload/hapus/retry dan aksesibilitas.
- `Frontend/src/modules/Sekolah/DaftarSiswa/components/CetakKartuSiswa.vue`: API data cetak, URL foto, readiness, snapshot, dan iframe cetak.
- `Frontend/src/modules/Sekolah/DaftarSiswa/components/KartuSiswaPrintPages.vue`, `printKartuSiswa.ts`, `pengaturanKartuSiswa.ts`: penerusan data, layout/default, dan pembagian halaman.
- `Frontend/src/service/sekolah/siswa.ts`, `pengaturan_kartu_siswa.ts`: kontrak request dan persistensi penghapusan.
- `Backend/src/sekolah/siswa/siswa.service.ts`, `siswa.controller.ts`: pembacaan foto dan pembatasan sekolah/data cetak.
- `Backend/src/sekolah/pengaturan_kartu_siswa/`: penghapusan aset, validasi, default layout server, dan tesnya.
- `Frontend/src/modules/Sekolah/DaftarSiswa/__tests__/`: tes renderer, aset, editor, cetak, dan utilitas existing.

## Langkah pelaksanaan

### 1. Petakan dan reproduksi sebelum mengedit

1. Baca instruksi repository, `git status --short`, dan diff file sasaran. Catat baseline perubahan pengguna.
2. Petakan alur foto: data siswa tersimpan → endpoint data cetak → `photo` → `toStudent()` → `photoUrl` → print pages → renderer → iframe.
3. Gunakan siswa sintetis dengan foto valid dan siswa sintetis tanpa foto. Bandingkan field foto di Daftar Siswa dan respons data cetak untuk ID yang sama.
4. Untuk foto valid, periksa URL akhirnya, normalisasi host/path, status HTTP, dan apakah file dapat dibaca browser dalam sesi yang benar. Jika gagal, catat lapisan penyebabnya; jangan langsung menambahkan fallback yang menyembunyikan kegagalan.
5. Petakan alur background per sisi: server asset → preview → hapus draft → payload simpan → respons server → reload → snapshot/cetak. Periksa juga nilai default warna teks client/server.
6. Catat reproduksi: apa yang sudah benar, apa yang gagal, dan lapisan yang harus diperbaiki. Bila foto valid sudah tampil, cukup pertahankan perilaku dan tambah bukti regresi yang diperlukan.

### 2. Pastikan alur foto benar dari sumber sampai cetak

1. Perbaiki hanya akar masalah yang terbukti: misalnya field hilang, pemetaan salah, host/path media salah, atau lifecycle gambar. Gunakan helper media existing bila sesuai dan jangan mengubah URL aset lain tanpa tes regresi.
2. Jangan menyalin foto ke pengaturan kartu atau membuat endpoint foto baru bila jalur existing cukup. Pertahankan validasi identitas, izin, tenant sekolah, dan validasi jumlah/ID siswa pada snapshot.
3. Pastikan foto yang diteruskan selalu sesuai ID siswa meskipun urutan respons berbeda dari urutan pemilihan.
4. Foto kosong tetap menghasilkan inisial. URL berisi file rusak/404 memunculkan error dan menahan tombol cetak; retry harus dapat berhasil setelah penyebab diperbaiki.
5. Periksa readiness di snapshot dan iframe. Jangan menganggap `complete` saja membuktikan gambar berhasil; kegagalan decode/load, timeout, dan browser tanpa dukungan decode harus ditangani secara benar pada helper existing.
6. Pertahankan pembatalan/abaikan request lama, snapshot invalidation, dan pembersihan listener/object URL/iframe. Jangan menambahkan cache yang membuat foto siswa tertukar atau tetap memakai snapshot lama setelah dibuat ulang.

### 3. Buat hapus background menghasilkan putih yang terbaca

1. Gunakan tombol hapus aset existing; perjelas label/nama aksesibelnya per sisi. Tetap dapat dipakai bila aset tersimpan gagal dimuat, bukan hanya bila thumbnail berhasil tampil.
2. Pastikan hapus file lokal yang belum disimpan dan hapus aset server mengikuti state existing yang benar; cabut object URL lokal dan abaikan respons preview terlambat agar gambar tidak muncul kembali.
3. Ubah dasar tanpa gambar menjadi putih `#ffffff` pada renderer bersama untuk depan dan belakang. Hilangkan gradasi fallback. Jangan memakai CSS global yang memutihkan gambar background pilihan pengguna.
4. Sesuaikan default layout client/server bila warna teks default menjadi tidak terbaca. Gunakan aturan warna pada bagian keputusan perilaku; simpan penyesuaian warna bersama draft dan pertahankan kontrol warna existing.
5. Beri keterangan bahwa tanpa gambar kartu memakai dasar putih dan penghapusan permanen berlaku setelah Simpan. Pertahankan logo, QR, foto, stempel, tanda tangan, posisi, dan ukuran blok.
6. Verifikasi payload penghapusan per sisi melalui kontrak existing. Jika simpan gagal, jangan mengklaim berhasil atau menghapus state yang diperlukan untuk retry.
7. Simpan, reload, dan buat snapshot baru; buktikan sisi kosong tetap putih. Buktikan upload pengganti tetap bekerja setelah hapus.
8. Uji kedua sisi kosong, hanya depan kosong, hanya belakang kosong, dan kedua sisi memakai gambar. Setiap kontrol hanya memengaruhi sisi yang dimaksud.

### 4. Jalankan bukti minimum yang cukup sebelum build

Tambahkan/ubah tes perilaku pada suite existing; jangan membuat tes yang hanya menyalin implementasi atau menjalankan seluruh repository tanpa kebutuhan.

| Skenario | Bukti minimum |
| --- | --- |
| Foto valid dan foto kosong | Renderer menampilkan `img` untuk URL valid; siswa tanpa foto memakai inisial; data cetak meneruskan foto sesuai ID. |
| Foto gagal dimuat | Snapshot tidak siap cetak, pesan tampil, retry berhasil, dan iframe juga menunggu gambar. |
| Hapus background lokal/server | Tombol berfungsi per sisi, draft berubah, payload benar, simpan/reload mempertahankan penghapusan. |
| Background putih dan teks | Renderer kedua sisi tanpa gambar putih; warna default gelap; penghapusan menyesuaikan warna tak terbaca; warna yang sudah kontras dipertahankan. |
| Aset error/request terlambat | Aset tersimpan yang gagal tetap bisa dihapus; respons lama tidak memunculkan kembali background. |
| Regresi desain bergambar | Background pilihan pengguna, layout, foto, QR, logo, dan aset sisi lain tetap benar. |
| Browser | Data sintetis: editor → simpan/reload → snapshot → dokumen cetak. Periksa desktop dan layar kecil, nama tombol/fokus keyboard, serta mode gelap dashboard. |

Gunakan runner dan konfigurasi tes yang benar dari repository; periksa `package.json` terlebih dahulu. Jalankan pemeriksaan tipe tanpa emit bila tersedia. Jika server nyata atau browser cetak tidak tersedia, gunakan bukti lokal yang tersedia dan tandai dengan jelas bagian yang belum terbukti. Jangan mengubah data pribadi siswa nyata demi pengujian.

### 5. Audit tepat tiga putaran, langsung perbaiki kekurangan

1. **Audit 1/3 — kelengkapan:** periksa SEMUA acceptance criteria terhadap kode dan tes. Tutup setiap kekurangan yang dapat dikerjakan, lalu jalankan tes yang terpengaruh.
2. **Audit 2/3 — kegagalan dan persistensi:** periksa ulang SEMUA acceptance criteria, dengan fokus URL foto rusak, foto kosong, simpan gagal, reload, warna teks, request terlambat, dan batas tenant. Langsung perbaiki temuan dan buktikan.
3. **Audit 3/3 — hasil akhir:** periksa ulang SEMUA acceptance criteria serta temuan dua audit sebelumnya terhadap diff akhir, bukti browser, dan tes. Tutup pekerjaan yang masih tertinggal sebelum build. Jangan menganggap tabel centang sebagai pengganti bukti.

Catat temuan dan perbaikan setiap putaran. Gunakan hasil tes sebelumnya jika kode terkait tidak berubah. Tidak ada build pada ketiga putaran ini.

### 6. Build sekali di akhir dan laporkan

1. Setelah tiga audit dan seluruh perbaikan selesai, jalankan satu kali `npm.cmd run build` dari folder `Frontend`.
2. Catat perintah, exit code, dan warning relevan. Percobaan ini menghabiskan jatah `1/1` baik berhasil maupun gagal.
3. Jangan menjalankan build kedua. Bila gagal, telusuri/perbaiki secara terarah tanpa build ulang, lalu laporkan batas bukti revisi terakhir.
4. Isi tabel hasil di bawah dan beri ringkasan perubahan, tes, tiga audit, build, serta keterbatasan nyata. Tidak perlu meminta konfirmasi untuk mengerjakan kekurangan yang masih termasuk issue.

## Acceptance criteria

- [x] Penyebab kotak inisial telah dibedakan antara siswa memang tanpa foto dan kegagalan alur foto; ada bukti dengan fixture siswa berfoto.
- [x] Foto tersedia tampil untuk siswa yang benar di snapshot dan dokumen cetak; siswa tanpa foto tetap dapat dicetak dengan inisial.
- [x] Foto gagal dimuat menghasilkan error/retry dan tidak dianggap siap cetak; retry dapat pulih.
- [x] Kontrol hapus background depan dan belakang jelas, aksesibel, memakai mekanisme existing, dan tetap tersedia untuk aset tersimpan yang gagal dimuat.
- [x] Tanpa gambar, dasar depan dan belakang putih murni tanpa gradasi pada editor, snapshot, dan cetak, termasuk saat dashboard mode gelap.
- [x] Menghapus satu sisi tidak menghapus gambar sisi lain atau aset kartu lainnya; gambar pilihan pengguna tetap dapat digunakan.
- [x] Warna teks setelah penghapusan/default putih terbaca sesuai aturan di issue; data lama dengan kontras buruk diberi koreksi lewat editor tanpa simpan diam-diam.
- [x] Draft, batal, simpan gagal, simpan berhasil, reload, dan upload pengganti bekerja; penghapusan tidak dibatalkan respons lama.
- [x] Layout, jumlah kartu, ukuran A4, QR, logo, stempel, tanda tangan, izin, dan isolasi sekolah tidak mengalami regresi.
- [x] Tes terarah dan bukti visual yang relevan dicatat; batas fixture/stub/server nyata dijelaskan.
- [x] Audit 1/3, 2/3, dan 3/3 benar-benar dilakukan; temuan langsung diperbaiki dan diverifikasi.
- [x] Build dijalankan satu percobaan saja di akhir; hasil dan batas bukti sesudah perubahan lanjutan dilaporkan dengan jujur.

## Tabel hasil pelaksanaan — diisi AI pelaksana

| Bagian | Status | Bukti / temuan / perbaikan langsung |
| --- | --- | --- |
| Reproduksi dan akar masalah foto | Selesai | `print-data` backend sudah meneruskan `photo` dengan urutan ID dan filter `sekolah_id`. Ketidakkonsistenan nyata ada di frontend: Daftar Siswa memakai `VITE_API_URL` langsung, sedangkan cetak memakai `API_URL`. Keduanya sekarang memakai `resolveApiMediaUrl()`. Fixture dengan respons dibalik membuktikan foto tetap melekat ke ID siswa yang dipilih. |
| Foto snapshot dan cetak / gagal dan retry | Selesai | Renderer memakai `object-cover`; fixture siswa berfoto diverifikasi pada snapshot dan siswa tanpa foto memakai inisial. Foto/aset gagal decode memblokir `Cetak kartu A4`, menampilkan pesan spesifik, dan retry memulihkan snapshot. Alur iframe memakai readiness gambar yang sama dan diuji tidak membuka dokumen cetak saat gambar gagal. |
| Hapus background per sisi dan persistensi | Selesai | Tombol existing diberi teks dan nama aksesibel `Hapus background depan` / `Hapus background belakang`, tetap tersedia saat thumbnail error. Tes payload mencakup depan saja, belakang saja, dan kedua sisi; flag sisi lain tidak ikut terkirim. Simpan gagal mempertahankan draft, simpan/reload tetap kosong, upload pengganti membatalkan flag hapus, dan respons lama diabaikan. |
| Putih polos dan keterbacaan teks | Selesai | Fallback gradasi renderer dihapus; tanpa URL gambar, section kartu memakai inline `#ffffff`. Default depan dan belakang client/server menjadi `#0F2155`. Penghapusan background mengoreksi warna di bawah kontras 4,5:1 sesuai WCAG pada draft, sedangkan warna yang sudah memenuhi batas dipertahankan. Data lama tanpa background dan teks terang menampilkan peringatan serta tindakan koreksi tanpa autosave. |
| Tes terarah dan pemeriksaan tipe tanpa emit | Selesai dengan batas | `61/61` tes Vitest terarah lulus dan `25/25` tes Jest backend lulus. `vue-tsc --noEmit` untuk app/vitest dicoba, tetapi gagal karena error baseline di modul lain (deklarasi komponen, store, impor alias, dan pola mock). Output app tidak menunjuk file sumber Issue 070 yang berubah. |
| Browser desktop / layar kecil / dokumen cetak | Sebagian terbukti | DOM test mencakup snapshot, status readiness, iframe, label/fokus tombol, kedua sisi kartu, dan payload cetak. Tidak ada server nyata atau browser visual pada sesi ini, jadi screenshot desktop/mobile, dialog cetak nyata, dan HTTP media nyata belum diverifikasi. |
| Audit 1/3 | Selesai | Seluruh kriteria dipetakan. Temuan langsung diperbaiki: peringatan kontras palsu saat aset masih dimuat, error foto tertutup fallback generik, dan notifikasi draft tidak dibersihkan setelah simpan sukses. Tes terpengaruh lulus. |
| Audit 2/3 | Selesai | Fokus kegagalan/persistensi. Ditambahkan bukti hapus hanya belakang dan kedua sisi, simpan gagal tetap dapat retry, reload tidak memunculkan aset lama, upload pengganti, respons aset terlambat, serta batas tenant pada query foto. Seluruh tes terarah lulus. |
| Audit 3/3 | Selesai | Diff akhir diperiksa terhadap seluruh acceptance criteria, default client/server, aksesibilitas label, renderer bersama editor/snapshot/cetak, pemetaan foto berdasarkan ID, dan regresi A4/layout. Tidak ada kode tambahan yang diperlukan; tes final dan `git diff --check` lulus. |
| Build frontend 1/1 di akhir | Lulus - 1/1 | `npm.cmd run build` dari `Frontend`, exit code `0`, selesai dalam 1m 13s. Warning: referensi runtime `/images/pattern1.png`, peringatan baseline/browser data usang, macro compiler SFC, dan chunk lebih dari 1000 kB. Tidak ada build kedua. |
| Keterbatasan nyata dan pekerjaan tersisa | Selesai dengan batas | Tidak ada pekerjaan kode tersisa dalam cakupan issue. Verifikasi server/browser nyata tidak tersedia; bukti memakai fixture/stub dan jsdom. Pemeriksaan tipe global belum bersih karena error baseline di luar file Issue 070. |
