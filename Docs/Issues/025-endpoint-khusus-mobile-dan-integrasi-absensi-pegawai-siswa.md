# Issue 025 — Endpoint Khusus Mobile dan Integrasi Absensi Pegawai/Siswa

## Status dan tujuan

`TEMUAN DIPERBAIKI PADA SOURCE; APK FINAL PERLU BUILD BARU` — status
`SELESAI` sebelumnya ditinjau kembali setelah ditemukan tiga regresi awal dan
lima regresi lanjutan pada integrasi Flutter. Seluruh regresi sudah
diperbaiki dan diverifikasi, tetapi APK lama tidak mewakili source terbaru.

Buat endpoint baru khusus mobile untuk absensi pegawai dan siswa, lalu hubungkan aplikasi Flutter ke endpoint tersebut. Data absensi, riwayat, pilihan kelas/jadwal, dan ringkasan harus berasal dari backend. Mobile tidak boleh memanggil endpoint absensi web yang sudah ada. Setiap kali menu Absensi Pegawai atau Absensi Siswa dibuka, tab awal harus Absensi.

Dokumen ini merupakan instruksi pelaksanaan untuk AI berikutnya. Pembuatan dokumen belum berarti implementasi endpoint selesai.

## Instruksi wajib untuk AI pelaksana

1. Baca issue sampai selesai, instruksi repository yang berlaku, dan `git status --short`. Workspace memiliki banyak perubahan pengguna. Jangan reset, restore, atau menimpa perubahan di luar lingkup.
2. **Langsung kerjakan semua langkah yang belum selesai.** Jangan berhenti setelah analisis, rencana, backend saja, atau contoh kode. Selesaikan integrasi mobile dan verifikasi yang bisa dilakukan pada pekerjaan yang sama.
3. **Jangan terlalu banyak bertanya.** Gunakan keputusan dalam issue ini untuk hal rutin. Tanya hanya jika keputusan material keamanan, data, biaya, atau perubahan sulit dibatalkan tidak dapat diselesaikan dari source dan instruksi ini. Jika satu bagian terhambat, lanjutkan bagian independen dan laporkan penghambat spesifik.
4. Telusuri invariant autentikasi, tenant, waktu sekolah, relasi jadwal, dan keunikan catatan sebelum mengedit. Gunakan pemilik aturan domain yang tepat. Jangan menyalin controller web lalu menghilangkan guard.
5. Endpoint baru harus berada di namespace `/mobile/:uuid/...`. Jangan memanggil endpoint `/sekolah/:uuid/...` dari mobile maupun melakukan HTTP internal ke endpoint tersebut. Tabel database dan helper domain yang sesuai tetap boleh dan sebaiknya dipakai bersama.
6. **Build artefak hanya SATU KALI TOTAL, di akhir seluruh pekerjaan**, yaitu build APK debug pada langkah 8. Jangan build per tahap, menjalankan tiga build, atau menambahkan build Backend/Frontend. Backend diverifikasi dengan tes dan TypeScript `--noEmit`.
7. Sebelum build final, selesaikan source, dokumentasi kontrak, format, typecheck, analyze, dan tes relevan. Ulangi pemeriksaan hanya jika ada perubahan, kegagalan, atau temuan baru yang membutuhkannya.
8. Jangan menjalankan `flutter run`, build appbundle/release/Windows/iOS, Gradle langsung, `npm run build`, `nest build`, rebuild Docker, atau memicu CI build. Gunakan tes dan server development existing untuk pemeriksaan sebelum build final.
9. Jika satu build final gagal, diagnosis dan perbaiki source yang relevan, lalu gunakan analyze/tes untuk verifikasi. **Jangan build kedua tanpa instruksi baru pengguna.** Catat bahwa APK belum tersedia atau tidak mewakili source final jika ada edit setelah build.
10. Jangan commit, push, deploy, mengubah data produksi, memasang dependency tanpa kebutuhan nyata, atau menjalankan migrasi destruktif. Bila perubahan skema benar-benar diperlukan, buat migrasi aman dan dokumentasikan penerapannya; jangan mengubah database di luar scope development yang sudah diotorisasi.
11. Jangan menandai selesai hanya karena UI sudah menampilkan card. Laporkan endpoint, akses, integrasi nyata, bukti tes, satu percobaan build, dan pekerjaan terhambat secara jujur. Pekerjaan tersisa yang masih bisa diselesaikan harus langsung dilanjutkan sebelum menutup tugas.

## Temuan awal yang harus diperiksa ulang

