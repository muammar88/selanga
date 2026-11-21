# Bukti Issue 022

## Implementasi login

- `login-ringkas-390x844.png`: form login tanpa divider/biometrik; label Masuk
  dan panah berada dalam satu grup terpusat.
- `login-ringkas-320x640-text15.png`: layout kecil dengan text scale 1,5 dan
  konten yang tetap dapat digulir.

## Verifikasi backend dan API

- Database: PostgreSQL native Laragon 14.5, database development
  `selanga_db`.
- Backend: proses Nest native pada port 3000; bukan Docker.
- Origin LAN: `http://192.168.1.3:3000`.
- Sekolah: `SMAN 9 ABDYA`,
  UUID `550e8400-e29b-41d4-a716-446655440000`.
- Akun development yang diuji: `budi1` / `budi123`.
- Login Mobile: HTTP `201`, sesi lengkap, nama `Budi Santoso`, UUID sekolah
  cocok.
- Logout API: HTTP `201`, `revoked=true`.
- Kedua `MobileSession` pengujian tercatat sudah memiliki `revoked_at`.
- Token, password hash, dan secret tidak disimpan di bukti.

## Konektivitas dan pengujian perangkat

- Perangkat: Samsung `SM-A165F`, Android 16.
- Ping dari HP ke `192.168.1.3`: berhasil, sekitar `3,63 ms`.
- HTTP dari HP ke backend LAN: port dapat dijangkau.
- `device-login-before.png`: APK final sebelum login.
- `device-dashboard-after-login.png`: login APK berhasil dan dashboard terbuka.
- `device-account-scroll.png`: identitas `Budi Santoso` dan sekolah
  `SMAN 9 ABDYA` dari sesi nyata.
- `device-after-logout.png`: logout berhasil dan kembali ke halaman login
  dengan pesan sesi berakhir.

## Pemeriksaan source

- `flutter analyze --no-pub`: tidak ada temuan.
- 34 tes login, config, auth API, sesi, dan routing lulus.
- Tes memeriksa pusat bounding box gabungan label + ikon pada 320, 390, dan
  800 logical pixel, termasuk keadaan loading.
- Tes memastikan `atau`, tombol sidik jari, ikon sidik jari, dan semantik
  biometrik tidak lagi tersedia.

## Build final

- Percobaan: **1/1**.
- Perintah: `flutter build apk --debug --dart-define-from-file=config/local-device.json`.
- Hasil: berhasil, exit code `0`, Gradle `44,1s`.
- APK: `Mobile/build/app/outputs/flutter-apk/app-debug.apk`.
- Ukuran: `179.210.433` byte.
- SHA-256:
  `5CFA7BEF5C7DDA35393A2C5F7E339F5CCFE19CA59C465FBC26B63EE38F477642`.
- Perangkat menerima package `id.selanga.selanga_mobile`, versionName `1.0.0`,
  versionCode `1`.
