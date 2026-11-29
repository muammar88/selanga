# Planning issue — Standardisasi BaseTable pada System Log dan Riwayat Pembayaran Langganan serta perbaikan ikon tab

Tanggal: 29 November 2026.
Status: PLANNED — dokumen rencana, belum implementasi.
Root repository: `D:\PROJECT\Selanga`.

## 1. Tujuan dan batas pekerjaan

Pengguna menemukan desain tabel yang berbeda pada tiga tab administrator:

1. System Log Sekolah, path `system_log_sekolah`.
2. System Log Administrator, path `system_log_administrator`.
3. Riwayat Pembayaran Langganan, path `riwayat_pembayaran_langganan`.

Pengguna juga melaporkan ikon tab Riwayat Pembayaran Langganan tidak muncul.

Hasil yang diminta dari implementasi issue ini:

- Ketiga tabel menggunakan komponen existing `Frontend/src/components/Table/BaseTable.vue` sehingga struktur, header, baris, loading, kondisi kosong, dan pagination mengikuti komponen bersama.
- Kolom, filter, tombol detail, ringkasan pembayaran, dan alur bisnis existing tetap berfungsi.
- Ikon tab pembayaran menampilkan ikon uang yang sesuai dengan nilai navigasi `money-bill`.

Permintaan sesi penyusunan dokumen ini hanya membuat planning. Jangan menganggap dokumen ini sebagai perintah menjalankan implementasi, commit, push, migrasi, seed, atau deploy.

## 2. Temuan source yang sudah diperiksa

Semua path berikut relatif terhadap root repository. Periksa ulang source sebelum implementasi; source terbaru menjadi acuan bila sudah berubah.

| File | Kondisi saat planning | Tindakan yang direncanakan |
| --- | --- | --- |
| `Frontend/src/components/Table/BaseTable.vue` | Mendukung columns/data/loading, pagination, `cell-*`, `row-actions`, `filters`, `custom-actions`, dan `empty`. | Reuse kontraknya, jangan membuat komponen tabel baru. |
| `Frontend/src/components/Pagination/Pagination.vue` | Pagination bersama sudah digunakan BaseTable; memiliki navigasi desktop/mobile dan aria-label tombol. | Gunakan lewat BaseTable, jangan membuat footer lokal kedua. |
| `Frontend/src/modules/Administrator/SistemLogPlatform/SystemLogSekolah.vue` | Wrapper yang meneruskan `scope="school"`. | Pertahankan wrapper. |
| `Frontend/src/modules/Administrator/SistemLogPlatform/SystemLogAdministrator.vue` | Wrapper yang meneruskan `scope="administrator"`. | Pertahankan wrapper. |
| `Frontend/src/modules/Administrator/SistemLogPlatform/SistemLogPlatform.vue` | Pemilik kedua halaman log; tabel HTML, loading, empty state, dan footer dibuat manual. | Migrasikan tabel sekali di komponen ini agar kedua tab ikut berubah. |
| `Frontend/src/modules/Administrator/RiwayatPembayaranLangganan/RiwayatPembayaranLangganan.vue` | Memiliki tabel HTML dan pagination manual, form filter, summary, serta modal pembayaran dan penyesuaian. | Migrasikan bagian tabel dan adapter pagination. |
| `Frontend/src/service/administrator/platformLogs.ts` | List menerima scope dan filter; respons dipakai sebagai `{ list, total }`. | Pertahankan kontrak API. |
| `Frontend/src/service/administrator/subscriptionPayments.ts` | List terpisah dari summary; amount berupa string. | Pertahankan pemisahan summary dan list serta format nominal. |
| `Backend/seeds/tabAdmin.seed.ts` | Tab pembayaran menggunakan `icon: 'money-bill'`. | Baca sebagai bukti; perubahan seed tidak dibutuhkan. |
| `Frontend/src/views/administrator/components/widgets/Content/ContentViews.vue` | Ikon tab dirender melalui `resolveTablerIcon(tab.icon)` dan hanya dirender jika `tab.icon` terisi. | Verifikasi runtime; jangan langsung mengganti komponen navigasi. |
| `Frontend/src/utils/tablerIcon.ts` | Mengonversi `money-bill` menjadi `IconMoneyBill`, lalu menggunakan `IconQuestionMark` bila komponen tidak tersedia. Memiliki cache referensi komponen. | Tambahkan alias yang sesuai, pertahankan fallback dan cache. |
| `Frontend/src/views/administrator/components/widgets/Sidebar/navigationIcons.ts` | Sudah memetakan `money-bill` ke `IconCash`. | Jadikan hasil pemetaan ini acuan konsistensi; tidak perlu refactor seluruh sidebar. |
| `Frontend/src/views/sekolah/components/widgets/Content/ContentViews.vue` | Juga menggunakan resolver Tabler bersama. | Pastikan perubahan resolver tidak merusak ikon sekolah. |