| Area | Kondisi saat issue dibuat |
| --- | --- |
| Mobile backend | `Backend/src/mobile/mobile.module.ts` hanya mengimpor modul autentikasi. Belum ada modul absensi mobile. |
| Autentikasi | `JwtMobileAuthGuard`, `JwtMobileStrategy`, dan `CurrentMobileUser` sudah tersedia. Strategy memvalidasi sesi aktif serta pegawai aktif dan menyediakan identitas pegawai/sekolah. Guard generik belum menunjukkan pemeriksaan kecocokan UUID path dengan sekolah sesi; pastikan invariant ini ditambahkan pada batas mobile yang tepat. |
| Absensi pegawai Flutter | `_now` memakai `DateTime.now()`, Masuk/Pulang masih `--:--`, tombol absen disabled, ringkasan dan riwayat belum mengambil API. |
| Absensi siswa Flutter | Filter kelas/tanggal/bulan, daftar siswa, tombol simpan, dan riwayat masih placeholder/disabled. |
| Pesan kegagalan | Teks “belum dapat dimuat” merupakan tampilan tetap, bukan respons kegagalan API. |
| Client HTTP | `AuthenticatedClient` sudah menyediakan GET/POST dan refresh sesi bersama. Gunakan kembali, jangan membuat sistem token kedua. |
| Tab awal | `_employeeView` dan `_studentView` berawal dari Absensi, tetapi pilihan Riwayat terakhir dipertahankan saat berpindah menu. Pengguna kini meminta selalu kembali ke Absensi ketika menu dibuka. |
| Layout | Scroll sudah di bawah header tetap pada pegawai, siswa, riwayat, dan akun. Card pertama mempunyai padding atas 22 logical px. Label “Absensi pegawai belum tersedia” sudah dihapus. |

Endpoint web seperti `/sekolah/:uuid/presensi` dan `/sekolah/:uuid/absensi-siswa` sudah tersedia, tetapi bukan kontrak untuk aplikasi mobile. Endpoint presensi web juga memakai `SekolahAdminGuard`. Keberadaan endpoint web bukan bukti token mobile boleh mengaksesnya.

## File awal untuk penelusuran

- `Backend/src/mobile/mobile.module.ts`, `auth/auth.module.ts`, `auth/auth.service.ts`, `auth/auth.controller.ts`.
- `Backend/src/mobile/common/guards/jwt-auth.guard.ts`, `strategies/jwt.strategy.ts`, dan `decorators/current-mobile-user.decorator.ts`.
- `Backend/prisma/schema.prisma`: `Sekolah`, `Pegawai`, `Presensi`, `WorkTime`, `WorkDay`, hari libur, `Permit`, `SubjectSchedule`, `Kelas`, `Siswa`, `PresensiSiswa`, serta enum status.
- `Backend/src/sekolah/common/time/school-timezone.ts` dan tesnya; baca Issue 015 untuk evaluasi waktu kerja/keterlambatan existing.
- `Backend/src/sekolah/presensi/presensi.service.ts`, `absensi_siswa/absensi_siswa.service.ts`, `jadwal_mata_pelajaran/`, dan `permit/` sebagai referensi domain, bukan controller yang akan dipanggil mobile.
- `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart` dan `Mobile/test/dashboard_screen_test.dart`.
- `Mobile/lib/core/network/authenticated_client.dart`, `api_client.dart`, `api_exception.dart`, `core/session/`, `core/config/api_config.dart`, `app/app.dart`, dan `app/app_router.dart`.
- `Mobile/test/test_helpers.dart`, tes network/auth existing, dan `Mobile/config/README.md`.

Issue 024 pernah meminta tab terakhir dipertahankan. **Keputusan terbaru pada issue 025 menggantikan ketentuan itu:** masuk ke masing-masing menu absensi selalu memilih tab Absensi. Tidak perlu mengubah catatan historis Issue 024.

## Kontrak endpoint yang dituju

Semua path berikut relatif terhadap origin/prefix API existing. `:uuid` adalah UUID sekolah. Gunakan guard mobile dan struktur sukses `{ data: ... }`, dengan DTO serta dokumentasi Swagger yang menjelaskan request/response. Jangan membocorkan token, password, seluruh objek pegawai, atau data pribadi siswa yang tidak diperlukan.

| Method dan path | Kebutuhan |
| --- | --- |
| `GET /mobile/:uuid/absensi-pegawai/hari-ini` | Waktu server, timezone sekolah, tanggal sekolah, jadwal kerja, status masuk/pulang, izin/libur jika relevan, serta kemampuan check-in/check-out dan alasannya. |
| `POST /mobile/:uuid/absensi-pegawai/masuk` | Catat masuk untuk pegawai dari sesi menggunakan waktu server; tanpa ID pegawai atau waktu kiriman perangkat. |
| `POST /mobile/:uuid/absensi-pegawai/pulang` | Catat pulang pegawai dari sesi menggunakan waktu server; wajib ada catatan masuk yang valid. |
| `GET /mobile/:uuid/absensi-pegawai/riwayat?month=YYYY-MM&page=1&limit=20` | Riwayat pribadi, total, dan ringkasan bulanan dari seluruh periode filter, bukan hanya halaman aktif. |
| `GET /mobile/:uuid/absensi-siswa/kelas` | Kelas dan jadwal mengajar yang memang boleh diakses pegawai sesi. Tidak menampilkan semua kelas sekolah secara otomatis. |
| `GET /mobile/:uuid/absensi-siswa?subject_schedule_id=ID&date=YYYY-MM-DD&page=1&limit=20` | Daftar siswa aktif kelas pada jadwal berizin beserta catatan/status yang sudah tersimpan untuk tanggal tersebut. |
| `POST /mobile/:uuid/absensi-siswa` | Simpan satu batch status siswa untuk satu jadwal dan tanggal, secara atomik; body dijelaskan di bawah. |
| `GET /mobile/:uuid/absensi-siswa/riwayat?kelas_id=ID&month=YYYY-MM&page=1&limit=20` | Riwayat dan ringkasan kelas yang dibatasi lagi ke jadwal milik pegawai sesi. Sertakan identitas jadwal agar dua pelajaran tidak tercampur. |

