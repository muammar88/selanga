# Issue 014 - Cegah Duplikasi Siswa pada Migrasi Pendaftar PPDB

## Status dan Prioritas

- Status: `DONE` - celah isolasi tenant sesi-vs-URL diperbaiki, seluruh verifikasi lulus, dan build final berhasil.
- Severity: `HIGH`.
- Label: `Backend`, `PPDB`, `Data Integrity`, `Duplicate Data`, `Security`, `Tenant Isolation`.
- Tanggal penyusunan: 19 November 2026.
- Lokasi utama: `Backend/src/sekolah/pendaftar_ppdb_lulus/pendaftar_ppdb_lulus.service.ts`, method `migrate()`; audit awal menunjuk sekitar baris 131. Gunakan nama fungsi karena nomor baris dapat bergeser.
- Endpoint: `POST /sekolah/:uuid/pendaftar-ppdb-lulus/:id/migrate`.

## Tujuan dan Batas Cakupan

Satu pendaftar yang lulus hanya menghasilkan satu siswa melalui migrasi, termasuk ketika request diulang atau berjalan bersamaan. Request ulang mengembalikan siswa yang sudah terhubung tanpa mengubah data siswa tersebut. Pembuatan parent dummy, siswa, dan penautan pendaftar harus commit atau rollback sebagai satu kesatuan.

Identitas idempotensi dalam issue ini adalah **ID pendaftar yang dibatasi sekolah**, bukan nama siswa. Dua pendaftar berbeda belum dapat dianggap orang yang sama hanya berdasarkan nama.

Pencegahan orang yang sama pada pendaftar berbeda menggunakan NISN/NIK merupakan tindak lanjut bisnis terpisah. Model `Siswa` saat penyusunan memiliki `nis` opsional, tetapi tidak memiliki kolom `nisn`. Jangan menambahkan NISN, aturan unique berdasarkan nama, atau constraint baru atas NIS tanpa keputusan bisnis. Jangan menyatakan masalah identitas lintas pendaftar sudah selesai melalui issue ini.

## Instruksi Wajib untuk AI Pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Pertahankan perubahan pengguna yang tidak terkait; jangan reset, clean, stash, atau menimpanya.
2. **Langsung kerjakan implementasi, pengujian, dan dokumentasi hasil sampai selesai. Jangan terlalu banyak bertanya.** Keputusan dalam issue ini menjadi acuan. Detail rutin seperti helper, import, penyesuaian mock, dan nama fixture diputuskan mengikuti repository.
3. **Jika masih ada checklist dalam cakupan yang belum dikerjakan dan dapat dikerjakan, langsung kerjakan.** Jangan berhenti pada rencana, menawarkan tes nanti, atau menandai selesai hanya karena kode sudah ditulis.
4. Bertanya hanya untuk keputusan material yang belum terjawab, akses yang benar-benar menghalangi, atau tindakan data/produksi yang sulit dibalik. Jika lingkungan menghalangi tes database, lanjutkan pekerjaan independen dan catat verifikasi yang belum tersedia secara jujur.
5. Gunakan pola Prisma/NestJS yang sudah ada. Jangan menambah dependency, framework idempotency, antrean, cache, atau mutex dalam memori. Pengamanan harus berlaku antarproses/instance backend.
6. Jangan mengakses database produksi, menghapus data lama otomatis, deploy, commit, atau push. Semua tes database memakai database pengujian terisolasi dan fixture dummy.
7. **Jalankan build backend tepat satu kali di paling akhir, setelah semua edit, tes, pemeriksaan statis, dan review selesai.** Jangan build saat investigasi atau pada setiap tahap. Jangan menjalankan tiga rangkaian build. Tidak perlu build frontend untuk issue backend ini.
8. Jika build final gagal, diagnosis dan perbaiki penyebab dalam cakupan tanpa mengulang build. Pemeriksaan tanpa emit boleh dipakai bila diperlukan. Laporkan build final gagal dan belum diverifikasi ulang; jangan mengklaim build sukses.
9. Jangan mengklaim unit test membuktikan konkurensi database. Catat perintah dan hasil aktual untuk setiap jenis verifikasi.

## Fakta Awal dari Repository