Catatan diagnosis ikon: source menunjukkan ketidakcocokan nama ikon, tetapi seharusnya ada fallback tanda tanya. Laporan “tidak muncul” belum diverifikasi pada browser. Jangan menulis bahwa penyebab ikon kosong sudah terbukti hanya dari pembacaan source.

## 3. Keputusan implementasi yang harus diikuti

### 3.1 Pemilik tampilan dan pemilik data

- BaseTable memiliki struktur dan gaya tabel, skeleton, kondisi kosong, serta pagination.
- Halaman fitur tetap memiliki filter, pemanggilan service, state request, data detail, summary, dan modal.
- API tetap menjalankan pagination. Jangan memotong hasil list lagi menggunakan `slice()` atau membuat pagination client-side.
- Jangan memindahkan pemanggilan API atau aturan pembayaran ke BaseTable.
- Jangan mengganti kedua wrapper log menjadi dua salinan halaman.

### 3.2 Konfigurasi BaseTable pada kedua pemilik tabel

Gunakan pengaturan eksplisit berikut agar default CRUD BaseTable tidak muncul tanpa sengaja:

```vue
<BaseTable
  :columns="columns"
  :data="rows"
  :loading="isLoading"
  row-key="id"
  :show-add="false"
  :show-search="false"
  :show-numbering="false"
  :show-actions="false"
  :with-pagination="true"
  :pagination="tablePagination"
  @page-change="goPage"
>
  <!-- Isi slot kolom dan empty sesuai bagian berikut. -->
</BaseTable>
```

Contoh di atas menunjukkan kontrak, bukan kode yang boleh ditempel tanpa adaptasi. Ganti `rows` menjadi `logs` pada halaman log dan `payments` pada halaman pembayaran. Definisikan `columns` dan `tablePagination` di masing-masing halaman.

Keputusan kolom detail: gunakan kolom biasa dengan key `detail` dan slot `cell-detail`. Karena `show-actions=false`, tidak ada kolom Aksi bawaan. Jangan menambahkan `row-actions` sekaligus kolom Detail sehingga tombol muncul dua kali.

Keputusan pencarian: pertahankan input pencarian pada form filter existing dan tombol Terapkan. Nonaktifkan search bawaan BaseTable agar tidak muncul pencarian kedua atau perubahan perilaku menjadi debounce otomatis.

Keputusan toolbar: pertahankan form filter di luar BaseTable pada migrasi ini. Toolbar bawaan yang kosong tidak boleh diisi tombol/fitur baru hanya untuk mengisi ruang. Periksa hasil visual; bila toolbar kosong meninggalkan ruang yang jelas mengganggu, buat perubahan kecil di BaseTable agar toolbar hanya dirender bila ada kontrol atau slot toolbar yang dipakai. Lakukan hanya jika diperlukan, periksa semua pemanggil dan tambahkan tes terkait. Jangan menyembunyikan toolbar lewat selector CSS global/deep pada halaman fitur.

### 3.3 Adapter pagination yang sama bentuknya

