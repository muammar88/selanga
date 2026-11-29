# Planning Issue — Flutter Builder Production dan CI/CD Selanga

Tanggal: 29 November 2026
Repository: `D:\PROJECT\Selanga`
Target runtime: project Docker Compose `selanga`, server OutletPulsa
Referensi baca saja: Flutter Builder production SantrenSmart

## 1. Tujuan dan cara menggunakan dokumen

Implementasikan container Android builder Selanga di server OutletPulsa dan integrasikan lifecycle image/container tersebut ke `.github/workflows/main.yml`. Ikuti pola operasional SantrenSmart: image dibangun di CI, dikirim ke registry, dipasang ke server dengan identitas rilis pasti, lalu container memproses permintaan build aplikasi.

Gunakan kode antrean, worker, snapshot, signing, log, dan download Selanga yang sudah ada. Jangan membuat sistem builder kedua.

Dokumen ini adalah rencana pekerjaan, bukan bukti bahwa implementasi atau deployment sudah selesai. Permintaan sesi penyusunan dokumen hanya mengotorisasi penulisan planning. Pada sesi pelaksanaan, cocokkan otorisasi pengguna dengan tindakan server yang akan dilakukan; jangan menganggap planning ini izin untuk menghapus image, upgrade server berbayar, mengganti signing key, atau deploy production.

Aturan pelaksanaan untuk AI:

1. Kerjakan tahap sesuai nomor. Jangan melewati syarat lanjut suatu tahap.
2. Baca implementasi aktual sebelum mengedit; nama file dan kondisi server dapat berubah setelah tanggal dokumen ini.
3. Untuk setiap tahap, catat hasil, bukti, dan status `PASS`, `FAIL`, atau `BLOCKED`.
4. `BLOCKED` pada kapasitas atau akses production tidak menghentikan pekerjaan kode, dokumentasi, dan pengujian lokal yang independen.
5. Jangan menebak password, host baru, package aplikasi, fingerprint, source volume, atau status pekerjaan build.
6. Jika suatu fitur sudah benar, gunakan fitur tersebut. Jangan menulis ulang worker hanya agar mirip SantrenSmart.
7. Jangan menjalankan seluruh perintah dalam dokumen sekaligus. Contoh perintah build adalah acuan tahapnya, bukan instruksi untuk langsung dieksekusi.

## 2. Dua proses yang harus dibedakan

| Proses | Pemicu | Tempat berjalan | Hasil |
| --- | --- | --- | --- |
| Build image builder | Perubahan dependency worker/toolchain atau permintaan manual | Runner GitHub Actions | Image Docker berisi worker dan toolchain Android |
| Build APK sekolah | Administrator meminta build melalui aplikasi Selanga | Container builder di OutletPulsa | APK sekolah, status, log, metadata, dan checksum |

Push source ke GitHub tidak boleh otomatis membuat APK untuk semua sekolah. Container builder yang hidup juga tidak berarti sedang mengompilasi APK.

### Alur referensi SantrenSmart yang telah diperiksa

1. Workflow mendeteksi perubahan `apps/Mobile/**` dan `apps/Flutter_builder/**`.
2. CI membangun dan push image builder ketika diperlukan.
3. Deployment menerima digest image backend, frontend, dan builder.
4. Backend mengirim job ke builder melalui HTTP internal.
5. Builder mengantrekan pekerjaan satu per satu dan menjalankan Gradle `bundleRelease` serta `assembleRelease`.
6. Builder menyediakan status, log, dan download. Output dipertahankan pada volume `/app/outputs`.
7. Script deployment memiliki pemeriksaan build aktif dan kontrol deployment. Pelajari implementasi terbarunya sebelum meniru mekanismenya.

### Alur Selanga yang harus dipertahankan

1. Administrator membuat permintaan build sekolah melalui API existing.
2. API memvalidasi akses, konfigurasi sekolah, identitas signer publik, idempotency, dan versionCode.
3. API membuat snapshot source Mobile per job, lalu menyimpan job pada PostgreSQL.
4. Worker memperoleh advisory lock global `selanga-apk-builder-v1` dan mengambil job antrean.
5. Worker memverifikasi snapshot/aset/signer, menyiapkan workspace, lalu menjalankan toolchain Android.
6. Worker memeriksa identitas APK dan certificate, menghitung checksum, lalu memublikasikan artefak secara atomik.
7. API menyajikan status, log, dan APK melalui endpoint dengan otorisasi existing.

Perbedaan ini disengaja: Selanga menggunakan PostgreSQL dan shared private storage, sehingga tidak perlu menambahkan HTTP server builder, port 4000, atau variabel `FLUTTER_BUILDER_URL` hanya untuk menyerupai SantrenSmart. Cakupan utama Selanga tetap APK; AAB bukan fitur tambahan yang diminta issue ini.

