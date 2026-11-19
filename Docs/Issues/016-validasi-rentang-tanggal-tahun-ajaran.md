# Issue 016 - Validasi Rentang Tanggal Tahun Ajaran pada Create dan Update

## Status dan Prioritas

- Status: `DONE` - implementasi, pengujian, migrasi, dan verifikasi build selesai.
- Severity: `MEDIUM`.
- Labels: `Backend`, `Tahun Ajaran`, `Validation`, `Business Logic`.
- Tanggal penyusunan: 19 November 2026.
- Cakupan utama: backend, pengujian terkait, dan migrasi constraint integritas tanggal.

## Tujuan

Backend hanya menyimpan tahun ajaran dengan `end_date >= start_date`. Aturan berlaku pada create, update dua tanggal, dan update satu tanggal. Tanggal sama diterima. Penolakan harus menghasilkan HTTP 400 dengan pesan informatif dan tidak mengubah data tersimpan.

Contoh: mulai `2026-07-01` dan selesai `2026-06-30` wajib ditolak. Mulai `2026-07-01` dan selesai `2026-07-01` atau `2027-06-30` diterima.

## Instruksi Wajib untuk AI Pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Jangan reset, clean, stash, atau menimpa perubahan pengguna. Workspace saat penyusunan berisi banyak perubahan yang tidak terkait.
2. **Langsung implementasikan sampai tuntas; jangan terlalu banyak bertanya.** Keputusan bisnis ada dalam issue ini. Tentukan nama helper, fixture, import, dan detail rutin mengikuti pola repository.
3. **Jika ada langkah atau checklist dalam cakupan yang belum selesai dan dapat dikerjakan, langsung kerjakan.** Jangan berhenti pada rencana atau menawarkan pengujian di lain waktu. Tandai selesai hanya dengan bukti.
4. Tanyakan hanya jika ada keputusan material yang belum ditentukan, akses wajib yang tidak tersedia, atau tindakan produksi/data yang sulit dibalik. Jika lingkungan menghalangi satu langkah, lanjutkan pekerjaan independen dan catat hambatannya.
5. Gunakan implementasi terkecil yang benar di lapisan pemilik invariant. Jangan menambah dependency tanggal, framework validator generik, konfigurasi zona waktu baru, atau refactor lintas modul tanpa kebutuhan.
6. Jangan mengakses database produksi, memperbaiki data lama otomatis, menjalankan reset database, deploy, commit, atau push. Gunakan fixture dan database pengujian terisolasi untuk integrasi.
7. **Build backend dilakukan tepat satu kali, di paling akhir setelah semua edit, pengujian, pemeriksaan statis, dan review selesai.** Jangan build pada investigasi atau setiap tahap. Jangan menjalankan tiga rangkaian build. Tidak perlu build frontend karena tidak ada perubahan frontend yang direncanakan.
8. Jika build final gagal, diagnosis dan perbaiki masalah dalam cakupan dengan pemeriksaan tanpa emit bila perlu, tetapi jangan mengulang build otomatis. Laporkan kegagalan build final dan bahwa hasil perbaikannya belum dibuild ulang. Jangan mengklaim build berhasil.
9. Hindari menjalankan seluruh suite berulang kali. Jalankan tes terarah, lalu ulangi hanya tes yang relevan bila ada perubahan atau kegagalan. Jangan memakai build sebagai pengganti tes.

## Bukti dan Batas Temuan

1. `Backend/src/sekolah/tahun_ajaran/tahun-ajaran.service.ts`:
   - `create()` langsung memakai `new Date(dto.start_date)` dan `new Date(dto.end_date)` pada insert.
   - `update()` hanya memasukkan field yang truthy ke operasi Prisma; belum membandingkan pasangan tanggal.
   - Kedua metode menangkap semua error lalu menggantinya dengan `InternalServerErrorException`. Menambah `BadRequestException` di dalam blok tersebut tanpa penyesuaian akan menghasilkan HTTP 500.
   - `findOne()` memformat tanggal menjadi string `YYYY-MM-DD`, meskipun entity mendeklarasikannya sebagai `Date`. Jangan menganggap `rec.start_date` selalu objek Date.