Tambahkan computed di masing-masing pemilik tabel:

```ts
const tablePagination = computed(() => ({
  currentPage: filters.value.page,
  totalPages: totalPages.value,
  totalRow: total.value,
  perPage: filters.value.limit,
}));
```

- Pertahankan perhitungan `totalPages = Math.max(1, Math.ceil(total / limit))`.
- Limit log tetap 20; limit pembayaran tetap 10.
- Bind computed melalui template sehingga Vue membuka nilai computed secara normal.
- Tidak perlu membuat array `pages`; Pagination existing menghitung item halaman sendiri.
- `goPage(page)` tetap memperbarui page dan memanggil fetch sekali. Tolak bukan integer, di luar rentang, atau sama dengan halaman aktif bila guard tersebut belum ada.
- Terapkan/reset filter harus kembali ke page 1 seperti sekarang.
- Hapus footer manual setelah BaseTable aktif. Total menggunakan tampilan standar `Total Data: N`, bukan mempertahankan footer lama `N log`/`N transaksi`.
- BaseTable saat ini menyembunyikan pagination ketika loading atau list kosong. Gunakan perilaku tersebut; jangan menampilkan footer manual sebagai pengganti.

## 4. Invariant: perilaku yang tidak boleh berubah

1. Scope `school` tetap mengakses resource log sekolah; scope `administrator` tetap mengakses resource log administrator.
2. Pilihan sekolah pada log tetap dimuat hanya untuk scope sekolah sesuai perilaku existing.
3. `requestSequence` tetap mencegah respons lama menimpa respons terbaru, termasuk setelah unmount.
4. Form filter mempertahankan semua field, opsi, format tanggal, dan keterangan zona waktu existing.
5. Error tetap terlihat melalui elemen `role="alert"` dan tombol Coba lagi tetap bekerja; jangan mengganti error dengan pesan data kosong saja.
6. Tombol Lihat membuka detail row yang diklik, bukan row lain akibat penggunaan index sebagai identitas.
7. Nilai null, actor tidak diketahui, badge hasil/status, dan format tanggal tetap terbaca.
8. Nominal pembayaran tetap menggunakan fungsi `money()` existing yang mendukung string/BigInt. Jangan mengonversinya menjadi Number demi tampilan tabel.
9. Ringkasan pembayaran tetap berasal dari endpoint summary, bukan dihitung dari satu halaman payments atau dari filter list.
10. Catat Pembayaran, Penyesuaian Langganan, konfirmasi/pembatalan melalui modal detail, notice, dan refresh setelah perubahan tetap mengikuti alur existing.
11. Integrasi `pendingPaymentSchoolId`, event `selanga:open-payment`, dan `initialSchoolId` tetap bekerja.
12. Tidak ada perubahan authorization, endpoint, status pembayaran, durasi langganan, database, atau data navigasi.

## 5. Langkah implementasi berurutan

### Langkah 1 — Periksa baseline dan siapkan bukti

1. Baca aturan `AGENTS.md` yang berlaku jika tersedia dan jalankan `git status --short` dari root. Jangan menimpa pekerjaan pengguna yang sudah ada.
2. Baca ulang semua file pemilik tabel, BaseTable, Pagination, resolver ikon, serta tes pada bagian 6.
3. Buka ketiga tab pada lingkungan pengembangan yang tersedia. Catat kondisi tabel, pencarian/filter, pagination, detail, dan ikon. Jika akun/backend tidak tersedia, tulis bahwa verifikasi browser belum dapat dilakukan.
4. Untuk ikon, periksa nilai `icon` tab dari navigasi runtime atau store. Nilai seed yang diharapkan adalah `money-bill`.
5. Bila runtime icon kosong, telusuri respons navigasi sampai store dan renderer. Alias saja tidak memperbaiki nilai kosong karena renderer memiliki `v-if="tab.icon"`. Jangan menambah hardcode berdasarkan judul tab; temukan tempat nilai hilang. Dokumentasikan temuan tambahan bila membutuhkan perubahan di luar pemetaan resolver.

