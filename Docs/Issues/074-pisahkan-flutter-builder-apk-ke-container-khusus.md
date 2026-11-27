# Issue 074 — Pisahkan Flutter builder APK sekolah ke container khusus

Tanggal 27 November 2026.
Status **PARTIAL** — konfigurasi image/service, integrasi API-worker, pengujian native, dan tiga audit selesai. Review lanjutan memperbaiki permission workspace dan anggaran memori; build image/APK runtime belum dapat dibuktikan pada environment lokal tanpa Docker.
Root kerja `D:\PROJECT\Selanga`.
Terkait issue 073, khusus fitur build APK per sekolah.
Audit implementasi **3/3 selesai**. Build final native Backend/Frontend selesai; build image dan APK **0 invocation**, terblokir sampai lingkungan nonlokal, signing uji, dan PostgreSQL uji terisolasi tersedia.

## 1. Tujuan dan instruksi pelaksana

Sediakan folder `Flutter_builder` di root Selanga dengan konfigurasi image builder dan service container terpisah dari backend HTTP. Gunakan worker Selanga existing untuk mengambil antrean PostgreSQL, membuat APK sekolah, memverifikasi APK, serta menyimpan hasil yang dapat diunduh melalui backend.

1. Baca seluruh issue, instruksi repository yang berlaku, git status, dan kode terkait sebelum mengedit. Pertahankan perubahan pengguna yang sudah ada.
2. Kerjakan sampai seluruh requirement terpenuhi. Jika menemukan bagian dalam cakupan yang belum dikerjakan, langsung kerjakan dan periksa kembali.
3. Jangan terlalu banyak bertanya. Putuskan sendiri pilihan teknis rutin berdasarkan keputusan default dalam issue dan pola repository. Kumpulkan pertanyaan material menjadi satu daftar singkat setelah pekerjaan independen selesai.
4. Pertanyaan diperlukan jika secret belum tersedia, perlu mengganti identitas signing/package produksi, mengubah data nyata, atau mengakses lingkungan eksternal yang belum diotorisasi. Jangan membuat secret produksi atau mengganti signer pelanggan untuk melewati blocker.
5. Wajib melakukan tiga putaran audit setelah implementasi. Setiap temuan harus langsung diperbaiki, kemudian pemeriksaan terdampak dijalankan kembali. Audit harus membuktikan perilaku dan hasil, bukan hanya membaca checklist.
6. Jalankan build dalam satu tahap final setelah audit 1–3 selesai. Jangan menjalankan build pada setiap audit. Rincian penghitungan dan kegagalan ada pada bagian 10.
7. Pengujian lokal harus memakai proses native. Dilarang memakai Docker lokal, termasuk Docker Compose, Docker build/run, Testcontainers, atau database uji container. Konfigurasi container tetap menjadi deliverable. Bukti eksekusi container diperoleh pada lingkungan nonlokal yang telah diotorisasi.
8. Reuse antrean, model database, snapshot, worker, otorisasi download, dan audit log existing. Jangan menambah Redis, broker, endpoint builder publik, framework builder baru, atau salinan worker tanpa kebutuhan konkret.
9. Catat bukti yang belum tersedia secara jujur. Status selesai membutuhkan bukti requirement material. Hindari klaim bahwa konfigurasi container telah berjalan hanya karena YAML dapat dibaca.

## 2. Temuan yang menjadi dasar issue

Temuan berikut berasal dari pembacaan repository saat issue dibuat. Periksa ulang kode saat implementasi karena pekerjaan issue 073 masih dapat berubah.

