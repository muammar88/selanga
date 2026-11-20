# Issue 023 — Terapkan Pola Seed Site SantrenSmart secara Aman pada Selanga

## Status dan tujuan

`IN PROGRESS` — sembilan Site fixture diselaraskan melalui upsert transaksional dengan guard benturan tenant, termasuk Site tanpa relasi, jalur import diperbaiki, 21 tes/type-check lulus, dan runner database berhasil. Artefak `Backend/dist` dibangun sebelum guard terakhir sehingga sekarang kedaluwarsa untuk source terbaru; build berikutnya memerlukan instruksi baru pengguna.

Pelajari referensi SantrenSmart, lalu perbaiki `Backend/seeds/site.seed.ts` menggunakan pola yang sesuai arsitektur Selanga: seed dapat dijalankan berulang, data site yang dimiliki seed dapat diperbarui, URL tetap kompatibel dengan pencarian domain/CORS, dan relasi sekolah tidak berubah.

Referensi hanya dibaca:

```text
D:\PROJECT\NODEJS\santrensmart\apps\Backend\prisma\seeds\site.seed.ts
```

Referensi memakai `upsert`, pemilihan domain berdasarkan lingkungan, dan log hasil. Ini acuan pola, bukan perintah menyalin dua record, domain, field atau tipe SantrenSmart secara mentah.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short`. Pertahankan perubahan pengguna. Jangan reset, restore massal, memindahkan ulang direktori seed, atau format seluruh repository.
2. **Langsung kerjakan seluruh langkah yang belum selesai dan masih dapat dikerjakan.** Jangan berhenti pada rencana, cuplikan kode, atau tawaran melanjutkan. Audit kondisi terbaru agar pekerjaan yang sudah benar tidak diulang.
3. **Jangan terlalu banyak bertanya.** Ambil keputusan teknis rutin sendiri berdasarkan issue ini. Bertanya hanya untuk keputusan material tentang domain publik, keamanan, data, biaya atau tindakan sulit dibatalkan yang belum diotorisasi.
4. Lingkup utama: seed site, jalur pemanggilan seed yang rusak, tes terarah dan dokumentasi penggunaannya. Baca konsumen domain/CORS untuk membuktikan kompatibilitas. Jangan merombak autentikasi, schema, seluruh seed domain, Frontend atau Mobile.
5. **Build hanya SATU KALI dan hanya DI AKHIR**, menggunakan `npm.cmd run build` dari `Backend`, setelah implementasi dan pemeriksaan selesai. Jangan melakukan tiga build, build per tahap, build Frontend/Mobile/Docker, menjalankan Gradle, atau memicu CI tambahan.
6. Tes, validasi Prisma dan type-check `--noEmit` bukan build artefak; jalankan secara terarah sebelum build final. Jangan mengulang pemeriksaan lulus tanpa perubahan atau temuan baru.
7. Bila build tunggal gagal, baca error, perbaiki penyebab yang masih dalam lingkup dan jalankan pemeriksaan statis/tes relevan. **Jangan build kedua.** Catat kegagalan serta perubahan sesudah build, dan jangan mengklaim artefak lama mewakili source terbaru. Build berikutnya membutuhkan instruksi baru pengguna.
8. Jangan commit, push, deploy, reset database, `migrate reset`, `db push`, truncate, deleteMany, menghapus/membuat ulang tabel, atau mengeksekusi seluruh seed untuk menguji satu file.
9. Jangan menjalankan seed terhadap produksi atau database yang belum dipastikan lingkungan uji. Tidak perlu Docker atau layanan database baru untuk tes unit. Integrasi database opsional hanya pada database development/test yang aman dan tersedia.
10. Laporkan hasil sebenarnya. Jika referensi eksternal/database tidak tersedia, gunakan kontrak dan spesifikasi issue ini untuk melanjutkan bagian independen. Jangan mengarang hasil eksekusi seed atau relasi database.

## Perbedaan penting dengan SantrenSmart

| Area | SantrenSmart | Selanga dan keputusan |
| --- | --- | --- |
| Penulisan | `upsert` per ID | Ganti `createMany + skipDuplicates` yang sekarang tidak memperbarui record existing |
| Field tambahan | Ada `uuid`, `description` pada contoh | Model Site Selanga tidak punya keduanya; jangan ditambahkan ke payload/schema |
| Tipe site | `administrator`, `pesantren` | Enum Selanga hanya `selanga`, `sekolah` |
| Format URL | `url` contoh tanpa protokol | Selanga mencocokkan URL lengkap; `url` harus `http://...`, `ssl` harus `https://...` |
| Jumlah record | Dua record | Selanga memiliki sembilan ID; pertahankan identitas dan relasinya |
| Pemanggilan | Named export `seedSites` | Pertahankan default export `siteSeed(prisma)` agar caller Selanga kompatibel |
| Lingkungan | Satu domain per site dipilih dengan NODE_ENV | Selanga menyimpan sejumlah alias lokal/produksi sebagai record terpisah; jangan menyamakan alias atau mengubah kepemilikan tenant |

