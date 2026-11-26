# Issue 068 - Pembayaran SPP langsung melalui NIS, pilihan tagihan, dan kwitansi

## Status dan tujuan

- Status: `IMPLEMENTED - KOREKSI REVIEW SELESAI; REVISI TERAKHIR BELUM DIBANGUN ULANG, VERIFIKASI BROWSER/DATABASE NYATA BELUM`.
- Tanggal: 26 November 2026.
- Area: dashboard sekolah, halaman Pembayaran SPP, API pembayaran, dan cetak kwitansi.
- Target utama: `Frontend/src/modules/Sekolah/PembayaranSPP`.
- Referensi desain: `D:\PROJECT\NODEJS\santrensmart\apps\Frontend\src\modules\Pesantren\TransaksiTabungan`.
- Dokumen ini adalah instruksi untuk AI pelaksana. Penulisan issue tidak berarti implementasi, tes, audit implementasi, atau build sudah dijalankan.

Pengguna menginginkan alur sederhana: **masukkan NIS → informasi siswa dan tagihan tampil → pilih tagihan → klik Bayar → kwitansi muncul**. Tidak menggunakan PIN. Pembayaran menjadi formulir langsung di halaman, bukan harus membuka modal transaksi terlebih dahulu.

## Keputusan produk yang sudah ditetapkan

1. Gunakan input NIS di bagian atas, dengan tombol Cari dan dukungan Enter. NIS diperlakukan sebagai string agar nol di depan tidak hilang.
2. Pencarian berdasarkan NIS lengkap pada sekolah aktif. Jangan mengganti dengan dropdown seluruh siswa, pencarian nama, atau pencocokan sebagian NIS.
3. Setelah ditemukan, tampilkan nama, NIS, kelas bila tersedia, dan tagihan SPP yang belum lunas.
4. Petugas memilih satu atau beberapa tagihan memakai checkbox. Sediakan Pilih Semua dan total pembayaran otomatis.
5. Klik **Bayar** langsung memproses tagihan terpilih. Tidak ada PIN, sesi teller baru, atau langkah konfirmasi tambahan yang tidak diminta.
6. Nominal mengikuti total tagihan terpilih: pembayaran lunas, uang pas, kembalian nol. Jangan mewajibkan input uang fisik, nama penyetor, atau metode pembayaran tambahan pada alur sederhana ini.
7. Untuk kompatibilitas payload existing, nama pembayar otomatis memakai nama siswa dan metode `cash`. Kwitansi menyebutnya sebagai nama siswa/pembayaran atas nama siswa; jangan mengklaim orang tua tertentu menyetor uang. Jika informasi ini ditampilkan, buat asumsi tunai terlihat jelas di ringkasan sebelum Bayar.
8. Setelah berhasil disimpan, tampilkan preview kwitansi dengan tombol Cetak dan Tutup. Menampilkan preview tidak perlu otomatis membuka dialog printer.
9. Siswa tetap terpilih setelah pembayaran. Daftar tagihan diperbarui; tagihan yang berhasil dilunasi hilang dari daftar belum lunas. Pilihan pembayaran dibersihkan.
10. Pertahankan tabel transaksi hari ini dan akses detail existing di bawah area formulir. Jadikan detail juga jalan untuk membuka/cetak ulang kwitansi agar kegagalan preview tidak mengharuskan pembayaran ulang.
11. Tampilan mengambil pola kartu dan dua kolom dari referensi: profil/ringkasan di kiri, pilihan tagihan dan Bayar di kanan; satu kolom di layar kecil. Tetap gunakan tema dan komponen Selanga.
12. Tidak menambah scan QR/RFID, pemilihan anak dari kartu wali, penarikan tabungan, cicilan, import saldo, buku tabungan, atau riwayat siswa baru. Hal-hal tersebut bukan cakupan issue ini.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, status Git, dan diff file sasaran sebelum mengedit. Banyak perubahan lokal pengguna sedang aktif. Pertahankan semuanya; jangan melakukan reset, clean, stash, atau restore massal.
2. **Langsung kerjakan hingga selesai. Jangan terlalu banyak bertanya.** Keputusan rutin sudah dijelaskan di issue ini; tidak perlu bertanya ulang tentang PIN, bentuk alur, mulai implementasi, atau melanjutkan perbaikan.
3. Bertanya hanya jika ada keputusan material tentang keamanan, kehilangan data, biaya, produksi, atau tindakan sulit dibalik yang belum diizinkan. Jika alat verifikasi tidak tersedia, lanjutkan pekerjaan lain dan laporkan batasannya.
4. Telusuri perilaku serta invariant sebelum mengedit. Reuse API pembayaran, perlindungan transaksi database, tema, modal, dan pola cetak existing yang cocok. Jangan menyalin seluruh modul tabungan atau membuat sistem pembayaran paralel.
5. Setelah implementasi awal, lakukan **tepat TIGA putaran pengecekan terhadap seluruh acceptance criteria**. Pada setiap putaran, jika masih ada pekerjaan wajib yang belum dilakukan atau salah, **langsung kerjakan dan verifikasi perbaikannya**, bukan sekadar menyarankan tindak lanjut.
6. Tiga audit bukan tiga kali implementasi, bukan tiga kali seluruh tes, dan bukan tiga build. Jalankan ulang tes hanya bila ada perubahan, kegagalan, atau risiko baru yang memerlukan pembuktian.
7. **Build hanya SATU percobaan TOTAL, di AKHIR**, setelah implementasi, tes terarah, pemeriksaan tipe tanpa emit, dan audit 1/3, 2/3, 3/3 selesai. Perintah build satu-satunya adalah `npm.cmd run build` dari `D:\PROJECT\Selanga\Frontend`.
8. Build gagal tetap dihitung `1/1`. Jangan mengulang build. Perbaiki jika memungkinkan dengan tes terarah dan pemeriksaan tanpa emit, lalu laporkan bila revisi terakhir belum memiliki bukti build.
9. Jangan menjalankan build Backend, Mobile, Docker, alias `build-only`, `vite build`, build melalui CI, atau perintah lain sebagai build tambahan. Backend diverifikasi dengan tes terarah dan TypeScript `--noEmit`. Jangan memakai `npm.cmd run type-check` frontend karena script existing menggunakan `vue-tsc --build`; gunakan `vue-tsc --noEmit -p tsconfig.app.json` setelah memeriksa konfigurasi aktual.
10. Jangan commit, push, deploy, memicu CI, reset database, atau mengubah data produksi. Tidak perlu dependency baru atau migrasi database untuk alur ini jika model existing sudah mencukupi.
11. Isi catatan pelaksanaan berdasarkan hasil nyata. Jangan mengklaim browser/API/database nyata sudah diuji jika hanya menggunakan mock. Gunakan data sintetis dalam bukti.

