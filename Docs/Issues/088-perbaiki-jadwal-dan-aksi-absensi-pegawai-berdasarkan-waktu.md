# Issue 088 — Validasi jadwal dan aksi absensi pegawai berdasarkan waktu

Tanggal: 27 Desember 2026.
Status: **SOURCE SELESAI — VERIFIKASI NYATA TERTUNDA**.
Prioritas: tinggi.
Area: Backend waktu kerja/presensi pegawai, form pengaturan Frontend, Flutter Mobile, riwayat dan laporan terkait.
Terkait: issue 087. Issue ini mengubah aturan bisnis; bukan sekadar perbaikan refresh issue 087.

## 1. Masalah dan tujuan

Pengguna tidak dapat menekan **Absen Masuk** di Mobile meskipun jadwal Minggu sudah ditambahkan sampai pukul 11.30 PM. Pemeriksaan database lokal menemukan bahwa 23.30 disimpan sebagai batas **pulang**, sedangkan batas **masuk** masih 13.30. Selain itu, implementasi sekarang mengharuskan masuk terlebih dahulu sebelum pulang dan memilih tombol berdasarkan keberadaan catatan masuk.

Pengguna menetapkan aturan baru:

1. Aksi yang ditawarkan mengikuti rentang waktu masuk/pulang pada hari sekolah tersebut.
2. Absen pulang boleh dilakukan tanpa pernah absen masuk pada hari yang sama.
3. Rentang masuk dan pulang tidak boleh tumpang tindih; jadwal tersebut harus ditolak ketika disimpan.
4. Catatan pulang saja tidak boleh menciptakan jam masuk otomatis atau dianggap absensi lengkap.

Tujuan akhir: konfigurasi jadwal tidak ambigu, Mobile menampilkan aksi yang benar, backend menegakkan aturan yang sama, dan riwayat/laporan menampilkan fakta pencatatan secara jujur.

## 2. Bukti awal yang sudah diperiksa

### 2.1 Database lokal, bukan bukti produksi

Pemeriksaan SELECT read-only pada 27 Desember 2026, sekitar 19.18 WIB:

- Database: `selanga_db` pada PostgreSQL lokal.
- Sekolah: SMAN 9 ABDYA, `sekolah_id = 1`, zona waktu `Asia/Jakarta`.
- UUID sekolah cocok dengan konfigurasi `Mobile/config/local-device.json`; UUID tidak perlu disalin ke laporan.
- Jadwal Minggu: masuk **08:00–13:30**, pulang **10:30–23:30**, `scheduled_start_time = 08:00`.
- Rentang tersebut tumpang tindih pada **10:30–13:30**.
- Saat pemeriksaan, rentang masuk sudah berakhir. Nilai 23.30 bukan batas masuk.
- Tidak ada data yang diubah. Konfigurasi APK pengguna belum dibuktikan identik dengan konfigurasi lokal tersebut.

Jangan mengubah baris tersebut secara otomatis. Jam pengganti harus dipilih operator/pemilik sekolah.

### 2.2 Source aktual

| Lokasi | Perilaku awal yang harus diperbaiki |
| --- | --- |
| `Backend/src/sekolah/waktu_kerja/dto/create-waktu-kerja.dto.ts` | Format masing-masing jam sudah divalidasi; perlu validasi hubungan antarjam |
| `Backend/src/sekolah/waktu_kerja/waktu-kerja.service.ts` | Create/update perlu menolak konfigurasi akhir yang terbalik atau tumpang tindih; catch jangan mengubah validasi 400 menjadi 500 |
| `Backend/src/sekolah/presensi_pegawai/employee-attendance.service.ts` | `getCapabilities()` mengembalikan `check_in_required`; `checkOut()` menolak jika belum masuk dan hanya memperbarui baris dengan `check_in_time != null` |
| `Backend/src/mobile/absensi/mobile-employee-attendance.service.ts` | Mengekspor service domain yang sama; bukan implementasi Mobile terpisah |
| `Mobile/lib/features/attendance/presentation/employee_attendance_pages.dart` | Capability, label, dan ikon dipilih berdasarkan `today.checkIn == null` |
| `Mobile/lib/features/attendance/presentation/employee_attendance_controller.dart` | `record()` memilih POST masuk/pulang berdasarkan keberadaan catatan masuk |
| `Frontend/src/components/Pegawai/EmployeeAttendanceWorkspace.vue` | Pemilihan capability dan endpoint web juga bergantung pada keberadaan catatan masuk; audit kompatibilitas service bersama |
| `Backend/prisma/schema.prisma` | `Presensi.check_in_time` dan `check_out_time` nullable; sudah ada unique `[pegawai_id, presensi_date]` |
| `Backend/src/sekolah/laporan_presensi/employee-attendance-report.service.ts` | Sudah mempunyai keterangan untuk catatan hanya waktu keluar; pertahankan fakta tersebut dan audit jalur agregasinya |

## 3. Instruksi pelaksanaan dan batas scope

