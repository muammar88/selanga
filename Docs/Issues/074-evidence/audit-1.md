# Audit 1/3 — Kelengkapan Arsitektur

## Pemeriksaan

- Alur diperiksa dari UI Daftar Sekolah → enqueue API → snapshot API → antrean PostgreSQL → worker → private artifact/log → API download.
- Worker existing ditemukan sebagai entry point mandiri; tidak ada worker kedua.
- API build context sekarang root dan menyalin source `Mobile` ke image read-only.
- Builder hanya membawa Backend worker + dependency, Flutter/Android/JDK, dan cache.
- Compose memakai `private_build_data` yang sama untuk API dan builder.
- `flutter_builder` tidak memiliki port publik, Docker socket, atau mode privileged.

## Temuan yang langsung diperbaiki

1. **Readiness API masih bergantung pada secret keystore.**
   Perbaikan: validasi API dipisahkan menjadi metadata publik identity + fingerprint SHA-256. Secret keystore hanya diperiksa helper signing runtime builder.

2. **UI masih menyebut “Signing siap” seolah toolchain builder telah diperiksa.**
   Perbaikan: label menjadi “Metadata signer” dan UI menjelaskan builder memeriksa toolchain/secret saat job berjalan.

3. **Snapshot workspace belum dibandingkan dengan hash job.**
   Perbaikan: `copyToWorkspace()` menghitung ulang manifest deterministik dan gagal sebelum kompilasi bila berubah.

## Hasil

- Enqueue API tanpa keystore lulus regression test.
- Snapshot valid dan snapshot yang dimutasi memiliki regresi terpisah.
- Static test memastikan source Mobile, shared volume, service terpisah, toolchain pin, dan build context.
- Build counter tetap 0 pada audit.
