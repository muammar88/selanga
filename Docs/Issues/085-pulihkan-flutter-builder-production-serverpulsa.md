# Issue 085 — Pulihkan build APK Selanga di serverpulsa dengan database dan signer yang benar

Tanggal: 15 Desember 2026.
Status: **PARTIAL/BLOCKED — worker production aktif, sehat, dan tervalidasi;
uji build APK end-to-end diblokir karena pemilik tidak mengizinkan tenant/job
uji**.
Bukti pelaksanaan: [`085-evidence/verification.md`](085-evidence/verification.md).
Prioritas: tinggi, fitur build APK sekolah belum siap digunakan pada host tujuan.
Repository: `D:\PROJECT\Selanga`.
Area: Flutter builder, Docker Compose, database aktif, private storage, signing APK, deployment.
Terkait: Issue 074, 078, 080, 082, 083, dan 084 di `Docs/Issues`.

## 1. Tujuan dan batas pekerjaan

Pulihkan alur Build APK sekolah dari UI/API hingga worker menghasilkan APK release
yang valid, tersimpan privat, dapat diunduh oleh pihak berwenang, dan menggunakan
database serta identitas penandatangan yang sesuai dengan instalasi production.

Yang dimaksud build dalam issue ini adalah **build APK sekolah oleh worker Flutter**.
Build image backend/frontend di CI merupakan proses berbeda. Keberhasilan image
backend/frontend tidak membuktikan fitur Build APK dapat digunakan.

Permintaan saat dokumen dibuat hanya membuat issue. Dokumen ini tidak menjalankan
perbaikan server, pengalihan database, deployment, atau job APK nyata. Jika kemudian
pengguna meminta implementasi, ikuti otorisasi sesi tersebut dan jangan meminta
ulang izin yang sudah jelas. Konfirmasi hanya keputusan material yang belum bisa
ditentukan dari bukti, khususnya database authoritative dan tenant uji yang sah.

## 2. Bukti inspeksi awal dan batas kesimpulan

Berikut hasil pemeriksaan SSH pada 15 Desember 2026. Periksa ulang saat pelaksanaan;
status runtime dapat berubah sejak dokumen ini dibuat.

| Pemeriksaan | Hasil aktual | Makna |
| --- | --- | --- |
| SSH | `ssh -p 2222 serverpulsa@103.55.37.12` berhasil; hostname `ServerPulsa`, user `serverpulsa` | Akses tersedia melalui lingkungan pengguna |
| Direktori instalasi | `/home/serverpulsa/host/selanga` | Gunakan lokasi tujuan, bukan default path host lama |
| Container Selanga | `selanga_backend`, `selanga_frontend`, `selanga_cloudflared` berjalan; `selanga_postgres` healthy | Layanan web/database hidup; belum membuktikan seluruh fitur sehat |
| Builder | `selanga_flutter_builder` tidak ditemukan dalam `docker ps -a` | Tidak ada container dengan nama builder standar, termasuk yang berhenti; verifikasi pula kemungkinan worker dengan nama/lokasi lain |
| Image builder | `muammar88/selanga-flutter-builder:e67f623c823a899d1d54798701918fe12602375e` tersedia | Image ada, tetapi runtime, kompatibilitas, dan signer belum diverifikasi |
| Image aplikasi tersedia | `selanga-backend:issue084-5206e6dddd2fbc2a` dan `selanga-frontend:issue084-5206e6dddd2fbc2a` | Ini hasil daftar image, bukan bukti image tersebut pasti dipakai container aktif |
| Database backend aktif | `selanga_db_restore_training`, dibaca dari nama database pada environment runtime | Nama mengindikasikan hasil latihan restore; belum membuktikan data salah atau database harus diganti |
| Metadata builder | `.selanga-releases/builder-current.env` ada | Catatan release tidak membuktikan worker aktif atau masih sesuai runtime |
| Compose | Docker Compose `v5.6.0`; render gabungan file aktif keluar dengan kode 1 | Penyebab belum diketahui; stderr belum ditampilkan/dianalisis |
| Direktori script | `/home/serverpulsa/host/selanga/scripts` tidak ditemukan | Jangan menganggap preflight tersedia di path tersebut |
| Kapasitas | RAM total 5,8 GiB, tersedia 4,3 GiB; disk kosong 58 GiB; swap 0 | Snapshot awal, bukan jaminan build Gradle cukup memori |

