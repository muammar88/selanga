# Issue 055 - Dukung multiple hari dan ringkas daftar Jadwal Absensi Umum

## Status, tujuan, dan hasil yang diharapkan

- Status: `DONE`; source, migrasi, tes terarah, PostgreSQL integration suite,
  tiga audit, dan satu build Frontend sudah selesai. Batas pemeriksaan visual
  browser 390 px dan error typecheck lama di modul lain tetap dicatat.
- Tanggal: 25 November 2026.
- Cakupan: Jadwal Absensi Umum pada dashboard administrator sekolah, API, penyimpanan, migrasi, dan pengujian terkait.
- Audit implementasi: `3/3`.
- Percobaan build final: `1/1`.

Pengguna ingin mengurangi banyaknya baris pada daftar Jadwal Absensi Umum. Hari pada form harus dapat dipilih menggunakan beberapa checkbox. Satu jadwal dengan pengaturan yang sama berlaku pada seluruh hari yang dipilih dan tampil sebagai **satu baris daftar**.

Contoh hasil:

| Jenis | Nama sesi | Hari | Mulai | Toleransi | Selesai | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Kehadiran Sekolah | Masuk Sekolah | Senin, Selasa, Rabu, Kamis | 07.00 | 10 menit | 07.30 | Aktif |
| Kehadiran Sekolah | Masuk Sekolah | Jumat | 07.00 | 5 menit | 07.15 | Aktif |

Checkbox saja tidak cukup jika hasilnya masih lima baris terpisah. Tujuan utamanya adalah form sekaligus daftar yang lebih ringkas, dengan data dan riwayat tetap aman.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Repository memiliki banyak perubahan lokal. Periksa diff file yang akan disentuh dan pertahankan pekerjaan pengguna. Jangan reset, clean, restore massal, stash, atau menimpa perubahan lain.
2. **Langsung kerjakan implementasi sampai selesai; jangan terlalu banyak bertanya.** Gunakan keputusan perilaku dalam issue ini. Pilih detail teknis rutin berdasarkan pola existing tanpa meminta konfirmasi lagi.
3. Bertanya hanya jika ditemukan keputusan material tentang keamanan, kehilangan data, akses produksi, biaya, atau tindakan sulit dibalik yang belum diizinkan. Keterbatasan browser/database tidak membatalkan pekerjaan source yang masih dapat diselesaikan.
4. Telusuri alur dan dependensi sebelum mengedit. Perbaiki di lapisan pemilik perilaku. Jangan menambah dependency, framework, scheduler, atau endpoint paralel tanpa kebutuhan nyata.
5. **Lakukan tepat TIGA putaran pengecekan seluruh issue sebelum build final.** Audit dilakukan berurutan, bukan tiga implementasi terpisah, bukan tiga build, dan bukan menjalankan semua tes tiga kali.
6. **Pada setiap audit, jika ada pekerjaan tertinggal atau perilaku salah, langsung kerjakan dan verifikasi bagian terdampak.** Jangan berhenti pada daftar saran, menawarkan untuk melanjutkan, atau mencentang pekerjaan tanpa bukti. Perbaikan tidak memulai hitungan audit dari awal.
7. **Build hanya SATU percobaan TOTAL, di AKHIR**, sesudah implementasi, migrasi uji, tiga audit, tes, dan typecheck selesai. Satu-satunya build adalah `npm run build` dari `Frontend` (`npm.cmd run build` pada Windows bila diperlukan). Build gagal tetap memakai jatah `1/1`; jangan mengulang melalui alias atau tool lain.
8. Jangan menjalankan build Backend, Mobile, Docker, `build-only`, `vue-tsc --build`, build IDE, atau memicu CI. Backend diverifikasi dengan tes serta `tsc --noEmit`; Prisma validate/generate dan tes terarah bukan build aplikasi final.
9. Jangan commit, push, deploy, menerapkan migrasi ke produksi, melakukan reset database, menjalankan seed penuh, atau menghapus data nyata. Persiapkan migrasi dan buktikan pada database uji terisolasi. Jangan mencetak kredensial atau isi `.env`.
10. Catat hasil sebenarnya. Jangan menyatakan build Backend lulus karena typecheck lulus. Jangan menyatakan migrasi terbukti jika hanya membaca SQL tanpa menjalankannya pada PostgreSQL uji.

## Temuan awal yang harus diverifikasi ulang

Temuan berasal dari pembacaan source saat issue dibuat. Isi database aktual belum diaudit. Jangan menganggap data pengujian atau kondisi pada issue lama masih sama.

