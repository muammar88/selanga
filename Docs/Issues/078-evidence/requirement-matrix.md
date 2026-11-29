# Issue 078 — Requirement Matrix

Tanggal: 29 November 2026. Status: **PARTIAL** sampai build final dan
verifikasi runtime yang membutuhkan lingkungan eksternal selesai.

Status yang dipakai: `PASS`, `PARTIAL`, `BLOCKED`. `PASS` berarti requirement
dan bukti yang tersedia sudah diperiksa; status runtime yang tidak tersedia tidak
diubah menjadi lulus.

## Keputusan dan batas

| ID | Kondisi final |
| --- | --- |
| D01 | Rancangan teknis ADMINISTRATOR/GROUP_USER dan grant per tab diimplementasikan. Aktivasi akun lama sebagai GROUP_USER tidak dilakukan karena definisi pemilik belum disetujui. |
| D02 | Semua akun lama dipertahankan sebagai ADMINISTRATOR oleh migrasi kompatibilitas. Tidak ada promosi/demosi/backfill berdasarkan ID atau username. |
| D03 | Sekolah baru memperoleh baseline lifecycle saat dibuat. Sekolah lama tetap `subscription_initialized_at=NULL` dan pembayaran barunya `UNCLASSIFIED`, sehingga tidak menghasilkan fee retrospektif. |
| D04 | Pembayaran renewal sekolah lama yang expired tetap tidak diberi fee sampai keputusan tertulis tersedia. |
| D05 | Broadcast manual, inbox, read state, dan bell diimplementasikan. Pesan otomatis payment-confirmed dan reminder expiry tidak diaktifkan. |
| D06 | Kode workflow/runbook disiapkan. Signer, kapasitas, rollout, image nyata, dan APK tidak diverifikasi karena tidak ada akses/otorisasi production. |

## P01 — BaseTable, log, pembayaran, ikon

| ID | Requirement | Tahap | Status | Bukti |
| --- | --- | --- | --- | --- |
| P01-AC01 | Dua tab log memakai satu BaseTable | T2 | PASS | `SistemLogPlatform.vue`; tes scope administrator dan sekolah. |
| P01-AC02 | Riwayat pembayaran memakai BaseTable | T2 | PASS | `RiwayatPembayaranLangganan.vue`. |
| P01-AC03 | Header, skeleton, empty, pagination konsisten | T2 | PASS | BaseTable asli pada tes. |
| P01-AC04 | Seluruh kolom dan detail row benar | T2 | PASS | Slot per key; test render log/pembayaran. |
| P01-AC05 | Tidak ada CRUD/no/Aksi/search/footer ganda | T2 | PASS | Flag eksplisit; toolbar kosong tidak dirender. |
| P01-AC06 | Filter/Terapkan/Reset dan page 1 | T2 | PASS | Handler mempertahankan limit dan reset page. |
| P01-AC07 | Limit log 20, pembayaran 10, total API | T2 | PASS | Assertion parameter dan `Total Data`. |
| P01-AC08 | Page-change tidak dobel/stale | T2 | PASS | Guard page dan request sequence. |
| P01-AC09 | Loading/sukses/kosong/error/retry | T2 | PASS | BaseTable, alert, retry; tes komponen. |
| P01-AC10 | Scope log dan school option tetap | T2 | PASS | Dua scope diuji. |
| P01-AC11 | Summary independen dan nominal presisi | T2 | PASS | Endpoint terpisah; `BigInt`/string. |
| P01-AC12 | Pembayaran/adjustment/detail tetap ada | T2/T6 | PASS | Modal existing dipertahankan; source review. |
| P01-AC13 | Integrasi Perpanjang membawa schoolId | T2 | PASS | `pendingPaymentSchoolId` dan event existing utuh. |
| P01-AC14 | `money-bill` = IconCash | T2 | PASS | Alias util; tes. |
| P01-AC15 | Ikon lain/dashboard sekolah tetap | T2 | PASS | Tes resolver dan sidebar. |
| P01-AC16 | Light/dark/mobile diperiksa | T2 | BLOCKED | Browser/akun tidak tersedia. |
| P01-AC17 | Tes/type/build lulus | T8/T9 | PARTIAL | Tes dan build native lulus; type-check frontend gagal baseline. |
| P01-AC18 | Tidak ada perubahan domain P01 | T2 | PASS | Perubahan domain berasal dari P03–P07, bukan migrasi tabel. |