## Temuan awal dan kelemahan yang perlu ditangani

Temuan berdasarkan pembacaan source lokal. Verifikasi ulang sebelum mengedit karena workspace aktif.

| Area | Kondisi awal | Pekerjaan yang dibutuhkan |
| --- | --- | --- |
| `Frontend/src/modules/Sekolah/PembayaranSPP/PembayaranSPP.vue` | Halaman berpusat pada tabel transaksi hari ini dan tombol pembuka modal. | Tambahkan area kerja langsung berbasis NIS; pertahankan tabel di bawahnya. |
| `components/PembayaranSppFormModal.vue` | Mengambil opsi seluruh siswa, memilih siswa di dropdown, lalu mengisi data pembayaran manual. | Gantikan pemakaian alur modal pada halaman ini dengan alur sederhana. Periksa seluruh pemanggil sebelum menghapus file atau kode lama. |
| `components/DetailTransaksiFormModal.vue` | Menampilkan detail tersimpan, belum memiliki cetak kwitansi. | Reuse detail dan tambahkan jalur preview/cetak ulang tanpa membuat transaksi baru. |
| `Frontend/src/service/sekolah/pembayaran_spp.ts` | Sudah memiliki daftar hari ini, tagihan per ID siswa, pembayaran, dan detail per ID invoice. | Tambah pencarian NIS dan tipe respons yang diperlukan; pertahankan kompatibilitas pemanggil existing. |
| `Backend/src/sekolah/pembayaran_spp/pembayaran-spp.controller.ts` | Endpoint sudah memakai guard sekolah dan konteks sekolah dari sesi. | Tambah endpoint pencarian NIS dengan validasi; jangan menerima sekolah dari body sebagai sumber otoritas. |
| `Backend/src/sekolah/pembayaran_spp/pembayaran-spp.service.ts` | Pembayaran memakai `$transaction`, batas sekolah/siswa, full payment, dan conditional update untuk konflik. | Pertahankan perlindungan existing; tambah hasil yang cukup untuk kwitansi langsung dari transaksi tersimpan. |
| Respons `payment()` | Mengembalikan nomor invoice dan jumlah, tetapi belum ID invoice. | Kembalikan ID invoice atau snapshot kwitansi tersimpan agar frontend tidak menebak transaksi terakhir. |
| `Backend/prisma/schema.prisma`, model `Siswa` | NIS nullable dan tidak terlihat memiliki unique constraint per sekolah. | Tangani NIS ganda secara eksplisit. Jangan mengambil siswa pertama secara diam-diam atau langsung menambah constraint pada data existing. |
| Detail transaksi | Tidak semua data identitas sekolah untuk kwitansi tersedia pada respons detail saat ini. | Telusuri sumber identitas sekolah existing; gunakan data terotorisasi, jangan hardcode sekolah atau mengambil dari tab sebelumnya. |
| Refresh setelah pembayaran | Pada alur baru, pembayaran sukses, refresh, dan preview adalah tahap berbeda. | Kegagalan refresh/cetak tidak boleh dilaporkan sebagai pembayaran gagal atau menyebabkan submit ulang. |