## 3. Fakta awal hasil pemeriksaan baca saja

Data di bawah adalah snapshot pemeriksaan sesi penyusunan planning, bukan jaminan kondisi saat eksekusi.

| Item | SantrenSmart | OutletPulsa / Selanga |
| --- | --- | --- |
| SSH yang teridentifikasi | `santrensmart@103.139.192.210` | `outletpulsa@103.186.1.114` |
| Project Compose | `santrensmart` | `selanga` |
| Container builder | `santrensmart_flutter_builder`, running | `selanga_flutter_builder` belum ada |
| RAM total / available saat diperiksa | Sekitar 7,9 / 6,6 GB | Sekitar 3,9 / 2,7 GB |
| CPU | 2 vCPU | 2 vCPU |
| Swap | Tidak ada | Tidak ada |
| Disk root tersedia | Sekitar 2,4 GB; terpakai 98% | Sekitar 2,8 GB; terpakai 93% |
| Database aplikasi | PostgreSQL running, healthy | `selanga_postgres` running, healthy |

Fakta khusus Selanga:

- Working directory production: `/home/outletpulsa/selanga`.
- Service existing menggunakan nama `backEnd`, `frontEnd`, dan `postgres`.
- Upload publik: bind mount `/home/outletpulsa/selanga/uploads` ke `/app/uploads`.
- Berkas privat existing: bind mount `/home/outletpulsa/selanga/private-uploads` ke `/app/private-uploads`.
- Container backend belum memiliki mount `/app/private-storage` pada pemeriksaan awal. Ini tidak membuktikan direktori internalnya kosong; periksa sebelum recreate.
- Metadata environment build/signing Selanga belum tersedia pada backend yang diperiksa.
- Frontend menggunakan base Compose dan override `.selanga-frontend-release.yml`; jangan mengabaikan override existing.
- Server OutletPulsa juga menjalankan aplikasi/database lain. Semua layanan tersebut harus tetap terlindungi dari tekanan resource dan perubahan konfigurasi Selanga.
- Docker melaporkan image reclaimable sekitar 21,4 GB di OutletPulsa dan 41,85 GB di SantrenSmart. Angka ini bukan izin penghapusan dan bukan jaminan ruang yang akan kembali; image rollback dapat termasuk di dalamnya.

Kondisi repository saat planning:

- `Flutter_builder/Dockerfile`, README, contoh environment, serta service `flutter_builder` sudah tersedia dari issue 074.
- Bukti issue 074 mencatat image API, image builder, dan APK container belum dijalankan. Jangan menyebut issue tersebut telah terbukti di production.
- Workflow backend masih menggunakan context `./Backend`, sedangkan Dockerfile memakai `COPY Backend/...` dan `COPY Mobile ...`, sehingga memerlukan context root.
- Script deployment masih memanggil `ts-node` dan script navigasi dari image. Dockerfile sekarang menjalankan `npm prune --omit=dev`, serta tidak menyalin semua script tersebut. Kontrak deployment ini harus dituntaskan sebelum rollout.
- Working tree memiliki perubahan pengguna di luar builder. Inventarisasi ulang dan jangan menimpa atau mengikutsertakan perubahan tersebut tanpa kaitan dengan issue.

## 4. Batas keamanan yang wajib dipertahankan

1. SantrenSmart hanya sumber referensi baca saja. Jangan build, pull image, restart, migrate, membersihkan disk, atau menyalin secret di server tersebut.
2. Jangan menjalankan `docker compose down -v`, `docker volume prune`, `docker system prune --volumes`, reset database, `prisma migrate reset`, atau `prisma db push` di production.
3. Jangan menimpa Compose production dengan file repository. Pertahankan project, network, port, environment, dan mount production yang sudah berjalan.
4. Jangan mengubah container database production atau volume database untuk menambahkan builder.
5. Jangan mengganti JWT secret, encryption key, password database, signer, atau packageName sekolah existing.
6. Keystore Selanga harus milik Selanga. Jangan memakai keystore SantrenSmart. Jika key existing belum teridentifikasi, hentikan provisioning signing dan minta keputusan pemilik.
7. Jangan mencetak `.env`, `DATABASE_URL`, seluruh `docker inspect`, secret signing, atau payload pelanggan ke evidence. Ambil field yang diperlukan dan tampilkan hanya keberadaan secret.
8. Tidak ada secret dalam image, build ARG, repository, snapshot source, artifact GitHub, log, atau dokumen.
9. Jangan menjalankan Docker lokal pada workstation ini untuk pekerjaan ini. Pengujian native lokal diperbolehkan; image build dilakukan pada CI atau lingkungan nonlokal yang diotorisasi.
10. Jangan menjalankan build APK produksi sebelum kapasitas, backup, signing, dan konfigurasi storage lolos pemeriksaan.

## 5. Peta file yang dibaca dan diubah

