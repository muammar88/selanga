# Planning issue — Build APK release per sekolah melalui administrator Selanga

Tanggal: 27 November 2026.
Status: PLANNED — dokumen rencana, belum mengubah atau menjalankan build aplikasi.
Workspace implementasi: `D:\PROJECT\Selanga`.
Referensi baca saja: `D:\PROJECT\NODEJS\santrensmart`.

## 1. Tujuan dan status keputusan

Pengguna ingin administrator Selanga dapat membangun aplikasi Android untuk masing-masing sekolah seperti fitur build aplikasi pesantren di Santrensmart. Permintaan saat penyusunan dokumen adalah membuat planning detail terlebih dahulu.

Hasil yang dituju: administrator membuka Daftar Sekolah, memilih konfigurasi aplikasi sekolah, menyimpan dan memulai build, memantau status/log, lalu mengunduh APK release yang sudah diverifikasi. Proses berlanjut walaupun modal ditutup atau browser dimuat ulang.

**Cakupan default yang direkomendasikan: APK release universal untuk instalasi langsung.** Pengguna belum menjawab apakah AAB/Google Play juga diperlukan. Jangan menyebut APK-only sebagai keputusan eksplisit pengguna; jika kebutuhan AAB dikonfirmasi, perbarui rencana sebelum implementasi bagian artefak. Jangan menambahkan Firebase, push notification, APK verifikasi Google, batch build, auto-update, atau publikasi Play Store hanya karena referensinya memiliki fitur tersebut.

Keputusan yang berdampak panjang dan harus ditetapkan sebelum rilis pertama ke pengguna:

1. Pola package ID permanen. Rekomendasi: namespace milik Selanga dengan suffix UUID sekolah yang stabil; contoh teknis `id.selanga.school.s<uuid_tanpa_tanda_hubung>`. Kepemilikan namespace dan aplikasi yang sudah terdistribusi harus diperiksa dahulu.
2. Kepemilikan signing key. Rekomendasi: kunci release berbeda per sekolah, disimpan dan dicadangkan oleh operator Selanga. Jangan menganggap rekomendasi ini sudah disetujui, atau membuat APK produksi pertama memakai kunci sembarang.
3. Mesin builder produksi, origin API HTTPS, lokasi volume privat, kapasitas disk, dan penyimpanan backup kunci.

Persiapan kode, migrasi additive, tes, dan proof lokal memakai kunci uji dapat dikerjakan tanpa menetapkan identitas produksi. Kunci uji dan artefak uji harus diberi label jelas, terpisah dari produksi. Jangan mempublikasikan APK produksi sampai identitas package/signing yang material sudah dipastikan.

## 2. Referensi yang sudah ditelusuri

### Santrensmart — pelajari pola, bukan salin seluruh sistem

Path relatif terhadap `D:\PROJECT\NODEJS\santrensmart`:

| File | Peran |
| --- | --- |
| `apps/Frontend/src/modules/Administrator/Pesantren/DaftarPesantrenView.vue` | Aksi build/download per pesantren, pemantauan proses dan log. |
| `apps/Frontend/src/modules/Administrator/Pesantren/BuildAppModal.vue` | Memuat konfigurasi, menyimpan, lalu memulai build. Memiliki field tambahan Firebase dan verifikasi Google. |
| `apps/Frontend/src/modules/Administrator/Pesantren/DownloadAppModal.vue` | Unduhan APK/AAB/APK verifikasi berdasarkan ketersediaan artefak. |
| `apps/Frontend/src/services/administrator/pesantren.service.ts` | API konfigurasi, build, status, unduhan, dan antrean. |
| `apps/Backend/src/administrator/pesantren/pesantren.controller.ts` | Endpoint administrator dengan guard. |
| `apps/Backend/src/administrator/pesantren/pesantren-build-queue.service.ts` | Antrean, status tersimpan, timeout, rekonsiliasi, pengiriman ke builder. |
| `apps/Flutter_builder/src/builder.service.ts` | Workspace terisolasi, konfigurasi tenant, kompilasi, signing, pemeriksaan hasil. |
| `apps/Flutter_builder/src/durable-build-state.ts` | Status/log yang bertahan terhadap restart. |

Pola yang dipertahankan: build asynchronous, konfigurasi per tenant, workspace per job, serialisasi kerja, status durable, timeout, serta pemeriksaan APK sebelum publikasi.

Bagian yang tidak perlu disalin untuk tahap pertama: Redis plus fallback memori, WebSocket broadcast, protokol builder HTTP tambahan, Firebase, AAB, APK verifikasi, dan antrean batch. Status/log Selanga cukup melalui polling endpoint terautentikasi. Jangan menyalin gateway broadcast tanpa pemeriksaan akses.

### Selanga — pemilik perubahan

Semua path berikut relatif terhadap `D:\PROJECT\Selanga`:

| File/area | Kondisi saat perencanaan |
| --- | --- |
| `Frontend/src/modules/Administrator/Daftar_sekolah/Daftar_sekolah.vue` | Daftar sekolah, pencarian/pagination, dan aksi per baris sudah ada. Ini titik masuk UI. |
| `Frontend/src/modules/Administrator/Daftar_sekolah/components/` | Tempat modal sekolah existing; gunakan pola form/modal yang sama. |
| `Frontend/src/service/administrator/sekolah.ts` | Service API sekolah existing; perlu diperluas dengan kontrak build. |
| `Backend/src/administrator/sekolah/sekolah.controller.ts` | CRUD sekolah memakai `JwtAdminAuthGuard`; belum ada endpoint build yang ditelusuri. |
| `Backend/src/administrator/sekolah/sekolah.service.ts` | Menangani sekolah dan file logo. Jangan menjejalkan seluruh runner Flutter ke service CRUD ini. |
| `Backend/prisma/schema.prisma` | PostgreSQL; `Sekolah` memiliki id, UUID unik, logo/icon, warna web, dan meta. Belum ada model job build pada pemeriksaan awal. |
| `Backend/package.json` | NestJS, Prisma, class-validator, sharp sudah tersedia. Tidak ada kebutuhan Redis untuk rencana awal. |
| `Mobile/lib/core/config/app_config.dart` | Menerima `APP_NAME`, `API_URL`, `SCHOOL_UUID`, `PRIMARY_COLOR`, `SECONDARY_COLOR` saat build. Release menolak konfigurasi kosong; origin API dan format UUID divalidasi. |
| `Mobile/lib/core/tenant/tenant_context.dart` | Menyimpan tenant dari konfigurasi; logo runtime dapat diambil setelah data sekolah dimuat. |
| `Mobile/lib/shared/widgets/tenant_logo.dart` | Fallback logo masih aset `assets/images/selanga_logo.png`. |
| `Mobile/android/app/build.gradle.kts` | Package/namespace tetap `id.selanga.selanga_mobile`; release masih menggunakan signing debug. |
| `Mobile/android/app/src/main/AndroidManifest.xml` | Label launcher tetap `Selanga Mobile`; ikon `@mipmap/ic_launcher`. |
| `Mobile/pubspec.yaml` | Versi awal `1.0.0+1`; belum ada dependency pembuat launcher icon pada pemeriksaan awal. |
| `Mobile/test/app_config_test.dart`, `Mobile/test/tenant_logo_test.dart` | Tes existing yang relevan untuk konfigurasi dan identitas visual. |
| `Docs/Issues/049-tetapkan-palet-mobile-dari-konfigurasi-build.md` | Konteks palet mobile berasal dari konfigurasi build. |
| `docker-compose.yml` | Belum memiliki layanan builder dalam file yang diperiksa. |

Baca ulang saat mulai implementasi. Nama model/route/file baru dalam dokumen ini adalah rancangan, bukan klaim sudah tersedia.

## 3. Arsitektur minimum yang direkomendasikan

```text
Administrator → API NestJS → PostgreSQL: konfigurasi dan antrean job
                                   ↑                 ↓
                     worker build terpisah membaca/mengklaim job
                                   ↓
                      workspace khusus job + Flutter/Android SDK
                                   ↓
                    verifikasi → artefak privat immutable
                                   ↓
                      unduhan melalui API administrator
```

Worker adalah proses terpisah, bukan proses build di request HTTP dan bukan thread yang ikut berjalan pada semua replika API. Untuk mengurangi protokol dan dependency, worker dapat memakai kode Backend/Prisma yang sama melalui entry point khusus tanpa server HTTP, misalnya `Backend/src/mobile-build/worker.ts`.

Antrean disimpan di PostgreSQL yang sudah digunakan aplikasi. Satu worker aktif memproses satu job secara berurutan; sekolah lain boleh masuk antrean. API tidak perlu Redis/WebSocket. Jangan menjalankan salinan antrean in-memory sebagai sumber kebenaran.

Pisahkan tanggung jawab:

- Modul administrator sekolah: otorisasi, validasi, konfigurasi, enqueue, status, dan unduhan.
- Modul `mobile-build`: claim job, lifecycle worker, proses toolchain, workspace, log, dan verifikasi artefak.
- Mobile/Gradle: membaca input build yang tervalidasi, menerapkan label/package/signing secara native.

Tidak perlu interface provider, plugin builder, abstraksi storage multi-cloud, atau layanan HTTP builder tambahan untuk satu implementasi ini.

## 4. Invariant yang wajib dijaga

