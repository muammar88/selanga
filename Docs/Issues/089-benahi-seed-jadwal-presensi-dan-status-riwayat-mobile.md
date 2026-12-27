# Issue 089 — Benahi seed jadwal/presensi dan status pencatatan pada riwayat Mobile

Tanggal: 27 Desember 2026.
Status: **BELUM DIKERJAKAN — SPESIFIKASI SIAP IMPLEMENTASI**.
Prioritas: tinggi.
Area: seed Backend, kontrak riwayat presensi pegawai, Flutter Mobile, konsistensi tampilan web/laporan terkait.
Terkait: issue 088 (jadwal tidak overlap dan pulang tanpa masuk), issue 087 (integrasi/refresh Mobile).

## 1. Masalah dan tujuan

Pengguna menemukan label **Belum dievaluasi** pada riwayat absensi Mobile, padahal absensi telah dicatat. Pengguna juga menemukan banyak jadwal dari seed yang tidak valid.

Dua konsep harus dipisahkan:

1. **Status pencatatan:** apakah waktu masuk/pulang sudah tersimpan.
2. **Evaluasi ketepatan waktu:** tepat waktu, terlambat, atau tidak dapat ditentukan karena informasi historis tidak lengkap.

Absensi yang berhasil tersimpan tidak membutuhkan persetujuan/validasi admin tambahan dalam scope ini. Backend tetap melakukan validasi sebelum write. Tidak adanya evaluasi ketepatan waktu bukan berarti catatan belum sah atau belum tersimpan.

Hasil yang diharapkan:

- Seed baru menghasilkan jadwal lengkap, tidak overlap, dan konsisten dengan validator issue 088.
- Seed presensi menghasilkan waktu, tanggal sekolah, evaluasi, dan snapshot yang konsisten dengan jadwal contoh.
- Menjalankan ulang seed tidak menghapus atau menimpa data pengguna maupun catatan presensi existing.
- Riwayat Mobile menampilkan status pencatatan sebagai informasi utama, tanpa label seolah-olah menunggu persetujuan.
- Evaluasi tepat waktu/terlambat tetap jujur; jangan mengubah `NOT_EVALUATED` menjadi `ON_TIME` hanya untuk menghilangkan tulisan.
- Data lama diaudit secara read-only dan dilaporkan terpisah; tidak diperbaiki massal tanpa bukti asal data dan persetujuan terpisah.

## 2. Bukti source awal

Temuan berikut berasal dari pembacaan source. Belum membuktikan asal setiap baris yang terlihat pada perangkat pengguna.

| File | Temuan |
| --- | --- |
| `Backend/seeds/workTime.seed.ts` | Membuat masuk `08:00–13:30` dan pulang `10:30–16:30`: overlap pada 10:30–13:30 |
| File yang sama | Tidak mengisi `scheduled_start_time`; kolom nullable sehingga jadwal baru dapat dianggap incomplete |
| File yang sama | `createMany` langsung ke Prisma melewati validasi service pengaturan jadwal |
| File yang sama | Existing dikenali hanya dari pasangan sekolah/hari lalu dilewati; seed ulang tidak memperbaiki jadwal lama |
| File yang sama | Hari dan sekolah tertentu dipilih memakai ID numerik `[1, 7]` dan `[1, 2]`, sehingga maknanya dapat berubah jika ID database bergeser |
| `Backend/seeds/presensi.seed.ts` | Menjalankan `presensi.deleteMany` untuk semua presensi pegawai bernama pengguna `halim` sebelum membuat data baru |
| File yang sama | Jam masuk contoh 07:15–07:30, sedangkan seed jadwal mulai 08:00; tidak memakai jadwal sekolah aktual |
| File yang sama | Memakai `Math.random`, jam lokal mesin, dan tidak mengisi evaluasi/snapshot; hasil tidak deterministik dan default schema dapat menjadi `NOT_EVALUATED` |
| `Backend/prisma/seed.ts` | Memanggil seed waktu kerja sebelum seed presensi; seed libur tahunan/satu kali dipanggil setelah seed presensi |
| `Backend/src/sekolah/common/time/school-timezone.ts` | `NOT_EVALUATED` dipetakan ke **Belum dievaluasi**; ada helper evaluasi dan konversi waktu sekolah existing |
| `Mobile/lib/features/attendance/presentation/employee_attendance_pages.dart` | `_EmployeeHistoryTile` menampilkan `evaluationLabel` sebagai badge, `evaluationReason` sebagai teks, dan memberi warna perhatian pada `NOT_EVALUATED` |
| `Frontend/src/components/Pegawai/EmployeeAttendanceWorkspace.vue` | Riwayat web juga menampilkan `evaluation_label` |

