# Issue 082 — Perbaiki form Build APK Sekolah yang hanya menampilkan judul

Tanggal: 29 November 2026.
Status: **RELEASE PREPARED — patch dan tes lokal terverifikasi; push seluruh perubahan kode diotorisasi pengguna pada 30 November 2026, hasil CI/deploy menyusul**.
Repository: `D:\PROJECT\Selanga`.
Area: frontend administrator, Daftar Sekolah, modal Build APK Sekolah.

## 1. Tujuan dan hasil yang harus terlihat

Ketika administrator membuka Build APK pada salah satu sekolah, modal harus
menampilkan indikator loading, lalu form konfigurasi setelah API berhasil.
Jika API gagal, tampilkan pesan error yang bisa dibaca pengguna. Modal tidak
boleh berhenti pada judul dan identitas sekolah tanpa penjelasan.

Form yang sudah ada meliputi nama aplikasi, versi, App ID, build number berikutnya,
warna, unggahan logo/ikon, metadata signer, serta tombol Simpan & Build. Riwayat
dan status job mengikuti data API yang tersedia. Jangan membuat ulang fitur tersebut.

## 2. Fakta awal yang sudah dibuktikan

1. Screenshot pengguna menunjukkan modal hanya berisi judul `Build APK Sekolah`,
   identitas sekolah, dan tombol tutup; isi form/loading/error tidak muncul.
2. Parent `Daftar_sekolah.vue` memasang komponen melalui
   `v-if="selectedBuildSekolah"`, dengan prop `open` mengikuti `showBuildModal`.
   Komponen dapat pertama kali dibuat dalam keadaan sudah terbuka.
3. Sebelum perbaikan, `watch(..., { immediate: true })` didaftarkan sebelum
   deklarasi `const stopPolling` dan `const load` di dalam `<script setup>`.
4. Callback immediate berjalan saat pendaftaran watcher. Pemanggilan pertama
   `stopPolling()` menghasilkan:

   ```text
   ReferenceError: Cannot access 'stopPolling' before initialization
   ```

5. Eksekusi berhenti sebelum `load()`. `config` tetap null dan `isLoading` tetap
   false. Template masih dapat menampilkan header, tetapi tidak menampilkan form.
6. Tes mounting komponen pada kondisi `open: true` membuktikan kegagalan tersebut.
   Sebelum patch, ketiga tes gagal. Setelah watcher dipindahkan ke bawah seluruh
   fungsi yang dibutuhkan, ketiga tes lulus.

Penyebab ini berada pada inisialisasi frontend. Jangan menebak bahwa keystore,
Flutter SDK, database, atau container builder perlu diubah untuk memperbaiki
modal kosong ini. Jika setelah patch ditemukan error API lain, gunakan bukti
request/response untuk menentukan penyebabnya secara terpisah.

## 3. File yang menjadi acuan

| File | Fungsi |
| --- | --- |
| `Frontend/src/modules/Administrator/Daftar_sekolah/components/SchoolAppBuildModal.vue` | Watcher, loading, form, polling, dan riwayat build |
| `Frontend/src/modules/Administrator/Daftar_sekolah/components/__tests__/SchoolAppBuildModal.spec.ts` | Tiga tes regresi yang sudah ditambahkan secara lokal |
| `Frontend/src/modules/Administrator/Daftar_sekolah/Daftar_sekolah.vue` | Pemasangan modal dan prop sekolah/open |
| `Frontend/src/service/administrator/schoolAppBuilds.ts` | API konfigurasi, riwayat, enqueue, status, log, dan unduhan |
| `Frontend/vitest.config.ts` | Konfigurasi tes Vue dengan jsdom |

Perubahan lokal yang sudah tersedia:

- Watcher immediate dipindahkan ke akhir script, setelah `load`, `startPolling`,
  `stopPolling`, dan helper yang dipanggilnya selesai diinisialisasi.
- Perilaku watcher tetap sama; bukan diganti dengan mekanisme pengambilan data baru.
- Tiga tes menguji form berhasil dimuat, loading saat request tertunda, dan pesan
  error saat API gagal.