1. UUID sekolah diambil dari record database oleh backend; tidak menerima UUID tenant tujuan dari form build.
2. UUID yang tertanam bukan bukti izin. Isolasi sekolah pada API mobile dan token tetap ditegakkan server.
3. Setiap job memakai snapshot konfigurasi dan source revision yang tetap. Edit konfigurasi berikutnya tidak boleh mengubah job yang sudah antre.
4. Package ID, school UUID, signing identity, dan versionCode hasil APK harus sesuai snapshot job.
5. Package ID/signing sekolah tidak boleh berubah diam-diam setelah identitas rilis dikunci.
6. VersionCode selalu lebih besar daripada kode yang pernah direservasi untuk package tersebut; gap karena build gagal boleh terjadi.
7. Satu sekolah maksimal memiliki satu job aktif (`QUEUED` atau `RUNNING`). Permintaan ganda tidak membuat dua build.
8. Hanya satu proses build global yang boleh berjalan, termasuk saat restart, timeout, atau dua worker tidak sengaja hidup.
9. Source kerja API/Mobile tidak diedit oleh job. Semua penulisan konfigurasi dilakukan di workspace khusus job.
10. APK yang gagal/parsial tidak menggantikan APK sukses sebelumnya. `COMPLETED` hanya setelah artefak terverifikasi dan tersimpan final.
11. Konfigurasi sekolah tidak memasukkan password, token login, JWT secret, atau private key ke APK.
12. Keystore/password tidak masuk database konfigurasi publik, payload UI, source control, log, atau artefak unduhan.
13. Semua endpoint build/log/download hanya untuk administrator platform yang sah. Login administrator sekolah tidak cukup.
14. File artefak dan log tidak disajikan lewat static `/public`. Path unduhan tidak boleh berasal langsung dari input pengguna.
15. Build gagal, worker mati, disk penuh, atau server restart harus menghasilkan keadaan yang dapat dipahami dan dipulihkan, bukan status berjalan selamanya.

## 5. Data dan kontrak API yang disarankan

### Data persisten

Tambahkan model eksplisit, bukan menaruh lifecycle job pada `Sekolah.meta`:

- `SchoolAppConfig`: relasi unik sekolah; appName; appId unik; versi tampilan; konfigurasi warna mobile; referensi logo/icon tervalidasi; waktu update; identitas signing nonrahasia/fingerprint; penanda identitas terkunci; penghitung versionCode yang direservasi.
- `SchoolAppBuild`: UUID job; sekolah; admin pembuat; request key unik; status; snapshot JSON tervalidasi; revision source; versi/build number; timestamps enqueue/start/heartbeat/finish; fase; error aman; referensi log/artefak privat; ukuran, checksum SHA-256, fingerprint signer, dan metadata verifikasi.

Status minimum: `QUEUED`, `RUNNING`, `COMPLETED`, `FAILED`, `INTERRUPTED`. Fase seperti persiapan/dependency/kompilasi/verifikasi boleh berupa field terpisah, bukan puluhan status baru.

Migration SQL menambahkan unique partial index pada sekolah untuk job `QUEUED/RUNNING`, serta kendala yang diperlukan untuk versionCode dan appId. Dokumentasikan index SQL yang tidak dapat diwakili Prisma schema. Transaksi enqueue mengunci konfigurasi sekolah saat mereservasi versionCode dan membuat job.

Snapshot meliputi nilai final nama/package/UUID/API/colors, hash dan referensi aset immutable, source revision, dan referensi signing identity. Jangan snapshot secret key/password. Jangan membiarkan referensi aset mutable ditimpa saat job antre.

Penghapusan sekolah/config dengan riwayat build tidak memakai cascade file/key otomatis. Awalnya gunakan pembatasan penghapusan dengan pesan yang jelas bila ada job aktif atau riwayat yang harus ditangani. Dokumentasikan dampaknya pada tombol hapus sekolah existing; jangan membiarkan error foreign key mentah sampai ke UI.

### Endpoint usulan

Prefix administrator harus mengikuti mount/router aktual Selanga. Periksa prefix global sebelum menuliskan URL pada frontend; jangan menyalin `/administrator` Santrensmart secara buta.

| Operasi relatif terhadap resource sekolah | Hasil |
| --- | --- |
| `GET :id/app-config` | Konfigurasi aman beserta status kesiapan signing; tanpa private key/path rahasia. |
| `PUT :id/app-config` | Simpan konfigurasi dengan validasi server dan proteksi update stale. |
| `POST :id/app-builds` | Body berisi request key dan revisi config yang diharapkan; snapshot + reserve versionCode + enqueue secara atomic; HTTP 202 dengan jobId. |
| `GET :id/app-builds` | Ringkasan riwayat berhalaman, job aktif, serta APK sukses terakhir. |
| `GET :id/app-builds/:jobId` | Status/fase/metadata aman. |
| `GET :id/app-builds/:jobId/logs?cursor=...` | Potongan log dibatasi ukuran dengan cursor untuk polling. |
| `GET :id/app-builds/:jobId/apk` | Streaming APK sukses setelah otorisasi dan pengecekan relasi job-sekolah. |

Replay request key dengan payload sama mengembalikan job yang sama; key sama dengan payload berbeda ditolak. Konflik job aktif atau konfigurasi stale mengembalikan 409 dengan pesan yang dapat ditindaklanjuti. Status 404/403 tidak membocorkan data job sekolah lain.

Tampilkan build number berikutnya dari backend; jangan percaya angka bebas frontend. Simpan config dengan optimistic concurrency (revision/update token), dan enqueue harus cocok dengan revisi hasil simpan agar dua tab admin tidak membangun config yang tidak dimaksudkan.

## 6. Langkah implementasi berurutan

### Langkah 1 — Audit awal dan konfirmasi kontrak existing