Output langkah ini: daftar file yang benar-benar perlu diubah dan bukti baseline tanpa mengubah database.

### Langkah 2 — Migrasikan komponen bersama System Log

1. Edit `SistemLogPlatform.vue`; import BaseTable dan tipe `TableColumn` sesuai pola existing repository.
2. Definisikan kolom dengan urutan berikut. Key adalah kontrak slot, tidak harus sama dengan field API.

| Key kolom | Label | Isi slot / sumber data |
| --- | --- | --- |
| `createdAt` | Waktu | `dateTime(row.createdAt)`, tidak terpotong secara tidak terbaca. |
| `school` | Sekolah tujuan | `row.school?.name` dengan fallback existing. |
| `actor` | Pelaku | Nama/fallback tidak diketahui dan actorType pada baris kedua. |
| `action` | Aksi | Kode aksi, gaya monospace existing boleh dipertahankan. |
| `module` | Modul | Module atau fallback existing. |
| `description` | Deskripsi | Deskripsi dengan pembatasan dua baris existing; detail lengkap tetap pada modal. |
| `outcome` | Hasil | Badge existing melalui `statusClass()`. |
| `detail` | Detail | Tombol Lihat yang memanggil `openDetail(row)`. |

3. Tambahkan `tablePagination`, bind logs/loading/pagination dan semua flag pada bagian 3.2.
4. Pindahkan tampilan isi cell dari `<td>` lama ke slot `#cell-KEY="{ row }"`. Jangan menaruh elemen `<td>` atau `<tr>` di dalam slot cell.
5. Isi slot `#empty` dengan pesan existing “Tidak ada log yang cocok dengan filter.”.
6. Hapus tabel manual, blok loading manual untuk tabel, empty state manual, dan footer lama. Skeleton kini milik BaseTable.
7. Pertahankan header, form filter, error/retry, fetch, guard respons, dan Teleport detail.
8. Hapus hanya style/helper yang sudah tidak dipakai setelah migrasi. Jangan menghapus `.secondary-action` bila masih dipakai tombol filter.
9. Pastikan kedua wrapper menampilkan hasil perubahan yang sama tanpa diedit menjadi implementasi terpisah.

Output langkah ini: dua tab log memakai satu implementasi BaseTable dengan data/detail/scope tetap benar.

### Langkah 3 — Migrasikan Riwayat Pembayaran Langganan

1. Import BaseTable dan definisikan kolom berikut di `RiwayatPembayaranLangganan.vue`.

| Key kolom | Label | Isi slot / sumber data |
| --- | --- | --- |
| `transactionNumber` | No transaksi | Nomor transaksi, gaya monospace existing boleh dipertahankan. |
| `schoolName` | Sekolah | Nama sekolah atau `#schoolId`. |
| `paidAt` | Dibayar pada | `dateTime(row.paidAt)`. |
| `durationMonths` | Durasi | Durasi diikuti “bulan”. |
| `amount` | Nominal | `money(row.amount)`. |
| `method` | Metode | CASH menjadi Tunai; BANK_TRANSFER menjadi Transfer seperti existing. |
| `status` | Status | `statusLabel(row.status)` dan badge/class status existing. |
| `detail` | Detail | Tombol Lihat yang memanggil `openDetail(row)`. |

2. Bind payments/loading/tablePagination dan flag eksplisit bagian 3.2. Pertahankan `row-key="id"` untuk ID string pembayaran.
3. Isi slot empty dengan dua pesan existing: “Belum ada pembayaran yang cocok.” dan “Riwayat kosong tidak berarti sekolah pernah membayar.”.
4. Hapus tabel, loading, empty state, footer pagination manual, computed `pageNumbers`, serta style `.page-button` yang sudah tidak digunakan.
5. Pertahankan summary, form filter, notice/error, semua modal, openCreate, onSaved, onPaymentChanged, dan submitAdjustment.
6. Pertahankan perilaku `fetchData(true)` serta requestSequence. Jangan mengubah strategi fetching karena migrasi presentasi.
7. Pastikan tombol Catat Pembayaran dan Penyesuaian Langganan tetap berada pada header existing; jangan menambahkan tombol Tambah bawaan BaseTable.

