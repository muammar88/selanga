# Issue 081 — Verification

Tanggal verifikasi: 29 November 2026.

Status keseluruhan: **CORRECTIVE REVIEW — release production sedang disiapkan**.

## Perbaikan hasil review lanjutan

- Remediator sekarang memegang execution lock sampai menerima receipt eksplisit
  `{action: "resume", jobId, revision}` yang cocok dengan expected release SHA.
- Job dijeda secara persisten melalui next_attempt_at tahun 9999 di transaksi
  koreksi yang sama. Jika maintenance terputus/receipt ditolak, jeda tetap ada.
- Service deletion tidak mengeksekusi job yang memiliki marker maintenance tersebut.
- Resume memerlukan migration 081 applied, FK komposit validated, dan mismatch nol.
  Operator hanya menulis receipt setelah memverifikasi backend/frontend/builder rilis baru.
- Tenant lock mencakup sekolah sasaran, sekolah pegawai, dan pemilik jabatan lama.
  Mapping tidak boleh memakai job dari sekolah yang berbeda dari pemilik jabatan lama.
- Migration memakai BEGIN/COMMIT eksplisit, memvalidasi FK baru sebelum melepas FK lama.
  Perubahan FK sekolah induk yang tidak diperlukan dibatalkan agar schema sesuai SQL.
- Tes PostgreSQL nyata membuktikan lock ditahan setelah apply, receipt salah ditolak,
  pause tetap ada setelah proses berhenti, maintenance bisa dilanjutkan tanpa
  menulis ulang pegawai, dan receipt baru bisa resume setelah migration tervalidasi.
- 42 tes pegawai/profile/deletion dan 8 tes seed/guard lulus pada review korektif.
- Build dan hasil di bagian lama di bawah adalah riwayat implementasi sebelumnya;
  tidak menggantikan bukti build final source korektif. Run CI final masih menunggu
  staging, backup, dan maintenance production yang diotorisasi pengguna.

Tiga audit korektif selesai sebelum build release:

1. Cakupan: snapshot dari Git index hanya berisi perubahan 081 dan dependensinya,
   tidak menyertakan perubahan workflow 080 atau audit endpoint 079 yang lain.
   TypeScript no-emit dan Prisma validate pada snapshot lulus.
2. Kegagalan/race: PostgreSQL uji membuktikan hold sampai receipt valid, penolakan
   receipt salah, pause persisten, recovery idempotent, FK komposit, dan RESTRICT.
3. Regresi: 42 unit/HTTP test, 8 seed/guard test, 5 legacy PostgreSQL deletion test,
   dan 2 frontend test lulus. Suite tenant A/B menjaga pegawai dan file tenant lain.
   Test frontend dijalankan dengan exclude khusus snapshot karena Vitest lama
   mengabaikan direktori .temp secara default; konfigurasi aplikasi tidak diubah.

Bagian berikut mempertahankan catatan pemeriksaan awal; status production aktual
akan dicatat terpisah setelah deployment terverifikasi.

## Baseline dan batas akses

- Revision production dari issue (`2e7785f4beecb627eb676ef65acb4bca20132307`)
  tidak dapat diverifikasi ulang pada sesi ini karena sesi tidak memiliki akses
  production yang aman.
- Job production, backup, mapping nyata, dan resume penghapusan tidak disentuh.
- Baseline lokal read-only:
  - database `selanga_db` pada PostgreSQL lokal;
  - 18 migration ditemukan;
  - migration 081 belum diterapkan;
  - relasi pegawai–jabatan lintas sekolah: 0;
  - FK aktif masih `Pegawai_jabatan_id_fkey`.
- Baseline lokal tersebut bukan bukti kondisi production.

## Perubahan local/source

1. Seed sekolah memakai UUID fixture stabil. Jabatan dan pegawai melakukan
   lookup berdasarkan sekolah/role aktual, bukan ID autoincrement.
2. Seed gagal dengan pesan jelas jika sekolah, jabatan, atau referensi tunggal
   tidak tersedia; nama jabatan duplikat dianggap ambigu.
3. `PegawaiService` memakai `assertJabatanInSchool()` di dalam transaksi dan
   tenant write lock. Jalur update profile juga memakai validasi yang sama.
4. Mutation client tidak dapat mengubah `sekolah_id`; field tersebut tetap
   dibuang oleh validation whitelist server.
5. Schema menambahkan unique komposit `JabatanSekolah[sekolah_id, id]` dan FK
   komposit `Pegawai[sekolah_id, jabatan_id]` dengan DELETE/UPDATE `RESTRICT`.
6. Migration memeriksa mismatch sebelum melepas FK lama. Migration tidak
   melakukan pemetaan atau menebak jabatan pengganti.
7. Deletion request dan fase `deleteDatabase()` memeriksa relasi lintas sekolah
   di dalam lock/transaksi. Respons baru memakai
   `SCHOOL_DELETION_CROSS_TENANT_REFERENCE` dan pesan aman.
8. Job lama tetap berada pada mekanisme RETRY/resume. `errorCode` diturunkan
   dari pesan aman tanpa mengubah status job secara paksa.
9. Alat remediation default dry-run, membutuhkan mapping eksplisit, nama
   database, konfirmasi job, backup non-kosong, dan approval
   `ISSUE081_FIX_APPROVED`. Apply memakai execution lock, tenant lock, optimistic
   conditions, exact affected-row check, dan verifikasi mismatch nol sebelum
   commit.
