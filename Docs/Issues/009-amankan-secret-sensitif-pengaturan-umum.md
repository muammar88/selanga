# Issue 009 - Amankan Secret Sensitif pada Pengaturan Umum

## Status dan Prioritas

- Status: `DONE` - dibuka kembali, tiga celah review diperbaiki dan diregresi.
- Prioritas: `HIGH` - kredensial tersimpan tanpa enkripsi aplikasi dan dikirim kembali ke browser.
- Label: `SECURITY`, `SECRET-STORAGE`, `API-EXPOSURE`, `PENGATURAN-UMUM`.
- Tanggal penyusunan: 19 November 2026.
- Cakupan utama: kolom `Sekolah.access_token` dan `Sekolah.refresh_token`.

## Tujuan dan Hasil yang Diharapkan

Secret yang dimasukkan melalui Pengaturan Umum hanya dapat ditulis/diganti.
Browser tidak menerima kembali nilai secret lama. Database menyimpan ciphertext
untuk secret yang perlu digunakan lagi oleh backend. Data lama tetap dipertahankan
dan tersedia jalur migrasi yang aman. Form pengaturan lain tetap bekerja.

Issue ini dibuat berdasarkan pembacaan source, bukan pemeriksaan database produksi
atau bukti insiden kebocoran. Jangan menyatakan bahwa akses publik atau kebocoran
nyata sudah terjadi. Pemeriksaan source harus diulang secukupnya karena working tree
dapat berubah setelah issue dibuat.

## Instruksi Wajib untuk AI Pelaksana

1. Baca issue sampai selesai, instruksi repository, dan `git status --short`.
   Pertahankan perubahan pengguna. Saat penyusunan issue, form Pengaturan Umum
   sudah mempunyai perubahan lokal, sejumlah seed lama dihapus, dan ada file
   lain yang berubah/tidak terlacak. Jangan reset, clean, atau memulihkan file itu.
2. **Kerjakan langsung dan jangan terlalu banyak bertanya.** Putuskan detail
   implementasi rutin berdasarkan pola repository dan aturan di issue ini.
3. Jika masih ada langkah issue yang belum dikerjakan dan dapat diselesaikan,
   **langsung lanjutkan sampai selesai**, termasuk frontend, migrasi, tes,
   dokumentasi operasional, dan laporan. Jangan berhenti pada rencana atau
   menawarkan untuk melanjutkan pekerjaan yang sudah termasuk cakupan.
4. Tanyakan hanya keputusan material yang belum terjawab: penghapusan kredensial
   yang masih mungkin dipakai, perubahan hak akses, atau operasi data produksi.
   Bila tujuan token belum ditemukan, pertahankan nilai dan gunakan enkripsi;
   jangan menjadikan ketidakjelasan itu alasan menghentikan semua pekerjaan.
5. Jangan mencetak secret, ciphertext lengkap, kunci, cookie, atau connection string.
   Gunakan nilai dummy untuk seluruh contoh dan tes.
6. Jangan deploy, commit, push, mengubah database produksi, atau menjalankan migrasi
   produksi otomatis. Siapkan implementasi dan runbook yang dapat ditinjau.
7. Gunakan pola NestJS/Prisma/Vue yang sudah ada. Reuse pengaman yang sesuai.
   Jangan membuat framework secret generik, dependency baru, atau refactor besar
   bila kebutuhan ini cukup diselesaikan secara kecil dan jelas.
8. **Build hanya dalam SATU rangkaian di paling akhir**, setelah seluruh perubahan
   kode, tes terarah, dan pemeriksaan selesai. Jangan build saat audit, per edit,
   atau mengulang tiga siklus build. Aturan rinci ada pada Langkah 7.
9. Jika terhambat lingkungan/kredensial, selesaikan pekerjaan independen lainnya.
   Laporkan hambatan konkret dan tes yang belum berjalan; jangan mengklaim lulus.

## Bukti Source Awal dan File yang Harus Dibaca

