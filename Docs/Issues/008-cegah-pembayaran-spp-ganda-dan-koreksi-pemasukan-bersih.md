# Issue 008 - Cegah Pembayaran SPP Ganda dan Koreksi Pemasukan Bersih

## Status dan Prioritas

- Status: `DONE` - diimplementasikan dan diverifikasi.
- Prioritas: `HIGH` karena menyangkut konsistensi pencatatan keuangan.
- Label: `SPP-PAYMENT-CONSISTENCY`, `RACE-CONDITION`, `NET-INCOME`.
- Referensi audit awal: `SPP-NO-VERIFY` (awalnya dilaporkan `CRITICAL`).
- Tanggal penyusunan: 19 November 2026.

## Keputusan dari Diskusi dan Batas Pekerjaan

Dugaan bahwa nominal tidak divalidasi sebelum tagihan dilunasi **tidak terbukti
pada source saat issue dibuat**. Backend sudah menolak nominal di bawah total
tagihan. Aturan bisnis yang dipertahankan adalah **bayar penuh, tidak menerima
cicilan**. Jangan mengimplementasikan status sebagian atau fitur cicilan.

Pekerjaan issue ini:

1. Cegah dua request melunasi tagihan yang sama dan mencatat penerimaan ganda.
2. Koreksi laporan pemasukan agar menghitung uang diterima dikurangi kembalian.
3. Tambahkan bukti pengujian validasi nominal, rollback, dan konkurensi.
4. Pertahankan kompatibilitas transaksi satu bulan maupun beberapa bulan.

Risiko konkurensi ditemukan melalui pembacaan source, belum direproduksi pada
database nyata saat penyusunan issue. AI pelaksana wajib membedakan bukti source,
hasil unit test, dan hasil integrasi; jangan mengklaim semuanya sudah terbukti.

## Instruksi Wajib untuk AI Pelaksana

1. Baca issue sampai selesai dan instruksi repository yang berlaku.
2. Periksa `git status --short`; jangan menimpa perubahan pengguna, mengembalikan
   file seed yang dihapus pengguna, atau membersihkan file yang tidak terkait.
3. Kerjakan mandiri dan **jangan terlalu banyak bertanya**. Aturan bayar penuh,
   kelebihan sebagai kembalian, dan pemeliharaan format data sudah diputuskan.
4. Gunakan pola NestJS, Prisma, PostgreSQL, dan Jest yang tersedia. Jangan
   menambah dependency, service umum, tabel, atau konfigurasi tanpa kebutuhan nyata.
5. Jika ada pekerjaan issue yang belum selesai dan masih dapat dikerjakan,
   **langsung lanjutkan sampai tuntas**, termasuk tes dan laporan. Jangan berhenti
   setelah membuat rencana, memperbaiki satu endpoint, atau menawarkan kelanjutan.
6. Hanya tanyakan keputusan material yang belum terjawab: operasi data produksi,
   perubahan hak akses, atau perubahan kontrak publik yang tidak bisa dihindari.
   Hambatan kredensial/database uji tidak menghalangi pekerjaan source dan unit test.
7. Jangan mengakses atau mengubah data produksi untuk reproduksi. Jangan otomatis
   melakukan deploy, commit, push, reset database, atau rekonsiliasi historis.
8. **Production build dijalankan satu kali saja, di tahap paling akhir.** Jangan
   menjalankan build saat audit, sesudah setiap edit, atau tiga kali sebagai cek.
9. Target perubahan adalah backend. Jalankan satu `npm run build` di `Backend`
   setelah semua implementasi dan pemeriksaan terarah selesai. Jangan build frontend
   yang tidak diubah. Utamakan penyelesaian backend tanpa perubahan frontend.
10. Jika build satu kali tersebut gagal, baca output, lanjutkan perbaikan yang
    memungkinkan dan tes terarah, tetapi **jangan menjalankan build kedua** pada
    pekerjaan ini. Catat kegagalan dan bahwa hasil setelah perbaikan belum dibuild;
    jangan menyatakan `DONE`. Ketentuan satu build mengikuti permintaan pengguna.
