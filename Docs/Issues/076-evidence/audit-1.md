# Audit 1/3 — Alur Data dan Kelengkapan

Tanggal: 27 November 2026

## Pemeriksaan

- `Sekolah.site` diambil bersama daftar sekolah menggunakan satu `findMany`; tidak ada query Site per row.
- Select Site dibatasi ke `id`, `name`, `url`, dan `ssl`.
- Response tetap memakai DTO manual dan mempertahankan logo, alamat, subscription, deletion state, total, search, dan pagination.
- Kolom Site berada setelah Nama Sekolah dengan total lebar kolom 100%.
- UI menangani Site null, nama kosong, alamat kosong, dan Site tanpa URL valid.

## Temuan dan perbaikan

- Lebar kolom lama tidak menyisakan ruang Site/aksi secara memadai. Seluruh bobot kolom dan minimum width disesuaikan; scroll horizontal existing tetap dipakai.
- Kontrak `site: null` ditambahkan ke regresi backend agar fixture lama tidak menyebabkan crash.

## Hasil

- Backend service tests: Site row-specific, list kosong, dan Site null lulus.
- Tidak ada schema, seed, endpoint, atau dependency baru.