## Sumber yang harus dibaca

1. Referensi eksternal di atas dan `Backend/seeds/site.seed.ts`.
2. `Backend/prisma/schema.prisma`, khususnya `Site`, `Sekolah` dan `TypeSite`.
3. `Backend/seeds/sekolah.seed.ts`: relasi `site_id` yang sudah dipakai.
4. `Backend/prisma/seed.ts`, konfigurasi `prisma.seed` pada `Backend/package.json`, dan berkas aktual dalam `Backend/seeds`.
5. `Backend/src/app.service.ts`, `app.service.spec.ts`: pencarian URL dan pengembalian UUID sekolah.
6. `Backend/src/common/service/cors.service.ts`, `cors.service.spec.ts`: pemakaian URL untuk allowed origins.
7. `Backend/tsconfig.json`, `tsconfig.build.json`, konfigurasi Jest/package dan `Backend/README.md`.

## Data baseline yang wajib dipertahankan

Path relatif terhadap `D:\PROJECT\Selanga`. Kondisi saat issue dibuat:

| ID | Nama | Type | `url` | `ssl` |
| --- | --- | --- | --- | --- |
| 1 | Selanga | selanga | `http://selanga.local:5173` | `https://selanga.local:5173` |
| 2 | Selanga | selanga | `http://selanga.local:3000` | `https://selanga.local:3000` |
| 3 | Selanga | selanga | `http://selanga.com` | `https://selanga.com` |
| 4 | SMA Negeri 9 Abdya | sekolah | `http://demo.selanga.com` | `https://demo.selanga.com` |
| 5 | SMA Negeri 9 Abdya | sekolah | `http://sman9abdya.local:5173` | `https://sman9abdya.local:5173` |
| 6 | SMA Negeri 9 Abdya | sekolah | `http://sman9abdya.local:3000` | `https://sman9abdya.local:3000` |
| 7 | SMA Negeri 3 Banda Aceh | sekolah | `http://sman3bandaaceh.local:5173` | `https://sman3bandaaceh.local:5173` |
| 8 | SMA Lab School Unsyiah | sekolah | `http://smalabschoolunsyiah.local:5173` | `https://smalabschoolunsyiah.local:5173` |
| 9 | SMA 10 Fajar Harapan | sekolah | `http://sma10fajarharapan.local` | `https://sma10fajarharapan.local` |

Sekolah existing merujuk `site_id` 4, 5, 7, 8 dan 9. ID 5 juga dirujuk lebih dari satu entri sekolah pada seed saat ini; jangan mengubah asosiasi tersebut dalam issue ini. ID 2/6 tidak boleh dihapus hanya karena port 3000 terlihat seperti port backend.

**Keputusan lingkungan:** terapkan gagasan pemisahan konfigurasi development/production hanya sejauh domainnya benar-benar diketahui. Baseline di atas adalah keputusan kompatibilitas untuk implementasi ini: pertahankan sembilan pemetaan tersebut, termasuk alias yang sudah ada. Jangan mengganti URL ID 1 menjadi URL ID 3, URL ID 5 menjadi ID 4, atau mengarang domain produksi sekolah lain berdasarkan `NODE_ENV`. Jangan sekadar menghapus `.local` atau `:5173` untuk menghasilkan domain publik.