11. Bila hambatan eksternal tersisa, tuliskan perintah/hasil dan langkah lanjutan
    yang konkret. Jangan menandai tes yang belum dijalankan sebagai lulus.

## Bukti dan Semantik Data Saat Ini

### A. Validasi bayar penuh sudah ada

File `Backend/src/sekolah/pembayaran_spp/pembayaran-spp.service.ts`:

- `payment()` memakai interactive transaction `this.prisma.$transaction(...)`.
- Tagihan dicari berdasarkan ID, sekolah, dan siswa.
- Tagihan yang `amount_paid >= amount_billed` atau mempunyai `paid_at` ditolak.
- Sekitar baris 263-275: total nominal tagihan dijumlahkan; nominal di bawah total
  ditolak dengan `BadRequestException`; sisanya menjadi `changeAmount`.
- Sekitar baris 298: update hanya berdasarkan `id`, tanpa kondisi bahwa tagihan
  masih belum dibayar dan nominal tagihan masih sama dengan saat dibaca.
- Invoice, update tagihan, dan catatan pembayaran berada dalam satu transaction.
  Ini memberi atomicity/rollback, tetapi transaction saja belum membuktikan
  perlindungan terhadap dua request bersamaan.

DTO ada di `pembayaran_spp/dto/create.dto.ts`; nominal minimal Rp1 dan validasi
global di `Backend/src/main.ts`. Frontend juga menolak pembayaran kurang pada
`Frontend/src/modules/Sekolah/PembayaranSPP/components/PembayaranSppFormModal.vue`.
Jangan menghapus validasi backend hanya karena frontend sudah memvalidasi.

### B. Nilai SppPayment bukan alokasi nominal per tagihan

Skema ada di `Backend/prisma/schema.prisma`:

- `SppSiswa.amount_paid`: nilai yang melunasi tagihan tertentu.
- `SppPayment.amount_paid`: untuk record pertama dalam satu invoice, menyimpan
  seluruh uang yang diterima; record bulan lainnya bernilai 0.
- `SppPayment.change_amount`: seluruh kembalian pada record pertama; lainnya 0.
- `SppSiswa.paid_at`: dipakai untuk membedakan tagihan lunas dan belum lunas.
- Tidak ada field status transaksi berhasil/pending/batal di `SppPayment`.

Contoh dua tagihan Rp500.000, dibayar dengan Rp1.200.000:

| Data                   | amount_paid |   change_amount |
| ---------------------- | ----------: | --------------: |
| SppSiswa bulan pertama |     500.000 | tidak ada field |
| SppSiswa bulan kedua   |     500.000 | tidak ada field |
| SppPayment pertama     |   1.200.000 |         200.000 |
| SppPayment kedua       |           0 |               0 |

Pemasukan bersih transaksi tersebut adalah Rp1.000.000. Jangan memakai
`SUM(SppPayment.amount_paid)` per `spp_siswa_id` untuk menentukan pelunasan:
format lama memang tidak membagi nominal penerimaan ke tiap tagihan.
Jangan mengubah format ini atau mengalokasikan ulang data historis dalam issue ini.

### C. Dua laporan masih menjumlahkan penerimaan kotor

1. `Backend/src/sekolah/ringkasan_pembayaran_spp/ringkasan-pembayaran-spp.service.ts`,
   `getIncomeReport()`: `totalIncome` menjumlahkan `p.amount_paid` tanpa kembalian.
2. `Backend/src/sekolah/laporan_umum/laporan_umum.service.ts`, `getLaporanUmum()`:
   agregasi hanya menjumlahkan `amount_paid`; hasil dipakai di `spp.total_amount`.

`getStats()` dan `getStudentRecap()` menghitung dari `SppSiswa`, sehingga jangan
mengganti sumber perhitungannya secara membabi buta. Status rekap `INSTALLMENT`
dapat berarti sebagian bulan telah lunas; bukan bukti endpoint menerima cicilan.

## Invariant yang Harus Dipertahankan

