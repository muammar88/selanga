# Build Final — Issue 073

Tanggal: 27 November 2026

## Ledger seluruh invocation

| Urutan | Target | Alasan invocation | Hasil | Exit |
| ---: | --- | --- | --- | --- |
| 1 | Backend + worker | Build final setelah implementasi/audit awal | `nest build` berhasil; `dist/main.js` dan `dist/mobile-build/worker.js` dihasilkan | 0 |
| 2 | Frontend | Build final setelah implementasi/audit awal | Vite production build berhasil, 8.151 modul | 0 |
| 3 | Backend + worker | Rebuild setelah koreksi enam temuan follow-up | `nest build` berhasil | 0 |
| 4 | Backend + worker | Rebuild setelah guard terminasi process-tree/lock dipertajam | `nest build` berhasil | 0 |
| 5 | Backend + worker | Rebuild final setelah koreksi timeout, shutdown, dan timezone grafik | `nest build` berhasil | 0 |
| — | Mobile proof APK A/B/update | Pipeline native | Tidak dijalankan; dependency/keputusan material belum tersedia | BLOCKED |

Build counter aktual: **5 invocation build aplikasi** — 4 Backend dan 1 Frontend; semuanya exit 0. Tambahan setelah build awal berasal dari follow-up audit, bukan build per fitur. APK nyata tetap **0 invocation**.

## Artefak dan checksum

| Artefak | Ukuran | SHA-256 |
| --- | ---: | --- |
| `Backend/dist/main.js` | 2.997 byte | `8DB9734675765540BC698C91EC72F95F8431FF96979A056F937F93547B029C5D` |
| `Backend/dist/mobile-build/worker.js` | 3.002 byte | `D55BEAAD8CF7A4E5725AC04E5CAA44276207A962A5020F46A9B1E9809F02E378` |
| `Frontend/dist/index.html` | 1.122 byte | `294FF95C670D15618B1AB29BA4B984795B6E56F504B7B80714EC94671E324FA5` |

Checksum modul backend yang berubah pada follow-up:

| Artefak | SHA-256 |
| --- | --- |
| `subscription-payments.service.js` | `9EF1EBA1A7D77DC2B187D5C2686B5FCFF24D8977AE77D9965604B3476200B849` |
| `school-app-builds.service.js` | `98F953DDBAE2E26EE414E80D6D984341BE1DD599814241FEF7C5DFBC5182221B` |
| `admin-session.service.js` | `49A90F0A75E9E244C288D1003A3D16C4B4B72F75521687A24F202AA557B18677` |
| `apk-toolchain.service.js` | `F3E83BA3B39BE444862299AD8FAA0771FA2D952FDC2D641B79CAAA6D3D30FB58` |
| `mobile-build-worker.service.js` | `744B9C99A9EC6B9AADF6B64E9265A70C171B9B0E30B4F147115049A1E7C36D24` |
| `subscription-period.service.js` | `A70CCE8BEB9EB271B9112378F80E44AEE2D3CB49C8D51EAD5341CBA27253509A` |
| `administrator-ringkasan.service.js` | `A0C132949AC2914DD1EAC902B5F205AC777E32730831EB9386F1473DE1BC9855` |

## Build APK

APK tidak dapat dibangun melalui pipeline pada environment ini karena:

- `DATABASE_URL_INTEGRATION` untuk enqueue/claim worker tidak tersedia.
- `MOBILE_APP_API_URL` tidak tersedia.
- Keystore release uji/produksi, password, alias, identity, dan fingerprint signer tidak tersedia.
- Tidak ada izin untuk memakai database aplikasi berisi data pengguna sebagai database uji.

Oleh karena itu:

- APK A-v1: **BELUM DIBUAT**, 0 job kompilasi.
- APK B-v1: **BELUM DIBUAT**, 0 job kompilasi.
- APK A-v2/update: **BELUM DIBUAT**, 0 job kompilasi.

Kode worker, reservasi versi, snapshot source lokal, verifikasi signature/package/label/version, private publication, API download, dan UI monitoring telah diimplementasikan. Pipeline belum boleh disebut teruji end-to-end sampai syarat di atas tersedia.

## Warning build Frontend

- Runtime asset `pattern1.png` tidak resolve saat build.
- Compiler warning macro Vue lama.
- Chunk lebih dari 1.000 kB.

Warning tersebut tidak menggagalkan build dan tidak berasal dari requirement fitur utama Issue 073.
