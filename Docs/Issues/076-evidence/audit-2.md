# Audit 2/3 — Keamanan URL dan Aksesibilitas

Tanggal: 27 November 2026

## Pemeriksaan

- Urutan kandidat alamat adalah `ssl`, lalu `url`.
- Hanya URL absolut `http:`/`https:` dengan hostname yang diterima.
- URL dengan username/password tersemat ditolak.
- Protokol `javascript:`, `data:`, `file:`, URL relatif, dan domain tanpa protokol ditolak.
- Port, path, query, dan hash dipertahankan dari hasil normalisasi `URL`.
- Nama Site dan domain dirender melalui interpolasi Vue, tanpa `v-html`.
- Tautan memakai `target="_blank"`, `rel="noopener noreferrer"`, `aria-label`, `title`, serta focus ring.

## Hasil

- Utility URL: 12 tes PASS.
- Render DOM cell: 5 tes PASS, termasuk escaping markup dan atribut tautan.
- Tidak ditemukan tautan aktif untuk alamat kosong/tidak valid.
