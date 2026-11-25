# Issue 043 — Lengkapi dummy absensi siswa SMAN 9 Abdya melalui resetdb.ps1

## Tujuan

Setelah pengguna menjalankan `resetdb.ps1`, sekolah **SMAN 9 ABDYA** mempunyai data dummy absensi umum dan mata pelajaran yang lengkap, saling terhubung, dan dapat dibaca melalui fitur aplikasi yang sudah ada. Pengguna tidak perlu menjalankan seed tambahan atau mengisi master data secara manual.

Pekerjaan ini mencakup implementasi, pengujian, dan dokumentasi hasil. Pembuatan issue ini sendiri bukan instruksi untuk langsung mereset database pengguna.

Status implementasi: `SELESAI`.

## Instruksi wajib untuk AI pelaksana

1. Baca issue sampai selesai, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Pertahankan perubahan pengguna dan file yang tidak terkait; jangan reset, clean, atau stash pekerjaan pengguna.
2. **Langsung kerjakan implementasi sampai selesai. Jangan terlalu banyak bertanya.** Keputusan rutin seperti penamaan file, nama dummy, pembagian jadwal, dan penempatan tes diputuskan mengikuti pola repository dan ketentuan issue ini.
3. **Jika masih ada langkah atau checklist dalam cakupan yang belum selesai dan masih dapat dikerjakan, langsung kerjakan.** Jangan berhenti pada rencana, source tanpa verifikasi, atau tawaran untuk melanjutkan. Jika ada hambatan, lanjutkan pekerjaan independen dan laporkan hambatan konkretnya.
4. Bertanya hanya untuk keputusan material terkait produksi, akses, data asli, atau tindakan sulit dibalik yang belum mendapat otorisasi. Implementasi kode sudah termasuk cakupan; reset database kerja pengguna atau produksi tidak termasuk otorisasi issue ini.
5. Telusuri alur reset, seed, relasi, validasi, hak akses, dan pembaca riwayat sebelum mengedit. Reuse helper/pola yang cocok; jangan menambal tampilan agar menampilkan data palsu.
6. Jangan deploy, commit, push, membaca/mengubah database produksi, atau mereset database pengguna. Verifikasi reset hanya pada database lokal/pengujian terisolasi dengan target yang diperiksa terlebih dahulu.
7. **Build hanya satu kali di akhir, setelah seluruh edit, tes, pemeriksaan tipe, dan review selesai. Jangan build di awal, di tengah pekerjaan, atau tiga kali.** Untuk cakupan ini cukup satu `npm run build` di Backend. Tidak perlu build Frontend/Mobile karena tidak ada perubahan aplikasi tersebut yang diminta.
8. Jika build gagal, catat kegagalannya, lakukan perbaikan yang jelas dan verifikasi terarah tanpa build ulang. Jangan mengklaim build berhasil atau artefak lama mewakili source terbaru. Build ulang membutuhkan instruksi baru pengguna.
9. Jangan mencetak password, connection string, secret, atau payload/token QR lengkap dalam log maupun bukti.

## Temuan awal dari source

Periksa ulang karena source dapat berubah setelah issue dibuat.