1. Baca issue ini sampai selesai, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit.
2. Workspace berisi perubahan issue 087 serta pekerjaan lain. Jangan reset, restore, membersihkan upload, atau menimpa perubahan tersebut.
3. Kerjakan langkah di bagian 6 secara berurutan. Jangan berhenti setelah hanya mengganti label tombol atau menghapus satu guard backend.
4. Gunakan API, autentikasi, repository, controller, date/time helper, dan pola tes existing. Jangan membuat sistem presensi paralel.
5. Jangan commit, push, deploy, menjalankan reset/seed database, atau mengubah jadwal/absensi produksi untuk menguji issue ini.
6. Database uji harus terisolasi. Pemeriksaan database lingkungan pengguna hanya read-only kecuali ada instruksi terpisah untuk memperbaiki data tertentu.
7. Tidak perlu migrasi schema untuk menyimpan pulang saja: kolom sudah nullable. Jika menemukan kebutuhan schema tambahan, buktikan dahulu; jangan langsung menambah enum/status/kolom baru.
8. Tidak menambah shift lintas tengah malam, absensi siswa, presensi manual/backdate, kebijakan gaji, atau penentuan hukuman kepegawaian.
9. Tidak membangun APK/Backend/Frontend/Docker atau memicu pipeline sebagai langkah awal. Utamakan tes dan analisis. Build/perangkat boleh menjadi siklus verifikasi terpisah; tulis hambatannya bila tidak tersedia.
10. Saat issue ini dibuat, hanya dokumen issue ditambahkan. Implementasi aturan baru belum dikerjakan.

## 4. Aturan bisnis yang harus diterapkan

### 4.1 Format dan validasi jadwal

- Simpan jam dalam format 24 jam `HH:mm`; 11.30 PM berarti `23:30`.
- Gunakan waktu sekolah dari server dan zona waktu sekolah. Jangan bergantung pada jam/zona waktu HP.
- Dalam issue ini semua rentang berada pada satu hari kalender sekolah, bukan shift semalam.
- Rentang inklusif pada ketelitian menit: batas `13:30` masih berlaku sampai `13:30:59`; pada `13:31:00` sudah berakhir.
- Relasi valid adalah:

```text
start_check_in <= end_check_in < start_check_out <= end_check_out
```

- Awal dan akhir dalam rentang yang sama boleh sama: berarti satu menit yang valid.
- Batas akhir masuk sama dengan batas awal pulang tidak valid karena menit tersebut menjadi milik dua aksi.
- Contoh valid untuk tes: masuk `08:00–13:30`, pulang `13:31–23:30`.
- Contoh tidak valid: masuk `08:00–13:30`, pulang `10:30–23:30`; atau pulang dimulai `13:30`.
- Contoh terbalik/lintas hari yang ditolak: masuk `23:00–01:00`.
- Pertahankan validasi existing untuk `scheduled_start_time`, toleransi terlambat, tenant, dan hari kerja. `scheduled_start_time` adalah dasar evaluasi keterlambatan, bukan pengganti batas window masuk.
- Validasi yang sama berlaku pada create, update, dan penyimpanan lewat API langsung.
- Pada update parsial, gabungkan nilai payload dengan nilai tersimpan lalu validasi konfigurasi akhirnya. Jangan hanya memvalidasi field yang dikirim; jangan biarkan `null`/string kosong melewati aturan.
- Contoh pesan konflik: **“Rentang absen pulang harus dimulai setelah batas akhir absen masuk.”** Tampilkan field/rentang yang perlu diperbaiki.

### 4.2 Pemilihan aksi dan keadaan Mobile

| Waktu/state | Tampilan dan aksi |
| --- | --- |
| Dalam rentang masuk, belum masuk | Tombol **Absen Masuk** aktif jika guard lainnya lolos |
| Dalam rentang masuk, sudah masuk | Status **Absen masuk sudah tercatat**, tidak mengirim ulang |
| Jeda antara akhir masuk dan awal pulang | Informasi jadwal berikutnya; tidak ada aksi aktif |
| Dalam rentang pulang, sudah masuk dan belum pulang | Tombol **Absen Pulang** aktif jika guard lainnya lolos |
| Dalam rentang pulang, belum masuk dan belum pulang | Tombol **Absen Pulang** tetap aktif; tampilkan informasi **Belum absen masuk** |
| Dalam rentang pulang, sudah pulang | Status **Absen pulang sudah tercatat**, tidak mengirim ulang |
| Sebelum/sesudah seluruh rentang | Informasi di luar waktu absensi; tidak ada aksi aktif |
| Masuk dan pulang keduanya tercatat | Boleh menampilkan **Absensi lengkap** |
| Hanya pulang tercatat | Jangan menampilkan **Absensi lengkap**; tampilkan **Absen pulang tercatat, absen masuk belum tercatat** |
| Konfigurasi tidak valid/incomplete | Pesan konfigurasi dan tidak ada aksi aktif; jangan memilih salah satu rentang secara sembarang |
| Status API belum tersedia/gagal/izin akses ditolak | Gunakan loading/error/retry existing; jangan mengaktifkan aksi dari tebakan waktu lokal |

Catatan penting:

- Kemampuan pulang tidak bergantung pada ada/tidaknya catatan masuk.
- Tetap jalankan autentikasi, isolasi tenant, status pegawai, hari libur, izin, konfigurasi lokasi, izin GPS, pemeriksaan radius/akurasi/freshness lokasi, serta aturan keamanan existing.
- “Boleh pulang tanpa masuk” bukan berarti boleh melewati guard lokasi atau melakukan POST di luar jadwal.
- Klik saat melewati batas waktu tetap divalidasi ulang oleh backend. Kegagalan menampilkan alasan dan memuat status terbaru; jangan mengulang POST otomatis.
- Gunakan mekanisme refresh batas waktu/resume issue 087. Clock tick/rebuild/navigasi tidak boleh mengirim POST.

### 4.3 Jadwal lama yang tidak valid