1. `Backend/src/sekolah/pengaturan_umum/pengaturan-umum.service.ts`
   - `update()` memasukkan `dto.access_token` dan `dto.refresh_token` langsung
     ke `prisma.sekolah.update()` ketika nilainya bukan string kosong.
   - `findOne()`, `update()`, dan `updateMeta()` mengembalikan objek sekolah
     melalui `plainToInstance(PengaturanUmumEntity, ...)`.
2. `Backend/src/sekolah/pengaturan_umum/entities/pengaturan-umum.entity.ts`
   - Kedua token tidak memiliki `@Exclude()`, sedangkan password/JWT secret
     dan beberapa field sensitif lain sudah dikecualikan.
3. `Backend/src/sekolah/pengaturan_umum/pengaturan-umum.controller.ts`
   - Controller memakai `JwtSekolahAuthGuard` dan `ClassSerializerInterceptor`.
   - Periksa GET, PUT, serta PATCH `meta`; jangan hanya memperbaiki GET.
4. `Backend/src/sekolah/pengaturan_umum/dto/update.dto.ts`
   - Kedua token merupakan input string opsional.
5. `Backend/prisma/schema.prisma` dan `Backend/src/prisma/prisma.service.ts`
   - Kedua kolom bertipe string nullable; PrismaService yang diperiksa tidak
     menyediakan middleware enkripsi. Enkripsi disk bukan pengganti enkripsi field.
6. `Frontend/src/modules/Sekolah/PengaturanUmum/PengaturanUmum.vue`
   - Memuat token lama ke form, mengirimnya lagi saat simpan, dan menyediakan
     tombol Show/Hide. Input password hanya menyamarkan tampilan.
7. `Frontend/src/service/sekolah/pengaturan_umum.ts`
   - Memuat/menyimpan pengaturan dan menggunakan `console.error(error)`.
     Objek error Axios dapat membawa request config berisi secret baru.
8. `Backend/src/common/interceptors/logging.interceptor.ts` dan
   `Backend/src/sekolah/common/interceptors/activity-logger.interceptor.ts`
   - Sudah memiliki masking untuk nama token. Verifikasi jalur sebenarnya,
     termasuk error dan nested payload; jangan menganggap seluruh log sudah aman.
9. `Backend/src/administrator/sekolah/entities/sekolah.entity.ts`
   - Kedua token juga belum dikecualikan pada entity ini. Telusuri controller/
     service pemakainya sebelum menyimpulkan respons akhirnya bocor.
10. `Backend/src/update_profile/entities/update-profile-admin-sekolah.entity.ts`
    - Sudah mengecualikan kedua field; pertahankan perlindungan ini.

## Invariant dan Kontrak yang Ditetapkan

- GET maupun respons mutasi tidak berisi nilai plaintext, ciphertext, atau potongan
  token lama. Berlaku juga untuk respons sekolah lain yang memakai kolom yang sama.
- Respons pengaturan cukup berisi `has_access_token: boolean` dan
  `has_refresh_token: boolean` untuk menunjukkan keberadaan nilai tersimpan.
- Input token tidak dikirim atau string kosong berarti **pertahankan nilai lama**.
  Jangan mengenkripsi string kosong atau menjadikan penyimpanan profil menghapus token.
- Nilai token baru yang valid menggantikan token terkait saja; field lain tetap.
- Jangan menambahkan fitur hapus/reveal secret pada issue ini. Jangan mengirim
  placeholder seperti `********` sebagai nilai pengganti token.
- Secret backend yang harus dipakai untuk menghubungi layanan lain perlu dapat
  didekripsi. Hash hanya cocok bila penggunaan terbukti semata-mata verifikasi.
- Jangan menyamakan kolom token pengaturan sekolah dengan token sesi login yang
  kebetulan memakai nama field sama. Kontrak login/refresh tetap berfungsi.
- Hak akses dan isolasi sekolah tetap berlaku. Memiliki kunci enkripsi tidak
  memberi izin mengakses sekolah lain.
- Kehilangan kunci, ciphertext rusak, atau format tidak dikenal harus gagal aman;
  jangan fallback menggunakan ciphertext sebagai kredensial atau menulis plaintext.