| Lokasi | Kondisi yang ditemukan |
| --- | --- |
| `resetdb.ps1` | Berpindah dengan `cd Backend`, memanggil `npx prisma migrate reset --force`, lalu `npx prisma generate`. Belum memeriksa exit code tiap proses native secara eksplisit dan pemulihan direktori memakai `cd ..`. |
| `Backend/package.json` | Konfigurasi Prisma seed adalah `ts-node prisma/seed.ts`; Prisma versi 6.19.2. Telusuri perilaku auto-seed reset versi yang terpasang agar seed tidak dipanggil dua kali. |
| `Backend/prisma/seed.ts` | Mengorkestrasi seed sekolah, tahun ajaran, pegawai, kelas, master pelajaran/ruang, dan jadwal. Belum ada paket seed khusus riwayat absensi siswa umum dan pelajaran yang lengkap. |
| `Backend/seeds/sekolah.seed.ts` | Memuat sekolah `SMAN 9 ABDYA` dengan UUID `550e8400-e29b-41d4-a716-446655440000` dan tema `sma9abdya`. Gunakan identitas stabil yang diverifikasi, bukan asumsi sekolah ID 1. |
| `Backend/seeds/tahunAjaran.seed.ts` | Masih berisi contoh tahun 2023/2024 dan ID sekolah numerik. Jangan menganggap tahun tersebut aktif atau sesuai tanggal saat seed dijalankan. |
| `Backend/seeds/subjectSchedule.seed.ts` | Menggunakan guru username `halim`, melewati sekolah bila dependensi tidak tersedia, dan menghapus jadwal guru sebelum membuat ulang. Periksa dampaknya terhadap relasi riwayat dan urutan seed. |
| `Backend/seeds/presensi.seed.ts` | Membuat presensi **pegawai**, bukan riwayat absensi siswa. Ini belum memenuhi kebutuhan issue. |
| `Backend/prisma/schema.prisma` | Riwayat pelajaran ada di `PresensiSiswa`; umum di `PresensiSiswaUmum`. Orang tua/wali wajib untuk siswa; kelas bergantung pada `Stream`. |
| `Backend/src/mobile/absensi/mobile-student-attendance.service.ts` | Pemilik alur scan, validasi jadwal, konteks guru, dan riwayat mobile. Cocokkan dummy dengan kontrak aktual. |
| `Backend/src/sekolah/absensi_siswa/absensi_siswa.service.ts` | Pembaca/pengelola riwayat web; gunakan untuk memeriksa hasil filter, metadata, dan ringkasan. |
| Issue 028, 030, 033, 038, 040–042 | Referensi jenis/jadwal umum, jadwal pelajaran, tahun aktif, QR, metadata riwayat, dan pemisahan area. Ikuti perilaku source aktual, bukan menyalin asumsi lama. |

## Keputusan cakupan

1. Target dummy absensi hanya sekolah **SMAN 9 ABDYA**. Sekolah lain tetap mengikuti seed existing; jangan tambahkan dummy absensi ini ke semua sekolah.
2. Default dataset: **dua kelas, masing-masing 15 siswa dummy, tiga mata pelajaran, minimal dua jenis absensi umum**, serta guru/petugas dan ruang secukupnya. Ini keputusan implementasi issue agar AI tidak perlu bertanya ulang, bukan klaim jumlah yang telah dibuat.
3. Pakai data pendukung existing yang sesuai dalam sekolah target; buat yang belum tersedia. Siswa riwayat dummy memakai identitas demo yang jelas agar tidak tercampur dengan identitas siswa asli. Jangan mengubah identitas/status siswa asli untuk memenuhi kuota.
4. Siapkan tahun ajaran yang mencakup tanggal sekolah saat seed dijalankan. Ikuti aturan tahun aktif/default aplikasi; jangan membuat lebih dari satu tahun aktif atau menonaktifkan tahun existing yang valid tanpa kebutuhan.
5. Riwayat mencakup **30 hari kalender terakhir sampai tanggal sekolah hari ini**, hanya pada hari/jam jadwal yang sesuai dan dalam rentang tahun ajaran terkait. Jangan membuat scan pada waktu yang belum terjadi. Jika rentang melewati pergantian tahun ajaran, batasi ke tahun yang valid atau gunakan relasi tahun yang benar.
6. Semua guru, siswa, wali, kelas, jurusan/kelompok kelas, ruang, jadwal, tahun ajaran, jenis umum, dan riwayat harus konsisten dalam satu sekolah.
7. Gunakan variasi yang dapat diulang, bukan acak tanpa kendali: hadir, izin, sakit, alpa pada alur yang mendukung; umum mengikuti status yang benar-benar didukung alur scan umum. Sediakan contoh tepat waktu/terlambat hanya jika evaluasinya memang didukung kategori tersebut. Jangan menambah enum atau perilaku produk untuk dummy.
8. Sisakan sebagian siswa tanpa catatan pada satu sesi untuk menguji belum scan. **Belum scan bukan otomatis ALPHA.** Jangan mengubah rumus ringkasan aplikasi.
9. Sediakan konteks jadwal untuk mencoba scan pada hari ini bila hari tersebut merupakan hari sekolah. Tidak wajib menyediakan sesi yang selalu terbuka 24 jam atau menjadwalkan hari libur hanya agar demo selalu dapat scan.
10. Tidak ada fitur baru, perubahan UI, migrasi schema, pembayaran SPP, atau notifikasi eksternal yang diperlukan kecuali ada hambatan nyata pada alur yang diminta. Relasi opsional yang tidak dibutuhkan tidak perlu diisi.