- Perbaikan ini belum menjadi bagian release production Issue 081.

## 4. Aturan kerja untuk AI pelaksana

1. Kerjakan langkah di bawah secara berurutan. Baca kode aktual terlebih dahulu;
   jangan menganggap patch belum ada dan menambah perbaikan duplikat.
2. Jangan terlalu banyak bertanya. Untuk pilihan teknis rutin, ikuti pola repo
   dan ambil keputusan paling sederhana yang memenuhi tujuan issue.
3. Jika menemukan langkah belum selesai pada tiga putaran pengecekan, langsung
   selesaikan dan verifikasi bagian yang terdampak. Jangan hanya menuliskannya
   sebagai saran atau mengaku DONE saat bukti masih kurang.
4. Pertanyaan hanya diperlukan jika ada keputusan material yang tidak bisa
   ditentukan dari repo, akses yang benar-benar tidak tersedia, atau tindakan
   terhadap data/production yang belum diotorisasi. Pembuatan issue ini sendiri
   bukan perintah untuk mengubah data production atau memulai job APK nyata.
5. Workspace berisi perubahan pekerjaan lain, termasuk Issue 079/080. Periksa
   `git status` dan diff; jangan memakai `git add .`, membuang perubahan pengguna,
   atau menyertakan file lain tanpa kebutuhan Issue 082.
6. Tidak perlu migrasi database, perubahan seed, mengganti BaseModal, merombak
   desain form, mengubah antrean backend, atau mengubah konfigurasi keystore.
7. Jangan menjalankan build pada masing-masing putaran audit. Gunakan tes terarah
   selama perbaikan; build release dilakukan sekali pada tahap akhir.

## 5. Tahap A — pastikan baseline dan alur eksekusi

1. Buka repo, baca instruksi repository yang berlaku, lalu periksa status Git.
2. Baca empat file source pada tabel bagian 3 dan tes modal yang sudah ada.
3. Telusuri alur: klik Build APK → sekolah dipilih → komponen dibuat → watcher
   immediate → reset state/polling → `load()` → API config/history → render.
4. Pastikan watcher saat ini terdaftar setelah fungsi yang dipanggilnya siap.
   Periksa juga `load()` yang dapat memanggil `startPolling()` setelah respons API.
5. Cocokkan diff lokal dengan perbaikan yang dijelaskan pada bagian 3. Pertahankan
   patch yang benar; tidak perlu mengembalikan bug hanya untuk mengulang bukti lama.

Hasil tahap A: penyebab dan cakupan patch dipahami, serta file pekerjaan lain
teridentifikasi agar tidak ikut commit.

## 6. Tahap B — lengkapi perbaikan pada layer yang benar

1. Pertahankan pendaftaran watcher setelah seluruh fungsi yang diperlukan selesai
   diinisialisasi. Jangan hanya memindahkan `stopPolling` sementara `load` masih
   belum siap saat callback immediate berjalan.
2. Pertahankan `{ immediate: true }` agar modal yang pertama kali dibuat dengan
   `open: true` tetap memuat konfigurasi tanpa menunggu perubahan prop berikutnya.
3. Pertahankan sumber watch untuk `props.open` dan `props.school.id` agar sekolah
   yang dipilih tetap menentukan data yang dimuat.
4. Pertahankan pengamanan existing: `requestSequence`, penghentian timer polling,
   cleanup saat unmount, dan pengecekan modal masih terbuka sebelum update polling.
5. Pertahankan loading, penanganan error API, form, status/history, dan kontrol
   penyimpanan/enqueue existing. Jangan membuat job otomatis saat modal dibuka.
6. Jika kode aktual sudah memenuhi langkah 1–5, lanjutkan ke tes tanpa refactor.

Hasil tahap B: modal bisa memulai pengambilan konfigurasi saat pertama dibuka,
tanpa error inisialisasi dan tanpa mengubah perilaku build yang sudah tersedia.

## 7. Tahap C — tes terarah sebelum build

Gunakan pola tes Vue yang sudah digunakan repo: `createApp`, jsdom, mock service,
dan penantian pembaruan async. Tidak perlu menambah dependency pengujian baru.

