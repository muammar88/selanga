# Selanga Flutter Builder

Folder ini menyediakan image dan petunjuk service container untuk menjalankan worker APK existing di `Backend/src/mobile-build`. Backend HTTP tetap hanya membuat snapshot dan job; container ini memproses antrean PostgreSQL dan menulis APK/log ke shared private storage.

## Toolchain ter-pin

| Komponen | Versi |
| --- | --- |
| Node | `20.20-bookworm-slim` |
| JDK | OpenJDK 17 Debian Bookworm |
| Flutter | `3.47.1`, revision `6655482ec06e547f90abf8ae7590466f4415978d` |
| Android compile/platform | API 36 |
| Android build-tools | `36.0.0` |
| Android NDK | `28.2.13676358` |
| Android command-line tools | build `11076708` |

Versi ini mengikuti `Mobile/.metadata`, plugin Gradle Mobile, dan SDK yang tersedia saat issue dibuat. Pin toolchain dapat dioverride hanya melalui build args Compose yang terdokumentasi.

## Build context

Build menggunakan root repository sebagai context karena image API perlu menyalin source `Mobile`, sedangkan builder perlu dependency dan source worker dari `Backend`.

Image production dibangun oleh `.github/workflows/main.yml` pada runner CI.
Jangan menjalankan build image lokal sebagai pengganti pipeline rilis.

Jangan menjalankan perintah tersebut di lingkungan lokal yang belum diotorisasi. File `Dockerfile.dockerignore` mengecualikan secret, cache, output, frontend, dan source Mobile yang tidak dibutuhkan builder.

## Service dan storage

`flutter_builder` tidak membuka port HTTP dan tidak memasang Docker socket. API menyediakan `/app/Mobile` dari image, dan kedua service memakai:

- `/app/private-storage/school-app-config-assets`
- `/app/private-storage/app-build-sources`
- `/app/private-storage/app-build-workspaces`
- `/app/private-storage/school-app-build-artifacts`
- `/app/private-storage/school-app-build-logs`

Volume named `private_build_data` harus persisten. Volume `gradle_cache`, `pub_cache`, dan `builder_home` hanya menyimpan cache/tool state; workspace dan output tenant tetap berada pada private build volume.

Source Mobile untuk API ditanam di image API, bukan diambil ulang oleh builder. Setelah source Mobile berubah, build ulang image API dan recreate `backEnd` sebelum enqueue job baru. Job yang sudah memiliki snapshot tetap memakai snapshot tersebut sampai selesai atau diinterupsi.

Builder memakai UID/GID `10001:10001`. API mempertahankan runtime user existing agar volume PPDB lama tetap kompatibel; proses API hanya menulis snapshot/aset yang harus dapat dibaca builder. Named volume build baru diinisialisasi dari direktori image dengan permission builder. Jika memakai bind mount yang sudah ada, operator wajib memastikan permission sebelum start dan membackup data terlebih dahulu.

Workspace build selalu dinormalisasi menjadi writable oleh UID builder setelah snapshot disalin. Ini diperlukan karena source Mobile di image API sengaja read-only dan `copyFile()` mempertahankan mode file source.

Default builder dibatasi `4 GiB`. Gradle memakai heap `2 GiB`, metaspace `768 MiB`, dan code cache `256 MiB`, sehingga tersisa sekitar `1 GiB` untuk process Node/Flutter, code cache native, dan overhead JVM. Jika limit atau nilai Gradle diubah, ubah keduanya bersama dan pertahankan headroom minimal `1 GiB`; regresi deployment menghitung batas ini.

## Environment

Mulai dari `.env.example` dan simpan nilai sebenarnya di secret manager deployment.

- API hanya menerima `SELANGA_SIGNING_IDENTITY` dan `SELANGA_SIGNING_FINGERPRINT` sebagai metadata publik.
- Builder menerima path secret keystore, password, alias, dan password key.
- API tidak menerima `SELANGA_ANDROID_KEYSTORE_PATH`, password, password key, atau seluruh environment backend.
- `MOBILE_APP_API_URL` wajib berupa origin HTTPS untuk build production.

Keystore dipasang read-only oleh Compose secret pada `/run/secrets/selanga_release_keystore`. Jangan menulis key ke repository, `.env` yang di-commit, Dockerfile, ARG, image layer, log, snapshot, atau response API.

## Menjalankan

1. Siapkan environment production/uji terisolasi dan keystore uji.
2. Backup database serta private build data yang sudah ada.
3. Build image API dan builder.
4. Jalankan satu instance `flutter_builder`.
5. Pastikan service mendapat advisory lock `selanga-apk-builder-v1` dan tidak restart-loop karena instance kedua.
6. Enqueue satu job sekolah uji melalui API.
7. Verifikasi status, log privat, checksum APK, package/version/label/signature, dan unduhan API.
8. Recreate builder/API tanpa mengubah volume, lalu pastikan log dan download checksum tetap identik.

Perintah operasi:

```powershell
docker compose up -d postgres backEnd flutter_builder
docker compose logs --tail=200 flutter_builder
docker compose restart flutter_builder
docker compose stop flutter_builder
```

