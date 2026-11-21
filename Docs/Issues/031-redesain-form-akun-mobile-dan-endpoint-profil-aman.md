# Issue 031 — Form Akun Mobile Langsung Edit, Fade In, dan Endpoint Profil Aman

## Status

`SELESAI PADA SOURCE; APK PERLU BUILD BARU` — Backend, Mobile, tes
keamanan/perilaku, smoke development, dan satu build APK debug telah
dilaksanakan. Bug draft per field yang ditemukan setelah build telah diperbaiki
pada source dan diuji, sehingga APK sebelumnya belum mewakili source final.

## Tujuan dan hasil yang diminta

Halaman **Akun** pada aplikasi Mobile saat ini menampilkan data profil sebagai teks.
Pengguna ingin informasi akun dapat diperbarui langsung melalui input form pada
halaman tersebut, disertai animasi fade in ketika pertama dibuka. Backend harus
menyediakan endpoint khusus mobile yang hanya mengizinkan pembacaan dan
pembaruan profil sendiri oleh pengguna yang berhak.

Istilah CRUD dalam diskusi dibatasi ke **Read dan Update profil sendiri** sesuai
rekomendasi yang disetujui pengguna. Pembuatan dan penonaktifan akun tetap menjadi
kewenangan administrator melalui pengelolaan pegawai existing. Jangan membuka
registrasi publik, hapus akun sendiri, atau pengelolaan akun pegawai lain dari mobile.

## Instruksi wajib bagi AI pelaksana

1. Baca issue ini sampai selesai, instruksi repository yang berlaku, dan
   `git status --short` sebelum mengedit. Workspace memiliki perubahan pekerjaan
   lain, termasuk schema dan modul pegawai; jangan reset, restore massal,
   membersihkan workspace, atau menimpa perubahan tersebut.
2. **Langsung implementasikan seluruh pekerjaan yang belum selesai dan masih
   dapat dikerjakan.** Jangan berhenti setelah analisis, endpoint saja, UI saja,
   atau menawarkan untuk melanjutkan. Selesaikan Backend, Mobile, tes, dan
   dokumentasi hasil pada pekerjaan yang sama.
3. **Jangan terlalu banyak bertanya.** Gunakan keputusan issue ini dan pola source
   untuk detail rutin. Pertanyaan hanya untuk keputusan material keamanan, data,
   biaya, kontrak publik, atau tindakan sulit dibatalkan yang belum terjawab.
   Ketiadaan perangkat fisik tidak menghalangi penyelesaian source dan tes.
4. Telusuri alur data, autentikasi, tenant, lifecycle halaman, serta ownership
   state sebelum mengedit. Reuse perilaku yang sudah benar; perbaiki pada pemilik
   invariant. Jangan membuat modul akun, token, tabel pegawai, atau state profil
   duplikat apabila modul existing sudah sesuai.
5. **Hanya SATU percobaan build TOTAL untuk issue ini, di AKHIR**, berupa APK debug
   Mobile setelah seluruh source dan pemeriksaan non-build selesai. Bukan satu
   build per paket. Jangan build Backend, Frontend, dan Mobile tiga kali.
6. Sebelum build final, jangan menjalankan `npm run build`, `nest build`,
   `vite build`, `flutter run`, build Windows/iOS/release/appbundle, Gradle
   langsung, rebuild Docker, atau memicu CI build. Jangan memakai perintah
   preview/start yang diam-diam melakukan build. Typecheck tanpa emit,
   formatter terbatas, analyze, dan tes diperbolehkan.
7. Jika satu build final gagal, diagnosis dan perbaiki source; verifikasi dengan
   tes/analyze. **Jangan build kedua tanpa instruksi baru pengguna.** Jika source
   berubah setelah build, laporkan bahwa APK belum mewakili source final.
8. Jangan commit, push, deploy, mengubah data produksi, memasang dependency tanpa
   kebutuhan nyata, menjalankan migrasi reset, atau menambah fitur di luar scope.
9. Jalankan pemeriksaan terkecil yang membuktikan perilaku. Perluas/ulangi hanya
   bila ada perubahan, kegagalan, atau risiko yang belum terjawab. Jangan mengulang
   seluruh suite/build tanpa alasan karena membuang waktu dan token.
