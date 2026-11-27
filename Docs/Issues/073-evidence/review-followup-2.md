# Follow-up Review 2 — Timeout, Shutdown, dan Timezone

Tanggal: 27 November 2026

## 1. Satuan timeout APK

Penyebab: helper `minutes` meneruskan nilai environment mentah ke helper milidetik, sehingga `90` dan `15` tidak dikalikan 60.000.

Perbaikan:

- `MOBILE_BUILD_TOTAL_TIMEOUT_MINUTES=90` menjadi `5.400.000 ms`.
- `MOBILE_BUILD_INACTIVITY_TIMEOUT_MINUTES=15` menjadi `900.000 ms`.
- Timeout verifikasi memakai aturan konversi yang sama.

Regression test memverifikasi opsi aktual yang dikirim ke process runner.

## 2. Shutdown worker

Perbaikan:

- Toolchain memiliki jalur `shutdown()` eksplisit.
- Shutdown menghentikan process tree aktif dan menunggu group benar-benar hilang.
- Setelah shutdown dimulai, toolchain menolak memulai proses baru.
- Worker menandai state shutdown, menghentikan loop, menunggu job aktif membersihkan workspace, lalu aplikasi ditutup.
- SIGINT/SIGTERM memanggil `worker.shutdown()` sebelum `app.close()` dan `process.exit()`.
- Jika process tree tidak dapat dipastikan berhenti, worker tetap hidup dan menahan lock; operator harus memastikan proses berhenti.

Regression test mencakup shutdown saat parent+grandchild aktif dan memastikan promise shutdown belum selesai sebelum run loop aktif selesai.

## 3. Timezone grafik pendaftaran

Penyebab: `timestamp without time zone` diperlakukan langsung sebagai waktu lokal.

Perbaikan SQL:

```sql
(("created_at" AT TIME ZONE 'UTC') AT TIME ZONE <PLATFORM_TIMEZONE>)
```

Nilai UTC tersimpan ditafsirkan sebagai UTC terlebih dahulu, baru dikonversi ke bulan kalender platform.

Regression test memastikan SQL memuat dua langkah timezone dan parameter zona platform.

## Hasil

- 3 suite regression terarah terbaru: PASS.
- 9 tes terarah terbaru: PASS.
- Full Backend tanpa process-runner suite: 174 suite PASS, 2 integration suite skip; 1.334 tes PASS, 12 skip.
- Process-runner suite terpisah: PASS (4 tes, termasuk timeout/lock-loss/shutdown).
- Backend TypeScript check dan rebuild: PASS.