Dengan baseline ini, `NODE_ENV` tidak menjadi alasan menulis ulang domain atau menghilangkan record yang masih dirujuk sekolah. Jelaskan deviasi dari referensi SantrenSmart dalam dokumentasi: desain Selanga saat ini memakai record alias terpisah. Jika pengguna kemudian meminta pemetaan domain berbeda per lingkungan untuk setiap ID, itu membutuhkan keputusan domain publik yang eksplisit. Jangan membuat variabel environment/kerangka resolver yang tidak dipakai hanya untuk menyerupai referensi.

## Invariant keamanan data dan kompatibilitas

- Jangan mengubah primary key existing, `Sekolah.site_id`, UUID sekolah, atau kepemilikan tenant. Jangan membuat ulang site lewat delete/create.
- `created_at` existing tetap utuh saat update. `updated_at` boleh mengikuti `@updatedAt`; jangan menjadikan perubahan timestamp sebagai kegagalan idempotensi data bisnis.
- Record site di luar ID milik seed tidak boleh dihapus atau diubah.
- Jangan memanggil nested write `sekolah` dari seed site. Urutan caller tetap site sebelum sekolah.
- Payload hanya memakai field model Selanga dan enum yang sah. Gunakan tipe Prisma existing, jangan `as any` untuk menyembunyikan ketidakcocokan.
- URL memiliki protokol yang benar, hostname dan port sesuai baseline, tanpa path/query/fragment tambahan. Keberadaan `https` pada data tidak berarti sertifikat lokal sudah tersedia; jangan mengklaim TLS sudah aktif hanya dari seed.
- Upsert bertujuan menyelaraskan kolom yang dimiliki seed pada ID fixture yang dikenal. Dokumentasikan bahwa menjalankannya dapat memperbarui `name/url/ssl/type`; jangan menjalankannya diam-diam pada data pengguna/produksi.
- Jika ID fixture yang sama ternyata ditempati site tenant lain pada database uji yang ingin dipakai, jangan menimpa atau memindahkan tenant. Hentikan eksekusi pada database tersebut dan catat konflik; tes mock tetap dapat diselesaikan.

## Langkah implementasi dan keluaran tiap langkah

### 1. Audit perilaku, model dan caller

- Baca sumber di atas. Catat selisih: `skipDuplicates` hanya melewati record existing, URL referensi tidak cocok dengan exact-match Selanga, dan field/type berbeda.
- Cocokkan ID baseline dengan semua `site_id` seed sekolah. Cari konsumen lain sebelum mengubah kontrak export.
- Periksa entrypoint: saat issue ditulis, `Backend/prisma/seed.ts` mengimpor `./seeds/...` tetapi file berada di `Backend/seeds`. Jangan hanya mengganti satu import site sementara semua import lain tetap rusak lalu mengklaim runner sudah bisa dipakai.
- Keluaran: daftar file perubahan dan invariant yang dipertahankan dicatat singkat pada progres.

### 2. Ubah seed menjadi idempoten pada pemiliknya

- Pertahankan satu default async function `siteSeed(prisma: PrismaClient)`.
- Gunakan daftar data bertipe sederhana sesuai baseline dan `prisma.site.upsert({ where: { id }, create: ..., update: ... })` untuk masing-masing ID.
- `create` berisi ID, nama, URL, SSL dan type. Timestamp boleh memakai default schema. `update` hanya menyelaraskan kolom milik seed tanpa menulis `created_at` atau relasi sekolah.
- Gunakan loop async yang menunggu setiap operasi dengan jelas. Pilih transaksi Prisma jika diperlukan untuk memastikan sembilan pembaruan berlaku utuh; hindari pola async `forEach` yang selesai sebelum query-query selesai.
- Tidak perlu service/interface/kelas konfigurasi baru atau dependency tambahan untuk daftar sembilan record.
- Keluaran: run pertama membuat fixture yang belum ada, run ulang tidak menggandakan record, dan drift kolom seed dapat diperbaiki tanpa mengubah identitas/relasi.

### 3. Perbaiki jalur pemanggilan seed secara konsisten

