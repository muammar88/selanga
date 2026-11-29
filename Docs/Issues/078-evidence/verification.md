# Issue 078 — Verification

Tanggal: 29 November 2026.

## Baseline dan perlindungan working tree

- Baseline berisi perubahan Issue 076/077, `subMenu.seed.ts`, dan penghapusan
  upload yang sudah ada sebelum pekerjaan 078. Perubahan itu tidak di-reset.
- Tidak ada secret, keystore, DB dump, atau APK yang ditambahkan.
- SantrenSmart tidak disentuh.

## Implementasi terverifikasi

- Navigasi seed/admin: retirement legacy, preview read-only, fresh/legacy/no-op,
  argumen asing, Sistem=`grup_pengguna,pengguna`,
  Pembayaran menambah fee history, Informasi=`broadcast`.
- Tabel: log dan pembayaran memakai BaseTable asli, toolbar kosong dihilangkan.
- Ikon: `money-bill` dan `cash` menghasilkan `IconCash`.
- Breadcrumb/container administrator memakai `bg-gray dark:bg-gray-900`.
- Akses: policy server tunggal, grant request-time, status akun, refresh/MFA,
  field kewenangan ditolak, Sistem/Broadcast admin-only.
- Grup/Pengguna: CRUD, normalized unique, FK Restrict, deactivation logis,
  BaseTable + `Form.vue`, catalog leaf tanpa Sistem/Broadcast.
- Broker/fee: assignment multi-broker, ledger immutable, payout/void/idempotency,
  deletion guard, UI broker/payment.
- Broadcast: target snapshot, tenant admin-only, plain text, idempotent send,
  inbox/count/read, bell dengan cleanup/polling.
- Builder: root build context, paths-filter, force builder, immutable state,
  compiled navigation runtime, preflight capacity/mount/signer presence,
  backup private storage, active-job defer, rollback API/builder/frontend.

## Perintah dan hasil aktual

| Pemeriksaan | Hasil |
| --- | --- |
| `npx.cmd prisma validate` | PASS |
| `npx.cmd prisma generate` | PASS |
| `npx.cmd tsc --noEmit -p tsconfig.build.json` | PASS |
| `npx.cmd tsc -p tsconfig.navigation.json --noEmit` | PASS |
| Jest target policy/auth/user/group/broker/broadcast/sekolah/payment/profile | PASS setelah fixture `is_active` diperbarui |
| `npx.cmd jest --config test/jest-seeds.json --runInBand` | PASS, 48 tes; 5 tes/2 suite skip |
| Vitest administrator/header/table/modal/store/utils | PASS, 73 tes |
| Shell `bash -n` untuk tiga script deployment | PASS |
| YAML workflow parse + navigation deploy tests | PASS |
| `git diff --check` | PASS (hanya warning line ending) |
| Backend `npm.cmd run build` | PASS, 6 invocation (1 build awal + 5 retry koreksi review) |
| Frontend `npm.cmd run build` | PASS, 5 invocation (1 build awal + 4 retry koreksi review) |
| Browser admin/sekolah, light/dark/mobile | BLOCKED, tidak ada browser/akun |
| PostgreSQL native terisolasi | BLOCKED, service/psql tidak tersedia |
| Production capacity/signer/image/APK | BLOCKED, tidak ada akses/otorisasi |

`npm.cmd run type-check` frontend sudah dijalankan dan **FAIL** karena error
baseline repository di luar fitur ini (antara lain `service/logo`, CKEditor,
beberapa test lama, dan ketidakcocokan tipe Vite/Vitest). Satu error baru yang
berkaitan dengan fitur (`FormData.append` menerima number) sudah diperbaiki.
Build native final dijalankan satu kali setelah tiga audit. Detail checksum ada
di `build-and-rollout.md`.

## Audit 1/3 — alur lengkap

Temuan yang diperbaiki:

1. Payload `systemRole`/field kewenangan sebelumnya dapat dibuang diam-diam.
   Ditambahkan class-level ValidationPipe `forbidNonWhitelisted`.
2. Preview fee legacy dapat menampilkan angka seolah fee akan dicatat.
   Preview sekarang mengosongkan broker/total jika tidak eligible.
3. Filter saldo fee memakai `IsEnum` dengan array; diganti `IsIn`.
4. Idempotensi backend dapat melewati rekonsiliasi worker. Early exit sekarang
   mensyaratkan container builder memakai image target dan worker hidup.
5. Navigasi seed fixture/sidebar masih memakai Konfigurasi.
   Fixture diperbarui ke Informasi/Broadcast dan tab baru.

## Audit 2/3 — keamanan, uang, concurrency

Temuan yang diperbaiki:

1. Input grant terlarang dari policy melemparkan 403; diubah menjadi 400 sesuai
   kontrak validasi payload.
2. Concurrent group deletion/assignment dapat menghasilkan P2003.
   Ditambahkan konflik aman dan uji count semua referensi.
3. Preflight belum memeriksa UID builder, secret presence, dan runtime API.
   Ditambahkan pemeriksaan tanpa mencetak nilai secret.
4. Deploy awal membaca runtime image lama sebelum image baru ada. Preflight
   sekarang melaporkan runtime lama sebagai `refresh-required`, lalu verifikasi
   image baru dilakukan setelah rollout.
5. Statistik placeholder ditawarkan sebagai grant. Path dihapus dari katalog
   delegasi sampai UI/API-nya terbukti siap.

