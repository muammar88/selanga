# Reset Database dengan Dummy Absensi SMAN 9 Abdya

## Peringatan

`resetdb.ps1` bersifat destruktif. Script menghapus seluruh isi database yang
ditunjuk `DATABASE_URL`. Urutannya adalah generate Prisma Client terlebih
dahulu, lalu satu `prisma migrate reset` yang menerapkan migrasi dan menjalankan
seed lengkap. Jangan jalankan terhadap database produksi.

Hentikan proses backend sebelum reset agar Prisma dapat mengganti query engine
pada Windows. Jika `prisma generate` gagal, script berhenti sebelum database
dihapus.

Jika muncul `EPERM` saat mengganti `query_engine-windows.dll.node`, engine
Prisma masih dipakai oleh backend, Prisma Studio, atau proses lain. Hentikan
proses proyek yang memakainya, lalu jalankan ulang reset. Jangan menghapus DLL
atau memaksa reset melewati kegagalan generate. Pesan gagal generate pada
`resetdb.ps1` menegaskan bahwa database belum di-reset.

Seed tab sekolah dan tab administrator sekarang mencari record berdasarkan
`path` sebelum menambahkan tab yang belum ada. `skipDuplicates` saja tidak
melindungi tabel ini karena `path` belum memiliki unique constraint. ID dan
metadata tab existing dipertahankan. Jika sudah ada beberapa tab dengan path
yang sama, seed berhenti dengan pesan ambigu; jangan menghapus tab tersebut
tanpa memeriksa referensi menu dan hak aksesnya.

Seed tab memakai transaksi `Serializable`. Jika dua seed berjalan bersamaan,
PostgreSQL dapat membatalkan salah satunya dengan serialization conflict.
Transaksi yang gagal rollback; seed berikutnya memakai path yang sudah ada.
Perbaikan ini mencegah duplikat baru dan tidak membersihkan duplikat lama
secara otomatis.

## Menjalankan reset

Dari root repository:

```powershell
.\resetdb.ps1
```

Script dapat dipanggil dari direktori lain karena folder `Backend` dihitung
relatif terhadap lokasi script. Seed dijalankan otomatis oleh
`prisma migrate reset`; tidak ada perintah seed manual tambahan.

Kegagalan `prisma generate` mengembalikan exit code gagal dan menghentikan
script sebelum reset. Kegagalan reset atau seed juga mengembalikan exit code
gagal; pada tahap ini database dapat sudah berubah sebagian. Implementasi
script memulihkan lokasi kerja dan `NODE_OPTIONS` pemanggil pada seluruh jalur.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File Backend/test/resetdb-harness.ps1
```

Harness tersebut memakai shim `npx.cmd` dan tidak menyentuh database. Harness
memverifikasi urutan generate/reset, exit code asli, pesan jalur gagal,
NODE_OPTIONS, dan pemanggilan dari direktori lain.

## Dataset dummy

Hanya sekolah dengan UUID berikut yang menerima dataset ini:

```text
550e8400-e29b-41d4-a716-446655440000
```

Nama tampilan: **SMAN 9 ABDYA**.

Dataset yang dibuat:

- Satu guru demo dengan username `demo.sman9.guru` dan grup akses absensi.
- Dua kelas demo, masing-masing 15 siswa.
- Satu wali demo per siswa dan QR siswa yang valid serta deterministik.
- Tahun ajaran aktif yang mencakup tanggal seed.
- Tiga mata pelajaran dengan 10 jadwal mingguan yang mencakup Senin-Jumat.
- Dua jenis absensi umum dengan dua grup jadwal mingguan; masing-masing grup
  memuat Senin-Jumat (10 record harian), sehingga daftar menampilkan dua jadwal.
- Riwayat pelajaran dengan variasi Hadir, Izin, Sakit, dan Alpa.
- Riwayat umum dengan status Hadir yang didukung alur scan umum.
- Sebagian siswa sengaja tidak memiliki catatan pada sesi tertentu untuk
  memastikan belum scan tidak otomatis dihitung Alpa.

Riwayat dibatasi pada 30 hari kalender terakhir, rentang tahun ajaran, hari
jadwal, kalender hari libur, dan waktu seed. Tidak ada scan bertimestamp masa
depan.

## Menjalankan ulang seed secara mandiri

Seed absensi dapat dijalankan ulang tanpa reset dan tanpa membuat duplikat:

```powershell
Set-Location .\Backend
npx ts-node seeds/studentAttendance.seed.ts
```

Pelaksanaan mandiri tidak menghapus siswa, riwayat, atau jadwal existing. Seed
hanya memakai identitas demo stabil pada sekolah target.

Seed juga tidak mengaktifkan kembali, mengubah deskripsi, atau menimpa toleransi
jenis/jadwal absensi existing. Jika nama jenis yang dibutuhkan sudah ada tetapi
nonaktif, seed tidak mengaktifkannya dan mencari kandidat demo aktif
`... Demo SMAN 9`, `... Demo SMAN 9 2`, dan seterusnya. Jadwal existing yang
nonaktif juga dilewati; seed membuat jadwal kandidat aktif dengan nama berbeda.
Nama kandidat dipilih untuk seluruh Senin-Jumat agar satu hari nonaktif tidak
memecah jadwal baru menjadi beberapa nama. Hari baru dengan pengaturan sama
disimpan dalam satu grup. Jika jadwal baru sebagian sudah ada dalam grup dengan
pengaturan yang identik, hari yang kurang ditambahkan ke grup tersebut. Jadwal
existing yang berbeda toleransi atau pengaturan lainnya tetap dipertahankan
terpisah. Seed tidak memindahkan atau menggabungkan grup existing secara massal.
Hasil `generalScheduleCount` menghitung grup yang dipakai, sedangkan
`generalScheduleDayCount` menghitung record hari yang dipakai.
Pola hadir/izin/sakit/alpa dan siswa yang dilewati dihitung dari hash stabil
tanggal + identitas jadwal/siswa, sehingga tanggal yang sama tetap memiliki
pola yang sama ketika seed dijalankan pada hari berbeda.

## Verifikasi

Setelah reset, login sebagai guru demo atau admin sekolah dan buka:

- **Absensi Siswa** untuk riwayat umum dan riwayat mata pelajaran pada kelas
  demo. Tab riwayat mata pelajaran berada dalam halaman Absensi Siswa, bukan
  submenu terpisah.

Data guru demo tidak mencakup sekolah lain. Jangan menyalin atau menjalankan
script ini terhadap database produksi tanpa prosedur pemulihan yang disetujui.