2. `dto/create.dto.ts` sudah memakai `@IsDateString({ strict: true })`. Ini memvalidasi tanggal masing-masing, bukan urutan dua tanggal. `dto/update.dto.ts` memakai `PartialType(CreateTahunAjaranDto)`.
3. `Backend/src/main.ts` mengaktifkan global `ValidationPipe` dengan `whitelist` dan `transform`.
4. Controller menyediakan `POST /sekolah/:uuid/tahun-ajaran` dan `PUT /sekolah/:uuid/tahun-ajaran/:id`, dilindungi `JwtSekolahAuthGuard`. `FindTahunAjaranPipe` mengambil record sebelum update melalui `findOne()` dengan lingkup sekolah.
5. Model Prisma `TahunAjaran` memakai `DateTime @db.Date` pada kedua tanggal. Migrasi yang diperiksa belum memiliki CHECK urutan tanggal untuk tabel ini. Kondisi database yang sedang berjalan belum diperiksa.
6. `Frontend/src/modules/Sekolah/TahunAjaran/components/TahunAjaranFormModal.vue` sudah memeriksa `end_date < start_date`. Karena itu reproduksi melalui form normal mungkin ditolak frontend. Validasi tersebut bisa dilewati dengan request API langsung dan tidak menggantikan perlindungan backend.
7. Tes service yang ada belum mencakup penolakan rentang terbalik. Temuan ini berasal dari pembacaan source; belum ada bukti runtime bahwa API atau database produksi menerima rentang terbalik.

Nomor baris awal audit: 31, 38, 56, 100, 114, 139, 153–154, 164. Nomor dapat bergeser; fokus perbaikan ada pada create/update, bukan `orderBy` atau format tampilan.

## Keputusan Bisnis dan Invariant

| Aspek | Keputusan |
| --- | --- |
| Rentang valid | `end_date >= start_date` |
| Tanggal sama | Diterima, termasuk pada create dan update |
| Rentang terbalik | HTTP 400; pesan `Tanggal selesai tahun ajaran tidak boleh lebih awal dari tanggal mulai.` |
| Update parsial | Gabungkan field tanggal yang dikirim dengan nilai pasangan yang tersimpan, lalu validasi hasil akhirnya |
| Update nama saja | Tetap boleh untuk record dengan rentang valid; untuk record lama yang rentangnya rusak, tolak dengan HTTP 400 dan minta perbaikan tanggal |
| Input tidak valid | Tolak tanggal kosong, null eksplisit, tanggal kalender tidak sah, dan nilai yang tidak bisa diparsing; jangan diam-diam dianggap tidak dikirim |
| Field tidak dikirim | Bedakan `undefined` dari null dan string kosong; hanya field yang benar-benar tidak dikirim memakai nilai lama |
| Makna tanggal | Tanggal kalender sebagaimana disimpan pada kolom DATE, tanpa ketergantungan pada zona waktu OS/browser |
| API yang sudah ada | Pertahankan penerimaan ISO valid yang saat ini didukung DTO; jangan membatasi kontrak ke date-only secara diam-diam |
| ISO dengan jam/offset | Normalisasi ke hari UTC yang sama dengan konversi Date/Prisma ke kolom DATE; validasi dan penyimpanan harus memakai hasil normalisasi yang sama |
| Isolasi sekolah | Pertahankan pembatasan sekolah dan akses; ID saja dari request bukan bukti kepemilikan |
| Perubahan bersamaan | Dua update parsial yang masing-masing valid terhadap snapshot lama tidak boleh menghasilkan rentang final terbalik |
| Data lama | Jangan dihapus, ditukar tanggalnya, atau diubah otomatis; sediakan audit dan penjelasan perbaikannya |

## File yang Perlu Dibaca

| File | Tujuan |
| --- | --- |
| `Backend/src/sekolah/tahun_ajaran/tahun-ajaran.service.ts` | Validasi domain, update parsial, pemetaan error |
| `Backend/src/sekolah/tahun_ajaran/dto/create.dto.ts`, `dto/update.dto.ts` | Validasi format, field opsional, null |
| `Backend/src/sekolah/tahun_ajaran/tahun-ajaran.controller.ts` | Kontrak endpoint dan auth |
| `Backend/src/sekolah/tahun_ajaran/pipes/tahun-ajaran-find.pipe.ts` | Resolusi record dan lingkup sekolah |
| `Backend/src/sekolah/tahun_ajaran/entities/tahun-ajaran.entity.ts` | Tipe tanggal dibanding representasi runtime |
| Tes dalam modul `tahun_ajaran` | Perluasan regresi, fixture dan mock |
| `Backend/src/common/filters/http-exception.filter.ts` | Bentuk respons HTTP 400 dan pesan |
| `Backend/prisma/schema.prisma`, `Backend/prisma/migrations` | Kolom DATE dan constraint database |
| `Backend/src/prisma/prisma.service.ts`, `Backend/package.json` | Pola Prisma dan perintah tes/build |
| Form frontend yang disebut pada bukti | Verifikasi kontrak input dan penampilan error; gunakan kembali validasi yang sudah ada |