- Sesuaikan import pada `Backend/prisma/seed.ts` ke lokasi aktual, misalnya `../seeds/site.seed`. Terapkan koreksi direktori yang sama pada import seed lain yang memang berpindah; jangan mengubah isi/urutan bisnis seed lain.
- Jangan menyalin direktori menjadi dua versi atau membuat symlink sebagai penutup kesalahan path.
- Pertahankan konfigurasi `prisma.seed` existing jika entrypoint tetap sama. Pastikan resolusi import case-sensitive juga benar untuk Linux.
- Verifikasi resolusi import/type tanpa mengeksekusi `main()` entrypoint. Jangan mengimpor entrypoint yang langsung menulis database dalam tes unit hanya untuk memeriksa import.
- Bila dibutuhkan untuk pengujian manual, gunakan runner khusus site yang sangat kecil hanya jika belum ada cara existing yang aman; jangan menambah framework CLI umum. Runner harus await proses, memberi exit code gagal dan menutup koneksi pada finally.
- Keluaran: caller mengarah ke source yang benar tanpa duplikasi atau eksekusi seed domain lain selama review.

### 4. Tambahkan log dan penanganan kegagalan yang jujur

- Log ringkas setelah upsert benar-benar berhasil, berisi ID/nama/domain; jangan mencetak koneksi database, secret atau objek sekolah lengkap.
- Jika memakai transaksi, jangan menyebut seluruh seed sukses sebelum transaksi commit.
- Biarkan error dipropagasi agar runner gagal dengan jelas. Jangan `catch` lalu tetap keluar sukses atau menjalankan retry tanpa batas.
- Keluaran: kegagalan dapat diketahui dari exit code/log dan tidak menghasilkan laporan sukses palsu.

### 5. Uji kontrak dan invariant sebelum build

- Gunakan harness Jest/dependency existing. Letakkan tes seed di lokasi yang dapat ditemukan konfigurasi Jest; perhatikan rootDir proyek mungkin hanya `src`. Tidak perlu mengubah rootDir seluruh suite hanya untuk satu tes.
- Tes bermakna: jalankan seed dua kali pada fake Prisma yang menyimpan keadaan; jumlah site tetap sembilan dan pemetaan ID tetap sama.
- Simulasikan URL/nama yang drift pada satu fixture, jalankan ulang, pastikan kolom seed kembali sesuai baseline sementara `created_at`, record di luar fixture dan relasi sekolah tetap utuh.
- Periksa bahwa tidak ada pemanggilan delete, nested update sekolah, atau field dari schema SantrenSmart. Tes kegagalan query harus membuktikan promise seed menolak, bukan sukses diam-diam.
- Jalankan tes `AppService` dan `CorsService` yang relevan; tambahkan pemeriksaan domain baseline terhadap logika konsumen bila coverage existing belum membuktikannya. Jangan mengubah konsumen hanya agar menerima URL tanpa protokol dari salinan referensi.
- Jika menemukan bug CORS terpisah yang tidak disebabkan perubahan seed, dokumentasikan secara spesifik; jangan merombak CORS sebagai pekerjaan tambahan atau mengklaim bug tersebut diperbaiki oleh upsert.
- Jalankan validasi Prisma/type-check terarah sesuai konfigurasi installed. **Build Nest mengecualikan direktori seeds/prisma**, sehingga keberhasilan build saja tidak membuktikan file seed dapat dikompilasi. Pastikan pemeriksaan terpisah benar-benar mencakup seed yang diubah dan jalur import entrypoint; jangan memakai transpile-only sebagai satu-satunya bukti type safety.
- Eksekusi seed database tidak diwajibkan jika database test aman tidak tersedia. Jangan menjalankan seluruh seed atau menulis produksi untuk mendapatkan bukti. Bila pengujian database dilakukan, gunakan hanya site runner dan verifikasi jumlah, kolom dan relasi sebelum/sesudah.
- Keluaran: tes idempotensi/data-loss/error, kompatibilitas domain dan pemeriksaan resolusi/type lulus; hambatan lingkungan dibedakan dari kegagalan implementasi.

### 6. Dokumentasikan penggunaan dan batas perubahan

