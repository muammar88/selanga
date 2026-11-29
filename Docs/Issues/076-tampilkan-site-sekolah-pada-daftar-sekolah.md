# Issue 076 — Tampilkan Site sekolah pada Daftar Sekolah administrator

Tanggal: 27 November 2026.
Status: **DONE** — implementasi, tiga putaran pemeriksaan, tes terarah, dan build final selesai.
Root kerja: `D:\PROJECT\Selanga`.

## 1. Tujuan dan masalah

Pada halaman **Administrator → Daftar Sekolah**, administrator harus dapat melihat Site yang terhubung ke setiap sekolah. Tampilkan nama Site dan alamat situs yang dapat dibuka di tab baru. Administrator tidak perlu membuka halaman lain untuk mengetahui situs milik sekolah tersebut.

Temuan pembacaan kode saat issue dibuat:

| Temuan | Lokasi | Dampak |
| --- | --- | --- |
| Model Sekolah sudah memiliki `site_id` dan relasi `site` ke model Site. | `Backend/prisma/schema.prisma` | Sumber data sudah tersedia; tidak perlu membuat kolom database baru. |
| Model Site memiliki `id`, `name`, `url`, `ssl`, dan `type`. `url` dan `ssl` bertipe string nullable. | Schema yang sama | Tampilan harus menangani alamat kosong dan memilih alamat dengan benar. |
| Seed menyimpan alamat HTTP di `url` dan HTTPS di `ssl`, termasuk domain lokal dengan port. | `Backend/seeds/site.seed.ts` | Jangan menganggap `ssl` sebagai boolean atau menghilangkan port saat membuka tautan. |
| `SekolahService.findAll()` mengambil sekolah tanpa menyertakan relasi Site, lalu memetakan hasil ke DTO respons manual. | `Backend/src/administrator/sekolah/sekolah.service.ts` | Sekadar menambahkan kolom UI tidak cukup; API harus menyertakan data Site dalam pemetaan respons. |
| Tabel belum memiliki kolom Site dan interface lokal Sekolah belum memiliki properti Site. | `Frontend/src/modules/Administrator/Daftar_sekolah/Daftar_sekolah.vue` | Administrator belum dapat melihat situs sekolah dari daftar. |

Verifikasi kembali kode saat pelaksanaan. Temuan ini bukan permintaan mengubah seluruh pengelolaan domain atau tenant.

## 2. Instruksi wajib untuk AI pelaksana

1. Baca issue sampai selesai, instruksi repository yang berlaku, `git status`, dan diff file sasaran sebelum mengedit. Jangan menimpa pekerjaan pengguna atau memulihkan file upload yang sedang dihapus oleh pekerjaan lain.
2. Telusuri alur database → service → respons API → service frontend → tabel sebelum membuat perubahan. Jika kebutuhan sudah terpenuhi, gunakan implementasi tersebut dan verifikasi kesesuaiannya.
3. Implementasikan seluruh cakupan issue. Jangan berhenti setelah menjelaskan solusi atau membuat daftar kekurangan.
4. **Jangan terlalu banyak bertanya.** Gunakan keputusan default dalam issue ini dan pola repository untuk pilihan rutin. Pertanyaan hanya diperlukan bila ada keputusan material tentang keamanan/data/publik yang belum diotorisasi atau akses yang benar-benar diperlukan dan belum tersedia. Kerjakan bagian independen sambil menunggu jika memungkinkan.
5. **Wajib melakukan tiga putaran pemeriksaan setelah implementasi awal.** Pada setiap putaran, cocokkan hasil dengan issue ini. Jika ada pekerjaan yang belum selesai atau temuan yang masih dalam cakupan, langsung kerjakan lalu periksa ulang bagian terdampak. Jangan hanya mencatatnya sebagai saran untuk pengguna.
6. Tiga putaran tersebut adalah audit kode, tes terarah, dan pemeriksaan perilaku; **bukan tiga kali build**. Jangan mengulang tes yang sama jika tidak ada perubahan atau ketidakpastian baru.
7. **Build hanya pada satu tahap final setelah ketiga putaran selesai: satu invocation build Backend dan satu invocation build Frontend.** Jangan build pada implementasi awal, setiap langkah, atau setiap putaran audit. Jangan menjalankan build APK, Flutter, Docker, atau build deployment untuk issue ini.
8. Jika build final gagal, laporkan status gagal/blocker dan bukti error dengan jujur. Perbaikan yang jelas tetap dikerjakan dan diverifikasi secara terarah, tetapi jangan menjalankan build kedua secara otomatis. Laporkan bila perubahan terakhir belum dibuktikan oleh build. Jangan meminta izin build ulang sekadar untuk menutup laporan.
9. Hindari dependency baru, migration, endpoint baru, atau abstraksi umum yang tidak diperlukan. Pertahankan otorisasi administrator dan kontrak respons existing.
10. Tugas ini hanya implementasi lokal, pengujian, dan dokumentasi hasil. Tidak mencakup deploy, perubahan data produksi, commit, atau push otomatis.