10. Catat bukti aktual dan batas verifikasi; jangan menandai tes, perangkat, atau
    build lulus jika tidak dijalankan. Hambatan eksternal harus spesifik, sambil
    tetap menyelesaikan bagian lain yang tidak bergantung pada hambatan itu.

## Kondisi source saat issue dibuat

| Area | Temuan | Arahan |
| --- | --- | --- |
| Halaman Akun | `_AccountPage` dan `_AccountField` berada di `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart`; Data Akun masih teks | Ubah field yang diizinkan menjadi input langsung, tanpa dialog editor terpisah |
| State profil | Dashboard memiliki `_loadProfile`, nomor request, loading/error, refresh/resume, dan pembersihan saat logout | Pertahankan perlindungan respons lama dan perluas untuk penyimpanan/draft |
| Repository | `ProfileRepository` hanya mempunyai `getProfile()` | Tambahkan operasi update pada kontrak yang sama dan implementasi/test doubles terkait |
| API Mobile | `ProfileApi` memanggil `profil` memakai `AuthenticatedClient` | Pakai client autentikasi existing untuk PATCH |
| Backend profil | `GET /mobile/:uuid/profil` ada di `Backend/src/mobile/profil/` | Tambahkan PATCH pada controller/service yang sama |
| Guard | `JwtMobileAuthGuard` membandingkan tenant URL dengan sesi; strategi `jwt-mobile` memeriksa tipe token, sesi aktif, dan pegawai aktif | Reuse dan buktikan lewat tes, jangan membuat bypass khusus update |
| Penyimpanan | `Pegawai` memiliki `name`, `nip`, `gender`, `username`, foto, jabatan dan status | Gunakan record pegawai yang sama dengan administrator web |
| Kontak | `Pegawai` tidak memiliki kolom email/phone; GET mengembalikan keduanya `null` | Jangan membuat input kontak yang tidak dapat disimpan atau memakai kontak sekolah sebagai kontak pribadi |
| Kredensial | Identitas token existing juga memeriksa username | Username tetap hanya baca pada scope ini; jangan memicu kebutuhan rotasi token tanpa alasan |
| Validasi global | `ValidationPipe` memakai whitelist/transform tetapi belum `forbidNonWhitelisted` | Tolak field terlarang secara lokal pada endpoint baru, tanpa mengubah kontrak seluruh aplikasi |

Temuan tersebut adalah titik awal. Periksa source aktual sebelum implementasi
karena pekerjaan lain dapat mengubahnya.

## Keputusan scope dan desain

### Field dan hak perubahan

Keputusan implementasi berikut menjadi default agar AI tidak perlu bertanya
ulang mengenai setiap field:

| Informasi | Tampilan/perilaku |
| --- | --- |
| Nama lengkap (`name`) | Input langsung; wajib terisi saat disimpan, trim, 1–150 karakter |
| Jenis kelamin (`gender`) | Pilihan langsung menggunakan nilai enum schema existing dan label Indonesia |
| Username | Hanya baca, identitas login tetap |
| NIP | Hanya baca, data kepegawaian resmi dikelola administrator |
| Jabatan, status kepegawaian, status aktif, sekolah | Hanya baca, tidak boleh dinaikkan/diubah oleh pemilik akun |
| Foto | Tampilkan foto/avatar existing; upload/ganti/hapus dari mobile di luar scope |
| Email dan nomor HP | Jangan jadi input aktif; tampilkan keterangan singkat bahwa pembaruan belum tersedia, atau kelompokkan sebagai informasi tambahan |
| Kata sandi | Tidak ditambahkan ke payload profil; pertahankan bantuan existing yang jujur bahwa perubahan belum tersedia |

Tidak diperlukan migrasi database untuk scope ini. Jangan menambah kolom kontak
atau mengubah aturan username sebagai jalan pintas. Form tetap harus mendukung
profil lama yang nama/gendernya belum lengkap: pengguna dapat mengisinya, dan
pesan validasi muncul pada field yang perlu diperbaiki.

### Pengalaman halaman Akun

- Pertahankan identitas visual Mobile existing, header foto/nama, warna, kartu,
  bottom navigation, dan tombol keluar.
- Kelompokkan input di kartu **Informasi pribadi** dengan label permanen di atas
  input. Kelompokkan data hanya baca di kartu **Informasi kepegawaian** agar
  pengguna memahami field yang dapat diperbarui.