## Langkah implementasi berurutan

### Langkah 1 — Telusuri alur dan tetapkan invariant

1. Baca `resetdb.ps1`, konfigurasi seed, orkestrator, schema, seed dependensi, helper timezone/tahun aktif, dan tes seed yang tersedia.
2. Pastikan kapan Prisma generate dan seed terjadi pada reset versi terpasang. Tentukan satu alur reset → client siap → seed lengkap; hindari pemanggilan seed ganda.
3. Periksa urutan seed lain yang mungkin membuat siswa atau menghapus jadwal, termasuk PPDB/SPP. Seed absensi harus berjalan setelah dependensi final tersedia dan tidak dihapus seed berikutnya.
4. Catat unique constraint kedua tabel riwayat dan aturan sekolah, kelas, guru, tahun ajaran, tanggal, serta metadata scan. Gunakan catatan ini untuk implementasi dan tes.

### Langkah 2 — Pastikan dependensi sekolah target tersedia

1. Resolve sekolah menggunakan identitas stabil yang diverifikasi dari seed sekolah. Jika target tidak ditemukan setelah seed sekolah, gagalkan proses dengan pesan jelas; jangan diam-diam skip atau memilih sekolah pertama.
2. Resolve/buat tahun ajaran, Stream, dua kelas, wali, 30 siswa dummy, guru/petugas beserta jabatan wajibnya, tiga mapel, dan ruang sesuai schema dan validasi aplikasi.
3. Jangan memakai ID/index array tetap untuk relasi. Gunakan ID hasil lookup/create dalam sekolah target.
4. Token QR siswa harus valid sesuai kontrak existing dan unik. Jangan mengganti token existing yang valid ketika seed diulang. Jangan kirim notifikasi atau menghubungi wali dummy.
5. Gunakan akun demo existing yang sesuai jika tersedia. Jika perlu akun guru baru, ikuti hashing/otorisasi existing dan dokumentasikan cara mengakses demo sesuai kebiasaan repository tanpa menampilkan secret ke log.

### Langkah 3 — Lengkapi jadwal umum dan pelajaran

1. Resolve/buat dua jenis umum aktif, misalnya kedatangan dan kegiatan pagi, dengan normalisasi nama mengikuti helper existing.
2. Buat jadwal hari sekolah, jam mulai/akhir, dan toleransi umum yang valid. Hindari bentrok yang ditolak aturan aplikasi.
3. Buat jadwal tiga mapel yang mencakup kedua kelas dan terhubung ke tahun ajaran, guru, mapel, dan ruang yang benar. Hindari bentrok guru, ruang, atau kelas.
4. Pastikan guru yang digunakan mempunyai akses melihat/mencatat kelas demo melalui aturan aplikasi existing; jangan memperluas izin endpoint.

### Langkah 4 — Buat riwayat yang konsisten dan aman diulang

1. Buat `PresensiSiswa` berdasarkan siswa kelas dan jadwal mapel yang sesuai, tanggal hari jadwal, status valid, catatan seperlunya, pencatat, dan metadata scan yang sesuai status/alur sebenarnya.
2. Buat `PresensiSiswaUmum` dengan siswa, sekolah, tahun ajaran, jenis umum, tanggal, waktu scan, pegawai pencatat, serta snapshot kelas (`class_name_at_scan`, `class_snapshot_available`) yang benar.
3. Gunakan helper timezone sekolah. Jangan menyamakan timezone komputer dengan sekolah atau membuat tanggal bergeser karena konversi UTC. Bentuk date-only mengikuti konvensi penyimpanan existing.
4. Pola variasi harus deterministik untuk tanggal/konteks yang sama. Waktu terlambat harus benar-benar melewati batas menurut evaluator existing, bukan sekadar diberi label.
5. Hormati unique constraint: pelajaran per siswa + jadwal + tanggal; umum per sekolah + tahun ajaran + jenis + tanggal + siswa. Gunakan upsert/lookup/strategi existing yang tepat untuk masing-masing tabel.
6. Seed khusus dummy dapat dijalankan ulang tanpa menambah duplikat pada konteks yang sama dan tanpa menghapus data asli. Jangan menghapus semua siswa, seluruh riwayat sekolah, atau jadwal guru yang sudah dirujuk riwayat.
7. Jika seed jadwal existing menghalangi pengulangan karena delete lalu create, perbaiki bagian terkait secara terbatas agar referensi tetap aman. Jangan merombak semua seed yang tidak terkait.
8. Gunakan transaksi untuk unit data yang perlu atomik. Laporkan error dengan konteks aman; jangan menelan kegagalan lalu menampilkan sukses.