| Temuan | Lokasi | Dampak yang perlu ditangani |
| --- | --- | --- |
| Compose belum menyediakan service builder. | `docker-compose.yml` | Worker tidak ikut tersedia melalui deployment Compose existing. |
| Image backend berisi Node dan proses HTTP, tanpa instalasi toolchain Android/Flutter. | `Backend/Dockerfile` | Image tersebut belum cukup untuk menjalankan build APK. |
| Entry point worker sudah tersedia sebagai proses mandiri. | `Backend/src/mobile-build/worker.ts`, script `start:mobile-build-worker` | Bisa dijalankan di container khusus tanpa membuat service builder kedua. |
| API membuat snapshot dari `MOBILE_SOURCE_ROOT`, default `../Mobile`. Image backend menyalin folder Backend saja. | `source-snapshot.service.ts`, `Backend/Dockerfile` | Ketersediaan source Mobile di container API belum disiapkan. Menaruh template hanya di builder tidak memenuhi alur enqueue existing. |
| Snapshot, aset, workspace, APK, dan log memakai filesystem di bawah `PRIVATE_STORAGE_ROOT`. Compose baru memasang volume private upload PPDB. | Worker, service school-app-builds, Compose | API dan builder dapat melihat filesystem berbeda. Restart/recreate container juga dapat menghilangkan hasil jika data hanya tersimpan di layer container. |
| `assertSigningReady()` pada API mensyaratkan path keystore dan password signing. | `Backend/src/administrator/school-app-builds/school-app-builds.service.ts` | Pemisahan container masih terikat pada konfigurasi secret worker di backend HTTP. |
| Snapshot mencatat manifest hash, sedangkan `copyToWorkspace()` belum membandingkan konten yang disalin dengan hash job. | `source-snapshot.service.ts`, `mobile-build-worker.service.ts` | Integritas source lintas filesystem perlu diverifikasi sebelum kompilasi. |
| Default environment masih menjelaskan worker native. | `Backend/.env.example` | Operator belum mendapat petunjuk path, storage, toolchain, dan signing untuk dua container. |

Referensi SantrenSmart berada di `D:\PROJECT\NODEJS\santrensmart\apps\Flutter_builder`. Folder tersebut memiliki Dockerfile sendiri dengan Node, Flutter SDK, Android SDK, Java, serta cache Gradle. Pelajari sebagai referensi pemisahan lingkungan. Cocokkan versi toolchain dengan Mobile Selanga sebelum menentukan versi image.

## 3. Arsitektur akhir dan keputusan default

```text
Administrator -> Backend HTTP -> SchoolAppBuild QUEUED di PostgreSQL
                       |
                       +-> snapshot source dan aset pada storage privat bersama

Flutter_builder -> PostgreSQL -> claim job dengan lock existing
       |
       +-> baca snapshot -> workspace -> Flutter release -> verifikasi APK
       +-> simpan APK/log pada storage privat bersama -> update status database

Administrator -> Backend HTTP terotorisasi -> baca status, log, unduh APK
```

- Folder `Flutter_builder` menyimpan Dockerfile, ignore file sesuai konteks build, contoh konfigurasi, dan petunjuk operasional yang diperlukan. Kode worker tetap dimiliki `Backend/src/mobile-build`.
- Gunakan nama service Compose `flutter_builder` dan satu instance aktif. Worker existing memakai advisory lock global `selanga-apk-builder-v1` dan antrean PostgreSQL.
- Builder menjalankan entry point worker saja. Backend HTTP menjalankan entry point API. Builder tidak membutuhkan port HTTP publik.
- Default deployment memakai satu host Compose dengan volume privat persisten bersama untuk API dan builder. Deployment multi-host atau object storage berada di luar cakupan issue ini.
- Gunakan `PRIVATE_STORAGE_ROOT=/app/private-storage` konsisten pada kedua container. Pertahankan volume dan path PPDB existing.
- Sediakan source Mobile yang sesuai rilis pada API, misalnya `/app/Mobile` read-only, dan set `MOBILE_SOURCE_ROOT=/app/Mobile`. API existing adalah pembuat snapshot ketika enqueue.
- Keystore dan password signing hanya tersedia bagi builder saat runtime. API menerima identitas signing dan fingerprint publik yang diperlukan untuk mengunci identitas job.
- Gunakan versi Node, Flutter/Dart, Java, Android SDK/build-tools/NDK yang kompatibel dengan project Selanga dan pin versi. Jangan menggunakan tag `latest` untuk toolchain.

## 4. Langkah 1 — Telusuri alur dan petakan kebutuhan