1. Setiap tagihan hanya boleh dilunasi satu kali oleh alur pembayaran ini.
2. Seluruh tagihan terpilih dibayar penuh atau seluruh request dibatalkan.
3. Request kurang bayar tidak membuat invoice, financial record, atau status lunas.
4. Uang diterima = total tagihan yang dilunasi + kembalian.
5. Pemasukan bersih = jumlah uang diterima dikurangi jumlah kembalian.
6. Pembayaran, status, dan invoice commit bersama atau rollback bersama.
7. Filter sekolah/siswa dan akses yang sudah berlaku tetap dipertahankan.
8. Konflik dengan request lain tidak boleh menghasilkan catatan keuangan parsial.
9. Konflik nominal tagihan yang berubah setelah dibaca tidak boleh melunasi nominal
   baru menggunakan validasi nominal lama.

## Langkah Implementasi

### Langkah 1 - Audit terarah tanpa build

- [x] Periksa working tree dan baca service pembayaran, DTO, pipe validasi,
      controller, PrismaService, skema, dan test pembayaran yang tersedia.
- [x] Baca kedua laporan di atas beserta test dan konsumennya. Cari penggunaan
      `sppPayment`, `amount_paid`, `change_amount`, dan `total_income` yang terkait.
- [x] Pastikan asumsi data pada issue masih sesuai source terbaru. Reuse perbaikan
      yang ternyata sudah ada; jangan membuat pengaman atau helper duplikat.
- [x] Periksa konfigurasi integrasi PostgreSQL yang tersedia. Gunakan database uji
      terisolasi; jangan mencetak connection string/secret atau reset database bersama.

### Langkah 2 - Lindungi transisi belum lunas menjadi lunas

Pilihan awal paling sederhana: gunakan **pembaruan bersyarat di database** pada
transisi pelunasan, masih dalam transaction yang sama. Jangan hanya menambah
`findMany()` kedua karena tetap mempunyai celah antara baca dan tulis.

- [x] Pertahankan pemeriksaan kepemilikan, daftar tagihan lengkap, belum lunas,
      dan nominal cukup sebelum proses tulis.
- [x] Urutkan pemrosesan tagihan berdasarkan ID secara stabil untuk mengurangi
      deadlock saat dua request membawa daftar tagihan dengan urutan berbeda.
- [x] Ganti update tanpa syarat dengan operasi seperti `updateMany()` yang
      mencocokkan ID, sekolah, siswa, `paid_at: null`, serta `amount_paid` dan
      `amount_billed` yang dibaca sebelumnya. Gunakan nilai nullable secara tepat.
- [x] Set nominal pelunasan, waktu, dan relasi invoice hanya jika kondisi cocok.
      Periksa hasil `count`; harus tepat 1 untuk setiap tagihan.
- [x] Jika `count !== 1`, lempar exception konflik yang jelas dari dalam callback
      transaction. Seluruh invoice, perubahan tagihan lain, dan payment records
      dari request tersebut harus rollback. Jangan menangkap error lalu return sukses.
- [x] Buat `SppPayment` hanya untuk transisi yang berhasil, tetap dalam transaction.
      Pertahankan pencatatan uang/kembalian pada record pertama invoice.
- [x] Request ulang setelah sukses harus ditolak tanpa financial record tambahan.
- [x] Bila pola repository atau kondisi nyata menuntut row lock/isolation lain,
      gunakan satu strategi yang setara dan jelaskan alasannya. SQL harus
      terparameterisasi; jangan menumpuk beberapa mekanisme tanpa kebutuhan.

Jangan menambahkan tabel idempotency atau status transaksi baru hanya untuk
menyelesaikan perlombaan pelunasan tagihan yang sama. Jangan mengurangi validasi
otorisasi, handling error, atau rollback untuk mengecilkan patch.

### Langkah 3 - Koreksi pemasukan bersih pada dua laporan

- [x] `getIncomeReport()`: hitung `total_income` dari jumlah
      `amount_paid - change_amount` seluruh record dalam filter yang sama.
- [x] `getLaporanUmum()`: agregasikan `amount_paid` dan `change_amount`, lalu isi
      `spp.total_amount` dengan selisihnya. Nilai agregasi null harus menjadi 0.
- [x] Pertahankan filter sekolah, rentang tanggal, bentuk respons, dan arti field
      uang diterima pada detail transaksi. Jangan mengubah `amount_paid` menjadi
      nilai bersih secara diam-diam pada detail/struk.