### Langkah 5 — Hubungkan ke resetdb.ps1

1. Daftarkan seed baru pada orkestrator existing, setelah seluruh dependensi relevan dan pada posisi yang aman terhadap seed berikutnya.
2. Pastikan satu pemanggilan `resetdb.ps1` menghasilkan dummy lengkap otomatis. Jangan menambahkan instruksi manual kedua sebagai solusi utama.
3. Resolve direktori Backend relatif terhadap `$PSScriptRoot`, bukan direktori pemanggil. Pulihkan direktori awal dengan mekanisme PowerShell yang andal dalam `finally`.
4. Periksa `$LASTEXITCODE` segera setelah setiap proses native. Kegagalan migrate/generate/seed harus menghentikan tahap selanjutnya, menghasilkan exit code gagal, dan tidak mencetak pesan selesai sukses.
5. Pertahankan makna reset: perintah ini memang menghapus database target lalu seed ulang. Janji mempertahankan data asli berlaku pada seed ketika dijalankan ulang secara mandiri, **bukan pada operasi migrate reset**. Jelaskan perbedaan ini di dokumentasi.
6. Jangan menjalankan reset pada koneksi default pengguna saat menguji. Jangan mengubah `.env` pengguna. Gunakan override lingkungan khusus proses pengujian dan pastikan nama/host database target merupakan database uji terisolasi sebelum operasi destruktif.

### Langkah 6 — Verifikasi terarah sebelum build

1. Tambahkan tes bermakna mengikuti setup Jest/tes seed existing. Verifikasi pemilihan tenant yang benar meski ID sekolah bukan 1, pembuatan dependensi yang hilang, reuse dependensi existing, relasi konsisten, variasi status valid, dan pengulangan tanpa duplikat/kehilangan data.
2. Uji tanggal dengan clock tetap, termasuk batas bulan/tahun ajaran, hari tanpa jadwal, dan tidak adanya timestamp masa depan. Hindari tes yang gagal hanya karena tanggal komputer berubah.
3. Uji penanganan kegagalan perintah reset secara terarah; gunakan mock proses atau mekanisme tes yang sesuai tanpa mereset database pengguna.
4. Pada database uji terisolasi, jalankan alur `resetdb.ps1` dan buktikan data terbentuk tanpa seed manual tambahan. Jalankan ulang seed khusus absensi pada database yang sama; bandingkan jumlah/identitas dan pastikan tidak ada relasi putus.
5. Verifikasi pembaca riwayat/API existing untuk umum dan mapel: daftar berisi dummy, filter tanggal/tahun/kelas sesuai kontrak, metadata pencatat/snapshot terbaca, dan pembatasan sekolah/guru tetap berlaku. Gunakan tes service/integrasi yang ada; jangan wajibkan perubahan UI hanya untuk pembuktian.
6. Periksa bahwa sekolah non-target tidak mendapat dummy baru dari seed khusus ini dan data existing non-dummy tidak terhapus olehnya.
7. Jalankan tes relevan dan pemeriksaan tipe untuk source aplikasi **serta file seed** sesuai konfigurasi seperti `Backend/tsconfig.seeds.json`. Build Nest saja belum tentu mencakup `seeds/`.
8. Jika database uji tidak tersedia, tetap tuntaskan implementasi dan tes independen; laporkan integrasi reset yang belum terbukti secara spesifik. Jangan klaim reset end-to-end lolos hanya dari mock atau pembacaan source.

### Langkah 7 — Review, satu build terakhir, dan laporan