## 3. Batas cakupan dan keputusan default

- Tambahkan satu kolom **Site** pada tabel Daftar Sekolah, dekat kolom Nama Sekolah (default: sesudah Nama Sekolah).
- Isi kolom: nama Site dan **URL lengkap yang terlihat langsung** di bawahnya, misalnya `https://sekolah.example/`. Jangan hanya menampilkan domain, ikon, atau tombol “Buka situs”. Nama Site ditampilkan sebagai teks biasa yang di-escape Vue.
- Klik alamat membuka situs di tab baru dengan `target="_blank"` dan `rel="noopener noreferrer"`.
- Data berasal dari relasi `Sekolah.site`. Jangan menebak domain dari username, nama sekolah, UUID, atau domain halaman administrator.
- Tidak menambah form pemilihan Site, fitur edit Site, filter baru, atau pencarian berdasarkan Site. Search existing harus tetap berfungsi.
- Tidak mengubah relasi sekolah–Site, seed, CORS, router domain, autentikasi, atau kebijakan tenant.
- Site dapat direferensikan lebih dari satu sekolah menurut schema saat ini. Jangan mengasumsikan relasinya satu-ke-satu atau memodifikasi datanya.
- Tidak perlu migrasi database; model existing sudah mencukupi.

## 4. Langkah 1 — Periksa sumber data dan kontrak existing

1. Baca model `Site` dan `Sekolah` di schema, lalu contoh `url`/`ssl` pada seed. Tidak perlu menjalankan seed.
2. Baca `findAll()` dan controller daftar sekolah untuk memastikan rute serta envelope respons aktual.
3. Baca `Frontend/src/service/administrator/sekolah.ts` untuk memastikan halaman mengambil `response.data.list` dari hasil service seperti saat ini.
4. Baca `Daftar_sekolah.vue` dan `Frontend/src/components/Table/BaseTable.vue`, khususnya definisi kolom, slot cell, scroll, pagination, dan penanganan loading/empty.
5. Periksa helper URL yang sudah ada. Gunakan bila perilakunya sesuai aturan keamanan dan pemilihan alamat pada langkah 3; jangan mengubah helper global secara sembarangan.
6. Baca tes existing di `Backend/src/administrator/sekolah/sekolah.service.spec.ts` serta pola Vitest di frontend. Pilih tes terarah yang membuktikan kontrak baru.

Hasil langkah ini: pelaksana memahami titik perubahan dan tidak membuat fetch Site per baris atau endpoint tambahan.

## 5. Langkah 2 — Sertakan Site dalam respons daftar sekolah

1. Perluas query Prisma daftar sekolah dengan relasi `site`, memilih field yang dibutuhkan saja: `id`, `name`, `url`, `ssl`.
2. Sertakan properti `site` pada pemetaan setiap elemen `data.list`, dengan kontrak berikut:

   ```ts
   site: {
     id: number;
     name: string | null;
     url: string | null;
     ssl: string | null;
   } | null;
   ```

