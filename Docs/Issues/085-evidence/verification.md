# Issue 085 - Verifikasi pemulihan Flutter builder

Waktu pemeriksaan dan penerapan: 15 Desember 2026, 04:44-06:01 UTC
(11:44-13:01 Asia/Bangkok).

Status akhir sesi: **PARTIAL/BLOCKED - worker production aktif dan sehat; uji
APK end-to-end diblokir karena pemilik tidak mengizinkan tenant/job uji**.

- Diagnosis lokal dan target selesai.
- Perbaikan permanen deployment/preflight/verifikasi sudah diterapkan di source
  dan lulus tes offline.
- Database target `selanga_db_restore_training` ditetapkan pemilik sebagai
  database authoritative tanpa rename/switch.
- Worker `selanga_flutter_builder` sudah diaktifkan, sehat, memegang advisory
  lock, dan lulus recreate terkontrol.
- Tidak ada job APK yang dijalankan karena pemilik tidak mengizinkan tenant/job
  uji.

## 1. Fakta runtime TARGET

Identitas:

- SSH: `serverpulsa@103.55.37.12:2222`, hostname `ServerPulsa`.
- Base instalasi: `/home/serverpulsa/host/selanga`.
- Docker `29.8.2`, Docker Compose `v5.6.0`.
- Zona waktu host: Asia/Jakarta; NTP/status waktu konsisten.

Container Selanga sebelum aktivasi:

| Container | Image | Status | Catatan |
| --- | --- | --- | --- |
| `selanga_postgres` | `postgres@sha256:7e2070cf...` | healthy, restart 0 | volume `selanga_postgres_data` |
| `selanga_backend` | revision `e67f623c...`, ID `sha256:7a8b1b1e...` | running, restart 0 | bind `private-storage`, loopback `127.0.0.1:3001` |
| `selanga_frontend` | revision `e67f623c...`, ID `sha256:1302be92...` | running, restart 0 | mount `httpd-tunnel.conf`, loopback `127.0.0.1:8089` |
| `selanga_cloudflared` | pinned digest `sha256:9b49eed8...` | running, restart 0 | bridge `selanga_default` |
| `selanga_flutter_builder` | - | **tidak ada** | tidak ada container builder lain dengan nama/command worker |

Image builder tersedia secara lokal:

- Reference:
  `muammar88/selanga-flutter-builder:e67f623c823a899d1d54798701918fe12602375e`.
- Image ID:
  `sha256:30b561cb210cba09f7983ad067add26222d838ac1b3af9c8d7b7dbb344c30db6`.
- Revision label: `e67f623c823a899d1d54798701918fe12602375e`.

Kapasitas awal: RAM total 5,8 GiB, tersedia sekitar 4,4 GiB, swap 0;
disk tersedia sekitar 58 GiB; inode tersedia sekitar 10,75 juta; beban
host rendah. Aplikasi lain (`outletpulsa`, `dayahmahyalulum`) tetap running
dengan restart 0.

Container builder sesudah aktivasi dan recreate terkontrol:

- Image ID:
  `sha256:30b561cb210cba09f7983ad067add26222d838ac1b3af9c8d7b7dbb344c30db6`.
- Revision: `e67f623c823a899d1d54798701918fe12602375e`.
- Container ID: `d49ceb4b602d...`.
- Status: running, `healthy`, restart 0, OOM false, UID 10001.
- Resource: 2 CPU, 4 GiB memori, 512 PIDs, `cap_drop: ALL`,
  `no-new-privileges`, tanpa port publik.
- Network: `selanga_default`.
- Mount private storage sama dengan backend dan keystore read-only:
  `/etc/selanga/secrets/selanga-release.jks` ->
  `/run/secrets/selanga_release_keystore` (`rw=false`).
- Volume cache/home baru yang dibuat Compose:
  `selanga_builder_home`, `selanga_gradle_cache`, `selanga_pub_cache`.
- Backend, frontend, PostgreSQL, dan Cloudflare tetap memakai container yang
  sama; tidak direcreate.
- Pemakaian idle worker sekitar 75 MiB RAM; host masih memiliki sekitar
  4,3 GiB RAM tersedia.

## 2. Database dan trafik aktif

Temuan read-only pada PostgreSQL:

- Hanya ada satu database aplikasi:
  `selanga_db_restore_training` (13 MB, owner `postgres`).
- Database `selanga_db` **tidak ada**.
- Database aktif memiliki 74 tabel, 18/18 migration selesai, 9 `Site`, dan
  1 sekolah.
- `SchoolAppBuild`: 6 `FAILED`, **0 `QUEUED` dan 0 `RUNNING`**.
- Tidak ada advisory lock aktif.
- `SchoolAppConfig` sudah terkunci (`identity_locked_at` terisi), dengan
  signer `selanga-release`.
- Ada aktivitas tulis baru: `Logs` terakhir tercatat
  `2026-12-15T04:07:26.322Z`, dan log backend menunjukkan login, refresh,
  serta akses dashboard administrator/sekolah pada sesi tersebut.

