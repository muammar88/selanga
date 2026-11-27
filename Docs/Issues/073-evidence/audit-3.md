# Audit 3/3 — Integrasi, UI, dan Regresi

## Temuan dan tindakan

1. **Filter System Log sekolah dapat merender tabel kosong bersamaan dengan alert error.**
   Penyebab: `v-else` BaseTable terikat ke form filter yang baru, bukan alert load error.
   Perbaikan: BaseTable memakai kondisi eksplisit `!loadError`; tes retry lulus kembali.

2. **Filter sekolah yang baru belum mencakup aksi/modul/pelaku/hasil/waktu.**
   Perbaikan: filter ditambahkan pada halaman log sekolah dan service mengirim parameter ke endpoint tenant.

3. **Antrean retry interceptor dapat mengulang refresh berulang.**
   Perbaikan: request yang masuk saat refresh berlangsung ditandai `_retry`, seluruh queue diselesaikan saat refresh gagal, dan redirect memakai `/login` administrator.

4. **Preview logo/icon konfigurasi APK belum terlihat di modal.**
   Perbaikan: pratinjau logo/icon privat ditambahkan dengan cookie credentials.

5. **Masa awal sekolah tidak tercatat pada ledger perubahan langganan.**
   Perbaikan: create sekolah menulis `ADJUSTMENT` masa awal dalam transaksi record sekolah; update sekolah umum tidak lagi menulis periode.

## Pemeriksaan integrasi

- Daftar Sekolah → Perpanjang membuka tab `riwayat_pembayaran_langganan` melalui runtime navigation dan membawa ID sekolah melalui session storage.
- Daftar Sekolah → Build APK membuka modal config/progress/history/download.
- Akun platform → Keamanan 2FA muncul; akun sekolah tetap hanya Edit Profil/Logout.
- Login password + challenge OTP → dashboard hanya setelah authenticated.
- Dua tab System Log memakai API berbeda dan state pilihan tab dipisahkan oleh mount per path.
- Ringkasan → Buka Daftar Sekolah memakai `findNavigationLocation` + `requestTabGroup`.

## Keterbatasan visual

Visual browser tidak dapat dibuktikan dengan sesi administrator karena schema baru belum dimigrasikan ke database aplikasi dan tidak ada PostgreSQL uji terisolasi. Screenshot desktop/mobile/light/dark dan keyboard/zoom tetap BELUM DIVERIFIKASI. Build UI DOM/jsdom bukan pengganti bukti visual.