| File / folder | Tindakan yang diharapkan |
| --- | --- |
| `.github/workflows/main.yml` | Perbaiki context backend; tambahkan lifecycle image builder, output digest, kondisi job, dan deploy aman |
| `scripts/deploy-backend-production.sh` | Perluas koordinasi API/worker, backup private build, kontrak navigasi, dan rollback |
| `scripts/production-preflight.sh` | Perluas pemeriksaan baca saja; jangan mencetak secret |
| `scripts/verify-production.sh` | Tambahkan pemeriksaan builder/storage/revisi yang relevan |
| `docker-compose.yml` | Selaraskan kontrak repository bila dibutuhkan; bukan pengganti Compose production |
| `Backend/Dockerfile`, `.dockerignore` | Periksa root context, Mobile, runtime dependencies, dan script yang dibutuhkan deployment |
| `Flutter_builder/Dockerfile`, `Dockerfile.dockerignore` | Validasi toolchain, context, dependency, UID, dan entry point existing |
| `Flutter_builder/README.md`, `.env.example` | Dokumentasikan deploy, resource, signing, dan rollback aktual |
| `Backend/src/mobile-build/*` | Gunakan worker existing; ubah hanya jika ada gap nyata yang dibuktikan |
| `Backend/src/administrator/school-app-builds/*` | Pertahankan API/otorisasi/idempotency/versionCode existing |
| `Backend/test/seeds/navigation-deploy-workflow.spec.ts` | Pertahankan regresi navigasi saat workflow berubah |
| `Backend/src/mobile-build/deployment-config.spec.ts` dan test terkait | Perluas untuk kontrak baru yang material |
| `Docs/Issues/074-evidence/` | Baca bukti lama; jangan mengubah hasil historis menjadi klaim sukses baru |

File acuan lokal SantrenSmart berada di `D:\PROJECT\NODEJS\santrensmart`: `.github/workflows/main.yml`, `scripts/deploy-production.sh`, `apps/Flutter_builder/src`, dan Dockerfile builder. Baca instruksi repository tersebut sebelum inspeksi lanjutan. Jangan mengedit repository referensi.

## 6. Tahap 1 — Inventarisasi dan kontrak sebelum mengedit

1. Baca instruksi repository, file pada bagian 5, runbook issue 074, dan konfigurasi Mobile/Gradle.
2. Jalankan `git status --short`; catat perubahan existing yang bukan cakupan issue.
3. Petakan dari tombol build administrator sampai endpoint download. Catat siapa yang membuat snapshot, siapa menulis APK/log, dan siapa membaca hasilnya.
4. Periksa nama tabel/kolom antrean pada Prisma aktual sebelum menulis SQL. Jangan menyalin query dokumentasi lama tanpa memeriksa schema.
5. Dari server, baca metadata container, label Compose, mount, versi Docker/Compose, resource, disk, dan keberadaan konfigurasi. Jangan mencetak secret.
6. Identifikasi seluruh file Compose aktif dan override rilis, termasuk konfigurasi yang dipakai backend dan frontend. Jangan mengasumsikan label dari satu container mewakili semua service.
7. Periksa keberadaan serta ukuran data build internal backend yang belum memiliki mount. Pastikan ada/tidaknya worker lain sebelum mengambil kesimpulan bahwa antrean tidak diproses.
8. Buat matriks requirement pada evidence baru dengan kolom `ID`, `requirement`, `pemilik file`, `bukti`, dan `status`.

Hasil wajib: peta runtime dan storage yang spesifik, daftar gap, serta identitas baseline container/image/volume untuk perbandingan setelah rollout.

Syarat lanjut: arsitektur Selanga dan mount existing diketahui. Jika akses server belum ada, tandai inventarisasi server `BLOCKED` dan lanjutkan analisis kode.

## 7. Tahap 2 — Selesaikan keputusan kapasitas

1. Ukur ulang RAM available, puncak penggunaan aplikasi lain bila metrik tersedia, CPU, disk filesystem Docker, disk backup, dan ruang storage build.
2. Anggarkan ruang untuk image baru yang diekstrak, image rollback, backup DB/files, cache Gradle/Pub, workspace satu job, artefak, dan margin. Jangan menghitung ukuran compressed registry sebagai ukuran terpasang.
3. Gunakan RAM total 8 GB sebagai rekomendasi awal bila builder tetap dibatasi 4 GB. Ini bukan jaminan kecukupan; sisakan ruang nyata untuk seluruh layanan existing dan OS.
4. Jika kapasitas tidak ditambah, jangan menurunkan limit container secara acak. Perubahan heap/metaspace/code cache Gradle harus selaras dengan limit builder dan dibuktikan di lingkungan uji.
5. Swap hanya opsi tambahan yang memerlukan keputusan operator. Swap tidak menggantikan disk/RAM kerja yang diperlukan dan dapat memperlambat layanan.
6. Jika mempertimbangkan cleanup OutletPulsa, inventarisasi image yang tidak dipakai, pin image current/rollback, lalu buat daftar kandidat spesifik. Jangan otomatis menghapus semua image berstatus reclaimable atau semua cache.
7. Jangan melakukan cleanup SantrenSmart sebagai bagian issue ini.
8. Tetapkan angka minimum disk/RAM deployment berdasarkan anggaran aktual. Catat angka dan alasannya di runbook; preflight harus berhenti sebelum perubahan jika batas tidak terpenuhi.

