# Build Final — Issue 076

Tanggal: 27 November 2026

| Target | Command | Durasi | Exit | Hasil |
| --- | --- | ---: | ---: | --- |
| Backend | `npm.cmd run build` | 34,12 s | 0 | `nest build` berhasil |
| Frontend | `npm.cmd run build` | 77,59 s | 0 | Vite berhasil, 8.154 modul |

Jumlah invocation final: **2**, satu Backend dan satu Frontend.

## Checksum

| Artefak | SHA-256 |
| --- | --- |
| `Backend/dist/main.js` | `8DB9734675765540BC698C91EC72F95F8431FF96979A056F937F93547B029C5D` |
| `Frontend/dist/index.html` | `E6B2E3E43DD904580A93FBE8741DE2945C703325D500D18C280E6C4087492237` |

Warning Frontend sama dengan baseline: data browser/caniuse lama, aset `pattern1.png` runtime, dan beberapa chunk besar.
