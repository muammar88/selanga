# Audit 3/3 — Operator dan Kesiapan Build

## Pemeriksaan operator

- Runbook memuat peran API/builder, versi toolchain, root build context, environment, volume, UID/GID, resource, graceful stop, queue/lock inspection, rollout, backup, dan rollback.
- Source Mobile dinyatakan sebagai bagian image API; rebuild API diperlukan setelah source berubah.
- Job yang sudah antre tetap memakai snapshot dan tidak diam-diam mengambil source deploy baru.
- Keystore dipasang read-only pada builder dan tidak masuk image, snapshot, log, response, atau API environment.
- Data private lama memiliki prosedur backup, checksum before/after, permission check, dan rollback tanpa menghapus sumber.

## Temuan yang langsung diperbaiki

1. **Init process ganda.**
   Compose memakai `init: true` sementara image memakai `tini`. Perbaikan: `tini` dipertahankan di image dan `init: true` dihapus dari Compose.

2. **Contoh environment belum lengkap untuk kedua service.**
   Perbaikan: `Flutter_builder/.env.example` memuat variabel API/Compose, metadata public, toolchain, resource, dan secret builder dengan placeholder.

3. **Langkah migrasi private data lama terlalu umum.**
   Perbaikan: README menambahkan urutan stop, backup, manifest SHA-256, copy tanpa hapus sumber, verifikasi permission/count/checksum, dan retention backup.

4. **User API berubah dapat memutus volume PPDB lama.**
   Perbaikan: API mempertahankan runtime user existing; builder tetap non-root UID/GID `10001`.

5. **Working directory image API menggeser path upload existing.**
   Perbaikan: image API kembali memakai `WORKDIR /app`, sehingga static upload tetap berada di `/app/uploads` dan sesuai dengan mount `backend_uploads:/app/uploads`. Regresi statis memeriksa working directory dan pasangan volume tersebut.

## Kesiapan build

- Static Compose/Dockerfile checks dan seluruh regression terarah lulus.
- Setelah koreksi pasca-review, type-check dan build Backend lulus; enam suite non-proses dengan 20 tes lulus, dan lima tes lifecycle worker lulus saat dijalankan di luar sandbox.
- Build image tidak dilakukan karena instruksi melarang Docker lokal.
- Belum ada proof container menjalankan worker atau menghasilkan APK.
- Status build final tetap **PARTIAL/BLOCKED** sampai lingkungan nonlokal terotorisasi dan signing uji tersedia.

## Koreksi pasca-review

Audit awal belum membandingkan batas memori builder dengan konfigurasi Gradle. Nilai JVM diturunkan menjadi heap `2 GiB`, metaspace `768 MiB`, dan code cache `256 MiB`; regresi menghitung union budget dan headroom `1 GiB` terhadap container `4 GiB`.