## P02 — Background breadcrumb

| ID | Requirement | Tahap | Status | Bukti |
| --- | --- | --- | --- | --- |
| P02-AC01 | Strip breadcrumb dan tab satu bidang | T2 | PASS | Root memakai `bg-gray dark:bg-gray-900`; tes class/root. |
| P02-AC02 | Terang `bg-gray` | T2 | PASS | Class root administrator. |
| P02-AC03 | Gelap gray-900 | T2 | PASS | Class root administrator. |
| P02-AC04 | SessionInfoBar tetap transparan | T2 | PASS | Komponen shared tidak diubah. |
| P02-AC05 | Padding/area kosong ikut menyatu | T2 | PASS | Warna pada root, bukan teks breadcrumb. |
| P02-AC06 | Tabpanel/kartu/tombol tidak disamakan | T2 | PASS | Class di luar root tidak diubah. |
| P02-AC07 | Teks/jam/tab/scroll/layout tetap | T2 | PASS | Test ContentViews lulus. |
| P02-AC08 | Sekolah/header/sidebar tidak diubah oleh P02 | T2 | PASS | Scope administrator saja. |
| P02-AC09 | Tes/build | T8/T9 | PARTIAL | Tes dan build lulus; type-check baseline gagal. |
| P02-AC10 | Bukti browser terang/gelap | T2 | BLOCKED | Tidak ada browser/akun. |
| P02-AC11 | Tidak ada backend/dependency/global theme | T2 | PASS | Hanya class root administrator. |

## P03 — Grup dan Pengguna

| ID | Requirement | Tahap | Status | Bukti |
| --- | --- | --- | --- | --- |
| P03-AC01 | Definisi role, mapping, granularitas disetujui | T0 | BLOCKED | D01/D02 belum dijawab; tidak ada data akun yang diubah. |
| P03-AC02 | Sistem = Grup Pengguna + Pengguna tanpa duplikasi | T1/T3 | PASS | Seed dan expected test. |
| P03-AC03 | BaseTable dan Form.vue sebagai BaseModal | T3 | PASS | Kedua halaman/import modal asli. |
| P03-AC04 | CRUD grup/akun biasa nyata | T3 | PASS | Backend/service/UI; unit test. |
| P03-AC05 | Sistem tidak bisa digrant/dipalsukan | T3 | PASS | Filter katalog frontend/backend dan validasi 400. |
| P03-AC06 | Hanya administrator memakai nav/API Sistem | T3 | PASS | Guard default admin; policy request-time. |
| P03-AC07 | Endpoint bisnis memakai grant server | T3/T6 | PASS | Mapping method/class dan policy tunggal. |
| P03-AC08 | Grup dirujuk termasuk nonaktif tidak dapat dihapus | T3 | PASS | Count semua Admin + FK Restrict; tes. |
| P03-AC09 | Akun biasa nonaktif logis | T3 | PASS | `is_active=false`, security version naik. |
| P03-AC10 | Nonaktif/token lama/refresh ditolak | T3 | PASS | Strategy/login/refresh/MFA; tes. |
| P03-AC11 | Secret hash/TOTP/recovery tidak keluar | T3 | PASS | Select publik eksplisit; tes profile/user. |
| P03-AC12 | Login/MFA/profil/pembayaran/build tetap | T3/T6 | PARTIAL | Tes auth/profile lulus; runtime API/staging belum tersedia. |
| P03-AC13 | Akun tanpa grant mendapat “Belum ada akses” | T3 | PASS | ContentViews dan store cleanup. |
| P03-AC14 | Tes/schema/build/concurrency/browser | T8/T9 | PARTIAL | Unit/schema/build native PASS; PostgreSQL/browser/artifact runtime belum. |
| P03-AC15 | Rollback tidak membuka akses semua akun | T7/T10 | PARTIAL | Runbook melarang backend lama untuk GROUP_USER; rollout belum. |

## P04 — Broker dan fee