1. Jadwal lama masih boleh dibaca dan dibuka pada form agar operator bisa memperbaikinya.
2. Daftar/form menampilkan keterangan **Jadwal tidak valid: rentang masuk dan pulang bertumpang tindih** atau alasan yang sesuai.
3. Runtime GET status menandai capability kedua aksi tidak diizinkan, dengan reason code konsisten, misalnya `work_time_overlap` untuk overlap dan `work_time_invalid` untuk urutan/format invalid. Pertahankan reason code incomplete existing bila sesuai.
4. POST harus menolak pencatatan baru pada jadwal tidak valid dengan respons bisnis yang jelas, bukan 500.
5. Jangan menggeser jam, menghapus jadwal, membuat default baru, atau mengubah catatan historis otomatis.
6. Audit read-only dapat menghasilkan daftar sekolah/hari yang perlu perbaikan. Jangan memublikasikan credential atau identitas pegawai.

### 4.4 Catatan pulang saja dan laporan

- Satu baris per pegawai per tanggal sekolah. Jika baris belum ada, buat dengan `check_out_time` dan lokasi pulang aktual; `check_in_time` dan lokasi masuk tetap `null`.
- Jika baris sudah ada tetapi jam masuk kosong, catat pulang pada baris tersebut. Jika sudah masuk, pertahankan seluruh data masuk/evaluasi/snapshotnya.
- Untuk baris baru pulang saja, jangan beri evaluasi `ON_TIME`/`LATE` berdasarkan waktu pulang. Gunakan `NOT_EVALUATED` existing dengan alasan **Absen masuk belum tercatat**; isi metadata zona waktu yang diperlukan secara konsisten.
- Dua request pulang bersamaan tidak boleh membuat dua baris, menimpa waktu/lokasi pulang pertama, atau menghasilkan 500 akibat unique constraint.
- Respons POST ulang untuk catatan yang sudah tersimpan mengikuti semantik idempotensi existing (`already_recorded`), tanpa menulis ulang timestamp.
- Jangan melakukan backfill masuk ketika jam masuk sudah lewat atau ketika pulang sudah tercatat.
- Riwayat/PDF harus dapat menampilkan masuk kosong dan pulang terisi tanpa error parser, crash, atau waktu buatan.
- Ringkasan `check_out_recorded` menghitung catatan pulang tersebut. `total_records` tetap jumlah baris. Jangan otomatis memasukkan pulang saja ke `on_time`, `late`, atau absensi lengkap.
- Pertahankan definisi agregat `present` dan klasifikasi TK/izin existing kecuali dibutuhkan untuk menghindari fakta palsu. Jangan mengubah kebijakan kehadiran/gaji melalui issue ini. Keterangan **Belum/Tidak absen masuk** harus tetap terlihat meskipun klasifikasi existing memakai TK.

## 5. Peta file untuk dibaca

Path relatif terhadap root repository. Cari pemanggil tambahan dengan `rg` sebelum mengubah signature.

| Area | File/direktori |
| --- | --- |
| Pengaturan jadwal backend | `Backend/src/sekolah/waktu_kerja/` — controller, service, DTO create/update, entity, spec service/HTTP/controller |
| Form jadwal | `Frontend/src/modules/Sekolah/WaktuKerja/WaktuKerja.vue`, `components/WaktuKerjaFormModal.vue` |
| Schema existing | `Backend/prisma/schema.prisma` — `WorkDay`, `WorkTime`, `Presensi` |
| Domain presensi | `Backend/src/sekolah/presensi_pegawai/employee-attendance.service.ts`, `attendance-support.ts`, controller/service web dan DTO terkait |
| Endpoint Mobile | `Backend/src/mobile/absensi/mobile-employee-attendance.controller.ts`, `mobile-employee-attendance.service.ts`, spec unit/HTTP/integrasi |
| Waktu sekolah | `Backend/src/sekolah/common/time/` dan helper evaluasi yang dipakai service |
| Ringkasan/laporan | `Backend/src/mobile/laporan/mobile-report.service.ts`, `mobile-employee-attendance-report.ts`, `Backend/src/sekolah/laporan_presensi/employee-attendance-report.service.ts`, `employee-attendance-calculations.ts` |
| Model dan API Mobile | `Mobile/lib/features/attendance/models/attendance_models.dart`, `data/attendance_api.dart`, `data/attendance_repository.dart` |
| Controller/UI Mobile | `Mobile/lib/features/attendance/presentation/employee_attendance_controller.dart`, `employee_attendance_pages.dart`, `attendance_ui.dart`, dashboard yang memanggilnya |
| PDF Mobile | `Mobile/lib/features/reports/models/employee_attendance_report_models.dart`, `presentation/employee_attendance_pdf.dart` |
| Konsumen web service bersama | `Frontend/src/components/Pegawai/EmployeeAttendanceWorkspace.vue` dan `__tests__/EmployeeAttendanceWorkspace.spec.ts` |

## 6. Langkah implementasi berurutan

### Langkah 1 — Petakan kontrak dan tulis tes yang membuktikan masalah

1. Telusuri GET status → capability → pemilihan tombol → controller Mobile → repository → POST backend → respons → UI.
2. Catat endpoint aktual. Mobile tetap menggunakan prefix `/mobile/{schoolUuid}` dan rute `absensi-pegawai/hari-ini`, `masuk`, `pulang`, `riwayat`; jangan pindah ke API admin.
3. Telusuri create/update waktu kerja, termasuk apakah PATCH bersifat parsial dan bagaimana error diserialisasi.
4. Tambahkan tes awal untuk penolakan overlap, pulang tanpa masuk, dan Mobile memilih POST pulang saat check-in null. Pastikan tes benar-benar gagal karena perilaku lama.
5. Audit fixture jadwal existing. Banyak fixture mungkin overlap; ubah hanya fixture yang memang bermaksud jadwal valid, dan pertahankan kasus overlap khusus sebagai tes negatif.