Pemeriksaan database sebelumnya dalam percakapan menemukan jadwal lokal SMAN 9 ABDYA Minggu masuk 08:00–13:30 dan pulang 10:30–23:30. Jadwal itu sudah diedit pengguna; **jangan menganggapnya seed murni dan jangan mengubahnya otomatis**.

## 3. Instruksi untuk AI pelaksana

1. Baca seluruh issue ini, instruksi repository yang berlaku, dan `git status --short` sebelum edit.
2. Workspace berisi perubahan issue 087/088 dan pekerjaan lain. Jangan reset, restore, membersihkan upload, atau menimpa perubahan tersebut.
3. Kerjakan langkah bagian 6 secara berurutan; jangan berhenti setelah mengganti satu teks atau satu nilai seed.
4. Gunakan helper tanggal sekolah, evaluasi ketepatan waktu, validator jadwal, fixture sekolah, dan pola seed/test existing.
5. Jangan menjalankan `prisma db seed`, `resetdb.ps1`, migrasi/reset, atau seed penuh terhadap database operasional untuk menguji issue ini.
6. Jangan commit, push, deploy, build APK/Backend/Frontend/Docker, atau memicu pipeline. Verifikasi utama melalui tes, analisis statis, dan audit read-only bila akses tersedia.
7. Pengujian dengan write hanya pada database uji terisolasi yang targetnya sudah diperiksa. Jika tidak tersedia, lanjutkan tes mock/helper dan catat batas bukti.
8. Jangan menambah sistem approval presensi, endpoint persetujuan, status payroll, atau evaluasi ulang histori otomatis.
9. Jangan menghapus enum `NOT_EVALUATED` atau mengubah kontrak API existing secara breaking. Jika membutuhkan metadata tampilan, tambahkan secara additive dan uji kompatibilitas.
10. Tidak ada kebutuhan migrasi schema yang sudah terbukti untuk issue ini. Jangan menambah kolom provenance/status baru hanya untuk mempermudah seed.
11. Temuan regresi update jadwal issue 088 harus diverifikasi pada source terkini. Jangan menutupi kegagalan form update dengan script seed yang menulis langsung. Bila masih ada, laporkan sebagai blocker jalur perbaikan manual, bukan alasan memperluas mutasi database.
12. Saat issue ini dibuat, hanya dokumen ini ditambahkan. Tidak ada seed, perbaikan data, atau implementasi baru yang dijalankan.

## 4. Keputusan scope dan perilaku wajib

### 4.1 Jadwal contoh baru

Gunakan default berikut **hanya untuk baris jadwal fixture yang belum ada**, bukan untuk mengganti pengaturan sekolah pengguna:

| Field | Nilai default fixture |
| --- | --- |
| `start_check_in` | `08:00` |
| `end_check_in` | `13:30` |
| `start_check_out` | `13:31` |
| `end_check_out` | `16:30` |
| `scheduled_start_time` | `08:00` |
| `late_tolerance_minutes` | `0` |