- Perbarui `Backend/README.md` atau dokumentasi seed yang sudah menjadi pemiliknya: tujuan upsert, field yang diperbarui, sembilan alias domain dan alasan pemetaan tidak disalin mentah dari SantrenSmart.
- Jelaskan bahwa seed site tidak membuat akun pegawai, tidak menyediakan database baru, tidak memperbaiki seluruh seed domain menjadi idempoten, dan tidak memverifikasi login Mobile. Jangan menandai issue 021/022 selesai dari pekerjaan ini.
- Dokumentasikan cara menjalankan seed site secara terbatas jika runner tersedia. Perintah seeding keseluruhan harus diberi konteks bahwa ia menulis domain lain; jangan menyuruh pengguna menjalankannya hanya untuk memperbarui site.
- Catat keterbatasan HTTPS lokal serta domain produksi yang belum ditentukan pengguna tanpa mengarang pemetaan baru.
- Keluaran: orang berikutnya mengetahui perubahan data yang akan terjadi dan cara menguji file ini tanpa reset.

### 7. Jalankan satu build Backend di akhir

Dari `D:\PROJECT\Selanga\Backend`, setelah langkah sebelumnya selesai:

```powershell
npm.cmd run build
```

- Ini satu-satunya percobaan build artefak issue 023, hitungan awal **0/1**. Jangan dilanjutkan dengan build kedua atau platform lain.
- Catat perintah, exit code, hasil dan jumlah percobaan. Jangan menganggap build Nest sebagai bukti file seed sudah tercakup; laporkan juga pemeriksaan seed langkah 5.
- Jika build gagal karena masalah existing di luar lingkup, laporkan error tepatnya, selesaikan bagian independen dan tetap jangan build kedua.
- Jika ada perubahan source setelah build, nyatakan artefak kedaluwarsa untuk perubahan itu. Jangan menandai DONE dengan bukti final yang tidak sesuai source.

### 8. Perbarui status berdasarkan bukti

- Catat file yang berubah, hasil tes/type-check, bukti idempotensi, apakah seed dieksekusi pada database nyata, dan hasil build.
- Checklist kosong yang masih dapat diselesaikan harus langsung dikerjakan, bukan dijadikan tawaran kelanjutan.
- Jika database test tidak tersedia tetapi seluruh pemeriksaan non-database lulus, laporkan batas bukti itu dengan jujur; jangan menyebut eksekusi database berhasil.
- Gunakan DONE hanya bila perubahan source, jalur caller, tes/pemeriksaan relevan dan build final terpenuhi. Jika ada kekurangan tersebut, gunakan IN PROGRESS beserta hambatan yang spesifik.

## Checklist penerimaan

- [x] Referensi dipahami dan perbedaan schema/domain/relasi dicatat.
- [x] Sembilan ID, nama/type dan pemetaan domain baseline terjaga; tidak ada domain publik karangan.
- [x] Seed memakai upsert yang ditunggu sampai selesai dan dapat dijalankan berulang tanpa duplikasi.
- [x] Update tidak mengubah created_at, primary key, relasi Sekolah atau site di luar fixture.
- [x] Tidak ada UUID/description/type SantrenSmart yang disalin ke model Selanga.
- [x] URL berprotokol tetap kompatibel dengan checkDomain dan pemakaian CORS.
- [x] Import entrypoint sesuai lokasi aktual untuk seluruh file yang dipindah, tanpa direktori seed duplikat.
- [x] Log/error mencerminkan hasil sebenarnya; kegagalan tidak ditelan.
- [x] Tes idempotensi, drift, data tidak hilang dan kegagalan lulus; seed/caller tercakup pemeriksaan type/resolusi.
- [x] Dokumentasi menjelaskan alias lingkungan, penggunaan seed dan batas pengujian database.
- [ ] Build Backend final mencakup guard benturan tenant terbaru.
- [x] Tidak ada pekerjaan dalam lingkup yang masih dapat diselesaikan tetapi ditinggalkan sebagai tawaran.

## Progres pelaksanaan

- Referensi SantrenSmart dipelajari sebagai pola saja. Implementasi Selanga mempertahankan sembilan record alias, field `id/name/url/ssl/type`, enum `selanga/sekolah`, dan URL berprotokol lengkap.
- File yang diubah:
  - `Backend/seeds/site.seed.ts`
  - `Backend/prisma/seed.ts`
  - `Backend/scripts/seed-site.ts`
  - `Backend/package.json`
  - `Backend/src/seeds/site.seed.spec.ts`
  - `Backend/src/app.service.spec.ts`
  - `Backend/src/common/service/cors.service.spec.ts`
  - `Backend/README.md`