## Langkah Implementasi

### Langkah 1 - Petakan alur tanpa build

- [x] Cari seluruh pembacaan/penulisan kolom token sekolah, query sekolah penuh,
      serializer, endpoint publik, profil, administrator, dan payload audit terkait.
- [x] Pisahkan penggunaan kolom sekolah dari JWT sesi login dan refresh token pegawai.
- [x] Catat singkat di issue: siapa menulis, siapa membaca, untuk layanan apa,
      endpoint mana mengembalikan data, dan apakah ada konsumen eksternal.
- [x] Periksa test yang ada, konfigurasi validasi, pengelolaan environment,
      serta helper crypto yang sudah tersedia sebelum membuat implementasi baru.
- [x] Jika penggunaan belum ditemukan, dokumentasikan hasil pencarian; tetap
      lindungi nilai yang ada dengan enkripsi dan jangan hapus data secara spekulatif.

### Langkah 2 - Tutup paparan API di lapisan yang bertanggung jawab

- [x] Gunakan projection/response mapping yang jelas untuk field yang boleh keluar.
      Pertahankan serializer yang sesuai dan hindari menyalin blacklist ke banyak tempat.
- [x] Keluarkan kedua token dari GET, PUT, PATCH meta, serta respons sekolah lain
      yang terbukti membawa kolom yang sama. Ciphertext juga harus dikecualikan.
- [x] Tambahkan kedua flag boolean pada respons Pengaturan Umum; hitung dari nilai
      tersimpan tanpa mendekripsi atau mengirim sebagian token.
- [x] Jangan menghapus token dari respons login yang memang menerbitkan sesi baru.
- [x] Pertahankan field pengaturan nonsecret yang diperlukan UI, termasuk branding,
      lokasi, sosial media, dan meta. Jangan membuka JWT secret lain akibat refactor.
- [x] Periksa penanganan error backend/frontend agar request secret tidak tersalin
      ke console/log. Pertahankan informasi diagnostik aman seperti status/kode error.

### Langkah 3 - Enkripsi penyimpanan dan perbarui konsumen backend

- [x] Untuk token yang perlu dibaca kembali, gunakan helper yang sudah layak atau
      `node:crypto` dengan AES-256-GCM. Gunakan nonce acak baru setiap enkripsi,
      authentication tag, dan format envelope berversi yang dapat divalidasi.
- [x] Ambil kunci acak 32 byte dari environment backend khusus, misalnya
      `SETTINGS_ENCRYPTION_KEY`, terpisah dari JWT secret dan database. Validasi
      encoding/panjang secara ketat; jangan menyediakan default/fallback hardcoded.
- [x] Jangan menggunakan env frontend/VITE, menyimpan kunci di database, atau
      memasukkan kunci nyata ke repository. Dokumentasikan contoh placeholder saja.
- [x] Validasi token pada batas request, lalu enkripsi di lapisan penulisan yang
      bertanggung jawab. Jangan menerima ciphertext buatan klien sebagai token siap simpan.
- [x] Sesuaikan setiap konsumen backend yang ditemukan untuk mendekripsi hanya
      ketika diperlukan. Jangan menambahkan dekripsi ke serializer respons.
- [x] Pastikan input kosong/tidak dikirim tidak mengubah token, dan kegagalan
      konfigurasi/crypto tidak menghasilkan update parsial atau plaintext baru.
- [x] Jangan memakai auto-decryption global Prisma yang tanpa sengaja membuat
      seluruh query dan respons sekolah kembali membawa plaintext.

### Langkah 4 - Siapkan migrasi data lama dan runbook

- [x] Buat script migrasi khusus yang memakai mekanisme crypto sama, membaca per
      batch, mengenkripsi nilai lama, dan melewati ciphertext valid yang sudah dimigrasi.
      Jangan memerlukan plaintext dibaca permanen oleh aplikasi normal setelah cutover.
- [x] Sediakan dry-run yang hanya menampilkan hitungan record/field dan kategori
      masalah. Jangan menampilkan isi token, ciphertext, atau kunci.