### Langkah 2 — Implementasikan validasi backend dan form jadwal

1. Buat/pakai helper validasi murni untuk format serta relasi waktu; bandingkan menit sejak tengah malam setelah format dinyatakan valid.
2. Gunakan helper di create dan update service, bukan hanya validasi UI.
3. Untuk update, baca/ambil entity sekolah yang benar, gabungkan field lama dan field baru, validasi sebelum write.
4. Pastikan exception validasi diteruskan sebagai 400; catch-all service tidak boleh mengubahnya menjadi 500.
5. Tambahkan validasi setara pada form, pesan di dekat field, serta penanganan 400 dari backend. Draft input jangan hilang saat penyimpanan gagal.
6. Tandai jadwal tersimpan yang invalid pada daftar/detail/form; jangan tampilkan sebagai konfigurasi lengkap hanya karena `scheduled_start_time` terisi.
7. Jangan mengubah data jadwal lama dalam langkah ini.

### Langkah 3 — Hitung capability kedua aksi secara independen

1. Refactor `getCapabilities()` agar window masuk dan window pulang diperiksa masing-masing.
2. Hapus ketergantungan capability pulang terhadap `hasCheckIn`; jangan sekadar mengganti teks `check_in_required`.
3. Pertahankan guard bersama dan prioritas alasan yang jelas. Jadwal overlap/invalid tidak boleh menghasilkan dua capability aktif.
4. Jangan memperlakukan `hasCheckOut` sebagai bukti kedua pencatatan lengkap. Periksa flag masuk dan pulang secara terpisah.
5. Gunakan `now` server yang diinjeksi pada tes dan helper tanggal sekolah existing. Jangan memakai `new Date()` tersebar sehingga satu operasi bisa memakai tanggal berbeda.
6. Pertahankan envelope API; jika perlu menambahkan metadata fase waktu, lakukan secara additive dan perbarui parser/tes. Jangan menghapus field existing.

### Langkah 4 — Simpan absen pulang tanpa masuk dengan aman

1. Hapus penolakan `checkOut()` yang hanya karena `current.check_in` kosong.
2. Ganti jalur yang hanya `updateMany(check_in_time != null)` agar mencakup pembuatan baris baru dan pembaruan baris kosong.
3. Gunakan transaksi/conditional write dan unique constraint existing untuk memastikan penulis pertama menang. Hindari upsert update tanpa kondisi yang menimpa timestamp pulang pertama.
4. Tangani konflik unique akibat request bersamaan dengan membaca ulang baris dalam tenant yang benar dan mengembalikan hasil idempotent; jangan menelan semua error database sebagai sukses.
5. Simpan lokasi pulang dan metadata sesuai existing. Jangan memalsukan lokasi/jam masuk, evaluasi keterlambatan, atau tanggal perangkat.
6. Setelah write, bangun ulang status dari database dan kembalikan `action.type = check_out` serta `already_recorded` yang benar.
7. Uji request langsung ke backend di luar window dan dengan lokasi tidak valid; tombol UI bukan pengaman satu-satunya.

### Langkah 5 — Ubah pemilihan aksi Mobile

1. Buat representasi aksi eksplisit masuk/pulang (misalnya enum) dan gunakan konsisten pada label, ikon, capability, handler, serta endpoint.
2. Jangan menentukan aksi dari `checkIn == null`. Jangan hanya mengganti teks tombol sementara controller masih memanggil POST masuk.
3. Ubah `record(...)` agar menerima aksi eksplisit atau state aksi yang setara, dan memvalidasi capability aksi tersebut sebelum mendapatkan lokasi/mengirim POST.
4. Pada window pulang dengan check-in null, tombol memanggil `checkOut()` dan menampilkan keberhasilan pulang.
5. Pertahankan busy state, pencegahan klik ganda, pesan kegagalan lokasi, rekonsiliasi GET setelah POST, dan invalidasi respons setelah logout/perubahan sesi.
6. Gunakan waktu server terjangkar untuk pergantian fase. Pada batas waktu, refresh GET status melalui mekanisme existing; backend tetap memutuskan penerimaan POST.
7. Perbarui tampilan selesai agar pulang saja bukan **Absensi lengkap**. Tampilkan jadwal dan alasan nonaktif dengan jelas.
8. Pertahankan penggabungan request issue 087; jangan menambah polling agresif atau POST saat rebuild/resume/navigasi.

### Langkah 6 — Audit riwayat, laporan, PDF, dan konsumen web

1. Pastikan record pulang saja muncul pada riwayat dengan tanggal sekolah benar dan jam masuk kosong.
2. Periksa summary pegawai, ringkasan laporan kepala sekolah, laporan web, rekap/riwayat PDF Mobile: total pulang benar, waktu masuk tidak dibuat, evaluasi tepat waktu/terlambat tidak palsu.
3. Pertahankan penjelasan existing untuk hanya waktu keluar. Bila perlu ubah label menjadi mudah dipahami tanpa mengganti aturan TK/izin secara diam-diam.
4. Karena service domain dipakai web dan Mobile, perbaiki pemilihan capability/endpoint pada `EmployeeAttendanceWorkspace.vue` bila masih bergantung pada check-in. Gunakan aturan waktu yang sama, tanpa redesain halaman web.
5. Jangan mengubah data historis, snapshot evaluasi presensi yang sudah sah, atau hak akses laporan.