1. `migrate(id)` membaca pendaftar dan PPDB, memeriksa keberadaan dan status `lulus`, lalu mencari/membuat parent dummy, membuat siswa, dan mengubah `pendaftar.siswa_id`.
2. Belum ada pemeriksaan `siswa_id` yang sudah terisi. Request kedua tetap membuat siswa baru dan mengganti tautan siswa sebelumnya.
3. Rangkaian tersebut belum berada dalam `$transaction`. Jika update pendaftar gagal, siswa yang sudah dibuat tidak otomatis dibatalkan.
4. Parent dummy dicari melalui `sekolah_id` dan nama `Orang Tua Dummy (Migrasi PPDB)`, menggunakan `findFirst` lalu `create`. Request bersamaan berpotensi sama-sama membuat parent.
5. `PendaftarPpdb.siswa_id` sudah `Int? @unique`. Migration awal juga memiliki unique index `PendaftarPpdb_siswa_id_key`.
6. Unique tersebut mencegah dua pendaftar menunjuk siswa yang sama. Ia tidak mencegah satu pendaftar berulang kali membuat siswa lalu mengganti tautannya. Menambahkan constraint yang sama lagi tidak menyelesaikan akar masalah.
7. `Siswa.parent_id` wajib. Model `Parent` tidak memiliki constraint unik untuk identitas parent dummy.
8. Prisma memakai PostgreSQL dan versi dependency Prisma saat penyusunan adalah `6.19.2`.
9. Controller memakai `JwtSekolahAuthGuard`. `FindIdPipe` memeriksa pendaftar berdasarkan ID dan UUID sekolah. Service sendiri saat ini menerima ID saja; pertahankan validasi tenant dan bawa UUID ke query service agar validasi inti tidak hanya bergantung pada pipe.
10. Tes service yang ada memakai mock dan baru meliputi migrasi dasar, pembuatan parent, serta status belum lulus. Belum membuktikan request ulang, rollback, atau konkurensi PostgreSQL.
11. Fakta di atas berasal dari source/schema/migration repository. Belum ada reproduksi runtime atau pemeriksaan constraint pada database deployment; tidak ada klaim insiden produksi.

## Perilaku dan Invariant yang Wajib Dipertahankan

| Kondisi | Hasil yang diwajibkan |
| --- | --- |
| Pendaftar lulus, belum punya siswa | Buat satu siswa dan tautkan ke pendaftar dalam satu transaksi |
| Pendaftar sudah punya siswa valid pada sekolah yang sama | Kembalikan siswa tersebut; jangan membuat parent/siswa atau menimpa data siswa |
| Request ulang setelah siswa diedit | Kembalikan data siswa terkini; jangan mengisi ulang dari data pendaftar |
| Pendaftar belum lulus dan belum punya siswa | HTTP 400 dengan pesan bisnis jelas; tidak ada write |
| Sudah punya siswa tetapi status kemudian berubah | Kembalikan siswa yang sudah terhubung; pemeriksaan idempotensi mendahului status untuk pembuatan baru |
| Pendaftar tidak ditemukan atau berada di sekolah lain | HTTP 404; tidak ada write atau bocoran data tenant lain |
| Relasi siswa/PPDB tidak konsisten dengan sekolah pendaftar | Tolak secara aman dengan konflik yang jelas; jangan membuat siswa pengganti atau memperbaiki data diam-diam |
| Dua request untuk pendaftar sama | Keduanya akhirnya mengacu siswa sama setelah retry; total siswa baru tepat satu |
| Dua pendaftar berbeda pada sekolah sama, parent dummy belum ada | Masing-masing mendapat siswa sendiri, menggunakan satu parent dummy baru bersama |
| Salah satu write gagal | Tidak ada siswa/parent baru atau perubahan tautan yang tersisa dari transaksi gagal |
| Konflik transaksi sementara | Retry seluruh transaksi secara terbatas dengan pembacaan ulang |
| Konflik tetap terjadi setelah batas retry | HTTP 409 dengan pesan dapat mencoba kembali; tidak ada hasil parsial |