Hasil wajib: keputusan kapasitas yang jelas dan pemeriksaan otomatis sebelum pull/backup/recreate. Jika belum memenuhi, tandai rollout `BLOCKED`; kode dan CI tetap dapat disiapkan.

## 8. Tahap 3 — Pastikan image dapat menjalankan kontrak deployment

1. Perbaiki build backend agar memakai root repository, misalnya `docker build -f Backend/Dockerfile --build-arg BUILD_REVISION="$GITHUB_SHA" -t "muammar88/selanga-backend:$GITHUB_SHA" .`.
2. Builder menggunakan pola `docker build -f Flutter_builder/Dockerfile --build-arg BUILD_REVISION="$GITHUB_SHA" -t "muammar88/selanga-flutter-builder:$GITHUB_SHA" .`.
3. Periksa setiap `COPY` terhadap ignore file yang benar. Pastikan manifest Mobile yang dibutuhkan builder tersedia; source Mobile lengkap tersedia read-only pada API.
4. Pertahankan toolchain ter-pin. Verifikasi tag Flutter/revision, Java, Android SDK/build-tools/NDK terhadap project aktual dan sumber resmi. Jangan mengganti ke `latest` atau mengarang checksum.
5. Audit perintah migration dan navigasi yang dijalankan dari image. Pastikan executable dan file benar-benar ada setelah pruning dependency.
6. Tetapkan satu cara menjalankan sinkronisasi navigasi: gunakan paket rilis existing dengan executable runtime yang tersedia, atau kompilasi entry point navigasi yang diperlukan. Pilih berdasarkan dependency nyata; jangan sekadar menghapus langkah navigasi agar deploy lolos.
7. Hindari dua eksekusi navigasi pada deployment yang sama. Tentukan satu pemilik langkah dan pertahankan lock, transaksi, serta verifikasi SHA/checksum paket existing.
8. Pastikan Prisma CLI/Client, schema/migration, runtime native dependency, serta resolusi import tersedia untuk perintah yang dipakai deploy/API/worker.
9. Image builder tidak boleh otomatis menjalankan migrate/seed/reset saat startup. Entry point tetap worker `node dist/mobile-build/worker` melalui init process.
10. Jangan memasukkan upload pelanggan, key, cache host, atau build output host ke layer image baru. Pertahankan upload production melalui mount existing.

Hasil wajib: kedua image memiliki kontrak build/runtime yang konsisten, dan deployment tidak mengandalkan dev dependency atau script yang hilang.

## 9. Tahap 4 — Tambahkan lifecycle builder pada GitHub Actions

1. Pertahankan trigger branch Selanga `master`, `workflow_dispatch`, permission minimum, dan deploy serialization `cancel-in-progress: false`.
2. Tambahkan input manual boolean untuk memaksa build image builder pada provisioning awal atau pemulihan image. Input ini tidak boleh memaksa penghentian APK aktif.
3. Buat deteksi perubahan berdasarkan file yang benar-benar masuk image builder. Minimal mencakup `Flutter_builder/**`, `Backend/src/**`, dependency lock/package backend, schema/config Prisma, konfigurasi kompilasi Nest/TypeScript, serta `Mobile/pubspec.yaml` dan `Mobile/pubspec.lock`.
4. Pertimbangkan `.dockerignore` dan workflow sendiri sebagai perubahan kontrak CI. Gunakan filter konservatif bila analisis dependency tidak pasti; rebuild tambahan lebih aman daripada worker lama tidak kompatibel.
5. Perubahan source `Mobile/lib`/aset sekolah perlu image API baru karena API menyimpan source snapshot. Tidak wajib membangun ulang toolchain builder jika dependency/toolchain/worker tidak berubah.
6. Untuk paths-filter, pastikan baseline membandingkan branch `master` dengan rilis/perubahan yang benar, bukan default branch yang belum diverifikasi. Tentukan perilaku event manual secara eksplisit.
7. Job builder menjalankan pemeriksaan relevan, membangun image dengan SHA rilis, push registry, lalu mengeluarkan digest. API/backend dan frontend juga harus memiliki identitas image rilis yang pasti.
8. Gunakan cache CI bila tersedia dan sesuai arsitektur. Bebaskan ruang runner hanya jika dibutuhkan; jangan menambahkan action cleanup luas tanpa alasan.
9. Deploy harus gagal bila build builder yang diperlukan gagal. Deploy harus tetap dapat berjalan bila job builder memang `skipped` dan image builder existing telah diverifikasi kompatibel.
10. Saat job builder di-skip, gunakan digest builder terakhir yang tercatat dan tersedia. Jangan mengasumsikan tag SHA baru untuk builder sudah ada dan jangan diam-diam memakai `latest`.
11. Jika builder belum pernah diprovision, wajibkan build/provision builder terlebih dahulu. Deployment tidak boleh mengklaim sukses penuh jika builder belum tersedia.
12. Kirim metadata rilis dan script deployment yang diperlukan dengan verifikasi checksum/SHA existing. Jangan kirim secret signing lewat artifact workflow.
13. Workflow hanya menargetkan host OutletPulsa dari secrets Selanga existing. Jangan memakai secrets/server SantrenSmart.
14. Simpan digest backend/frontend/builder serta source revision masing-masing dalam metadata rilis. Builder yang digunakan ulang boleh memiliki revision lebih lama jika kontraknya kompatibel.