Body simpan siswa: `{ subject_schedule_id, date, entries: [{ siswa_id, status, note? }] }`. Gunakan enum `StatusPresensiSiswa` existing; petakan kode/tulisan UI secara eksplisit, jangan membuat enum status database baru. Tolak batch kosong, ID siswa ganda, ID tidak valid, catatan melampaui batas yang ditentukan DTO, dan batch terlalu besar. Gunakan batas tetap yang wajar, misalnya maksimal 100 entry, dan dokumentasikan. UI memecah penyimpanan berdasarkan pilihan pengguna bila kelas lebih besar; jangan diam-diam mengabaikan siswa lain.

Respons hari ini minimal memiliki `server_time` berupa ISO timestamp, `timezone`, `date`, `work_schedule` nullable, catatan masuk/pulang nullable, evaluasi keterlambatan, dan kemampuan tindakan beserta alasan. Daftar memakai `items`, `total`, `page`, `limit`; tuliskan bentuk aktual dalam dokumentasi dan gunakan secara konsisten di Dart. Nilai belum ada memakai `null`, bukan string `--:--` dari backend.

## Invariant keamanan dan domain

1. Semua endpoint membutuhkan token **mobile** yang valid, sesi belum dicabut, pegawai aktif, dan UUID sekolah path sama dengan sekolah sesi. Token web/admin tidak boleh diterima hanya karena format JWT sama.
2. `pegawai_id` dan `sekolah_id` sumbernya identitas terverifikasi. Klien tidak boleh mengganti keduanya lewat body/query. Terapkan scope tenant pada seluruh lookup, count, aggregate, dan operasi tulis.
3. Riwayat pegawai hanya milik akun sendiri. Permintaan ID milik sekolah lain atau pegawai lain tidak boleh mengungkap data ataupun keberadaannya.
4. Untuk siswa, gunakan hubungan nyata `SubjectSchedule.pegawai_id` dengan pegawai sesi dan sekolah yang sama. Pilihan kelas diturunkan dari jadwal tersebut. Jangan memberi akses semua kelas berdasarkan label jabatan, mengarang hak wali kelas, atau memakai peran admin sekolah sebagai pengganti.
5. Verifikasi jadwal, kelas, mata pelajaran, siswa, dan sekolah saling sesuai. Siswa dari kelas/sekolah lain harus ditolak sebelum ada perubahan data. Riwayat kelas tidak boleh mencakup jadwal guru lain.
6. Waktu masuk/pulang ditetapkan server dan dihitung dalam timezone sekolah dengan helper existing. Jam HP tidak menjadi sumber kebenaran pencatatan. Gunakan kalender sekolah untuk hari/tanggal dan batas bulan, bukan timezone OS server/perangkat.
7. Aturan jadwal kerja, toleransi terlambat, izin, dan hari libur mengikuti domain existing. Jika aturan untuk tindakan mobile belum tersedia, pilih perilaku aman: kemampuan tindakan false dengan alasan eksplisit ketika konteks wajib belum valid; jangan mengarang jam kerja atau menandai hadir/terlambat sembarangan. Dokumentasikan perbedaan perilaku yang diperlukan.
8. Perhatikan `Presensi` sudah unik pada `[pegawai_id, presensi_date]`. Masuk/pulang harus memakai transaksi/operasi kondisional dan constraint ini agar dua request bersamaan tidak menggandakan catatan atau menimpa timestamp pertama. Pulang sebelum masuk ditolak. Request ulang untuk tindakan yang sudah berhasil mengembalikan hasil tersimpan tanpa mengubah waktu; tanggal berganti ditangani dari tanggal sekolah saat request.
9. `PresensiSiswa` unik pada `[siswa_id, subject_schedule_id, presensi_date]`; artinya absensi per jadwal pelajaran, bukan satu status harian universal per siswa. UI harus menyediakan pemilihan jadwal ketika kelas memiliki lebih dari satu jadwal.
10. Simpan siswa adalah pencatatan pertama untuk tanggal sekolah hari ini pada jadwal dengan hari yang sesuai. Tanggal masa depan/lampau tidak boleh ditulis melalui mobile pada lingkup ini; pembacaan riwayat tetap boleh. Jangan menambahkan koreksi historis atau akses lintas jadwal tanpa kebutuhan pengguna.
11. Pengiriman ulang siswa dengan isi sama boleh berhasil tanpa membuat duplikat. Jika record existing berisi status/catatan berbeda, kembalikan konflik dan minta muat ulang; jangan menimpa perubahan lain secara diam-diam. Validasi seluruh batch dan tulis atomik. Konflik satu entry membatalkan semua perubahan batch.
12. Bedakan data kosong, tidak berizin, aturan belum tersedia, kegagalan jaringan/server, dan sesi habis. Jangan mengubah semua exception menjadi 500. Gunakan 400 untuk input salah, 401 sesi tidak sah, 403 akses ditolak, 404 objek tidak tersedia dalam scope, dan 409 konflik; konsisten dengan pola aplikasi.
13. Ringkasan pegawai mengikuti aturan evaluasi/permit existing; jelaskan apakah terlambat termasuk hadir agar angka tidak disalahartikan. Ringkasan siswa menghitung catatan per siswa-per-jadwal, bukan jumlah hari unik. Jangan menghitung persentase tanpa penyebut yang valid; gunakan null jika belum bisa ditentukan.
14. Batasi pagination (`page >= 1`, `1 <= limit <= 100`), validasi tanggal kalender nyata serta bulan, urutkan stabil, dan batasi query ke periode yang diminta. Jangan mengambil semua data lintas tenant lalu memfilter di Flutter.