Respons sukses pertahankan bentuk `{ message, data: siswa }` dan pesan sukses yang kompatibel dengan pemanggil yang ada. Tidak perlu mengubah frontend atau menambahkan flag respons baru.

Satu parent dummy baru bersama berarti saat awalnya tidak ada parent dummy, migrasi bersamaan pada sekolah itu hanya menambah satu. Bila data lama sudah memiliki beberapa parent dummy, pilih secara deterministik, misalnya ID terkecil, dan jangan menggabungkan atau menghapus data lama otomatis.

## File yang Perlu Dibaca

| File | Tujuan |
| --- | --- |
| `Backend/src/sekolah/pendaftar_ppdb_lulus/pendaftar_ppdb_lulus.service.ts` | Pemilik alur migrasi dan penanganan error |
| `Backend/src/sekolah/pendaftar_ppdb_lulus/pendaftar_ppdb_lulus.controller.ts` | Teruskan UUID sekolah dan pertahankan respons/log aktivitas |
| `Backend/src/sekolah/pendaftar_ppdb_lulus/pendaftar_ppdb_lulus.service.spec.ts` | Perluas unit test yang sudah ada |
| `Backend/src/sekolah/pendaftar_ppdb/pipes/find-id.pipe.ts` | Pertahankan pembatasan sekolah pada endpoint |
| `Backend/src/sekolah/pendaftar_ppdb/pendaftar_ppdb.service.ts` | Periksa jalur perubahan status/relasi yang mungkin berinteraksi |
| `Backend/src/prisma/prisma.service.ts`, `prisma.mock.ts` | Transaction client dan dukungan mock |
| `Backend/prisma/schema.prisma`, `Backend/prisma/migrations/` | Constraint serta hubungan sekolah, PPDB, siswa, parent |
| `Backend/test/permit-overlap.postgres.integration-spec.ts`, `jest-permit-integration.json` | Contoh setup PostgreSQL terisolasi; jangan menyalin detail domain permit |
| `Backend/package.json`, filter exception yang berlaku | Perintah tes/build serta pemetaan status error |
| `Frontend/src/service/sekolah/pendaftar_ppdb_lulus.ts` | Konfirmasi kompatibilitas kontrak tanpa memperluas pekerjaan frontend |

## Langkah Implementasi Berurutan

### 1. Konfirmasi jalur dan kondisi awal

1. Cari semua pemanggilan `migrate()` service ini, semua penulisan `PendaftarPpdb.siswa_id`, dan lokasi lain yang membuat parent dummy dengan nama tersebut.
2. Baca controller, pipe, service, skema, dan tes sebelum mengedit. Pastikan tidak ada pengamanan baru yang sudah memenuhi kebutuhan; gunakan kembali jika sesuai.
3. Tetapkan aturan sukses: ID siswa pada respons sama dengan `pendaftar.siswa_id`, siswa dan parent berada pada sekolah terkait, serta tidak ada write tambahan pada request ulang.

### 2. Buat transaksi yang aman terhadap konkurensi

1. Rekomendasi implementasi untuk issue ini: interactive transaction Prisma dengan isolation `Prisma.TransactionIsolationLevel.Serializable` dan retry terbatas untuk `P2034`. Tidak perlu migrasi schema untuk idempotensi pendaftar yang sama.
2. Maksimal **tiga percobaan total**, termasuk percobaan pertama. Retry harus membungkus seluruh `$transaction`, sehingga setiap percobaan membaca ulang kondisi database. Jangan hanya mengulang `create()` atau `update()` terakhir.
3. Semua query yang memutuskan atau mengubah hasil migrasi harus memakai transaction client `tx`, termasuk pencarian parent dummy. Jangan membaca parent/pendaftar di luar transaksi lalu mengandalkan snapshot lama untuk write.
4. Serializability juga harus mencakup pencarian parent dummy agar dua migrasi pendaftar berbeda pada sekolah yang sama tidak sama-sama commit parent baru dari kondisi awal kosong. Buktikan melalui tes PostgreSQL.
5. Jangan mengganti mekanisme ini dengan pengecekan `findUnique` di luar transaksi, transaksi default tanpa proteksi konkurensi, atau mutex proses. Bila memilih mekanisme lain karena pola repository yang sudah tersedia, buktikan semua invariant yang sama dan jelaskan alasannya.
6. Jangan mengirim respons sukses atau melakukan side effect eksternal di dalam callback yang dapat diulang. Kembalikan hasil setelah transaksi berhasil commit. Logging aktivitas endpoint tetap dilakukan sesuai pola existing.