Hasil wajib: kasus builder berubah, builder tidak berubah, bootstrap pertama, manual force build, dan kegagalan builder memiliki alur yang jelas tanpa fallback tersembunyi.

## 10. Tahap 5 — Storage, environment, dan signing runtime

1. Buat konfigurasi production sebagai perubahan terarah terhadap Compose aktual. Pertahankan bind mount upload publik/privat existing dan seluruh konfigurasi service lain.
2. Gunakan satu root privat yang konsisten, `/app/private-storage`, pada API dan builder. Gunakan storage persisten milik project `selanga`; jangan membuat volume dengan nama proyek yang salah.
3. Pertahankan subdirektori existing: `school-app-config-assets`, `app-build-sources`, `app-build-workspaces`, `school-app-build-artifacts`, dan `school-app-build-logs`.
4. Jika ada data build pada filesystem container lama, bekukan penulis, backup, salin tanpa menghapus sumber, bandingkan jumlah/checksum relatif, lalu verifikasi akses sebelum recreate API. Mount kosong tidak boleh menutupi satu-satunya salinan data lama.
5. Builder memakai UID/GID `10001:10001`; verifikasi akses API ke log/APK dan akses builder ke snapshot/aset. Jangan melakukan `chown -R` pada seluruh direktori production atau membuka permission `777`.
6. Pisahkan cache Gradle/Pub/home builder dari workspace dan output. Pertahankan cache saat recreate; jangan menjadikan cache sebagai sumber identitas/aset tenant.
7. API memakai `MOBILE_SOURCE_ROOT=/app/Mobile`, root privat bersama, origin HTTPS API Mobile yang disetujui, serta metadata signer publik.
8. Builder menerima hanya environment yang dibutuhkan worker: DB, private root, toolchain/cache, timeout, metadata signer, dan secret signing. Jangan meneruskan seluruh environment backend/JWT ke builder.
9. Keystore dipasang read-only saat runtime. Verifikasi fingerprint certificate terhadap metadata API tanpa mencetak key/password.
10. Inventarisasi aplikasi sekolah yang sudah terdistribusi sebelum menetapkan signer/packageName. Untuk aplikasi existing, perubahan key tidak boleh dilakukan tanpa keputusan pemilik karena dapat memutus kemampuan update.
11. Container builder tidak memiliki public port, Docker socket, privileged mode, atau akses ke volume aplikasi lain. Pertahankan batas CPU/RAM/PID, init process, dan stop grace period.
12. Healthcheck proses hanya membuktikan proses hidup. Verifikasi terpisah bahwa worker memegang lock dan benar-benar dapat memproses job.

Hasil wajib: mount/env/key memiliki pemilik jelas; recreate tidak menghilangkan snapshot, log, APK, atau berkas production existing.

## 11. Tahap 6 — Koordinasi deployment, backup, dan antrean