Output langkah ini: tabel pembayaran mengikuti komponen bersama dan seluruh operasi existing tetap tersedia.

### Langkah 4 — Perbaiki alias ikon tab

1. Edit `Frontend/src/utils/tablerIcon.ts` pada lapisan resolusi nama ikon.
2. Tambahkan pemetaan eksplisit `money-bill` ke `TablerIcons.IconCash`, mengikuti hasil sidebar existing.
3. Jalankan alias pada nama yang sudah dinormalisasi. Pertahankan dukungan nama Tabler biasa, penghapusan prefix existing (`fa-`, kelas Font Awesome yang didukung, `ti-`), fallback `IconQuestionMark`, serta cache referensi komponen.
4. Jangan mengimpor resolver sidebar ke util global; itu membalik ketergantungan util bersama ke view administrator. Perubahan kecil alias pada util cukup untuk kebutuhan issue ini. Tidak perlu refactor seluruh katalog ikon.
5. Jangan mengganti `money-bill` di seed menjadi nama lain untuk menutupi incompatibility frontend. Seed/database tidak diperlukan untuk memperbaiki nama yang sudah dikirim backend.
6. Verifikasi tab menerima `money-bill`, resolver menghasilkan IconCash, dan SVG terlihat pada state aktif/nonaktif. Jika ternyata runtime tidak mengirim icon, selesaikan akar masalah aliran data yang ditemukan pada langkah 1 dan catat lingkup tambahannya.

Output langkah ini: ikon pembayaran konsisten dengan pemetaan sidebar tanpa perubahan data navigasi.

### Langkah 5 — Bersihkan dan periksa hasil integrasi

1. Pastikan tidak ada `<table>` atau pagination manual tersisa di kedua pemilik tabel yang dimigrasikan.
2. Pastikan tidak muncul kolom No/Aksi, tombol Tambah/Edit/Hapus, atau input pencarian tambahan dari default BaseTable.
3. Periksa tabel pada layar sempit dan lebar, light/dark mode. Tabel boleh scroll horizontal; footer pagination harus tetap berada di luar area scroll tabel sebagaimana BaseTable existing.
4. Gunakan `headerClass`/`cellClass` dan slot untuk kebutuhan lebar atau whitespace per kolom. Hindari menyalin CSS keseluruhan tabel lama atau menimpa gaya global BaseTable.
5. Pastikan tombol detail memiliki fokus keyboard yang terlihat dan dapat membuka modal. Pertahankan atribut aksesibilitas existing pada modal dan alert.
6. Periksa diff dan hapus import, computed, style yang benar-benar tidak terpakai. Jangan menjalankan formatter/lint autofix untuk seluruh repository.

## 6. Tes otomatis yang harus diperbarui atau ditambahkan

Gunakan Vitest existing, `createApp`, `h`, dan mocking service mengikuti tes repository. Jangan memasang library pengujian baru. Mount BaseTable asli pada tes integrasi halaman agar event pagination dan render cell benar-benar diuji.