### 3. Terapkan urutan logika dalam transaksi

1. Teruskan UUID dari controller ke service. Query pendaftar berdasarkan ID dan sekolah yang sesuai; bila tidak ditemukan, lempar `NotFoundException`.
2. Ambil relasi siswa yang sudah terhubung serta PPDB yang diperlukan. Validasi kesesuaian sekolah pada relasi yang dipakai.
3. Jika `siswa_id` sudah terisi dan relasinya valid, langsung kembalikan siswa tersebut. Jangan mencari/membuat parent dummy, membuat siswa, mengubah siswa, atau menulis ulang tautan.
4. Jika relasi yang seharusnya ada tidak tersedia/tidak sesuai tenant, tolak konflik secara aman. Jangan menyembunyikan anomali dengan membuat record baru.
5. Hanya untuk pendaftar yang belum punya siswa: validasi `status_lulus === 'lulus'`; gunakan HTTP 400 untuk kegagalan aturan ini, bukan HTTP 500.
6. Cari parent dummy pada sekolah pendaftar dengan nama existing, urutkan ID naik agar pemilihan deterministik. Jika tidak ada, buat di dalam transaksi. Pertahankan nilai default yang sudah digunakan.
7. Buat siswa dengan mapping existing, sekolah dari pendaftar, parent hasil langkah sebelumnya, dan tahun ajaran dari PPDB terkait. Jangan memperkenalkan aturan identitas baru.
8. Tautkan siswa baru ke pendaftar dalam transaksi yang sama, lalu kembalikan siswa. Jangan menimpa hasil migrasi lain yang sudah commit; konflik serialisasi harus memicu retry dan pembacaan ulang.

### 4. Tangani error secara spesifik

1. `P2034`: retry hanya selama batas percobaan belum habis. Setelah habis, lempar HTTP 409 dengan pesan aman, misalnya `Migrasi sedang diproses. Silakan coba kembali.`
2. `P2002`: jangan diperlakukan sebagai sukses secara umum. Periksa constraint/target bila tersedia; kembalikan konflik aman tanpa membocorkan SQL atau detail internal. Hasil sukses hanya boleh berasal dari pembacaan relasi pendaftar yang benar-benar valid setelah rollback, bila ada jalur pemulihan yang memang diperlukan.
3. Jangan menangkap error dari query lalu melanjutkan query lain dalam transaksi PostgreSQL yang sudah gagal. Pemulihan dilakukan setelah transaksi tersebut berakhir/rollback.
4. Pertahankan HTTP exception bisnis yang disengaja (400, 404, 409); jangan dibungkus menjadi 500 oleh catch umum.
5. Error tak terduga tetap menjadi HTTP 500 dengan pesan umum yang aman. Log internal mengikuti pola repository tanpa membocorkan data sensitif.

### 5. Tambahkan unit test terarah

Perluas spec existing dan mock transaksi secukupnya. Tidak perlu merombak framework mock seluruh repository.

| Skenario | Assertion minimum |
| --- | --- |
| Migrasi pertama dengan parent existing | Siswa dan tautan dibuat menggunakan transaction client yang sama |
| Parent belum ada | Parent dibuat dalam transaksi, lalu dipakai siswa |
| Sudah punya siswa | Mengembalikan ID/data existing; `parent.create`, `siswa.create`, dan update tautan tidak dipanggil |
| Siswa existing sudah diedit | Nama/data hasil edit tidak ditimpa mapping pendaftar |
| Status berubah setelah migrasi | Tetap mengembalikan siswa existing, tanpa write |
| Belum lulus dan belum dimigrasi | HTTP 400, tanpa write |
| Pendaftar hilang/sekolah salah | HTTP 404, tanpa write |
| Relasi lintas sekolah/rusak | Ditolak aman, tanpa pembuatan pengganti |
| `P2034` sementara | Memulai transaksi baru dan membaca ulang; hasil akhir konsisten |
| `P2034` terus-menerus | Tepat tiga percobaan total, lalu HTTP 409 |
| `P2002` | Tidak mengembalikan sukses palsu; konflik aman dan tidak retry tanpa batas |
| Error tak terduga | HTTP 500 aman; error bisnis tetap mempertahankan statusnya |

