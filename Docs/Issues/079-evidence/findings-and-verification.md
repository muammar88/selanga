# Issue 079 - Findings and Verification

Tanggal verifikasi: 29 November 2026.
Root: `D:\PROJECT\Selanga`.

## Scope dan baseline

- Source audit mencakup seluruh controller yang terdaftar melalui module graph, middleware, guard/interceptor/filter global, auth cookie, public API, upload/download, static file, pembayaran/SPP/fee, school deletion, serta worker build aplikasi.
- Inventaris AST terbaru: **85 controller class**, **354 handler**, **354 kombinasi method/path unik**, **13 file handler**.
- Baseline 354 handler/353 URL unik direkonsiliasi dengan memisahkan route laporan umum. ID historis dipertahankan: `E211` untuk laporan umum administrator dan `E212` untuk laporan umum sekolah.
- Tidak ada endpoint hilang. AST tidak menemukan duplicate route atau ekspresi route yang belum terselesaikan.
- Hanya dua route tanpa guard decorator: `POST /pegawai/:param/auth/logout` dan `POST /sekolah/:param/auth/logout`. Keduanya hanya membersihkan cookie; tidak membaca resource privat dan sudah ditinjau sebagai endpoint publik.

## Temuan yang diperbaiki

### F079-01 [Tinggi] Route laporan umum bertabrakan

Administrator dan dashboard sekolah sebelumnya memakai `GET /sekolah/:uuid/laporan-umum`. Route administrator dipindahkan ke `GET /administrator/sekolah/:uuid/laporan-umum`; client administrator diperbarui. Route sekolah tetap di URL lama. Kedua route memakai validasi UUID dan tenant/access boundary masing-masing.

Evidence: `Backend/src/sekolah/laporan_umum/laporan-umum.route.spec.ts`, inventory `E211`/`E212`.

### F079-02 [Tinggi] Tenant pada URL tidak selalu diikat ke sesi

Guard sekolah dan pegawai sekarang membandingkan seluruh parameter tenant yang ada dengan UUID sesi. Perbandingan UUID dibuat case-insensitive tanpa melemahkan kepemilikan tenant. Refresh sekolah dan pegawai juga memverifikasi UUID route terhadap payload refresh token.

Evidence: `jwt-auth.guard.ts`, `jwt-pegawai-auth.guard.ts`, test strategy/auth terkait.

### F079-03 [Tinggi] Sesi pegawai dapat memasuki namespace dashboard sekolah

Sesi `pegawai` sekarang ditolak pada seluruh `/sekolah/:tenant/...`; route pegawai tetap tersedia di `/pegawai/:tenant/...`. Administrator platform yang JWT-nya tidak memiliki `role` sekolah tidak ikut diblokir, sehingga endpoint platform di `/sekolah/:id/app-builds` tetap dapat memakai policy administrator.

Evidence: `school-dashboard-role.interceptor.ts` dan spec-nya.

### F079-04 [Tinggi] IDOR resource lintas sekolah

Lookup detail/mutasi berikut sekarang menerima `sekolah_id` dari sesi dan memakai query tenant-scoped:

- agenda, pengumuman, berita;
- ekstrakurikuler, struktur organisasi;
- pengguna, kelas, detail absensi siswa;
- pendaftar PPDB dan pembatalan kelulusan.

Pipe yang sebelumnya memakai `user.id` sebagai `sekolah_id` sekarang memakai `user.sekolah_id`, termasuk ruangan, jurusan, hari libur, waktu kerja, permit, SPP fee, grup, siswa, presensi, kelas, berita, dan absensi.

Evidence: spec cross-tenant untuk agenda, pengumuman, berita, ekstrakurikuler, struktur, kelas, pengguna, siswa, pendaftar PPDB, absensi, dan SPP.

### F079-05 [Tinggi] Relasi nested dapat menunjuk tenant lain

Relasi nested divalidasi sebelum digunakan:

- tag agenda/berita harus milik sekolah yang sama;
- pegawai dan parent struktur organisasi harus satu tenant;
- stream kelas harus satu tenant;
- pegawai dan grup pengguna harus satu tenant;
- orang tua, kelas, dan tahun ajaran siswa harus satu tenant;
- siswa, tagihan SPP, dan pegawai kasir divalidasi dengan tenant sesi.

Evidence: service specs terkait dan `validate-payment-spp.pipe.spec.ts`.

### F079-06 [Tinggi] PPDB publik menerima tenant dari body dan mengembalikan metadata internal

`check-status` sekarang memverifikasi UUID route terhadap `sekolah_id` body sebelum mencari pendaftar. Respons registrasi dibatasi ke identitas/status minimum dan tidak lagi mengembalikan `files`, form JSON, atau metadata relasi internal. Pemeriksaan duplikat NEM dilakukan ulang setelah advisory school lock untuk menutup race antara pre-check dan insert.

Evidence: `src/public/ppdb/ppdb.http.spec.ts`, termasuk mismatch tenant dan race-after-lock.

### F079-07 [Tinggi] Error database dapat keluar sebagai 500 mentah

Filter global sekarang memetakan error Prisma ke pesan aman dan hanya mencatat class/code yang aman. Error tak terduga tidak lagi mengirim stack, query, atau detail internal. `check-domain` juga berhenti mengambil seluruh record sekolah dan hanya memilih `type` serta `uuid`, mengurangi paparan P2022 akibat kolom yang tidak diperlukan.

Evidence: `http-exception.filter.spec.ts`, `app.service.spec.ts`.