| File tes | Bukti yang harus tersedia |
| --- | --- |
| `Frontend/src/modules/Administrator/SistemLogPlatform/__tests__/SistemLogPlatform.spec.ts` | Pertahankan tes scope administrator. Tambahkan scope school dengan school options, render cell, Lihat membuka detail row benar, page-change memanggil list dengan page baru dan limit 20, Terapkan mengembalikan page 1, loading/empty/error/retry. |
| `Frontend/src/modules/Administrator/RiwayatPembayaranLangganan/__tests__/RiwayatPembayaranLangganan.spec.ts` | Pertahankan bukti summary independen dari list. Ubah assertion footer `41 transaksi` menjadi pemeriksaan `.pagination-summary` berisi total 41. Tambahkan pagination API limit 10, reset page ketika filter diterapkan, render nominal/status, Lihat untuk row benar, loading/empty/error/retry. |
| `Frontend/src/utils/__tests__/tablerIcon.spec.ts` | `money-bill` menghasilkan IconCash; varian prefix/normalisasi yang didukung menghasilkan ikon sama; nama Tabler existing tetap benar; unknown/null tetap fallback; pemanggilan berulang mengembalikan referensi sama. |
| `Frontend/src/components/Table/__tests__/BaseTable.spec.ts` | Jalankan tes existing. Bila ada perubahan render toolbar kosong, tambahkan tes toolbar tanpa kontrol tidak menyisakan blok kosong dan toolbar dengan search/add/slot tetap tampil. Jangan menambah tes cermin untuk implementasi yang tidak diubah. |
| `Frontend/src/views/administrator/components/widgets/Sidebar/__tests__/navigationIcons.spec.ts` | Jalankan sebagai regresi untuk memastikan pemetaan money-bill di sidebar tetap benar. |

Ketentuan penulisan tes:

- Untuk klik pagination, pilih tombol desktop menggunakan `[data-pagination-desktop]` dan aria-label, karena desktop/mobile sama-sama ada di DOM. Satu klik valid harus menghasilkan satu pemanggilan list tambahan.
- Simpan snapshot parameter mock pada saat pemanggilan bila perlu; filter merupakan object reaktif yang bisa berubah setelah dipanggil.
- Untuk loading, gunakan promise yang dapat ditahan lalu diselesaikan. Jangan menambahkan sleep panjang.
- Untuk retry, buat service menolak terlebih dahulu lalu berhasil; periksa alert dan data hasil retry.
- Tes empty harus memeriksa pesan fitur dan tidak adanya footer pagination, mengikuti kontrak BaseTable.
- Pertahankan atau tambahkan bukti respons lama tidak menimpa hasil terbaru bila jalur fetch/state disentuh. Jangan menghapus requestSequence demi mempermudah tes.
- Pada tes pembayaran yang membuka detail, lengkapi mock `detail` sesuai kebutuhan modal. Jika menguji Penyesuaian, tambahkan mock `adjust` yang saat planning belum ada pada mock tes pembayaran.
- Jangan menguji transaksi nyata pada server produksi. Alur mutasi dapat diuji dengan mock atau data uji yang aman di lingkungan pengembangan.

## 7. Perintah verifikasi

Jalankan dari folder `D:\PROJECT\Selanga\Frontend`, bukan root repository:

```powershell
npm.cmd run test -- src/components/Table/__tests__/BaseTable.spec.ts src/modules/Administrator/SistemLogPlatform/__tests__/SistemLogPlatform.spec.ts src/modules/Administrator/RiwayatPembayaranLangganan/__tests__/RiwayatPembayaranLangganan.spec.ts src/utils/__tests__/tablerIcon.spec.ts src/views/administrator/components/widgets/Sidebar/__tests__/navigationIcons.spec.ts
npm.cmd run type-check
npm.cmd run build
```

Jalankan perintah satu per satu dan catat exit code serta ringkasan hasil. Jika type-check/build sudah gagal sebelum perubahan atau karena file lain, catat pesan dan lokasi sebenarnya; jangan menyebut pemeriksaan tersebut lulus dan jangan memperluas issue untuk memperbaiki seluruh repository tanpa kaitan.

Jika dependency belum tersedia, gunakan alur instalasi dependency repository yang berlaku. Jangan mengubah package.json/lockfile hanya demi migrasi tabel atau alias ikon ini.

## 8. Verifikasi manual dan acceptance criteria

Gunakan akun administrator pengembangan dan data uji yang memadai. Jangan menganggap tes unit sebagai bukti visual browser.