DNS publik `selanga.com`, `demo.selanga.com`, dan `api.selanga.com` sekarang
berada di alamat Cloudflare. Probe publik dari workstation:

| Probe | Hasil |
| --- | --- |
| `GET https://selanga.com/` | 200 HTML |
| `GET https://selanga.com/dashboard` | 200 HTML |
| `GET https://selanga.com/api/mobile/<uuid>/profil` | 401 JSON |
| `GET https://api.selanga.com/mobile/<uuid>/profil` | 520 (legacy belum sehat) |

Keputusan pemilik pada 15 Desember 2026:

1. `selanga_db_restore_training` ditetapkan sebagai database operasional
   authoritative **tanpa rename/switch**.
2. Worker/host lama `outletpulsa` sudah dihentikan dan dihapus.
3. Tenant `demo.selanga.com` dan satu job APK uji **tidak diizinkan**.

Atas keputusan tersebut, nilai `DATABASE_URL` pada `docker-compose.yml` utama
target untuk `backEnd` dan `flutter_builder` diarahkan ke connection DB yang
sama dengan backend aktif. Nilai kredensial tidak dicetak. Overlay
`docker-compose.training.yml` dipertahankan agar urutan file pada label
container aktif tidak berubah; script deployment/preflight menyuplai
`DATABASE_URL_TRAINING` dari backend live secara privat.

## 3. Akar masalah yang terbukti

1. **Builder tidak dijalankan di target.** Service masih terdefinisi di Compose
   dan image immutable tersedia, tetapi container `selanga_flutter_builder`
   tidak ada. Tidak ditemukan worker alternatif.
2. **Render Compose gagal saat overlay pelatihan aktif tanpa variabel wajib.**
   `docker-compose.training.yml` mewajibkan `DATABASE_URL_TRAINING` untuk
   `backEnd` dan `flutter_builder`. Tanpa variabel tersebut Compose keluar 1.
   Dengan nilai privat yang diambil dari connection backend live (tanpa
   dicetak), render 5 file aktif maupun 6 file termasuk Cloudflare keluar 0.
3. **Script memakai database default yang salah.** Preflight, deploy, dan verify
   sebelumnya menjalankan query/backup ke `selanga_db`, padahal backend aktif
   memakai `selanga_db_restore_training`. Pada target, `selanga_db` tidak ada,
   sehingga deployment/verifikasi berisiko memeriksa atau membackup DB yang
   salah.
4. **Workflow tidak meneruskan base target ke preflight.** Preflight dipanggil
   dari working directory target, tetapi script kembali ke default host lama
   `/home/outletpulsa/selanga` bila `SELANGA_DEPLOY_BASE` tidak diberikan.

## 4. Kesiapan signer, storage, dan toolchain

Pemeriksaan dilakukan dengan container sekali-jalan tanpa entrypoint worker,
`--network none`, dan UID 10001.

- `SELANGA_SIGNING_IDENTITY` backend, `builder.env`, `SchoolAppConfig`, dan
  certificate keystore sama: `selanga-release`.
- Fingerprint certificate keystore cocok dengan metadata backend, builder,
  database, dan dokumen sebelumnya:
  `0FD0E5231EC16206D2BBBF5CA2642D11419AF1751D7439BCCB654123AF11762D`.
- Keystore host `/etc/selanga/secrets/selanga-release.jks` mode `440`,
  owner `root:10001`, dipasang read-only pada probe.
- Private storage backend dan builder merujuk source fisik yang sama:
  `/home/serverpulsa/host/selanga/private-storage`.
- Probe UID 10001 berhasil membaca source/config dan membuat/menghapus file uji
  di `school-app-build-logs`, `app-build-workspaces`, dan
  `school-app-build-artifacts`.
- Toolchain image: Flutter 3.47.1 revision
  `6655482ec06e547f90abf8ae7590466f4415978d`, Java 17.0.21.1, Android
  platform 34/35/36, build-tools 36.0.0, NDK 28.2.13676358, CMake 3.22.1.
- Backend memiliki `/app/Mobile` (39 file) untuk snapshot source.

## 5. Perubahan runtime target

- Backup privat sebelum perubahan:
  `/home/serverpulsa/host/selanga/.selanga-releases/085-builder-20261215T055912Z`
  (mode 700, 14 file, checksum SHA-256 terverifikasi).
- `docker-compose.yml` target diperbarui hanya pada `DATABASE_URL` backend dan
  builder; kredensial diambil dari connection live tanpa dicetak. Checksum
  sesudah perubahan:
  `bbd2e580f8b031f2d71773edbce7bf901f458d3c33f3c2f756e17824d5ef3953`.
- `selanga_flutter_builder` dibuat dengan 5 file Compose aktif dan image
  immutable `30b561cb...`, lalu di-force-recreate satu kali saat antrean nol.
  Container berubah dan kembali healthy, membuktikan konfigurasi bertahan.
- Advisory lock global setelah recreate tepat 1, dimiliki sesi idle pada
  `selanga_db_restore_training`.
- Antrean tetap `FAILED=6`, tanpa job baru.

## 6. Perubahan source