1. Baca `docker-compose.yml`, `Backend/Dockerfile`, ignore file, `Backend/package.json`, konfigurasi build Nest, dan environment contoh.
2. Baca `worker.ts`, `mobile-build-worker.service.ts`, `apk-toolchain.service.ts`, `source-snapshot.service.ts`, serta seluruh service/controller/DTO school-app-builds.
3. Telusuri dari tombol build di `SchoolAppBuildModal.vue`, enqueue API, pembuatan snapshot, claim worker, publikasi, sampai download log dan APK.
4. Baca `Mobile/pubspec.yaml`, lockfile, `.metadata`, konfigurasi plugin Android, wrapper Gradle, dan build Gradle aplikasi. Tentukan toolchain kompatibel berdasarkan file tersebut serta versi SDK yang digunakan project.
5. Catat pemilik setiap path dan secret, perintah entry point hasil kompilasi, serta perubahan minimum yang diperlukan. Periksa output path Nest dari konfigurasi, jangan mengasumsikan struktur `dist`.
6. Buat matriks requirement dengan kolom requirement, file, implementasi, bukti, dan status. Gunakan ID langkah/acceptance criteria issue ini untuk referensi.

Hasil langkah ini harus menunjukkan siapa membuat snapshot, siapa membaca source, siapa menyimpan APK, dan bagaimana API membaca APK yang dibuat container lain.

## 5. Langkah 2 — Pisahkan konfigurasi API dan builder

1. Pisahkan validasi konfigurasi enqueue dari validasi secret signing worker. API tidak lagi mensyaratkan password/path keystore untuk menerima job.
2. Tetap wajibkan identitas signer, fingerprint publik yang valid, API origin, konfigurasi sekolah, serta invariant versionCode/package existing. Sesuaikan nama/pesan readiness agar tidak mengklaim toolchain worker sehat hanya dari metadata API.
3. Pertahankan validasi file keystore, alias, dan password pada builder sebelum kompilasi. Secret yang hilang menghasilkan kegagalan aman dengan pesan operator yang jelas.
4. Saat worker mendapat job, pastikan konfigurasi signer yang dipakai cocok dengan identitas/fingerprint snapshot. APK akhir tetap wajib lolos verifikasi certificate fingerprint dan identitas aplikasi existing.
5. Audit penggunaan readiness di response API dan UI. Sesuaikan pemanggil agar perubahan konfigurasi tidak membuat tombol build terkunci selamanya atau menampilkan klaim kesiapan yang keliru.
6. Pertahankan idempotency request, versionCode monoton, pembatasan akses administrator, dan kontrak API yang masih relevan. Jangan mengganti identitas aplikasi sekolah existing.
7. Jangan meneruskan JWT secret API, credential PPDB, atau seluruh environment backend ke builder. Daftar environment builder harus eksplisit dan sesuai kebutuhan nyata.

Hasil langkah ini dibuktikan dengan enqueue pada API yang tidak memiliki secret signing dan penolakan aman oleh worker saat secret worker tidak lengkap.

## 6. Langkah 3 — Siapkan storage dan integritas source lintas container

1. Petakan subdirektori existing di bawah private root berikut.

| Subdirektori | Penulis utama | Pembaca |
| --- | --- | --- |
| `school-app-config-assets` | API | API dan builder |
| `app-build-sources` | API | Builder, serta cleanup API existing |
| `app-build-workspaces` | Builder | Builder |
| `school-app-build-artifacts` | Builder | API dan builder |
| `school-app-build-logs` | Builder | API dan builder |

2. Pasang volume privat persisten bersama pada kedua service dengan path konsisten. Pastikan UID/GID dan permission memungkinkan akses yang diperlukan setelah restart/recreate.
3. Sediakan source Mobile pada API melalui image atau mount read-only yang deterministik. Dokumentasikan pilihan dan context build. Pastikan deployment existing tetap dapat membangun image API dengan perubahan konteks yang dipilih.
4. Snapshot harus dibuat dari source rilis yang dimaksud, bukan source yang berubah di tengah job. Pertahankan snapshot per job dan manifest yang deterministik.
5. Sebelum memanggil Flutter, hitung manifest source snapshot/workspace dan cocokkan dengan `sourceManifestHash` pada job. Hash harus dihitung dengan format deterministik yang sama dengan pembuat snapshot, termasuk urutan file dan perlakuan file manifest itu sendiri.
6. Jika source hilang atau hash berbeda, hentikan job sebelum kompilasi, simpan status/pesan aman, dan hindari publikasi APK. Tambahkan regresi spesifik untuk snapshot yang berubah.
7. Pertahankan pengecualian `.env`, signing key, `local.properties`, `key.properties`, build output, dan cache dari snapshot. Jaga path containment dan penanganan symlink existing.
8. Periksa data private build existing sebelum mengubah lokasi deployment. Jika sudah ada, sediakan langkah salin, verifikasi jumlah/checksum, permission, dan rollback tanpa menghapus data sumber.
9. Pastikan storage build tidak berada pada direktori public/static, dan endpoint download tetap memvalidasi hak akses. Log tidak boleh membocorkan password, key, atau connection string.