Batas yang tetap ada: race PostgreSQL nyata, fault injection confirm, concurrent
payout/read, dan deletion race belum dapat dijalankan tanpa DB uji terisolasi.

## Audit 3/3 — regresi dan operator

Temuan yang diperbaiki:

1. Bell/inbox belum memiliki test read/race lokal. Ditambahkan test yang
   membuktikan open dropdown tidak mark-read dan badge berubah hanya setelah
   respons read sukses.
2. Test log administrator belum membuktikan scope sekolah. Ditambahkan test
   school option, total API, dan BaseTable.
3. `money-bill`/toolbar kosong belum memiliki test eksplisit. Ditambahkan.
4. Runbook masih menyarankan mengambil advisory lock untuk observasi. Diganti
   query `pg_locks` read-only.
5. Workflow paths-filter memakai baseline branch yang berisiko pada push.
   Baseline `base: master` dihapus agar paths-filter memakai event reference
   yang benar.

Operator harus memakai preflight baru sebelum pull/recreate. Job `QUEUED` atau
`RUNNING` membuat deployment berhenti, bukan diinterupsi diam-diam. Belum ada
izin yang cukup untuk menjalankan preflight terhadap server nyata.

## Koreksi review lanjutan

1. Hak fee sekarang terpisah dari riwayat pembayaran langganan. Seluruh endpoint
   `BrokerFeesController` hanya menerima grant
   `riwayat_pembayaran_fee_broker`; metadata method dan policy diuji.
2. Idempotensi payout mencari `(actor, requestKey)` sebelum lock/validasi saldo.
   Retry key+payload yang sama setelah saldo habis mengembalikan record awalnya.
3. In-flight count bell selalu melepas `countLoading`; respons lama tetap
   diabaikan berdasarkan sequence. Test stale-count membuktikan fokus berikutnya
   memulai polling baru.
4. Workflow frontend tidak lagi menjalankan sync navigasi. Satu apply hanya
   berada di `deploy-backend-production.sh`, sebelum aktivasi frontend.
5. Rollback backend/builder sekarang melakukan image, revision, running state,
   worker process, dan backend HTTP health check. Bootstrap rollback menghentikan
   builder baru. Kegagalan pemulihan menghasilkan `ROLLBACK_FAILED` dan exit 2,
   bukan klaim restored palsu.

Tes regresi koreksi: Jest 10/10, seed/navigation 49/49, dan Vitest bell 2/2.
Shell syntax ketiga script deployment PASS.

## Koreksi review lanjutan kedua

1. `BrokerOptionsController` sekarang menerima grant
   `riwayat_pembayaran_fee_broker`, sehingga akun fee-only dapat membuka form
   payout tanpa mendapatkan akses mutasi broker.
2. Semua request list pesan memiliki generation yang sama dengan mark-read.
   Mark-read membatalkan respons list lama; test memastikan badge tidak kembali
   dari 0 menjadi 1.
3. Form fee memuat maksimal 10 hak fee per halaman untuk status belum dibayar dan
   sebagian, dengan kontrol halaman terpisah. Pilihan disimpan di map terpisah,
   sehingga alokasi dari halaman sebelumnya tidak hilang saat pindah halaman.

Tes regresi terbaru: backend 18/18, seed/navigation 49/49, frontend terkait
22/22. Retry build backend dan frontend PASS.

## Koreksi review lanjutan ketiga

1. Arsip broker mengambil lock broker lalu menghitung outstanding dengan client
   transaksi. Outstanding positif menolak arsip.
2. Opsi payout dengan `includeArchivedWithDebt=true` memuat broker aktif dan
   broker arsip yang masih memiliki saldo. Payout broker arsip tetap diizinkan
   untuk melunasi hak lama, termasuk saldo yang muncul setelah void.
3. Dibandingkan dengan nol memakai `greaterThan(0)`, bukan `isPositive()`, agar
   nilai nol tidak salah dianggap positif.
4. Detail dan mark-read pesan memakai `detailSequence`/`readSequence`. Respons
   read selalu memperbarui ID asal, bukan `selected` terbaru; count stale tidak
   diterapkan dan retry memakai ID pesan yang gagal.

Tes terbaru: backend 21/21, frontend terkait 23/23, seed/navigation 49/49.
Retry build backend/frontend PASS.

## Koreksi review lanjutan keempat

1. Opsi sekolah Broadcast sekarang memiliki DTO `search/page/limit`, count total,
   dan pagination server-side. Tidak ada lagi `take: 100` tanpa navigasi.
2. Form Broadcast menampilkan pencarian, pagination, cache pilihan lintas halaman,
   chip target terpilih, dan tetap mengirim UUID dari pilihan tersebut.
3. Test frontend mensimulasikan 101 sekolah, membuka halaman 11, memilih sekolah
   ke-101, lalu membuktikan UUID tersebut masuk payload create Broadcast.
4. Jumlah invocation build di evidence ini dan `build-and-rollout.md` kini sama:
   5 backend dan 5 frontend, termasuk retry transparan.

Tes terbaru Broadcast: backend service 3/3 pada suite terkait dan frontend
Broadcast 1/1; build backend/frontend PASS.

## Koreksi dependency graph UserGroupsModule

`AdminNavigationService` dipindahkan ke `AdminAccessPolicyModule` global dan
diekspor bersama policy. `AdministratorModule` tidak lagi mendaftarkan provider
tersebut secara lokal. Test `TestingModule` yang mengimpor
`AdminAccessPolicyModule + UserGroupsModule` berhasil me-resolve
`UserGroupsService`, dan build backend ulang PASS.