| Lokasi | Perilaku/perhatian |
| --- | --- |
| `Backend/prisma/schema.prisma`, model `JadwalAbsensiUmum` | Satu baris menyimpan satu `day_of_week` integer. Memuat sekolah, jenis, nama, jam, toleransi, dan status. |
| Migrasi `20261121130000_add_jadwal_absensi_umum/migration.sql` | CHECK hari/jam/toleransi, unique per sekolah + jenis + hari + nama normalisasi + jam mulai/selesai, serta FK tenant komposit. Jangan melemahkannya. |
| `Backend/src/sekolah/jadwal_absensi_umum/` | CRUD, validasi, pemetaan konflik, filter, count, dan pagination masih berorientasi satu hari/satu record. |
| `Backend/src/sekolah/jenis_absensi_umum/` | Jenis yang dipakai jadwal tidak boleh dihapus. Pilihan jenis aktif dan pengecualian mempertahankan jenis lama nonaktif harus tetap bekerja. |
| `Frontend/src/modules/Sekolah/JadwalAbsensiUmum/JadwalAbsensiUmum.vue` | Daftar, filter hari/jenis/status, pagination, edit/hapus, dan perlindungan respons request lama. |
| `Frontend/src/modules/Sekolah/JadwalAbsensiUmum/components/JadwalAbsensiUmumFormModal.vue` | Form saat ini memakai select satu hari, submit pending, validasi, serta penanganan gagal/retry. |
| `Frontend/src/modules/Sekolah/JadwalAbsensiUmum/jadwal-absensi-umum.utils.ts` dan `Frontend/src/service/sekolah/jadwal_absensi_umum.ts` | Tipe, payload, helper hari, serta validasi harus diselaraskan. |
| `Backend/prisma/schema.prisma`, model `PresensiSiswaUmum` | Riwayat mengacu ke jenis absensi, siswa, tanggal, dan tahun ajaran; belum mengacu ke ID jadwal. |
| `Backend/src/mobile/absensi/mobile-student-attendance.service.ts` | Scan umum memakai jenis aktif, belum memakai Jadwal Absensi Umum sebagai pembatas hari/jam. Riwayat juga memakai jenis. Pertahankan perilaku tersebut. |
| `Backend/src/mobile/absensi/mobile-employee-attendance.service.ts`, `WorkTime`, `Presensi` | Absensi pegawai adalah alur berbeda. Jangan ikut mengubah waktu kerja atau evaluasinya. |
| Tes jadwal/master di Backend dan Frontend | Gunakan suite existing dan tambahkan bukti perilaku baru, termasuk migrasi dan transaksi pada PostgreSQL. |

## Keputusan perilaku yang sudah ditetapkan

1. Satu jadwal logis mempunyai 1–7 hari, tanpa hari berulang. Senin = 1 sampai Minggu = 7 mengikuti mapping existing. Tampilkan dan kembalikan hari dalam urutan tersebut.
2. Nama sesi, jenis absensi, jam mulai/selesai, toleransi, dan status berlaku bersama untuk seluruh hari dalam jadwal itu. Jika Jumat memiliki pengaturan berbeda, buat jadwal Jumat terpisah.
3. Tambah, detail, edit, aktif/nonaktif, dan hapus bekerja pada **satu jadwal logis lengkap**, bukan diam-diam hanya pada satu hari.
4. Edit hari mengganti seluruh kumpulan hari. Hari baru ditambahkan, hari yang dilepas berhenti menjadi bagian jadwal, dan hari yang masih dipilih dipertahankan. Minimal satu hari wajib tersisa.
5. Edit/hapus perlu menjelaskan semua hari yang terdampak. Untuk mengubah satu hari saja dari jadwal bersama, pengguna melepas hari itu lalu membuat jadwal terpisah. Jangan menambah wizard pemisahan atau bulk editor di luar kebutuhan ini.
6. Filter hari berarti mencari jadwal yang **memuat** hari itu. Jika memilih Senin, baris jadwal Senin–Kamis tetap menampilkan seluruh empat harinya; edit/hapus tetap berdampak ke seluruh jadwal.
7. Pencarian/filter/count/pagination berlaku pada jadwal logis di backend. Jangan mengambil satu halaman record harian lalu menggabungkannya di browser; hasil dan total akan salah.
8. Aturan duplikat lama tetap berlaku **per hari**: sekolah, jenis, nama ternormalisasi, jam mulai dan selesai yang sama tidak boleh muncul dua kali pada hari yang sama, meskipun toleransi/status berbeda atau salah satunya nonaktif.
9. Jam tumpang tindih yang tidak melanggar identitas duplikat lama tetap diperbolehkan. Jangan membuat larangan bentrok global baru.
10. Riwayat absensi, hasil scan, tahun ajaran, kalender/libur, timezone, perhitungan terlambat, dan Alpa otomatis berada di luar perubahan. Tidak ada penulisan ulang riwayat dan tidak ada klaim bahwa jadwal sudah membatasi scan.

## Langkah implementasi berurutan