3. Gunakan `null` bila data relasi tidak tersedia. Schema saat ini mewajibkan relasi, tetapi respons/UI tetap perlu tahan terhadap fixture lama atau data tidak lengkap. Tidak perlu melonggarkan schema.
4. Pertahankan field lama, format subscription, `deletionPending`, `deletion`, total, urutan, search, dan pagination. Jangan mengganti respons menjadi row Prisma mentah yang dapat membocorkan field sensitif sekolah.
5. Ambil relasi dalam query daftar; jangan menjalankan satu query Site tambahan untuk setiap sekolah (pola N+1).
6. Jangan mengubah endpoint detail atau create/update kecuali ada ketergantungan nyata dari perubahan ini; dokumentasikan bila diperlukan.

Hasil langkah ini: setiap row API memiliki informasi Site yang benar tanpa mengubah makna field lama.

## 6. Langkah 3 — Aturan memilih alamat situs yang aman

Gunakan satu aturan kecil di lapisan frontend pemilik tampilan, atau helper existing yang sesuai. Jangan duplikasi logika pemilihan alamat di banyak tempat.

1. Urutan kandidat: nilai `site.ssl` terlebih dahulu, lalu `site.url`. Trim spasi di awal/akhir setiap kandidat.
2. Parse kandidat dengan API native `URL` tanpa base URL. Kandidat harus berupa URL absolut dengan protokol `http:` atau `https:` dan hostname tidak kosong. Tolak URL dengan username/password tersemat.
3. Jika kandidat pertama kosong/tidak valid, periksa kandidat berikutnya. Nama field `ssl` tidak cukup untuk membuat URL dipercaya.
4. Jangan membuat `href` dari `javascript:`, `data:`, `file:`, URL relatif, atau nilai yang tidak dapat diparse. Jangan otomatis menambahkan protokol pada teks rusak atau domain tanpa protokol. Tampilkan fallback yang jujur bila tidak ada kandidat valid.
5. Simpan alamat lengkap hasil validasi untuk `href`, termasuk port serta path/query/hash bila memang ada. Jangan menghapus port lokal atau memaksa HTTPS pada alamat HTTP yang valid.
6. Label tautan wajib menampilkan URL lengkap hasil validasi/normalisasi yang sama dengan `href`, termasuk protokol, port, serta path/query/hash bila ada. Jangan memakai `URL.host` saja. Nama/label harus dirender dengan interpolasi Vue, tanpa `v-html`.
7. Validasi ini hanya membentuk tautan browser. Jangan melakukan request server ke alamat Site atau melakukan pengecekan jaringan setiap row.

## 7. Langkah 4 — Tampilkan kolom Site dan kondisi kosong

1. Tambahkan tipe Site ke model row daftar sekolah. Sesuaikan tipe di service jika kontrak row memang sudah dipusatkan di sana; jangan memperluas tipe publik sekolah yang tidak terkait hanya untuk memenuhi tipe lokal administrator.
2. Tambahkan kolom **Site** dan slot cell mengikuti pola `BaseTable` existing.
3. Tampilkan nama Site. Jika nama kosong/null/whitespace, tampilkan **Nama site belum tersedia**.
4. Tampilkan URL lengkap terpilih sebagai teks tautan yang jelas dapat diklik di bawah nama Site. URL harus terlihat tanpa hover atau membuka modal. Sediakan fokus keyboard yang terlihat dan teks/label yang memberi konteks bahwa situs dibuka di tab baru.
5. Jika Site tidak tersedia (`null`/undefined), tampilkan **Site belum tersedia** tanpa tautan.
6. Jika Site ada tetapi kedua alamat kosong, tampilkan **URL belum tersedia** di bawah nama.
7. Jika tidak ada alamat valid dan setidaknya satu alamat berisi teks, tampilkan **URL tidak valid** di bawah nama; tidak boleh ada tautan aktif untuk nilai tersebut.
8. Atur ulang lebar kolom yang sebelumnya berjumlah 100% agar kolom baru tidak membuat teks atau tombol aksi bertumpuk. URL panjang harus wrap agar tetap terbaca lengkap; jangan menggantinya dengan elipsis atau hanya tooltip. Gunakan pola scroll tabel existing untuk layar sempit.
9. Pastikan nama sekolah, logo, alamat, subscription, Theme Path, seluruh tombol aksi, indikator penghapusan, search, pagination, loading, dan empty state tetap berfungsi.

