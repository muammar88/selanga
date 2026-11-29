# Test Results — Issue 076

Tanggal: 27 November 2026

## Backend

| Command | Hasil | Exit |
| --- | --- | --- |
| `npx.cmd jest --runInBand src/administrator/sekolah/sekolah.service.spec.ts src/administrator/sekolah/sekolah.controller.spec.ts` | 2 suite / 10 tes PASS | 0 |
| `npx.cmd jest --runInBand src/administrator/sekolah/sekolah.service.spec.ts` setelah regresi Site null | 1 suite / 6 tes PASS | 0 |
| `npx.cmd tsc --noEmit -p tsconfig.build.json` | PASS | 0 |

Tes backend membuktikan:

- Site dipilih dalam query `findMany` yang sama tanpa N+1.
- Dua sekolah menerima Site masing-masing.
- Site null dan list kosong aman.
- Subscription, deletion state, dan total tetap tersedia.

## Frontend

| Command | Hasil | Exit |
| --- | --- | --- |
| Vitest utility URL + render cell | 2 file / 17 tes PASS | 0 |
| Vitest utility + cell + BaseTable regression | 3 file / 25 tes PASS | 0 |

Cakupan:

- Prioritas `ssl` lalu `url`.
- HTTP fallback, port, path, query, dan hash.
- Penolakan protokol berbahaya, relatif, domain tanpa protokol, dan credential.
- Site/nama/alamat kosong atau tidak valid.
- Escaping markup nama Site.
- `target`, `rel`, `aria-label`, fokus keyboard, dan wrap domain panjang.

## Keterbatasan

- Browser terautentikasi dengan login administrator tidak dijalankan karena dev server sedang dihentikan.
- Tampilan desktop/mobile dan mode gelap diverifikasi melalui struktur tabel existing, class responsif, DOM component tests, dan production build; bukan screenshot browser.