- Relasi wajib: `start_check_in <= end_check_in < start_check_out <= end_check_out`.
- Format 24 jam `HH:mm`, rentang satu hari, akhir inklusif per menit sesuai issue 088.
- Validasi seluruh candidate seed sebelum insert melalui helper yang sama dengan runtime. Kandidat invalid harus gagal dengan pesan jelas; jangan tetap ditulis.
- Gunakan identitas stabil sekolah fixture (`sekolahSeedFixtures` existing) dan nama hari yang dinormalisasi. Jangan mengandalkan ID auto-increment tertentu atau urutan hasil query.
- Pertahankan maksud pengecualian akhir pekan untuk dua sekolah fixture yang sebelumnya ditarget. Petakan dengan identitas fixture stabil. Jangan mengaktifkan semua hari/sekolah hanya karena mapping ID diubah.
- Sekolah non-fixture tidak menjadi target penambahan jadwal dummy. Jika identitas fixture tidak ditemukan, laporkan skip; jangan fallback ke sekolah pertama.

### 4.2 Keamanan seed dan data existing

- Pasangan sekolah/hari yang sudah ada harus dipertahankan, termasuk jadwal yang diedit pengguna.
- Jadwal existing invalid dilaporkan dengan kategori alasan; tidak diperbaiki otomatis saat seed biasa.
- Seed presensi hanya menambah baris fixture yang belum ada untuk pasangan pegawai/tanggal sekolah.
- Hilangkan penghapusan massal `deleteMany` pada seed presensi. Jangan menggantinya dengan update/upsert yang menimpa timestamp/evaluasi existing.
- Pegawai fixture harus dipilih dalam scope sekolah fixture yang benar. Username sama di sekolah lain bukan bukti pegawai itu target seed.
- Unique constraint existing dan `skipDuplicates`/penanganan konflik yang tepat harus membuat seed ulang tidak menambah duplikat atau menimpa baris pertama.
- Menjalankan seed ulang boleh melaporkan baris invalid yang dilewati. Jangan mencetak “semua sudah valid” hanya karena tidak ada insert.
- Seed fixture bukan alat remediasi produksi. Implementasi issue ini tidak memberi izin menjalankan ulang seed penuh.

### 4.3 Data presensi contoh yang konsisten

1. Gunakan tanggal sekolah dalam timezone masing-masing sekolah, bukan zona waktu OS. Gunakan helper `schoolDateTimeToInstant`, `toSchoolDateOnly`, dan evaluasi existing.
2. Berikan titik acuan waktu yang dapat diinjeksi pada helper/seed agar tes deterministik. Jangan memakai `Math.random` untuk memilih waktu presensi.
3. Untuk menjaga scope, gunakan 15 tanggal kalender sekolah sebelum tanggal acuan, tidak termasuk hari ini. Hanya tanggal yang mempunyai jadwal valid dan tidak berkonflik dengan libur/izin yang boleh diberi contoh presensi normal.
4. Hari kerja ditentukan konfigurasi sekolah, bukan selalu `getDay()` mesin dan asumsi semua Sabtu/Minggu libur.
5. Untuk setiap tanggal normal, pilih waktu masuk/pulang deterministik di dalam rentang valid. Contoh default: masuk 08:00, pulang 16:00. Untuk jadwal existing valid yang berbeda, turunkan waktu dari rentangnya; jangan memaksakan contoh 16:00 di luar jadwal.
6. Hitung evaluasi masuk dengan `evaluateAttendancePunctuality`; isi `attendance_evaluation`, `evaluation_reason`, dan seluruh snapshot sesuai hasil helper. Jangan menetapkan ON_TIME tanpa perhitungan.
7. Jika helper tidak dapat mengevaluasi kandidat normal karena konfigurasi tidak lengkap, jangan membuat catatan normal palsu; skip dengan alasan. `NOT_EVALUATED` tetap sah untuk skenario khusus/historis yang eksplisit.
8. Gunakan lokasi fixture sekolah yang sesuai atau nilai nullable yang memang diizinkan schema, bukan koordinat sekolah lain. Jangan mengklaim seed sebagai bukti validasi GPS perangkat.
9. Pastikan data libur/izin yang menentukan kelayakan tanggal tersedia sebelum kandidat presensi dibentuk. Audit urutan `prisma/seed.ts`; pindahkan pemanggilan secara minimal bila perlu, tanpa memanggil seed yang sama dua kali.
10. Jangan mengubah semantik jadwal historis secara diam-diam untuk memaksa seluruh data contoh masuk laporan. Jika laporan memperhitungkan tanggal berlakunya jadwal, siapkan fixture uji dengan tanggal berlaku yang masuk akal dan jelaskan batas data contoh.
11. Skenario terlambat, masuk saja, pulang saja, dan histori tanpa snapshot wajib ada pada fixture tes. Tidak wajib menyuntikkan semua skenario negatif itu melalui seed normal.