### Langkah 1 - Audit dependensi dan data sebelum perubahan

1. Baca model/migrasi, service/controller/DTO/entity jadwal, master jenis, form/daftar/service frontend, dan tes terkait. Telusuri pemakaian nama model, tabel SQL, endpoint, dan ID jadwal di source, scripts, seed, serta pemanggil lain.
2. Pastikan kembali apakah sudah ada relasi baru dari riwayat ke jadwal sejak issue ini dibuat. Jika ada, pertahankan ID/FK dan proteksi Restrict; jangan menghapus atau menggabungkan record yang dipakai tanpa pemetaan aman.
3. Catat alur awal: form → validasi → API tenant → transaksi → daftar/count → edit/hapus. Catat perilaku jenis nonaktif, duplikat, error/retry, dan pencatatan aktivitas agar tidak hilang.
4. Bila database pengembangan dapat diakses, lakukan pembacaan agregat seperlunya: jumlah jadwal, kandidat penggabungan, perbedaan toleransi/status, referensi ID, serta data tidak valid. Jangan menampilkan data pribadi atau mengubah database nyata untuk audit.
5. Jika database tidak tersedia, lanjutkan source dan siapkan fixture migrasi realistis. Laporkan bahwa data aktual belum diverifikasi; jangan mengarang hasil audit data.

### Langkah 2 - Tambahkan identitas jadwal bersama tanpa melemahkan constraint

Gunakan struktur existing sejauh cocok. Rancangan acuan sederhana adalah **identitas grup jadwal yang eksplisit + record harian existing sebagai anggota**:

1. Tambahkan model/tabel grup berisi identitas dan sekolah, serta relasi dari record `JadwalAbsensiUmum` ke grup. Nama teknis mengikuti gaya repository. Grup adalah identitas satu baris UI, bukan master jenis baru.
2. Pertahankan record harian dan constraint hari/jam/toleransi/duplikat existing. Tambahkan unique `(grup, hari)` dan FK komposit tenant agar anggota tidak dapat ditautkan ke grup sekolah lain. Sesuaikan index untuk query tenant/grup/hari tanpa menggandakan index.
3. Pengaturan bersama tetap berasal dari record harian existing; jangan menyalinnya lagi ke tabel grup. Service jadwal menjadi satu pemilik yang menulis seluruh anggota secara konsisten dalam transaksi. Periksa bahwa semua jalur tulis relevan melalui aturan tersebut.
4. Semua anggota grup harus mempunyai jenis, nama, normalisasi nama, jam, toleransi, dan status yang sama. Satu grup tidak boleh kosong setelah transaksi selesai. Jangan memilih sembarang anggota untuk menutupi data yang tidak konsisten.
5. Tradeoff rancangan ini: pengaturan masih berulang pada record harian, tetapi ID lama dan constraint database yang sudah benar dipertahankan. Jangan menambah array hari kedua sebagai sumber kebenaran paralel. `days_of_week` pada API dihitung dari anggota.
6. Bila struktur terbaru sudah memiliki abstraksi yang memenuhi perilaku ini, gunakan atau perluas abstraksi itu. Penyimpangan dari rancangan acuan hanya jika audit membuktikan ada desain yang lebih sederhana dengan jaminan data/konkurensi setara; jelaskan keputusan dalam catatan implementasi, tanpa meminta pengguna memilih detail rutin.
7. Jangan menghapus kolom/constraint lama atau merombak model presensi untuk memudahkan implementasi.

### Langkah 3 - Tulis migrasi data lama yang dapat diverifikasi

1. Buat migrasi baru; jangan mengedit migrasi lama yang sudah diterapkan. Penambahan relasi dilakukan bertahap: tambah struktur/kolom → isi relasi → validasi → wajibkan relasi setelah semua record terpetakan.
2. Kelompokkan jadwal lama **hanya** jika sekolah, jenis, nama tampilan, nama ternormalisasi, jam mulai, toleransi, jam selesai, dan status semuanya sama. Hari menjadi anggota grup. Jangan menggabungkan antar sekolah atau hanya berdasarkan nama.
3. Perbedaan nama tampilan/kapitalisasi, toleransi, atau status tetap menghasilkan grup terpisah agar tidak memilih nilai secara sewenang-wenang. Tidak perlu fuzzy matching, perubahan nama, atau normalisasi ulang massal dalam migrasi ini.
4. Jangan hapus record harian lama, mengganti jenis, mengubah jam/status, atau mengubah ID/timestamp lamanya. Tambahkan pemetaan grup secara deterministik agar hasil dapat diaudit.
5. Cek sebelum/sesudah: jumlah record harian dan seluruh nilai lamanya sama, setiap record mempunyai tepat satu grup tenant yang benar, setiap grup tidak kosong, dan tidak ada grup dengan pengaturan campuran.
6. Uji migrasi dari skema sebelumnya memakai database PostgreSQL terisolasi, bukan SQLite/mock. Sertakan fixture beda tenant, beda toleransi/status/jam/jenis, serta beberapa hari identik yang memang harus tergabung.
7. Dokumentasikan pemulihan: backup sebelum penerapan nyata; relasi/grup baru dapat dilepas setelah pembaca/penulis lama dipulihkan dan data aman. Setelah fitur dipakai, record harian baru adalah data sah yang harus dipertahankan. Jangan menjalankan rollback destruktif pada data nyata.