Referensi tambahan: `Backend/src/sekolah/pembayaran_spp/dto/create.dto.ts`, `pipes/validate-payment-spp.pipe.ts`, tes service/controller existing, dan pola cetak di modul Selanga lainnya. Tidak perlu mengubah service siswa yang sedang memiliki perubahan pengguna jika endpoint milik pembayaran SPP sudah cukup.

## Langkah implementasi

### 1. Petakan dan catat kontrak existing

1. Periksa `git status --short` dan diff file yang hendak disentuh.
2. Baca halaman, modal pembayaran, modal detail, service frontend, controller, service backend, DTO, pipe, dan model invoice/tagihan/payment.
3. Periksa bentuk envelope respons API dan interceptor frontend. Pastikan tidak salah memakai `response.data` versus `response.data.data`.
4. Telusuri sumber nama/alamat sekolah dan nama penerima dari record/sesi existing. Catat perilaku pegawai dan admin pada pipe penerima pembayaran; jangan mengubah model atribusi penerima tanpa kebutuhan yang terbukti.
5. Telusuri mekanisme print existing dan konfigurasi tes aktual. Pilih satu implementasi cetak yang sesuai, tanpa dependency baru.

### 2. Sediakan lookup NIS yang tepat dan aman

1. Tambah endpoint pada modul pembayaran SPP, misalnya `GET /sekolah/:sekolah_uuid/pembayaran-spp/siswa?nis=00123`. Gunakan guard dan konteks sekolah existing.
2. Trim spasi tepi, tolak input kosong, pertahankan string dan nol di depan. Cari NIS lengkap menggunakan equality, bukan `contains`.
3. Batasi query pada sekolah aktif. Jangan membocorkan siswa sekolah lain lewat pesan error atau hasil lookup.
4. Ambil maksimal dua kandidat untuk mendeteksi duplikasi. Nol hasil → pesan siswa tidak ditemukan; satu hasil → lanjut; lebih dari satu → konflik NIS ganda, jangan izinkan pembayaran sampai data diperbaiki.
5. Kembalikan hanya profil yang diperlukan: ID siswa, nama, NIS, kelas bila ada. Gunakan mekanisme tagihan existing untuk daftar belum lunas atau gabungkan hasil secara jelas dalam endpoint ini; hindari dua sumber perhitungan tagihan.
6. Tambahkan method dan tipe frontend agar pemanggilan lookup jelas. Jangan memuat semua siswa ke browser untuk mencari NIS.

### 3. Bangun formulir langsung di halaman