Urutan file Compose dari label container backend saat inspeksi:

```text
/home/serverpulsa/host/selanga/docker-compose.yml
/home/serverpulsa/host/selanga/.selanga-frontend-release.yml
/home/serverpulsa/host/selanga/.selanga-builder-release.yml
/home/serverpulsa/host/selanga/docker-compose.serverpulsa.yml
/home/serverpulsa/host/selanga/docker-compose.training.yml
```

Percobaan render menggunakan daftar file tersebut, tetapi belum merekonstruksi
seluruh environment deployment. Kegagalannya bisa terkait variable wajib, sumber
environment, path, atau konfigurasi; **jangan menetapkan salah satu sebagai root
cause tanpa membaca diagnostik yang telah disanitasi**.

Percobaan SSH awal gagal karena profil sandbox berbeda dari terminal pengguna.
Percobaan melalui lingkungan pengguna dengan pemeriksaan host key berhasil.
Jangan menyimpulkan akses server tidak tersedia hanya dari kegagalan sandbox.
Gunakan mekanisme approval/escalation tool bila diperlukan, bukan menonaktifkan
verifikasi host key atau meminta password/private key dikirim ke chat.

## 3. Alur yang harus ditelusuri

```text
UI Build APK sekolah -> API konfigurasi/enqueue -> database SchoolAppBuild
  -> worker mengambil job dengan lock -> snapshot source + workspace privat
  -> Flutter/Gradle + signer existing -> validasi APK -> status COMPLETED
  -> API unduhan berotorisasi -> APK tenant yang benar
```

Invariant yang wajib dipenuhi:

- Backend dan worker memakai database authoritative yang sama, termasuk host,
  port, database, schema, dan hak akses; bandingkan tanpa mencetak kredensial.
- Hanya worker yang memang ditetapkan untuk database tersebut boleh mengambil
  antreannya. Pertahankan lock/concurrency existing, termasuk selama perpindahan host.
- Backend dan worker mengakses storage build persisten yang sama secara fisik.
  Kesamaan path `/app/private-storage` di dua container saja tidak cukup.
- Signer, alias, fingerprint, application ID, dan versionCode mempertahankan
  kompatibilitas update aplikasi. Jangan membuat keystore pengganti otomatis.
- Worker berjalan non-root sesuai desain (UID 10001), tidak privileged, tidak
  memiliki port publik, dan keystore dipasang read-only.
- Aplikasi lain pada host tetap sehat. Host ini juga menjalankan layanan
  dayahmahyalulum dan outletpulsa; jangan menjalankan operasi Docker global.
- Menyalakan worker dapat langsung mengambil job QUEUED dan menjalankan recovery
  terhadap job RUNNING. Audit antrean sebelum startup.

## 4. Acuan yang harus dibaca sebelum mengubah kode