### Langkah 4 - Sesuaikan kontrak API dan transaksi

1. Gunakan endpoint jadwal existing untuk operasi jadwal logis. Payload form memakai `days_of_week: number[]`; detail/list/create/update mengembalikan identitas grup, seluruh hari terurut, dan field bersama beserta ringkasan jenis. Definisikan identitas grup secara jelas dan jangan mencampurnya dengan ID anggota harian.
2. Contoh payload valid:

   ```json
   {
     "jenis_absensi_umum_id": 12,
     "days_of_week": [1, 2, 3, 4],
     "name": "Masuk Sekolah",
     "start_time": "07:00",
     "tolerance_minutes": 10,
     "end_time": "07:30",
     "is_active": true
   }
   ```

   ID 12 hanya contoh. Gunakan jenis nyata pada fixture sekolah uji.

3. Validasi array wajib berisi 1–7 integer unik pada rentang 1–7. Tolak array kosong, duplikat, pecahan, boolean, null, string gabungan, dan nilai di luar rentang. Untuk payload JSON hari harus angka; jangan mengubah `true` menjadi 1. Urutkan setelah validasi.
4. Pertahankan validasi nama, format `HH:mm`, selesai lebih besar dari mulai pada hari yang sama, dan toleransi integer 0 sampai durasi. Nilai `0` dan status `false` harus terkirim/disimpan dengan benar.
5. Pertahankan autentikasi admin, kecocokan tenant URL/sesi, query scoped tenant, dan FK tenant. Jangan menerima `sekolah_id`, grup/anggota milik tenant lain, timestamps, atau normalisasi dari body sebagai sumber write.
6. Create menyimpan grup beserta semua hari dalam satu transaksi. Jika satu hari konflik, semuanya batal, termasuk grup baru. Jangan mengirim beberapa POST independen dari frontend.
7. Update mengunci grup tenant yang dituju sebelum membaca/mengubah anggota, lalu memperbarui seluruh perubahan atomik. Pertahankan ID anggota untuk hari yang tetap ada. Lepas anggota hari yang dihapus hanya jika tidak melanggar relasi riwayat nyata yang ditemukan pada audit.
8. Delete mengunci grup yang sama dan menghapus anggota/grup dalam transaksi sesuai FK yang aman. Gunakan urutan lock yang konsisten pada update/delete. Dua edit tidak boleh menghasilkan campuran pengaturan; edit bersamaan hapus tidak boleh menyisakan grup kosong/orphan.
9. Constraint duplikat database tetap menjadi perlindungan utama untuk create/update bersamaan, termasuk antar grup. Precheck untuk pesan ramah boleh ada tetapi tidak menggantikan constraint. Konflik menghasilkan 409 dan rollback seluruh operasi.
10. Pertahankan aturan jenis: create/ganti jenis hanya ke jenis aktif tenant sendiri; edit boleh mempertahankan jenis lama nonaktif. Status efektif tetap status jadwal dan jenis; jangan mass-update jadwal saat master nonaktif. Hapus master yang masih dipakai tetap 409.
11. Query daftar memilih grup berdasarkan tenant/search/jenis/status/keanggotaan hari; count memakai kondisi yang sama. Ambil seluruh anggota grup terpilih meskipun filter hari aktif. Urutan stabil: hari paling awal dalam grup, jam mulai, nama, ID grup. Pagination dilakukan setelah membentuk unit grup yang benar di database.
12. Pertahankan envelope respons existing (`data.list`, `data.total`, dan `data` untuk item). Jangan menambah lapisan `data.data` yang salah. Jika agregasi membutuhkan SQL, gunakan parameter binding Prisma, filter tenant di database, dan jangan memuat seluruh jadwal global ke memori.
13. Audit seluruh pemanggil kontrak lama dan perbarui bersama. Berdasarkan temuan awal, konsumennya adalah halaman admin web; buktikan ulang sebelum mengganti arti ID/payload. Jika ditemukan konsumen eksternal nyata, siapkan transisi kompatibel yang tidak merusak invariant grup, bukan endpoint lama yang masih bebas mengedit satu anggota.
14. Pastikan pencatatan aktivitas existing tetap masuk akal untuk satu aksi jadwal logis. Jangan menambah write per hari dari browser yang membuat log dan operasi terpecah.