- Data dari server mengisi input otomatis. Tidak perlu menekan tombol Edit.
- Sediakan tombol **Simpan perubahan** yang aktif hanya ketika ada perubahan
  valid. Simpan secara eksplisit, bukan autosave setiap ketikan.
- Saat menyimpan, tampilkan indikator dan cegah request ganda. Setelah sukses,
  gunakan profil dari respons untuk memperbarui header, form, dan baseline dirty;
  tampilkan pesan singkat bahwa perubahan berhasil disimpan.
- Saat gagal, pertahankan isian, tampilkan pesan aman dan izinkan retry. Jangan
  menampilkan sukses atau mengganti baseline sebelum backend mengonfirmasi.
- Pertahankan loading awal, error/retry, data null, dan peringatan refresh gagal.
  Jangan mengganti field kosong dengan teks `Belum diisi` di dalam nilai input.
- Input mempunyai fokus, keyboard, semantics, error per field, dan target sentuh
  yang layak. Pastikan keyboard tidak menutupi tombol/field terakhir; halaman
  dapat di-scroll pada lebar 320 px dan pembesaran teks.

### Animasi fade in

- Fade in konten halaman Akun sekitar **250 ms**, memakai animasi Flutter native
  atau komponen animasi existing yang sesuai; tidak menambah dependency.
- Berjalan satu kali saat Akun pertama dibuka dalam instance dashboard/login
  tersebut. Pindah tab lalu kembali tidak memutarnya ulang. Logout/login atau
  instance dashboard baru boleh memulainya lagi.
- Tidak berulang karena mengetik, validasi, refresh, resume, atau menyimpan.
- Hormati pengaturan perangkat untuk menonaktifkan/mengurangi animasi; konten
  langsung terlihat ketika animasi dinonaktifkan.
- Jangan menunda request profil sampai animasi selesai. Controller animasi wajib
  dibersihkan saat dispose bila menggunakan controller eksplisit.

## Kontrak endpoint yang harus dibuat

```text
GET   /mobile/:uuid/profil   (pertahankan kontrak existing)
PATCH /mobile/:uuid/profil   (baru)
Authorization: Bearer <access token mobile>
Cache-Control: private, no-store, max-age=0
```

Contoh body PATCH (nilai gender harus mengikuti enum schema aktual):

```json
{
  "name": "Nama Pegawai",
  "gender": "perempuan"
}
```

- Hanya `name` dan `gender` diterima; salah satu boleh dikirim. Field yang tidak
  dikirim tidak diubah. Body kosong, null, array, tipe salah, nama kosong setelah
  trim, nama melebihi batas, dan gender di luar enum menghasilkan `400`.
- `null` pada field yang dikirim tidak boleh lolos lewat `IsOptional` lalu
  menghapus data tanpa sengaja. Uji semantik omitted dibandingkan null.
- Semua field lain, termasuk `id`, `uuid`, `sekolah_id`, `sekolah_uuid`,
  `jabatan_id`, `status_aktif`, `status_pegawai`, `username`, `password`,
  `refresh_token`, `photo`, `email`, dan `phone`, ditolak dengan `400`.
- Respons sukses `200` berisi profil terbaru dengan bentuk data yang sama dengan
  GET existing, mengikuti interceptor/envelope aplikasi. Jangan membungkus data
  dua kali. Pakai mapper/select allowlist yang sama untuk GET dan PATCH.
- Gunakan `401` untuk sesi tidak sah, `403` untuk tenant URL berbeda, `404` untuk
  profil tidak ditemukan dalam scope, dan error aman untuk kegagalan server.
  Jangan membocorkan apakah pegawai di tenant lain ada.

## Langkah pelaksanaan

### 1. Baca alur dan tetapkan ownership sebelum mengedit

1. Baca controller/service/module profil mobile, guard/strategi mobile,
   `AuthService.isAccessSessionActive`, dan `findPegawaiByTokenIdentity`.
2. Baca schema Pegawai dan enum gender aktual; jangan menebak ejaan enum.
3. Baca `_loadProfile`, pergantian tab, resume, logout, header akun, transport
   autentikasi Mobile, dan tes existing sebelum memutuskan lokasi state form.
4. Gunakan Issue 025/026 sebagai konteks perilaku yang harus dipertahankan,
   bukan instruksi untuk mengulang build issue lama.