## 7. Langkah 4 — Buat image dan service Flutter_builder

1. Buat `Flutter_builder/Dockerfile` dengan context yang dapat membaca dependency backend, source worker, Prisma schema/config, dan file lain yang benar-benar diperlukan. Dokumentasikan perintah build dengan context yang tepat.
2. Install Node yang kompatibel, Java, Flutter/Dart, Android command-line tools, platform SDK, build-tools, NDK bila diminta project, dan dependency native yang diperlukan `sharp` serta Prisma. Pastikan runtime Linux image cocok dengan dependency native hasil instalasi.
3. Gunakan lockfile dan `npm ci`. Generate Prisma Client saat membuat image, lalu kompilasi entry point worker sebagai bagian build image. Proses runtime tidak menjalankan reset/seed/migrate otomatis.
4. Pin versi toolchain. Untuk unduhan toolchain, gunakan sumber resmi dan verifikasi checksum jika disediakan. Terima lisensi SDK pada proses provisioning image.
5. Tetapkan `FLUTTER_BIN`, `ANDROID_HOME`/`ANDROID_SDK_ROOT`, `JAVA_HOME`, `GRADLE_USER_HOME`, dan `PUB_CACHE` sesuai layout image. Pastikan aapt serta apksigner dapat ditemukan oleh `inspectApk()`.
6. Siapkan writable SDK/cache bila Flutter memerlukannya, permission executable `android/gradlew`, dan path SDK lokal untuk workspace Linux. File Windows `local.properties` tetap dikecualikan dari snapshot.
7. Gunakan ignore file sesuai context aktual. Kecualikan `.git`, node_modules host, dist host, `.env`, private storage, outputs, keystore, dan file deployment besar. Jangan memasukkan secret melalui COPY, ARG, atau layer image.
8. Pisahkan cache Gradle/Pub dari hasil APK. Cache persisten tidak boleh menyebabkan workspace atau identitas sekolah bocor ke job lain. Tidak perlu menjalankan build APK untuk prewarm image.
9. Gunakan init process atau pola entry point yang meneruskan SIGTERM ke worker. Sesuaikan grace period Compose agar penghentian proses Flutter/Gradle dapat selesai sebelum container dipaksa berhenti.
10. Atur user/permission serta resource CPU/memory/PID builder secara eksplisit dan kompatibel dengan Compose target. Jangan memakai privileged mode atau mount Docker socket.
11. Tambahkan service `flutter_builder`, dependency PostgreSQL sehat, restart policy yang sesuai perilaku lock worker, environment eksplisit, volume privat, cache, serta keystore read-only saat runtime. Hindari restart loop tak terbatas karena instance kedua gagal memperoleh lock.
12. Sesuaikan service API hanya untuk kebutuhan source Mobile, shared private root, dan metadata publik signing. Pertahankan konfigurasi layanan aplikasi lain.
13. Pastikan backend HTTP tidak memulai loop builder. Provider yang tersedia untuk API tidak berarti worker boleh dipanggil otomatis saat API bootstrap.

Hasil langkah ini berupa konfigurasi lengkap yang siap dibangun di lingkungan nonlokal terotorisasi, disertai entry point dan kontrak volume/environment yang dapat diperiksa tanpa tebakan.

## 8. Langkah 5 — Pengujian terarah sebelum audit