Contoh hasil untuk row dengan Site `Sekolah Contoh`, `url=http://sekolah.example`, dan `ssl=https://sekolah.example`:

```text
Nama Sekolah       Site
Sekolah Contoh     Sekolah Contoh
                   https://sekolah.example/ ↗
```

`href` contoh tersebut adalah `https://sekolah.example/` hasil normalisasi `URL`, bukan alamat administrator.

## 8. Langkah 5 — Bukti terarah sebelum build

Gunakan fixture uji, bukan mengubah data produksi. Tambahkan tes pada pemilik perilaku yang tepat, tanpa membuat suite besar untuk perubahan kecil ini.

### Backend

1. Tambahkan tes `findAll()` yang memastikan query menyertakan select relasi Site dan respons meneruskan Site untuk row yang sesuai.
2. Gunakan sedikitnya dua sekolah dengan Site berbeda untuk mencegah pemakaian Site pertama pada semua row.
3. Pastikan envelope `data.list`/`data.total` serta field subscription dan deletion tetap tersedia. Sertakan kondisi hasil kosong.
4. Lengkapi mock yang memang dipanggil `findAll()` seperti `sekolah.count` dan `schoolDeletionJob.findMany`; jangan menghapus logika deletion hanya agar tes lolos.
5. Jalankan tes service terkait dari direktori `Backend`, misalnya `npm.cmd test -- --runInBand src/administrator/sekolah/sekolah.service.spec.ts`. Sesuaikan dengan konfigurasi aktual bila berubah.

### Frontend

Tes pemilihan URL dan render relevan harus mencakup:

| Kasus | Hasil yang diharapkan |
| --- | --- |
| `ssl` dan `url` valid | Memilih `ssl`. |
| `ssl` kosong atau tidak valid, `url` HTTP valid | Memilih `url`; tidak memaksa HTTPS. |
| URL lokal dengan port | URL lengkap, termasuk protokol dan port, terlihat sebagai label tautan dan sesuai href. |
| Spasi tepi dan path/query/hash | Spasi ditrim, bagian URL yang valid dipertahankan. |
| Kedua alamat kosong | Tidak ada link; `URL belum tersedia`. |
| `javascript:`, `data:`, URL relatif, domain tanpa protokol, atau kredensial tersemat | Kandidat ditolak; coba fallback aman atau tampilkan `URL tidak valid`. |
| Site tidak tersedia | `Site belum tersedia`; tidak crash. |
| Nama Site kosong | `Nama site belum tersedia`, link valid tetap dapat ditampilkan. |
| Nama Site mengandung markup | Ditampilkan sebagai teks; tidak dieksekusi. |
| Tautan tersedia | `target` dan `rel` benar; dapat diakses keyboard. |

Jalankan hanya file Vitest relevan dari `Frontend`, misalnya `npm.cmd test -- <path-file-test>`. Gunakan fasilitas yang terpasang; jangan menambah dependency testing untuk kemudahan semata. Jika render DOM belum dapat diuji otomatis dengan fasilitas existing, tes logika URL dan lakukan pemeriksaan browser untuk render, atribut, serta keyboard.

Periksa tabel dengan domain panjang, nama Site panjang, beberapa row, hasil kosong, dan layar sempit menggunakan dev server existing bila tersedia. Jika browser atau sesi administrator tidak tersedia, nyatakan keterbatasan tersebut; jangan mengklaim bukti visual atau login yang tidak dilakukan.

## 9. Tiga putaran pemeriksaan wajib

Lakukan setelah implementasi awal dan sebelum tahap build. Catat hasil tiap putaran secara singkat dalam issue ini atau laporan verifikasi yang ditautkan.

### Putaran 1 — Kelengkapan requirement dan alur data

1. Baca ulang bagian 1–7 dan cocokkan dengan diff.
2. Periksa relasi Prisma, select field, pemetaan respons, tipe frontend, dan slot kolom Site.
3. Periksa fallback nama/alamat serta tidak adanya query per row.
4. Jika ada bagian belum dikerjakan, langsung implementasikan dan jalankan tes terarah yang terdampak.

