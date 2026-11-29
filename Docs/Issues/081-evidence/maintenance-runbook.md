# Maintenance koreksi relasi Issue 081

Hanya operator yang telah diotorisasi boleh menjalankan apply dan resume.
Mapping nyata dan backup tetap di server privat, bukan Git. Script default dry-run.

1. Dry-run dan review mapping eksplisit berdasarkan pegawai, tenant, jabatan lama,
   dan jabatan pengganti. Gunakan kandidat yang sudah disetujui; tidak boleh ambigu.
2. Siapkan backup database yang lolos pg_restore -l dan backup file yang lolos
   tar listing. Folder maintenance hanya dapat dibaca operator/root.
3. Tentukan commit release lengkap yang akan dipush. Jalankan script dari koneksi
   maintenance independen/container khusus yang tidak ikut direstart deployment API.
   Tidak ada Docker socket, port publik, atau keystore yang dibutuhkan container ini.
4. Jalankan (contoh path di dalam container maintenance, bukan nilai production):

```bash
node /maintenance/remediate.cjs \
  --mapping /maintenance/mapping.json \
  --expected-database selanga_db \
  --apply \
  --confirm-database selanga_db \
  --confirm-job '<job-uuid-yang-disetujui>' \
  --confirm-backup /maintenance/database.backup.manifest \
  --confirm-approval ISSUE081_FIX_APPROVED \
  --expected-release '<commit-sha-40-karakter>' \
  --release-file /maintenance/verified-release.json
```

5. Tunggu `MAINTENANCE_HELD` di log. Job dijeda dengan marker tanggal tahun 9999;
   script tetap hidup memegang advisory lock meskipun transaksi UPDATE sudah commit.
   Jangan membuat verified-release.json sebelum rilis benar-benar siap.
6. Push satu release final. Pipeline build dan migrate/deploy normal tetap memakai
   preflight, backup, revision checks dan health checks. Pastikan maintenance
   tetap hidup, dan job sasaran tidak melanjutkan selama rilis berlangsung.
7. Verifikasi backend, frontend, worker, migration 081 applied, composite FK validated,
   serta mismatch nol. Baru tulis receipt secara atomik pada folder privat:

```json
{"action":"resume","jobId":"<job-yang-sama>","revision":"<commit-yang-sama>"}
```

8. Script memeriksa receipt dan database, mengembalikan next_attempt_at ke sekarang,
   lalu menutup koneksi lock. Poll job existing hingga COMPLETED, dan buktikan
   pegawai/sekolah/file tenant yang dipertahankan tetap ada.
9. Jika script mati atau receipt salah, job tetap dijeda. Jangan mengubah job menjadi
   COMPLETED atau menghapusnya. Periksa penyebab, hapus receipt yang salah jika perlu,
   lalu jalankan lagi mapping/expected-release yang sama. Data pegawai yang sudah
   benar tidak ditulis ulang. Apply yang seluruhnya sudah benar dan job tidak
   dalam maintenance menjadi read-only ALREADY_FIXED.

Timestamp maintenance adalah kontrol internal scheduler, bukan perubahan tanggal
bisnis pegawai/sekolah. Source baru juga menolak eksekusi langsung runJob untuk marker ini.