1. Jalankan test existing terkait toolchain, worker, snapshot, dan school-app-builds. Tambahkan test hanya untuk regresi spesifik yang belum tertangkap.
2. Buktikan API dapat enqueue dengan metadata signing publik tanpa password keystore. Buktikan invalid metadata tetap ditolak dan payload response tidak memuat secret.
3. Buktikan snapshot valid dapat dipakai, source hilang/hash berubah gagal sebelum kompilasi, serta aset sekolah A tidak dipakai untuk sekolah B.
4. Gunakan proses native dengan PostgreSQL uji terisolasi untuk menguji antrean dan advisory lock. Jangan mengarahkan tes ke database pelanggan atau menjalankan resetdb pada database pengguna.
5. Jalankan API dan worker sebagai dua proses native dengan private root uji bersama. Simulasikan toolchain untuk membuktikan enqueue, log/status, atomic publish, dan download terotorisasi. Tandai bukti ini sebagai simulasi toolchain.
6. Buktikan dua worker tidak menjalankan job paralel yang melanggar lock global, shutdown menghentikan descendant, dan recovery RUNNING tidak mengambil alih job worker yang masih memegang lock. Reuse regresi existing yang relevan.
7. Periksa konfigurasi Dockerfile/Compose secara statis dengan parser/library yang tersedia. Periksa context, COPY, variable interpolation, mounts, path, dan command. Pemeriksaan ini tidak membuktikan image sudah berjalan.
8. Gunakan type-check tanpa emit dan targeted tests selama implementasi. Hindari perintah lint yang mengubah seluruh repository.

## 9. Tiga putaran audit wajib

Lakukan setelah langkah 1–5 selesai. Pada setiap putaran, cocokkan kembali seluruh requirement dengan diff dan bukti. Jika masih ada yang belum dikerjakan, langsung kerjakan. Pemeriksaan terdampak wajib diulang setelah perbaikan. Build tetap menunggu tahap final.

| Putaran | Fokus dan bukti minimum |
| --- | --- |
| Audit 1 | Kelengkapan arsitektur dari UI sampai download, service builder, source di API, shared storage, environment, serta kecocokan entry point. Isi setiap baris matriks requirement. |
| Audit 2 | Kegagalan dan keamanan, secret hanya di worker, snapshot berubah, signer salah, lock hilang, worker restart, permission, storage hilang, dan akses APK/log. Jalankan ulang regresi terdampak. |
| Audit 3 | Review sebagai operator baru, ikuti petunjuk dari awal, periksa versi toolchain, context build, UID/GID, cache, graceful stop, data existing, rollback, dan status bukti. Cari requirement yang terlewat dan langsung selesaikan. |

Catat temuan, file yang diperbaiki, perintah verifikasi, hasil, dan bagian yang belum terbukti untuk setiap putaran. Jangan menyalin hasil putaran sebelumnya sebagai bukti putaran berikutnya.

## 10. Satu tahap build final

1. Mulai hanya setelah implementasi dan audit 1–3 tuntas. Susun daftar target yang memang berubah agar tidak membangun komponen yang tidak terdampak.
2. Build image builder sekali pada lingkungan nonlokal yang sudah diotorisasi. Build image API sekali jika Dockerfile/context atau kode runtime API berubah. Kompilasi backend yang sudah dilakukan dalam build image tidak perlu diulang sebagai build native tambahan.
3. Frontend hanya dibangun jika ada perubahan frontend. Hindari menjalankan build native yang menduplikasi build komponen yang sama pada image.
4. Gunakan satu job APK uji melalui alur aplikasi yang sebenarnya. Buktikan job diproses oleh container builder, lalu verifikasi packageName, versionName, versionCode, label, signature, checksum, status COMPLETED, log, dan download melalui API. Gunakan sekolah uji dan signing uji yang terisolasi.
5. Untuk sekolah lain, retry, shutdown, dan kenaikan versi gunakan pengujian metadata/simulasi targeted sebelum final. Issue ini tidak mewajibkan tiga kompilasi APK A/B/update tambahan dari issue 073.
6. Setelah APK selesai, recreate container dengan volume yang sama dan pastikan API masih dapat membaca log serta mengunduh file dengan checksum identik. Langkah ini tidak membutuhkan build APK ulang.
7. Jangan melakukan build pada tiga audit. Catat satu tahap final yang memuat target, perintah, durasi, exit code, dan hasil setiap target.
8. Jika build gagal, perbaiki penyebab dan catat target gagal serta percobaan aktual. Jangan mengulang seluruh target otomatis atau menyebut percobaan ulang sebagai satu invocation. Kebutuhan percobaan ulang di luar instruksi build sekali harus dilaporkan untuk keputusan pengguna.
9. Jika lingkungan nonlokal, signing uji, atau akses yang diperlukan belum tersedia, selesaikan konfigurasi dan pengujian native terlebih dahulu. Laporkan blocker spesifik dan status PARTIAL. Jangan mengganti bukti runtime container dengan klaim sukses atau menjalankan Docker lokal.