Jalankan dari direktori `D:\PROJECT\Selanga\Frontend`:

```powershell
npx.cmd vitest run src/modules/Administrator/Daftar_sekolah/components/__tests__/SchoolAppBuildModal.spec.ts
```

Pastikan ketiga skenario berikut benar-benar diuji:

1. **Berhasil:** mount dengan `open: true`; config dan history dipanggil untuk ID
   sekolah yang tepat; tidak ada error Vue; form dan nilai nama aplikasi muncul;
   tombol Simpan & Build tersedia.
2. **Masih memuat:** tahan Promise konfigurasi; teks `Memuat konfigurasi...`
   terlihat dan form belum ada; setelah Promise selesai, form tampil.
3. **API gagal:** mock penolakan request; elemen `role="alert"` menampilkan pesan
   error dan loading berhenti. Modal tidak menjadi header kosong tanpa penjelasan.

Tes harus gagal jika bug inisialisasi dikembalikan. Jangan memakai tes pencocokan
teks source untuk menggantikan mounting komponen. Cleanup komponen dan DOM setelah
setiap tes agar Teleport tidak meninggalkan elemen dari skenario sebelumnya.

Jika mengubah perilaku lain, tambahkan tes hanya untuk perubahan tersebut, misalnya
cleanup timer jika implementasi polling ikut berubah. Jangan memperluas suite
tanpa alasan atau menjalankan tes seluruh backend untuk patch frontend ini.

## 8. Tiga putaran pengecekan — kerjakan kekurangan langsung

Lakukan **tepat tiga putaran review**, dengan fokus berbeda. Ini bukan perintah
untuk menjalankan seluruh tes atau build sebanyak tiga kali.

### Putaran 1/3 — akar penyebab dan cakupan

1. Cocokkan urutan inisialisasi dengan alur parent yang memasang modal sudah terbuka.
2. Pastikan config/history benar-benar dipanggil dan form tampil pada tes berhasil.
3. Pastikan patch tidak menyertakan perubahan Issue 079/080 atau backend yang tidak perlu.
4. Langsung perbaiki kekurangan; jalankan kembali tes terarah jika kode berubah.

### Putaran 2/3 — loading, error, dan siklus hidup

1. Periksa bukti request tertunda dan API gagal dari tes tahap C.
2. Periksa reset state, `requestSequence`, penutupan modal, cleanup polling, dan
   perlindungan respons lama agar patch urutan tidak menghilangkan kontrol existing.
3. Pastikan membuka modal tidak menjalankan saveConfig, upload, atau enqueue build.
4. Langsung perbaiki celah yang terbukti berada dalam cakupan issue; tambahkan tes
   regresi yang diperlukan jika perilaku baru harus diperbaiki.

### Putaran 3/3 — regresi dan kesiapan rilis

1. Periksa bahwa field konfigurasi, signer, riwayat, status/log, dan tombol existing
   tetap berada di template; jangan mengubah data pengguna demi menguji rendering.
2. Periksa diff akhir, hasil tes, dan bahwa status belum diklaim production selesai.
3. Pastikan hanya file Issue 082 yang akan diikutkan, serta pilih satu jalur build
   final pada bagian 9 sebelum menjalankannya.
4. Selesaikan sisa pekerjaan yang ditemukan. Tidak perlu memulai tiga putaran baru;
   cukup verifikasi ulang bagian yang benar-benar berubah.

Catat tiap putaran dengan format: **yang diperiksa → temuan → tindakan → bukti**.
Jika tidak ada kekurangan, tulis hasilnya dengan jelas tanpa mengarang perubahan.

## 9. Tahap D — build sekali di akhir

Setelah patch stabil, tes lulus, dan tiga putaran review selesai, pilih satu jalur:

- **Pekerjaan lokal tanpa rilis:** jalankan `npm.cmd run build` dari `Frontend`
  sekali. Jangan build backend, Docker lokal, Flutter APK, atau AAB.
