# Build Final — Issue 075

Tanggal: 27 November 2026

Tahap build final pertama dijalankan setelah audit 1–3. Setelah tiga regresi follow-up diperbaiki, Backend dan Frontend dibangun ulang. Setelah perbaikan shared canonical path dan ikon legacy, hanya Backend dibangun ulang karena Frontend tidak berubah. Total invocation aktual: **5**.

| Target | Command | Durasi | Exit | Hasil |
| --- | --- | ---: | ---: | --- |
| Backend awal | `npm.cmd run build` di `Backend` | 38,47 s | 0 | `nest build` berhasil |
| Frontend awal | `npm.cmd run build` di `Frontend` | 71,04 s | 0 | Vite berhasil, 8.151 modul |
| Backend follow-up | `npm.cmd run build` di `Backend` | 39,32 s | 0 | `nest build` berhasil |
| Frontend follow-up | `npm.cmd run build` di `Frontend` | 73,09 s | 0 | Vite berhasil, 8.151 modul |
| Backend shared/icon follow-up | `npm.cmd run build` di `Backend` | 47,43 s | 0 | `nest build` berhasil |
| Docker/APK | — | — | — | Tidak diperlukan/dilarang lokal |

Jumlah invocation build final aktual: **5**. Rebuild terakhir diperlukan karena canonical shared reference dan resolver ikon berubah.

## Checksum

| Artefak | SHA-256 |
| --- | --- |
| `Backend/dist/main.js` | `8DB9734675765540BC698C91EC72F95F8431FF96979A056F937F93547B029C5D` |
| `Backend/dist/mobile-build/worker.js` | `D55BEAAD8CF7A4E5725AC04E5CAA44276207A962A5020F46A9B1E9809F02E378` |
| `Backend/dist/administrator/sekolah/school-deletion.service.js` | `3B32816514B81AB878DC7D7A6F24FB91597B13DE0B8A674133E1A5BE48E031C3` |
| `Frontend/dist/index.html` | `1D7B46288A7426F89B2A54E3C7293AD040FE1527344D1B6B8A90B45004FB3399` |

Warning Frontend sama dengan baseline: data browser/caniuse lama, asset `pattern1.png` runtime, dan beberapa chunk besar.

## Batas

Production build tidak membuktikan alur browser terautentikasi dengan klik konfirmasi dan polling visual. Tidak ada credential pengguna yang dipakai untuk mengganti bukti tersebut.
