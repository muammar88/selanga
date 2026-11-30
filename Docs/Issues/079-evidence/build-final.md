# Issue 079 - Final Build

Tanggal: 29 November 2026.
Base commit: `1e271e6ca0dd2fe12cfc77069c9dc9497b180da3`.
Source: working tree Issue 079 sebelum build final, dengan build dijalankan setelah Audit 1-3.

## Invocation

| Target | Working directory | Command | Invocation | Exit |
| --- | --- | --- | ---: | ---: |
| Backend | `D:\PROJECT\Selanga\Backend` | `npm.cmd run build` | 1 | 0 |
| Frontend | `D:\PROJECT\Selanga\Frontend` | `npm.cmd run build` | 1 | 0 |

Tidak ada retry build.

## Hasil

- Backend: `nest build` selesai tanpa error. Artefak utama `Backend/dist/app.module.js` tersedia.
- Frontend: Vite berhasil mentransformasi 8.185 module dan menghasilkan `Frontend/dist/index.html`.
- Frontend selesai dalam sekitar 1 menit 4 detik dengan warning non-fatal:
  - metadata `baseline-browser-mapping` dan Browserslist berumur lebih dari dua bulan;
  - `/images/pattern1.png` dan `../images/pattern1.png` dipertahankan untuk resolusi runtime;
  - beberapa chunk lebih besar dari 1000 kB.

Build ini tidak membuat Docker image, tidak membangun APK/AAB, dan tidak melakukan deployment atau mutasi production.