### 4.4 Status riwayat Mobile

Status utama ditentukan dari timestamp yang benar-benar tersedia:

| Data tersimpan | Status utama |
| --- | --- |
| Masuk ada, pulang kosong | **Absen masuk tercatat** |
| Masuk kosong, pulang ada | **Absen pulang tercatat**; keterangan **Tidak absen masuk** |
| Masuk dan pulang ada | **Absensi lengkap** |
| Keduanya kosong pada baris lama | **Belum ada waktu absensi tercatat**; jangan menyebut sukses/lengkap |

Aturan evaluasi tambahan:

- `ON_TIME` → informasi tambahan **Tepat waktu**.
- `LATE` → informasi tambahan **Terlambat**; boleh diberi warna perhatian tanpa membuat status pencatatan menjadi gagal.
- `NOT_EVALUATED` dengan timestamp masuk → informasi netral **Ketepatan waktu tidak tersedia**. Bila snapshot histori tidak lengkap, keterangan **Data jadwal saat pencatatan tidak tersedia** dapat ditampilkan.
- Pulang saja → tampilkan alasan faktual **Tidak absen masuk**; tidak perlu tambahan “Belum dievaluasi”.
- Jangan menampilkan **Belum dievaluasi**, **Menunggu validasi**, atau **Perlu persetujuan** sebagai status pencatatan di riwayat pegawai.
- Jangan menjadikan ketiadaan evaluasi sebagai warning yang menyiratkan absensi belum diterima. Bedakan dari informasi ketidaklengkapan masuk/pulang atau keterlambatan yang memang relevan.
- Status “tercatat” hanya muncul setelah respons sukses server atau data GET tersimpan; bukan hanya setelah tombol ditekan.
- Tidak ada tombol validasi ulang atau permintaan persetujuan admin tambahan.
- Perubahan jadwal hari ini tidak membatalkan catatan lama dan tidak menghitung ulang evaluasi saat GET. Pertahankan snapshot/evaluasi yang telah tersimpan.
- Ringkasan jumlah `not_evaluated` boleh dipertahankan sebagai statistik teknis; label pengguna harus menjelaskan ketidaktersediaan evaluasi, bukan approval tertunda. Jangan memindahkan jumlah tersebut ke tepat waktu/hadir secara otomatis.

### 4.5 Kontrak backend, web, dan laporan

- Pertahankan nilai enum, timestamp, snapshot, reason code, dan envelope existing.
- Jangan melakukan penggantian global `'NOT_EVALUATED' => 'Tercatat'`: baris tanpa kedua timestamp tidak boleh dianggap sudah absen.
- Implementasi tampilan boleh menggunakan helper presentasi Mobile berdasarkan timestamp+evaluasi. Tidak perlu endpoint baru untuk status yang bisa diturunkan dari data existing.
- Audit tampilan status hari ini dan riwayat web agar catatan tidak tetap terlihat “menunggu validasi” di halaman lain untuk data yang sama.
- Laporan admin/PDF boleh tetap menjelaskan bahwa evaluasi tidak tersedia; jangan mengubah klasifikasi TK/izin, definisi hadir, atau kebijakan gaji hanya untuk menyeragamkan badge Mobile.
- Bila label API bersama diubah, audit seluruh konsumennya dan tambahkan tes regresi; perubahan label tidak boleh mengubah perhitungan bisnis.

