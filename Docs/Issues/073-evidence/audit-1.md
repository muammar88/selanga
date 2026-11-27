# Audit 1/3 — Kelengkapan Requirement

## Temuan dan tindakan

1. **OTP/URI/keystore belum tercakup masker request logger.**
   Ditemukan pada `LoggingInterceptor`: field `totp`, `recoveryCode`, `otpauthUri`, dan signing credential hanya aman jika namanya mengandung password/secret/token.
   Perbaikan: masker generik dan sanitizer audit diperluas untuk passcode/OTP/TOTP/recovery/otpauth/keystore/signing. Tes masker ditambahkan.

2. **Log administrator terhadap sekolah tidak selalu menyimpan sekolah target.**
   Scope sudah ADMINISTRATOR, tetapi `sekolah_id` dapat kosong pada route `/sekolah/:id`.
   Perbaikan: interceptor mengambil sekolah target dari route sekolah/media dan dari response create sekolah tanpa mengubah scope menjadi SCHOOL. Tes target-school ditambahkan.

3. **Tidak ada jalur UI penyesuaian langganan nonpembayaran.**
   API adjustment sudah ada, tetapi UI hanya memiliki Catat Pembayaran.
   Perbaikan: tombol dan modal Penyesuaian Langganan ditambahkan; alasan wajib, tidak membuat payment.

4. **Input waktu filter belum konsisten dengan zona platform.**
   Perbaikan: batas filter log dan pembayaran ditafsirkan di `Asia/Jakarta` bila tidak memiliki offset; UI memberi keterangan zona.

5. **Request ambigu APK dapat menyimpan konfigurasi dua kali lalu mengganti payload request key.**
   Perbaikan: UI menyimpan pending revision/request key dan mengulang enqueue yang sama sampai job replay ditemukan.

## Hasil

- Tidak ada placeholder `1,234` atau `handleRenewSubscription` kosong pada halaman target.
- Registry administrator memetakan `riwayat_pembayaran_langganan`, `system_log_sekolah`, dan `system_log_administrator`.
- Sekolah tetap memiliki `sistem_log` sendiri.
- Build counter tetap 0 selama putaran ini.