1. Render judul, petunjuk singkat, input NIS berlabel, dan tombol Cari. Enter mengirim form pencarian yang sama; cegah submit HTML yang memuat ulang halaman.
2. Sebelum pencarian, tampilkan petunjuk memasukkan NIS. Saat loading, tampilkan indikator. Saat gagal, tampilkan error yang dapat ditindaklanjuti.
3. Saat mulai lookup baru, invalidasi siswa/tagihan/pilihan lama untuk pembayaran. Jangan biarkan petugas membayar siswa lama saat hasil NIS baru belum selesai atau gagal.
4. Abaikan respons lookup/tagihan yang terlambat setelah pencarian baru, pergantian sekolah, atau unmount. Gunakan pembatalan atau versi request sesuai pola existing.
5. Setelah ditemukan, tampilkan profil dan checklist tagihan dengan bulan, tahun, nominal, dan total pilihan. Urutkan periode secara kronologis berdasarkan data periode, bukan asumsi ID selalu urutan bulan.
6. Jika tidak ada tagihan, tampilkan pesan tidak ada tagihan belum lunas dan nonaktifkan Bayar. Jangan menyatakan siswa bebas seluruh kewajiban masa depan.
7. Checkbox, Pilih Semua, Cari, dan Bayar harus dapat digunakan dengan keyboard, memiliki label/fokus yang terlihat, dan tetap terbaca pada layar kecil.
8. Bayar nonaktif jika belum ada siswa, belum ada pilihan, data sedang dimuat, total tidak valid, atau pembayaran sedang diproses. Tampilkan total dan metode tunai sebelum petugas menekan Bayar.

### 4. Hubungkan pembayaran tanpa PIN

1. Saat Bayar ditekan, tangkap snapshot siswa dan ID tagihan terpilih. Gunakan satu guard submit di handler selain atribut disabled agar klik/Enter cepat tidak membuat request ganda.
2. Kirim payload existing: `siswa_id`, `spp_siswa_ids`, `amount_paid` sebesar total pilihan, `payer_name` nama siswa, dan `payment_method: 'cash'`.
3. Kunci perpindahan siswa dan pilihan selama request pembayaran agar hasil transaksi tidak tertempel pada siswa berbeda.
4. Backend tetap menghitung ulang nominal dari database. Jangan mempercayai total frontend. Jika nilai berubah atau tagihan sudah lunas, tolak secara aman dan minta daftar dimuat ulang.
5. Pertahankan `$transaction`, validasi kepemilikan sekolah/siswa, conditional update, serta rollback ketika salah satu tagihan gagal. Tolak daftar ID kosong/duplikat, nominal tidak valid, dan tagihan yang tidak dapat dibayar. Jangan melemahkan API existing yang mungkin masih digunakan pemanggil lain.
6. Setelah commit berhasil, anggap pembayaran sukses. Simpan identitas invoice hasil API, kosongkan pilihan, lalu refresh tagihan dan tabel hari ini. Siswa tetap tampil.
7. Pisahkan error pembayaran dari error refresh/preview. Jika pembayaran berhasil tetapi tagihan gagal dimuat ulang, tampilkan status sukses dan peringatan refresh; tahan Bayar sampai tagihan terbaru berhasil dimuat. Sediakan retry refresh, bukan retry pembayaran.
8. Bila koneksi terputus dan hasil commit belum diketahui, jangan otomatis mengulang POST. Tampilkan pesan status belum dapat dipastikan dan arahkan pemeriksaan transaksi hari ini sebelum mencoba lagi. Pertahankan perlindungan server terhadap pembayaran tagihan yang sama dari dua petugas.

### 5. Tampilkan dan cetak kwitansi tersimpan

1. Respons pembayaran menyertakan ID invoice atau snapshot otoritatif yang cukup. Jangan mencari invoice dengan mengambil baris pertama tabel, pencocokan nama, atau nomor acak dari frontend.
2. Gunakan detail transaksi tersimpan untuk preview dan cetak ulang. Detail hanya boleh diakses dalam sekolah aktif; ID invoice sekolah lain harus ditolak tanpa membocorkan datanya.
3. Kwitansi memuat judul, nama sekolah, alamat bila tersedia, nomor transaksi, tanggal/waktu pembayaran, nama/NIS siswa, kelas bila tersedia, rincian bulan/tahun dan nominal masing-masing, total pembayaran, metode tunai, serta nama penerima sesuai record existing.
4. Pastikan satu invoice beberapa bulan tampil satu kali dengan rincian masing-masing. Jangan menghitung total dengan menjumlah `amount_paid` per bulan secara keliru: model existing menyimpan uang diterima/kembalian pada payment pertama.
5. Preview otomatis terbuka setelah sukses; tombol Cetak membuka dialog cetak browser. Tutup preview tidak menghapus transaksi atau menghilangkan siswa terpilih.
6. Gunakan renderer bersama untuk preview setelah pembayaran dan cetak ulang dari transaksi hari ini. Hindari duplikasi template/perhitungan kwitansi.
7. Cetak hanya area kwitansi, tanpa sidebar, tombol, backdrop, atau halaman dashboard. Ikuti pola print existing; bila belum tersedia, gunakan area/iframe cetak terisolasi dengan ukuran A4 portrait dan margin wajar. Jangan meminta pilihan ukuran printer baru pada pengguna.
8. Render nama/catatan sebagai teks aman. Jangan menyisipkan data API mentah ke `innerHTML`/dokumen cetak tanpa escaping. Bersihkan iframe, listener, dan resource ketika selesai/unmount.
9. Gagal menyiapkan kwitansi harus menawarkan muat ulang detail/cetak ulang invoice yang sama. Jangan memanggil endpoint pembayaran dari tombol Cetak atau retry kwitansi.