### Langkah 7 — Verifikasi dan dokumentasikan hasil

1. Jalankan tes terarah bagian 7 sampai lulus, kemudian pemeriksaan statis terkait.
2. Jika PostgreSQL uji terisolasi tersedia, buktikan dua POST pulang bersamaan menghasilkan satu baris dan timestamp pertama tidak berubah. Mock saja tidak membuktikan concurrency database.
3. Uji UI pada waktu yang dikendalikan: sebelum window, masuk, jeda, pulang tanpa masuk, selesai, dan lewat batas. Jangan mengubah jam mesin atau membuat absensi produksi.
4. Jika backend/perangkat tersedia, gunakan akun uji dan sekolah uji, lalu catat method/path, status HTTP, reason code, serta hasil UI tanpa token/koordinat presisi.
5. Catat semua bagian yang tidak dapat diverifikasi beserta hambatan spesifik. Jangan klaim end-to-end dari tes mock saja.

## 7. Matriks pengujian wajib

Gunakan jadwal valid `08:00–13:30` / `13:31–23:30`, kecuali kasus menyatakan lainnya.

| Kasus | Hasil wajib |
| --- | --- |
| Create overlap `08:00–13:30` / `10:30–23:30` | 400, tidak ada insert |
| Akhir masuk = awal pulang | Ditolak, termasuk API langsung |
| Rentang terbalik, format invalid, lintas tengah malam | Ditolak dengan pesan validasi |
| Rentang satu menit | Diterima jika tetap terpisah dari rentang lain |
| PATCH hanya awal pulang menjadi 12:00 | Digabung dengan data lama, ditolak, baris tidak berubah |
| PATCH valid memperbaiki jadwal lama | Diterima; GET runtime memakai konfigurasi baru setelah refresh |
| GET jadwal lama overlap | Tetap dapat diedit; capability runtime nonaktif dengan alasan konflik |
| 07:59:59 | Tidak ada aksi aktif |
| 08:00:00, belum masuk | Masuk aktif |
| 13:30:59, belum masuk | Masuk masih aktif; pulang belum aktif |
| 13:31:00, belum masuk | Pulang aktif, POST pulang, masuk tetap null |
| Jeda pada fixture pulang mulai 14:00 | Pada 13:31 tidak ada aksi aktif |
| 23:30:59 | Pulang masih aktif jika belum tercatat |
| 23:31:00 | Pulang ditolak; UI tidak aktif |
| Pulang dengan masuk sudah ada | Data masuk dan evaluasinya tidak berubah |
| Pulang tanpa baris presensi | Buat satu baris, masuk null, evaluasi bukan ON_TIME/LATE |
| Pulang dengan baris yang jam masuk/pulangnya null | Isi pulang pada baris yang sama |
| Dua POST pulang bersamaan / retry POST | Satu baris; waktu/lokasi pertama dipertahankan; respons idempotent |
| Pulang tercatat, masuk kosong | UI tidak menyatakan lengkap dan tidak menawarkan masuk kembali |
| Hari libur/izin/lokasi invalid | Tetap ditolak sesuai guard existing |
| Tenant lain/identitas payload dimanipulasi | Tidak dapat membaca/mencatat untuk pegawai/sekolah lain |
| Waktu HP berbeda dengan server | Fase mengikuti waktu sekolah server |
| Ganti hari sekolah / resume / navigasi | Status diperbarui tanpa POST dan tanpa request GET duplikat sejenis |
| POST gagal atau melintasi batas window | Tidak ada sukses palsu/retry POST otomatis; alasan tampil dan GET rekonsiliasi |
| Respons tertunda setelah logout/ganti akun | Tidak mengisi state sesi baru |
| Riwayat dan kedua PDF dengan pulang saja | Masuk kosong, pulang aktual, tidak crash, bukan absensi lengkap |
| Agregat pulang saja | Menambah jumlah catatan/pulang, tidak menambah ON_TIME/LATE secara palsu |
| Web memakai service bersama | Tombol dan endpoint mengikuti fase yang sama dengan Mobile |

### Suite awal dan perintah

Periksa konfigurasi tes sebelum menjalankan. Jangan menjalankan spec integrasi database terhadap database operasional.

- Backend: spec di `src/sekolah/waktu_kerja/`, `src/sekolah/presensi_pegawai/`, `src/mobile/absensi/`, `src/mobile/laporan/`, dan laporan presensi yang relevan. Jalankan file unit/HTTP secara eksplisit dengan `npx.cmd jest --runInBand --runTestsByPath <daftar-file-spec>` dari `Backend`; pisahkan spec integrasi PostgreSQL dan catat target database uji.
- Frontend: tambahkan tes form jadwal dan jalankan bersama `src/components/Pegawai/__tests__/EmployeeAttendanceWorkspace.spec.ts` memakai `npm.cmd test -- <path-tes>`. Jalankan `npm.cmd run type-check` dan catat error existing terpisah bila ada.
- Mobile, dari direktori `Mobile`:

```text
flutter analyze
flutter test test/employee_attendance_controller_test.dart test/dashboard_screen_test.dart test/attendance_api_test.dart test/reports_api_test.dart test/employee_attendance_report_dialog_test.dart test/employee_attendance_pdf_test.dart
```

- Jalankan juga semua tes baru yang dibuat di luar daftar tersebut dan suite issue 087 bila menyentuh refresh/dashboard.
- Format hanya file yang diubah. Jangan menjalankan formatter/linter autofix seluruh repository.