1. Tetapkan satu lock deployment yang mencakup seluruh rangkaian perubahan API/builder/frontend. Petakan lock backend dan navigasi existing agar tidak terjadi deadlock atau jendela deployment bersamaan.
2. Sebelum perubahan, validasi kapasitas, mount, environment penting, image/digest, paket rilis, dan jalur rollback. Pull image hanya setelah kapasitas dinyatakan cukup.
3. Terapkan kebijakan build aktif: secara default jangan hentikan job `RUNNING`. Bila ada job aktif, hentikan/defer deployment sebelum mengubah layanan dan laporkan bahwa perlu menunggu job selesai.
4. Jangan hanya memakai query `RUNNING` lalu langsung stop worker. Cegah race antara pemeriksaan antrean, enqueue baru, dan claim worker. Reuse mekanisme penghentian penerimaan/claim yang sesuai atau koordinasikan quiesce worker secara eksplisit; buktikan tidak ada job baru mulai di celah tersebut.
5. Jika operator memang mengizinkan interupsi dalam sesi pelaksanaan, gunakan SIGTERM dan tunggu seluruh Flutter/Gradle descendant berhenti. Jangan membunuh proses lalu menandai job sukses atau menghapus antrean.
6. Setelah API dan worker tidak menulis, buat backup PostgreSQL dan seluruh storage yang relevan, termasuk private build root. Backup existing yang menganggap API sebagai satu-satunya penulis harus diperbarui.
7. Simpan backup di lokasi berizin terbatas. Verifikasi dump dengan `pg_restore -l`, arsip dapat dibaca, manifest/checksum, dan ukuran tidak nol. Verifikasi restore sesungguhnya pada DB uji terisolasi bila belum ada bukti restore relevan; jangan restore ke production untuk menguji backup.
8. Simpan Compose/override/env sebelum perubahan, image ID/digest lama, UID/mount, serta state rilis. Jangan menyimpan salinan secret di Git.
9. Jalankan hanya migrasi pending yang ditinjau memakai `prisma migrate deploy`. Jangan membuat migrasi di server. Worker berhenti selama perubahan schema yang dapat memengaruhinya.
10. Jalankan sinkronisasi navigasi tepat satu kali sesuai pemilik yang ditetapkan tahap 3. Pertahankan transaksi dan SHA sumber rilis.
11. Aktifkan API yang kompatibel lalu tepat satu worker. Pertahankan pencegahan enqueue sampai API/worker/storage/signing lolos verifikasi awal, kemudian aktifkan frontend dan penerimaan job sesuai kontrak aplikasi.
12. Jika migrasi berhasil tetapi aplikasi gagal, rollback aplikasi hanya ke image yang kompatibel dengan schema sekarang. Jangan otomatis menjalankan down migration atau restore DB yang membuang transaksi baru.
13. Jangan recreate `postgres`, container aplikasi lain, atau network lintas project. Gunakan operasi service terarah dengan project/config yang telah diverifikasi.
14. Jalur sukses dan jalur gagal harus sama-sama menyimpan state yang jujur. Jika rollback gagal, laporkan gagal dan lokasi recovery; jangan mencetak klaim aplikasi lama pulih tanpa healthcheck.
15. Periksa idempotency deploy existing: penanda backend sudah diverifikasi tidak boleh membuat provisioning/recovery builder terlewati. Pisahkan kondisi selesai per komponen dan keseluruhan rilis.

Hasil wajib: deployment menjaga writer, backup konsisten, mount/secret tidak berubah diam-diam, dan worker/API tidak berjalan pada kombinasi schema yang tidak kompatibel.

## 12. Tahap 7 — Pengujian sebelum menyentuh production

Jalankan pemeriksaan terkecil yang membuktikan perubahan. Jangan membuat build image/APK berulang untuk setiap audit.

1. Parse YAML workflow dan Compose; periksa kondisi job, output digest, context Dockerfile, secret/mount, dan identitas project. Parser harus memahami key workflow `on` dengan benar.
2. Periksa sintaks shell dengan Bash pada lingkungan yang tersedia dan aman. Jangan mengeksekusi script deployment untuk sekadar memeriksa sintaks.
3. Jalankan targeted test worker, snapshot, signing/toolchain, school-app-builds, konfigurasi deployment, dan navigasi yang terdampak.
4. Dari folder `Backend`, contoh perintah awal: `npx.cmd jest --runInBand --runTestsByPath src/mobile-build/deployment-config.spec.ts src/mobile-build/mobile-build-worker.service.spec.ts src/administrator/school-app-builds/school-app-builds.service.spec.ts test/seeds/navigation-deploy-workflow.spec.ts`. Verifikasi path dan konfigurasi Jest aktual; tambah suite terkait hanya sesuai perubahan.
5. Jalankan typecheck tanpa emit bila kode TypeScript berubah. Hindari `lint --fix` yang mengubah file di luar cakupan.
6. Dengan fixture atau DB PostgreSQL uji terisolasi, buktikan dua worker tidak memproses bersamaan, shutdown menghentikan descendant, dan recovery tidak merebut job milik worker hidup.
7. Buktikan snapshot berubah ditolak sebelum compile, signer salah ditolak, API tanpa password signing tetap bisa enqueue dengan metadata valid, serta download lintas sekolah ditolak.
8. Buktikan deployment menolak kapasitas kurang, mount berubah, image salah, builder wajib gagal, serta konfigurasi secret tidak lengkap sebelum perubahan production.
9. Buktikan kebijakan job aktif dan pencegahan race enqueue/claim. Query antrean tunggal saja bukan bukti koordinasi aman.
10. Buktikan kegagalan aktivasi API/builder/frontend menjalankan rollback yang sesuai; volume dan antrean tidak dihapus, image rollback tidak hilang, dan error rollback dilaporkan.
11. Buktikan runtime image menyediakan migration/navigasi/worker entry point setelah pruning dependency. Test string Dockerfile saja tidak cukup untuk membuktikan file dapat dieksekusi.
12. Jangan arahkan test ke DB pelanggan, membuat akun pelanggan, atau enqueue build ke sekolah pelanggan.