| ID | Requirement | Tahap | Status | Bukti |
| --- | --- | --- | --- | --- |
| P04-AC01 | Baseline legacy dan expiry final tertulis | T0 | BLOCKED | D03/D04 belum diputuskan; legacy menjadi UNCLASSIFIED. |
| P04-AC02 | Dua tab broker pada submenu Pembayaran | T1/T4 | PASS | Seed, registry, page, dan broker options untuk fee-only diuji. |
| P04-AC03 | Multi-broker, tarif per pasangan sekolah–broker | T4 | PASS | Schema unique, assignment form; arsip menolak outstanding. |
| P04-AC04 | Hanya renewal 12 bulan confirmed berfee | T4 | PASS | Lifecycle server dan helper atomic; unit test. |
| P04-AC05 | Retry/concurrent/snapshot tidak menggandakan | T4 | PARTIAL | Retry setelah saldo penuh diuji; unique/transaction/lock ada; DB concurrency belum. |
| P04-AC06 | Fee/paid/sisa per broker dan sekolah | T4 | PASS | Aggregate; form fee dapat memilih seluruh halaman belum/sebagian. |
| P04-AC07 | Alokasi tepat, no overpayment/double retry | T4 | PARTIAL | Lock/hash/allocation code dan tes unit; PostgreSQL race belum. |
| P04-AC08 | Void koreksi tanpa hapus histori | T4 | PASS | VOIDED + audit; broker arsip berutang tetap dapat di-payout. |
| P04-AC09 | BaseTable/BaseModal bersama | T4 | PASS | Dua halaman broker memakai komponen existing. |
| P04-AC10 | Data uang terlindungi dari deletion | T4/T6 | PASS | Request dan transaction guard; SchoolBroker FK. |
| P04-AC11 | Migrasi tidak membuat utang retrospektif | T4 | PASS | `UNCLASSIFIED`; tanpa backfill accrual. |
| P04-AC12 | API auth, nominal/rekening, guard | T4 | PASS | Mutasi fee hanya grant fee-history; metadata controller + policy diuji. |
| P04-AC13 | Tes bisnis/concurrency/migrasi/browser | T8/T9 | PARTIAL | Unit/type/build native lulus; PostgreSQL/browser/image belum. |

## P05 — Retirement navigasi

| ID | Requirement | Tahap | Status | Bukti |
| --- | --- | --- | --- | --- |
| P05-AC01 | Seed tidak membuat role_permission/Konfigurasi | T1 | PASS | Seed source dan fresh fixture. |
| P05-AC02 | Fresh seed tanpa elemen target | T1 | PASS | Seed tests. |
| P05-AC03 | Legacy row/referensi dibersihkan atomik | T1 | PASS | Retirement helper dan legacy test in-memory. |
| P05-AC04 | Preview read-only, apply idempotent, argumen asing ditolak | T1 | PASS | Preview helper/CLI, no-op/ambiguity tests. |
| P05-AC05 | ID/data lain utuh | T1 | PASS | Test mempertahankan properti/urutan ID lain. |
| P05-AC06 | JSON rusak/ambigu/tab tambahan rollback | T1 | PASS | Dicatat sebelum write; tes. |
| P05-AC07 | Nav/sidebar/tab/breadcrumb tanpa target | T1/T6 | PASS | Seed + watcher existing + Sidebar fixture baru. |
| P05-AC08 | Guard/grant tidak ikut hilang | T1/T3 | PASS | Retirement terpisah dari policy/grant. |
| P05-AC09 | Fixture/test tanpa kehilangan coverage | T1 | PASS | Menu/seed/sidebar expected diperbarui. |
| P05-AC10 | Tes/build/browser/DB target | T8/T9/T10 | PARTIAL | Tes lulus; DB target/browser belum. |
| P05-AC11 | Planning grup tidak menghidupkan target | T1 | PASS | Katalog tidak memuat target. |

## P06 — Broadcast dan inbox

| ID | Requirement | Tahap | Status | Bukti |
| --- | --- | --- | --- | --- |
| P06-AC01 | Lokasi Informasi dan pemicu final tercatat | T5 | PARTIAL | Lokasi final; D05 membuat automatic BLOCKED. |
| P06-AC02 | Satu submenu Informasi/tab Broadcast | T1/T5 | PASS | Seed, registry, page. |
| P06-AC03 | Broadcast BaseTable/BaseModal | T5 | PASS | Halaman memakai komponen existing. |
| P06-AC04 | Target snapshot/idempotency manual | T5 | PASS | Lock/bulk receipt; opsi sekolah search+pagination diuji 101 sekolah. |
| P06-AC05 | Pesan otomatis atomik | T5 | BLOCKED | Pemicu D05 belum disetujui. |
| P06-AC06 | Hanya admin sekolah; pegawai/tenant lain ditolak | T5 | PASS | Guard role + tenant dari JWT; service/controller. |
| P06-AC07 | Bell hanya admin, responsif | T5 | PASS | Conditional header; komponen bell. |
| P06-AC08 | Badge global, no mark-all, read individual | T5 | PASS | Read response terikat ID asal; list/count lama tidak menimpa mark-read. |
| P06-AC09 | Read state server lintas device | T5 | PASS | Receipt DB; polling/refetch. |
| P06-AC10 | Demo hilang, error/retry jujur | T5 | PASS | Data statis dihapus; error mempertahankan count. |
| P06-AC11 | Delete/XSS/stale/timer/concurrency | T5 | PARTIAL | Stale count/poll recovery diuji; DB race/browser belum. |
| P06-AC12 | Tes/type/build/migration/browser | T8/T9 | PARTIAL | Bell unit/type backend/build native lulus; DB/browser/image belum. |

