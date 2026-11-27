# Audit 2/3 — Keamanan dan Kegagalan

## Pemeriksaan

- API environment tidak memuat keystore path/password/key password.
- Builder menerima secret melalui Compose secret/read-only mount dan environment runtime.
- Image builder tidak menerima password melalui ARG/COPY.
- Signing identity dan fingerprint builder harus sama dengan snapshot job.
- APK tetap diverifikasi terhadap package/version/label/signature/fingerprint.
- Asset logo/icon diverifikasi terhadap SHA-256 dari snapshot.
- Snapshot hilang, berubah, atau berisi hash asset yang tidak tersedia akan gagal sebelum Flutter.
- Advisory lock, process-tree termination, shutdown, dan recovery worker memakai implementasi existing Issue 073.

## Temuan yang langsung diperbaiki

1. **Folder keystore runtime belum dikecualikan eksplisit dari build context.**
   Perbaikan: `Flutter_builder/secrets` ditambahkan ke root `.dockerignore` dan `Dockerfile.dockerignore`; static test mengunci aturan ini.

2. **Signer hanya dibandingkan pada output APK.**
   Perbaikan: builder membandingkan public identity/fingerprint pada snapshot sebelum toolchain dijalankan, kemudian tetap memeriksa certificate APK setelah build.

3. **Asset tenant belum memiliki pemeriksaan integritas langsung.**
   Perbaikan: byte asset di-hash dan dibandingkan dengan snapshot; test memastikan asset sekolah B ditolak jika memakai hash sekolah A.

## Batas

- Runtime permission volume, secret mount, dan akses lintas container belum diuji karena Docker lokal dilarang.
- PostgreSQL native/container eksternal untuk race lock dan recovery belum tersedia.
- Build counter tetap 0.

## Koreksi pasca-review

Audit awal belum menangkap bahwa `copyFile()` mewarisi mode `0444`. Worker sekarang menormalisasi owner write pada workspace setelah snapshot dan sebelum asset diganti; regresi `copyFile()` read-only ditambahkan dan lulus di Windows serta Linux non-root. Source Mobile/snapshot tetap read-only.