### Putaran 2 — Keamanan URL dan kasus tepi

1. Cocokkan seluruh kasus pada tabel tes frontend dengan implementasi dan bukti pengujian.
2. Periksa urutan `ssl` → `url`, penolakan protokol berbahaya, kredensial, port, fallback, serta escaping teks.
3. Periksa atribut tab baru, fokus keyboard, dan tampilan nama/domain panjang.
4. Perbaiki temuan saat itu juga. Ulangi hanya tes/pemeriksaan yang terkena perubahan.

### Putaran 3 — Regresi dan kesiapan final

1. Baca diff akhir dan acceptance criteria. Pastikan pekerjaan yang tertinggal dari putaran 1/2 sudah diselesaikan.
2. Periksa search, pagination, subscription, deletion state, serta tombol aksi tidak rusak oleh tambahan kolom.
3. Pastikan tidak ada perubahan schema/seed/data produksi, endpoint tambahan, dependency baru yang tidak perlu, atau file pengguna yang tertimpa.
4. Selesaikan temuan dalam cakupan dan ulangi pemeriksaan terdampak sebelum menyatakan audit selesai.
5. Rekam status tiga putaran secara jujur. Belum terbukti karena lingkungan terbatas harus dicatat sebagai keterbatasan, bukan dianggap lulus.

**Ketiga putaran tidak menjalankan build.** Jika putaran ketiga memerlukan perbaikan, tuntaskan perbaikan serta tes terarah lebih dahulu, baru lanjut ke tahap final.

## 10. Langkah 6 — Satu tahap build final

Setelah seluruh implementasi dan tiga putaran pemeriksaan selesai:

1. Di `D:\PROJECT\Selanga\Backend`, jalankan `npm.cmd run build` **sekali**.
2. Di `D:\PROJECT\Selanga\Frontend`, jalankan `npm.cmd run build` **sekali**.
3. Catat command, exit code, dan ringkasan hasil. Build Frontend saat ini memakai Vite; jangan menyebutnya sebagai bukti type-check lengkap bila type-check terpisah tidak dijalankan.
4. Tidak ada build di tiap putaran audit, tidak ada build kedua otomatis, dan tidak ada build APK/Docker/Flutter.
5. Jika gagal, ikuti aturan bagian 2 nomor 8. Jangan menandai DONE atau mengklaim build lulus bila source akhir belum dibuktikan.

Makna “sekali di akhir” pada issue full-stack ini: **satu tahap final dengan maksimal dua invocation total, masing-masing satu untuk Backend dan Frontend**, bukan satu build per putaran pemeriksaan.

## 11. Acceptance criteria

- [x] API daftar sekolah menyertakan Site milik row tersebut dengan field minimum yang ditentukan.
- [x] Kolom Site menampilkan nama dan tautan situs pada Daftar Sekolah administrator.
- [x] Pilihan `ssl`/`url`, URL aman, port, dan fallback sesuai aturan issue.
- [x] Data kosong/tidak valid tidak menyebabkan crash atau tautan berbahaya.
- [x] Tautan terbuka di tab baru dengan perlindungan `rel` dan akses keyboard.
- [x] Tidak ada query Site per row, perubahan data/relasi Site, atau perluasan cakupan yang tidak diperlukan.
- [x] Search, pagination, subscription, deletion, dan aksi existing tetap berfungsi.
- [x] Tes terarah dijalankan dan hasilnya dicatat; keterbatasan browser dicatat bila ada.
- [x] Tiga putaran pemeriksaan selesai; temuan dalam cakupan langsung diperbaiki.
- [x] Build hanya pada tahap final, masing-masing sekali untuk Backend dan Frontend; hasil aktual dicatat.

## 12. Format laporan akhir pelaksana

Sampaikan ringkas: perubahan utama dan file penting, hasil tes, hasil putaran 1/2/3 beserta perbaikannya, hasil dua command build final dan jumlah invocation, serta keterbatasan/blocker yang masih nyata. Perbarui status issue sesuai bukti. Jangan menandai checklist yang belum diverifikasi dan jangan menjanjikan deploy yang tidak diminta.