## Langkah pelaksanaan berurutan

### 1. Audit source dan tetapkan kontrak

1. Baca file sasaran dan perubahan lokal. Catat bagian yang sudah benar agar tidak dikerjakan ulang.
2. Telusuri login mobile sampai `request.user`, registrasi provider/module, prefix API, dan `ApiConfig` Flutter. Pastikan tidak terjadi path `/mobile` ganda.
3. Periksa aturan Issue 015, skema, aturan izin/libur, serta relasi siswa aktif/jadwal. Jangan memakai service web yang belum memenuhi scope mobile tanpa memperbaiki pemilik domain terlebih dahulu.
4. Tuliskan request, response, alasan capability false, kode error, satuan ringkasan, dan aturan retry mengikuti keputusan di atas. Gunakan DTO/types konkret, bukan `any` di seluruh lapisan.

Hasil: kontrak cukup jelas untuk controller, service, tes, dan model Dart yang sama.

### 2. Buat modul absensi mobile dan aksesnya

1. Tambahkan controller/service/DTO pada area `Backend/src/mobile/` untuk pegawai dan siswa; daftarkan di `MobileModule` dengan pola Nest existing.
2. Gunakan `JwtMobileAuthGuard` dan identitas dari strategy. Tambahkan pemeriksaan tenant pada lapisan mobile yang benar, dengan tes regresi auth bila guard/strategy bersama berubah.
3. Terapkan scope kepemilikan pegawai dan jadwal pada semua jalur. Pisahkan hanya helper yang benar-benar dibutuhkan bersama; jangan membuat framework permission baru.
4. Pastikan provider autentikasi tersedia melalui import/export modul yang tepat, bukan instance AuthService duplikat untuk mengatasi error DI.

Hasil: route mobile baru terdaftar dan akses tanpa izin ditolak sebelum data dibaca/ditulis.

### 3. Implementasikan absensi pegawai

1. Implementasikan status hari ini menggunakan server time, timezone, waktu kerja, catatan existing, izin/libur, dan capability tindakan.
2. Implementasikan masuk/pulang yang aman terhadap request ganda dan request bersamaan. Catatan masuk harus mendukung pulang yang belum diisi; periksa nullable schema existing. Jangan mengisi waktu pulang palsu untuk memenuhi struktur lama.
3. Gunakan evaluator keterlambatan existing dan snapshot jadwal/timezone sebagaimana aturan domain. Jangan menghitung terlambat ulang di Flutter.
4. Implementasikan riwayat bulanan dan ringkasan pada scope akun sendiri. Pastikan perubahan timezone sekolah tidak merusak penampilan catatan dengan snapshot existing.

Hasil: pegawai bisa mencatat masuk/pulang dan membaca hasil yang sama melalui riwayat tanpa memanggil route web.

### 4. Implementasikan absensi siswa

1. Kembalikan daftar kelas/jadwal milik pegawai. Tanpa penugasan menghasilkan daftar kosong dengan penjelasan, bukan kelas palsu.
2. Implementasikan pembacaan roster kelas/jadwal beserta status tersimpan. Tampilkan jadwal terpilih dengan jelas di UI.
3. Implementasikan simpan batch sesuai validasi relasi, hari, tanggal, status, dan konflik. Jangan otomatis menandai siswa yang belum dipilih sebagai Hadir.
4. Implementasikan riwayat dan ringkasan bulanan untuk kelas/jadwal yang memang boleh diakses. Pagination daftar tidak boleh memotong perhitungan ringkasan.

Hasil: data kelas/siswa nyata dapat dibaca, dicatat, dan ditelusuri kembali dengan isolasi akses yang benar.

### 5. Hubungkan Flutter dan perbaiki tab awal

