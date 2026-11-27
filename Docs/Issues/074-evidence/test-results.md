# Test Results — Issue 074

Tanggal: 27 November 2026
Root: `D:\PROJECT\Selanga`

## Backend

Working directory: `D:\PROJECT\Selanga\Backend`

| Command | Hasil | Exit |
| --- | --- | --- |
| `npx.cmd tsc --noEmit -p tsconfig.build.json` | Type-check Backend + worker lulus | 0 |
| `npm.cmd run build` | Native Backend + worker lulus setelah koreksi review | 0 |
| Targeted non-process setelah review | **6 suite / 20 tes PASS** | 0 |
| Targeted process-runner worker di luar sandbox | **1 suite / 5 tes PASS** | 0 |
| Baseline full suite sebelum review: `npm.cmd test -- --runInBand --silent` | **178 suite PASS**, 2 integration suite skip; **1.352 tes PASS**, 12 skip | 0 |

Pemeriksaan terakhir setelah review permission dan anggaran memori:

- `npx.cmd tsc --noEmit -p tsconfig.build.json`: PASS.
- Empat suite mobile/deployment non-proses: **4 suite / 16 tes PASS**.
- Dua suite school app build: **2 suite / 4 tes PASS**.
- Suite lifecycle worker dijalankan ulang di luar sandbox: **1 suite / 5 tes PASS**.
- Percobaan lifecycle di dalam sandbox timeout karena pembatasan operasi process-tree, lalu lulus tanpa perubahan kode ketika dijalankan dengan izin yang diperlukan.
- Test permission membuat file source `0444`, membuktikan `copyFile()` mewariskan mode read-only, lalu membuktikan overwrite berhasil setelah normalisasi workspace.
- `Backend/scripts/verify-workspace-permissions-linux.cjs` lulus di WSL Linux sebagai UID `1000`: source tetap `0444`, file workspace dapat ditimpa setelah normalisasi.
- Test deployment menghitung heap Gradle, metaspace, code cache, batas container, dan headroom minimal 1 GiB.

Tes Issue 074 mencakup:

- Compose memiliki `flutter_builder` tanpa port dan tanpa Docker socket.
- Builder memiliki CPU/memory/PID limit, no-new-privileges, cap drop, dan stop grace period.
- API tidak menerima secret keystore tetapi menerima public signing metadata.
- API dapat enqueue tanpa path/password keystore.
- Fingerprint public invalid ditolak.
- Snapshot hash yang berubah gagal sebelum workspace dipakai.
- Asset sekolah B ditolak ketika memakai hash bytes sekolah A.
- Signing runtime builder lengkap diterima; secret hilang dan signer mismatch gagal aman.
- Image API membawa source Mobile read-only; image builder memakai Flutter/Android pin.
- Workspace hasil salinan source read-only dinormalisasi menjadi writable sebelum asset diganti.
- Anggaran JVM Gradle berada di dalam batas memori builder dengan headroom runtime.
- Image API tetap memakai `WORKDIR /app`; static upload dan volume `backend_uploads` memakai `/app/uploads`.
- `.dockerignore` mengecualikan env, key, secret folder, local properties, cache, dan output.
- Timeout/shutdown/lock process runner tetap lulus.

## Frontend

| Command | Hasil | Exit |
| --- | --- | --- |
| `npm.cmd run type-check` dengan filter file Issue 074 | Tidak ada error pada `schoolAppBuilds.ts`/`SchoolAppBuildModal.vue`; baseline Pinia tetap ada | 0 untuk filter |
| `npm.cmd run build` | Vite production build berhasil, 8.151 modul | 0 |

Warning build Frontend sama dengan baseline: asset `pattern1.png`, macro Vue lama, dan ukuran chunk.

## Static container validation

- Compose dan Dockerfile dibaca menggunakan parser `js-yaml`.
- Pemeriksaan ini membuktikan struktur konfigurasi, bukan bahwa image dapat dijalankan.
- Tidak menjalankan `docker build`, `docker compose`, Testcontainers, atau container lokal.

## Belum terverifikasi

- Build image API dan `flutter_builder` pada lingkungan nonlokal.
- Permission dan persistensi volume setelah recreate container.
- PostgreSQL native/container eksternal untuk enqueue, claim, advisory lock, restart, dan recovery.
- Satu APK uji melalui container, verifikasi signature/package/version/label, download API, dan checksum setelah recreate.