### 6. Rapikan integrasi dan regresi

1. Pertahankan pencarian tabel transaksi hari ini dan detail existing. Reuse jalur detail untuk cetak ulang.
2. Cari seluruh pemanggil modal lama; hapus pemakaian/import mati pada halaman ini. Hapus file hanya jika benar-benar tidak digunakan, tanpa menimpa perubahan pengguna.
3. Pastikan loading dan error tidak tertinggal setelah request gagal. Pindah sekolah/unmount tidak boleh menampilkan profil atau kwitansi sekolah lama.
4. Jangan menambah tab/submenu, migrasi, seed, akses baru, atau service generik yang tidak diperlukan.

## Tes dan acceptance criteria

Gunakan data sintetis. Tambahkan tes perilaku yang membuktikan integrasi, bukan sekadar mengecek ada teks pada source. Prioritaskan suite pembayaran existing dan tes komponen baru.

- [x] Input NIS + Enter dan tombol Cari memanggil lookup yang sama; `00123` tetap `00123`.
- [x] Lookup tepat membatasi sekolah, menolak kosong, tidak ditemukan, dan NIS ganda; tidak memilih hasil sebagian atau siswa pertama.
- [x] Profil dan tagihan siswa yang benar tampil; data hasil lookup lama tidak menimpa hasil baru.
- [x] Gagal lookup baru membuat pembayaran terhadap siswa lama tidak tersedia.
- [x] Pilih satu/beberapa/semua tagihan menghasilkan total benar; tidak ada tagihan berarti Bayar nonaktif.
- [x] Klik Bayar mengirim payload uang pas yang benar, tanpa PIN/modal input transaksi tambahan.
- [x] Klik/Enter berulang saat proses menghasilkan satu request; siswa/pilihan terkunci selama proses.
- [x] Server menolak tagihan sekolah/siswa lain, ID ganda/kosong, nominal tidak valid, nominal yang berubah, dan tagihan lunas; konflik conditional update membatalkan seluruh transaksi.
- [ ] Dua pembayaran atas tagihan yang sama tidak menghasilkan dua pencatatan sukses. Mock unit saja tidak membuktikan rollback/konkurensi database; jalankan tes integrasi database test bila tersedia atau tulis batas bukti secara eksplisit.
- [x] Sukses mempertahankan siswa, membersihkan pilihan, memperbarui tagihan/tabel, dan membuka kwitansi invoice yang tepat.
- [x] Pembayaran sukses lalu refresh/detail gagal tidak menampilkan pembayaran gagal, tidak mengulang POST, dan memiliki jalur pemulihan.
- [x] Gangguan jaringan dengan status commit belum pasti tidak menyebabkan retry pembayaran otomatis.
- [x] Kwitansi beberapa bulan memiliki nomor, identitas, periode, total, waktu, dan penerima yang sesuai record; dapat dicetak ulang tanpa POST pembayaran.
- [x] Invoice sekolah lain tidak dapat dibaca/cetak melalui ID langsung.
- [x] Nama berkarakter HTML tampil sebagai teks; hasil cetak hanya kwitansi, tanpa dashboard atau tombol.
- [ ] Verifikasi desktop dan layar kecil, keyboard, loading/error/kosong, preview, dan print preview. Jika browser tidak tersedia, nyatakan keterbatasan; jangan mengklaim uji visual selesai dari stub komponen.
- [x] Tabel transaksi hari ini, pencarian, dan detail tetap berfungsi; tidak ada fitur tambahan di luar cakupan.
- [x] Audit 1/3, 2/3, 3/3 selesai dengan temuan ditindaklanjuti; build hanya satu percobaan total setelah audit.

