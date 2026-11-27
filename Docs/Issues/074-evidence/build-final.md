# Build Final — Issue 074

Tanggal: 27 November 2026

## Satu tahap final

| Target | Command | Hasil | Exit |
| --- | --- | --- | --- |
| Backend native + worker | `npm.cmd run build` di `Backend` | `nest build` berhasil | 0 |
| Frontend | `npm.cmd run build` di `Frontend` | Vite build berhasil | 0 |
| Backend corrective review | `npm.cmd run build` di `Backend` | `nest build` berhasil setelah perubahan permission/memory | 0 |
| API container image | external authorized environment | **BELUM DIJALANKAN** | BLOCKED |
| Flutter builder image | external authorized environment | **BELUM DIJALANKAN** | BLOCKED |
| APK uji via container | worker pipeline + isolated DB/signing | **0 kompilasi** | BLOCKED |

Ini adalah satu tahap build final Issue 074. Tidak ada Docker lokal yang dijalankan.
Corrective review menambah satu build Backend native; ini bukan invocation image/container atau APK.

## Artefak native dan checksum

| Artefak | SHA-256 |
| --- | --- |
| `Backend/dist/main.js` | `8DB9734675765540BC698C91EC72F95F8431FF96979A056F937F93547B029C5D` |
| `Backend/dist/mobile-build/worker.js` | `D55BEAAD8CF7A4E5725AC04E5CAA44276207A962A5020F46A9B1E9809F02E378` |
| `Backend/dist/mobile-build/mobile-build-worker.service.js` | `87BD0EAAE3AF2851D09CE664FAADA77BA55031A120A5F44BA0EB1B07B38F8E60` |
| `Backend/dist/mobile-build/workspace-permissions.js` | `24DBA3BFE80E210D896FE9881E28DA7D43D89B71F6846C6BAE73A28D295A08F6` |
| `Backend/dist/mobile-build/source-snapshot.service.js` | `D3A52196B4E6AA33443A70DBBDB77B34A362C2C1161BEC89CD623BE68E7ACBB3` |
| `Backend/dist/mobile-build/signing-runtime.js` | `7CD15B6150F3FB7FED3D54F9575750B947783E04FEE4623BD8E6D9EE67693337` |
| `Backend/dist/administrator/school-app-builds/school-app-builds.service.js` | `2AA6F53B5559AA01818A56C547CA2219CB723FFA3C2725B1951AC0EDF1F412AA` |
| `Frontend/dist/index.html` | `89D800151256004D2EBD9CC4E6B55827B97EB37DD2F09B38B0A44E6AC7B0D160` |

Tidak ada artefak APK/checksum APK karena pipeline container tidak dijalankan.
Invocation image API dan builder tetap **0**; invocation APK container tetap **0**.

## Blocker build final

- Instruksi issue melarang Docker lokal.
- Belum ada environment nonlokal yang diotorisasi untuk image build/run.
- Belum ada keystore uji yang dipasang sebagai secret runtime.
- Belum ada database uji PostgreSQL terisolasi untuk enqueue/claim job.
- APK dan key tidak akan disimpan dalam repository/evidence.