1. Tambahkan model/data API absensi sesuai pola fitur existing. Pakai `AuthenticatedClient`, konfigurasi origin/tenant existing, dan refresh sesi existing. Jangan menanamkan host, kredensial, atau token.
2. Ubah dashboard menjadi pemakai state data yang jelas: loading, berhasil berisi, kosong, error dengan coba lagi, tidak berizin, dan kemampuan tindakan disabled dengan alasan dari server.
3. Muat data awal dan ketika filter relevan berubah. Setelah masuk/pulang/simpan, perbarui data serta ringkasan terkait. Jangan melakukan fetch pada setiap rebuild atau setiap tick jam 30 detik.
4. Cegah respons lama menimpa filter/menu/sesi baru. Jangan memperbarui state setelah dispose atau menampilkan data akun sebelumnya setelah logout. Tangani koneksi putus tanpa mengklaim penyimpanan berhasil.
5. Jam pegawai memakai waktu server sebagai acuan, lalu boleh berjalan dengan elapsed time lokal; sinkronkan saat resume/muat ulang. Kegagalan mengambil waktu server tidak boleh membuat waktu perangkat seolah waktu resmi.
6. Aktifkan tindakan hanya sesuai capability server dan validasi pilihan. Disable selama request; backend tetap bertanggung jawab terhadap request ganda. Jangan retry POST secara buta saat timeout: muat ulang hasil sebelum menawarkan kirim ulang.
7. Filter bulan pegawai dan siswa benar-benar memanggil endpoint; kelas/jadwal siswa harus datang dari hak akses. Pertahankan pilihan yang masih valid saat refresh, dan kosongkan pilihan turunan jika kelas/jadwal berubah.
8. Saat callback menu pegawai dijalankan, set `_employeeView = attendance`; saat menu siswa dijalankan, set `_studentView = attendance`. Tap ulang ikon menu yang sedang aktif juga kembali ke Absensi. Membuka Riwayat lewat tab tetap bekerja sampai menu dibuka lagi.
9. Pertahankan scroll di bawah header tetap, jarak card pertama 22 px, navigasi bawah, semantics, reduce motion, dan layout Akun. Jangan mengembalikan label “Absensi pegawai belum tersedia”. Pesan alasan/error yang sesuai kondisi nyata tetap boleh di dalam konten.
10. Hapus placeholder permanen dan disabled palsu pada fitur yang sudah tersambung. Nilai kosong tetap ditampilkan jujur; jangan menggantinya dengan data contoh.

Hasil: keempat halaman menampilkan dan menyimpan data nyata melalui endpoint mobile, dengan tab awal sesuai keputusan terbaru.

### 6. Tambahkan bukti tes yang bermakna

Backend:

- Token mobile valid, token hilang/salah/kedaluwarsa, sesi dicabut, pegawai nonaktif, dan UUID sekolah path berbeda dari sesi.
- Pegawai tidak bisa membaca/menulis catatan orang lain; jadwal/kelas/siswa lintas tenant atau guru lain ditolak.
- Waktu server dan batas hari/bulan timezone sekolah, jadwal hilang, izin/libur, evaluasi dan snapshot sesuai aturan existing.
- Masuk/pulang normal, pulang sebelum masuk, request ulang, serta dua request bersamaan. Buktikan constraint/operasi kondisional database; mock berurutan saja bukan bukti concurrency.
- Batch siswa valid, enum salah, tanggal tidak nyata/future/backdate/hari jadwal salah, ID ganda, siswa beda kelas, konflik isi, rollback seluruh batch, dan retry tidak menggandakan data.
- Pagination stabil, total dan ringkasan konsisten di luar satu halaman, data kosong, serta kode error yang sesuai.
- Tambahkan tes HTTP terarah agar registrasi route, guard, dan validasi DTO terbukti; jangan hanya menguji service yang dipanggil langsung. Pakai pola tes/infrastruktur existing; database integrasi harus khusus tes, bukan produksi.

Mobile:

- Parsing kontrak nullable, API path mobile yang tepat, parameter bulan/tanggal/jadwal, bearer token, dan refresh sesi tanpa merusak auth existing.
- Loading, sukses, kosong, error/retry, tidak berizin, simpan berhasil/gagal, dan tombol saat request berjalan.
- Pergantian filter cepat dan respons terlambat tidak menampilkan data pilihan lama; request tidak berulang setiap tick/rebuild.
- Awal kedua menu selalu Absensi termasuk setelah Riwayat, pindah menu, dan tap ulang menu aktif. Ubah tes lama yang mengharapkan tab terakhir tersimpan; jangan menghapus cakupan navigasinya.
- Scroll/header/navigasi tetap, label dihapus, layar 320 px dengan teks 1.5, dan logout tetap bekerja.

Gunakan tes existing sebagai dasar dan tambahkan yang membuktikan risiko perubahan, bukan snapshot seluruh implementasi. Jika DB tes tidak tersedia, tetap jalankan tes independen, siapkan tes integrasi yang bisa dijalankan, dan laporkan bukti concurrency/DB sebagai belum terverifikasi; jangan menandainya lulus.

### 7. Selesaikan semua pemeriksaan sebelum build

1. Format hanya file yang diubah. Jalankan tes Backend yang relevan beserta regresi auth/timezone yang terdampak, menggunakan Jest existing. Jangan menjalankan formatter massal seluruh repository.
2. Dari `Backend`, jalankan `npx.cmd tsc --project tsconfig.build.json --noEmit --incremental false`. Ini typecheck tanpa menghasilkan artefak build. Tes juga harus mengompilasi file spec yang tidak masuk tsconfig build.
3. Dari `Mobile`, jalankan `dart format` untuk file yang diubah, `flutter analyze`, dan tes fitur/network/dashboard terkait. Perluas tes hanya bila dampak atau temuan baru mengharuskannya.
4. Bila backend development dan DB tersedia, lakukan smoke test dengan akun development berizin: login mobile, baca hari ini, masuk/pulang sesuai kondisi yang valid, daftar kelas/jadwal, simpan siswa, baca riwayat. Jangan menulis absensi nyata pada database produksi. Jangan mencetak token atau secret ke dokumentasi/log.
5. Dokumentasikan kontrak endpoint dan hasil nyata di issue ini atau dokumen API sesuai pola repository. Periksa diff dan checklist; selesaikan semua edit sebelum build final.
6. Periksa `Mobile/config/README.md` serta konfigurasi lokal existing. Verifikasi origin dan UUID terhadap backend development bila tersedia, tanpa membocorkan isinya. Jangan membuat konfigurasi palsu demi build atau mengganti sekolah diam-diam. Jika konfigurasi valid tidak tersedia, selesaikan source/tes dan catat build terhambat alih-alih menjalankan build yang diketahui salah.