1. Review diff dan checklist; selesaikan semua hal yang masih dapat dikerjakan. Pastikan tidak ada perubahan unrelated, secret, atau artefak build besar yang tidak perlu.
2. Setelah seluruh edit, tes, dan review selesai, jalankan **satu kali saja** `npm run build` dari `Backend`. Jangan menjalankan script lain yang diam-diam memicu build tambahan.
3. Catat hasil build sebenarnya. Ikuti aturan kegagalan build pada instruksi wajib; jangan mengulang build otomatis.
4. Dokumentasikan cara menjalankan reset, sifat destruktifnya, dataset dummy, sekolah target, akun demo yang dapat digunakan sesuai kebijakan repository, dan hasil verifikasi tanpa secret.
5. Berikan laporan singkat perubahan, tes yang dijalankan, hasil satu build, bukti reset database uji, serta hambatan/pekerjaan yang belum terbukti. Jangan menyebut checklist selesai tanpa bukti.

## Kriteria penerimaan

- [x] Satu `resetdb.ps1` otomatis menghasilkan dummy absensi lengkap di SMAN 9 ABDYA tanpa perintah seed tambahan.
- [x] Sekolah dipilih dengan identitas stabil, tanpa asumsi ID/index tetap.
- [x] Dua kelas, 30 siswa demo beserta wali/QR, tahun ajaran valid, guru/petugas, ruang, dan tiga mapel tersedia.
- [x] Minimal dua jenis umum beserta jadwal valid tersedia; jadwal mapel mencakup kedua kelas.
- [x] Kedua tabel riwayat berisi data realistis sesuai jadwal, tahun ajaran, timezone sekolah, dan batas waktu saat seed.
- [x] Metadata scan/pencatat/snapshot yang diwajibkan kontrak terisi; belum scan tidak otomatis alpa.
- [x] Riwayat dapat dibaca melalui fitur umum/mapel existing dengan filter dan pembatasan akses yang benar.
- [x] Seed khusus dapat diulang tanpa duplikasi atau penghapusan data asli; sekolah lain tidak terkena dummy khusus ini.
- [x] Reset andal dari direktori pemanggil berbeda, memulihkan direktori awal, dan gagal dengan exit code yang benar bila tahap native gagal.
- [x] Tes relevan dan pemeriksaan tipe source/seed telah dilakukan; hasil reset pada database terisolasi dicatat secara jujur.
- [x] Semua pekerjaan dalam cakupan yang masih dapat dikerjakan diselesaikan tanpa banyak pertanyaan.
- [x] Build Backend hanya dipanggil satu kali di akhir; hasil dan keterbatasannya dilaporkan.

## Laporan pelaksanaan

### Implementasi

- Seed baru `Backend/seeds/studentAttendance.seed.ts` berjalan paling akhir pada `Backend/prisma/seed.ts`, setelah master, jadwal, grup, dan pengguna existing siap.
- Sekolah di-resolve dari UUID `550e8400-e29b-41d4-a716-446655440000`, bukan dari ID atau urutan array.
- Dataset mencakup dua kelas `XI MIPA DEMO 1` dan `XI MIPA DEMO 2` berisi 15 siswa masing-masing, 30 wali, 30 QR deterministik, satu guru demo, tiga mapel, dua ruang demo, tahun ajaran aktif, dua jenis absensi umum, serta jadwal Senin-Jumat.
- Guru demo memakai akun `demo.sman9.guru` dan grup akses absensi. Password dummy tidak dicetak dalam log.
- Riwayat pelajaran memakai `PresensiSiswa`; riwayat umum memakai `PresensiSiswaUmum`. Snapshot kelas dan pencatat terisi.
- Seed memakai lookup/upsert berbasis identitas stabil dan `createMany({ skipDuplicates: true })`; tidak menghapus siswa, riwayat, atau jadwal existing.
- Jenis umum existing yang aktif dipakai apa adanya. Jenis existing yang nonaktif tidak diaktifkan dan deskripsinya tidak ditimpa; seed membuat/memakai jenis demo terpisah. Jadwal existing juga tidak diubah toleransinya.
- Kandidat jenis/jadwal demo yang existing tetapi nonaktif dilewati. Seed mencari kandidat bernomor (`Demo SMAN 9`, `Demo SMAN 9 2`, dan seterusnya) atau membuat kandidat berikutnya yang aktif, sehingga riwayat selalu memiliki konteks tujuan yang aktif tanpa mengubah record nonaktif.
- Pola hadir/izin/sakit/alpa, siswa yang dilewati, dan menit scan memakai hash stabil dari tanggal + identitas jadwal + NIS siswa. Tidak ada nomor urut jendela 30 hari yang bergeser.
- `resetdb.ps1` menghitung folder Backend dari `$PSScriptRoot`, generate sebelum operasi destruktif, lalu menjalankan `prisma migrate reset --force --skip-generate`. Seed dijalankan tepat sekali oleh Prisma.
- Reset memeriksa exit code native, memulihkan direktori awal di `finally`, dan keluar dengan kode gagal tanpa mencetak sukses palsu.
- Panduan operasional tersedia di `Docs/Operations/043-reset-dummy-absensi-sman9.md`.