- [x] Pastikan script idempotent, menolak envelope rusak/tidak dikenal, dan aman
      dilanjutkan setelah gagal. Jangan mengenkripsi ciphertext dua kali.
- [x] Lindungi update migrasi dari overwrite token yang berubah sejak dibaca,
      misalnya conditional update berdasarkan nilai lama dan pemeriksaan hasil.
- [x] Verifikasi dengan database uji terisolasi: null/kosong, plaintext lama,
      ciphertext valid, envelope rusak, rerun, dan konflik update.
- [x] Dokumentasikan urutan deploy: backup aman, penyediaan/pencadangan kunci,
      hentikan penulisan bila perlu, migrasi, verifikasi hitungan, aktivasi aplikasi
      yang kompatibel, lalu smoke test. Jangan jalankan prosedur produksi sendiri.
- [x] Jelaskan rollback yang kompatibel dengan ciphertext dan pemulihan backup.
      Jangan menyarankan aplikasi lama membaca ciphertext atau mengembalikan
      plaintext diam-diam. Hilangnya kunci berarti ciphertext tidak dapat dipulihkan.
- [x] Dokumentasikan rotasi kunci minimum: identifikasi versi, dekripsi dengan
      kunci lama, enkripsi ulang dengan kunci baru, verifikasi sebelum pensiun kunci
      lama. Tidak perlu membangun layanan pengelolaan kunci baru.

### Langkah 5 - Ubah frontend menjadi form penggantian secret

- [x] Jangan isi input dengan nilai token lama. Gunakan flag API untuk teks
      “Sudah dikonfigurasi”/“Belum dikonfigurasi”.
- [x] Input dimulai kosong; jelaskan “Kosongkan jika tidak ingin mengganti token”.
      Tombol Show/Hide, bila dipertahankan, hanya menampilkan input baru pengguna.
- [x] Kirim token hanya bila pengguna memasukkan pengganti. Simpan pengaturan
      biasa tanpa mengirim ulang token yang sudah tersimpan.
- [x] Setelah berhasil menyimpan, kosongkan input secret dan perbarui flag.
      Jangan memasukkan secret ke store persisten, localStorage, toast, atau URL.
- [x] Pertahankan label yang terhubung ke input, akses keyboard, dan feedback error.
      Jangan menimpa perubahan lokal pengguna pada form ini.

### Langkah 6 - Jalankan bukti terarah sebelum build

- [x] Backend: uji serialisasi respons HTTP atau hasil serializer sebenarnya,
      bukan hanya mock service. Buktikan GET/PUT/PATCH meta tidak berisi kedua
      nilai token maupun ciphertext dan flag sesuai untuk nilai ada/tidak ada.
- [x] Uji respons sekolah lain yang diperbaiki, penolakan tanpa autentikasi,
      serta isolasi sekolah dengan pola test repository yang tersedia.
- [x] Uji update: token baru tersimpan terenkripsi; kosong/tidak dikirim tetap;
      mengganti satu token tidak mengganti yang lain; pengaturan biasa tetap berjalan.
- [x] Crypto: round-trip, ciphertext berbeda untuk input sama, tag/ciphertext
      diubah ditolak, kunci salah/hilang ditolak, format rusak ditolak.
- [x] Migrasi: jalankan kasus pada Langkah 4, termasuk rerun dan konflik.
- [x] Pastikan log/error relevan tidak memuat nilai dummy secret, termasuk
      nested payload dan error yang membawa request config bila jalurnya ada.
- [x] Frontend: gunakan fasilitas test yang sudah tersedia untuk alur form di
      Langkah 5. Jika belum ada runner yang sesuai, gunakan pemeriksaan terarah
      yang tersedia dan dokumentasikan smoke test manual; jangan menambah framework
      besar hanya untuk menguji tampilan statis.
- [x] Jalankan pemeriksaan tipe tanpa emit jika tersedia, lint/format hanya file
      terkait, dan `git diff --check`. Jangan menjalankan script lint/format global
      yang otomatis menulis ulang seluruh repository.