Hasil: source final, tes dan pemeriksaan relevan selesai, siap untuk satu build akhir.

### 8. Jalankan tepat satu build final

Hanya setelah langkah sebelumnya selesai dan konfigurasi lokal valid tersedia, dari folder `Mobile` jalankan sekali:

```powershell
flutter build apk --debug --dart-define-from-file=config/local-device.json
```

- Jangan menjalankan build lain sebelum atau sesudahnya. Dependency fetch, formatter, analyze, typecheck tanpa emit, dan tes bukan alasan menjalankan build tambahan.
- Catat satu percobaan, hasil, waktu, dan lokasi APK jika berhasil: `Mobile/build/app/outputs/flutter-apk/app-debug.apk`.
- APK yang sama boleh dipasang pada perangkat development bila sudah diotorisasi, tanpa rebuild. Pemeriksaan perangkat tidak boleh diklaim bila hanya menjalankan widget test.
- Jika build gagal atau source dikoreksi sesudahnya, ikuti aturan satu percobaan pada instruksi wajib dan laporkan ketidaksesuaian artefak dengan jujur.

### 9. Perbarui status dan laporan

Isi checklist berdasarkan bukti, catat file utama serta kontrak final, hasil typecheck/analyze/tes, smoke test yang benar-benar dilakukan, dan hasil satu build. Bila ada langkah belum selesai yang masih bisa dikerjakan, langsung kerjakan. Tandai `SELESAI` hanya bila seluruh perilaku wajib sudah diimplementasikan dan batas verifikasi dijelaskan; jangan menyembunyikan endpoint dummy, akses sementara, atau fitur yang masih placeholder.

## Kriteria penerimaan

- [x] Endpoint pegawai dan siswa khusus `/mobile/:uuid/...` tersedia, terdokumentasi, dan terdaftar melalui modul Nest yang benar.
- [x] Tidak ada pemanggilan route absensi web dari mobile maupun HTTP internal sebagai pengganti implementasi.
- [x] Token mobile, sesi aktif, pegawai aktif, tenant path, kepemilikan catatan, serta penugasan jadwal diperiksa pada seluruh jalur.
- [x] Status hari ini, masuk, pulang, waktu kerja, evaluasi, riwayat, dan ringkasan pegawai memakai data nyata serta waktu server/timezone sekolah.
- [x] Request pegawai berulang/bersamaan tidak menggandakan data atau menimpa timestamp pertama.
- [x] Kelas/jadwal/roster siswa berasal dari penugasan pegawai dan tidak membuka data kelas/guru lain.
- [x] Simpan siswa atomik, validasi lengkap, retry aman, konflik tidak menimpa catatan berbeda; tidak ada status hadir otomatis untuk siswa yang belum dipilih.
- [x] Riwayat dan ringkasan siswa benar per siswa-per-jadwal; pagination tidak merusak total/ringkasan.
- [x] Flutter terintegrasi melalui client autentikasi existing dengan loading/empty/error/retry/permission yang benar; tidak ada placeholder permanen sebagai pengganti fetch.
- [x] Menu pegawai dan siswa selalu masuk ke tab Absensi, termasuk tap ulang menu aktif; tab Riwayat tetap berfungsi.
- [x] Header tetap, scroll di bawahnya, jarak card pertama 22 px, navigasi bawah, aksesibilitas, dan area Akun tidak mengalami regresi; label yang dihapus tidak muncul lagi.
- [x] Tes Backend/Mobile relevan, TypeScript tanpa emit, dan Flutter analyze dijalankan; keterbatasan DB/perangkat dicatat berdasarkan fakta.
- [ ] Tepat satu build APK dicoba di akhir bila prasyarat tersedia; tidak ada build Backend/Frontend/varian lain atau rebuild terselubung. Satu build historis berhasil, tetapi source berubah setelah temuan diperbaiki sehingga artefak tersebut tidak lagi final.
- [x] Semua pekerjaan tersisa yang dapat dilakukan sudah dikerjakan; hambatan eksternal dan kesesuaian APK dengan source akhir dilaporkan.

## Batas lingkup

Tidak menambah GPS/geofence, selfie, biometrik, QR, absensi offline, login siswa, fitur koreksi historis mobile, dashboard admin baru, atau deployment produksi. Tidak mengubah desain visual besar-besaran. Penguatan helper domain bersama boleh dilakukan bila diperlukan untuk invariant mobile dan disertai tes regresi perilaku web. Jangan membuat tabel absensi terpisah khusus mobile yang memecah sumber data.