Hasil wajib: catatan perintah, exit code, dan ringkasan hasil aktual. Bedakan simulasi toolchain, pemeriksaan statis, image runtime, dan kompilasi APK nyata.

## 13. Tahap 8 — Review sebelum build final

Lakukan tiga review tanpa menjalankan image build/APK pada tiap review:

1. **Alur lengkap:** cocokkan UI → enqueue → snapshot → worker → APK → log/download, serta CI → image → deployment → metadata rollback.
2. **Kegagalan dan data:** cek disk kurang, race job aktif, SIGTERM, lock, secret/signature salah, mount berubah, migration gagal, backup gagal, serta rollback parsial.
3. **Operator baru:** ikuti runbook dari awal; pastikan seluruh path, service, variable, command, syarat lanjut, dan hasil yang diharapkan jelas tanpa menebak.

Catat temuan lalu perbaiki dan ulangi pemeriksaan yang terdampak. Review 3/3 tidak boleh dianggap bukti bahwa APK atau deployment telah berjalan.

## 14. Tahap 9 — Build final dan rollout terotorisasi

Prasyarat: kode dan review selesai, kapasitas memenuhi, signer/storage tersedia, backup/recovery siap, akses lingkungan uji tersedia, dan otorisasi rollout pada sesi pelaksanaan jelas.

1. Pilih commit rilis yang hanya berisi perubahan yang ditinjau. Jangan commit/push seluruh working tree pengguna secara otomatis. Push `master` dapat memicu deploy, sehingga perlakukan push sebagai tindakan deployment sesuai workflow aktual.
2. Jalankan satu tahap build final di CI/lingkungan nonlokal terotorisasi untuk image backend dan builder; frontend hanya bila dibutuhkan kontrak rilis existing atau ada perubahan yang memengaruhinya.
3. Catat semua invocation aktual dan percobaan gagal. Jika harus retry, jelaskan sebab dan target yang diulang; jangan menyebut beberapa percobaan sebagai satu invocation.
4. Rekam digest, revision, ukuran image terpasang, dan bukti entry point. Keberhasilan push image belum membuktikan worker berfungsi.
5. Bila environment uji terisolasi tersedia, jalankan API/worker dengan DB, storage, dan signing uji yang terpisah sebelum rollout. Jangan membiarkan data uji masuk storage/customer production.
6. Jalankan preflight ulang dan backup sesuai tahap 6. Bandingkan mount dan nilai environment kritis tanpa mencetak secret.
7. Deploy service Selanga secara terarah; pastikan DB/container aplikasi lain tidak berubah dan hanya satu worker mendapat lock global.
8. Melalui alur aplikasi sebenarnya, jalankan satu job sekolah uji yang disetujui. Jangan mengubah identitas/signing sekolah pelanggan untuk smoke test.
9. Verifikasi status `COMPLETED`, packageName, versionName, versionCode, app label, fingerprint signer, checksum, log privat, dan download terotorisasi. Buktikan job diproses oleh container builder, bukan proses manual lain.
10. Recreate builder menggunakan image dan volume yang sama setelah job selesai. Pastikan checksum APK/log tetap dapat dibaca API; langkah ini tidak membutuhkan compile APK ulang.
11. Periksa respons API/frontend, pemakaian RAM/CPU/disk, restart count builder, kesehatan database, dan layanan lain pada host.
12. Jika gagal, jalankan rollback sesuai tahap 10. Jangan mengulang build APK tanpa menganalisis penyebab.

Hasil wajib: evidence image/container/APK nyata dan verifikasi data persisten. Jika kapasitas/akses/signing belum tersedia, laporkan `PARTIAL` dengan blocker konkret, bukan `DONE`.

## 15. Tahap 10 — Runbook rollback dan operasi harian