| Acuan | Tujuan pembacaan |
| --- | --- |
| `Docs/Issues/083-migrasi-selanga-dari-outletpulsa-ke-server-pulsa.md` dan `083-evidence/` | Status migrasi/cutover, authoritative DB, storage, signer, dan kondisi worker host lama |
| `Docs/Issues/084-pastikan-frontend-menggunakan-api-same-origin/` | Status release frontend/API, routing `/api`, dan batas bukti pengujian |
| `docker-compose.yml`, `Flutter_builder/Dockerfile` | Service, toolchain, resource limit, UID, mount, healthcheck |
| `Backend/src/mobile-build/worker.ts`, `mobile-build-worker.service.ts` | Startup, claim, lock, recovery, heartbeat, timeout, status dan shutdown |
| `Backend/src/mobile-build/signing-runtime.ts`, `apk-toolchain.service.ts`, `source-snapshot.service.ts` | Validasi signer, toolchain, source dan hasil APK |
| `Backend/src/mobile-build/workspace-permissions.ts` | Kepemilikan/permission workspace |
| `Frontend/src/service/administrator/schoolAppBuilds.ts` | Endpoint enqueue, status, log, download; telusuri controller/service backend yang dipakai |
| `Frontend/src/modules/Administrator/Daftar_sekolah/components/SchoolAppBuildModal.vue` | UI konfigurasi dan status build existing |
| `Backend/prisma/schema.prisma` | Nama model, enum, constraint, relasi dan field job aktual |
| `scripts/provision-flutter-builder.py` | Provision existing; saat inspeksi source masih memakai root `/home/outletpulsa/selanga` dan menolak service/storage yang sudah ada |
| `scripts/production-preflight.sh`, `scripts/deploy-backend-production.sh`, `scripts/verify-production.sh` | Pemeriksaan dan deployment existing; tinjau asumsi database/path dan efek samping masing-masing |
| `.github/workflows/main.yml` | Target SSH, urutan override, env deployment, image builder, metadata release |

Script verify/deploy tidak otomatis read-only. Baca seluruh script sebelum dipakai.
Jangan menjalankan provision pertama pada konfigurasi existing tanpa menilai
prasyaratnya; extend pemilik konfigurasi yang sudah ada jika diperlukan.

## 5. Langkah pelaksanaan untuk AI

Kerjakan tahap A sampai H berurutan. Tiap tahap harus menghasilkan bukti dan
kesimpulan lulus/gagal. Jika prasyarat gagal, hentikan tindakan yang bergantung
padanya, selesaikan diagnosis yang masih aman, dan laporkan blocker spesifik.

### A. Ambil baseline lokal dan server

1. Baca instruksi repo dan `git status --short`. Workspace sudah berisi perubahan
   Issue 083/084 dan pekerjaan lain. Jangan membuang, menimpa, atau commit massal.
2. Hubungkan SSH ke alamat/port di atas; cocokkan hostname dan direktori instalasi.
3. Catat waktu, container dan health, image ID/digest/revision aktual, label Compose,
   restart policy, network, port, dan resource limit. Jangan dump inspect penuh.
4. Cari worker lain berdasarkan image/command/service yang relevan. Bila bukti
   migrasi menunjukkan host lama masih memiliki worker, verifikasi status dan DB
   tujuannya melalui akses yang sah sebelum memulai worker baru.
5. Rekam CPU, RAM, disk, inode, beban serta baseline health aplikasi lain.
   Default builder lokal membatasi memori 4 GiB; pada host total 5,8 GiB ini perlu
   dinilai bersama penggunaan layanan lain. Jangan menambah swap atau mengubah
   limit secara otomatis hanya agar pemeriksaan lulus.

**Lulus A:** identitas, runtime aktual, kandidat worker lain, dan baseline diketahui.

### B. Tetapkan database authoritative dan status migrasi

1. Baca hasil pelaksanaan Issue 083/084, bukan hanya status di judul dokumen.
   Cocokkan dengan trafik/routing dan runtime yang benar-benar aktif.
2. Baca metadata koneksi backend secara privat. Catat hanya host/port/database/schema
   nonrahasia atau hasil kecocokan, tanpa user/password/connection string lengkap.
3. Periksa read-only riwayat migrasi, tenant yang relevan, ringkasan jumlah data,
   timestamp aktivitas, dan antrean job pada database aktif. Gunakan schema aktual
   untuk menyusun query; jangan mengarang field atau mencetak data pribadi tenant.
4. Tentukan apakah `selanga_db_restore_training` masih database latihan, sudah
   menjadi database operasional yang disepakati, atau statusnya belum jelas.
   Nama database bukan dasar untuk melakukan rename, restore, atau switch.
5. Jika bukti belum menentukan database authoritative, minta satu keputusan
   spesifik kepada pemilik. Sertakan pilihan dan dampak pada data. Jangan mulai worker.