1. Baca instruksi repository/ancestor yang berlaku (`AGENTS.md` jika tersedia).
2. Jalankan `git status --short`; catat pekerjaan pengguna. Jangan reset atau menimpa file lain.
3. Baca file pada bagian 2, termasuk guard administrator, router/prefix API, konfigurasi static file, dan pola error/response service frontend.
4. Telusuri alur mobile dari konfigurasi → tenant context → request/auth server. Pastikan school UUID tidak menggantikan authorization.
5. Cari APK yang sudah dipakai sekolah dan cek apakah package/signing lama perlu dipertahankan. Jangan menjanjikan update langsung dari APK debug lama ke release baru.
6. Catat OS/toolchain worker, versi Flutter sesuai SDK proyek, JDK, Android SDK/build-tools, source revision, dan kebutuhan akses jaringan dependency.
7. Bandingkan pola Santrensmart; hanya baca repo referensi, jangan mengubahnya atau memakai signing key miliknya.

Output: catatan baseline, prefix API aktual, daftar file perubahan, dan keputusan produksi yang masih terbuka. Tidak perlu build baseline penuh.

### Langkah 2 — Model data dan migrasi additive

1. Tambahkan config dan job sesuai bagian 5, mengikuti konvensi penamaan database existing.
2. Tambahkan index/constraint database untuk deduplikasi job aktif dan keunikan appId/request key.
3. Tulis migration additive. Jangan reset database, menjalankan `db push` ke produksi, atau menghapus data sekolah.
4. Uji migration pada database uji dari schema sebelumnya, lalu generate Prisma client.
5. Implementasikan transaksi reservasi versionCode, snapshot, dan enqueue. Cek revisi config dan kesiapan aset/signing di transaksi yang tepat.
6. Tetapkan respons untuk sekolah dihapus, config stale, request replay, dan konflik job aktif.

Output: job durable dan atomic; dua request bersamaan tidak menimbulkan duplikasi atau versionCode sama.

### Langkah 3 — Validasi konfigurasi dan aset

1. Pakai DTO/class-validator existing untuk nama, versi, warna, dan input yang diizinkan. Tolak field yang tidak dikenal sesuai pola validation pipe proyek.
2. Nama aplikasi: string trim 1–80 karakter; tolak karakter kontrol. Versi: tiga bagian numerik `major.minor.patch` untuk tahap awal, dengan batas panjang wajar.
3. Warna form: `#RRGGBB`, dikonversi oleh backend menjadi ARGB opaque untuk Flutter. Default mobile mengikuti `AppColors` existing, bukan otomatis menyalin warna web yang bisa putih.
4. AppId berasal dari generator stabil yang disepakati, tidak dari nama sekolah yang dapat berubah. Validasi format Android dan uniqueness; jangan mengubah namespace/MainActivity melalui replace string sembarang.
5. API origin diambil dari env server khusus mobile, wajib HTTPS untuk produksi, tanpa path/query/fragment/userinfo. Jangan memakai Host header request atau URL yang diketik admin sebagai sumber default.
6. Reuse `sharp` untuk decode dan normalisasi logo/icon upload. Rekomendasi batas: 2 MB/file, dimensi maksimum 4096 × 4096; tolak file rusak, SVG/format tak didukung, dan decompression bomb.
7. Logo dan ikon dibedakan: logo dapat transparan; ikon launcher membutuhkan hasil aman untuk Android termasuk adaptive icon. Sediakan preview dan fallback yang jelas, bukan crop tak terlihat.
8. Simpan aset privat dengan nama buatan server/hash, bukan nama file pengguna. Snapshot job merujuk versi aset immutable.
9. Jika mengambil logo sekolah existing sebagai default, resolve hanya file lokal dalam root penyimpanan yang diketahui; jangan fetch URL bebas yang membuka SSRF/path traversal.
10. Jangan mengubah logo/warna website sekolah ketika admin mengubah konfigurasi mobile. Identitas mobile adalah konfigurasi terpisah.

Output: konfigurasi tersimpan aman, tidak menerima shell/path/URL bebas, dan aset siap dipakai job.

### Langkah 4 — Siapkan parameter native Android dan logo mobile

1. Perluas Gradle untuk menerima applicationId dan label dari input worker yang tervalidasi. Pertahankan namespace kode/MainActivity yang stabil jika tidak perlu diubah; applicationId dapat berbeda dari namespace.
2. Ubah label manifest ke resource/placeholder yang dikelola Gradle. Escape nilai XML/properties menggunakan encoder yang benar, bukan interpolasi mentah.
3. Gunakan versionName/versionCode dari snapshot melalui mekanisme build Flutter/Gradle yang resmi.
4. Ganti release signing debug dengan konfigurasi release eksplisit. Build release harus gagal dengan pesan aman jika signing tidak tersedia; jangan fallback debug.
5. Pastikan debug development tetap dapat dipakai tanpa keystore release.
6. Untuk launcher icon, gunakan generator terawat yang kompatibel dengan Flutter proyek bila itu mengurangi kompleksitas; jika menambah dependency, dokumentasikan versi dan alasan. Generate ikon hanya di workspace job, termasuk adaptive icon yang dibutuhkan.
7. Tambahkan aset logo build khusus (misalnya `tenant_logo.png`) dengan default Selanga pada source. Worker mengganti aset itu pada workspace; hindari menimpa file logo merek global secara tidak jelas.
8. Reuse `TenantLogo` untuk fallback logo build sebelum login/offline dan tetap pertahankan logo runtime dari server setelah tersedia. Perbarui semantic label agar tidak salah menyebut logo sekolah sebagai Selanga.
9. Periksa splash/login yang memakai logo langsung; arahkan hanya titik yang memang perlu memakai identitas tenant agar konsisten, tanpa redesign layar lain.
10. Pertahankan `SCHOOL_UUID`, `APP_NAME`, warna, dan API_URL dari `AppConfig`; jangan membuat sistem konfigurasi Dart kedua.

