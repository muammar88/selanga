# Operasi Audit Data Permit Bertumpang Tindih

Dokumen ini menyediakan query baca-saja untuk memeriksa data lama sebelum
rollout Issue 012. Query tidak mengubah, menghapus, menggabungkan, atau memilih
permit pemenang. Keputusan atas data lama tetap berada pada pemilik data.

## Pemeriksaan wajib sebelum rollout

Jalankan query berikut pada salinan atau database yang telah disetujui operator.
Jangan menjalankan audit ke database produksi tanpa prosedur operasional yang
berlaku.

### Pasangan permit overlap

```sql
SELECT
  a.id AS permit_a_id,
  b.id AS permit_b_id,
  a.sekolah_id,
  a.pegawai_id,
  a.start_permit_date AS a_start,
  a.end_permit_date AS a_end,
  b.start_permit_date AS b_start,
  b.end_permit_date AS b_end
FROM "Permit" a
JOIN "Permit" b
  ON a.sekolah_id = b.sekolah_id
 AND a.pegawai_id = b.pegawai_id
 AND a.start_permit_date <= b.end_permit_date
 AND a.end_permit_date >= b.start_permit_date
WHERE a.id < b.id
ORDER BY a.sekolah_id, a.pegawai_id, a_start, b_start;
```

`a.id < b.id` mencegah pasangan yang sama muncul dua kali. Perbandingan
`<=`/`>=` sesuai aturan create: tanggal awal dan akhir sama-sama inklusif.

### Rentang tanggal terbalik

```sql
SELECT
  id,
  sekolah_id,
  pegawai_id,
  start_permit_date,
  end_permit_date,
  type
FROM "Permit"
WHERE start_permit_date > end_permit_date
ORDER BY sekolah_id, pegawai_id, id;
```

### Tenant permit tidak sesuai dengan tenant pegawai

```sql
SELECT
  p.id AS permit_id,
  p.sekolah_id AS permit_sekolah_id,
  pegawai.sekolah_id AS pegawai_sekolah_id,
  p.pegawai_id,
  p.start_permit_date,
  p.end_permit_date
FROM "Permit" p
JOIN "Pegawai" pegawai ON pegawai.id = p.pegawai_id
WHERE p.sekolah_id <> pegawai.sekolah_id
ORDER BY p.sekolah_id, p.id;
```

## Tindak lanjut

- Audit hasil sebelum rollout dan minta pemilik data menentukan tindakan untuk
  setiap data lama yang bermasalah.
- Perubahan Issue 012 hanya mencegah benturan baru. Kode tidak memperbaiki data
  lama secara otomatis.
- Semua penulis runtime baru untuk `Permit` wajib memakai transaksi yang sama:
  kunci baris `Pegawai` berdasarkan `id` dan `sekolah_id`, periksa overlap,
  lalu insert dengan transaction client yang sama.
- SQL manual, job eksternal, atau penulis di luar aplikasi tidak otomatis
  terlindungi oleh lock tersebut.