6. Jika ternyata cutover database belum selesai, koordinasikan penyelesaiannya
   melalui Issue 083. Jangan memasukkan migrasi data besar sebagai efek samping
   perbaikan builder. Identifikasi tulisan baru sebelum rencana rollback data.

**Lulus B:** database target terbukti/disepakati, status host lama jelas, dan tidak
ada risiko worker memproses antrean database latihan atau salinan stale.

### C. Temukan penyebab render Compose gagal

1. Ambil project name, working directory, dan urutan file Compose dari label
   container aktif; cocokkan backend dan frontend. Pertahankan urutan override.
2. Pastikan file ada dan identifikasi sumber variable dari proses deployment yang
   sah: env file, override, atau environment proses. `env_file` service dan variable
   interpolasi Compose memiliki fungsi berbeda; jangan menganggap keduanya sama.
3. Jalankan render dari konteks yang benar. Tangkap stderr secara privat dan tulis
   versi tersanitasi beserta exit code. Jangan menampilkan output `compose config`
   mentah karena dapat berisi seluruh secret.
4. Perbaiki penyebab berdasarkan bukti. Bila variable wajib hilang, gunakan sumber
   existing yang benar; jangan menghapus validasi atau memasang dummy secret.
5. Dari render sukses, laporkan hanya nama service/profile, image, mount,
   resource limit, keberadaan environment wajib, serta hasil kecocokan DB/signer.
6. Identifikasi apakah service builder hilang, dikecualikan oleh profile, sengaja
   belum diaktifkan saat latihan restore, atau tidak dijalankan oleh deployment.
   Bedakan penyebab container tidak ada dari penyebab render diagnostik gagal.

**Lulus C:** render berhasil dan penyebab pasti tercatat; candidate konfigurasi dapat direview.

### D. Siapkan builder sebelum startup

1. Pilih image immutable yang kompatibel dengan backend/schema/source aktif.
   Perbedaan SHA tidak otomatis salah, tetapi kompatibilitas harus dibuktikan;
   jangan mengganti ke `latest` atau rebuild seluruh stack tanpa kebutuhan.
2. Cocokkan metadata signer backend, builder, sertifikat keystore, serta APK
   production lama jika tersedia. Catat fingerprint dan hasil cocok/tidak cocok,
   bukan password atau isi keystore. Jika berbeda, hentikan aktivasi dan telusuri.
3. Pastikan DB builder sesuai hasil tahap B, bukan default `selanga_db` secara diam-diam.
4. Petakan mount storage backend dan builder ke volume/bind source fisik yang sama.
   Verifikasi ownership dan akses UID 10001 dengan pemeriksaan minimum terarah;
   jangan memakai `chmod -R 777` atau mengubah seluruh direktori aplikasi.
5. Pastikan snapshot Mobile, Java/Flutter/Android SDK/NDK, cache dan workspace
   sesuai kebutuhan source. Pemeriksaan toolchain harus terisolasi dari entrypoint
   worker agar tidak mengambil antrean secara tidak sengaja.
6. Inventaris jumlah dan status job QUEUED/RUNNING; telusuri recovery/timeout
   existing. Jangan mengubah status SQL massal atau menghapus antrean agar terlihat sehat.
7. Tentukan perlakuan job existing sebelum startup: diproses sesuai permintaan sah
   atau ditangani melalui alur aplikasi yang ada. Jangan membuat mekanisme antrean kedua.

**Lulus D:** image, DB, signer, storage, permission, toolchain, kapasitas dan antrean siap.

### E. Terapkan perbaikan minimum dan aktifkan worker

1. Simpan backup privat konfigurasi yang akan diubah, daftar image immutable,
   metadata release, dan snapshot status job. Gunakan backup database yang sesuai
   bila rencana menyentuh schema/data; jangan membuat migrasi schema tanpa kebutuhan.
2. Tuliskan command rollout dan rollback konkret berdasarkan hasil inventaris.
   Pastikan tidak ada deployment lain yang bersamaan; gunakan lock existing.
3. Perbaiki layer yang memiliki masalah: konfigurasi Compose/deploy untuk masalah
   provisioning, atau kode worker hanya jika bukti menunjukkan bug worker.