### Langkah 5 - Ubah form dan daftar frontend

1. Ganti select hari dengan checkbox Senin–Minggu memakai `fieldset`/`legend` atau semantik setara. Setiap checkbox mempunyai label dan dapat dioperasikan dengan keyboard/Space. Pilihan dapat membungkus ke beberapa baris pada layar kecil.
2. Default tambah boleh tetap Senin mengikuti perilaku awal. Edit harus mencentang seluruh hari yang tersimpan. Tampilkan pesan dekat pilihan bila tidak ada hari terpilih.
3. Beri bantuan singkat: `Pengaturan ini berlaku untuk semua hari yang dipilih. Buat jadwal terpisah jika jam atau toleransinya berbeda.` Jangan menambahkan klaim pembatasan scan/Alpa otomatis.
4. Kirim satu payload dengan array hari. Pertahankan loading pilihan jenis, semua pilihan yang diperlukan, pesan jenis lama nonaktif, validasi, submit pending, dan perlindungan klik ganda.
5. Saat simpan gagal, modal tetap terbuka, checkbox/isian tetap utuh, dan pesan error aman tersedia. Jangan kehilangan pilihan ketika retry atau respons lama datang setelah modal berganti record.
6. Daftar menampilkan satu grup sebagai satu baris; kolom Hari menampilkan semua nama hari berurutan dan dapat membungkus. Jangan menghasilkan badge/baris berlebihan atau overflow horizontal tambahan pada layar sempit.
7. Search/filter/pagination memakai total grup dari API. Setelah filter berubah kembali ke halaman 1. Setelah hapus item terakhir pada halaman akhir, pindah ke halaman valid mengikuti pola existing.
8. Judul/bantuan edit dan konfirmasi hapus menjelaskan nama sesi serta seluruh hari yang terdampak. Render/escape teks pengguna dengan aman. Ketika filter Senin aktif, jangan membuat pengguna mengira hanya Senin yang dihapus.
9. Pertahankan pembedaan write berhasil tetapi refresh gagal agar pengguna tidak mengulang create. Pertahankan guard respons request lama, retry, empty state, loading, focus trap modal, Escape, dan pengembalian fokus.

### Langkah 6 - Jalankan bukti terarah sebelum audit final

Gunakan fasilitas tes existing. Tambahkan tes perilaku yang diperlukan; jangan sekadar menyalin struktur implementasi. Jalankan suite relevan sekali, lalu ulang hanya bagian yang berubah/gagal.

| Skenario | Bukti yang wajib tersedia |
| --- | --- |
| Tambah 1 hari dan beberapa hari | Satu jadwal logis tersimpan dan satu baris tampil; detail/edit berisi semua hari. |
| Array kosong/duplikat/di luar rentang/tipe salah | 400 tanpa write parsial. `true`, null, pecahan, dan string bukan hari valid. |
| Tambah hari, lepas hari, ubah jam/toleransi/status | Seluruh anggota konsisten; hari yang tersisa mempertahankan ID; tidak ada grup kosong. |
| Satu hari konflik di antara banyak hari | 409; tidak ada sebagian hari atau grup kosong tersimpan. Berlaku juga pada update. |
| Dua create duplikat bersamaan | Tepat satu berhasil; constraint PostgreSQL melindungi, tanpa orphan. |
| Dua update / update bersamaan delete | Tidak ada pengaturan campuran, orphan, atau grup kosong; hasil sesuai urutan transaksi. |
| Filter Senin pada jadwal Senin–Kamis | Satu baris dengan seluruh hari; count/pagination benar meskipun banyak grup. |
| Tenant/auth/jenis nonaktif | 401/403/404/409 sesuai kontrak; tidak ada pembacaan/write lintas sekolah; aturan master tetap berlaku. |
| Migrasi data lama | Record/ID/nilai lama utuh; hanya pengaturan identik tergabung; beda status/toleransi/tenant tidak tergabung. |
| Scan dan riwayat umum siswa | Kontrak dan identitas riwayat existing tetap bekerja; tidak ada update/delete riwayat akibat CRUD jadwal. |
| Submit gagal, retry, klik ganda | Pilihan hari tetap utuh; satu request per submit; pesan konflik jelas. |
| Filter aktif lalu edit/hapus | UI menjelaskan seluruh hari terdampak, bukan hanya hari filter. |
| Nama mengandung HTML | Tabel/modal/konfirmasi tetap aman. |
| Desktop dan layar 390 px | Checkbox/label/hari panjang terbaca; keyboard dan modal tetap dapat digunakan. |

Perintah acuan, jalankan dari direktori masing-masing setelah memeriksa konfigurasi aktual:

1. Backend: `npx jest src/sekolah/jadwal_absensi_umum src/sekolah/jenis_absensi_umum --runInBand` beserta tes regresi scan umum yang relevan. Sesuaikan nama file bila source berubah.
2. Backend: `npx tsc --noEmit --incremental false -p tsconfig.build.json`.
3. Backend: Prisma validate/generate sesuai tooling terpasang; jalankan migrasi dan tes constraint/transaksi pada PostgreSQL uji terisolasi. Jangan `migrate reset`, `db push`, atau `migrate dev` terhadap database nyata. Jangan gunakan perintah migrasi yang diam-diam melakukan reset.
4. Frontend: `npx vitest run` dengan path suite jadwal, helper, transport, modal, dan master terkait; hindari menjalankan seluruh suite tanpa alasan.
5. Frontend: `npx vue-tsc --noEmit -p tsconfig.app.json`. Jangan script `type-check` existing karena memakai `--build`.
6. Periksa UI memakai dev server/browser existing jika tersedia tanpa build aplikasi tambahan. Catat batas pembuktian bila browser atau PostgreSQL tidak tersedia. Selesaikan seluruh source/tes yang tetap memungkinkan; status verifikasi yang belum terbukti tetap terbuka.
7. Masalah lama di luar lingkup dicatat dengan file dan bukti. Perbaiki seluruh masalah terkait fitur ini; jangan memperluas refactor ke seluruh aplikasi untuk menghilangkan error lama.

### Langkah 7 - Audit seluruh issue tepat tiga putaran

Pada **setiap putaran**, baca ulang seluruh issue dan cocokkan semua langkah/kriteria dengan diff, source, hasil tes, serta bukti migrasi. Fokus di bawah membantu review; bukan alasan melewatkan bagian lain.

1. **Putaran 1 - Kelengkapan perilaku dan UI.** Periksa checkbox, kontrak payload, satu baris per grup, semua operasi, filter/count/pagination, error/retry, dan aksesibilitas. Langsung kerjakan semua yang tertinggal lalu verifikasi bagian terkait.
2. **Putaran 2 - Data, keamanan, dan konkurensi.** Periksa migrasi/backfill, tenant/FK, keutuhan record lama/riwayat, aturan master, konflik per hari, rollback atomik, lock update/delete, dan pemanggil kontrak lama. Langsung perbaiki temuan dan jalankan bukti terarah yang diperlukan.
3. **Putaran 3 - Pemeriksaan akhir lengkap.** Cocokkan seluruh acceptance checklist dengan bukti setelah perbaikan terakhir, periksa diff agar tidak ada file/secret/generated output tak perlu, dan pastikan jumlah build masih `0/1`. Selesaikan seluruh pekerjaan yang masih dapat dilakukan sebelum build.

Catat per putaran: temuan konkret, tindakan/file, bukti verifikasi, dan kendala nyata. Jika tidak ada temuan, tulis alasan singkat berdasarkan bukti, bukan sekadar `sudah dicek`. Tiga audit tidak mewajibkan tiga kali menjalankan semua tes. Bila perbaikan pada putaran ketiga memengaruhi hasil sebelumnya, verifikasi ulang bagian terdampak dalam putaran yang sama.

### Langkah 8 - Satu build final dan laporan

1. Pastikan semua perubahan source dan pekerjaan non-build yang dapat diselesaikan sudah selesai; audit sudah `3/3`. Jangan memakai build sebagai pemeriksaan awal.
2. Naikkan penghitung percobaan menjadi `1/1`, lalu jalankan **satu kali** `npm run build` dari `Frontend`. Simpan exit code proses asli dan ringkasan output. Pada Windows, pastikan warning stderr yang dibungkus PowerShell tidak keliru dianggap exit code Vite.
3. Jangan build Backend, Mobile, atau build ulang Frontend. Jika gagal, catat error dan status artefak. Perbaikan source masih boleh dilakukan bila jelas, lalu buktikan lewat tes/typecheck tanpa build ulang; laporkan bahwa artefak belum mencakup perbaikan tersebut. Jangan menyatakan build sukses atau selesai penuh jika bukti belum memenuhi.
4. Perbarui status/checklist issue berdasarkan bukti. Bedakan implementasi selesai, verifikasi belum tersedia, build gagal, serta artefak belum terbaru. Jangan menutupi batas verifikasi untuk mencentang semuanya.
5. Laporan akhir memuat ringkasan perubahan, migrasi/pemulihan, hasil tes/typecheck/PostgreSQL/UI, tiga audit, jumlah build `1/1`, warning material, dan batas yang masih ada. Tidak perlu log panjang atau pengulangan semua langkah.

## Kriteria penerimaan