Output: aplikasi yang sama dapat dibangun dengan identitas Android berbeda tanpa mengedit source bersama dan tanpa signing debug pada release.

### Langkah 5 — Worker dan workspace terisolasi

1. Buat entry point worker terpisah, tanpa HTTP server/admin UI. Reuse Prisma/config/logger yang cocok; jangan bootstrap seluruh API yang memulai scheduler lain.
2. Worker mengklaim job FIFO secara atomic di PostgreSQL. Gunakan session advisory lock global dengan koneksi khusus yang benar-benar ditahan selama build; jangan memakai session lock melalui pool Prisma tanpa kepastian koneksi yang sama.
3. Pilih job `QUEUED`, tandai `RUNNING`, dan simpan owner/heartbeat dalam transaksi. Worker lain tidak boleh memulai build kedua.
4. Jika koneksi pemegang lock hilang, worker wajib menghentikan child process tree dan tidak mempublikasikan hasil. Jangan melanjutkan kompilasi tanpa kepemilikan lock yang sah.
5. Buat workspace dari root yang ditetapkan operator + job UUID yang dibuat server. Verifikasi containment path sebelum copy/delete. Jangan mengizinkan path kerja dari browser.
6. Pakai source Mobile dari revision/image immutable yang tercatat. Antrean harus memakai revision yang disnapshot; jika source itu tidak tersedia setelah deploy, gagal jelas, jangan diam-diam memakai source baru.
7. Salin source tanpa `.git`, build output, cache tak diperlukan, file konfigurasi lokal, atau secret development. Dependency lockfile ikut dipakai.
8. Tuliskan JSON dart-define, resource native, dan aset dari snapshot. `PRIMARY_COLOR`/`SECONDARY_COLOR` adalah integer ARGB, bukan string CSS yang diteruskan mentah.
9. Jalankan toolchain memakai executable dan array argumen (`spawn`/setara) tanpa shell interpolation. Pisahkan nilai label/path yang mengandung spasi dari perintah; jangan memakai `exec` dengan gabungan input pengguna.
10. Pastikan Gradle wrapper executable pada Linux. Gunakan versi Flutter/JDK/SDK yang sesuai, dependency terkunci, dan kapasitas disk yang cukup.
11. Simpan log terstruktur dengan sequence/cursor, redaksi secret, dan batas ukuran (titik awal 5 MB/job). Jangan mengandalkan console browser atau RAM sebagai satu-satunya log.
12. Lacak fase aktual. Jangan menampilkan persen kompilasi rekaan; tampilkan status seperti “Menyiapkan”, “Mengompilasi”, “Memverifikasi”.

Output: satu worker membangun satu snapshot pada satu workspace; input pengguna tidak menjadi kode shell.

### Langkah 6 — Signing, timeout, dan pemulihan restart

1. Worker menerima secret signing melalui secret mount/env operator, dengan file permission ketat. API hanya tahu identifier/fingerprint aman, bukan isi key.
2. Implementasikan provisioning key per sekolah sesuai keputusan produksi. Backup dan pemulihan diuji sebelum APK produksi dibagikan; kunci yang hilang tidak dapat diganti tanpa dampak update aplikasi.
3. Jangan mencetak password pada command line/log. Gunakan mekanisme env/file sementara privat yang didukung toolchain; bersihkan setelah proses selesai.
4. Terapkan timeout total awal 90 menit serta timeout tanpa progres awal 15 menit, dan heartbeat worker terpisah. Heartbeat hidup tidak boleh memperpanjang timeout kompilasi tanpa batas.
5. Saat timeout/shutdown, hentikan seluruh process tree Flutter/Gradle dan tunggu exit sebelum melepas lock/mengklaim job lain. Kontainer/supervisor wajib menangani child process yang tertinggal.
6. Saat restart, rekonsiliasi job `RUNNING` milik worker mati menjadi `INTERRUPTED` hanya setelah memastikan proses lama tidak dapat terus berjalan/publish. Jangan langsung menjalankan ulang job yang sama.
7. Jangan menganggap heartbeat stale saja cukup untuk takeover aman. Jika tidak dapat memastikan worker lama mati, hentikan pemrosesan baru dan laporkan kondisi untuk operator.
8. Job `QUEUED` tetap antre. Retry job gagal/interrupted membuat job baru dengan versionCode baru dan request key baru; job lama tetap menjadi riwayat.
9. Tangani SDK tidak tersedia, network dependency gagal, disk penuh, asset rusak, dan signing salah sebagai kegagalan yang eksplisit dengan pesan aman.