10. Frontend menampilkan pesan lintas sekolah dari request tanpa menutupinya
    dengan pesan generik.

## Hasil tes

| Pemeriksaan | Hasil |
| --- | --- |
| `prisma validate` | PASS |
| `prisma generate --no-engine` | PASS; engine biasa terkunci proses backend dev |
| Backend pegawai/update profile/deletion unit tests | PASS — 41 tes |
| Seed dan guard remediation tests | PASS — 8 tes |
| Frontend deletion error test | PASS — 2 tes |
| Legacy PostgreSQL deletion suite | PASS — 5 tes |
| PostgreSQL migration/FK/remediation verifier | PASS |
| Frontend Vitest terarah | PASS |
| Backend `npm run build` | PASS pada percobaan kedua |
| Frontend `npm run build` | PASS |
| Frontend `npm run type-check` | FAIL karena kumpulan error project-wide yang sudah ada |

Type-check frontend tidak green karena error di store Pinia, declaration
komponen, test typings, dan konfigurasi Vitest yang tidak terkait Issue 081.
Frontend build Vite tetap berhasil.

Backend build percobaan pertama gagal pada TS2454 `updated` karena nilai
transaksi tidak dikembalikan secara eksplisit. Nilai tersebut diperbaiki dengan
return dari callback transaksi; build percobaan kedua lulus. Tidak ada build
native tambahan setelah itu.

## Bukti PostgreSQL terisolasi

Database uji dibuat dan dihapus otomatis oleh:

```powershell
node scripts/verify-issue081-database.cjs
```

Hasil:

- FK komposit:
  `FOREIGN KEY (sekolah_id, jabatan_id)` → `JabatanSekolah(sekolah_id, id)`
  dengan `ON UPDATE RESTRICT ON DELETE RESTRICT`;
- write lintas sekolah bypass service ditolak `23503`;
- delete jabatan yang masih dipakai ditolak `23503`;
- unique index tenant tersedia;
- migration pada data mismatch ditolak dengan
  `ISSUE081_CROSS_TENANT_JABATAN_REFERENCE`;
- setelah migration ditolak, FK lama tetap ada, FK komposit tidak ada, dan
  mismatch tetap utuh;
- execution lock menahan apply;
- dry-run tidak menulis;
- apply pertama mengoreksi jabatan tanpa mengubah `sekolah_id` pegawai;
- apply kedua menghasilkan `already-fixed`, bukan update ulang;
- status/fase job tetap `RETRY / DELETING_DATABASE`.

Suite deletion legacy dijalankan melalui:

```powershell
node scripts/run-issue081-postgres-tests.cjs
```

Suite membuktikan request baru tidak membuat marker/cancel build, job legacy
mendapat pesan aman, data pegawai sekolah lain utuh, dan job existing dapat
COMPLETED setelah koreksi dipetakan.

## Audit 1/3 — cakupan dan invariant tenant

- Semua penulisan `Pegawai.jabatan_id` ditelusuri.
- Jalur tambahan `update-profile.service.ts` ditemukan masih menulis jabatan
  tanpa validasi tenant. Jalur tersebut diperbaiki agar memakai
  `PegawaiService.assertJabatanInSchool()` di transaksi dan tenant lock.
- Seed student attendance sudah mengambil jabatan berdasarkan sekolah fixture;
  tidak membutuhkan helper tenant kedua.
- Tidak ada penghapusan pegawai asing, pemindahan tenant pegawai, cascade, atau
  pelemahan filter tenant ditambahkan.

## Audit 2/3 — kegagalan, race, dan keselamatan data

- Remediator awalnya tidak idempotent pada apply kedua dan job COMPLETED.
  Evaluasi status diperbaiki: `ALREADY_FIXED` didahulukan dan rerun tanpa
  perubahan menjadi read-only.
- Apply memvalidasi ulang jabatan lama, pemilik jabatan pengganti, sekolah
  pegawai, status job, affected rows, dan sisa mismatch di dalam transaksi.
- Execution lock terbukti benar-benar menahan apply pada PostgreSQL nyata.
- P2003 deletion dipetakan ke pesan generik yang aman dan tidak disamakan
  dengan relasi lintas sekolah tanpa bukti.

## Audit 3/3 — regresi dan kesiapan operasi

- File dan data tenant lain dipertahankan pada fixture deletion A/B.
- Frontend polling tetap memakai mekanisme existing.
- Build final dilakukan satu tahap setelah source stabil; tidak ada rebuild
  setelah build backend yang lulus dan build frontend yang lulus.
- Mapping dan contoh dry-run fiktif tersedia tanpa dump, credential, atau data
  pelanggan.

## Blocker production

Pekerjaan berikut belum dapat diklaim selesai:

- verifikasi revision/migration/job production;
- pemetaan mismatch production yang nyata;
- backup production;
- koreksi data production;
- deployment/migration production;
- resume dan verifikasi job penghapusan production.

Sesi ini tidak memiliki akses production dan tidak menerima otorisasi mutasi.
Sumber, migration, tes, alat dry-run/apply, dan runbook teknis sudah siap untuk
direview sebelum tindakan production terpisah.