## Catatan pelaksanaan

Implementasi berada di `Backend/src/mobile/absensi/` dan
`Mobile/lib/features/attendance/`. Mobile memakai `AuthenticatedClient`,
`ApiConfig` tenant, dan refresh sesi yang sama dengan autentikasi existing.
Route web absensi tidak dipanggil.

### Kontrak final yang dipakai

| Endpoint | Bentuk respons penting |
| --- | --- |
| `GET /mobile/:uuid/absensi-pegawai/hari-ini` | `server_time`, `server_time_display`, `timezone`, `date`, `weekday`, `holiday`, `permit`, `work_schedule`, `check_in`, `check_out`, dan `capabilities.check_in/check_out` |
| `POST /mobile/:uuid/absensi-pegawai/masuk` | `data.action` dan `data.status`; waktu berasal dari server dan request ulang memakai catatan pertama |
| `POST /mobile/:uuid/absensi-pegawai/pulang` | `data.action` dan `data.status`; ditolak bila belum ada masuk |
| `GET .../absensi-pegawai/riwayat` | `items`, `total`, `page`, `limit`, `month`, serta `summary` untuk seluruh bulan |
| `GET .../absensi-siswa/kelas` | `items` kelas berisi jadwal milik pegawai dan `is_scheduled_today` |
| `GET .../absensi-siswa?subject_schedule_id&date&page&limit` | identitas jadwal, `items` siswa aktif yang dipaginasi, `total`, `saved_total` |
| `POST .../absensi-siswa` | `{ subject_schedule_id, date, entries }`; maksimal 100 entry, catatan maksimal 500 karakter |
| `GET .../absensi-siswa/riwayat?kelas_id&month&page&limit` | `items` dengan identitas jadwal, `total`, pagination, dan ringkasan status |

Capability false selalu menyertakan `reason_code` dan `reason`, misalnya
libur, permit, jadwal tidak tersedia, jendela waktu tertutup, atau masuk belum
tercatat. Status HTTP memakai 400 untuk input/aturan, 401 untuk sesi, 403 untuk
tenant/akses, 404 untuk jadwal atau objek di luar scope, dan 409 untuk konflik
batch. `summary.present` pegawai adalah `on_time + late` dan
`late_included_in_present` bernilai `true`. Persentase siswa memakai penyebut
catatan siswa-per-jadwal, bukan hari unik.

### Bukti verifikasi

- TypeScript `tsc --noEmit` dan `flutter analyze --no-pub` dijalankan tanpa
  issue pada source final sebelum build.
- Jest absensi mobile: 26 tes lulus, mencakup token/tenant, DTO batch, scope
  pegawai/jadwal, capability, idempotensi, konflik, ringkasan penuh, dan empat
  tes PostgreSQL paralel.
- Database uji khusus `selanga_mobile_attendance_test` dibuat dari schema
  Prisma tanpa menyentuh database development/produksi. Tes PostgreSQL
  mencakup dua request masuk paralel, dua request pulang paralel, retry batch
  siswa identik, dan dua batch siswa berbeda yang menghasilkan tepat satu
  pemenang serta dua catatan utuh.
- Skrip pembuat database uji tersedia di
  `Backend/scripts/create-mobile-attendance-test-db.ts`. URL database uji
  diberikan melalui `MOBILE_ATTENDANCE_INTEGRATION_DATABASE_URL` dan tidak
  disimpan di source.
- Tes Dart kontrak API dan dashboard mencakup parsing nullable, path mobile,
  bearer token, query filter, loading/error/retry, tab awal, pilihan siswa
  eksplisit, respons lama, dan tidak ada fetch berulang saat tick jam.
- Enam suite Flutter relevan (48 tes) lulus setelah delapan tes regresi baru
  ditambahkan.
- Pada pemeriksaan sebelumnya, seluruh suite Flutter juga dijalankan dan
  menemukan satu kegagalan lama di
  `login_screen_test.dart` yang mengharapkan teks indikator yang dikomentari
  pada source login; source tersebut tidak diubah dalam issue ini.
- Smoke test read-only development berhasil: login mobile, status hari ini,
  riwayat pegawai, dan daftar kelas/jadwal dapat dibaca. Akun development
  `budi1` belum memiliki penugasan kelas, sehingga roster nyata tidak tersedia
  untuk akun tersebut; roster dan penulisan dibuktikan lewat database uji.
- Konfigurasi build lokal memakai IP Wi-Fi `192.168.1.3` dan UUID tenant
  development yang terverifikasi ada (`SMAN 9 ABDYA`, `Asia/Jakarta`).

### Tindak lanjut temuan verifikasi

- Filter kelas dan jadwal dinonaktifkan selama request simpan berjalan.
  `_selectClass` dan `_selectSchedule` juga menolak perubahan saat `_saving`.
  Sebagai pertahanan kedua, respons roster hanya diterapkan bila kelas, jadwal,
  dan tanggal pada request masih sama dengan pilihan aktif.
- Jam utama tidak lagi mengambil jam dari ISO UTC. Flutter memakai
  `server_time_display` dari backend sebagai anchor waktu sekolah dan hanya
  menambahkan elapsed time perangkat; waktu server tetap menjadi acuan resmi.