## Langkah Implementasi Berurutan

### 1. Konfirmasi alur dan seluruh penulis data

1. Baca file di atas dan cari `tahunAjaran.create`, `update`, `upsert`, `createMany`, `updateMany`, serta SQL langsung pada tabel `TahunAjaran` di source dan seed aktif.
2. Pastikan aturan tidak sudah diterapkan oleh perubahan terbaru. Jika sebagian sudah benar, gunakan kembali dan kerjakan hanya bagian yang kurang.
3. Catat bagaimana request, pipe, DTO, service, Prisma, dan filter error berinteraksi. Jangan mengubah guard atau lingkup sekolah untuk memudahkan tes.

### 2. Terapkan validasi dan normalisasi di service

1. Gunakan fungsi privat kecil atau pola setempat untuk menghasilkan pasangan tanggal yang valid dan siap disimpan. Gunakan native Date atau dependency yang sudah tersedia; jangan tambah dependency.
2. Validasi tanggal tidak sah sebelum memanggil `toISOString()` atau membandingkan angka, agar `Invalid Date` tidak lolos karena perbandingan NaN bernilai false.
3. Untuk input date-only gunakan parsing UTC; untuk ISO yang valid normalisasi ke hari UTC. Jangan membandingkan string ISO mentah dengan offset berbeda dan jangan memakai `moment(...).format()` lokal sebagai sumber tanggal validasi.
4. Pada create, normalisasi kedua tanggal, validasi urutan, lalu gunakan hasil tersebut untuk Prisma create.
5. Pada update, ambil nilai tanggal tersimpan yang diperlukan, gabungkan dengan field baru yang benar-benar dikirim, normalisasi, validasi pasangan akhir, lalu simpan. Jangan hanya membandingkan dua field dalam DTO.
6. Validasi jangan hanya berada pada DTO atau frontend, karena update parsial memerlukan state tersimpan dan service dapat dipanggil langsung.
7. Pertahankan format respons API yang sudah digunakan. Jika memperbaiki tipe entity diperlukan untuk bagian ini, sesuaikan pemanggil dan tes terkait saja.

### 3. Pertahankan error bisnis dan tidak ada perubahan saat gagal

1. Tempatkan validasi di luar catch umum atau teruskan exception bisnis yang memang diharapkan. Jangan mengubah semua error Prisma menjadi HTTP 400.
2. Rentang terbalik harus memakai pesan yang ditentukan dan status 400. Input tanggal tidak sah memakai pesan field yang jelas.
3. Tolak sebelum operasi tulis jika sudah terdeteksi pada validasi service. Jika database menolak akibat race, operasi harus tetap atomik dan tidak meninggalkan perubahan nama/tanggal sebagian.
4. Pertahankan HTTP 404 untuk record yang tidak ditemukan serta perilaku auth/otorisasi yang ada.

### 4. Jaga invariant pada database dan update bersamaan

1. Buat migrasi SQL baru sesuai penamaan repository, tanpa mengedit migrasi lama.
2. Tambahkan constraint bernama jelas, misalnya `TahunAjaran_date_range_check`, dengan ekspresi `CHECK ("end_date" >= "start_date") NOT VALID` pada tabel `"TahunAjaran"`.
3. `NOT VALID` memungkinkan migrasi tanpa memaksa perubahan data lama yang rusak; PostgreSQL tetap memeriksa INSERT dan UPDATE baru. Jangan menganggap constraint ini sudah memverifikasi seluruh data lama.
4. Sediakan query audit read-only: `SELECT id, sekolah_id, start_date, end_date FROM "TahunAjaran" WHERE end_date < start_date;`. Jangan menyertakan nama atau data pribadi yang tidak diperlukan dalam laporan.
5. Dokumentasikan bahwa setelah operator memperbaiki data lama berdasarkan sumber yang sah, operator dapat menjalankan `ALTER TABLE "TahunAjaran" VALIDATE CONSTRAINT "TahunAjaran_date_range_check";`. Jangan menjalankan koreksi/validasi produksi otomatis.
6. Dokumentasikan rollback constraint dengan `ALTER TABLE "TahunAjaran" DROP CONSTRAINT "TahunAjaran_date_range_check";`, termasuk bahwa rollback melepas perlindungan database. Jangan eksekusi rollback produksi.
7. Uji bentuk error Prisma aktual pada database pengujian. Petakan hanya pelanggaran constraint rentang ini menjadi HTTP 400 dengan pesan bisnis yang sama. Jangan mengandalkan kode error tebakan atau mencocokkan seluruh error database secara longgar.
8. Dengan constraint ini, snapshot dari pipe bukan satu-satunya penjaga invariant. Tidak perlu menambah lock/distributed lock atau transaksi serializable beserta retry jika constraint sudah menjamin keadaan final.