## 11. Dokumentasi operasional dan rollback

1. Tulis petunjuk ringkas di folder `Flutter_builder` tentang peran API/builder, versi toolchain, build context, entry point, environment per service, mounts, UID/GID, resource, dan lokasi log/artifact.
2. Berikan contoh environment dengan placeholder. Bedakan metadata publik untuk API dan secret signing untuk builder. Jelaskan cara memasang keystore runtime read-only tanpa menulis nilainya ke repository.
3. Jelaskan cara start/stop/restart builder, memeriksa antrean dan lock, menangani job INTERRUPTED/FAILED melalui alur existing, serta mengecek disk penuh dan permission.
4. Jelaskan urutan rollout berupa backup data private build existing, provision volume/source, konfigurasi kedua service, deploy image kompatibel, start satu worker, lalu smoke test sekolah uji. Deploy tetap mengikuti otorisasi sesi pelaksanaan.
5. Rollback menghentikan builder baru dan descendant terlebih dahulu, mempertahankan volume serta database, kemudian menjalankan image kompatibel sebelumnya. Jangan menghapus antrean, menurunkan versionCode, atau mengganti signing key untuk rollback.
6. Perbarui environment contoh Backend dan runbook issue 073 hanya pada bagian yang perlu diselaraskan. Catat bahwa bukti APK historis issue 073 tetap mengikuti hasil aktualnya.

## 12. Acceptance criteria

- [ ] Folder `Flutter_builder` menyediakan konfigurasi image dan petunjuk lengkap, menggunakan kode worker Selanga existing.
- [ ] Compose memiliki container builder terpisah, tanpa port publik, tanpa Docker socket, dengan resource dan shutdown policy yang jelas.
- [ ] API tidak menjalankan kompilasi APK atau memerlukan password/path keystore worker untuk enqueue.
- [ ] Source Mobile tersedia pada API dan snapshot per job dapat dibaca builder dengan hash yang diverifikasi sebelum kompilasi.
- [ ] API dan builder menggunakan PostgreSQL yang sama serta private storage persisten yang konsisten.
- [ ] Aset, log, dan APK dapat digunakan lintas proses/container dan bertahan setelah recreate.
- [ ] Signer/package sekolah existing, versionCode, idempotency, audit log, lock global, recovery, dan akses download tetap benar.
- [ ] Signing secret hanya berada pada runtime builder, keystore read-only, dan tidak bocor ke image, snapshot, response, atau log.
- [ ] Targeted tests dan pengujian native relevan lulus. Test Docker lokal tidak dijalankan.
- [ ] Tiga audit selesai, setiap temuan diperbaiki dan diverifikasi, serta matriks requirement terisi.
- [ ] Satu tahap final terlaksana dengan catatan invocation aktual dan bukti container menghasilkan satu APK uji valid.
- [ ] Runbook rollout/rollback dan konfigurasi contoh dapat diikuti operator tanpa menebak path atau secret.

## 13. Bukti dan laporan akhir pelaksana

Simpan bukti secukupnya di `Docs/Issues/074-evidence/` dengan matriks requirement, catatan audit 1–3, hasil test, serta catatan tahap build final. Gabungkan catatan dalam sedikit file jika lebih mudah dipelihara. Jangan menyimpan credential, APK besar, atau salinan output yang tidak diperlukan di Git.

Laporan akhir harus menyebut hasil perubahan, file penting, test yang benar-benar dijalankan, audit 3/3, jumlah invocation build aktual, hasil APK/container, serta blocker atau bukti yang masih kurang. Pilih status DONE hanya jika acceptance criteria material terbukti. Jika belum, tulis PARTIAL dengan kebutuhan konkret yang tersisa.