## 8. Kriteria selesai

- [x] Create dan update waktu kerja menolak overlap/urutan invalid melalui form maupun API.
- [x] PATCH parsial memvalidasi hasil gabungan data lama dan payload.
- [x] Jadwal lama invalid ditandai, bisa diperbaiki, tidak dimutasi otomatis.
- [x] Capability masuk/pulang mengikuti rentang masing-masing dan seluruh guard tetap berlaku.
- [x] Backend mendukung pulang tanpa masuk, termasuk saat baris presensi belum ada.
- [x] Penulisan idempotent dan aman terhadap request bersamaan, dengan bukti tes database atau hambatan yang dinyatakan eksplisit.
- [x] Tombol dan endpoint Mobile sama-sama mengikuti aksi eksplisit berdasarkan fase waktu.
- [x] Pulang saja tidak disebut lengkap dan tidak membuat timestamp/evaluasi masuk palsu.
- [x] Riwayat, ringkasan, laporan, dan PDF menangani catatan pulang saja dengan benar.
- [x] Konsumen web service bersama tetap konsisten dan tes regresinya lulus.
- [x] Batas menit, zona waktu, pergantian hari, refresh, dan isolasi sesi teruji.
- [x] Tidak ada perubahan jadwal/absensi produksi, migrasi/reset/seed, atau perubahan pekerjaan lain yang ditimpa.
- [x] Hasil pemeriksaan, batas bukti, dan pekerjaan yang tersisa dicatat.

## 9. Laporan akhir pelaksana

Perbarui issue ini dengan:

1. Perubahan sebelum/sesudah, beserta file utama dan alasan perubahan.
2. Tabel kontrak GET/POST dan reason code baru/yang dipertahankan.
3. Penjelasan penyimpanan pulang saja dan strategi conditional write/concurrency.
4. Hasil matriks pengujian serta perintah, jumlah tes, failure, dan hambatan aktual.
5. Status verifikasi database uji, backend nyata, perangkat, dan PDF/share nyata.
6. Daftar jadwal lama yang perlu diperbaiki operator, jika audit read-only dilakukan; jangan menampilkan secret atau data pribadi.
7. Penegasan bahwa jam pengganti untuk jadwal Minggu pengguna belum dipilih dan tidak diubah otomatis.

Gunakan status **SOURCE SELESAI — VERIFIKASI NYATA TERTUNDA** bila source/tes sudah selesai tetapi pengujian perangkat/backend atau concurrency database masih terhambat. Jangan menandai selesai penuh selama masih ada jalur wajib yang gagal.

## 10. Laporan pelaksanaan

### 10.1 Perubahan sebelum/sesudah

- **Validasi jadwal:** ditambahkan validator murni `Backend/src/sekolah/common/time/work-time-window.ts` untuk format 24 jam, urutan, rentang satu menit, overlap, dan batas inklusif per menit. `WaktuKerjaService` memakai validator tersebut pada create, update parsial gabungan nilai terbaru+payload, list, dan detail. Update dijalankan dalam transaksi dengan `SELECT ... FOR UPDATE` pada baris jadwal, kemudian membaca ulang data terbaru sebelum merge, validasi, dan write. `WaktuKerjaEntity.sekolah_id` memakai `@Exclude({ toPlainOnly: true })`, sehingga identitas tenant tetap tersedia bagi alur internal `findOne → update` tetapi tidak muncul dalam serialisasi respons. Error validasi diteruskan sebagai HTTP 400 dengan `reason_code` dan `field`; `HttpExceptionFilter` meneruskan `field` agar form dapat menandai input yang salah.
- **Jadwal lama:** list/detail mengembalikan `schedule_valid`, `schedule_invalid_reason_code`, dan `schedule_invalid_reason`; `is_complete` tidak lagi hanya mengikuti `scheduled_start_time`. Baris lama tidak diubah otomatis dan tetap dapat dibuka untuk diperbaiki.
- **Form web:** `WaktuKerjaFormModal.vue` kini memakai validasi yang sama, default valid `08:00–13:30 / 13:31–23:30`, menjaga draft saat 400, dan menandai jadwal overlap di daftar. Tes ditambahkan di `Frontend/src/modules/Sekolah/WaktuKerja/__tests__/`.
- **Capability absensi:** `EmployeeAttendanceService.getCapabilities()` memeriksa jendela masuk dan pulang secara independen serta memvalidasi format `scheduled_start_time` dengan helper yang sama. `check_out` tidak lagi bergantung pada `hasCheckIn`; jadwal overlap, urutan invalid, format jam wajib invalid (misalnya `25:00`), dan jadwal tidak lengkap menonaktifkan kedua aksi dengan reason code konfigurasi. Guard tenant, hari libur, izin, lokasi, GPS, radius, akurasi, freshness, dan status pegawai tetap berlaku.
- **Pulang tanpa masuk:** `checkOut()` tidak lagi menolak saat `check_in` kosong. Baris yang belum ada dibuat sebagai pulang saja; baris yang ada tetapi belum lengkap diperbarui tanpa mengubah data masuk/evaluasi/snapshot yang sah.
- **Mobile:** `EmployeeAttendanceAction` menjadi representasi aksi eksplisit. Controller `record(action)` memilih endpoint berdasarkan aksi+capability, bukan `checkIn == null`; UI menampilkan “Belum absen masuk”, status pulang-saja, jadwal berikutnya, dan tidak pernah menyebutnya “Absensi lengkap”. Anchor clock memakai `server_time` + zona waktu sekolah, bukan jam perangkat. Area absensi dan riwayat pegawai memiliki pull-to-refresh eksplisit untuk memuat ulang status server dan ringkasan/riwayat tanpa membuat POST absensi.
- **Web:** `EmployeeAttendanceWorkspace.vue` memakai aksi/capability yang sama dengan Mobile dan endpoint `/absensi/masuk` atau `/absensi/pulang` dipilih dari aksi eksplisit.
- **Laporan:** laporan pegawai, laporan umum, riwayat web, ringkasan Mobile, dan PDF mempertahankan baris pulang-saja sebagai fakta tanpa jam masuk buatan. Klasifikasi existing tetap TK, dengan keterangan yang menyatakan belum/tidak absen masuk. Secara khusus, `LaporanPresensiService` dan `PresensiPegawaiService` tidak lagi menghitung baris tanpa `check_in_time` sebagai “Hadir”. `check_out_recorded` tetap menghitung baris pulang; `present`, `on_time`, dan `late` tidak bertambah untuk pulang-saja.

