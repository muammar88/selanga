# Issue 010 - Lindungi Endpoint User Administrator dari Akses Tanpa Autentikasi

## Status dan Prioritas

- Status: `DONE` - guard, regresi HTTP, dan build backend telah selesai.
- Label audit: `AUTH-BYPASS-ADMIN`.
- Feature: `user_administrator`.
- Prioritas: `HIGH` - tutup sebelum fitur CRUD nyata atau rilis produksi.
- Severity laporan awal: `CRITICAL`; dampak pengambilalihan akun belum terbukti pada source saat penyusunan karena CRUD masih placeholder.
- Tanggal penyusunan: 19 November 2026.
- Cakupan: autentikasi seluruh endpoint `UserController` dan regresi HTTP yang membuktikan akses ditolak sebelum service dipanggil.

## Tujuan

Seluruh endpoint pada `Backend/src/administrator/user/user.controller.ts` harus
melewati autentikasi administrator yang sudah tersedia. Request tanpa kredensial
administrator yang sah tidak boleh mencapai operasi service. Administrator sah
tetap memperoleh perilaku endpoint yang tersedia saat ini.

Issue ini tidak meminta implementasi CRUD administrator baru. Jangan mengubah
placeholder menjadi operasi database sebagai bagian dari perbaikan autentikasi.

## Instruksi Wajib untuk AI Pelaksana

1. Baca issue sampai selesai, instruksi repository yang berlaku, dan
   `git status --short` sebelum mengedit. Working tree saat penyusunan berisi
   banyak perubahan pengguna; jangan reset, clean, stash, atau menimpa perubahan itu.
2. **Langsung kerjakan sampai selesai dan jangan terlalu banyak bertanya.**
   Tentukan detail rutin berdasarkan pola NestJS dan kode repository yang ada.
   Penambahan guard, penyusunan tes, dan dokumentasi hasil sudah termasuk cakupan.
3. Jika ada checklist yang belum selesai dan masih dapat dikerjakan, **langsung
   lanjutkan pengerjaannya**. Jangan berhenti setelah membuat rencana, memasang
   decorator saja, atau menawarkan melanjutkan tes pada giliran berikutnya.
4. Tanyakan hanya keputusan material yang belum ditetapkan, seperti perubahan
   hak akses bisnis atau operasi produksi. Tidak perlu meminta konfirmasi untuk
   detail import, nama file tes, mock database, atau penggunaan guard yang ada.
5. Gunakan implementasi terkecil yang benar. Jangan membuat sistem RBAC,
   dependency baru, guard global, atau refactor seluruh autentikasi untuk issue ini.
6. Jangan mengakses database produksi, membuat akun nyata, menghapus akun,
   mengubah secret, deploy, commit, atau push otomatis. Gunakan fixture dummy.
7. **Jalankan build backend tepat satu kali di paling akhir**, setelah seluruh
   edit, tes terarah, dan pemeriksaan selesai. Jangan build ketika investigasi,
   setiap selesai edit, atau mengulang tiga rangkaian build. Detail di Langkah 5.
8. Jika ada hambatan lingkungan, selesaikan pekerjaan independen yang masih bisa
   dilakukan. Laporkan hambatan konkret; jangan menandai verifikasi sebagai lulus
   bila belum dijalankan atau gagal.

## Fakta Awal dan Batas Bukti

Hasil pembacaan source ketika issue dibuat:

- `UserController` tidak memiliki `@UseGuards(...)` pada class maupun method.
- `UserModule` terdaftar di `AdministratorModule`, yang diimpor oleh `AppModule`.
- Pencarian `APP_GUARD`, `useGlobalGuards`, dan middleware autentikasi pada
  `Backend/src` tidak menemukan perlindungan pengganti untuk controller ini.
- Lima method CRUD di `UserService` hanya mengembalikan string placeholder.
  `findOneByUsername()` merupakan query nyata ke `prisma.admin.findUnique()`
  untuk autentikasi, bukan endpoint CRUD tersendiri di controller tersebut.
- `CreateUserDto` masih kosong; `UpdateUserDto` turunan partial dari DTO itu.
- Tes controller yang ada hanya memeriksa controller terbuat. Memanggil method
  controller langsung tidak membuktikan guard berjalan pada request HTTP.
- Belum ada pengujian endpoint aplikasi berjalan atau bukti insiden produksi
  dalam penyusunan issue ini.