- **Rilis lewat CI yang sudah diotorisasi:** gunakan satu run CI final sebagai
  build release. Jangan menjalankan build frontend lokal terlebih dahulu untuk
  target yang sama. Ikuti workflow aktual; jika workflow existing membangun image
  lain juga, laporkan apa yang benar-benar dijalankan tanpa mengubah workflow
  Issue 080 sebagai bagian patch ini.

Build tidak boleh diulang untuk setiap putaran pengecekan. Jika build benar-benar
gagal, perbaiki penyebab dan retry seperlunya; laporkan percobaan gagal dan retry
secara jujur. Jangan menyebut beberapa invocation sebagai satu build.

Jika setelah build source aplikasi harus berubah lagi, hasil build lama bukan bukti
source baru; lakukan validasi yang diperlukan dan jelaskan alasan pengulangannya.

## 10. Tahap E — rilis dan pemeriksaan production bila diotorisasi

1. Stage hanya patch modal, tes terkait, dan dokumentasi Issue 082. Review staged diff.
2. Commit/push sesuai otorisasi sesi. Gunakan jalur build final yang dipilih pada
   bagian 9; jangan memicu pipeline untuk tiap putaran review.
3. Tunggu hasil CI sampai selesai. Jika gagal, identifikasi tahap dan error nyata
   sebelum melakukan koreksi; jangan langsung mengubah keystore atau data sekolah.
4. Verifikasi revision frontend production sesuai commit aplikasi yang dirilis.
5. Dengan sesi administrator yang sah, buka Daftar Sekolah dan modal Build APK:
   loading tampil bila request belum selesai, lalu form menampilkan konfigurasi
   sekolah yang dipilih. Pastikan tidak ada ReferenceError yang disebut di bagian 2.
6. Tutup lalu buka kembali modal; jika ada sekolah lain yang dapat diakses, pastikan
   data mengikuti sekolah yang dipilih. Jangan membuat sekolah atau job APK hanya
   demi langkah ini. Jangan klik Simpan & Build pada production untuk tes rendering.
7. Jika tidak tersedia sesi browser administrator, jangan menebak kredensial atau
   mengklaim verifikasi UI production selesai. Laporkan batas verifikasi secara
   spesifik: tes komponen, build, revision, dan hal yang belum diperiksa langsung.

## 11. Acceptance criteria dan laporan akhir

- [x] Penyebab modal kosong dibuktikan dengan tes komponen sebelum patch.
- [x] Patch lokal menghindari pemanggilan fungsi sebelum inisialisasi.
- [x] Tiga tes awal untuk sukses/loading/error API lulus setelah patch lokal.
- [x] AI pelaksana memverifikasi keadaan source dan hasil tes pada revision yang dikerjakan.
- [x] Kontrol existing untuk sekolah terpilih, polling, dan stale response tetap terjaga.
- [x] Tiga putaran review dicatat; kekurangan yang ditemukan langsung ditangani.
- [x] Satu tahap build final dijalankan setelah review; invocation dicatat transparan.
- [ ] Commit/push/deploy diselesaikan jika diotorisasi; jika belum, statusnya dinyatakan jelas.
- [x] Hasil pemeriksaan production atau batas aksesnya dicatat tanpa klaim yang tidak terbukti.

Laporan akhir harus memisahkan kondisi **lokal**, **tes/build**, **Git/CI**, dan
**production**. Jangan mengubah status menjadi DONE production hanya karena tiga
tes lulus. Cantumkan file yang berubah, hasil tes, jalur build yang dipakai,
commit/run CI jika ada, serta sisa kendala yang konkret.

## 12. Catatan pelaksanaan AI pada 30 November 2026

### Putaran 1/3 — akar penyebab dan cakupan

- **Yang diperiksa:** alur parent yang membuat modal sudah dalam keadaan
  terbuka, urutan deklarasi `load`/`startPolling`/`stopPolling`, watcher, dan
  tiga tes awal.
- **Temuan:** watcher sudah berada setelah seluruh fungsi yang dipanggilnya
  selesai diinisialisasi. Tes belum secara eksplisit membuktikan bahwa membuka
  modal tidak menjalankan operasi tulis.
- **Tindakan:** menambahkan mock dan assertion bahwa `saveConfig`, `uploadAsset`,
  dan `enqueue` tidak dipanggil saat modal pertama kali dimuat.
