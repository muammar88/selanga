# Operasi Constraint Rentang Tahun Ajaran

Migrasi `20261119200000_add_tahun_ajaran_date_range_check` menambahkan
`TahunAjaran_date_range_check` dengan mode `NOT VALID`. Constraint ini langsung
memeriksa setiap `INSERT` dan `UPDATE` baru, tetapi tidak mengubah atau memaksa
validasi data lama.

## Audit data lama

Jalankan query baca-saja berikut pada database yang akan diperiksa:

```sql
SELECT id, sekolah_id, start_date, end_date
FROM "TahunAjaran"
WHERE end_date < start_date;
```

Perbaiki setiap hasil berdasarkan sumber data yang sah. Jangan menukar tanggal
secara otomatis dan jangan menjalankan koreksi pada database produksi tanpa
persetujuan operator.

## Validasi seluruh data setelah perbaikan

Setelah audit tidak lagi menemukan rentang terbalik dan data lama sudah
diperbaiki:

```sql
ALTER TABLE "TahunAjaran"
VALIDATE CONSTRAINT "TahunAjaran_date_range_check";
```

## Rollback

```sql
ALTER TABLE "TahunAjaran"
DROP CONSTRAINT "TahunAjaran_date_range_check";
```

Rollback melepas perlindungan database terhadap rentang tanggal terbalik.
Rollback hanya boleh dijalankan sebagai prosedur operasi yang disetujui.