- [x] Hari pada form menggunakan beberapa checkbox yang aksesibel; minimal satu hari wajib dipilih.
- [x] Satu jadwal multi hari tampil sebagai satu baris dengan seluruh hari terurut.
- [x] Tambah/detail/edit/status/hapus bekerja atomik pada jadwal logis lengkap.
- [x] Filter/search/count/pagination backend benar berdasarkan grup, termasuk filter satu hari pada grup multi hari.
- [x] Constraint duplikat per hari dan validasi waktu/toleransi lama tetap melindungi data.
- [x] Tenant, role, jenis aktif/nonaktif, FK, dan larangan hapus master terpakai tetap benar.
- [x] Migrasi baru mempertahankan record harian lama, ID, nilai, dan riwayat; hanya pengaturan identik tergabung.
- [x] Konkurensi dan rollback tanpa grup kosong/orphan dibuktikan pada PostgreSQL terisolasi.
- [x] Semua pemanggil kontrak ID/payload lama telah diaudit dan ditangani.
- [x] Scan umum, riwayat siswa, dan absensi pegawai tetap sesuai perilaku sebelumnya.
- [x] Error/retry/submit ganda, refresh gagal, keamanan teks, dan aksesibilitas UI terbukti melalui tes komponen; pemeriksaan visual browser 390 px belum tersedia.
- [x] Tes/typecheck relevan selesai; masalah lama dan batas pembuktian dicatat jujur.
- [x] Tepat tiga putaran audit selesai; semua temuan yang dapat dikerjakan langsung dituntaskan.
- [x] Build hanya satu percobaan total di akhir dari Frontend; tidak ada build aplikasi lain/ulang.
- [x] Tidak ada commit/push/deploy, reset database, atau migrasi ke produksi tanpa instruksi terpisah.

## Catatan pelaksanaan - diisi AI pelaksana

- Keputusan penyimpanan dan hasil audit pemanggil/dependensi:
  Memakai `JadwalAbsensiUmumGroup` sebagai identitas logis dan
  `JadwalAbsensiUmum.group_id` sebagai anggota. Record harian tetap menjadi
  sumber pengaturan bersama. Pemanggil CRUD ditemukan pada halaman admin web
  dan seed absensi siswa; keduanya diperbarui. Riwayat dan scan siswa tidak
  memiliki FK ke ID jadwal serta tetap memakai jenis absensi.
- Hasil audit data aktual atau keterbatasan akses:
  Database aplikasi tidak dibaca atau diubah. Tidak ada instance PostgreSQL
  uji terisolasi yang tersedia pada awalnya, dan penggunaan Docker lokal
  dilarang oleh pengguna. Pengujian akhir memakai database PostgreSQL 14.5
  terpisah `selanga_issue055_test` milik instance lokal Laragon. Karena hanya
  fixture yang dipakai, data produksi aktual dan kandidat penggabungan di sana
  tetap tidak diverifikasi.
- File utama dan migrasi baru:
  `Backend/prisma/schema.prisma`,
  `Backend/prisma/migrations/20261125120000_add_jadwal_absensi_umum_groups/migration.sql`,
  service/DTO jadwal absensi umum, halaman/form/service frontend, serta
  harness `test/prepare-issue055-migration-db.ps1`,
  `test/fixtures/issue055-legacy-jadwal-absensi.sql`, dan
  `test/jadwal-absensi-umum.postgres.integration-spec.ts`.
- Bukti preservasi/migrasi/pemulihan:
  Migrasi menambah struktur secara bertahap, membackfill dengan join eksplisit
  pada seluruh nilai identik termasuk tenant, nama tampilan, normalisasi,
  jenis, jam, toleransi, dan status, lalu memvalidasi tidak ada record tanpa
  grup, grup kosong, atau pengaturan campuran sebelum memasang `NOT NULL`,
  unique grup-hari, index, dan FK komposit. Fixture menyimpan snapshot seluruh
  record lama untuk perbandingan sebelum/sesudah. Harness menerapkan seluruh
  migrasi lama, memasukkan fixture, lalu menerapkan migrasi Issue 055 pada
  database uji terisolasi. Hasil runtime: 9 record lama utuh, terpetakan ke 6
  grup, tanpa grup kosong atau pengaturan campuran.
- Bukti transaksi, constraint, dan konkurensi PostgreSQL:
  Implementasi memakai transaksi untuk create/update/delete, lock baris grup
  pada update/delete, constraint duplikat per hari, unique `(group_id, hari)`,
  dan rollback untuk kegagalan parsial. Daftar membaca ID, total, dan detail
  grup dalam satu transaksi `RepeatableRead`. Integration suite memeriksa hasil
  create duplikat bersamaan, update/delete bersamaan, serta dua update
  bersamaan sebagai last-writer-wins lengkap. PostgreSQL integration suite
  lulus 8/8, termasuk rollback 409 tanpa group parsial dan invarian tidak ada
  group kosong/orphan.
