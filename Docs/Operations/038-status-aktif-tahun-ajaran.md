# Operasi Status Aktif Tahun Ajaran

Migrasi `20261123100000_add_tahun_ajaran_active` menambahkan kolom
`TahunAjaran.active` non-null dengan default database `false`, lalu memasang
partial unique index `TahunAjaran_one_active_per_school`. Data lama tetap
nonaktif; operator sekolah harus memilih tahun ajaran default setelah rilis.

## Kontrak API

Endpoint existing tetap digunakan:

- `POST /sekolah/:uuid/tahun-ajaran`
- `PUT /sekolah/:uuid/tahun-ajaran/:id`
- `GET /sekolah/:uuid/tahun-ajaran/options`

`active` hanya menerima boolean JSON `true` atau `false`. Nilai `null`, string,
angka, atau string kosong ditolak dengan HTTP 400. Identitas sekolah selalu
diambil dari sesi terautentikasi, bukan payload atau ID URL target.

Aturan mutasi:

- Create tanpa `active` dianggap `true`; create dengan `active: false` tidak
  mengubah tahun ajaran aktif sebelumnya.
- Update tanpa `active` mempertahankan status tersimpan.
- `active: true` menonaktifkan tahun ajaran aktif lain hanya pada sekolah yang
  sama, lalu mengaktifkan target dalam satu transaksi.
- `active: false` hanya menonaktifkan target. Sekolah boleh memiliki nol tahun
  ajaran aktif.
- Status aktif tidak harus cocok dengan tanggal hari ini. Validasi rentang
  tahun ajaran, absensi, dan PPDB tetap menggunakan aturan tanggal masing-masing.

Respons list/detail/create/update memuat `active`. Opsi tahun ajaran memuat
`active`, dan mempertahankan alias `is_current = active`. `current_count` adalah
jumlah tahun aktif milik sekolah, sehingga nilainya 0 atau 1.

Saat tahun ajaran atau statusnya diubah, service mengunci baris `Sekolah` dengan
`FOR NO KEY UPDATE`, lalu tahun ajaran, lalu jadwal terkait. Mode lock sekolah ini
tetap menyerialkan mutasi tahun ajaran, tetapi kompatibel dengan `FOR KEY SHARE`
yang dibutuhkan PostgreSQL saat absensi menyisipkan relasi foreign key ke sekolah.

## Audit dan migrasi

Sebelum menerapkan migrasi, periksa ketersediaan kolom melalui metadata. Query
yang membaca `active` belum dapat dijalankan sebelum kolom tersedia.

```sql
SELECT is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'TahunAjaran'
  AND column_name = 'active';
```

Setelah migrasi berhasil, jalankan query audit baca-saja berikut. Hasilnya harus
kosong karena data lama sengaja berstatus nonaktif dan invariant hanya mengizinkan
satu record aktif per sekolah.

```sql
SELECT sekolah_id, COUNT(*) AS active_count
FROM "TahunAjaran"
WHERE active = true
GROUP BY sekolah_id
HAVING COUNT(*) > 1;
```

Terapkan migrasi dengan prosedur deploy biasa:

```text
npx prisma migrate deploy
```

Jangan mengaktifkan record lama secara otomatis. Pilih satu tahun ajaran melalui
switch setelah aplikasi dirilis.

## Rollback

Rollback berikut menghapus indeks lalu kolom. Konsekuensinya seluruh konfigurasi
tahun ajaran aktif hilang dan aplikasi versi baru tidak dapat berjalan sampai
source lama dipulihkan. Rollback hanya boleh dilakukan sebagai prosedur operasi
yang disetujui dan setelah backup.

```sql
DROP INDEX IF EXISTS "TahunAjaran_one_active_per_school";
ALTER TABLE "TahunAjaran" DROP COLUMN IF EXISTS "active";
```