5. Tidak perlu mengubah Frontend web kecuali ada kerusakan langsung akibat
   perubahan bersama yang memang diperlukan; scope utama Backend dan Mobile.

### 2. Implementasikan PATCH pada pemilik profil existing

1. Buat DTO khusus update profil mobile. Jangan mewarisi DTO admin/pegawai yang
   mengizinkan jabatan, kredensial, tenant, atau status.
2. Terapkan validasi ketat per endpoint, termasuk penolakan field asing. Jangan
   mengubah validasi global yang dapat merusak endpoint lama.
3. Gunakan guard mobile existing dan identitas dari `CurrentMobileUser`.
   Pemilik record selalu diambil dari sesi terverifikasi, bukan body/query.
4. Query pembacaan dan penulisan wajib membatasi pegawai sekaligus sekolah yang
   benar. Gunakan predicate tenant pada operasi tulis, bukan hanya pemeriksaan
   awal lalu update dengan ID kiriman client. Pastikan identitas/sekolah tetap
   konsisten dan pegawai masih aktif saat operasi tulis.
5. Buat objek update eksplisit dari field yang diizinkan; jangan menyebarkan body
   langsung ke Prisma. Terapkan perubahan secara atomik dan kembalikan profil
   hasil penyimpanan, tanpa menyentuh foto atau field kepegawaian lain.
6. PATCH hanya menulis field yang dikirim sehingga perubahan admin pada field
   lain tidak tertimpa. Untuk field sama yang diedit bersamaan, perubahan
   terakhir yang berhasil disimpan berlaku; tidak perlu protokol versi baru.
7. Pertahankan pemeriksaan token kedaluwarsa, token refresh sebagai access,
   sesi dicabut/logout, pegawai nonaktif, dan token web yang tidak berhak.
8. Respons dan log tidak boleh memuat password/hash, token, secret, atau data
   pegawai lain. Pertahankan kebijakan rate limit existing bila berlaku.
9. Dokumentasikan PATCH dan DTO lewat pola Swagger existing.

### 3. Hubungkan repository dan state penyimpanan Mobile

1. Perluas `ProfileRepository` dan `ProfileApi` dengan update profil; gunakan
   `AuthenticatedClient` dan pola parsing/error/resolusi URL foto existing.
2. Periksa kemampuan PATCH pada client. Jika belum ada, tambahkan pada lapisan
   transport yang bertanggung jawab dengan perilaku auth/error yang sama;
   jangan membuat HTTP client/token storage terpisah.
3. Simpan baseline server dan draft input pada pemilik lifecycle yang stabil.
   Perpindahan tab tidak boleh membuang isian yang belum tersimpan.
4. Refresh/resume boleh memperbarui baseline, header, dan informasi hanya baca,
   tetapi jangan menimpa draft dirty. Saat menyimpan, cegah refresh paralel yang
   dapat mengembalikan respons lama di atas hasil simpan baru.
5. Pertahankan pemeriksaan identitas sesi serta nomor/generasi request untuk
   load dan save. Respons yang datang setelah logout, ganti akun, atau dispose
   harus diabaikan; bersihkan draft dan profil saat logout.
6. Setelah save sukses, adopsi data hasil server sebagai profil dan baseline.
   Jangan mengubah identitas login atau membuat token pengganti untuk edit nama.
7. Jangan menampilkan popup konfirmasi setiap berpindah tab. Logout mengikuti
   alur existing dan membersihkan draft; perubahan hanya tersimpan lewat tombol.

### 4. Redesain form dan tambahkan fade in

1. Terapkan pengelompokan/input/tombol sesuai bagian desain di atas.
2. Hilangkan bantuan yang menyatakan edit profil belum tersedia setelah fitur
   benar-benar terhubung; bantuan kata sandi tetap sesuai kemampuan aktual.
3. Gunakan komponen form/animasi existing bila cocok. Jika dashboard terlalu
   besar, pisahkan widget halaman/form ke fitur profile dengan ownership jelas;
   jangan membuat refactor luas yang tidak diperlukan.
4. Pastikan render ulang tidak membuat controller baru, mereset caret,
   menghapus isian, atau mengulang animasi. Dispose resource yang dimiliki widget.