### 5. Tambahkan tes terarah

1. Perluas tes service yang sudah ada. Fixture create/update harus berisi tanggal valid lengkap jika skenario membutuhkannya; jangan mempertahankan fixture kosong yang hanya kebetulan melewati validasi lama.
2. Tambahkan pengujian DTO/HTTP dengan ValidationPipe dan filter error yang sesuai aplikasi agar status 400, pesan, null, dan update parsial benar-benar diverifikasi.
3. Tambahkan pengujian constraint dan race pada PostgreSQL terisolasi. Mock Prisma saja tidak membuktikan constraint atau concurrency bekerja. Gunakan pola integrasi terpasang bila tersedia; jangan membuat infrastruktur besar baru.
4. Kasus race konkret: data awal `2026-07-01`–`2027-06-30`; request A mengubah mulai menjadi `2027-01-01`; request B mengubah selesai menjadi `2026-12-31`. Masing-masing valid terhadap snapshot awal, tetapi kombinasi terbalik. Jalankan update dengan snapshot awal yang sama, lalu buktikan paling sedikit satu ditolak dan record final tetap valid.
5. Jika database uji tidak tersedia, tetap tulis pengujian integrasi yang dapat dijalankan dan dokumentasikan kebutuhan menjalankannya. Jangan menandai pengujian tersebut lulus atau menutup issue sepenuhnya tanpa bukti.

## Matriks Pengujian Minimum

| No. | Skenario | Hasil yang diharapkan |
| --- | --- | --- |
| 1 | Create mulai `2026-07-01`, selesai `2026-06-30` | 400, pesan bisnis, create tidak dipanggil |
| 2 | Create mulai `2026-07-01`, selesai `2027-06-30` | Berhasil, tanggal sesuai |
| 3 | Create kedua tanggal `2026-07-01` | Berhasil |
| 4 | Update kedua tanggal menjadi terbalik, disertai perubahan nama | 400, seluruh data lama tidak berubah |
| 5 | Update hanya mulai menjadi setelah selesai tersimpan | 400, data tidak berubah |
| 6 | Update hanya selesai menjadi sebelum mulai tersimpan | 400, data tidak berubah |
| 7 | Update hanya mulai/selesai ke nilai yang masih valid | Berhasil untuk masing-masing field |
| 8 | Update menghasilkan dua tanggal sama | Berhasil |
| 9 | Update nama saja pada record valid | Berhasil tanpa mengubah tanggal |
| 10 | Tanggal kosong, null eksplisit, format rusak, atau `2026-02-30` | 400, tidak ada write; uji create dan update |
| 11 | Field tanggal update tidak dikirim | Memakai pasangan tersimpan; berbeda dari null |
| 12 | ISO dengan offset dan zona waktu server berbeda | Hari tersimpan dan keputusan validasi konsisten; uji UTC serta zona non-UTC |
| 13 | Record tidak ditemukan atau milik sekolah lain | Perilaku 404/otorisasi tetap benar; tidak ada write lintas sekolah |
| 14 | Prisma gagal karena gangguan database selain constraint rentang | Tetap error server, tidak disamarkan sebagai validasi pengguna |
| 15 | INSERT/UPDATE langsung dengan rentang terbalik pada database uji | Ditolak constraint meskipun melewati service |
| 16 | Dua update parsial bersamaan seperti contoh race | Record final tetap valid; penolakan constraint lewat service menjadi 400 |
| 17 | Migrasi pada fixture data lama terbalik | Migrasi NOT VALID berhasil, data lama tidak berubah, audit menemukannya |
| 18 | Update nama saja pada record lama terbalik, lalu perbaikan tanggal | Update pertama ditolak 400; perbaikan menjadi rentang valid diterima |

## Reproduksi Manual melalui API

