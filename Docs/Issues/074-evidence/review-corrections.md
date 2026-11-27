# Review Corrections — Issue 074

Tanggal: 27 November 2026

Review lanjutan menemukan dua cacat yang belum tercakup regresi sebelumnya. Keduanya sudah diperbaiki; status issue tetap **PARTIAL** karena bukti container/APK nyata masih belum tersedia.

## Permission workspace

Temuan:

- `Backend/Dockerfile` menjadikan source Mobile read-only.
- `copyFile()` mempertahankan mode file source saat snapshot dan workspace dibuat.
- Builder non-root kemudian perlu mengganti logo/ikon pada file yang masih memiliki mode `0444`.

Perbaikan:

- Worker memanggil `makeWorkspaceWritable()` segera setelah `copyToWorkspace()` dan sebelum aset disiapkan.
- Normalisasi menambahkan bit owner write pada directory dan file tanpa menghapus bit executable atau mengikuti symlink.
- File read-only hanya dibuat writable di salinan workspace; source snapshot dan source Mobile tetap read-only.

Regresi:

- Test membuat file source `0444`, menyalinnya dengan `fs.copyFile()`, membuktikan overwrite ditolak, menjalankan normalisasi workspace, lalu membuktikan overwrite berhasil.
- Test permission lulus pada filesystem Windows.
- `Backend/scripts/verify-workspace-permissions-linux.cjs` dijalankan dengan Node `20.20.0` Linux resmi di WSL sebagai UID `1000`; hasilnya `copyFile()` tetap read-only sebelum normalisasi, workspace dapat ditimpa sesudahnya, dan source tetap read-only.

```text
{"platform":"linux","uid":1000,"copyModePreservedReadOnly":true,"workspaceWritableAfterNormalization":true,"sourceRemainsReadOnly":true}
```

File: `Backend/src/mobile-build/workspace-permissions.ts`, `Backend/src/mobile-build/mobile-build-worker.service.ts`, `Backend/src/mobile-build/mobile-build-worker.service.spec.ts`, `Backend/scripts/verify-workspace-permissions-linux.cjs`.

## Anggaran memori

Temuan:

- Compose membatasi builder ke `4 GiB`.
- Gradle sebelumnya meminta heap `8 GiB` dan metaspace `4 GiB` sebelum memperhitungkan overhead.

Perbaikan:

- Gradle heap menjadi `2 GiB`, metaspace `768 MiB`, dan reserved code cache `256 MiB`.
- `org.gradle.workers.max=2` diselaraskan dengan default 2 CPU.
- Dengan union budget `3 GiB`, tersedia sekitar `1 GiB` untuk worker Node, Flutter, native code, dan overhead JVM dalam container `4 GiB`.
- README dan contoh environment menjelaskan bahwa limit/container dan nilai Gradle harus diubah bersama.
- Regresi deployment menghitung default Compose dan ketiga nilai Gradle, lalu mewajibkan headroom minimal `1 GiB`.

File: `Mobile/android/gradle.properties`, `docker-compose.yml`, `Flutter_builder/README.md`, `Flutter_builder/.env.example`, `Backend/src/mobile-build/deployment-config.spec.ts`.

## Verifikasi yang dijalankan

| Pemeriksaan | Hasil |
| --- | --- |
| `npx.cmd tsc --noEmit -p tsconfig.build.json` | PASS |
| `npm.cmd run build` di Backend | PASS |
| Mobile build/deployment/signing/snapshot/worker targeted tests | 4 suite / 16 tes PASS |
| School app build tests | 2 suite / 4 tes PASS |
| Worker process lifecycle tests di luar sandbox | 1 suite / 5 tes PASS |
| Permission regression Linux non-root (WSL, Node 20.20.0) | PASS |
| Prettier check file yang diubah | PASS |

## Batas yang masih berlaku

Issue 074 melarang Docker lokal. Tidak ada image API/builder yang dibangun atau dijalankan, tidak ada APK container, dan persistensi volume serta alur PostgreSQL container belum diverifikasi oleh review ini. Bukti runtime memerlukan environment nonlokal yang diotorisasi, keystore uji, dan PostgreSQL uji terisolasi.