## Urutan verifikasi dan batas build

1. Periksa script dan konfigurasi tes yang tersedia sebelum memilih command. Gunakan executable lokal agar tidak tanpa sengaja mengunduh paket lewat `npx`.
2. Jalankan tes frontend terarah untuk PembayaranSPP, preview/cetak, dan error/race pembayaran. Jika Vitest belum terpasang pada lingkungan aktual, jangan mengarang hasil atau menjalankan instalasi sembarangan; gunakan konfigurasi/pola repository dan laporkan kendala.
3. Jalankan Jest terarah backend untuk service/controller/DTO/pipe pembayaran yang berubah. Pertahankan tes full payment dan konflik existing. Jalankan integrasi hanya pada database test terisolasi yang tersedia.
4. Jalankan pemeriksaan tipe tanpa emit frontend/backend dengan konfigurasi yang sesuai. Pisahkan error existing dari error baru; jangan memperluas pekerjaan untuk membenahi seluruh repository.
5. Lakukan tiga audit di bawah, perbaiki temuan langsung, dan jalankan ulang hanya tes terkait perubahan baru.
6. Setelah ketiga audit selesai, jalankan **sekali saja** `npm.cmd run build` dari `Frontend`. Catat command, exit code, dan warning material. Jangan menjalankan command build lain untuk backend atau mengulang frontend.
7. Setelah build, hanya lengkapi dokumentasi jika semuanya lulus. Jika harus memperbaiki kode karena build gagal, gunakan tes/type check tanpa emit dan catat revisi belum dibangun ulang sesuai batas satu percobaan.

## Prosedur tiga putaran pengecekan

Pada **setiap** putaran, baca kembali seluruh checklist, cocokkan dengan implementasi dan bukti tes. Fokus tambahan tiap putaran:

1. **Audit 1/3 — kelengkapan alur:** buktikan NIS → profil/tagihan → pilihan → Bayar → kwitansi. Cari bagian wajib yang belum tersambung. Langsung implementasikan yang tertinggal.
2. **Audit 2/3 — kegagalan dan integritas:** cek batas sekolah, NIS ganda/nol depan, request terlambat, klik ganda, konkurensi, status commit belum pasti, refresh/cetak gagal, dan cetak ulang. Langsung perbaiki temuan.
3. **Audit 3/3 — hasil akhir:** periksa ulang semua acceptance criteria, diff, regresi tabel/detail, keyboard/responsivitas, kesesuaian kwitansi, serta penutupan temuan audit 1 dan 2. Langsung selesaikan kekurangan; jangan berhenti dengan daftar pekerjaan yang masih dapat dikerjakan.

Audit boleh menemukan keterbatasan lingkungan yang tidak dapat diselesaikan tanpa akses tambahan. Catat secara jujur; tiga putaran bukan alasan mengklaim semua lulus. Jangan menjalankan build di dalam audit.

## Catatan pelaksanaan — diisi AI pelaksana