Output: tidak ada dua build akibat restart, dan pekerjaan gagal tidak tertahan selamanya atau kehilangan diagnosis.

### Langkah 7 — Verifikasi dan publikasi artefak

1. Hasil kompilasi masuk staging privat. Jangan menyebut selesai hanya karena exit code Flutter nol.
2. Verifikasi file APK ada, ukurannya masuk akal, dan arsip dapat dibaca.
3. Gunakan tool Android (`apkanalyzer`/`aapt` dan `apksigner`) untuk memeriksa package, label, versionName/versionCode, signature valid, fingerprint signer yang sesuai, serta kebijakan release/debuggable.
4. Verifikasi input build tenant/warna/API cocok snapshot melalui manifest build provenance dan uji perangkat; jangan mengklaim pemeriksaan manifest Android bisa membaca semua dart-define dari binary terkompilasi.
5. Hitung SHA-256, simpan metadata aman, dan pindahkan ke lokasi final immutable per job secara atomic pada filesystem yang mendukungnya.
6. Baru setelah file final siap dan durable, lakukan conditional update `RUNNING → COMPLETED` dengan owner yang sah. Jika update DB gagal, file belum boleh diunduh; rekonsiliasi orphan final berdasarkan metadata job, bukan menebak dari nama file.
7. Pertahankan APK sukses sebelumnya bila build berikutnya gagal. Riwayat menunjukkan hasil terakhir dan unduhan sukses terakhir sebagai informasi berbeda.
8. Endpoint download memakai query DB job-sekolah dan path internal yang diverifikasi containment, header attachment, MIME APK, serta streaming/backpressure. Jangan memberikan URL static publik atau membaca path dari query.
9. Bersihkan workspace sementara setelah proses berhenti dan hasil tercatat. Jangan menghapus key, job aktif, atau APK sukses terakhir melalui cleanup workspace.
10. Dokumentasikan retensi log/artefak dan sediakan prosedur cleanup terarah dengan dry-run. Hindari job penghapusan otomatis baru sebelum kebutuhan retensi ditetapkan; kapasitas disk tetap harus dipantau operator.

Output: hanya APK tervalidasi yang dapat diunduh; artefak lama tetap aman saat kegagalan.

### Langkah 8 — Endpoint administrator dan pengamanan

1. Tambahkan controller/service build pada modul sekolah dengan DTO dan response envelope mengikuti aplikasi.
2. Terapkan guard administrator platform pada konfigurasi, enqueue, status, log, riwayat, dan download. Periksa JWT strategi yang benar; jangan menerima token sekolah/mobile.
3. Setiap request job harus cocok dengan sekolah pada path. Batasi page size, ukuran log response, dan polling; gunakan rate limiting existing bila cocok.
4. Jangan mengembalikan absolute filesystem path, command secret, stack trace internal, atau data signing rahasia.
5. Enqueue tetap atomic pada DB walaupun UI menonaktifkan tombol; klik ganda, dua admin, atau request replay harus aman.
6. Jika worker tidak siap/signing belum tersedia, tampilkan readiness yang dapat dipahami; jangan menjanjikan build sukses atau mengeksekusi build dalam proses API sebagai fallback.

Output: API dapat diuji independen dari UI dan tidak mengandalkan pembatasan frontend.

### Langkah 9 — UI Daftar Sekolah dan modal build

1. Perluas service sekolah existing dengan tipe config/job/status/log dan method API. Jangan hardcode host server atau membuat instance HTTP yang melewati auth interceptor.
2. Tambahkan aksi berlabel/tooltip “Build APK”, “Lihat Proses”, serta “Unduh APK” sesuai state pada daftar sekolah. Pertahankan search, pagination, edit, dan aksi lainnya.
3. Modal menampilkan sekolah tujuan/UUID read-only, nama aplikasi, appId read-only dari backend, versi, build number berikutnya read-only, warna, logo/icon, dan kesiapan signing.
4. Saat modal dibuka, fetch config; jika gagal, tampilkan error dan retry. Jangan memakai config kosong lalu menimpa setting yang sudah ada.
5. Abaikan hasil fetch yang terlambat setelah pilihan sekolah berubah/modal ditutup, melalui abort atau request generation.
6. “Simpan & Build” memvalidasi form, menyimpan config dengan revision, kemudian enqueue memakai revisi hasil simpan dan request key yang dipertahankan saat retry jaringan ambigu.
7. Jika penyimpanan berhasil tetapi enqueue gagal, jelaskan bahwa konfigurasi sudah tersimpan. Jika hasil enqueue tidak diketahui karena koneksi putus, cek/replay request key yang sama sebelum membuat job baru.
8. Cegah double submit selama request berjalan. Sekolah dengan job aktif tidak boleh enqueue lagi; sekolah lain boleh antre dan UI menyatakan “Menunggu antrean”.
9. Modal progres menampilkan fase/status, waktu, dan log aman sebagai teks, bukan `v-html`. Polling awal setiap 3–5 detik dengan cursor log; berhenti saat terminal atau komponen unmount.
10. Menutup modal tidak membatalkan job. Saat dibuka ulang/refresh, ambil status dari backend. Jangan menjadikan timer frontend sumber status build.
11. Tampilkan unduhan sukses terakhir walaupun job terbaru gagal, dengan versi/waktu yang jelas agar tidak tertukar.
12. Terapkan dialog accessible sesuai pola existing: judul, label input, fokus, Escape, tombol close, status loading/error, keyboard, serta mobile overflow. Jangan memblokir penutupan modal hanya karena job masih berjalan.