### Verifikasi database terisolasi

Reset diuji melalui `resetdb.ps1` dari direktori `%TEMP%` dengan `DATABASE_URL` yang dijaga menuju `selanga_issue043_test`. Database kerja `selanga_db` tidak direset.

Hasil reset:

- 30 siswa demo dalam dua kelas yang masing-masing berisi 15 siswa.
- Tepat satu tahun ajaran aktif, `Tahun Ajaran 2026/2027`.
- Tiga mata pelajaran pada 10 jadwal milik guru demo.
- Dua jenis umum aktif pada 10 jadwal umum.
- 568 riwayat pelajaran: 404 Hadir, 54 Izin, 58 Sakit, dan 52 Alpa.
- 1.161 riwayat umum, seluruhnya Hadir sesuai status yang didukung alur scan umum.
- Sebagian siswa tetap dilewati secara deterministik pada sesi umum dan pelajaran.
- Snapshot kelas umum tidak tersedia pada 0 record dan timestamp masa depan berjumlah 0.
- Seed absensi dijalankan ulang secara mandiri: 0 riwayat pelajaran baru dan 0 riwayat umum baru.
- Sekolah non-target memiliki 0 siswa dengan prefix `DEMO-SMAN9-`.
- Pada database uji, jenis `Kedatangan Pagi` dan fallback pertamanya sengaja dinonaktifkan dengan deskripsi sentinel, serta seluruh jadwal jenis lama dan fallback diberi status nonaktif dengan toleransi sentinel. Rerun seed mempertahankan seluruh record tersebut, lalu membuat jenis `Kedatangan Pagi Demo SMAN 9 2` dan kandidat jadwal aktif terpisah.

Pembaca service existing juga diuji:

- Web umum dan pelajaran berhasil membaca data November 2026.
- Riwayat mobile guru demo berhasil membaca kelas `XI MIPA DEMO 1`.
- Pencatat dan snapshot kelas terbaca pada halaman pertama yang diperiksa.

### Tes dan pemeriksaan tipe

- Jest seed: 2 suite, 25 tes lulus.
- `tsc -p tsconfig.seeds.json`: lulus tanpa error.
- Tes seed lengkap mencakup pembuatan dependensi, dua kelas 15 siswa, variasi status, snapshot, rerun tanpa duplikat, perlindungan konfigurasi existing, kandidat jenis/jadwal nonaktif, sekolah non-target, dan pola tanggal yang sama saat jendela seed digeser.
- Reset dengan mock `npx.cmd` yang gagal pada exit code 17 menghasilkan exit code script 1 dan tidak mencetak pesan sukses.
- `tsc --noEmit --incremental false` source penuh masih melaporkan error lama pada spec/scratch di luar Issue 043; tidak ada error pada seed baru.

### Insiden verifikasi dan pemulihan

Satu verifikasi ulang awal tidak sengaja memakai `selanga_db` karena path `.env` dihitung dari folder Backend. Seed hanya menambahkan dataset berprefix demo, lalu record tersebut dihapus kembali dalam satu transaksi berdasarkan identitas demo. Pemeriksaan akhir menunjukkan 0 siswa, guru, grup, atau riwayat demo tersisa di `selanga_db`. Tidak ada reset atau penghapusan data non-demo.

### Build final

- Backend `npm run build`: dipanggil tepat 1 kali dan berhasil.
- Artefak: `Backend/dist/main.js`.
- Frontend dan Mobile tidak di-build karena tidak berubah.

### Batas

Tidak ada uji UI browser/perangkat pada issue ini. Pembuktian dilakukan melalui reset database terisolasi, query integritas, dan pemanggilan service pembaca existing. Backend lokal dihentikan sementara saat generate Prisma dan dinyalakan kembali setelah build.