## 5. Peta file yang harus dibaca

| Area | Path relatif root |
| --- | --- |
| Seed jadwal/hari | `Backend/seeds/workTime.seed.ts`, `workDay.seed.ts` |
| Seed presensi | `Backend/seeds/presensi.seed.ts` |
| Identitas fixture | `Backend/seeds/sekolahSeedFixtures.ts`, `pegawai.seed.ts`, pola seed idempotent existing |
| Urutan seed | `Backend/prisma/seed.ts`, `annualHolliday.seed.ts`, `oneTimeHolliday.seed.ts`, `permit.seed.ts` |
| Aturan waktu/evaluasi | `Backend/src/sekolah/common/time/work-time-window.ts`, `school-timezone.ts` dan spec |
| Schema | `Backend/prisma/schema.prisma` — `WorkTime`, `WorkDay`, `Presensi`, `Sekolah`, `Permit` |
| API presensi/riwayat | `Backend/src/sekolah/presensi_pegawai/employee-attendance.service.ts`, `attendance-support.ts`, `presensi_pegawai.service.ts`, `Backend/src/mobile/absensi/` |
| UI/model Mobile | `Mobile/lib/features/attendance/presentation/employee_attendance_pages.dart`, `attendance_ui.dart`, `employee_attendance_controller.dart`, `models/attendance_models.dart` |
| Web pegawai | `Frontend/src/components/Pegawai/EmployeeAttendanceWorkspace.vue` dan spec |
| Laporan/PDF | `Backend/src/sekolah/laporan_presensi/`, `Backend/src/mobile/laporan/`, `Mobile/lib/features/reports/` |
| Tes seed | `Backend/test/seeds/`, konfigurasi `Backend/test/jest-seeds.json` |
| Tes Mobile | `Mobile/test/dashboard_screen_test.dart`, `attendance_api_test.dart`, `test_helpers.dart`, tes PDF terkait |

## 6. Langkah pengerjaan berurutan

### Langkah 1 — Petakan sumber masalah dan buat tes gagal

1. Baca seed beserta urutannya dan catat seluruh write/delete yang menyentuh jadwal/presensi.
2. Cari seluruh penggunaan label/evaluasi dengan `rg`, termasuk badge riwayat, pesan status hari ini, summary, web, dan PDF.
3. Tulis tes yang membuktikan seed jadwal saat ini overlap/incomplete dan seed presensi menghapus data existing/tidak mengisi snapshot.
4. Tulis widget test riwayat dengan timestamp valid dan `NOT_EVALUATED`; buktikan label utama lama tidak sesuai kebutuhan.
5. Siapkan fixture baris masuk saja, pulang saja, lengkap, serta kedua timestamp null. Jangan hanya menguji string enum tanpa timestamp.

### Langkah 2 — Benahi seed jadwal

1. Tentukan sekolah fixture dengan identitas stabil dan hari dari nama ternormalisasi. Uji dengan ID yang digeser dan hasil query diacak.
2. Gunakan default bagian 4.1 untuk pasangan fixture yang belum ada.
3. Isi seluruh field wajib evaluasi secara eksplisit, termasuk toleransi nol.
4. Validasi kandidat melalui helper issue 088 sebelum `createMany`.
5. Pertahankan existing apa adanya, audit validitasnya untuk output skip/report, dan buat insert idempotent.
6. Pastikan sekolah non-fixture dan hari yang sengaja tidak aktif tidak ditambah jadwal secara tidak sengaja.

### Langkah 3 — Benahi seed presensi