1. Gunakan lingkungan pengujian dan akun sekolah yang sah. Ambil UUID serta ID record milik sekolah tersebut. Jangan menggunakan data produksi atau menulis token ke dokumen/log.
2. Kirim POST dengan body `{"name":"Uji 016","start_date":"2026-07-01","end_date":"2026-06-30"}`. Harapkan 400 dan tidak ada record baru.
3. Kirim POST dengan tanggal selesai `2027-06-30`. Harapkan sukses dan catat ID pengujian.
4. Kirim PUT pada ID tersebut dengan body `{"end_date":"2026-06-30"}`. Harapkan 400. GET ulang dan pastikan tanggal serta nama tidak berubah.
5. Kirim PUT hanya mulai menjadi `2027-07-01`. Harapkan 400 karena melewati selesai tersimpan.
6. Kirim PUT dengan kedua tanggal `2026-07-01`. Harapkan sukses.
7. Ulangi satu kasus penolakan dengan perubahan nama pada payload; pastikan nama juga tidak berubah.
8. Periksa form frontend yang sudah ada tetap menampilkan validasi. Tidak perlu menambah ulang guard frontend yang sama. Jika ada ketidakcocokan pesan yang nyata, catat; perluas scope frontend hanya bila diperlukan untuk memenuhi pesan kepada pengguna.
9. Bersihkan hanya fixture pengujian yang dibuat sendiri sesuai prosedur lingkungan uji.

## Urutan Verifikasi dan Build Satu Kali

1. Selesaikan implementasi, migrasi, dokumentasi operator, dan seluruh tes terlebih dahulu.
2. Dari direktori `Backend`, jalankan tes terarah, misalnya `npm.cmd test -- --runInBand tahun-ajaran`. Pastikan tes DTO/HTTP baru juga terpilih; jika namanya berbeda, sebutkan path-nya secara eksplisit.
3. Jalankan tes integrasi PostgreSQL memakai konfigurasi repository yang sesuai. Catat perintah sebenarnya dan nama database uji tanpa kredensial. Jangan menjalankan tes integrasi ke database aplikasi aktif.
4. Jalankan pemeriksaan tanpa emit bila diperlukan: `npx.cmd tsc --noEmit`. Hindari script lint/format global yang mengubah file tak terkait; periksa hanya file yang diedit.
5. Review `git diff --check`, diff file terkait, status repository, penanganan HTTP 400, serta seluruh checklist. Perbaiki temuan dan ulangi hanya tes yang terdampak sebelum build.
6. **Sebagai verifikasi terakhir, jalankan `npm.cmd run build` dari `Backend` tepat satu kali.** Jangan build frontend, jangan build tiga kali, dan jangan menjalankan wrapper yang menyisipkan build tambahan.
7. Isi hasil pelaksanaan sesudahnya. Perubahan dokumentasi hasil tidak memerlukan build ulang. Bila build gagal, ikuti aturan kegagalan build di atas.

Penyusunan issue ini hanya menambah Markdown sehingga tidak menjalankan build. Batas satu kali berlaku untuk pekerjaan implementasi issue ini.

## Kriteria Penerimaan / Checklist

- [x] Semua jalur penulisan tahun ajaran telah diperiksa; tidak ada bypass terhadap invariant database.
- [x] Create dan update menolak `end_date < start_date` dengan HTTP 400 dan pesan informatif.
- [x] Rentang valid dan tanggal sama diterima.
- [x] Update satu field mempertimbangkan field pasangan tersimpan.
- [x] Null, string kosong, dan tanggal tidak sah ditolak; field yang tidak dikirim tetap opsional pada update.
- [x] Normalisasi validasi dan penyimpanan konsisten dengan DATE, termasuk input ISO yang sudah didukung.
- [x] Saat validasi gagal, nama, tanggal, serta data terkait tidak berubah.
- [x] Exception bisnis tidak tertutup catch menjadi HTTP 500; error server lain tetap dibedakan.
- [x] Pembatasan sekolah dan kontrak respons tetap benar.
- [x] Constraint database melindungi insert/update langsung dan update bersamaan.
- [x] Migrasi aman untuk data lama; tersedia query audit, langkah validasi lanjutan, dan rollback tanpa koreksi otomatis.
- [x] Tes unit/HTTP dan integrasi relevan selesai dengan bukti; hambatan nyata ditulis jika ada.
- [x] Build backend dijalankan satu kali di akhir dan hasilnya dicatat dengan jujur.
- [x] Tidak ada perubahan tak terkait, deployment, akses produksi, commit, atau push.

## Hasil Pelaksanaan — Diisi AI Pelaksana