- [x] Pastikan transaksi beberapa bulan tidak menggandakan pemasukan. Jangan
      sekaligus mengubah arti `total_transactions` pada laporan dalam issue ini.
- [x] Jangan memakai `Math.max(..., 0)` untuk menyembunyikan data historis invalid.
      Bila ditemukan anomali kembalian melebihi penerimaan, dokumentasikan untuk
      rekonsiliasi terpisah; jangan mengubah data keuangan lama otomatis.

### Langkah 4 - Tes bermakna sebelum build

Perluas test yang ada; jangan menambah suite luas yang tidak berkaitan. Semua
angka berikut dalam rupiah. Setiap kasus memakai fixture bersih.

| Kasus                | Input/kondisi                         | Hasil wajib                                                             |
| -------------------- | ------------------------------------- | ----------------------------------------------------------------------- |
| Nol/negatif          | 0 atau -1 pada DTO/API                | Ditolak; tidak ada penulisan pembayaran                                 |
| Kurang bayar         | Tagihan 500.000; uang 200.000         | Ditolak; tagihan belum lunas; tidak ada invoice/payment                 |
| Tepat lunas          | Tagihan 500.000; uang 500.000         | Satu pelunasan; kembalian 0; pemasukan 500.000                          |
| Lebih bayar          | Tagihan 500.000; uang 600.000         | Lunas; kembalian 100.000; pemasukan kedua laporan 500.000               |
| Beberapa bulan       | Dua tagihan 500.000; uang 1.200.000   | Dua tagihan lunas; satu invoice; kembalian 200.000; pemasukan 1.000.000 |
| Ulang setelah sukses | Bayar lagi ID yang sama               | Ditolak; tidak ada invoice/payment tambahan                             |
| Bukan miliknya       | Sekolah/siswa lain atau ID tidak ada  | Ditolak; tidak mengubah data                                            |
| Konflik bersyarat    | Update menghasilkan count 0           | Exception konflik; transaction tidak sukses                             |
| Gagal insert payment | Simulasikan kegagalan setelah update  | Tidak ada invoice/status/payment parsial setelah rollback               |
| Laporan kosong       | Tidak ada pembayaran dalam filter     | Total 0; bukan null/NaN                                                 |
| Isolasi laporan      | Data sekolah lain dan di luar tanggal | Tidak masuk total sekolah/periode yang diminta                          |

- [x] Uji guard nominal dan pemetaan konflik dengan unit test service; uji
      nol/negatif melalui validator DTO/API karena pemanggilan service langsung
      tidak menjalankan validation pipe.
- [x] Uji kedua laporan, termasuk null aggregate, uang pas, kembalian, dan
      beberapa bulan. Nilai yang dibuktikan adalah pemasukan bersih.
- [x] Tambahkan/jalankan tes PostgreSQL terarah untuk dua request bersamaan pada
      tagihan yang sama. Keduanya harus mencapai fase setelah pembacaan sebelum
      dilepas untuk menulis, agar tes tidak sekadar menguji dua request berurutan.
      Gunakan sinkronisasi fixture/test yang tidak menambah hook produksi.
- [x] Buktikan tepat satu request sukses; lainnya ditolak. Database akhir harus
      memiliki satu invoice pembayaran dan satu set payment records saja.
- [x] Uji himpunan tumpang tindih: A membayar [1,2], B membayar [2,3]. Hanya satu
      request boleh commit; request kalah tidak boleh meninggalkan pelunasan
      pada tagihan eksklusifnya atau invoice yatim.
- [x] Dalam tes database, buktikan rollback ketika insert gagal dan konflik
      nominal/tagihan berubah setelah pembacaan. Jangan puas dengan pemeriksaan
      jumlah pemanggilan mock untuk menyimpulkan database sudah rollback.
- [x] Bersihkan hanya fixture yang dibuat tes sendiri dalam database uji.

Contoh unit test dari direktori `Backend` (sesuaikan nama test terbaru):

```powershell
npm test -- --runInBand pembayaran-spp.service.spec.ts ringkasan-pembayaran-spp.service.spec.ts laporan_umum.service.spec.ts
```