Jangan menyatakan bahwa endpoint saat ini sudah terbukti dapat membuat akun,
mengganti password, membaca daftar admin, atau menghapus admin dari database.
Yang perlu diperbaiki adalah jalur endpoint terdaftar yang belum terlindungi.
Konfirmasi ulang source secukupnya karena working tree dapat berubah.

## File yang Perlu Dibaca

| File | Tujuan pemeriksaan |
| --- | --- |
| `Backend/src/administrator/user/user.controller.ts` | Kelima endpoint yang harus dilindungi |
| `Backend/src/administrator/user/user.service.ts` | Perilaku placeholder dan lookup akun admin |
| `Backend/src/administrator/user/user.module.ts` | Registrasi controller dan service |
| `Backend/src/administrator/common/guards/jwt-auth.guard.ts` | `JwtAdminAuthGuard`, memakai `AuthGuard('jwt-admin')` |
| `Backend/src/administrator/common/strategies/jwt.strategy.ts` | Ekstraksi cookie, verifikasi JWT, dan lookup admin |
| `Backend/src/administrator/auth/auth.module.ts` | Registrasi `JwtAdminStrategy` dan dependency autentikasi |
| `Backend/src/administrator/auth/auth.service.ts` | Bentuk payload login/refresh administrator |
| `Backend/src/administrator/administrator.module.ts` | Ketersediaan modul autentikasi pada aplikasi nyata |
| `Backend/src/administrator/sekolah/sekolah.controller.ts` | Contoh pemakaian guard pada class |
| `Backend/src/app.module.ts`, `Backend/src/main.ts` | Global guard, parser cookie, dan registrasi aplikasi |
| `Backend/src/administrator/user/user.controller.spec.ts` | Tes awal yang perlu dilengkapi dengan bukti HTTP |
| `Backend/prisma/schema.prisma` | Model `Admin` tidak mempunyai role/permission pada source awal |
| `Backend/package.json`, `Backend/test/jest-e2e.json` | Konfigurasi tes dan build yang benar |

## Kontrak Akses yang Ditetapkan

1. Satu guard pada level class melindungi seluruh handler `UserController`,
   termasuk handler yang ditambahkan kemudian. Jangan memberi pengecualian publik.
2. Gunakan `JwtAdminAuthGuard` yang sudah ada, bukan guard sekolah atau mobile.
3. Mekanisme saat ini membaca cookie `token-admin`, bukan Bearer header.
   Pertahankan kontrak ini; tes harus memakai parser cookie dan cookie tersebut.
   Nama cookie saja bukan otorisasi: signature, expiry, dan akun harus diverifikasi.
4. Tanpa token, token rusak/palsu, signature salah, token kedaluwarsa, dan token
   yang merujuk akun admin yang tidak ditemukan harus menghasilkan HTTP `401`.
5. Token sekolah/mobile bukan kredensial administrator. Cookie sekolah/mobile saja
   maupun token tersebut yang disalin ke cookie `token-admin` harus ditolak.
   Pada arsitektur autentikasi terpisah saat ini, respons yang diharapkan `401`.
6. `403` berlaku bila aplikasi sudah menerima suatu identitas tetapi menolak izin
   operasinya. Issue ini tidak menambahkan penerimaan identitas non-admin atau
   sistem permission baru hanya untuk menghasilkan `403`.
7. Batas izin saat ini adalah akun pada tabel `Admin`. Semua akun admin sah
   memperoleh akses yang sama pada controller ini. Jangan memakai `role: 'admin'`
   sekolah sebagai bukti hak administrator platform.
8. Request ditolak sebelum `create`, `findAll`, `findOne`, `update`, atau `remove`
   terpanggil. Jangan mengembalikan sukses palsu untuk request tanpa autentikasi.
9. Request administrator sah mempertahankan status/body yang berlaku saat ini;
   tidak ada penambahan CRUD nyata, perubahan route, atau perubahan DTO.

## Langkah Implementasi

### Langkah 1 - Konfirmasi alur dan keadaan awal tanpa build

- [x] Baca instruksi repository dan status Git; pertahankan perubahan pengguna.
- [x] Konfirmasi kelima endpoint serta tidak adanya perlindungan pengganti.
- [x] Telusuri `JwtAdminAuthGuard` -> strategy `jwt-admin` -> cookie `token-admin`
      -> validasi signature/expiry -> lookup tabel `Admin`.
- [x] Konfirmasi registrasi strategy di aplikasi nyata. Jangan menambahkan import
      `AuthModule` ke `UserModule` secara sembarang: `AuthModule` sudah mengimpor
      `UserModule`, sehingga penambahan itu dapat membuat circular dependency.
