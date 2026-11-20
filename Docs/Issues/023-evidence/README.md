# Bukti Issue 023

## Implementasi

- `Backend/seeds/site.seed.ts` memakai satu daftar sembilan fixture bertipe
  Prisma dan `site.upsert` di dalam transaksi interaktif serializable.
- Sebelum upsert, relasi Sekolah dibaca dan dicocokkan dengan UUID pemilik
  fixture. Benturan tenant melempar error sebelum upsert pertama.
- Site tanpa relasi harus mempertahankan nama fixture atau origin URL/SSL
  fixture. Site bertipe sama dengan nama dan domain asing tetap ditolak.
- `update` hanya menyentuh `name`, `url`, `ssl`, dan `type`.
- `Backend/prisma/seed.ts` memakai path `../seeds/*` untuk seluruh import yang
  berkasnya berada di `Backend/seeds`.
- `Backend/scripts/seed-site.ts` menyediakan runner Site terbatas dengan
  `finally` untuk disconnect dan exit code gagal.

## Pemeriksaan source

- `npx jest src/seeds/site.seed.spec.ts src/app.service.spec.ts src/common/service/cors.service.spec.ts --runInBand`: 3 suite, 21 tes lulus.
- `npx tsc --noEmit --module commonjs --moduleResolution node --target ES2023 --esModuleInterop --skipLibCheck prisma/seed.ts scripts/seed-site.ts`: lulus.
- `npx prisma validate --schema prisma/schema.prisma`: schema valid.

Tes seed mencakup dua kali eksekusi tanpa duplikasi, perbaikan drift, preservasi
`created_at`, record Site di luar fixture, field/type yang sah, dan propagasi
kegagalan tanpa log sukses palsu. Tes benturan menempatkan sekolah tenant lain
pada Site ID 5 dan membuktikan transaksi menolak sebelum `upsert` dipanggil;
snapshot Site dan relasi tetap identik. Tes tambahan membuktikan Site ID 5
tanpa relasi, bertipe sekolah, tetapi memiliki nama dan domain tenant lain juga
ditolak sebelum penulisan. Drift tanpa relasi yang masih memiliki origin
fixture tetap dapat diperbaiki.

## Eksekusi database development

Runner yang dijalankan dua kali:

```powershell
npm run seed:site
```

Sebelum eksekusi, Site ID 6 berisi data drift:

```text
SMA Negeri 2 Banda Aceh
http://sman2bandaaceh.local:5173
https://sman2bandaaceh.local:5173
```

Setelah kedua eksekusi:

- Jumlah Site tetap 9.
- Site ID 6 kembali ke `SMA Negeri 9 Abdya`,
  `http://sman9abdya.local:3000`, `https://sman9abdya.local:3000`.
- `created_at` Site ID 6 tetap `2026-11-17T08:38:51.133Z`.
- Jumlah Sekolah per `site_id` tetap: ID 4=1, 5=2, 7=1, 8=1, 9=1.
- Tidak ada Site di luar ID 1–9 atau relasi Sekolah yang ditulis oleh seed.
- Runner kembali dijalankan setelah guard benturan dan tetap berhasil dengan
  sembilan Site, `created_at` Site ID 6 tetap
  `2026-11-17T08:38:51.133Z`, serta relasi Sekolah tetap utuh.

## Catatan integrasi

Pemeriksaan HTTP `GET /site/check-domain` pada backend development menemui
error database terpisah: kolom `Sekolah.timezone` belum ada pada database
aktif. Konsumen tidak diubah dan schema/database tidak dipush atau dimigrasi
dalam issue ini. Kompatibilitas URL tetap diverifikasi melalui tes unit
`AppService` dan `CorsService`, termasuk alias `.local` dengan port.

## Build

- Percobaan build sebelumnya: **1/1**.
- Perintah: `npm.cmd run build`.
- Hasil: berhasil, exit code `0`.
- Artefak: `Backend/dist`.
- Artefak tersebut **kedaluwarsa** karena guard benturan ditambahkan setelah
  build. Tidak ada build kedua karena batas issue sudah terpakai.
- Build Nest tidak mencakup `Backend/seeds`; type-check seed/caller di atas
  adalah bukti terpisah untuk source seed.