4. Terapkan hanya service yang perlu. Jangan menjalankan `docker compose down`,
   `down -v`, prune global, reset database, seed dummy, atau restart seluruh host.
5. Mulai builder dengan project dan seluruh override yang benar. Jika hanya builder
   berubah dan dependensi sehat, jangan recreate backend/PostgreSQL tanpa alasan.
6. Tunggu healthcheck dan koneksi database berhasil; periksa UID, proses worker,
   restart count, OOM flag, lock, dan log tersanitasi. Container Up saja belum lulus.
7. Cocokkan container/image aktual dengan metadata builder release. Jangan menulis
   metadata sukses sebelum runtime yang dimaksud benar-benar tervalidasi.

**Lulus E:** worker sehat, mengambil lock sesuai desain, dan layanan existing tetap sehat.

### F. Buktikan satu build APK end-to-end

1. Gunakan tenant dan akun uji yang sah dalam scope implementasi. Jika belum ada
   pilihan aman, tentukan bersama pemilik; jangan memilih sekolah production secara acak.
2. Periksa application ID, versi/build number berikutnya, logo/warna, API URL dan
   signer dari konfigurasi tenant. Pertahankan mekanisme versionCode existing.
3. Submit satu job melalui UI/API resmi; catat job ID dan waktu. Jangan INSERT
   langsung ke database untuk melewati validasi, auth, atau isolasi tenant.
4. Pantau QUEUED -> RUNNING -> COMPLETED, fase, heartbeat, durasi, log, RAM/CPU/disk,
   dan kesehatan layanan lain. Jangan submit ulang saat status respons belum jelas.
5. Jika gagal, simpan kode/pesan tersanitasi dan akar masalah. Perbaiki penyebab,
   lalu retry melalui mekanisme existing; jangan mengubah status menjadi COMPLETED.
6. Unduh APK melalui endpoint resmi. Verifikasi ukuran, checksum, package ID,
   versionCode/versionName dan sertifikat dengan tool Android yang tersedia.
7. Verifikasi API URL tenant sesuai kontrak same-origin `/api` dan lakukan smoke
   test pada perangkat/emulator yang tersedia: install/update, startup, login dan
   request API tenant. Jika perangkat/akun belum tersedia, laporkan tes tersebut
   sebagai belum dilakukan, jangan menyatakan kompatibilitas end-to-end penuh.
8. Pastikan akses artefak/log memerlukan otorisasi dan tenant lain tidak mendapat
   akses lintas tenant. Gunakan akun uji yang sah atau regression test terisolasi.

**Lulus F:** APK nyata selesai, signature dan metadata benar, unduhan valid, bukti
fungsi aplikasi tercatat; keterbatasan pengujian disebut eksplisit.

### G. Cegah masalah berulang saat deploy

1. Telusuri apakah pipeline tetap menunjuk host lama, memakai default DB/path lama,
   kehilangan override/environment, atau melewatkan aktivasi builder.
2. Perbaiki script pemiliknya seperlunya. Source lokal preflight saat issue dibuat
   hanya memeriksa runtime builder di dalam kondisi `if docker inspect ...`;
   pastikan container yang tidak ada tidak menghasilkan kesimpulan siap build.
3. Bedakan preflight provisioning pertama dari verifikasi runtime yang wajib punya
   builder: guard yang memblokir bootstrap valid juga salah. Uji kedua jalur jika berubah.
4. Pastikan default `selanga_db` dalam query verifikasi tidak membuat pemeriksaan
   berjalan pada database berbeda dari aplikasi. Resolve target dari konfigurasi
   yang tervalidasi dengan aman, tanpa mencetak secret atau melemahkan validasi.
5. Tambahkan tes terarah untuk bug yang benar-benar diperbaiki. Gunakan suite
   existing deployment-config/signing/worker dan `scripts/test-production-deployment.py`
   sesuai layer perubahan; jangan menulis tes yang hanya meniru detail implementasi.
6. Verifikasi konfigurasi bertahan saat recreate/redeploy terkontrol. Lakukan saat
   tidak ada job aktif; jika belum diotorisasi/dijalankan, catat celah bukti tersebut.