- [x] Periksa tes dan script yang tersedia untuk memilih tes HTTP paling kecil
      yang tetap memakai guard dan strategy asli.

### Langkah 2 - Lindungi controller dengan pola yang sudah ada

- [x] Tambahkan `UseGuards` pada import dari `@nestjs/common`.
- [x] Import `JwtAdminAuthGuard` dari `../common/guards/jwt-auth.guard`.
- [x] Tambahkan `@UseGuards(JwtAdminAuthGuard)` pada class `UserController`,
      berdekatan dengan `@Controller('user')`.
- [x] Pastikan seluruh lima handler tetap menggunakan route dan service yang sama.
- [x] Jangan menggandakan decorator pada setiap method atau membuat guard kedua.
- [x] Jika tes menemukan kelemahan nyata pada strategy yang menggagalkan kontrak
      akses di atas, perbaiki pada lapisan pemilik validasi dan tambahkan regresi
      terarah. Jangan mengubah penerbitan token atau sesi tanpa kebutuhan terbukti.

### Langkah 3 - Buat regresi HTTP tanpa database nyata

- [x] Gunakan Nest testing application dan Supertest, dengan `UserController`,
      `JwtAdminAuthGuard` dan `JwtAdminStrategy` asli. Aktifkan parser cookie
      sebagaimana bootstrap aplikasi nyata.
- [x] Mock `UserService` dan `ConfigService`; jangan mock/override guard menjadi
      selalu mengizinkan atau hanya memeriksa metadata decorator.
- [x] Sediakan secret dummy khusus tes, akun admin dummy, token valid, token
      expired yang deterministik, token salah signature, dan token rusak.
      Jangan menggunakan atau mencetak secret/token environment asli.
- [x] Matriks berikut berlaku untuk **semua lima endpoint**:

| Request | Hasil | Bukti tambahan |
| --- | --- | --- |
| Tanpa cookie/token | `401` | Semua method CRUD mock tidak terpanggil |
| `token-admin` berisi token rusak | `401` | Service CRUD tidak terpanggil |
| `token-admin` berisi token salah signature | `401` | Service CRUD tidak terpanggil |
| `token-admin` berisi token expired | `401` | Service CRUD tidak terpanggil |
| Token terverifikasi, lookup admin mengembalikan null | `401` | Service CRUD tidak terpanggil |
| Cookie sekolah/mobile saja | `401` | Service CRUD tidak terpanggil |
| Token sekolah/mobile disalin ke `token-admin` | `401` | Tidak berubah menjadi akses administrator |
| Token administrator sah dan akun ditemukan | Status sukses bawaan handler | Tepat method service tujuan terpanggil dengan argumen benar |

- [x] Gunakan route `POST /user`, `GET /user`, `GET /user/1`, `PATCH /user/1`,
      dan `DELETE /user/1`; body dummy `{}` cukup selama DTO masih placeholder.
- [x] Reset mock antar kasus. Bedakan lookup autentikasi `findOneByUsername`
      yang boleh berjalan dari kelima method CRUD yang harus tetap terblokir.
- [x] Pastikan tes mendeteksi regresi jika decorator guard dihapus; jangan
      membuat test harness memasang guard global yang tidak ada di aplikasi nyata.
- [x] Tutup Nest application setelah tes agar tidak ada handle tertinggal.

### Langkah 4 - Jalankan verifikasi terarah dan periksa diff

- [x] Dari direktori `Backend`, jalankan tes controller/HTTP yang baru atau diubah
      beserta tes service user yang relevan melalui script Jest yang ada.
      Jika menggunakan file `*.spec.ts` di `src`, contoh:
      `npm test -- --runInBand --runTestsByPath src/administrator/user/user.controller.spec.ts src/administrator/user/user.service.spec.ts`.
      Tambahkan path file HTTP sebenarnya bila dibuat terpisah. Jangan menyalin
      contoh tanpa menyesuaikan file yang benar-benar dibuat.
- [x] Bila strategy ikut berubah, sertakan tes strategy dan regresi autentikasi
      terkait. Jangan memperbaiki kegagalan lama yang tidak terkait secara luas;
      catat secara jelas bila menghalangi pembuktian perubahan ini.
- [x] Perbaiki kegagalan terkait dan ulangi hanya tes yang diperlukan.
      Test runner bukan build; jangan memakai build untuk menggantikan tes HTTP.
- [x] Periksa `git diff --check` dan diff file pekerjaan ini. Pastikan tidak ada
      perubahan CRUD, seed, database, frontend, atau secret yang tidak diperlukan.