### 6. Buktikan rollback dan konkurensi memakai PostgreSQL

1. Tambahkan integration spec khusus migrasi PPDB dan config/script kecil bila diperlukan. Gunakan pola isolasi yang sudah ada, bukan suite baru yang berlebihan.
2. Gunakan URL database tes eksplisit. Validasi target sebelum membuat fixture atau cleanup. Jangan memakai fallback ke database aplikasi/produksi dan jangan menjalankan reset database pengguna.
3. Buat fixture sekolah, tahun ajaran, PPDB, serta pendaftar lulus sesuai field wajib skema. Cleanup hanya fixture milik tes; jangan `deleteMany` seluruh tabel.
4. Uji request ulang berurutan: migrasi dua kali, pastikan ID hasil sama, pertambahan siswa tepat satu, dan tautan tetap sama.
5. Uji dua pemanggilan migrasi bersamaan untuk pendaftar sama memakai koneksi/transaksi yang benar-benar dapat overlap. Gunakan barrier terkontrol di harness bila perlu; jangan mengandalkan sleep acak sebagai bukti overlap.
6. Setelah keduanya selesai, periksa kedua hasil, jumlah siswa baru, tautan pendaftar, sekolah siswa, dan parent siswa. Tidak boleh ada siswa tambahan yang kehilangan tautan pendaftar akibat migrasi ini.
7. Uji dua pendaftar berbeda di sekolah sama ketika parent dummy awalnya kosong. Jalankan bersamaan; hasilnya dua siswa, dua tautan benar, dan tepat satu parent dummy baru.
8. Uji rollback setelah parent/siswa berhasil dibuat tetapi sebelum penautan selesai. Gunakan injeksi kegagalan terkontrol pada harness di dalam transaksi nyata; jangan menambah flag kegagalan pada API produksi. Verifikasi jumlah parent/siswa dan tautan kembali ke keadaan awal.
9. Uji request dengan UUID sekolah berbeda. Pastikan tidak ada akses/perubahan siswa tenant lain.
10. Jika database tes tidak tersedia, tetap siapkan tesnya dan dokumentasikan hambatan serta perintah untuk menjalankannya. Jangan menandai bukti konkurensi/rollback database sebagai lulus atau issue selesai penuh.

### 7. Review dan verifikasi akhir dengan satu build

Urutan wajib; jalankan dari direktori `Backend` menggunakan executable npm yang sesuai lingkungan Windows (`npm.cmd` bila diperlukan):

1. Selesaikan semua perubahan source, mock, tes, dan dokumentasi.
2. Jalankan unit test terarah: `npm test -- pendaftar_ppdb_lulus.service.spec.ts --runInBand`. Tambahkan spec controller/HTTP terkait bila berubah.
3. Jalankan integration spec baru memakai config PostgreSQL khususnya. Catat perintah nyata dalam hasil pelaksanaan; jangan mengarahkan ke config permit yang regex-nya tidak mencakup tes PPDB.
4. Jalankan regresi terdekat pendaftar PPDB yang terdampak perubahan signature/validasi. Jalankan format terarah serta pemeriksaan tanpa emit bila diperlukan. Hindari format/lint dengan autofix seluruh repository.
5. Review diff: tidak ada query inti yang keluar dari transaksi, tidak ada retry tak terbatas, tidak ada schema/fitur spekulatif, dan tidak ada perubahan pengguna tertimpa. Jalankan `git diff --check`.
6. Perbarui catatan hasil selain hasil build sebelum menjalankan build.
7. **Baru setelah semua langkah di atas selesai, jalankan `npm run build` satu kali saja.** Tidak perlu build frontend, build per tahap, atau build ulang untuk perubahan dokumentasi hasil.
8. Catat hasil build dan status akhir. Jika gagal, ikuti aturan build tunggal pada instruksi wajib; jangan mengklaim verifikasi penuh.