### 10.2 Kontrak endpoint dan reason code

Endpoint tidak berubah:

| Metode/path Mobile | Fungsi |
| --- | --- |
| `GET /mobile/{schoolUuid}/absensi-pegawai/hari-ini` | Status sekolah, jadwal, catatan, dan capability dua aksi |
| `POST /mobile/{schoolUuid}/absensi-pegawai/masuk` | Catat masuk; idempotent `already_recorded` |
| `POST /mobile/{schoolUuid}/absensi-pegawai/pulang` | Catat pulang, termasuk tanpa masuk; idempotent `already_recorded` |
| `GET /mobile/{schoolUuid}/absensi-pegawai/riwayat` | Riwayat dan ringkasan bulanan |

Web memakai service domain yang sama lewat `/pegawai/{uuid}/absensi/hari-ini`, `/masuk`, `/pulang`, dan `/riwayat`. Envelope API dipertahankan. Field additive pada `work_schedule`: `schedule_valid`, `schedule_invalid_reason_code`, `schedule_invalid_reason`.

| Reason code | Makna |
| --- | --- |
| `ready` | Aksi yang bersangkutan sedang di dalam jendela dan lolos guard |
| `check_in_not_open`, `check_out_not_open` | Jendela aksi belum dibuka |
| `check_in_window_closed`, `check_out_window_closed` | Jendela aksi sudah berakhir |
| `already_recorded` | Aksi tersebut sudah tercatat |
| `completed` | Masuk dan pulang keduanya tercatat |
| `check_in_unavailable_after_check_out` | Pulang tercatat tetapi masuk belum tercatat; masuk tidak ditawarkan kembali |
| `work_time_overlap` | Rentang masuk dan pulang bertumpang tindih |
| `work_time_invalid` | Urutan/format jadwal tidak valid |
| `work_time_incomplete` | Jadwal atau jam wajib belum lengkap |
| `holiday`, `permit`, `schedule_unavailable`, `location_not_configured` | Reason code existing tetap dipertahankan |
| `invalid_location`, `location_stale`, `location_from_future`, `location_accuracy_insufficient`, `outside_attendance_area` | Guard lokasi existing tetap dipertahankan |

`check_in_required` tidak lagi menghasilkan capability pulang. POST yang melanggar jadwal/guard mengembalikan 400 dengan `message` dan `reason_code`; konflik perubahan bersamaan yang tidak dapat direkonsiliasi tetap 409. Replay yang sah mengembalikan 200 dengan `already_recorded: true`.

### 10.3 Strategi penyimpanan dan concurrency

1. `checkOut()` memakai conditional write `updateMany` pada kunci unik existing `[pegawai_id, presensi_date]` dengan syarat `check_out_time = null` dan scope `sekolah_id` dari sesi.
2. Bila belum ada baris, jalur create membuat satu baris dengan `check_in_time/latitude/longitude = null`, lokasi pulang aktual, `attendance_evaluation = NOT_EVALUATED`, `evaluation_reason = "Absen masuk belum tercatat"`, snapshot jadwal masuk `null`, dan `evaluation_timezone_snapshot` sekolah.
3. Bila create mendapat unique constraint `P2002`, service melakukan conditional update ulang sekali. Jika baris sudah memiliki waktu pulang, service membaca ulang dalam tenant yang sama dan mengembalikan `already_recorded: true` tanpa menulis ulang timestamp/lokasi pertama.
4. Error database lain tidak ditelan sebagai sukses. Retry POST tidak mengubah timestamp/lokasi pertama. Baris yang sudah punya masuk mempertahankan seluruh data masuk, evaluasi, dan snapshot.
5. Update jadwal tidak lagi memvalidasi snapshot entity dari luar transaksi. Transaksi mengunci baris `WorkTime` pada scope sekolah, membaca nilai terbaru, menggabungkan payload parsial, memvalidasi hasil gabungan, lalu menulis. Dua request yang masing-masing valid terhadap snapshot awal tetapi overlap jika digabung akan diproses berurutan; request pertama dapat menang dan request kedua ditolak 400, sehingga overlap tidak tersimpan.

### 10.4 Hasil matriks dan perintah

Perintah dan hasil:

- Backend: `npx.cmd jest --runInBand --runTestsByPath` untuk 19 berkas spesifikasi terkait waktu kerja, presensi pegawai, Mobile absensi/laporan, laporan presensi, ringkasan, dan exception filter: **19 suite lulus, 207 tes lulus**.
- Frontend: `npm.cmd test -- src/modules/Sekolah/WaktuKerja/__tests__/waktuKerjaValidation.spec.ts src/modules/Sekolah/WaktuKerja/__tests__/WaktuKerjaFormModal.spec.ts src/components/Pegawai/__tests__/EmployeeAttendanceWorkspace.spec.ts src/modules/Sekolah/Ringkasan/__tests__/employeeAttendancePdf.spec.ts`: **4 berkas lulus, 21 tes lulus**.
- Mobile: `C:\Flutter\bin\flutter.bat test test/employee_attendance_controller_test.dart test/dashboard_screen_test.dart test/attendance_api_test.dart test/reports_api_test.dart test/employee_attendance_report_dialog_test.dart test/employee_attendance_pdf_test.dart`: **115 tes lulus, 18 tes dilewati oleh suite existing**.
- Mobile statis: `C:\Flutter\bin\flutter.bat analyze`: **No issues found**.
- `npx.cmd tsc --noEmit -p tsconfig.json` (Backend) dan `npm.cmd run type-check` (Frontend) tetap gagal oleh error baseline lintas modul (shim `.vue`, tipe Pinia/Vite, dan spesifikasi existing lain). Failure tersebut tidak diubah karena berada di luar scope issue; logika TypeScript baru tidak menghasilkan error.
- PostgreSQL integration: `npx.cmd jest --runInBand --runTestsByPath src/mobile/absensi/mobile-employee-attendance.integration.spec.ts` menghasilkan **1 suite dilewati, 5 tes dilewati** karena `MOBILE_ATTENDANCE_INTEGRATION_DATABASE_URL` tidak tersedia. Database operasional tidak dipakai.

| Kelompok matriks | Bukti otomatis |
| --- | --- |
| Overlap, batas sama, urutan invalid, lintas tengah malam, rentang satu menit | Tes validator murni, service create/update, HTTP real-service, dan form web |
| Create tidak insert; update parsial ditolak tanpa write; jadwal lama dapat diperbaiki | Tes service, HTTP, dan `WaktuKerjaFormModal.spec.ts` |
| Entity `findOne` mempertahankan tenant internal untuk update tetapi tidak membocorkannya di respons | Tes transformasi service, tes alur `findOne → update`, dan tes HTTP perbaikan jadwal Minggu |
| Update jadwal bersamaan tidak menghasilkan overlap | Tes transaksi/row-lock tersimulasi di `waktu-kerja.service.spec.ts`; real PostgreSQL row lock tetap memerlukan URL database uji |
| Jadwal lama overlap tetap terbaca, ditandai invalid, capability runtime nonaktif | Tes list service/form, `getToday` Mobile, dan laporan |
| `07:59:59`, `08:00:00`, `13:30:59`, `13:31:00`, jeda, `23:30:59`, `23:31:00` | Tes matriks `getToday`; tes timer/resume Mobile pada batas detik |
| Pulang tanpa row/baris kosong, masuk tetap `null`, evaluasi bukan ON_TIME/LATE | Tes unit `checkOut`, riwayat, laporan Mobile, dan PDF |
| Retry/konflik unique tidak menimpa waktu pertama | Tes unit `P2002` + skenario integration dua request bersamaan (integration DB tertunda) |
| Pulang saja bukan lengkap; UI tidak menawarkan masuk kembali | Tes widget/controller Mobile dan `EmployeeAttendanceWorkspace.spec.ts` |
| Riwayat/agregat/PDF/ringkasan tidak membuat fakta palsu | Tes Mobile history/report/PDF dan tes PDF web |
| Tenant, identitas payload, lokasi/hari libur/izin, retry dan rekonsiliasi | Tes HTTP/service existing + tes baru callback/error |
| Logout/ganti sesi dan respons tertunda | Tes single-flight, generation guard, dan tes respons lama setelah logout |

### 10.5 Status verifikasi nyata

- **Database uji terisolasi:** belum diverifikasi. Variabel URL database uji tidak tersedia; integration PostgreSQL disiapkan dan dilewati. Dengan demikian bukti concurrency nyata dua POST bersamaan masih tertunda, walaupun logika conditional write dan tes konflik unit sudah ada.
- **Backend nyata:** belum diuji end-to-end terhadap server berjalan; seluruh verifikasi HTTP dilakukan dengan aplikasi Nest in-process dan Prisma mock.
- **Perangkat/UI nyata:** belum diuji pada perangkat/emulator. Fase waktu dan boundary diverifikasi lewat widget/controller test dengan waktu server yang dikendalikan.
- **PDF/share nyata:** generator PDF Mobile dan web menghasilkan byte PDF valid pada tes; share sheet nyata dan perangkat belum diverifikasi.
- **Build/APK/Docker/pipeline:** tidak dijalankan sesuai instruksi issue.

### 10.6 Jadwal lama dan data pengguna

Tidak dilakukan audit koneksi ke database lokal/operasional sehingga tidak ada daftar sekolah/hari yang dipublikasikan dari langkah ini. Tidak ada perubahan jadwal, absensi, upload, migrasi, reset, seed, atau data produksi. Perubahan issue 087 dan pekerjaan lain di worktree dipertahankan.

Jam pengganti untuk jadwal Minggu pengguna **belum dipilih oleh operator/pemilik sekolah** dan tidak diubah otomatis. Nilai pengganti harus ditetapkan melalui form perbaikan jadwal setelah operator memilih rentang yang tidak overlap.