- Hasil tes Backend/Frontend dan regresi scan:
  Backend terarah: 5 suite, 165 tes lulus, termasuk jadwal, master jenis, dan
  scan umum siswa. PostgreSQL integration: 1 suite, 8 tes lulus. Frontend
  terarah: 4 file, 27 tes lulus, termasuk checkbox, satu baris multi-hari,
  payload satu request, konflik/retry, dan validasi hari.
- Hasil typecheck dan pemeriksaan UI:
  Backend `tsc --noEmit --incremental false -p tsconfig.build.json` lulus;
  Prisma schema valid. Frontend `vue-tsc --noEmit -p tsconfig.app.json` tidak
  melaporkan file Jadwal Absensi Umum, tetapi tetap gagal karena error lama di
  komponen/service lain yang berada di luar issue. Pemeriksaan komponen DOM
  mencakup label checkbox, keyboard/focus trap modal, dan seluruh hari dalam
  satu baris; visual browser pada 390 px belum diperiksa.
- Audit 1 - temuan, tindakan, bukti:
  Kontrak form/daftar diperiksa ulang. Pilihan hari, payload array tunggal,
  tampilan satu baris, konfirmasi seluruh hari, filter grup, pagination, dan
  guard respons lama diselaraskan. Tes frontend terarah lulus 27/27.
- Audit 2 - temuan, tindakan, bukti:
  Pemetaan backfill diperbaiki agar memakai join `_backfill_key`, bukan
  berasumsi ID sequence sama dengan urutan fixture. Tenant/FK, lock grup,
  constraint per hari, rollback, aturan jenis nonaktif, dan pemanggil seed
  diperiksa ulang. Backend typecheck dan 165 tes terarah lulus.
- Audit 3 - temuan, tindakan, bukti:
  Seluruh kriteria dicocokkan dengan source dan diff. Tidak ada pemanggil
  kontrak `day_of_week` untuk write tersisa; field itu hanya dipertahankan
  sebagai filter daftar. Tidak ditemukan perubahan scan/riwayat/absensi
  pegawai. Batas visual 390 px dan error typecheck lama Frontend dicatat
  terbuka; batas PostgreSQL kemudian dituntaskan pada tindak lanjut review.
- Tindak lanjut review - snapshot daftar:
  `findAll` sekarang membaca ID terurut, total, dan detail grup melalui client
  transaksi yang sama dengan isolation `RepeatableRead`, `maxWait` 5 detik, dan
  timeout 10 detik. Unit test mensimulasikan detail pada client luar kosong
  sementara snapshot transaksi tetap berisi grup; hasil daftar tetap berhasil.
- Tindak lanjut review - assertion konkurensi:
  Tes update/delete tidak lagi mengabaikan `Promise.allSettled`; delete wajib
  berhasil, hasil update harus sukses atau `NotFoundException`, dan grup akhir
  wajib tidak ada. Skenario dua update bersamaan ditambahkan dan mewajibkan
  keduanya berhasil. Pemeriksaan konsistensi membandingkan hanya pengaturan
  bersama tanpa `day_of_week`; state akhir juga harus persis salah satu payload
  lengkap, termasuk kumpulan harinya.
- Tindak lanjut review - bukti PostgreSQL:
  Harness diubah memakai argumen eksplisit `prisma db execute --url` agar tidak
  mengambil `DATABASE_URL` aplikasi dari `.env`. Database
  `selanga_issue055_test` dibuat terpisah, seluruh migrasi lama dan fixture
  diterapkan, migrasi Issue 055 dijalankan, lalu integration suite lulus 8/8
  dengan exit code `0`. Setelah bukti diambil, database uji dihapus dan
  PostgreSQL WSL tambahan dibersihkan. Docker lokal tidak digunakan.
- Jumlah percobaan build, perintah, exit code asli, warning/error:
  `1/1`, `npm.cmd run build` dari `Frontend`, exit code asli `0`, selesai
  dalam 43,45 detik. Warning material: aset `/images/pattern1.png` tidak
  terselesaikan saat build, data browserslist/baseline sudah lama, serta
  beberapa chunk lebih dari 1000 kB. Tidak ada build Backend/Mobile atau build
  ulang. Perbaikan tindak lanjut hanya menyentuh Backend dan test, sehingga
  artefak Frontend dari build tunggal tetap berlaku dan build tidak diulang.
- Batas verifikasi/pekerjaan yang belum dapat dibuktikan:
  Data produksi aktual tidak dibaca. Pemeriksaan visual browser pada lebar
  390 px belum dilakukan. `vue-tsc` penuh masih gagal pada error lama di luar
  modul issue; seluruh file jadwal absensi umum tidak muncul dalam daftar
  error.