## Kriteria Penerimaan

- [x] Migrasi pertama pendaftar lulus berhasil dan menghasilkan tepat satu siswa baru.
- [x] Request ulang mengembalikan siswa existing tanpa membuat record atau menimpa data siswa.
- [x] Dua request bersamaan untuk pendaftar sama menghasilkan ID siswa yang sama dan hanya satu siswa baru.
- [x] Dua pendaftar berbeda yang dimigrasi bersamaan tidak menggandakan parent dummy dari kondisi awal kosong.
- [x] Seluruh write parent, siswa, dan tautan pendaftar commit/rollback bersama.
- [x] Relasi siswa, pendaftar, parent, dan PPDB konsisten dengan sekolah terkait.
- [x] UUID sekolah salah ditolak tanpa akses/perubahan tenant lain.
- [x] UUID pada sesi login harus sama dengan UUID sekolah pada URL; sesi admin maupun pegawai dari tenant lain ditolak HTTP 403 sebelum query atau write.
- [x] Validasi kelulusan untuk pembuatan baru memakai HTTP 400; idempotensi existing tetap berlaku bila status berubah.
- [x] Retry `P2034` maksimal tiga percobaan total dan konflik menetap menjadi HTTP 409.
- [x] `P2002` ditangani aman tanpa sukses palsu atau retry buta.
- [x] Unit test dan regresi terkait lulus; konkurensi dan rollback dibuktikan pada PostgreSQL terisolasi.
- [x] Kontrak respons frontend tetap kompatibel.
- [x] Build backend dijalankan hanya sekali setelah perbaikan keamanan dan hasil aktual dicatat.
- [x] Tidak ada penghapusan/penggabungan data lama otomatis atau klaim deduplikasi identitas lintas pendaftar.

## Data Lama dan Tindak Lanjut di Luar Cakupan

Perbaikan mencegah duplikasi baru melalui jalur migrasi ini; ia tidak otomatis menemukan atau memperbaiki siswa duplikat lama. Jangan menganggap siswa tanpa tautan pendaftar sebagai duplikat: siswa dapat dibuat melalui jalur lain yang sah.

Jika kebutuhan identitas lintas pendaftar disetujui kelak, buat issue terpisah untuk sumber identitas resmi, normalisasi, cakupan unik per sekolah/global, penanganan nilai kosong, audit data lama, constraint database, migrasi aman, dan respons konflik. Jangan memakai nama sebagai pengganti identitas resmi.

Penghapusan siswa existing dapat membuat `siswa_id` pendaftar menjadi null sesuai foreign key saat ini. Retensi riwayat migrasi setelah siswa sengaja dihapus adalah keputusan lifecycle terpisah; issue ini tidak memperkenalkan tombstone atau mengubah kebijakan delete.

## Hasil Pelaksanaan - Wajib Diisi AI Pelaksana

- Status implementasi: selesai dan terverifikasi, termasuk isolasi tenant sesi-vs-URL.
- File dan perubahan utama:
  - `Backend/src/sekolah/pendaftar_ppdb_lulus/pendaftar_ppdb_lulus.service.ts`: migrasi idempoten, transaksi serializable, retry `P2034`, validasi tenant/relasi, parent deterministik, dan guard tautan.
  - `Backend/src/sekolah/common/guards/jwt-auth.guard.ts`: `SekolahTenantGuard` membandingkan `request.user.uuid` dengan UUID pada URL tanpa membatasi role admin.
  - `Backend/src/sekolah/pendaftar_ppdb_lulus/pendaftar_ppdb_lulus.controller.ts`: endpoint lulus memakai JWT guard dan `SekolahTenantGuard`, serta meneruskan UUID sekolah ke service.
  - `Backend/src/sekolah/pendaftar_ppdb_lulus/pendaftar_ppdb_lulus.service.spec.ts`: cakupan idempotensi, status, tenant, relasi, retry, dan error.
  - `Backend/src/sekolah/pendaftar_ppdb_lulus/pendaftar_ppdb_lulus.controller.spec.ts`: kontrak parameter controller.
  - `Backend/src/sekolah/pendaftar_ppdb_lulus/pendaftar_ppdb_lulus.http.spec.ts`: tes HTTP sesi sekolah A terhadap URL sekolah B untuk role admin dan pegawai, tanpa query/write, serta akses sah pada tenant sendiri.
  - `Backend/test/ppdb-migration.postgres.integration-spec.ts` dan `Backend/test/jest-ppdb-migration-integration.json`: konkurensi, rollback, dan integrasi PostgreSQL terisolasi.