1. Hapus jalur delete massal dan pemilihan semua sekolah/pegawai tanpa batas fixture.
2. Buat helper kandidat deterministik dengan tanggal acuan, timezone, jadwal, libur, dan izin sebagai input yang dapat diuji.
3. Gunakan window aktual untuk memilih jam contoh; evaluasi dengan helper domain dan simpan snapshot.
4. Tanggal presensi harus tanggal kalender sekolah yang sama dengan timestamp masuk/pulang setelah dikonversi ke zona waktu sekolah.
5. Jika jadwal tidak ada/invalid, timezone tidak didukung, atau tanggal berkonflik libur/izin, skip dengan alasan; jangan membuat nilai default palsu.
6. Simpan hanya baris yang belum ada; existing tidak dihapus/diperbarui. Pastikan konflik unique saat seed bersamaan tidak menimpa data pertama.
7. Audit/perbaiki urutan seed secara minimal agar aturan kalender tersedia ketika membentuk kandidat.
8. Jangan menjalankan seed penuh untuk membuktikan hasil; gunakan mock dan, jika tersedia, database uji terisolasi.

### Langkah 4 — Pisahkan status pencatatan dari evaluasi di UI

1. Buat helper presentasi kecil yang memetakan timestamp+evaluasi ke status utama, informasi tambahan, ikon, dan warna.
2. Terapkan pada tile riwayat Mobile; status utama mengikuti tabel bagian 4.4.
3. Jangan menampilkan `evaluationReason` mentah sebagai status utama ketika isinya “Data historis belum dievaluasi”. Ubah presentasi secara kontekstual tanpa menulis ulang data mentah.
4. Sesuaikan status hari ini/summary yang memakai label sama agar tidak kembali menimbulkan kesan menunggu persetujuan.
5. Pertahankan jam aktual, informasi tepat waktu/terlambat yang tersedia, dan fakta masuk/pulang yang belum tercatat.
6. Audit web/PDF; ubah presentasi yang menyesatkan bila diperlukan, tanpa mengubah kategori/angka laporan.
7. Uji layar sempit dan pembesaran teks karena label status lebih panjang daripada badge lama.
8. Jangan menyentuh refresh/auth/POST issue 087/088 kecuali dibutuhkan untuk menjaga status sukses hanya setelah server mengonfirmasi.

### Langkah 5 — Audit data lama tanpa mutasi

1. Sediakan pemeriksaan read-only yang dapat digunakan untuk menghitung jadwal overlap, format invalid, dan `scheduled_start_time` kosong per sekolah/hari.
2. Hitung kelompok presensi: masuk saja, pulang saja, lengkap, kedua timestamp kosong; pisahkan `NOT_EVALUATED` dengan snapshot lengkap/tidak lengkap.
3. Jangan menyimpulkan baris berasal dari seed hanya dari username, waktu, atau enum. Pola tersebut bukan bukti provenance.
4. Buat laporan minimal yang menyebut ID sekolah/hari, kategori masalah, serta jumlah baris; jangan dump token, password, koordinat, atau identitas pegawai lengkap.
5. Jika database yang tepat tidak tersedia, catat hambatan dan berikan script/prosedur SELECT yang dapat dijalankan nanti. Jangan menyalakan/reset database demi audit.
6. Untuk jadwal lama, arahkan operator memperbaiki melalui form yang sudah divalidasi. Jam pengganti harus dipilih operator; default seed bukan persetujuan perubahan jadwal pengguna.
7. Untuk presensi lama tanpa snapshot, pertahankan data dan gunakan presentasi netral. Jangan menghitung ulang dengan jadwal sekarang karena dapat menghasilkan penilaian historis palsu.
8. Jika kelak dibutuhkan remediasi data, susun daftar perubahan konkret sebagai pekerjaan terpisah; issue ini tidak mengizinkan apply massal.

### Langkah 6 — Verifikasi dan laporan hasil