SIGTERM diteruskan melalui init process. Worker menghentikan Flutter/Gradle yang aktif, menunggu process tree, lalu melepas lock. Grace period Compose diset dua menit.

Pemeriksaan antrean yang aman dibaca operator:

```sql
SELECT id, sekolah_id, status, phase, version_code, owner, heartbeat_at
FROM "SchoolAppBuild"
WHERE status IN ('QUEUED', 'RUNNING')
ORDER BY queued_at;

SELECT pid, granted
FROM pg_locks
WHERE locktype = 'advisory'
  AND classid = hashtext('selanga-apk-builder-v1');
```

Jangan mengambil alih job `RUNNING` hanya dari heartbeat stale. Hentikan worker lama dan pastikan process tree serta koneksi PostgreSQL-nya berhenti terlebih dahulu.
Jangan mengambil advisory lock production hanya untuk observasi; query tersebut dapat
mengganggu koordinasi worker.

## Kontrak rilis Issue 078

- Workflow selalu membangun image backend dan frontend dengan context root.
- Image builder dibangun saat `Flutter_builder/**`, worker/backend, schema,
  dependency, atau manifest `pubspec` berubah. `workflow_dispatch` dapat memaksa
  rebuild builder tanpa memaksa interrupt job APK aktif.
- Deploy memakai image ID immutable. Saat builder tidak berubah, deployment membaca
  `.selanga-releases/builder-current.env` dan memakai image/digest yang tercatat.
- Backend image menyertakan `dist-navigation/scripts/sync-production-navigation.js`
  dan Prisma CLI runtime. Navigasi dieksekusi satu kali oleh script deployment,
  bukan dari workflow dan script berbeda.
- Deployment berhenti dengan kode `BUILDER_ACTIVE_DEFERRED` jika masih ada job
  `QUEUED` atau `RUNNING`. Interupsi hanya dilakukan setelah backend berhenti
  menerima enqueue dan operator mengizinkannya.
- Preflight membaca kapasitas, mount private storage, identitas image, dan worker
  tanpa mencetak nilai secret. Deployment diblokir bila kapasitas atau signer belum
  disetujui.
- Backup release memuat PostgreSQL, upload publik/privat, dan seluruh
  `/app/private-storage`. Verifikasi dump/arsip wajib dilakukan sebelum migration.
- Rollback mengembalikan image API dan builder yang kompatibel dengan schema saat
  ini. Database, upload, private storage, antrean, APK sukses, signing key, dan
  `versionCode` tidak dihapus atau diturunkan.

## Rollout dan rollback

Jika private build data lama berada pada host atau volume lain, lakukan migrasi pada lingkungan deployment nonlokal yang diotorisasi:

1. Hentikan API dan builder agar tidak ada snapshot/artefak baru ditulis.
2. Backup database dan seluruh private build root.
3. Buat manifest checksum sumber sebelum salin:

   ```bash
   find "$OLD_PRIVATE_ROOT" -type f -print0 \
     | sort -z \
     | xargs -0 sha256sum > private-build-before.sha256
   ```

4. Salin isi ke host/volume `private_build_data` tanpa menghapus sumber.
5. Buat manifest checksum tujuan dengan path relatif yang sama dan bandingkan hasilnya.
6. Verifikasi file count, permission UID/GID `10001`, dan buka satu log/APK uji melalui API.
7. Simpan backup sampai smoke test dan window rollback selesai.

Rollout:

1. Backup database, private build storage, cache yang diperlukan, dan signing material secara terpisah.
2. Verifikasi UID/GID serta checksum file private build existing.
3. Provision/mount `private_build_data`; salin data lama tanpa menghapus sumber.
4. Deploy image API kompatibel yang memiliki source Mobile, lalu deploy builder.
5. Start tepat satu builder, cek log startup, lock, dan readiness database.
6. Jalankan smoke test satu sekolah uji.

Rollback:

1. Hentikan enqueue baru.
2. SIGTERM builder dan tunggu descendant berhenti.
3. Hentikan builder lama; jangan hapus database, private volume, log, artefak sukses, versionCode reservation, atau signing key.
4. Jalankan image kompatibel sebelumnya.
5. Rekonsiliasi job `INTERRUPTED`/`FAILED` melalui alur existing.

## Troubleshooting

- Lock tidak diperoleh: pastikan hanya satu builder dan pengujian lock manual sebelumnya sudah dilepas.
- Signing tidak lengkap: builder gagal sebelum Flutter. Periksa secret mount/password tanpa mencetak nilainya.
- Fingerprint mismatch: samakan public fingerprint API dan builder; jangan mengganti key sekolah secara diam-diam.
- Disk penuh: hentikan enqueue, pertahankan artefak sukses, periksa ruang volume, lalu bersihkan workspace yatim secara terarah.
- Snapshot berubah/hilang: job gagal sebelum kompilasi. Buat job baru; jangan mengedit snapshot job lama.
- Permission workspace: setelah build Backend, jalankan `node scripts/verify-workspace-permissions-linux.cjs` dari folder `Backend` pada host Linux non-root. Script memverifikasi `copyFile()` read-only, normalisasi workspace, dan source yang tetap read-only.