- [ ] System Log Sekolah dan System Log Administrator menggunakan BaseTable dari komponen pemilik bersama.
- [ ] Riwayat Pembayaran Langganan menggunakan BaseTable, bukan tabel HTML lokal.
- [ ] Header/baris, skeleton, empty state, dan pagination konsisten dengan komponen BaseTable existing.
- [ ] Seluruh kolom pada bagian 5 terbaca dan tombol Lihat membuka record yang benar.
- [ ] Tidak ada tombol CRUD, nomor baris, kolom Aksi, pencarian, atau footer pagination ganda.
- [ ] Filter existing dapat diterapkan, direset, dan dimuat ulang; page kembali ke 1 ketika Terapkan/Reset.
- [ ] Log tetap menggunakan limit 20; pembayaran limit 10; total berasal dari API.
- [ ] Pagination berfungsi pada data lebih dari satu halaman dan tidak mengulang request akibat event ganda.
- [ ] Loading, sukses, kosong, gagal, dan retry dapat dibedakan; error tetap terlihat sebagai alert.
- [ ] Pemisahan scope log dan pilihan sekolah sesuai invariant.
- [ ] Summary pembayaran tetap independen dari filter/list; nilai nominal tidak kehilangan presisi.
- [ ] Catat Pembayaran dan Penyesuaian dapat dibuka; detail dan refresh setelah perubahan tetap bekerja dengan data uji/mock.
- [ ] Navigasi Perpanjang dari Daftar Sekolah tetap membawa schoolId ke alur pencatatan pembayaran.
- [ ] Ikon tab pembayaran tampil sebagai IconCash, bukan fallback tanda tanya, pada tab aktif dan nonaktif.
- [ ] Ikon tab lain, termasuk pada dashboard sekolah yang memakai resolver sama, tidak rusak.
- [ ] Light/dark mode dan layar sempit/lebar sudah diperiksa; pagination tidak ikut hilang dalam scroll horizontal tabel.
- [ ] Tes terarah, type-check, dan build berhasil, atau kegagalan baseline/lingkungan dijelaskan secara spesifik.
- [ ] Tidak ada perubahan backend, seed, schema, database, atau kontrak API yang tidak diperlukan.

## 9. Cakupan file dan hal yang tidak dikerjakan

File implementasi utama: dua pemilik tabel dan `Frontend/src/utils/tablerIcon.ts`. File tes mengikuti bagian 6. `BaseTable.vue` hanya perlu berubah jika pemeriksaan visual membuktikan toolbar kosong perlu ditangani pada komponen pemiliknya.

Tidak termasuk migrasi seluruh tabel aplikasi, redesign form filter, penambahan export/sorting/per-page selector, perubahan modal, fitur log baru, perubahan perhitungan langganan, atau standardisasi seluruh katalog ikon. Halaman Sistem Log dashboard sekolah berbeda dari tab administrator “System Log Sekolah” dan tidak ikut dimigrasikan dalam issue ini.

Tidak diperlukan migrasi database maupun sinkronisasi seed navigasi untuk rencana ini. Jika temuan runtime mengharuskan pekerjaan tambahan, jelaskan bukti serta perubahan minimal yang diperlukan sebelum memperluas cakupan.

## 10. Bukti penyelesaian dan rollback

Laporan implementasi harus menyebutkan:

1. File yang berubah dan hasil perilakunya.
2. Hasil tes, type-check, build, serta pemeriksaan browser yang benar-benar dijalankan.
3. Bukti tiga tab menggunakan BaseTable dan ikon pembayaran terpetakan ke IconCash.
4. Keterbatasan yang belum diverifikasi, misalnya backend/akun browser tidak tersedia.

Rollback cukup mengembalikan perubahan frontend issue ini melalui prosedur version control repository, tanpa menghapus pekerjaan lain. Tidak ada rollback database karena tidak ada perubahan data/schema. Jika perubahan shared BaseTable dilakukan, periksa dampaknya pada pemanggil lain saat rollback. Deploy, commit, dan push mengikuti instruksi pengguna pada sesi implementasi, bukan dilakukan saat menyusun planning.