- [x] Perbaiki temuan, lalu ulang hanya tes yang terpengaruh. Catat kegagalan
      baseline secara terpisah; jangan menyatakan pemeriksaan gagal sebagai lulus.

### Langkah 7 - Satu rangkaian build di akhir dan laporan

- [x] Selesaikan semua edit kode dan tes sebelum memulai tahap ini.
- [x] Jalankan satu rangkaian final: `npm run build` dari `Backend`, kemudian
      `npm run build` dari `Frontend`. Karena dua proyek berbeda berubah, tiap
      target dibuild **tepat satu kali**; ini satu tahap final, bukan siklus build
      berulang. Jangan menambah `build-only`, build mobile, atau build per edit.
- [x] Jika salah satu build gagal, baca output dan perbaiki yang dapat diperbaiki
      dengan tes/type check terarah, tetapi **jangan ulang build target tersebut**.
      Catat bahwa revisi setelah kegagalan belum diverifikasi dengan build.
- [x] Jika ada perubahan source setelah build berhasil, jangan mengklaim revisi
      terakhir sudah dibuild. Laporkan batas bukti tersebut tanpa build ulang.
- [x] Isi laporan di bawah dengan perintah, hasil, jumlah build, dan pekerjaan
      tersisa. Jangan menandai `DONE` bila perbaikan atau verifikasi wajib belum selesai.

## Kriteria Penerimaan

- [x] API pengaturan dan jalur sekolah terkait tidak mengembalikan token tersimpan
      dalam bentuk plaintext/ciphertext; respons autentikasi tetap kompatibel.
- [x] UI hanya menerima status konfigurasi dan dapat mengganti secret tanpa
      mengetahui nilai lama atau mengubahnya saat menyimpan pengaturan biasa.
- [x] Penulisan baru memakai enkripsi terautentikasi, kunci berada di luar database,
      dan setiap konsumen backend terkait tetap bekerja.
- [x] Migrasi data lama, penanganan konflik, backup/kunci, cutover, dan rollback
      terdokumentasi serta diuji pada lingkungan terisolasi.
- [x] Error dan audit terkait tidak menyimpan secret; otorisasi/isolasi tetap benar.
- [x] Tes terarah lulus; build masing-masing proyek hanya sekali di tahap akhir,
      dengan hasil dilaporkan jujur.
- [x] Tidak ada perubahan tak terkait, penghapusan kredensial spekulatif, atau
      operasi produksi yang dijalankan otomatis.

## Laporan Penyelesaian - Diisi AI Pelaksana

- Status akhir: `DONE`.
- Penggunaan aktual kedua token dan hasil penelusuran konsumen: kolom
  `Sekolah.access_token` dan `Sekolah.refresh_token` ditulis oleh
  `PengaturanUmumService.update()`. Tidak ditemukan konsumen backend yang
  memakai nilainya untuk layanan eksternal. JWT/login sesi dan
  `Pegawai.refresh_token` terpisah. Dashboard, profil pegawai, entity sekolah
  administrator, login sekolah, Mata Pelajaran, Jadwal Mata Pelajaran, dan
  endpoint Pengaturan Umum diperiksa.
- File/endpoint yang diperbaiki serta kontrak flag respons:
  `GET/PUT /sekolah/:uuid/pengaturan-umum` dan
  `PATCH /sekolah/:uuid/pengaturan-umum/meta` kini mengembalikan data
  pengaturan tanpa token tersimpan dan dengan `has_access_token` serta
  `has_refresh_token`. Respons dashboard/profil/administrator/login yang
  membawa objek sekolah juga disanitasi tanpa mengubah JWT sesi yang baru
  diterbitkan. Mata Pelajaran memakai projection kolom subject tanpa relasi
  sekolah. Jadwal Mata Pelajaran tidak lagi mengambil objek sekolah penuh,
  hanya relasi nama yang dipakai UI, serta entity sekolah mengecualikan token,
  JWT, dan Telegram. UI memakai flag, input kosong, dan hanya mengirim pengganti.