| Tahap | Status | Bukti, temuan, dan tindakan |
| --- | --- | --- |
| Pemetaan kontrak dan perubahan lokal | Selesai | File sasaran bersih sebelum edit. Kontrak API, envelope `{ message, data }`, `$transaction`, conditional update, sesi sekolah, detail, dan pola print dipetakan. Modal lama dicari pemanggilnya lalu dihapus. |
| Lookup NIS dan batas sekolah | Selesai | `GET /pembayaran-spp/siswa?nis=...` memakai `sekolah_id` sesi, trim, equality string, `take: 2`, error kosong/tidak ditemukan/NIS ganda. Hasil lookup mengembalikan profil, kelas, dan tagihan belum lunas terurut periode. |
| Form langsung dan pembayaran | Selesai | Halaman memakai input NIS + Enter/Cari, checkbox/Pilih Semua, total otomatis, payload tunai uang pas, guard submit, pembatalan lookup lama, dan penguncian selama proses. Alur baru mengirim `exact_cash_payment: true`; backend menolak perubahan nominal untuk mode ini, sementara pemanggil lama tetap dapat memakai uang fisik dan kembalian. Respons pembayaran diabaikan jika UUID atau generasi konteks sekolah berubah. |
| Kwitansi dan cetak ulang | Selesai | Respons pembayaran mengembalikan `invoice_id`; detail dibatasi sekolah serta memuat sekolah, alamat, kelas, periode, penerima, dan total. Preview memakai renderer bersama; iframe cetak hanya menerima node kwitansi dan menunggu stylesheet/font. Job cetak mengembalikan `cleanup` sebelum persiapan selesai sehingga modal dapat membatalkannya saat ditutup. Detail transaksi membuka kwitansi tersimpan tanpa POST. |
| Tes frontend/backend terarah | Selesai | Frontend: `vitest run src/modules/Sekolah/PembayaranSPP` → 5 file, 12 tes lulus. Backend: `npm test -- --runInBand src/sekolah/pembayaran_spp` → 3 suite, 25 tes lulus. |
| Pemeriksaan tipe tanpa emit | Selesai dengan error existing | Frontend `vue-tsc --noEmit -p tsconfig.app.json` dan backend `tsc --noEmit -p tsconfig.json` dijalankan. Keduanya masih gagal karena error lama di luar modul ini; tidak ada error pada `PembayaranSPP`, `pembayaran_spp`, atau utilitas kwitansi baru. |
| Tes koreksi review | Selesai | Frontend terbaru: 5 file, 15 tes lulus. Backend terbaru: 3 suite, 26 tes lulus. Cakupan baru: tarif turun pada mode uang pas, respons pembayaran setelah sekolah berganti, dan cleanup iframe selama persiapan cetak. |
| Tes audit lanjutan | Selesai | Frontend terbaru: 5 file, 17 tes lulus. Dua regresi baru membuktikan tabel sekolah lama tetap kosong saat request sekolah baru gagal, dan respons pembayaran setelah unmount tidak memicu lookup atau refresh tambahan. |
| Verifikasi browser/print | Belum | Komponen, event, HTML-safe render, dan isi iframe diuji di jsdom dengan data sintetis. Dialog printer, print preview nyata, API nyata, dan database nyata tidak dijalankan. |
| Audit 1/3 | Selesai | Alur NIS → profil/tagihan → pilihan → Bayar → kwitansi diperiksa. Temuan: modal transaksi lama tidak lagi punya pemanggil; file dihapus agar tidak tersisa alur paralel. |
| Audit 2/3 | Selesai | Temuan: status commit tak pasti hilang setelah refresh, dan iframe dapat mencetak sebelum stylesheet siap. Status tak pasti kini dipertahankan; cetak menunggu stylesheet/font, memakai base URL benar, dan mencegah tombol cetak ganda. Tes race, POST ganda, refresh gagal, detail gagal, dan isolasi sekolah ditambahkan/dijalankan. |
| Audit 3/3 | Selesai | Checklist final diaudit ulang. Follow-up review menemukan tiga celah konkret: tarif turun pada alur uang pas, respons pembayaran setelah sekolah berganti, dan cleanup cetak yang terlambat diterima modal. Ketiganya diperbaiki dan dibuktikan dengan tes regresi. |
| Audit lanjutan konteks halaman | Selesai | Tabel transaksi dikosongkan sinkron sebelum request sekolah baru. `componentActive` dibatalkan saat unmount dan menjadi bagian dari pemeriksaan konteks pembayaran, sehingga respons tertunda tidak memproses sukses, notifikasi, atau refresh setelah halaman ditinggalkan. |
| Build frontend 1/1, hanya di akhir | Selesai sebelum koreksi review | `npm.cmd run build` dari `Frontend` berhasil dengan exit code `0` sebelum koreksi review. Warning material: chunk >1000 kB, data Browserslist/baseline lama, dan `/images/pattern1.png` belum terselesaikan. Revisi koreksi terakhir tidak dibangun ulang karena batas satu percobaan sudah terpakai; revisi ini diverifikasi dengan tes terarah dan pemeriksaan tipe. |
| Batasan yang belum terbukti | Tercatat | Build terakhir belum mencakup tiga koreksi review terbaru. Tidak ada bukti integrasi PostgreSQL dua-petugas atau rollback database nyata; jaminan konkurensi berasal dari conditional update dan tes unit. Tampilan desktop/mobile dan dialog printer nyata belum diverifikasi visual. |

Jawaban akhir AI pelaksana cukup menjelaskan perubahan utama, hasil tes, hasil audit tiga putaran, hasil build satu kali, dan keterbatasan material. Jangan meminta izin melanjutkan pekerjaan rutin yang sudah diwajibkan issue ini.
