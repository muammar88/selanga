# Audit 2/3 — Keamanan, Transaksi, Concurrency, Data Lama

## Temuan dan tindakan

1. **Urutan lock challenge 2FA tidak konsisten.**
   Verify mengunci challenge sebelum admin, sedangkan disable mengunci admin lalu challenge. Ini dapat menghasilkan deadlock.
   Perbaikan: semua lifecycle sensitif kini mengunci Admin lebih dahulu, lalu challenge.

2. **Audit upload bukti pembayaran berada di luar transaksi DB.**
   Mutasi file/DB dapat committed lalu endpoint gagal karena audit.
   Perbaikan: audit proof ditulis pada transaksi yang sama dengan metadata bukti dan revision.

3. **Heartbeat worker dapat menghasilkan promise rejection tanpa handler.**
   Perbaikan: heartbeat dan penulisan log streaming menangkap kegagalan; loop worker menangkap kegagalan per job agar worker tidak mati.

4. **Kegagalan audit status build gagal dapat menggagalkan persistensi status FAILED.**
   Perbaikan: status FAILED dipersist terlebih dahulu, audit failure menjadi best effort; status COMPLETED tetap atomic dengan audit.

5. **Fingerprint signer belum wajib dalam readiness.**
   Perbaikan: signing identity dan fingerprint wajib pada readiness/enqueue, dan worker mencocokkan fingerprint APK dengan snapshot.

6. **Legacy access token administrator dapat lolos guard lama.**
   Perbaikan: token sekarang wajib memiliki type/audience/issuer/security version/MFA proof; token legacy ditolak dan memerlukan login ulang.

7. **Refresh profil menggunakan secret akses.**
   Perbaikan: access dan refresh memakai secret masing-masing melalui satu pemilik sesi administrator.

8. **Response recovery/verify yang hilang tidak memiliki jalur pemeriksaan server.**
   Perbaikan: modal memeriksa status 2FA setelah kegagalan enable; LoginView memeriksa profil sesi setelah verify ambigu dan tidak mengaktifkan state lokal.

## Batas pembuktian

- PostgreSQL native terisolasi tidak tersedia (`DATABASE_URL_INTEGRATION` unset, service/psql native tidak ditemukan). Race payment, challenge, dan seed dua kali pada DB nyata belum dijalankan.
- Tidak ada Docker lokal yang dipakai.
- Build tetap belum dijalankan pada putaran ini.