Cari test integrasi yang sudah ada dan gunakan konfigurasi tersebut. Bila belum
ada, buat tes terarah dengan konfigurasi uji yang jelas, bukan framework baru.
Jika PostgreSQL uji tidak tersedia, selesaikan kode dan unit test, dokumentasikan
perintah menjalankan tes integrasi beserta kebutuhan lingkungannya, dan tandai
verifikasi konkurensi belum selesai. Mock transaction tidak membuktikan lock,
isolasi, atau rollback PostgreSQL.

### Langkah 5 - Pemeriksaan akhir dan satu build

- [x] Jalankan formatting/lint hanya file yang diubah sesuai konfigurasi repo.
      Hindari script lint/format global yang mengubah seluruh source.
- [x] Periksa `git diff --check`, diff source/test, dan hasil tes terarah.
- [x] Selesaikan kegagalan dalam lingkup terlebih dahulu. Jangan menjalankan
      build sebagai alat mencari error berulang atau memanggil alias build lain.
- [x] Setelah semua edit kode selesai, dari `Backend` jalankan **satu kali**:

```powershell
npm run build
```

- [x] Catat exit code dan jumlah eksekusi build. Jangan menjalankan build frontend
      atau build backend kedua. Untuk kegagalan ikuti instruksi wajib nomor 10.
- [x] Setelah build berhasil, cukup perbarui laporan Markdown. Jika ada edit kode
      setelahnya, ungkapkan bahwa revisi tersebut belum dibuild.

## Acceptance Criteria

- [x] Aturan bayar penuh tetap berlaku; pembayaran kurang tidak dianggap lunas.
- [x] Nominal di atas tagihan menghasilkan kembalian, bukan kredit/cicilan baru.
- [x] Pelunasan terlindungi oleh kondisi/lock database, bukan pemeriksaan aplikasi saja.
- [x] Dua request pada tagihan yang sama tidak menghasilkan dua penerimaan.
- [x] Request dengan himpunan tagihan tumpang tindih rollback seluruhnya saat kalah.
- [x] Konflik perubahan nominal tidak memakai perhitungan lama untuk melunasi tagihan baru.
- [x] Kegagalan penulisan tidak menyisakan invoice, pembayaran, atau status parsial.
- [x] Kedua laporan memakai pemasukan bersih dengan filter yang tetap benar.
- [x] Format struk/detail dan pencatatan multi-bulan lama tetap kompatibel.
- [x] Tidak ada migrasi/rekonsiliasi produksi atau fitur cicilan yang tidak diminta.
- [x] Tes terarah dan integrasi PostgreSQL yang diperlukan lulus dengan bukti nyata.
- [x] Satu build backend pada tahap akhir berhasil; jumlah eksekusi dicatat.
- [x] Seluruh pekerjaan yang memungkinkan sudah dituntaskan dan laporan diisi jujur.

Gunakan `DONE` hanya jika seluruh kriteria terpenuhi. Jika verifikasi PostgreSQL,
build, atau pekerjaan wajib lainnya belum selesai, gunakan `IN PROGRESS` dan
jelaskan hambatan serta langkah tersisa. Jangan menghapus kriteria agar tampak selesai.

## Laporan Penyelesaian Aktual

Diisi AI pelaksana, bukan asumsi dari issue:

- Status akhir: `DONE`
- Ringkasan perubahan dan file utama:
  - `Backend/src/sekolah/pembayaran_spp/pembayaran-spp.service.ts`
    memakai pembaruan bersyarat per tagihan dan kegagalan konflik eksplisit.
  - `Backend/src/sekolah/ringkasan_pembayaran_spp/ringkasan-pembayaran-spp.service.ts`
    dan `Backend/src/sekolah/laporan_umum/laporan_umum.service.ts`
    menghitung pemasukan bersih dari `amount_paid - change_amount`.
  - Unit test DTO, pembayaran, dan kedua laporan diperluas. Suite PostgreSQL
    terarah ditambahkan di `Backend/test/pembayaran-spp.postgres.e2e-spec.ts`,
    dengan alias path yang diperlukan di `Backend/test/jest-e2e.json`.