- [x] Lengkapi catatan hasil dan checklist sebelum build final sejauh memungkinkan.

### Langkah 5 - Build backend sekali di akhir

- [x] Setelah seluruh edit kode, tes, dan pemeriksaan selesai, jalankan satu kali
      `npm run build` dari direktori `Backend` (gunakan `npm.cmd` bila diperlukan
      pada PowerShell Windows).
- [x] Jangan build frontend atau mobile karena tidak ada perubahan pada keduanya.
- [x] Jangan menjalankan build tambahan melalui Docker, script pembungkus, atau
      pemeriksaan lain yang secara tersembunyi memanggil build lagi.
- [x] Jika build gagal, catat error dan status gagal. Perbaiki penyebab yang terkait
      bila aman, lalu gunakan pemeriksaan terarah yang tidak memanggil build.
      **Jangan mengulang build otomatis** atau mengklaim revisi sesudahnya sudah
      lulus build; laporkan bahwa hasil build terakhir gagal/belum memvalidasi revisi.
- [x] Setelah build, hanya lengkapi dokumentasi hasil. Jika perubahan kode tetap
      diperlukan, jelaskan batas validasinya pada laporan akhir.

## Acceptance Criteria

- [x] Guard administrator asli terpasang pada level class `UserController`.
- [x] Kelima endpoint menolak request tanpa token dengan `401`.
- [x] Token rusak, salah signature, expired, dan akun admin tidak ditemukan ditolak.
- [x] Kredensial sekolah/mobile tidak memberikan akses ke controller administrator.
- [x] Request ditolak tidak memanggil operasi CRUD service.
- [x] Administrator sah tetap dapat mencapai setiap handler sesuai perilaku awal.
- [x] Tidak ada pengecualian publik atau jalur handler alternatif yang melewati guard.
- [x] Tes HTTP menggunakan autentikasi asli dan lulus; tes bukan sekadar pemanggilan method.
- [x] Tidak ada penambahan CRUD nyata, sistem permission, migrasi, atau dependency baru.
- [x] Build backend dijalankan satu kali pada akhir pekerjaan; hasil dilaporkan jujur.
- [x] Perubahan pengguna tetap terjaga dan semua pekerjaan tersisa yang dapat
      diselesaikan dalam cakupan ini sudah dikerjakan.

## Catatan Hasil Pelaksanaan - Diisi AI Pelaksana

- Status akhir: `DONE`.
- File yang diubah:
  `Backend/src/administrator/user/user.controller.ts`,
  `Backend/src/administrator/user/user.controller.spec.ts`, dan dokumen issue ini.
- Ringkasan perlindungan dan alasan perubahan: `JwtAdminAuthGuard` dipasang satu
  kali pada level class `UserController`. Strategy `jwt-admin` tetap memakai
  cookie `token-admin`, memverifikasi signature/expiry, lalu memastikan akun ada
  di tabel `Admin`. Tidak ada route, DTO, service CRUD, strategy, atau dependency
  yang diubah.
- Perintah tes, jumlah kasus, dan hasil:
  `npm.cmd test -- --runInBand --runTestsByPath src/administrator/user/user.controller.spec.ts src/administrator/user/user.service.spec.ts`
  dari `Backend` lulus: 2 suite, 15 tes. Regresi HTTP menjalankan 9 kasus
  kredensial tidak sah pada kelima endpoint (45 request yang ditolak dengan
  `401`) dan 5 request administrator sah dengan status/service yang benar.
- Pemeriksaan tambahan: `npx.cmd eslint` pada kedua file TypeScript lulus tanpa
  error/warning; `git diff --check` lulus.
- Perintah build, jumlah eksekusi, dan hasil: `npm.cmd run build` dari `Backend`
  dijalankan 1 kali setelah seluruh edit dan tes; berhasil.
- Hambatan dan risiko tersisa: tidak ada hambatan teknis pada pemeriksaan lokal.
  Konfigurasi/perilaku autentikasi di lingkungan produksi tidak diuji.
- Bukti produksi: tidak diperiksa; jangan menyatakan sudah aman di produksi.

Ubah status menjadi `DONE` hanya bila implementasi dan bukti yang diwajibkan
terpenuhi. Jika masih ada bagian belum dikerjakan yang bisa dilanjutkan, kerjakan
langsung. Bila benar-benar terhambat, tulis pekerjaan tersisa dan penyebabnya
secara konkret tanpa mencentang hasil yang belum terbukti.