## P07 — Builder production

| ID | Requirement | Tahap | Status | Bukti |
| --- | --- | --- | --- | --- |
| P07-A01 | SantrenSmart hanya baca | T0 | PASS | Tidak ada akses/mutasi SantrenSmart. |
| P07-A02 | Reuse antrean/worker existing | T7 | PASS | `Backend/src/mobile-build` dipertahankan. |
| P07-A03 | Context root + runtime migration/nav/worker | T7 | PARTIAL | Dockerfile/root workflow/compile statis lulus; image runtime belum. |
| P07-A04 | Change/reuse/bootstrap/force/failure | T7 | PASS | Paths filter, kondisi job, state builder, force input. |
| P07-A05 | Image identity/digest/revision | T7 | PARTIAL | Workflow/state mendukung; digest nyata belum. |
| P07-A06 | Kapasitas dan preflight | T7 | BLOCKED | Akses server tidak tersedia; threshold/preflight ada. |
| P07-A07 | Compose/project/mount existing aman | T7 | PARTIAL | Code konservatif; Compose production belum dibaca. |
| P07-A08 | Private storage bersama dan data lama | T7 | PARTIAL | Contract/backup code; migrasi data nyata belum. |
| P07-A09 | Secret signing runtime | T7 | BLOCKED | Signer/key belum tersedia/otorisasi. |
| P07-A10 | Tanpa socket/privileged/public port, satu worker | T7 | PASS | Compose dan lock existing; static compose test. |
| P07-A11 | Deploy/claim race dan backup semua writer | T7 | PARTIAL | Defer active job, stop backend/builder, backup code; staging race belum. |
| P07-A12 | Migration/navigation satu penerbit | T7 | PASS | Compiled navigation owner di deploy script. |
| P07-A13 | Rollback API/builder/frontend | T7 | PARTIAL | Image/image-state/health/bootstrap rollback diverifikasi statis+test; runtime belum. |
| P07-A14 | Targeted test/YAML/shell/tiga review | T8 | PASS | YAML test, shell syntax, tests, audit documented. |
| P07-A15 | APK nyata dan persistence setelah recreate | T9/T10 | BLOCKED | Kapasitas/signer/container tidak tersedia. |
| P07-A16 | Tidak ada secret/APK/data in Git | T7/T8 | PASS | `.dockerignore`, evidence textual, no artifact added. |

## X01–X08

| ID | Requirement | Status | Bukti/catatan |
| --- | --- | --- | --- |
| X01 | Navigasi/katalog konsisten; retirement tidak dibuat ulang | PASS | Satu seed tree dan access catalog filter. |
| X02 | Policy tunggal seluruh endpoint, Sistem/Broadcast admin-only | PASS | Guard default admin + tab metadata eksplisit. |
| X03 | Confirm payment atomik periode/status/fee/audit | PARTIAL | Code satu transaksi + fee helper; DB fault test belum. |
| X04 | Deletion fee/receipt/builder aman | PASS | Pre-request dan transaction guard; FK SetNull. |
| X05 | Image/schema/Mobile/entry satu rilis | PARTIAL | Build contract/state ada; artifact nyata belum. |
| X06 | Tiga audit + perbaikan | PASS | `verification.md`. |
| X07 | Satu tahap build final/reuse | PARTIAL | Mode B selesai satu invocation per target; image/APK belum tersedia untuk reuse. |
| X08 | Keputusan/blocker/data pengguna jujur | PASS | D01–D06 dan working tree preexisting dicatat terpisah. |
