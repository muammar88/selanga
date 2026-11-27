# Runbook Issue 073

## Urutan rilis schema dan aplikasi

1. Backup database dan private storage.
2. Verifikasi database target bukan database uji.
3. Jalankan migration additive `20261127160000_administrator_platform_073`.
4. Deploy Backend yang sudah sinkron dengan Prisma Client baru.
5. Deploy Frontend.
6. Jalankan `sync-production-navigation` existing setelah route/registry kompatibel.
7. Siapkan worker mobile-build terpisah. Jangan menjalankan worker pada setiap replika API.
8. Administrator melakukan login ulang satu kali karena token legacy ditolak.

Jangan menjalankan reset DB, full demo seed, atau `db push` terhadap database aplikasi.

## Environment nonrahasia

Nama variabel tersedia di `Backend/.env.example`:

- `MFA_ENCRYPTION_KEY`, `MFA_ENCRYPTION_KEY_VERSION`
- `ADMIN_COOKIE_DOMAIN`, `PLATFORM_TIMEZONE`, `TRUST_PROXY`
- `PRIVATE_STORAGE_ROOT`
- `MOBILE_SOURCE_ROOT`, `MOBILE_APP_API_URL`
- `FLUTTER_BIN`, `ANDROID_HOME`
- `SELANGA_ANDROID_KEYSTORE_PATH`
- `SELANGA_SIGNING_IDENTITY`, `SELANGA_SIGNING_FINGERPRINT`

Nilai key/password hanya boleh berada di secret manager atau mount privat worker.

## 2FA

- Key MFA harus berbeda dari JWT secret dan dibackup terpisah.
- Jangan menonaktifkan enforcement backend setelah akun memakai 2FA.
- Kehilangan key membuat verifikasi fail closed; pulihkan key atau gunakan prosedur operator terverifikasi.
- Kehilangan perangkat: gunakan salah satu recovery code.
- Respons recovery hilang: tunggu step TOTP berikutnya, lalu regenerate recovery dari modal aktif.
- Rotasi key memerlukan prosedur re-enkripsi secret aktif yang teruji; jangan mengganti key langsung.

## Pembayaran

- Nominal adalah rupiah bulat string, bukan angka floating point.
- Confirm dan cancel tidak dapat dilakukan bersamaan; server memakai lock sekolah lalu payment.
- Preview stale harus dimuat ulang dan ditinjau, bukan auto-confirm.
- Pembayaran confirmed immutable. Koreksi salah input dilakukan melalui rekonsiliasi terpisah, bukan delete.
- Bukti berada di `private-storage`; backup bukti bersama database.

## Worker APK

Perintah native:

```powershell
cd D:\PROJECT\Selanga\Backend
npm.cmd run build
npm.cmd run start:mobile-build-worker
```

Worker memerlukan:

- PostgreSQL yang sama dengan API dan schema terbaru.
- Source `Mobile` yang dapat dibaca.
- Flutter/Dart, JDK, Android SDK/build-tools, dan `aapt`/`apksigner`.
- Keystore uji/produksi dan fingerprint signer.
- `MOBILE_APP_API_URL` HTTPS untuk produksi.

Operasi:

- Satu worker global memakai PostgreSQL advisory lock pada koneksi khusus.
- Job `RUNNING` lama menjadi `INTERRUPTED` hanya setelah lock global berhasil diperoleh.
- Timeout default: total 90 menit, tanpa progres 15 menit.
- Saat lock hilang/timeout, process tree dihentikan dan artefak tidak dipublikasikan.
- Log, workspace, source snapshot, dan APK berada di private storage.
- Job gagal tidak mengganti APK sukses terakhir.

Recovery:

1. Hentikan enqueue baru.
2. Hentikan worker secara graceful.
3. Periksa job `RUNNING`/`INTERRUPTED`, child process, workspace, dan log.
4. Pertahankan signing key, versionCode reservation, artefak sukses, dan audit.
5. Retry membuat job baru dengan request key/versionCode baru.

Rollback:

- Hentikan worker.
- Pertahankan schema additive, log, artefak, dan key.
- Jangan menghapus riwayat atau signing identity yang sudah didistribusikan.