5. Pertahankan foto/avatar fallback Issue 026, scroll, bottom navigation,
   serta perilaku absensi/draft di tab lain.

### 5. Tulis tes perilaku dan keamanan yang relevan

Backend, gunakan suite profil/HTTP/auth existing dan perluas seperlunya:

- GET existing kompatibel; PATCH valid mengubah hanya profil sendiri dan respons
  tidak mengandung field sensitif.
- Partial update tidak mengosongkan field yang diabaikan atau menimpa perubahan
  pada field lain; field terlarang benar-benar ditolak dan DB tidak berubah.
- Body kosong/null/array, field null, tipe salah, nama whitespace/panjang, dan
  gender tidak valid ditolak; trimming yang valid disimpan dengan benar.
- Tanpa token, expired, signature salah, refresh token, sesi dicabut, pegawai
  nonaktif, dan token web ditolak melalui jalur autentikasi yang sesuai.
- Tenant URL berbeda ditolak; manipulasi identitas di body/query tidak dapat
  menargetkan akun lain. Buktikan query tulis tetap memiliki scope tenant.
- Kegagalan DB tidak dilaporkan sebagai sukses atau membocorkan error sensitif.
- Gunakan pengujian HTTP yang menjalankan guard/validation nyata untuk boundary;
  jangan hanya memanggil method controller dengan guard di-mock selalu lolos.

Mobile, fokus pada kontrak API dan perilaku widget/lifecycle:

- GET/PATCH, parsing respons, auth/error, payload hanya field berubah, dan URL
  foto tetap bekerja; perbarui fake repository/fixture yang terdampak.
- Isian awal, validasi, dirty state, tombol simpan, pencegahan submit ganda,
  sukses memperbarui header/baseline, serta gagal mempertahankan draft.
- Draft bertahan saat pindah tab dan tidak tertimpa refresh/resume; respons
  terlambat load/save tidak memulihkan data setelah logout/ganti akun.
- Fade in sekali, tidak terulang saat interaksi/rebuild, serta reduced motion.
- Scroll lebar 320 px dengan keyboard dan pembesaran teks; regresi avatar,
  navigasi, dan draft absensi yang relevan tetap lulus.

### 6. Jalankan pemeriksaan tanpa build

1. Format hanya file yang diubah dan periksa diff untuk perubahan di luar scope.
2. Dari `Backend`, jalankan:

   ```powershell
   npx.cmd tsc --project tsconfig.build.json --noEmit --incremental false
   npx.cmd jest --runInBand --runTestsByPath src/mobile/profil/mobile-profile.service.spec.ts src/mobile/profil/mobile-profile.http.spec.ts src/mobile/common/strategies/jwt.strategy.spec.ts
   ```

   Sertakan tes baru/controller/auth yang terkena perubahan pada command terarah.
   Sesuaikan path jika source aktual berbeda, jangan melewati tes yang relevan.
3. Dari `Mobile`, jalankan `dart format` pada file berubah,
   `flutter analyze --no-pub`, lalu `flutter test --no-pub` dengan path tes
   profil/API/widget/dashboard yang benar-benar relevan. Tes bukan build APK.
4. Jika backend development dan fixture aman tersedia, lakukan smoke GET → PATCH
   → GET memakai akun uji sendiri; buktikan akses tanpa token/lintas tenant
   ditolak. Jangan mengubah data produksi atau mencetak token/kredensial.
   Pulihkan data fixture bila diperlukan.
5. Dokumentasikan hasil dan kegagalan existing secara terpisah berdasarkan bukti.
   Jika perangkat/server tidak tersedia, catat keterbatasan dan lanjutkan bagian
   yang masih bisa diverifikasi. Jangan membangun aplikasi sebagai pengganti tes.

### 7. Satu build final, hanya setelah source selesai

1. Baca `Mobile/config/README.md`. Verifikasi konfigurasi development existing,
   origin backend, dan tenant yang benar; jangan mencetak secret atau mengganti
   tenant diam-diam. Jangan menganggap UUID contoh sebagai tenant terverifikasi.
2. Setelah semua perubahan source dan pemeriksaan non-build selesai, dari folder
   `Mobile` jalankan tepat satu kali:

   ```powershell
   flutter build apk --debug --dart-define-from-file=config/local-device.json
   ```