Output: pengguna dapat mengonfigurasi, antre, memantau, kembali setelah refresh, dan mengunduh APK tanpa salah sekolah.

### Langkah 10 — Packaging worker dan operasi

1. Tambahkan build script entry point worker dan image/container khusus toolchain. API image tetap tidak perlu Flutter/Android SDK.
2. Tambahkan service builder pada compose/deployment yang benar-benar dipakai; periksa mekanisme deployment existing dahulu, jangan menganggap compose root adalah satu-satunya target produksi.
3. Worker menggunakan DB yang sama serta volume privat artefak/log yang dapat dibaca API; keystore hanya di-mount pada worker, tidak pada frontend/static volume.
4. Batasi satu replika worker dan tetap pertahankan proteksi DB untuk kesalahan konfigurasi replika.
5. Tetapkan batas CPU/RAM, ruang disk, graceful shutdown, heartbeat/readiness, user non-root bila memungkinkan, dan izin folder yang sesuai. Jangan memberi Docker socket atau akses seluruh host kepada worker.
6. Source release/pinned revision harus tersedia untuk job antre lintas deploy. Deploy tidak boleh mengganti toolchain/source secara diam-diam saat build aktif.
7. Dokumentasikan env nonrahasia dan nama secret yang dibutuhkan; gunakan placeholder dalam example, bukan nilai produksi.
8. Siapkan runbook restart, inspect antrean, recovery `INTERRUPTED`, backup/restore signing, disk penuh, dan rollback.
9. Menyiapkan file deploy bukan izin untuk langsung deploy. Ikuti otorisasi sesi/instruksi repository aktual pada waktu implementasi.

Output: konfigurasi operasional konkret dan dapat ditinjau sebelum rilis.

## 7. Rencana pengujian yang wajib

### Backend dan database

- Validasi DTO: package/versi/warna/path tidak valid, image rusak/terlalu besar, dan API origin tidak sesuai kebijakan.
- Otorisasi: tanpa login, token sekolah/mobile, job-sekolah mismatch, serta akses log/download ditolak sesuai kontrak.
- Dua enqueue serentak pada DB nyata hanya menghasilkan satu job aktif; request replay mengembalikan job sama.
- Dua worker tidak menjalankan dua kompilasi global; gunakan fake runner terkontrol untuk uji claim/concurrency.
- Reservasi versionCode atomic; job gagal tetap mengonsumsi kode; edit config tidak mengubah snapshot antrean.
- Transisi status conditional mencegah worker kehilangan lock mempublikasikan hasil.
- Build baru gagal tidak menghapus artefak sukses lama; file parsial/missing tidak dapat diunduh.
- Restart/shutdown/timeout, process tree, pemulihan antrean, dan cleanup yang tidak menyentuh job aktif.
- Migration diuji dari schema sebelumnya; foreign key dan partial unique index dibuktikan lewat integrasi PostgreSQL, bukan mock Prisma saja.

### Worker dan artefak

- Uji runner dengan input nama/path berisi spasi/tanda kutip; argumen tidak menjadi shell code.
- Uji path containment, sumber/aset immutable, log cursor/limit/redaction, signing tidak tersedia, dan toolchain gagal.
- Artifact checker menolak package/version/signer salah, APK debug, arsip rusak, dan publikasi setelah kehilangan ownership.
- Proof build nyata minimal dua sekolah uji dengan UUID, nama, package, warna, dan ikon berbeda. Satu APK saja tidak membuktikan isolasi antar-build.

### Flutter/perangkat

- Pertahankan/perluas `app_config_test.dart` untuk UUID, API, nama, dan ARGB build; release tanpa konfigurasi tetap gagal aman.
- Perbarui `tenant_logo_test.dart` untuk logo build sebelum login, fallback error runtime, dan semantic label.
- Install APK sekolah A dan B berdampingan pada perangkat/emulator; verifikasi label, ikon, warna, dan tujuan login masing-masing.
- Uji backend tetap menolak akses lintas sekolah. Jangan menganggap package berbeda otomatis membuktikan isolasi data.
- Build versi berikutnya sekolah A memakai signing yang sama dan versionCode lebih tinggi; install sebagai update tanpa uninstall dan periksa sesi/data sesuai perilaku aplikasi existing.
- Uji release dengan HTTPS, tanpa konfigurasi/kredensial debug dan tanpa kelonggaran HTTP produksi.

### Frontend/browser

- Tes modal load/save/enqueue, double click, request stale, conflict revision/job aktif, dan retry request ambigu.
- Tes lifecycle polling saat close/unmount dan reopen/refresh; log dirender sebagai teks.
- Tes ketersediaan unduhan mengikuti metadata backend, termasuk job terbaru gagal tetapi APK lama masih ada.
- Browser desktop/mobile, tema terang/gelap, keyboard/fokus, upload preview, log panjang, dan daftar sekolah dengan pagination.