### F079-08 [Sedang] Rate limit PPDB dihitung dua kali

`ThrottlerGuard` terpasang pada class dan method `register`, sehingga satu request memakai dua kuota. Guard duplikat dihapus. Test burst kembali memungkinkan dua request sah lalu menghasilkan 429 pada request ketiga sesuai konfigurasi.

Evidence: `src/public/ppdb/ppdb-rate-limit.http.spec.ts`.

### F079-09 [Sedang] Resource abuse dan evidence log

- Pagination global menolak `limit > 100`, `page/cursor` non-integer, nilai negatif, dan query ganda.
- Daftar berita publik memakai DTO bounded untuk search, tag, sort, page, dan limit.
- Query URL sensitif pada log HTTP dimask sebelum request/error logging.
- Nama thumbnail berita dibuat opaque dengan UUID dan ekstensi allowlist; komponen direktori dari nama file hasil image processing dibuang.
- CORS hanya memilih kolom `url`/`ssl` dan tidak mencatat detail error database.
- Pengumuman publik yang sudah kedaluwarsa tidak lagi muncul di list/detail.

Evidence: `pagination-bounds.interceptor.spec.ts`, `logging.interceptor.spec.ts`, `image-processor.interceptor.spec.ts`, `cors.service.spec.ts`.

### F079-10 [Sedang] Test harness harus mengikuti dependency keamanan terbaru

Beberapa controller unit test belum menyediakan dependency `AdminAccessPolicyService`, `ThrottlerGuard`, atau UUID tenant pada token fixture. Test harness diperbaiki tanpa melemahkan guard pada HTTP regression yang menguji authorization.

## Hasil test terarah

Kelompok final pre-build:

- 29 suite, **240/240 test lulus**: filter, interceptor, auth, route laporan, PPDB/rate limit, pembayaran SPP, IDOR tenant, siswa/kelas/pengguna, broker fee, broadcast, dan school app build.
- 32 suite, **288/288 test lulus**: auth/route, error filter, IDOR sekolah, file/image/logging, pembayaran, dan regresi service terkait.
- 13 suite mobile, **143/143 test lulus**: auth, strategy, attendance HTTP/service, profil, dan laporan.
- 29 suite administrator: setelah koreksi dua test harness yang gagal, seluruh **101 test** memiliki hasil lulus; 8 test terdampak dijalankan ulang dan lulus 8/8.
- 9 suite PPDB/storage/static: 88/89 awalnya lulus; rate-limit test menemukan guard ganda lalu diperbaiki. PPDB HTTP + rate-limit dijalankan ulang, **39/39 lulus**.
- 10 suite permit/presensi/pegawai/report: setelah fixture token dilengkapi UUID tenant, seluruh **84 test** lulus; permit HTTP dijalankan ulang 6/6.
- 13 suite HTTP sekolah lain: 166/173 awalnya lulus; satu harness auth pegawai belum menyediakan Throttler context. Setelah koreksi, auth pegawai HTTP lulus 7/7 dan tidak ada kegagalan source.
- `scripts/test-production-deployment.py`: **8/8 test offline lulus**; tidak mengontak Docker, DB, atau production.
- `npx tsc --noEmit -p tsconfig.build.json`: exit code 0.

## Tiga putaran audit

### Audit 1/3 - Kelengkapan dan kontrak

- Inventaris AST dijalankan ulang: 354 handler, 354 URL unik, 85 controller, 0 warning.
- Matrix berisi tepat 354 baris.
- Route laporan umum tetap dua ID historis yang berbeda dan tidak bertabrakan.
- Seluruh route dengan tanpa guard decorator ditinjau; hanya dua logout yang sah.
- Boundary actor, target tenant, validation, side effect, risk, evidence, dan status ditulis pada setiap baris matrix.

### Audit 2/3 - Upaya bypass dan kegagalan

- Ditinjau ulang lookup ID global, nested relation, `user.id` vs `sekolah_id`, variasi path dashboard, query URL sensitif, upload filename, file private/static, raw SQL, dan eksekusi process.
- `spawn` worker memakai `shell: false`; static PPDB memiliki middleware traversal/encoding tests.
- Pemeriksaan tambahan menemukan sesi pegawai masih dapat membaca dashboard sekolah, `check-status` menerima tenant body lain, dan rate limit register terpasang ganda. Semuanya diperbaiki dan diregresikan.

### Audit 3/3 - Regresi dan bukti akhir

- Seluruh diff ditinjau dengan `git diff --check`; tidak ada whitespace error.
- Type-check backend dan inventory terakhir lulus.
- Test HTTP target dan unit regresi terdampak lulus.
- Perubahan source dihentikan sebelum build final.

## Keterbatasan dan status yang belum boleh diklaim

- Test PostgreSQL nyata untuk race school deletion, lock payment aggregate, dan seluruh concurrency invariant tidak dijalankan pada sesi ini. Docker lokal, database pelanggan, dan production tidak digunakan. Ini tetap **BLOCKED** untuk bukti runtime DB penuh.
- Browser E2E penuh dan deployment production tidak dijalankan. Bukti frontend dibatasi pada perubahan kontrak URL administrator dan build final.
- Status matrix `PASS` berarti kontrol source dan regresi terarah sudah ditinjau, bukan jaminan bahwa production yang sedang berjalan sudah memakai build ini.
- Audit tidak boleh disimpulkan sebagai "bebas celah" untuk konfigurasi, data, atau versi deployment di luar source lokal ini.