- Mekanisme transaksi/konkurensi dan jumlah maksimum percobaan: interactive transaction Prisma dengan isolation `Serializable`; seluruh transaction diulang maksimal tiga percobaan total hanya untuk `P2034`.
- Unit test/regresi (perintah dan hasil):
  - `npm.cmd test -- pendaftar_ppdb_lulus.service.spec.ts pendaftar_ppdb_lulus.controller.spec.ts pendaftar_ppdb_lulus.http.spec.ts --runInBand`: lulus, 3 suite dan 22 test.
  - `npm.cmd test -- pendaftar_ppdb_lulus.service.spec.ts pendaftar_ppdb_lulus.controller.spec.ts pendaftar_ppdb_lulus.http.spec.ts pendaftar_ppdb.service.spec.ts pendaftar_ppdb.controller.spec.ts pendaftar_ppdb.http.spec.ts ppdb.service.spec.ts ppdb.controller.spec.ts --runInBand`: lulus, 9 suite dan 47 test.
  - Tes HTTP membuktikan sesi admin dan pegawai sekolah A mendapat HTTP 403 saat memakai URL sekolah B untuk migrasi maupun daftar; `FindIdPipe`, service, dan query Prisma tidak dipanggil. Kedua role tetap mendapat HTTP 201 pada URL sekolah A.
- Integration test PostgreSQL, isolasi target, bukti overlap, jumlah record dan ID hasil:
  - Database sementara `selanga_issue014_test_20261119184443` dibuat di PostgreSQL lokal, seluruh 4 migration diterapkan, lalu database dihapus setelah suite.
  - Perintah efektif: `npx prisma migrate deploy`, kemudian `npx jest --config ./test/jest-ppdb-migration-integration.json --runInBand` dengan `DATABASE_URL_INTEGRATION` menunjuk database tersebut.
  - Hasil: lulus 1 suite dan 6 test. Barrier terkontrol memastikan dua transaksi sudah membaca sebelum lanjut. Request overlap pendaftar sama menghasilkan satu ID siswa dan satu siswa; dua pendaftar berbeda menghasilkan dua siswa dan satu parent dummy. Pemeriksaan mencakup tautan, sekolah siswa, dan sekolah parent.
  - Target diwajibkan eksplisit melalui `DATABASE_URL_INTEGRATION`, harus PostgreSQL, dan nama database harus mengandung `test`, `integration`, atau `issue014`; tidak ada fallback ke `DATABASE_URL` aplikasi.
- Bukti rollback setelah write berhasil: integration test menyuntikkan kegagalan pada operasi penautan melalui proxy transaction harness. Request menghasilkan HTTP 500 terkontrol, lalu jumlah siswa dan parent kembali nol serta `siswa_id` pendaftar kembali `null`.
- Pemeriksaan statis/diff:
  - Prettier terarah: lulus.
  - Type-check terarah untuk service/controller/guard/HTTP test yang berubah: lulus.
  - `npx tsc --noEmit --incremental false` pada seluruh backend gagal karena error lama di luar cakupan, terutama seed yang sudah terhapus, `scratch/runPpdbSeed.ts`, dan spec administrator/presensi/PPDB publik yang sudah tidak sinkron. Tidak ada error yang menunjuk file Issue 014.
  - `git diff --check`: lulus; hanya mengeluarkan warning line ending pada working tree.
- Build final (perintah, jumlah eksekusi, hasil): `npm.cmd run build` setelah perbaikan isolasi tenant; satu eksekusi; lulus tanpa error.
- Pekerjaan tersisa/hambatan: tidak ada pekerjaan fungsional tersisa untuk Issue 014. Masalah identitas lintas pendaftar berdasarkan NISN/NIK tetap di luar cakupan dan belum diselesaikan.