- **Bukti:** tes terarah lulus setelah perubahan test, `3/3` tes.

### Putaran 2/3 — loading, error, dan siklus hidup

- **Yang diperiksa:** indikator loading dan error, `requestSequence`, reset state,
  penghentian timer saat close/unmount, pengecekan `props.open` sebelum update
  polling, serta jalur enqueue hanya dari aksi submit.
- **Temuan:** tidak ada celah tambahan dalam cakupan Issue 082; pengaman existing
  tetap utuh.
- **Tindakan:** tidak mengubah source pada putaran ini.
- **Bukti:** tiga tes tetap lulus dan inspeksi alur menunjukkan respons lama tidak
  diterapkan setelah sequence berubah atau modal ditutup.

### Putaran 3/3 — regresi dan kesiapan rilis

- **Yang diperiksa:** diff akhir, field konfigurasi, signer, riwayat, status/log,
  tombol Simpan & Build, serta pemisahan file Issue 079/080.
- **Temuan:** tidak ada field atau kontrol existing yang hilang; perubahan source
  hanya relokasi watcher. File Issue 082 adalah modal, tes regresinya, dan dokumen
  ini.
- **Tindakan:** menjalankan satu jalur build lokal final tanpa mengubah source
  setelahnya.
- **Bukti:** `npm.cmd run build` dari `Frontend` berhasil, `8186` modul
  ditransformasi dan build selesai dalam `47.05` detik. Build menampilkan warning
  aset runtime `/images/pattern1.png`, ukuran chunk, dan browser data lama; tidak
  ada error build.

### Kondisi akhir

- **Lokal:** perbaikan inisialisasi watcher dan tiga tes regresi tersedia di
  working tree.
- **Tes/build:** `npx.cmd vitest run
  src/modules/Administrator/Daftar_sekolah/components/__tests__/SchoolAppBuildModal.spec.ts`
  lulus `3/3`. Satu `npm.cmd run build` frontend lulus.
- **Git/CI:** belum ada commit, push, deploy, atau run CI untuk Issue 082. Banyak
  perubahan Issue 079/080 juga berada di working tree dan tidak disertakan.
- **Production:** belum diverifikasi langsung karena tidak ada sesi browser
  administrator yang diberikan dalam pekerjaan ini. Tidak ada sekolah, job APK,
  atau data production yang dibuat atau diubah untuk pengujian.

### Persiapan rilis seluruh perubahan kode — 30 November 2026

- Pengguna meminta seluruh perubahan kode lokal dipush, termasuk pekerjaan
  Issue 079 dan modal Issue 082. Pemisahan scope pada catatan sesi sebelumnya
  tidak lagi membatasi rilis ini.
- Tes modal dijalankan ulang dan lulus 3/3. Backend type-check
  `npx.cmd tsc --noEmit -p tsconfig.build.json` exit 0.
- Review menemukan interceptor pagination baru menolak cursor log APK awal
  (`cursor=0`). Batas cursor diperbaiki menjadi non-negatif, disertai tes yang
  menerima nol dan tetap menolak cursor negatif/pecahan.
- `npm.cmd run type-check` frontend exit 1 dengan error pada berkas lain,
  antara lain CKEditor, SekolahMetaModal, LaporanUmum, store/test, dan tipe
  plugin Vite/Vitest. Pemeriksaan ini tidak diklaim lulus; tidak ada error
  yang terlapor pada modal atau service laporan yang diubah.
- Percobaan seluruh suite backend berhenti exit 1 tanpa ringkasan Jest;
  tidak diklaim lulus. Verifikasi rilis dilanjutkan dengan daftar eksplisit
  seluruh 35 suite backend yang berubah/baru, satu worker dan batas memori
  daur ulang worker 512 MB: exit 0, 35/35 suite dan 317/317 tes lulus.
- Build release menggunakan satu push final dan workflow CI existing;
  tidak ada Docker build lokal atau build APK/AAB.
- File upload runtime yang terhapus, cache Python, output verifikasi, dan
  skrip sementara tidak disertakan dalam commit source.