3. Catat keberhasilan/kegagalan, waktu, dan path artefak:
   `Mobile/build/app/outputs/flutter-apk/app-debug.apk` bila sukses. APK issue
   sebelumnya bukan bukti implementasi Issue 031.
4. APK yang sama boleh digunakan untuk pemeriksaan perangkat development yang
   tersedia tanpa rebuild. Jangan melakukan build tambahan untuk screenshot.
5. Bila prasyarat konfigurasi tidak tersedia, jangan build dengan konfigurasi
   palsu. Laporkan hambatan secara spesifik; source dan tes tetap diselesaikan.
6. Bila build gagal atau source harus diperbaiki setelah build, ikuti batas satu
   percobaan. Catat APK belum final dan jangan menjalankan build kedua tanpa
   instruksi baru pengguna.

### 8. Audit pekerjaan tersisa dan perbarui issue ini

1. Periksa semua kriteria penerimaan. Jika masih ada pekerjaan dalam scope yang
   dapat dikerjakan, **langsung kerjakan sebelum mengakhiri**.
2. Isi status, file utama berubah, kontrak PATCH final, field yang dapat diedit,
   bukti tes/typecheck/analyze, hasil smoke, jumlah percobaan build, dan artefak.
3. Jangan menandai selesai bila UI hanya berubah visual, update belum tersimpan
   ke DB, endpoint dapat menargetkan akun lain, atau draft hilang saat refresh.
4. Bedakan source selesai dari verifikasi perangkat/build yang terhambat. Jangan
   menyalin hasil tes/build Issue 026 sebagai hasil Issue 031.

## Kriteria penerimaan

- [x] Form Akun langsung dapat mengedit nama dan gender dari data server.
- [x] Data administratif/kredensial tetap hanya baca dan ditolak oleh PATCH.
- [x] Simpan eksplisit, validasi, loading, cegah submit ganda, sukses, error/retry,
      dan draft yang tidak tertimpa refresh/resume berjalan benar.
- [x] Header dan form memakai profil hasil server yang sama setelah simpan.
- [x] Fade in sekitar 250 ms terjadi sekali per instance dashboard dan mengikuti
      pengaturan reduced motion, tanpa berulang saat interaksi.
- [x] GET tetap kompatibel dan PATCH khusus mobile tersimpan pada Pegawai existing.
- [x] Token/sesi/pegawai aktif diperiksa; akses akun lain dan lintas tenant ditolak.
- [x] Validasi ketat, allowlist respons, scope query tulis, serta error aman teruji.
- [x] Respons load/save terlambat tidak membocorkan data setelah logout/ganti akun.
- [x] Foto/avatar, navigasi, scroll/keyboard, aksesibilitas, dan absensi tidak regresi.
- [x] Tes relevan, typecheck tanpa emit, analyze, dan formatter telah dijalankan.
- [x] Maksimal satu percobaan build APK, hanya di akhir; bukan tiga build paket.
- [x] Catatan hasil aktual dan hambatan diisi, seluruh pekerjaan yang masih bisa
      dilakukan dalam scope telah diselesaikan.

## Di luar scope

Registrasi/penghapusan akun sendiri, pengelolaan akun lain, perubahan username,
NIP, jabatan atau status oleh pegawai, perubahan password, upload foto mobile,
kolom kontak baru, migrasi/reset database, deployment, dan build paket lain.

## Catatan pelaksanaan AI

- Status implementasi: selesai untuk seluruh source, tes, smoke development, dan
  satu build APK dalam scope.
- File utama yang diubah:
  - `Backend/src/mobile/profil/mobile-profile.controller.ts`
  - `Backend/src/mobile/profil/mobile-profile.service.ts`
  - `Backend/src/mobile/profil/dto/update-mobile-profile.dto.ts`
  - `Backend/src/mobile/profil/pipes/update-mobile-profile.pipe.ts`
  - `Backend/src/mobile/profil/mobile-profile.http.spec.ts`
  - `Backend/src/mobile/profil/mobile-profile.service.spec.ts`
  - `Backend/src/mobile/common/strategies/jwt.strategy.spec.ts`
  - `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart`
  - `Mobile/lib/features/profile/models/mobile_profile.dart`
  - `Mobile/lib/features/profile/data/profile_repository.dart`
  - `Mobile/lib/features/profile/data/profile_api.dart`
  - `Mobile/lib/core/network/api_client.dart`
  - `Mobile/lib/core/network/authenticated_client.dart`
  - Tes terkait di `Mobile/test/`.