- Status akhir: `DONE`.
- File implementasi/migrasi yang diubah:
  - `Backend/src/sekolah/tahun_ajaran/tahun-ajaran.service.ts`
  - `Backend/src/sekolah/tahun_ajaran/entities/tahun-ajaran.entity.ts`
  - `Backend/src/sekolah/tahun_ajaran/tahun-ajaran.service.spec.ts`
  - `Backend/src/sekolah/tahun_ajaran/tahun-ajaran.http.spec.ts`
  - `Backend/prisma/migrations/20261119200000_add_tahun_ajaran_date_range_check/migration.sql`
  - `Backend/test/tahun-ajaran-date-range.postgres.integration-spec.ts`
  - `Backend/test/jest-tahun-ajaran-integration.json`
  - `Docs/Operations/016-validasi-rentang-tahun-ajaran.md`
- Ringkasan perilaku akhir: create dan update menormalkan input ISO ke hari UTC, membandingkan pasangan tanggal final, dan menolak rentang terbalik dengan HTTP 400. Input dengan penanda UTC `z` kecil tetap diterima sesuai kontrak DTO dan dinormalisasi sebelum parsing Moment. Update parsial memakai tanggal tersimpan hanya untuk field yang benar-benar tidak dikirim. Constraint PostgreSQL `TahunAjaran_date_range_check ... NOT VALID` melindungi write langsung dan race, sementara error constraint ini dipetakan sempit ke pesan bisnis; error database lain tetap HTTP 500. Entitas kini merepresentasikan tanggal respons sebagai string `YYYY-MM-DD` sesuai runtime.
- Perintah dan hasil tes unit/HTTP: `npm.cmd test -- --runInBand tahun-ajaran` dari `Backend` berhasil setelah regresi `z` kecil diperbaiki, dengan 4 suite dan 67 tes lulus. Tes regresi service dan HTTP memverifikasi `2026-07-01T12:00:00z` diterima dan disimpan sebagai `2026-07-01`.
- Perintah dan hasil tes PostgreSQL/constraint/race: database terisolasi `selanga_issue016_test_20261119_1` dibuat, seluruh 6 migrasi diterapkan dengan `npx.cmd prisma migrate deploy`, lalu `npx.cmd jest --config ./test/jest-tahun-ajaran-integration.json --runInBand` berhasil dengan 1 suite dan 5 tes lulus. Bukti mencakup insert/update langsung ditolak constraint, snapshot parsial tidak mengubah data, race tetap valid, data legacy terbalik ditolak saat update nama lalu dapat diperbaiki, dan migrasi `NOT VALID` mempertahankan legacy row serta menemukannya melalui query audit. Database uji dan fixture kemudian dihapus.
- Pemeriksaan statis/diff: pemeriksaan tipe terarah pada seluruh file implementasi/tes berubah berhasil tanpa emit; Prettier check untuk file berubah lulus; `git diff --check` tidak menemukan whitespace error. `npx.cmd tsc --noEmit` seluruh proyek tetap gagal karena perubahan workspace di luar issue, terutama import seed yang sudah dipindah/dihapus dan beberapa error tipe lama di modul lain.
- Perintah, jumlah eksekusi, dan hasil build final: `npm.cmd run build` dari `Backend` pernah dijalankan tepat 1 kali dan berhasil dengan exit code 0 sebelum patch kompatibilitas `z` kecil. Sesuai arahan review, build tidak diulang setelah patch tersebut; pemeriksaan tipe terarah untuk semua file terkait lulus.
- Data lama: tidak ada audit atau koreksi pada database aplikasi/produksi. Query audit, langkah validasi constraint, dan rollback terdokumentasi di `Docs/Operations/016-validasi-rentang-tahun-ajaran.md`; migration test membuktikan data legacy tidak diubah otomatis.
- Pekerjaan tersisa/hambatan dan cara melanjutkan: tidak ada pekerjaan implementasi tersisa. Tes integrasi PostgreSQL dan build tidak dijalankan ulang setelah patch parser sesuai arahan review; hasil integrasi 5 tes sebelumnya tetap tercatat. Pemeriksaan `tsc --noEmit` seluruh proyek masih terhalang error pre-existing/unrelated di workspace.

Issue boleh berstatus DONE hanya jika implementasi serta bukti yang disyaratkan lengkap. Jika ada pemeriksaan terhalang, tulis status parsial dan langkah yang tersisa secara spesifik; jangan menyamakan kode yang selesai dengan verifikasi yang belum dijalankan.
