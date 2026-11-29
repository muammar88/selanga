# Issue 081 — Perbaiki relasi pegawai–jabatan lintas sekolah dan penghapusan yang tertunda

Tanggal: 29 November 2026.
Status: **DONE — source dipush, deployment dan migrasi production sukses, job penghapusan COMPLETED**.
Repository: `D:\PROJECT\Selanga`.
Area: seed, validasi pegawai, constraint database, penghapusan sekolah, dan koreksi data production terarah.

Bukti akhir: [081-evidence/verification.md](081-evidence/verification.md).
Release `471c076`, CI [46278505164](https://github.com/muammar88/selanga/actions/runs/46278505164)
SUCCESS. Job sekolah 1 COMPLETED; pegawai, pendaftar PPDB, dan file sekolah 2
terverifikasi tetap utuh. Koreksi tambahan relasi PPDB mendapat persetujuan eksplisit
pengguna. Batas cakupan seed PPDB legacy dicatat pada bukti akhir.

## 1. Hasil yang diminta

Perbaikan dilakukan pada **local/source** dan **data production**, dengan tujuan:

1. Pegawai selalu memakai jabatan milik sekolahnya sendiri.
2. Seed tidak membuat hubungan lintas sekolah akibat ID jabatan yang ditulis tetap.
3. API dan database menolak hubungan tersebut agar kesalahan tidak berulang.
4. Penghapusan sekolah mengenali hubungan lintas sekolah sebelum mutasi destruktif
   dan menampilkan pesan aman yang dapat dipahami pengguna.
5. Data production yang terbukti salah dikoreksi ke jabatan pengganti yang benar,
   tanpa menghapus pegawai sekolah lain atau memindahkan tenant pegawai.
6. Job penghapusan yang sudah tertunda dapat melanjutkan setelah koreksi diverifikasi
   dan kelanjutan penghapusan telah diotorisasi.

## 2. Fakta awal yang telah diverifikasi

Pada pemeriksaan production, backend berjalan pada revision
`2e7785f4beecb627eb676ef65acb4bca20132307`. Prisma migrate status melaporkan
**17 migrasi sudah terpasang**. Ini tidak membuktikan semua data benar.

Temuan read-only saat itu:

| Fakta | Hasil |
| --- | --- |
| Sekolah sasaran job penghapusan | school_id 1 |
| Status/fase job | RETRY / DELETING_DATABASE |
| Relasi tidak konsisten | 1 pegawai milik sekolah 2 memakai jabatan milik sekolah 1 |
| Error | `Foreign key constraint violated ... Pegawai_jabatan_id_fkey` |
| Constraint existing | `Pegawai.jabatan_id → JabatanSekolah.id`, ON DELETE RESTRICT |

Kode `deleteTenantRows()` sudah menghapus pegawai sekolah sasaran sebelum jabatan
sekolah itu. Pegawai sekolah lain memang tidak ikut dihapus, sehingga FK menahan
penghapusan jabatan yang masih direferensikan. **Jangan menyelesaikan masalah ini
dengan menghapus semua pegawai yang memiliki jabatan_id tersebut.**

`Backend/seeds/pegawai.seed.ts` mempunyai pola yang menjelaskan risiko yang sama:
pegawai dengan sekolah_id 2 diberi jabatan_id 1. Jangan menganggap ID 1 pasti
jabatan sekolah tertentu pada DB baru. Data production harus diperiksa ulang;
angka pada tabel di atas adalah baseline pemeriksaan, bukan konstanta remediation.

Source HEAD juga sudah mempunyai `assertJabatanInSchool()` di PegawaiService,
dipanggil pada create/update. Audit dan perkuat yang diperlukan; jangan membuat
helper validasi kedua atau mengklaim kontrol itu belum ada tanpa membaca source.

## 3. Instruksi untuk AI pelaksana

1. Baca seluruh issue, aturan repository, source terkini, dan git status.
2. Jangan terlalu banyak bertanya. Selesaikan pilihan teknis rutin melalui source,
   tes, pola repository, dan keputusan yang sudah tersedia.
3. Langsung perbaiki kekurangan dalam cakupan yang ditemukan pada pemeriksaan.
   Jangan hanya membuat daftar saran bila pekerjaan tersebut sudah diotorisasi.
4. Pertanyaan hanya untuk keputusan material: jabatan pengganti ambigu, akses yang
   belum tersedia, koreksi data production, atau kelanjutan penghapusan permanen.
   Jika otorisasi eksplisit sudah diberikan dalam sesi pelaksanaan, jangan meminta ulang.
5. Pembuatan issue ini **tidak menjalankan atau mengotorisasi sendiri mutasi data**.
   Sebelum koreksi production, siapkan mapping dan dampak konkret untuk ditinjau.
   Nama jabatan yang sama membantu pencarian, tetapi bukan alasan memilih MIN(id).
6. Jangan menimpa pekerjaan Issue 079/080 atau perubahan pengguna di workspace.
7. Jangan menghapus pegawai asing, menonaktifkan FK, memakai ON DELETE CASCADE pada
   relasi ini, mengubah sekolah_id pegawai agar cocok, atau mereset DB/seed production.
8. Gunakan DB uji terisolasi untuk tes. Tidak ada Docker lokal/Testcontainers,
   fuzzing production, atau penghapusan sekolah pelanggan sebagai tes regresi.
9. Lakukan **tiga putaran pengecekan bagian 11**; langsung kerjakan kekurangan.
10. **Build hanya pada satu tahap final bagian 12**, bukan setiap putaran audit.

## 4. File yang harus dibaca

- `Backend/prisma/schema.prisma`: Pegawai, JabatanSekolah, Sekolah, SchoolDeletionJob.
- `Backend/prisma/migrations/`: constraint dan perubahan schema existing.
- `Backend/seeds/pegawai.seed.ts`, `Backend/seeds/jabatanSekolah.seed.ts`.
- Pemanggil kedua seed dalam entry seeding existing.
- `Backend/src/sekolah/pegawai/pegawai.service.ts`, DTO, controller, pipe, dan tesnya.
- `Backend/src/administrator/sekolah/school-deletion.service.ts`.
- `Backend/src/administrator/sekolah/school-deletion.service.spec.ts`.
- `Backend/src/administrator/sekolah/school-deletion.postgres.spec.ts`.
- `Backend/src/common/service/school-tenant-policy.ts`.
- `Frontend/src/modules/Administrator/Daftar_sekolah/Daftar_sekolah.vue`.
- `Frontend/src/service/administrator/sekolah.ts`.

## 5. Urutan kerja dan artefak

Urutan awal wajib: inventaris read-only → siapkan kode/alat koreksi → tes dan tiga
audit. Setelah itu pilih satu jalur tahap akhir sesuai otorisasi:

- **CI yang langsung deploy otomatis:** pegang execution lock job, backup dan
  koreksi data yang disetujui terlebih dahulu → satu push/run final CI untuk
  build dan migrate/deploy → verifikasi → lepaskan lock untuk resume yang disetujui.
  Jangan build native tambahan. Lock hanya menahan job sasaran; layanan lain tetap berjalan.
- **Build/deploy terpisah:** satu build final → koreksi production yang disetujui
  dengan lock/backup → migration/deploy artefak siap → resume → verifikasi.

Jangan memicu pipeline migration otomatis ketika data masih melanggar FK baru.

Buat sedikit artefak di `Docs/Issues/081-evidence/`:

1. `verification.md`: baseline, perubahan, hasil tes, audit 1/2/3, build dan keterbatasan.
2. Contoh laporan dry-run dengan ID fiktif, jika perlu menjelaskan format alat koreksi.

Laporan mapping nyata, backup database, credential, token dan identitas pegawai
tetap di lokasi privat server. Jangan menaruh dump atau data pelanggan di repository.

## 6. Tahap A — Konfirmasi baseline tanpa mengubah data

1. Verifikasi revision aplikasi production dan status migration terbaru, jangan
   hanya mengandalkan hasil pemeriksaan sebelumnya.
2. Baca job penghapusan terkait: ID, school_id, status, phase, attempt, dan error.
   Hindari menyalin nama pegawai/username/data sekolah ke log publik.
3. Jalankan query read-only untuk seluruh relasi pegawai–jabatan yang berbeda tenant:

```sql
SELECT p.id AS pegawai_id,
       p.sekolah_id AS pegawai_sekolah_id,
       p.jabatan_id AS jabatan_lama_id,
       j.sekolah_id AS jabatan_sekolah_id
FROM "Pegawai" p
JOIN "JabatanSekolah" j ON j.id = p.jabatan_id
WHERE p.sekolah_id <> j.sekolah_id
ORDER BY p.sekolah_id, p.id;
```

4. Untuk tiap baris, cari kandidat jabatan pada **sekolah pegawai**, berdasarkan
   makna jabatan dan data existing. Cocokkan nama yang dinormalisasi untuk pencarian;
   jangan otomatis menggabungkan/menghapus duplikat jabatan.
5. Dry-run menampilkan pegawai_id, sekolah_id, jabatan lama beserta sekolahnya,
   kandidat jabatan baru beserta sekolahnya, jumlah kandidat, dan alasan mapping.
6. Jika tidak ada kandidat atau kandidat lebih dari satu, tandai AMBIGUOUS dan
   minta keputusan pemilik. Jangan membuat jabatan baru, memilih angka pertama,
   memindahkan pegawai, atau menjalankan UPDATE pada baris itu.
7. Periksa FK aktual melalui pg_constraint. Bedakan schema drift dari data yang
   secara FK lama masih valid tetapi melanggar invariant tenant aplikasi.

## 7. Tahap B — Perbaiki source dan constraint

### B1. Seed

1. Ganti hubungan pegawai–jabatan berdasarkan angka ID tetap menjadi hasil lookup
   jabatan milik sekolah fixture yang sedang dibuat.
2. Reuse pola seedReference/fixture existing jika cocok. Identifikasi sekolah dari
   identitas fixture yang stabil; jangan bergantung pada urutan autoincrement.
3. Jabatan sekolah harus tersedia sebelum seed pegawai. Jika referensi tidak ada
   atau ambigu, hentikan seed dengan pesan jelas; jangan fallback ke sekolah lain.
4. Pertahankan kontrak seed existing dan data yang tidak terkait. Jangan refactor
   seluruh seed menjadi sistem baru atau menjalankan seed demo di production.

### B2. API pegawai

1. Telusuri create dan update hingga Prisma write. Reuse assertJabatanInSchool()
   dan scope sekolah dari identitas/route yang telah diotorisasi server.
2. Jabatan milik tenant lain atau ID tidak valid ditolak sebelum write dan efek
   samping file. DTO tidak boleh mengubah sekolah_id melalui mass assignment.
3. Update yang tidak mengirim jabatan_id tidak mengubah jabatan existing diam-diam.
   Jika record existing sudah tidak konsisten, jangan memperbaikinya ke jabatan
   sembarang sebagai efek samping edit field lain; gunakan alur koreksi terarah.
4. Cocokkan transaksi/tenant lock dengan pola existing supaya pemeriksaan tenant
   dan perubahan tidak membuka race dengan penghapusan sekolah/jabatan.
5. Uji dan tangani pelanggaran constraint sebagai error aplikasi yang aman;
   jangan mengembalikan stack/query Prisma kepada pengguna.

### B3. Jaminan database

1. Tambahkan unique key komposit pada JabatanSekolah untuk `[sekolah_id, id]`.
2. Ubah relasi Pegawai.jabatanSekolah menjadi FK komposit:
   `[sekolah_id, jabatan_id] → JabatanSekolah[sekolah_id, id]`.
3. Pertahankan restriksi penghapusan; gunakan onDelete Restrict dan onUpdate
   Restrict agar perubahan jabatan tidak memindahkan tenant pegawai lewat cascade.
   Pastikan relasi Pegawai.sekolah yang memakai sekolah_id tetap valid pada Prisma.
4. Buat migration SQL terarah. Jangan db push, migrate reset, atau mengedit migrasi
   yang sudah applied. Pertahankan FK lama sampai penggantinya valid; jangan ada
   jendela tanpa proteksi relasi. Periksa generated SQL, bukan hanya schema.prisma.
5. Migration **tidak boleh menebak mapping atau mengubah data pegawai**. Jika ada
   mismatch, berhenti dengan diagnostik aman dan instruksi remediation yang jelas.
6. Urutan production: koreksi mismatch lebih dahulu dalam window yang dikendalikan,
   baru terapkan/validasi constraint. Jangan push migration otomatis ke production
   sebelum remediation siap, karena deploy existing menjalankan migrate deploy.
7. Prisma generate/validate diperbolehkan untuk tes sebelum build final; ini bukan
   build image/produksi. Jangan lupa regenerate client untuk schema baru pada DB uji.

## 8. Tahap C — Pemeriksaan penghapusan dan pesan pengguna

1. Reuse SchoolDeletionService; jangan membuat jalur DELETE kedua.
2. Sebelum request baru menandai sekolah sebagai sedang dihapus atau membatalkan
   build, periksa apakah jabatan sekolah sasaran masih direferensikan pegawai asing.
3. Jalankan pemeriksaan kembali dalam fase deleteDatabase(), dengan transaksi dan
   lock existing, sebelum deleteTenantRows(). Ini melindungi job lama dan perubahan
   yang terjadi setelah pemeriksaan request awal.
4. Temuan tidak boleh mengubah atau menghapus pegawai sekolah lain. Laporkan kode
   stabil, misalnya `SCHOOL_DELETION_CROSS_TENANT_REFERENCE`, dengan pesan:
   “Penghapusan tertunda karena ada relasi pegawai–jabatan lintas sekolah.
   Administrator perlu memperbaiki data terkait terlebih dahulu.”
5. Jangan membocorkan nama/username/data pribadi tenant lain ke response. Detail
   teknis dan ID untuk remediation hanya tersedia di diagnostik operator berizin.
6. Pertahankan job lama dan mekanisme retry/resume existing. Jangan menghapus job
   supaya bisa membuat ulang, menghapus deletion_requested_at, atau memaksa status
   COMPLETED agar UI tampak berhasil.
7. Jangan melonggarkan tenant filter deleteMany, menambahkan cascade, atau melepas
   foreign key sebagai jalan pintas. Urutan pegawai → jabatan existing dipertahankan.
8. Frontend sudah menampilkan error job RETRY. Pertahankan polling existing; ubah
   hanya jika diperlukan agar kode/pesan aman tersebut terlihat dan error request
   baru tidak selalu ditutupi pesan umum “Gagal memulai penghapusan”.
9. Setelah constraint komposit aktif, periksa lintasan P2003 baru dan mapping error.
   Jangan menyamarkan seluruh P2003 menjadi “lintas sekolah” tanpa bukti relasinya.

## 9. Tahap D — Alat dan runbook koreksi production

Siapkan alat kecil terarah mengikuti pola script repository, **dry-run sebagai default**.
Apply memerlukan mapping eksplisit, pemeriksaan database sasaran, dan persetujuan
yang berlaku pada sesi pelaksanaan. Jangan menjalankan semua seed untuk memperbaiki satu baris.

### D1. Persiapan sebelum apply

1. Siapkan mapping hasil tahap A yang konkret dan dampak kelanjutannya: pegawai
   sekolah lain tetap ada; job sekolah sasaran akan dapat meneruskan penghapusan permanen.
2. Pastikan koreksi mapping dan resume penghapusan telah diotorisasi. Jika belum,
   tanyakan satu kali setelah mapping/SQL/dampak siap ditinjau, bukan pertanyaan teknis rutin.
3. Buat backup DB yang dapat diverifikasi serta snapshot privat baris terkait dan
   job deletion. Simpan di server dengan akses terbatas, bukan Git.
4. Kendalikan runner sebelum mengoreksi data. Saat ini runner retry otomatis.
   **Mengubah SCHOOL_DELETION_RUNNER_ENABLED saja tidak cukup**: flag tersebut
   mengendalikan bootstrap timer, sedangkan request dapat langsung memanggil runJob().
5. Reuse execution advisory lock job pada withExecutionLock(): namespace
   `selanga-school-deletion-v1` dan job ID yang benar. Pegang lock pada koneksi
   terpisah yang bertahan selama maintenance, termasuk saat API diredeploy.
   Jangan memegangnya dari container API yang akan dihentikan. Jangan membuka
   transaksi database berjam-jam; pisahkan session lock dari transaksi UPDATE singkat.
6. Jika mekanisme lock/maintenance tidak bisa dibuktikan aman, berhenti sebelum
   mutasi dan jelaskan blocker. Jangan menutup koneksi pemegang lock tanpa sengaja
   karena job dapat melanjutkan segera. Tidak perlu mematikan layanan sekolah lain
   bila satu job dapat dikendalikan secara tepat.

### D2. Apply mapping yang telah disetujui

1. Mulai transaksi singkat. Ambil tenant write lock existing untuk sekolah yang
   terlibat dalam urutan ID konsisten; kunci baris pegawai/jabatan/job yang dibutuhkan.
2. Periksa kembali school_id, jabatan lama, jabatan baru, status job, dan bahwa jabatan
   pengganti benar-benar milik sekolah pegawai. Data berubah sejak dry-run → batalkan.
3. UPDATE hanya pegawai_id yang ada dalam mapping, dengan kondisi sekolah_id dan
   jabatan_id lama yang diharapkan. Jangan memakai UPDATE semua pegawai berdasarkan
   jabatan_id saja. Pastikan affected rows tepat; hasil nol/lebih dari rencana harus
   diperlakukan sebagai konflik, bukan sukses.
4. Jika mapping sudah diterapkan dan semua nilai sasaran cocok, laporkan ALREADY_FIXED
   tanpa update ulang. Rerun alat tidak boleh mengganti jabatan kembali atau membuat duplikat.
5. Verifikasi mismatch yang ditangani sudah nol, pegawai masih berada pada sekolah
   yang sama, serta role baru sesuai mapping. Baru commit.
6. Jangan mengubah job menjadi sukses atau menjalankan DELETE manual dalam transaksi
   koreksi pegawai. Catat perubahan actor/waktu/ID secara privat tanpa password.

### D3. Migration, deploy, dan resume

1. Dengan execution lock job tetap dikendalikan, pastikan tidak ada mismatch tersisa
   yang akan menggagalkan FK komposit. Koreksi tambahan yang tidak disetujui tidak boleh ditebak.
2. Terapkan migration/deploy melalui alur existing yang diotorisasi, menggunakan
   image build final bagian 12. Jangan mematikan preflight disk/RAM/backup/rollback.
3. Verifikasi FK komposit benar-benar tervalidasi dan source API baru aktif.
4. Lepaskan lock maintenance hanya setelah siap melanjutkan penghapusan yang telah
   diotorisasi. Gunakan job existing; mekanisme retry normal dapat melanjutkan.
5. Pantau sampai COMPLETED atau blocker konkret berikutnya. Jangan menandai selesai
   hanya karena UPDATE pegawai berhasil. Jika muncul FK lain, investigasi read-only;
   jangan menghapus data asing untuk melewatinya.
6. Buktikan sekolah/pegawai yang dipertahankan masih ada, relasinya konsisten,
   dan file sekolah lain tidak berubah. Bukti penghapusan nyata hanya untuk job
   yang sudah diotorisasi, bukan eksperimen pada sekolah lain.

### D4. Batas rollback

Rollback aplikasi/migration tidak boleh memulihkan relasi lintas sekolah yang salah.
Jangan menjalankan SQL balik ke jabatan lama jika jabatan/sekolah lama sudah dihapus
atau FK baru menolaknya. Sebelum resume, kegagalan harus mempertahankan data dan
menahan job. Sesudah penghapusan permanen, pemulihan membutuhkan prosedur backup
terpisah dan keputusan pemilik; jangan mengklaim rollback kode mengembalikan data terhapus.

## 10. Tes yang wajib dan perintah

Skenario minimum pada fixture tenant A/B:

1. Seed tetap menghubungkan pegawai ke jabatan tenant yang benar walau ID bergeser.
2. Seed gagal aman jika referensi hilang/ambigu; tidak fallback ke tenant lain.
3. API create/update menolak jabatan B untuk pegawai A tanpa write/file yatim.
4. Create/update valid tetap bekerja; field sekolah_id tidak dapat dipaksakan client.
5. PostgreSQL benar-benar menolak write lintas sekolah lewat FK komposit meskipun
   bypass service; hubungan sah dan penghapusan normal tetap berjalan.
6. Pada schema legacy uji, buat pegawai B yang mereferensikan jabatan A. Deletion
   precheck menolak request baru tanpa marker/cancel build atau penghapusan apa pun.
7. Job legacy yang sudah RETRY/DELETING_DATABASE mendapat pesan aman; data B utuh.
8. Setelah koreksi yang benar, job existing dapat selesai; seluruh data/file B utuh.
9. Alat dry-run tidak write; apply hanya mapping disetujui; stale mapping/ambigu
   rollback; apply kedua menjadi ALREADY_FIXED. Execution lock benar-benar menahan runner.
10. Migration pada data konsisten lulus; data tidak konsisten ditolak sebelum
    melepas FK lama. Jalur error tidak mengeluarkan raw invocation Prisma ke UI.

Kasus legacy-invalid dan FK-komposit-valid perlu DB/schema uji yang berbeda atau
fase migration uji berurutan. Jangan melepas constraint production demi membuat fixture.

Runner PostgreSQL existing menggunakan `SCHOOL_DELETION_TEST_DATABASE_URL` dan dapat
memakai client khusus `SCHOOL_DELETION_TEST_PRISMA_CLIENT` (default client-075).
Pastikan client dan schema uji sesuai perubahan baru; suite yang skipped karena env
tidak tersedia **bukan PASS** dan tidak membuktikan constraint/lock bekerja.

Dari folder Backend, periksa konfigurasi lalu gunakan perintah terarah:

```powershell
npx.cmd prisma validate
npx.cmd prisma generate
npx.cmd jest --runInBand --runTestsByPath src/sekolah/pegawai/pegawai.service.spec.ts src/administrator/sekolah/school-deletion.service.spec.ts
npx.cmd jest --runInBand --runTestsByPath src/administrator/sekolah/school-deletion.postgres.spec.ts
```

DB integration harus terisolasi dan env runner harus benar sebelum menjalankan
perintah terakhir. Tambahkan tes seed pada runner `Backend/test/jest-seeds.json`
dan tes alat remediation mengikuti pola repository; gunakan path nyata, bukan
placeholder perintah. Jika frontend berubah, jalankan tes Vitest terarah.

## 11. Tiga putaran pengecekan — langsung perbaiki kekurangan

### Pengecekan 1/3: cakupan dan invariant tenant

1. Periksa seed, validasi existing, FK komposit, semua pemanggil relasi yang terdampak.
2. Cocokkan perubahan dengan tahap A–D dan pastikan tidak ada penghapusan tenant asing.
3. Selesaikan langkah atau tes yang masih tertinggal; verifikasi area terdampak.

### Pengecekan 2/3: kegagalan, race, dan keselamatan data

1. Periksa stale mapping, duplicate role names, validasi versus concurrent writes,
   job retry aktif, lock maintenance, migration pada data kotor, serta rollback.
2. Gunakan PostgreSQL nyata terisolasi untuk bukti FK/transaction/advisory lock.
3. Langsung perbaiki temuan dan ulang tes yang diperlukan, tanpa build produksi.

### Pengecekan 3/3: regresi dan kesiapan operasi

1. Pastikan kontrol sekolah lain, histori keuangan, file privat, dan job existing utuh.
2. Periksa mapping production, persetujuan yang berlaku, backup, prosedur resume,
   error UI, hasil tes, serta blocker lingkungan.
3. Kerjakan sisa yang dapat diselesaikan. Tidak perlu mengulang tiga audit dari awal.

Catat temuan → perbaikan → bukti tiap putaran. Jangan menjalankan build pada ketiga
putaran. Jangan mengulang seluruh tes tiga kali bila source tetap sama dan buktinya cukup.

## 12. Satu tahap build final

1. Setelah source, migration, alat koreksi, dan tiga pengecekan stabil, masuk ke
   satu tahap akhir sesuai jalur bagian 5. Jika menggunakan build native terpisah:
   Backend `npm.cmd run build` sekali; Frontend sekali hanya jika source frontend berubah.
2. Jika CI release telah diotorisasi dan CI membuild target yang sama, gunakan
   satu run final CI sebagai build release; jangan menambah build native duplikat
   hanya untuk mengulang bukti yang sama. Tidak ada Docker lokal atau APK/AAB build.
3. Jangan push/workflow_dispatch pada setiap audit. Jika CI langsung migrate/deploy,
   pegang execution lock dan selesaikan koreksi production yang disetujui **sebelum**
   push/run final. Pertahankan koneksi pemegang lock sampai release tervalidasi.
   Jika apply production belum diotorisasi, jangan memicu pipeline yang akan migrate;
   laporkan kesiapan source dan blocker tersebut secara konkret.
4. Jika hanya backend berubah, jangan menjalankan Flutter build. Bila workflow
   existing membuild image worker karena backend termasuk dependensinya, catat
   invocation tersebut dengan jujur; jangan memicu run kedua tanpa kebutuhan.
5. Kegagalan build diperbaiki lalu retry hanya target yang perlu. Catat semua
   percobaan, termasuk gagal. Beberapa retry tidak boleh dilaporkan sebagai satu invocation.
6. Ikuti urutan koreksi/migration/deploy pada bagian 5 dan 9 sesuai jalur yang dipilih.
   Jangan rebuild image setiap kali data dikoreksi. Jika source harus berubah lagi,
   bukti build lama menjadi stale.
7. Bila production/DB uji belum dapat diakses, tuntaskan pekerjaan independen dan
   laporkan PARTIAL dengan blocker nyata. Jangan menyatakan data production sudah diperbaiki.

## 13. Acceptance criteria dan laporan akhir

- [x] Baseline production dan mismatch dipastikan ulang secara read-only.
- [x] Seed tidak memakai jabatan lintas sekolah atau asumsi ID autoincrement.
- [x] Validasi create/update reuse kontrol existing dan punya regresi tenant A/B.
- [x] FK komposit valid, restrict, dan diuji pada PostgreSQL nyata.
- [x] Migration tidak menebak koreksi data atau melepas perlindungan FK terlalu awal.
- [x] Request dan fase eksekusi deletion mengenali blocker sebelum mutasi destruktif.
- [x] UI menerima pesan aman, bukan raw Prisma invocation/metadata tenant lain.
- [x] Dry-run dan mapping koreksi konkret tersedia; tidak ada nama/credential pelanggan di Git.
- [x] Koreksi production hanya dijalankan sesuai otorisasi, backup dan kontrol runner.
- [x] Apply terarah, idempotent, menolak stale/ambigu, dan tidak memindahkan tenant pegawai.
- [x] Job existing selesai setelah resume yang disetujui; atau blocker konkret dilaporkan.
- [x] Sekolah/pegawai/file tenant lain tetap utuh.
- [x] Tiga pengecekan dicatat; build hanya satu tahap akhir, invocation transparan.

Laporan akhir memisahkan: perubahan local/source, hasil tes, status migration,
koreksi production yang benar-benar terjadi, status job penghapusan, serta sisa
blocker/risiko. Jangan menyamakan “kode sudah dibuat” dengan “data production sudah
dikoreksi”, atau “migration up to date” dengan “seluruh hubungan tenant sudah benar”.
