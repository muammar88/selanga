# Bukti Issue 066

Tanggal: 26 November 2026.

Screenshot dibuat dengan Chrome headless melalui Vite dev server, bukan build produksi. Harness
sementara merender komponen `SessionInfoBar` asli dengan role dan breadcrumb contoh, lalu dihapus
setelah pengambilan gambar.

- `session-admin-360x800.png`: pesan administrator dan breadcrumb bertumpuk, teks membungkus tanpa
  terpotong.
- `session-admin-768x900.png`: layout tablet bertumpuk dengan label breadcrumb panjang tetap utuh.
- `session-admin-1440x900.png`: pesan di kiri dan breadcrumb di kanan tanpa surface strip terpisah.
- `session-admin-dark-1440x900.png`: pemeriksaan keterbacaan pada latar gelap.
- `session-employee-360x800.png`: pesan pegawai pada lebar sempit.

Batas bukti: screenshot memakai role dan navigasi fixture. Screenshot ini membuktikan render
komponen dan responsivitas CSS, bukan sesi API nyata atau isi dashboard terautentikasi penuh.