### Perintah pemeriksaan

Gunakan runner existing; nama file baru disesuaikan implementasi aktual. Jangan menjalankan pola contoh kosong lalu menyebut tes lulus.

```powershell
# Dari Backend: validasi schema, tes terkait, dan build final
npx.cmd prisma validate
npm.cmd run test -- --runInBand <path-atau-pola-tes-build-yang-benar>
npm.cmd run build

# Dari Frontend: tes terkait dan build final
npm.cmd run test -- <path-tes-modal-dan-daftar-sekolah-yang-benar>
npm.cmd run build

# Dari Mobile: tes relevan dan analisis
flutter test test/app_config_test.dart test/tenant_logo_test.dart
flutter analyze
```

Jalankan pemeriksaan integrasi DB dengan database uji terpisah dan runner sesuai repository. Build APK proof memakai worker yang dibuat, bukan hanya perintah manual yang melewati pipeline. Jika SDK, emulator, secret uji, browser, atau database tidak tersedia, catat skenario BELUM DIVERIFIKASI; jangan klaim selesai hanya dari unit test/build web.

## 8. Urutan pengerjaan dan bukti per tahap

| Tahap | Pekerjaan | Syarat sebelum lanjut |
| --- | --- | --- |
| A | Audit, kontrak config/API, schema, enqueue | Isolasi tenant dan transaksi/idempotensi terbukti. |
| B | Parameter Android, signing, aset build | Debug tetap bekerja; release menolak signing kosong. |
| C | Worker, lock, timeout, recovery, verifikasi | Fake-runner/integrasi membuktikan lifecycle dan concurrency. |
| D | UI daftar sekolah/modal/log/download | Tes interaksi dan error/retry lulus. |
| E | Dua APK uji dan update APK | Identitas A/B berbeda, signer benar, update berhasil. |
| F | Packaging, runbook, kesiapan produksi | Pilihan package/signing dan mesin builder produksi sudah jelas. |

Jangan membangun UI seolah backend siap sementara build masih simulasi tanpa label. Tahap implementasi dapat memakai fake runner untuk tes, tetapi jalur produksi harus menjalankan Flutter nyata.

## 9. Kriteria selesai

- [ ] Administrator dapat mengatur konfigurasi mobile masing-masing sekolah dari Daftar Sekolah.
- [ ] Build asynchronous memiliki job ID, snapshot immutable, antrean durable, dan status yang bertahan setelah refresh/restart.
- [ ] Klik ganda, dua admin, dan dua worker tidak menciptakan job/build yang bertabrakan.
- [ ] UUID/API/warna/nama/logo/icon/package/version/signing sesuai sekolah dan snapshot.
- [ ] Release memakai signing production yang ditetapkan, tanpa fallback debug atau secret dalam APK/log.
- [ ] Timeout dan restart tidak menyisakan status berjalan selamanya atau child process yang terus membangun diam-diam.
- [ ] APK diverifikasi sebelum ditandai selesai; download hanya melalui akses administrator yang benar.
- [ ] APK sukses sebelumnya tetap ada jika build baru gagal.
- [ ] Dua sekolah berhasil dipasang berdampingan dan update sekolah yang sama berhasil tanpa uninstall.
- [ ] Isolasi data backend sekolah tetap ditegakkan dan dibuktikan.
- [ ] Tes terkait, integrasi DB/concurrency, build web/backend, serta proof Flutter/perangkat selesai dengan hasil tercatat.
- [ ] Runbook, backup signing, kapasitas disk, retensi, dan prosedur recovery tersedia.
- [ ] Semua keterbatasan dan keputusan produksi yang belum dipenuhi dilaporkan, bukan disembunyikan di status DONE.

## 10. Pelaporan, migrasi, dan rollback

Laporan implementasi harus memuat file berubah, migrasi, endpoint final, arsitektur worker final, versi toolchain, hasil tes, metadata APK uji nonrahasia, screenshot UI, proof install/update, dan hal yang belum diverifikasi. Simpan bukti terarah dalam subfolder evidence terkait; jangan menyimpan keystore/password/token di sana.

Migrasi produksi dilakukan sesuai mekanisme repository dengan backup dan pemeriksaan readiness. Jangan menjalankan reset DB. Schema additive harus kompatibel dengan API versi sebelumnya; penghentian fitur tidak memerlukan penghapusan tabel/riwayat.

Rollback operasional: hentikan enqueue baru, selesaikan atau hentikan build aktif secara terkendali, lalu hentikan worker. Pertahankan DB riwayat, artefak sukses, dan signing key. Kembalikan hanya perubahan kode/config deployment issue ini bila diperlukan; jangan menghapus data atau secret sebagai bagian rollback otomatis.

Kunci/package yang sudah dipakai pada APK terdistribusi bukan perubahan yang dapat dibatalkan hanya dengan git revert. Pertahankan signing identity dan versionCode berikutnya meskipun fitur administrator sementara dinonaktifkan.