- Seed memakai `$transaction` berisi sembilan `site.upsert`. Update hanya `name/url/ssl/type`; create tidak menulis timestamp, relasi `sekolah`, UUID, atau description.
- Transaksi telah diperbaiki menjadi interaktif dan serializable. Sebelum upsert, relasi Sekolah untuk ID fixture dibaca dan dibandingkan dengan UUID sekolah pemilik fixture:
  - Site 4: `6ba7b810-9dad-11d1-80b4-00c04fd430c8`
  - Site 5: `550e8400-e29b-41d4-a716-446655440000` dan `d3f1c7aa-5b4e-4d91-8f72-2a9e6c4b7f13`
  - Site 7/8/9: UUID sekolah baseline masing-masing
- UUID sekolah tak dikenal atau tenant yang menempati ID fixture akan menghentikan transaksi sebelum upsert pertama. Site tanpa relasi juga harus mempertahankan nama fixture atau origin URL/SSL fixture; jika keduanya asing, transaksi berhenti. Pesan error tidak mencetak data sekolah.
- Seluruh import `Backend/prisma/seed.ts` diarahkan ke `../seeds/*`. Runner terbatas `npm run seed:site` ditambahkan untuk menyelaraskan Site tanpa menjalankan seed domain lain.
- Database development sebelum eksekusi memiliki tepat Site ID 1–9. Site ID 6 drift menjadi `SMA Negeri 2 Banda Aceh` dan URL `sman2bandaaceh.local:5173`; tidak ada Site di luar fixture.
- `npm run seed:site` berhasil dijalankan dua kali. Jumlah Site tetap 9, Site ID 6 kembali ke baseline, `created_at` ID 6 tetap `2026-11-17T08:38:51.133Z`, dan jumlah Sekolah per `site_id` tetap 4=1, 5=2, 7=1, 8=1, 9=1.
- Tidak ada perubahan akun/sekolah, reset, truncate, deleteMany, `db push`, migrasi, atau eksekusi seluruh seed.
- `npx jest src/seeds/site.seed.spec.ts src/app.service.spec.ts src/common/service/cors.service.spec.ts --runInBand`: **3 suite, 21 tes lulus**.
- Tes benturan menempatkan sekolah tenant lain pada Site ID 5, membuktikan seed menolak sebelum `upsert` dipanggil, dan membandingkan snapshot sebelum/sesudah untuk memastikan Site, `created_at`, relasi, dan record lain tetap utuh.
- Tes tambahan membuktikan Site ID 5 tanpa relasi, bertipe sekolah, dengan nama dan domain tenant lain juga ditolak sebelum penulisan. Drift tanpa relasi yang masih memiliki origin fixture tetap dapat diselaraskan.
- `npx tsc --noEmit --module commonjs --moduleResolution node --target ES2023 --esModuleInterop --skipLibCheck prisma/seed.ts scripts/seed-site.ts`: lulus.
- `npx prisma validate --schema prisma/schema.prisma`: schema valid; hanya muncul peringatan deprecation konfigurasi `package.json#prisma` yang sudah memiliki `prisma.config.ts`.
- Pemeriksaan HTTP live `GET /site/check-domain` menemukan drift schema database terpisah: database development belum memiliki kolom `Sekolah.timezone`. Konsumen/schema tidak diubah dalam issue ini; kompatibilitas URL diverifikasi lewat tes unit `AppService` dan `CorsService`.
- HTTPS pada baseline adalah nilai domain/SSL seed. Tidak ada klaim bahwa sertifikat atau listener TLS lokal aktif.
- Runner `npm run seed:site` dijalankan kembali setelah guard dan tetap berhasil pada database fixture sah.
- Bukti lengkap berada di `Docs/Issues/023-evidence/README.md`.
- Percobaan build yang tercatat: **1/1**, tetapi artefak dibuat sebelum guard benturan ditambahkan.
- Perintah: `npm.cmd run build` dari `Backend`.
- Hasil build sebelumnya: berhasil, exit code `0`; artefak berada di `Backend/dist`. Build Nest tidak mencakup direktori seed, sehingga pemeriksaan TypeScript seed/caller dicatat terpisah.
- Tidak ada build kedua. Artefak tidak boleh disebut final untuk source setelah perbaikan P1.