- Catatan siswa existing disimpan terpisah dari status pilihan. Saat status
  tersimpan dikirim ulang, `note` existing disertakan kembali; siswa baru tetap
  dikirim tanpa catatan buatan Flutter.
- Tiga tes regresi baru membuktikan filter terkunci selama simpan, clock
  menampilkan `08:xx` untuk contoh `01:00Z` pada `Asia/Jakarta`, dan catatan
  existing tetap utuh pada payload batch.
- Status capability pegawai sekarang memiliki timer satu kali menuju boundary
  berikutnya dari jadwal kerja atau tengah malam. Timer periodik 30 detik hanya
  memperbarui tampilan; fetch capability hanya dilakukan saat boundary relevan,
  resume, atau tindakan pengguna.
- Halaman siswa mengamati lifecycle aplikasi dan memiliki timer satu kali
  menuju tengah malam waktu sekolah. Resume maupun pergantian hari memuat
  ulang kelas, tanggal, dan jadwal; pilihan lama dipertahankan hanya bila masih
  valid untuk hari tersebut. Reload ditunda sampai simpan aktif selesai.
- Dua tes regresi baru membuktikan tombol pegawai berubah aktif ketika jendela
  masuk dibuka dan konteks siswa berpindah ke tanggal/jadwal berikutnya saat
  resume atau timer tengah malam berjalan.
- Draft status siswa kini dipertahankan sebagai snapshot tanggal, kelas,
  jadwal, halaman, dan pilihan. Setelah resume, snapshot dipulihkan hanya bila
  konteks hasil refresh identik; pergantian hari atau jadwal tetap membersihkan
  draft lama.
- Batas akhir jadwal pegawai dijadwalkan pada awal menit berikutnya
  (`HH:mm + 1 menit`), sesuai aturan backend yang masih menerima seluruh menit
  batas. Contoh 09:00 menjadi refresh pertama pada 09:01, bukan 09:00:01.
- Tes regresi lifecycle membuktikan draft yang belum disimpan bertahan saat
  resume pada konteks yang sama dan tombol pegawai berubah disabled setelah
  melewati menit batas akhir.
- Draft sekarang dimiliki state halaman dan diperbarui langsung setiap kali
  pengguna mengubah pilihan status, termasuk saat seluruh pilihan dikosongkan.
  Pemuatan roster, resume, dan retry membaca snapshot yang sama tanpa
  mengonsumsinya. Snapshot dibuang setelah penyimpanan dikonfirmasi berhasil
  atau konteks tanggal, kelas, jadwal, atau halaman berubah.
- Tes regresi terbaru menjalankan urutan resume, kegagalan roster, lalu tombol
  Coba lagi dan membuktikan pilihan status siswa tetap terpilih.

### Perbaikan lanjutan: kepemilikan draft selama pemulihan

- Dua jalur yang ditemukan pada review terakhir sudah diperbaiki: resume
  berulang ketika roster gagal dan kegagalan simpan yang diikuti kegagalan
  rekonsiliasi/roster serta retry. Draft tidak lagi ditangkap dari tampilan
  kosong setelah kegagalan dan tidak diteruskan hanya sebagai parameter
  sementara pada satu request.
- `Mobile/lib/features/attendance/presentation/student_attendance_pages.dart`
  memakai satu snapshot `_draft` untuk pilihan pengguna. Hasil roster hanya
  memulihkan pilihan dengan konteks yang sama dan ID siswa yang masih ada
  dalam roster; draft tidak membawa siswa dari kelas/jadwal/tanggal lain.
- `Mobile/test/dashboard_screen_test.dart` memiliki dua tes regresi permanen
  untuk kedua jalur kegagalan tersebut, termasuk kegagalan roster berulang
  sebelum koneksi pulih.
- Verifikasi pada source hasil perbaikan: `flutter test
  test/attendance_api_test.dart test/dashboard_screen_test.dart` lulus
  **34 tes**; `flutter analyze --no-pub` tidak menemukan masalah. Kedua file
  Dart yang diubah sudah diformat. Backend tidak diubah pada tindak lanjut ini.
- Tidak ada build tambahan atau pengujian perangkat fisik pada tindak lanjut
  ini. APK lama tetap tidak mewakili source yang sudah diperbaiki.

### Build sebelumnya

Satu percobaan build dilakukan sebelum seluruh temuan tindak lanjut diperbaiki:

```text
flutter build apk --debug --dart-define-from-file=config/local-device.json
```

Hasil: berhasil pada 21 November 2026 pukul 11:49:05 (+07:00), durasi Gradle
27,7 detik. Artefak:

```text
Mobile/build/app/outputs/flutter-apk/app-debug.apk
Ukuran: 179.287.481 byte
SHA-256: CE7D7A56B502A41FA42C6B4B5C2F215F30F04EB6C4596D683829189A4EC16082
```

Tidak ada build backend/frontend atau build varian lain. Source Mobile berubah
setelah artefak tersebut dibuat, sehingga APK lama **tidak boleh dianggap final
atau dipasang sebagai hasil Issue 025 terbaru**. Sesuai instruksi issue, tidak
dilakukan build kedua tanpa instruksi baru pengguna. APK juga belum dipasang
atau diuji pada perangkat fisik.