- Kontrak endpoint final:

  ```text
  GET   /mobile/:uuid/profil
  PATCH /mobile/:uuid/profil
  Authorization: Bearer <access token mobile>
  Cache-Control: private, no-store, max-age=0
  ```

  PATCH menerima minimal satu dari `name` atau `gender`. `name` wajib berupa
  string, di-trim, lalu harus memiliki 1-150 karakter. `gender` harus
  `laki_laki` atau `perempuan`. Body kosong, `null`, array, field bernilai
  `null`, tipe salah, enum salah, dan field asing ditolak `400`. Hanya field
  yang dikirim masuk ke objek update Prisma. Record selalu dicari dan ditulis
  dengan scope `pegawai_id`, `sekolah_id`, `sekolah_uuid`, dan status aktif dari
  sesi mobile terverifikasi. Respons sukses `200` memakai mapper/select profil
  yang sama dengan GET.
- Hasil tes Backend dan typecheck: `tsc --noEmit` lulus. Tiga suite terarah
  (`mobile-profile.http.spec.ts`, `mobile-profile.service.spec.ts`, dan
  `jwt.strategy.spec.ts`) lulus **32 tes**. Tes mencakup partial update, field
  asing/null/array/tipe/enum/panjang nama, scope tenant pada query tulis, respons
  sensitif, error DB aman, token hilang/kedaluwarsa/signature salah, refresh/web
  token, sesi dicabut, pegawai nonaktif, dan tenant URL berbeda.
- Hasil tes Mobile, analyze, dan format: `dart format` tidak menyisakan
  perubahan; `flutter analyze --no-pub` bersih. Enam file tes relevan lulus
  **63 tes**, mencakup GET/PATCH, payload parsial, refresh token pada PATCH,
  validasi/dirty/save/error/retry, submit ganda, baseline dan header baru,
  draft saat pindah tab/resume/refresh, respons terlambat setelah logout,
  fade sekali/reduced motion, layout 320 px/teks besar, avatar, absensi, dan
  navigasi.
- Koreksi pasca-audit: refresh kini menghitung dirty state **per field**.
  Perubahan nama yang belum disimpan dipertahankan ketika server mengubah
  gender, dan gender hasil refresh dipakai sebagai baseline sehingga payload
  simpan hanya berisi `name`. Kasus sebaliknya juga diuji: draft gender
  dipertahankan sementara nama tersinkron dari server, lalu payload hanya
  berisi `gender`.
- Hasil smoke/visual: backend development aktif pada origin yang sama dengan
  konfigurasi Wi-Fi. Login fixture development, GET → PATCH → GET, dan pemulihan
  nama fixture berhasil. Akses tanpa token menghasilkan `401` dan tenant URL
  berbeda menghasilkan `403`. Token, password, dan data akun tidak dicetak.
  Pemeriksaan visual pada perangkat fisik dan perilaku keyboard perangkat nyata
  tidak dijalankan; regresi layout/scroll diverifikasi melalui widget test.
- Jumlah percobaan build: **1** sebelum koreksi; tidak ada build kedua setelah
  koreksi. Perintah:

  ```powershell
  flutter build apk --debug --dart-define-from-file=config/local-device.json
  ```

  Berhasil dalam 44,2 detik. Artifact:

  ```text
  D:\PROJECT\Selanga\Mobile\build\app\outputs\flutter-apk\app-debug.apk
  ```

  Ukuran 171,03 MiB, waktu file `2026-11-21 22:30:38 +07:00`, SHA-256
  `29D6CA76FCFADD94DD221A47A481CF7A791A2A5CCA0E29BE9EA59F7B9E073F82`.
- Kesesuaian APK dengan source final: **tidak**. Source Mobile berubah setelah
  build untuk memperbaiki sinkronisasi draft per field.
- Pekerjaan tersisa/hambatan spesifik: source dan tes selesai; APK perlu
  dibangun kembali untuk mewakili koreksi terbaru. Sesuai batas satu build pada
  issue ini, tidak ada percobaan build kedua tanpa instruksi baru pengguna.
  Verifikasi visual/keyboard pada perangkat fisik juga belum dilakukan.