- `scripts/production-preflight.sh`
  - Memakai project/override aktif dari container atau environment.
  - Mengambil `DATABASE_URL_TRAINING` dari backend live secara privat bila
    overlay pelatihan aktif.
  - Menolak mismatch database backend/builder dan mismatch source private
    storage.
  - Membedakan builder absen (bootstrap boleh, tetapi
    `BUILD_APK_READY=false`) dari mode verifikasi runtime yang mewajibkan
    builder.
  - Query migrasi/navigation mengikuti database backend live.
- `scripts/deploy-backend-production.sh`
  - Mempertahankan project dan seluruh override aktif.
  - Menyediakan interpolasi overlay pelatihan dari backend live tanpa mencetak
    secret.
  - Memvalidasi database/signer builder sebelum perubahan.
  - Backup, pemeriksaan antrean, dan dump memakai database backend live.
- `scripts/verify-production.sh`
  - Memverifikasi image/revisi builder terhadap metadata release, bukan memaksa
    SHA builder sama dengan backend/frontend.
  - Menolak database/signer backend dan builder yang berbeda.
  - Memakai database backend live untuk query verifikasi.
  - Memeriksa API same-origin `/api` dan host port frontend aktual; probe
    legacy `api.selanga.com` bersifat informasional.
- `.github/workflows/main.yml`
  - Meneruskan `SELANGA_DEPLOY_BASE=$compose_working_dir` ke preflight.
- `scripts/test-production-deployment.py`
  - Menambah regresi database aktif, builder absent vs runtime wajib,
    interpolasi overlay privat, mismatch database/storage, base path, dan
    same-origin verification.

## 7. Tes aktual

| Tes | Hasil |
| --- | --- |
| `python scripts/test-production-deployment.py` | 21 tes lulus, exit 0 |
| `npx.cmd jest --runInBand --rootDir . test/seeds/navigation-deploy-workflow.spec.ts` | 52 tes lulus, exit 0 |
| `bash -n scripts/production-preflight.sh scripts/deploy-backend-production.sh scripts/verify-production.sh` | exit 0 |
| `git diff --check` pada file yang diubah | exit 0 |
| Preflight awal di TARGET sebelum aktivasi | exit 0; builder absent dilaporkan jujur dengan `BUILD_APK_READY=false` |
| Preflight runtime sesudah aktivasi | exit 0; `BUILDER_RUNTIME_STATE=running health=healthy`, `BUILD_APK_READY=true` |
| `verify-production.sh e67f623c...` sebelum dan sesudah recreate | `PRODUCTION_VERIFICATION_PASSED` |
| API same-origin publik | endpoint terproteksi 401 JSON; landing 200 JSON; frontend/asset cocok dengan container |
| Recreate terkontrol `flutter_builder` | container berubah, healthy, restart 0, OOM false, lock tetap 1 |
| Kesehatan layanan lain | port 3005, 3006, 8088, 8091, 8089 seluruhnya 200; container lain restart 0 |

Tidak dijalankan karena tidak diizinkan atau belum diperlukan:

- submit job APK melalui UI/API;
- build/unduh/verifikasi APK dan pemeriksaan package/signature artefak;
- smoke test pemasangan/login pada perangkat;
- rebuild image atau deploy CI penuh.

## 8. Rollback

Backup privat:
`/home/serverpulsa/host/selanga/.selanga-releases/085-builder-20261215T055912Z`.

Jika worker harus dikembalikan ke keadaan sebelum Issue 085 dan tidak ada job
aktif, jalankan sebagai root di TARGET:

```bash
base=/home/serverpulsa/host/selanga
backup=/home/serverpulsa/host/selanga/.selanga-releases/085-builder-20261215T055912Z
docker exec selanga_postgres psql -U postgres -d selanga_db_restore_training -Atc \
  "SELECT count(*) FROM \"SchoolAppBuild\" WHERE status IN ('QUEUED','RUNNING');"
# Hentikan hanya jika hasilnya 0:
docker stop -t 120 selanga_flutter_builder
cp -p "$backup/docker-compose.yml" "$base/docker-compose.yml"
```

Volume cache/home serta database tidak boleh dihapus. Jangan menjalankan
`docker compose down -v`, restore database, atau mengganti keystore. Jika job
sedang aktif, ikuti shutdown/recovery worker existing dan jangan menyalakan
worker kedua.

## 9. Batas bukti dan tindak lanjut

- Fitur sekarang memiliki worker sehat, database authoritative yang sama,
  signer/keystore tervalidasi, storage bersama, lock tunggal, dan konfigurasi
  yang bertahan saat recreate.
- Build APK end-to-end belum dibuktikan karena pemilik menjawab tidak untuk
  tenant/job uji. Akibatnya tidak ada artefak APK, checksum, atau smoke test
  perangkat yang dapat dilaporkan.
- `https://api.selanga.com` masih 520; kontrak same-origin `/api` lulus dan
  probe legacy dicatat informasional.
- Perubahan source belum di-commit/di-push dan deploy CI berikutnya belum
  dijalankan. Render Compose, preflight, recreate, dan verifikasi produksi
  sudah diuji langsung pada target.