**Lulus G:** konfigurasi sumber dan runtime selaras; deploy berikutnya tidak
menghilangkan builder atau mengubah DB/signer/storage tanpa terdeteksi.

### H. Tutup dengan bukti dan status yang jujur

1. Simpan laporan tersanitasi di `Docs/Issues/085-evidence/verification.md`.
2. Isi: waktu/zona waktu, host, root cause, perubahan file/runtime, image ID,
   database yang dipakai beserta dasar keputusan, mount, signer fingerprint,
   tes dan exit code, job uji, artefak/checksum, hasil health, dan rollback.
3. Bedakan fakta observasi, keputusan pemilik, tes aktual, dan bagian belum diuji.
4. Perbarui status issue. Jangan DONE jika worker hanya Up, job masih QUEUED,
   atau APK belum benar-benar dihasilkan. Gunakan status PARTIAL/BLOCKED dengan
   alasan konkret bila kriteria wajib belum terpenuhi.

## 6. Rollback dan penanganan kegagalan

- Sebelum worker mengambil job, rollback konfigurasi/image hanya untuk service
  yang diubah, gunakan backup privat dan volume existing yang telah diverifikasi.
- Jika job sudah RUNNING, ikuti shutdown/recovery existing dan stop grace period.
  Catat status job dan artefak parsial; jangan menyalakan worker kedua untuk
  mengambil paksa job yang sama atau menghapus lock aktif.
- Jika worker salah DB/signer, hentikan pemrosesan lanjutan secara terkontrol,
  simpan bukti, identifikasi job/artefak terdampak, dan cegah distribusi artefak
  salah melalui mekanisme aplikasi yang tersedia.
- Jangan restore database lama otomatis setelah ada tulisan baru. Rekonsiliasi
  data dan perubahan authoritative DB mengikuti rencana khusus Issue 083.
- Jangan menghapus keystore, private storage, riwayat build, atau backup untuk
  mengembalikan status awal. Rollback image tidak boleh menghapus hasil build sah.
- Setelah rollback, verifikasi web/API/database dan layanan lain kembali pada
  baseline; laporkan fitur build belum siap jika worker harus dihentikan.

## 7. Acceptance criteria

- [x] Penyebab builder tidak tersedia dan render Compose gagal diketahui dari bukti.
- [x] Database authoritative ditentukan; backend dan worker memakai target yang sama.
- [x] Status worker host lama/worker alternatif jelas; tidak ada pemrosesan tak disengaja.
- [x] Compose efektif dapat dirender dengan sumber environment yang benar.
- [x] Image builder kompatibel dan immutable; runtime serta metadata release sesuai.
- [x] Storage bersama, UID/permission, keystore read-only dan fingerprint tervalidasi.
- [x] Worker healthy, koneksi DB/lock berfungsi, restart loop/OOM tidak terjadi.
- [ ] Satu job resmi selesai COMPLETED dan APK release valid berhasil diunduh.
- [ ] Identitas aplikasi, versionCode, signature dan API URL tenant benar.
- [ ] Smoke test aplikasi serta kontrol akses artefak/log memiliki bukti yang jelas.
- [ ] Web/API/PostgreSQL Selanga dan aplikasi lain tetap sehat selama/setelah build.
- [x] Perbaikan permanen diuji pada layer yang relevan dan persistence deploy diverifikasi.
- [x] Evidence tersanitasi, runbook rollback, dan semua keterbatasan terdokumentasi.

## 8. Format laporan akhir AI pelaksana

Laporkan secara ringkas: (1) apakah Build APK sudah bisa digunakan, (2) akar
masalah terbukti, (3) perubahan yang diterapkan, (4) database/image/signer yang
tervalidasi tanpa secret, (5) job uji dan hasil APK, (6) tes serta kesehatan layanan,
(7) lokasi evidence/rollback, dan (8) blocker atau pengujian yang belum dilakukan.
Jangan menyimpulkan fitur siap hanya karena SSH, image build, atau halaman web berhasil.