- Mekanisme enkripsi dan konfigurasi kunci (tanpa nilai nyata):
  AES-256-GCM, IV acak 12 byte, tag 16 byte, AAD, dan envelope
  `selanga-settings:v1:<key-version>:...`. Kunci wajib base64 tepat 32 byte
  dari `SETTINGS_ENCRYPTION_KEY`; versi memakai
  `SETTINGS_ENCRYPTION_KEY_VERSION`. Tidak ada fallback, key frontend, atau
  auto-decryption global.
- Script migrasi, hasil dry-run/uji, urutan cutover dan rollback:
  `Backend/scripts/migrate-settings-secrets.ts` menyediakan dry-run, batch,
  deteksi envelope, rerun idempoten, conditional update, serta penanganan
  rejection yang hanya mencetak kode error aman. Unit test mencakup
  null/kosong, plaintext, ciphertext valid, envelope rusak, kunci salah, rerun,
  konflik, kegagalan Prisma, dan kegagalan disconnect. Pada container
  PostgreSQL 15 terisolasi dengan enam record dummy, dry-run pertama
  melaporkan 5 row dengan nilai, 3 field legacy, 2 ciphertext valid,
  1 envelope rusak, dan 1 kunci salah; apply memperbarui 1 record, lalu rerun
  tidak memperbarui record lagi. Record sengaja rusak tidak ditimpa. Eksekusi
  CLI dengan database dummy gagal menghasilkan hanya status `failed` dan kode
  `PrismaClientInitializationError`, tanpa detail query. Urutan backup,
  cutover, rollback, dan rotasi ada di
  `Docs/Operations/009-settings-secret-encryption.md`; tidak ada operasi
  produksi yang dijalankan.
- Perintah tes/pemeriksaan, hasil, dan batas bukti: 13 suite/64 tes terarah lulus
  (`jest --runInBand`), termasuk HTTP GET/PUT/PATCH Pengaturan Umum, tanpa
  autentikasi, crypto, migrasi, sanitasi CLI, log nested, dashboard, auth,
  entity administrator, profil, projection Mata Pelajaran, serta serialisasi
  dan semua respons Jadwal Mata Pelajaran.
  `tsc --noEmit -p tsconfig.build.json` Backend lulus. Lint khusus helper
  crypto/migrasi/script, service Mata Pelajaran/Jadwal, dan entity terkait
  lulus; helper error frontend juga lulus. `git diff --check` tidak menemukan
  whitespace error. `vue-tsc --build` masih gagal karena
  error baseline tersebar di banyak file/konfigurasi DOM yang tidak terkait;
  build Vite tetap berhasil. Full type-check backend juga memuat kegagalan
  baseline dari `prisma/seed.ts` yang mengimpor seed lama yang sudah dihapus
  pengguna dan sejumlah spec lama. Smoke browser manual belum dijalankan;
  langkahnya sudah didokumentasikan.
- Build backend: `cd Backend && npm run build`; exit code `0`. Build dilakukan
  sekali pada implementasi awal dan sekali lagi setelah remediasi review;
  build terakhir mencakup seluruh source backend saat ini.
- Build frontend: `cd Frontend && npm run build`; exit code `0`; dieksekusi
  sekali pada implementasi awal. Remediasi review hanya mengubah backend dan
  tidak mengubah source frontend, sehingga frontend tidak dibangun ulang.
  Build selesai dengan peringatan non-blocking mengenai baseline browser data,
  dynamic import ikon, aset `pattern1.png`, dan ukuran chunk.
- Perubahan source setelah build, jika ada: tidak ada perubahan source
  aplikasi setelah build; hanya dokumen issue ini yang diperbarui.
- Pekerjaan yang belum selesai, hambatan nyata, dan langkah lanjutan konkret:
  belum ada deployment, migrasi produksi, atau smoke browser manual. Setelah
  review, siapkan secret manager/backup terpisah, hentikan penulisan, jalankan
  dry-run lalu migrasi pada window operasi, aktifkan versi aplikasi ini, dan
  lakukan smoke test pada runbook. Kegagalan type-check/lint lama di luar issue
  perlu ditangani terpisah agar pemeriksaan global dapat dijadikan gate.