- Strategi pengamanan konkurensi dan alasan: tagihan diproses urut ID dan setiap
  transisi memakai `sppSiswa.updateMany()` dengan kondisi `id`, sekolah, siswa,
  `paid_at: null`, serta `amount_paid` dan `amount_billed` hasil pembacaan. Jika
  `count !== 1`, service melempar `ConflictException`; invoice, update lain, dan
  payment records ikut rollback karena semuanya berada dalam transaction Prisma
  yang sama. Kondisi ini memberi compare-and-set atomik di PostgreSQL tanpa tabel
  idempotency atau status transaksi baru.
- Hasil tes nominal/rollback/laporan (perintah dan exit code):
  `npm test -- --runInBand --runTestsByPath src/sekolah/pembayaran_spp/pembayaran-spp.service.spec.ts src/sekolah/pembayaran_spp/dto/create.dto.spec.ts src/sekolah/ringkasan_pembayaran_spp/ringkasan-pembayaran-spp.service.spec.ts src/sekolah/laporan_umum/laporan_umum.service.spec.ts`
  -> exit `0`, 4 suite dan 27 test lulus. Cakupan mencakup nominal nol/negatif di
  validator DTO, kurang bayar, tepat bayar, lebih bayar, multi-bulan, ownership,
  tagihan sudah lunas, guard `count = 0`, laporan kosong/null, filter tanggal,
  serta field detail yang tetap menyimpan uang diterima bruto.
- Hasil tes PostgreSQL, termasuk request bersamaan dan himpunan tumpang tindih:
  suite dijalankan terhadap container `postgres:15` terisolasi setelah migration
  Prisma; exit `0`, 1 suite dan 6 test lulus. Tes menahan row lock setelah fase
  baca dan memverifikasi dua sesi benar-benar menunggu pada update tabel
  `SppSiswa`. Untuk request bersamaan pada tagihan yang sama, tepat satu sukses
  dan satu mendapat `ConflictException`; database akhir berisi satu invoice dan
  satu payment. Untuk A `[1,2]` dan B `[2,3]`, tepat satu request commit, tagihan
  eksklusif pihak yang kalah tetap belum lunas, dan tidak ada invoice yatim.
  Trigger khusus database uji juga membuktikan insert payment yang gagal
  me-rollback invoice serta update tagihan. Setelah suite, fixture dibersihkan;
  hitungan `Sekolah`, `SppPayment`, dan `SppIntallmentInfo` kembali `0`.
- Bukti contoh penerimaan/kembalian/pemasukan bersih: dua tagihan masing-masing
  Rp500.000 dibayar dengan uang Rp1.200.000. Kedua tagihan lunas; record
  `SppPayment` pertama menyimpan `amount_paid = 1.200.000` dan
  `change_amount = 200.000`, record kedua `0/0`. `getIncomeReport()` dan
  `getLaporanUmum()` sama-sama menghasilkan pemasukan bersih Rp1.000.000,
  sedangkan detail transaksi tetap menampilkan uang diterima Rp1.200.000.
- Hasil diff/format/lint terarah: Prettier pada seluruh file yang diubah dan
  `git diff --check` selesai dengan exit `0`. ESLint untuk tiga file test baru
  selesai dengan exit `0`. ESLint gabungan seluruh file yang disentuh masih
  mengembalikan exit `1` karena baseline lama di service/spec (terutama
  `no-unused-vars`, unsafe `any`, dan `unbound-method`); kegagalan tersebut sudah
  ada di potongan kode di luar perubahan issue dan tidak menghalangi test/build.
- Perintah build, exit code, jumlah eksekusi (target 1): dari `Backend`,
  `npm run build` dijalankan tepat satu kali setelah semua edit kode dan tes
  terarah selesai, dengan exit `0`. Build frontend tidak dijalankan.
- Perubahan kode setelah build, jika ada: tidak ada.
- Hambatan eksternal, risiko tersisa, dan langkah konkret berikutnya: tidak ada
  hambatan untuk issue ini. Tidak ada data produksi yang diakses atau diubah,
  tidak ada migration/rekonsiliasi, dan format historis multi-bulan tidak
  dialokasikan ulang. Pembersihan baseline lint pada service lama dapat menjadi
  pekerjaan terpisah agar perubahan ini tetap terfokus.