1. Jalankan matriks bagian 7, tes relevan, dan pemeriksaan statis.
2. Periksa ulang diff untuk memastikan tidak ada delete massal, mutation audit, atau perubahan enum/angka laporan yang tidak disengaja.
3. Catat jumlah tes dan perintah nyata, bukan hanya “sudah dites”. Pisahkan tes unit dari bukti database/perangkat.
4. Bila ada error baseline atau blocker issue 088, nyatakan file, gejala, dan batas dampaknya. Jangan menganggap error baru sebagai baseline tanpa bukti.
5. Perbarui issue ini dengan status akhir dan pekerjaan yang tertunda.

## 7. Matriks pengujian wajib

| Skenario | Hasil yang diwajibkan |
| --- | --- |
| Database fixture kosong | Seed jadwal menghasilkan window valid, scheduled start dan toleransi lengkap |
| ID sekolah/hari bergeser; urutan query acak | Jadwal tetap diberikan ke sekolah/hari fixture yang dimaksud |
| Sekolah non-fixture dengan username pegawai sama | Tidak mendapat jadwal/presensi dummy |
| Seed dijalankan dua kali dengan acuan sama | Tidak ada duplikat, delete, overwrite, atau perubahan timestamp/evaluasi existing |
| Jadwal existing valid yang diubah pengguna | Nilai tetap persis sama |
| Jadwal existing overlap/incomplete | Dilaporkan; tidak diperbaiki otomatis; tidak menghasilkan presensi normal palsu |
| Rentang masuk/pulang sempit atau satu menit | Kandidat tetap di dalam window atau skip beralasan jika tidak layak |
| Timezone Jakarta/Makassar/Jayapura | Timestamp, tanggal sekolah, dan evaluasi benar pada ketiganya |
| Mesin/runner timezone berbeda | Hasil kandidat untuk input yang sama tetap sama |
| Minggu aktif, Sabtu tidak aktif | Mengikuti konfigurasi hari, bukan asumsi weekday OS |
| Libur/izin pada tanggal kandidat | Tidak membuat presensi normal yang bertentangan |
| Masuk tepat waktu/terlambat | Evaluasi dan snapshot berasal dari helper domain |
| Data normal baru punya jadwal lengkap | Tidak mengandalkan default NOT_EVALUATED karena field evaluasi lupa diisi |
| Masuk saja + NOT_EVALUATED | Status utama Absen masuk tercatat; evaluasi tidak tersedia bersifat netral |
| Pulang saja + NOT_EVALUATED | Absen pulang tercatat; Tidak absen masuk; bukan Absensi lengkap |
| Masuk+pulang + NOT_EVALUATED | Absensi lengkap sebagai kelengkapan timestamp; tidak memalsukan Tepat waktu |
| Kedua timestamp null | Tidak menyatakan tercatat/lengkap |
| Data terlambat | Tetap menampilkan Terlambat sebagai informasi tambahan |
| Jadwal saat ini berubah setelah absensi disimpan | GET/refresh tidak mengubah snapshot, evaluasi, atau status pencatatan historis |
| POST gagal/timeout | Tidak ada klaim sukses hanya dari aksi klik |
| Summary/laporan/PDF | Angka dan klasifikasi existing tetap konsisten; tidak memindahkan NOT_EVALUATED ke ON_TIME |
| Audit read-only | Tidak menjalankan INSERT/UPDATE/DELETE/DDL atau mengekspor data pribadi |
| UI sempit/teks besar | Label panjang tidak overflow |

### Perintah awal pemeriksaan

Tambahkan tes seed di `Backend/test/seeds/work-time-seed.spec.ts` dan `presensi-seed.spec.ts` atau nama sepadan. Jika membuat script audit, tambahkan tes untuk memastikan jalurnya read-only.

Dari `Backend`:

```text
npx.cmd jest --config test/jest-seeds.json --runInBand --runTestsByPath test/seeds/work-time-seed.spec.ts test/seeds/presensi-seed.spec.ts
npx.cmd jest --runInBand --runTestsByPath src/sekolah/common/time/work-time-window.spec.ts src/sekolah/common/time/school-timezone.spec.ts src/mobile/absensi/mobile-employee-attendance.service.spec.ts
```

Konfigurasi seed mempunyai root berbeda dari Jest default `src`. Pastikan import helper `src/...` dapat di-resolve pada konfigurasi seed; tambahkan mapping terarah bila perlu, jangan melewati pengujian karena alias gagal.

Dari `Mobile`:

```text
flutter analyze
flutter test test/dashboard_screen_test.dart test/attendance_api_test.dart test/employee_attendance_controller_test.dart test/employee_attendance_pdf_test.dart
```

Dari `Frontend`, bila tampilan web diubah:

```text
npm.cmd test -- src/components/Pegawai/__tests__/EmployeeAttendanceWorkspace.spec.ts
```

- Jalankan semua tes baru tambahan dan suite laporan/PDF yang tersentuh.
- Jalankan type-check terkait bila mengubah TypeScript; pisahkan error existing yang terbukti dari regresi baru.
- Format hanya file yang diubah. Tidak perlu build aplikasi untuk menutup tes unit.
- Jangan mengatur URL database integration ke database operasional agar tes “hijau”.

## 8. Kriteria selesai

- [ ] Seed jadwal baru memakai validator issue 088 dan mengisi semua field wajib.
- [ ] Pemilihan sekolah/hari fixture tidak bergantung pada ID numerik tetap.
- [ ] Seed tidak menghapus/menimpa jadwal atau presensi existing.
- [ ] Seed presensi deterministik, mengikuti timezone/window/kalender sekolah, dan mengisi evaluasi+snapshot.
- [ ] Seed ulang terbukti idempotent pada tes.
- [ ] Riwayat Mobile memisahkan status pencatatan dan evaluasi ketepatan waktu.
- [ ] NOT_EVALUATED tidak ditampilkan sebagai approval tertunda dan tidak diubah menjadi ON_TIME secara palsu.
- [ ] Masuk saja, pulang saja, lengkap, dan kedua timestamp kosong dibedakan dengan benar.
- [ ] Jadwal baru tidak mengevaluasi ulang atau membatalkan catatan historis.
- [ ] Web/summary/PDF yang terkait diaudit; angka/kategori laporan tidak berubah tanpa alasan bisnis.
- [ ] Audit data lama tersedia secara read-only; hasil aktual atau hambatan dicatat.
- [ ] Tidak ada seed penuh/reset/migrasi/deploy atau perubahan data pengguna yang dilakukan sebagai jalan pintas.
- [ ] Tes relevan dan pemeriksaan statis dijalankan, hasil serta keterbatasannya dicatat.

## 9. Format laporan akhir pelaksana

Tambahkan laporan ke issue ini yang memuat:

1. Peta sumber masalah → perubahan file → perilaku setelah perbaikan.
2. Nilai default fixture, aturan target sekolah/hari, dan strategi idempotensi.
3. Bukti bahwa delete massal presensi telah dihilangkan dari jalur seed terkait.
4. Contoh status UI untuk empat kombinasi timestamp dan tiap jenis evaluasi.
5. Perintah/jumlah tes, error aktual, serta status database/perangkat nyata.
6. Hasil audit read-only atau hambatan akses; jangan mengklaim data lama sudah diperbaiki hanya karena source seed berubah.
7. Pekerjaan terpisah yang masih diperlukan, termasuk jadwal pengguna yang perlu dipilih ulang oleh operator dan blocker issue 088 bila masih ada.

Gunakan **SOURCE SELESAI — VERIFIKASI NYATA TERTUNDA** jika source/tes selesai tetapi database/perangkat belum diverifikasi. Jangan menandai selesai penuh jika masih ada jalur wajib yang gagal.