1. Hentikan penerimaan job baru melalui mekanisme yang diimplementasikan dan terdokumentasi.
2. Untuk job aktif, ikuti kebijakan menunggu; interupsi hanya sesuai otorisasi operator. Stop builder dengan SIGTERM dan tunggu descendant/koneksi lock berhenti.
3. Kembalikan image/config aplikasi yang kompatibel dengan schema saat itu, menggunakan metadata rilis sebelumnya. Jangan restore seluruh `.env` lama secara buta jika menghapus konfigurasi/secret baru yang diperlukan komponen lain.
4. Pada provisioning pertama, keadaan rollback builder adalah tidak ada builder. Hentikan builder baru dan pulihkan konfigurasi API/frontend sebelumnya; tetap pertahankan volume/data build yang baru dibuat.
5. Pertahankan semua DB, upload, private storage, signing key, log, APK sukses, versionCode reservation, dan antrean. Jangan menurunkan versionCode atau menghapus job untuk membuat dashboard bersih.
6. Rekonsiliasi `INTERRUPTED`/`FAILED` melalui alur aplikasi existing. Jangan mengubah status job ke `COMPLETED` secara manual.
7. Healthcheck aplikasi yang dipulihkan dan pastikan storage tetap dapat dibaca. Catat rollback sukses/gagal beserta bukti.
8. Dokumentasikan operasi start/stop/restart builder, pemeriksaan antrean/lock secara baca saja, disk penuh, permission, dan retensi workspace/cache yang aman.
9. Jelaskan bahwa advisory lock jangan diperiksa dengan mencoba mengambil lock pada production. Gunakan observasi `pg_locks`/koneksi yang sesuai tanpa merebut lock worker.

## 16. Acceptance criteria

- [ ] A01 — Inspeksi SantrenSmart tetap baca saja; tidak ada perubahan layanan/data/secret pada server referensi.
- [ ] A02 — Gap issue 074 digunakan sebagai dasar; tidak ada antrean atau HTTP builder kedua di Selanga.
- [ ] A03 — Context backend/builder benar dan runtime migration/navigasi/worker terbukti tersedia setelah pruning dependency.
- [ ] A04 — Workflow menangani change detection, builder reuse, bootstrap, manual force build, dan failure/skip secara benar.
- [ ] A05 — Image dipilih dengan identitas immutable; metadata menyimpan digest serta revision masing-masing komponen.
- [ ] A06 — Kapasitas OutletPulsa memenuhi anggaran yang terdokumentasi; preflight menolak kapasitas kurang sebelum mutasi berisiko.
- [ ] A07 — Upload publik/PPDB, DB, project/network/port production existing tetap benar; container DB dan layanan lain tidak direcreate oleh rollout ini.
- [ ] A08 — API dan builder menggunakan private storage persisten yang sama; data internal lama diselamatkan sebelum mount/recreate.
- [ ] A09 — Signing secret hanya tersedia pada runtime builder; signer/package sekolah existing tetap kompatibel.
- [ ] A10 — Builder tanpa public port/socket/privileged, memiliki limit resource dan graceful shutdown, serta hanya satu worker memegang lock.
- [ ] A11 — Deployment mencegah race enqueue/claim, melindungi job aktif, dan membuat backup konsisten untuk seluruh penulis.
- [ ] A12 — Migrasi hanya pending yang ditinjau; navigasi dijalankan oleh satu pemilik dengan verifikasi paket/lock/transaksi.
- [ ] A13 — Rollback API/builder/frontend dan provisioning pertama terdokumentasi serta diverifikasi tanpa menghapus data atau menurunkan versionCode.
- [ ] A14 — Targeted test, pemeriksaan workflow/shell, dan review tiga putaran selesai dengan hasil aktual.
- [ ] A15 — Satu sekolah uji menghasilkan APK valid melalui container; log/download terotorisasi dan checksum bertahan setelah recreate.
- [ ] A16 — Tidak ada secret/data pelanggan/APK besar dalam Git atau artifact evidence; perubahan pengguna di luar cakupan tetap terjaga.

## 17. Evidence dan laporan akhir

Pada pelaksanaan, buat satu folder evidence baru di `Docs/Issues/` menggunakan nomor issue yang tersedia saat itu; jangan mengarang nomor atau menimpa evidence 074. Referensikan planning ini dari issue pelaksanaan.

Simpan sedikit file yang jelas:

- `requirement-matrix.md`: pemetaan A01–A16 ke implementasi, bukti, dan status.
- `verification.md`: baseline aman, hasil test, review 1–3, kapasitas, serta batas bukti.
- `rollout.md`: invocation build aktual, digest/revision, urutan rollout, backup terverifikasi, hasil APK/recreate, dan rollback bila terjadi.

Laporan akhir wajib menyebut:

1. Status `DONE` hanya jika acceptance criteria material terpenuhi; selain itu `PARTIAL` beserta tahap yang tertahan.
2. File material yang berubah dan alasan perubahan.
3. Pemeriksaan/test yang benar-benar dijalankan dan hasilnya.
4. Jumlah invocation image/APK aktual, termasuk kegagalan/retry.
5. Hasil container, identitas/checksum APK, persistensi storage, dan kesehatan layanan existing.
6. Kondisi data kedua server, lokasi backup tanpa secret, jalur rollback, serta risiko atau keputusan yang masih terbuka.

Jangan menyatakan production siap hanya karena YAML lolos parse, test mock lulus, image berhasil dipush, atau proses worker terlihat hidup.
