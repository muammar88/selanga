# Pembelajaran & Eksperimen

## Arsitektur Modul Pembayaran SPP (Sumbangan Pembinaan Pendidikan)

Modul SPP dirancang menggunakan pola **Snapshotting** (pemisahan antara konfigurasi/referensi dengan data tagihan historis).

### Konsep Dasar:
1. **Pengaturan SPP sebagai Referensi Utama**: 
   Data di tabel `Spp` (Pengaturan SPP per level) hanya bertindak sebagai master referensi. Data ini bisa berubah kapan saja sesuai dengan kebijakan sekolah tiap periode/tahun.

2. **Cron Job Generation**: 
   Sistem tidak melihat tabel `Spp` secara langsung untuk melihat sisa tagihan siswa di masa lalu. Sebagai gantinya, terdapat sebuah **Cron Job** yang berjalan otomatis pada tanggal tertentu (misalnya tanggal 1 setiap bulan).
   - Cron Job ini akan melihat daftar siswa yang aktif.
   - Mengambil referensi biaya SPP yang berlaku saat ini untuk tiap siswa.
   - Memasukkan *record* baru ke tabel histori pembayaran (misal `SppSiswa`) sebanyak jumlah siswa, dengan status awal `unpaid` (belum lunas).

3. **Data Historis yang Immutabel**: 
   Pada saat pembuatan tagihan oleh Cron Job, **jumlah nominal tagihan disalin dan disimpan (hardcoded) ke dalam tabel histori**. 
   Hal ini sangat penting karena jika nominal di dalam Pengaturan SPP diubah di kemudian hari, tagihan-tagihan bulan sebelumnya tidak akan ikut berubah (data historis tetap utuh sesuai nominal pada saat tagihan diterbitkan).

---
*Catatan ini akan terus diupdate seiring berjalannya pengembangan aplikasi.*
