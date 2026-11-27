# Planning issue — Submenu System Log dengan dua tab pada administrator Selanga

Tanggal: 27 November 2026.
Status: PLANNED — rencana implementasi; kode aplikasi dan database belum diubah.
Root repository: `D:\PROJECT\Selanga`.

## 1. Permintaan final pengguna dan susunan navigasi wajib

Pengguna meminta fitur System Log sekolah serta administrator Selanga, kemudian menegaskan bahwa keduanya harus berupa **dua tab di dalam satu submenu System Log yang baru dibuat**. Submenu tersebut berada di menu Pengaturan pada administrator platform.

Susunan final yang harus diimplementasikan:

```text
Administrator Selanga
└── Pengaturan                         [menu existing]
    └── System Log                     [satu submenu baru]
        ├── System Log Sekolah         [tab pertama]
        └── System Log Administrator   [tab kedua]
```

Kedua tab adalah tab konten dari kelompok submenu yang sama, mengikuti mekanisme tab aplikasi existing. Jangan menambahkan dua submenu, dua menu utama, atau tab switcher buatan di dalam satu halaman sebagai pengganti tab navigasi aplikasi.

Di dashboard sekolah, pertahankan navigasi dan halaman existing:

```text
Sekolah
└── Pengaturan
    └── Sistem Log                     [existing]
        └── Sistem Log Aplikasi        [tab existing, path sistem_log]
```

Tab administrator **System Log Sekolah** dapat memantau log sekolah dengan filter sekolah. Tab **System Log Administrator** hanya menampilkan aktivitas administrator platform. Akun sekolah tetap hanya dapat melihat log sekolahnya sendiri.

Permintaan saat penyusunan dokumen hanya membuat planning. Implementasi, migrasi database, sync seed produksi, commit, push, dan deploy tidak dijalankan dalam sesi pembuatan rencana ini.

## 2. Hasil fitur yang dituju

### Tab System Log Sekolah pada administrator

- Tabel aktivitas lintas sekolah, dengan filter sekolah, tanggal, aksi, modul, pelaku, dan hasil.
- Kolom waktu, sekolah, pelaku, aksi, modul, deskripsi/objek, dan hasil.
- Pencarian, pagination, muat ulang, kondisi kosong, error/retry, serta detail log yang aman.
- Aksi administrator platform terhadap sekolah tidak boleh disalahartikan sebagai aktivitas admin sekolah.

### Tab System Log Administrator

- Tabel aktivitas administrator platform, misalnya pengelolaan sekolah, pengguna platform, dan konfigurasi yang benar-benar tersedia.
- Kolom waktu, administrator, aksi, modul, sekolah tujuan bila relevan, deskripsi/objek, dan hasil.
- Filter tanggal, aksi, modul, pelaku, hasil, serta sekolah tujuan bila digunakan.
- Fitur build APK yang baru direncanakan tidak diasumsikan sudah ada. Pencatatan build baru ditambahkan ketika modul build benar-benar diimplementasikan.

### Halaman Sistem Log sekolah existing

- Tetap terisolasi pada sekolah dari identitas terautentikasi.
- Reuse implementasi yang sudah ada, dengan peningkatan filter/detail dan kompatibilitas format log baru.
- Tidak menampilkan aktivitas administrator platform atau log sekolah lain melalui endpoint sekolah.

Tahap ini berfokus pada audit aktivitas dan kejadian autentikasi penting, bukan halaman pembaca file log server. Stack trace, command build, request mentah, atau secret tidak ditampilkan. Tidak menambahkan export massal, realtime WebSocket, edit/hapus log, atau dashboard analitik di luar kebutuhan ini.

## 3. Temuan source sebagai dasar implementasi

Semua path relatif terhadap root repository. Baca ulang sebelum mengedit karena pekerjaan lain dapat mengubah kondisi ini.

| File | Temuan aktual |
| --- | --- |
| `Backend/seeds/menuAdmin.seed.ts` | Sudah memiliki menu Pengaturan. Jangan membuat menu Pengaturan kedua. |
| `Backend/seeds/subMenuAdmin.seed.ts` | Pengaturan memiliki Sistem dan Konfigurasi; belum ada System Log pada pemeriksaan. Relasi tab diselesaikan dari path melalui helper. |
| `Backend/seeds/tabAdmin.seed.ts` | Tab admin belum memuat kedua tab log. Menambahkan tab yang belum ada berdasarkan path dan menjaga ID existing. |
| `Backend/seeds/subMenu.seed.ts` | Sekolah sudah memiliki Pengaturan → Sistem Log, path `sistem_log`, icon `logs`, `tab_paths: ['sistem_log']`. |
| `Backend/seeds/tab.seed.ts` | Sekolah sudah memiliki tab `Sistem Log Aplikasi`, path `sistem_log`. |
| `Backend/seeds/seedReference.ts` | `indexUniqueReferences` dan `requireReference` mendeteksi referensi ambigu/hilang. Reuse, jangan mengganti lookup menjadi ID hardcode. |
| `Backend/scripts/sync-production-navigation.ts` | Jalur sinkronisasi navigasi terarah dengan kontrak runtime dan transaksi. Pelajari argumen, dry-run, dan guard rilis sebelum memakainya. |
| `Backend/prisma/seed.ts` | Full seed juga menjalankan seed akun/data contoh/log. Tidak tepat untuk sekadar memperbarui navigasi produksi. |
| `Backend/src/administrator/administrator.service.ts` | Menyusun navigasi dari MenuAdmin/SubMenuAdmin dan ID TabAdmin yang disimpan sebagai JSON string `tab`. |
| `Frontend/src/views/administrator/components/registry/tabComponents.ts` | Belum memetakan halaman log admin pada pemeriksaan awal. |
| `Frontend/src/views/sekolah/components/registry/tabComponents.ts` | Sudah memetakan `sistem_log` ke halaman SistemLogs sekolah. |
| `Frontend/src/modules/Administrator/pages/SystemLog.vue` | Placeholder judul dan teks saja; dapat dipakai sebagai pemilik halaman tab admin setelah penamaan tanggung jawab diperjelas. |
| `Frontend/src/modules/Sekolah/SistemLogs/SistemLogs.vue` | Sudah ada tabel, search, pagination, load error/retry, pelaku/IP, dan waktu. |
| `Frontend/src/modules/Sekolah/SistemLogs/sistemLogs.utils.ts` | Mengambil snapshot nama/role dari meta.actor, fallback ke user ID/Sistem. |
| `Frontend/src/service/sekolah/sistem_logs.ts` | Client endpoint sekolah existing. |
| `Backend/src/sekolah/sistem_logs/` | Endpoint list dengan guard tenant, pencarian, pagination, dan formatter waktu. |
| `Backend/src/sekolah/common/interceptors/activity-logger.interceptor.ts` | Menulis mutasi sukses untuk request dengan sekolah_id, menyimpan actor/target/status dan body yang dimasking. Melewati login/refresh dan belum mencatat operasi gagal. |
| `Backend/src/sekolah/sekolah.module.ts` | Mendaftarkan ActivityLoggerInterceptor melalui APP_INTERCEPTOR; interceptor ini berpotensi berlaku global walaupun lokasinya di modul sekolah. Jangan mendaftarkan pencatat global kedua tanpa menelusuri efeknya. |
| `Backend/src/common/interceptors/logging.interceptor.ts` dan `Backend/src/app.module.ts` | Logging request/error teknis terpisah dari audit database. |
| `Backend/prisma/schema.prisma`, model `Logs` | Ada sekolah_id nullable, user_id nullable, action/module/description/IP/meta/time. Belum ada kolom eksplisit yang membedakan scope log dan jenis pelaku. |
| `Backend/src/administrator/auth/`, `Backend/src/sekolah/auth/`, `Backend/src/sekolah/auth_pegawai/`, `Backend/src/mobile/` | Telusuri alur autentikasi nyata sebelum menambah login/logout audit. |
| `Backend/test/seeds/` dan `Backend/test/jest-seeds.json` | Tes seed/nav, termasuk PostgreSQL dan sinkronisasi navigasi. Gunakan runner yang benar karena berada di luar rootDir tes unit src. |

## 4. Kontrak identitas dan pemisahan data

Gunakan model `Logs` existing sebagai pemilik audit. Perluas secara additive, jangan membuat tabel kedua dengan schema serupa hanya untuk administrator.

Tambahkan field terstruktur yang dibutuhkan dengan penamaan mengikuti repository:

- `scope`: SCHOOL atau ADMINISTRATOR untuk catatan baru; nullable sementara untuk kompatibilitas log lama.
- `actor_type`: ADMINISTRATOR, SCHOOL_ADMIN, PEGAWAI, SYSTEM, atau UNKNOWN sesuai identitas yang benar-benar diketahui.
- `actor_id`: ID dari jenis identitas terkait; jangan menganggap ID pegawai dan ID administrator berada pada namespace sama.
- `actor_name`: snapshot nama yang aman agar riwayat tetap terbaca ketika akun berganti nama/dihapus.
- `outcome`: SUCCESS atau FAILED untuk catatan baru; UNKNOWN untuk riwayat yang hasilnya tidak diketahui.
- `request_id` atau event identifier untuk korelasi/deduplikasi yang memang diperlukan.
- `target_type` dan `target_id` bila diperlukan agar filter/detail tidak hanya bergantung deskripsi bebas.

Field existing `sekolah_id` tetap sebagai sekolah yang berkaitan dengan kejadian. **Field ini bukan penentu scope tunggal**: administrator platform dapat mengubah sekolah tertentu dan catatan tetap scope ADMINISTRATOR.

Contoh:

| Kejadian | scope | actor_type | sekolah_id |
| --- | --- | --- | --- |
| Admin sekolah mengubah data siswa | SCHOOL | SCHOOL_ADMIN | Sekolah terkait |
| Pegawai sekolah mengirim absensi | SCHOOL | PEGAWAI | Sekolah terkait |
| Administrator platform mengubah sekolah | ADMINISTRATOR | ADMINISTRATOR | Sekolah tujuan |
| Administrator platform mengubah profil sendiri | ADMINISTRATOR | ADMINISTRATOR | null |

Identitas pelaku dan sekolah tujuan diambil dari auth context serta hasil lookup server. Jangan percaya `scope`, actor ID, role, atau sekolah tujuan yang dikirim browser untuk membuat log.

Untuk login gagal sebelum autentikasi, identitas akun belum terbukti. Jangan menyatakan akun yang dicoba sebagai pelaku terautentikasi. Gunakan actor UNKNOWN dan metadata terbatas seperti nama login tersamarkan jika diperlukan. Kaitkan ke sekolah hanya jika konteks tenant telah diresolve dengan sah; jangan menulis log ke sekolah sembarang dari body.

### Kompatibilitas log lama

1. Jangan mengubah log lama berscope null/sekolah_id null menjadi aktivitas administrator hanya karena tidak memiliki sekolah.
2. Log legacy berschool_id dapat ditampilkan pada tab sekolah sebagai legacy bila belum terklasifikasi, dengan label data lama yang jujur; jangan mengarang actor/status.
3. Jika meta.status/actor existing benar-benar tersedia, normalisasi ke field baru dengan migrasi/backfill teruji, tanpa menebak jenis akun dari user_id saja.
4. Log demo dari `Backend/seeds/logs.seed.ts` bukan bukti kejadian nyata; jangan menambahkan data demo ke produksi.
5. Selama transisi, semua query sekolah tetap membatasi sekolah_id dan menolak scope ADMINISTRATOR. Query administrator tab sekolah mengecualikan scope ADMINISTRATOR sekalipun sekolah_id terisi.

## 5. Cakupan pencatatan dan batas keamanan

Sebelum coding, buat inventaris endpoint/modul dengan kolom: aktivitas, pemilik pencatatan, sumber actor/tenant, hasil yang dicatat, dan tes. Minimal cakupan awal:

- Mutasi data sekolah yang sudah tercakup interceptor; pertahankan dan buktikan coverage aktual.
- Mutasi administrator pada sekolah, pengguna, profil, dan konfigurasi yang benar-benar tersedia.
- Login berhasil/gagal serta logout yang identitasnya dapat dibuktikan, pada alur platform dan sekolah yang ada. Refresh token tidak perlu dibuat sebagai aktivitas rutin yang memenuhi tabel.
- Operasi dengan efek khusus seperti reset password/upload jangan diberi label CREATE hanya karena HTTP POST. Gunakan metadata/decorator yang sudah ada atau event domain yang eksplisit.

Satu aksi menghasilkan satu audit event dari pemilik yang ditentukan. Jika auth/service menulis event eksplisit, generic interceptor harus melewati aksi itu. Tidak menulis audit lagi hanya karena pengguna membuka daftar/detail log.

Gunakan allowlist metadata per jenis kejadian untuk data baru. Jangan menyimpan seluruh body/response hanya karena ada masking. Password, cookie, token, JWT secret, key material, file biner, dan data pribadi yang tidak diperlukan tidak boleh tersimpan. Log legacy harus disanitasi pula sebelum detail dikembalikan.

Untuk perubahan data penting yang memerlukan audit andal, tulis mutasi dan audit pada transaksi database yang sama atau pola durable existing yang setara. Jangan mengembalikan error setelah mutasi committed lalu membiarkan pengguna mengulangi perubahan. Interceptor existing bersifat best effort ketika penulisan log gagal; dokumentasikan keterbatasan itu dan jangan menyebutnya audit tanpa kehilangan data. Tidak perlu membangun message broker hanya untuk fitur ini.

Kegagalan operasi dicatat sebagai FAILED hanya jika operasi benar-benar gagal, bukan setelah respons sukses. Kegagalan guard terjadi sebelum interceptor handler; login/security event harus dicatat pada pemilik auth/guard/filter yang sesuai tanpa duplikasi. Error log tidak boleh menelan exception utama atau mengubah status autentikasi.

IP dibaca dari request sesuai konfigurasi trusted proxy deployment. Jangan percaya header X-Forwarded-For dari klien tanpa konfigurasi proxy yang benar. Simpan waktu UTC; tampilkan zona waktu yang jelas dan konsisten dengan sekolah/platform.

Log hanya-baca dari UI/API. Tidak ada endpoint edit/hapus per catatan. Retensi/purge adalah kebijakan operator terpisah; jangan menambah penghapusan otomatis data audit tanpa keputusan retensi.

## 6. Kontrak seed dan registry — wajib persis dua tab

Nama tampilan mengikuti permintaan pengguna. Path teknis menggunakan snake_case seperti pola existing:

| Area/model | Nama | Path | Hubungan |
| --- | --- | --- | --- |
| MenuAdmin existing | Pengaturan | existing | Gunakan ID yang ditemukan dari referensi, bukan ID numerik tetap. |
| SubMenuAdmin baru | System Log | `system_log` | Anak Pengaturan. |
| TabAdmin baru pertama | System Log Sekolah | `system_log_sekolah` | Tab pertama submenu System Log. |
| TabAdmin baru kedua | System Log Administrator | `system_log_administrator` | Tab kedua submenu System Log. |
| Tab sekolah existing | Sistem Log Aplikasi | `sistem_log` | Tetap di submenu sekolah existing. |

Pada `subMenuAdmin.seed.ts`, tambahkan satu entri:

```ts
{
  menu_name: 'Pengaturan',
  name: 'System Log',
  path: 'system_log',
  icon: 'logs',
  tab_paths: ['system_log_sekolah', 'system_log_administrator'],
}
```

Gunakan resolver ikon existing dan pastikan `logs` didukung; fallback bukan pengganti pemeriksaan. Tab dapat memakai `list-search` atau nama icon existing yang didukung. Pertahankan urutan array tab karena klik submenu akan membuka tab pertama sesuai mekanisme tab existing.

Registry administrator wajib memiliki dua key persis sama dengan path TabAdmin. Komponen sekolah existing tidak boleh dipakai langsung untuk tab lintas sekolah jika masih mengikat endpoint tenant sekolah. Reuse tampilan/filter yang sesuai melalui komponen presentasi, sedangkan pemanggil tetap memilih API sesuai scope.

## 7. Langkah implementasi berurutan

### Langkah 1 — Audit instruksi dan kondisi awal

1. Baca AGENTS.md/instruksi ancestor dan folder terkait bila tersedia.
2. Jalankan `git status --short`, catat pekerjaan pengguna, jangan reset/stash/menimpa perubahan lain.
3. Baca file bagian 3 dan telusuri seed → navigation response → store tab → registry → halaman → API.
4. Periksa identitas aktual admin platform, admin sekolah, pegawai web/mobile pada strategi auth. Jangan membuat role Super Admin baru dari contoh/fixture tes.
5. Periksa penggunaan `@LogActivity`, APP_INTERCEPTOR, request masking, serta siapa yang sudah menulis `prisma.logs.create`.
6. Lengkapi inventaris cakupan bagian 5 dan tandai modul yang belum ada. Jangan menjanjikan seluruh modul tercatat tanpa memeriksanya.

Output: inventaris kejadian, kontrak identitas, dan daftar file perubahan yang terarah.

### Langkah 2 — Perluas schema dan lindungi riwayat

1. Tambahkan field bagian 4 dengan strategi nullable/default yang kompatibel data lama.
2. Tambahkan index sesuai query utama, misalnya `(scope, created_at, id)` dan `(sekolah_id, created_at, id)`. Pertahankan index existing yang masih dipakai.
3. Buat migrasi additive serta backfill terbatas yang bisa dibuktikan sumber datanya. Jangan menghapus/rewrite deskripsi/meta lama secara massal.
4. Uji migrasi pada salinan database uji berisi log legacy, log tanpa sekolah, dan data actor/meta tidak lengkap.
5. Generate Prisma client. Jangan memakai reset atau db push produksi untuk menyelesaikan migrasi.

Output: schema baru dapat membaca riwayat lama tanpa salah mengklasifikasikannya.

### Langkah 3 — Konsolidasikan penulis audit

1. Buat pemilik penulisan bersama yang kecil pada layer common/audit atau lokasi setara, menggunakan PrismaService existing dan input bertipe.
2. Pindahkan helper sanitasi/snapshot yang diperlukan ke pemilik bersama tanpa membuat framework provider/interface baru untuk satu implementasi.
3. Perluas pencatat aktivitas existing untuk membedakan actor/scope dari identitas server. Jangan mendaftarkan dua global interceptor yang sama-sama mencatat request sekolah.
4. Reuse decorator aksi/modul existing; tambah hanya metadata yang diperlukan untuk kejadian khusus atau skip pencatatan generic.
5. Simpan actor/target/outcome terstruktur, deskripsi ringkas yang dapat dibaca manusia, dan metadata allowlist.
6. Untuk mutasi penting yang auditnya wajib atomic, panggil penulis dari transaction service dan tandai skip interceptor. Tetapkan pemilik per kejadian dalam inventaris.
7. Pertahankan perilaku error dan respons existing. Kegagalan audit harus terlihat pada log operasional aman; jangan merusak hasil mutasi yang sudah committed.

Output: satu jalur pencatatan terkontrol, tanpa duplikasi dan tanpa rahasia dalam log.

### Langkah 4 — Tambahkan kejadian auth dan kegagalan yang disepakati

1. Pada pemilik auth, tulis LOGIN_SUCCESS setelah identitas tervalidasi; tulis LOGIN_FAILED tanpa mengklaim pelaku terautentikasi.
2. Logout hanya dikaitkan ke actor bila identitas/session sudah diverifikasi. Endpoint logout yang sekadar membersihkan cookie tidak cukup untuk mengarang actor ID.
3. Jangan mengubah kontrak login/logout/refresh atau menambahkan guard yang menghalangi logout existing hanya demi audit; telusuri session/refresh identity yang sah.
4. Untuk kegagalan mutasi domain, catat outcome FAILED dan kode/pesan aman, bukan stack trace atau SQL.
5. Uji auth sekolah, pegawai, mobile, dan platform sesuai alur yang memang dimasukkan inventaris. Jangan menduplikasi auth event melalui interceptor umum.

Output: kejadian keamanan penting terbaca tanpa membocorkan credential atau menghasilkan atribusi palsu.

### Langkah 5 — API list, filter, dan detail dengan scope terpisah

1. Pertahankan endpoint sekolah `sekolah/:sekolah_uuid/logs` dengan `JwtSekolahAuthGuard` dan `SekolahTenantGuard`.
2. Perluas query sekolah dengan filter dan detail `:logId`. Semua list/count/detail menggunakan tenant server yang sama; browser tidak boleh memilih sekolah lain.
3. Tambahkan controller log administrator dengan `JwtAdminAuthGuard` platform pada modul administrator. Tentukan prefix setelah membaca routing aktual, bukan menyalin prefix repo lain.
4. Sediakan resource terpisah untuk tab log sekolah dan tab log administrator, misalnya `school-logs` dan `administrator-logs` di bawah prefix administrator aktual.
5. Tab sekolah platform boleh memfilter semua sekolah/ID sekolah yang ada; tab administrator selalu dibatasi scope ADMINISTRATOR oleh server, bukan parameter scope bebas.
6. Detail log harus memiliki guard/filter scope yang sama seperti list. Jangan membuat endpoint detail umum yang membypass tenant/scope.
7. Filter minimum: search, sekolah jika diizinkan, rentang waktu, action, module, actor_type/actor_id, outcome, page, dan limit maksimal 100. Validasi tanggal dan enum di DTO; tolak rentang terbalik.
8. Gunakan UTC ISO timestamp pada API dan urutan stabil `created_at desc, id desc`. Jika UI menerima tanggal lokal, konversi batas awal/akhir dengan zona waktu yang eksplisit; gunakan batas akhir eksklusif agar detik terakhir tidak hilang.
9. List/count memakai where yang konsisten; detail hanya mengembalikan DTO allowlist yang disanitasi. Jangan mengirim seluruh meta.body mentah ke browser lalu hanya menyembunyikannya di UI.
10. Index/opsi filter tidak boleh membocorkan daftar actor/modul/sekolah kepada akun sekolah lain. Hindari endpoint filter global yang melewati guard.

Output: dua tab platform memiliki data berbeda; akun sekolah tidak dapat mengakses data lintas tenant melalui parameter/detail.

### Langkah 6 — Seed tab dan submenu Pengaturan

1. Pada `tabAdmin.seed.ts`, tambahkan dua definisi sesuai bagian 6. Gunakan pola `seedTabAdminNavigation` existing, jangan hardcode ID atau menghapus tab lain.
2. Pada `subMenuAdmin.seed.ts`, tambahkan tepat satu entri System Log dengan dua `tab_paths` dalam urutan sekolah, administrator.
3. Reuse menu Pengaturan dari `menuAdmin.seed.ts`. Jangan membuat Pengaturan kedua karena nama/path submenu baru.
4. Reuse helper requireReference/indexUniqueReferences; missing tab/menu harus gagal jelas, bukan menyimpan array ID kosong.
5. Pertahankan seed sekolah `tab.seed.ts`/`subMenu.seed.ts` karena sudah memiliki Sistem Log. Ubah hanya bila ditemukan kekurangan nyata; jangan menambah duplikat `System Log` di area sekolah karena beda ejaan.
6. Jalankan seed navigasi terarah pada DB uji dua kali. Buktikan satu submenu admin, dua tab admin, hubungan tab benar, dan ID existing stabil.
7. Periksa `sync-production-navigation.ts` sudah memanggil seed admin/tab/submenu yang diubah. Perbarui tes/snapshot navigasi bila diperlukan, bukan menambah script sinkronisasi paralel.
8. Jangan menjalankan full `prisma/seed.ts` pada produksi hanya untuk menu ini karena ia juga memuat akun dan data contoh.

Output: navigasi berbasis database/seed, aman dijalankan ulang, tepat satu submenu berisi dua tab.

### Langkah 7 — Registry dan halaman kedua tab administrator

1. Tambahkan mapping `system_log_sekolah` dan `system_log_administrator` pada registry administrator.
2. Ubah placeholder `Administrator/pages/SystemLog.vue` menjadi halaman administrator yang nyata atau pindahkan secara koheren ke folder fitur log. Jangan meninggalkan import placeholder yang masih dapat dibuka sebagai halaman kosong.
3. Buat pemilik halaman log sekolah lintas tenant pada area administrator, dengan API administrator. Jangan mengambil UUID sekolah dari store dashboard sekolah yang tidak berlaku di platform.
4. Reuse BaseTable, pagination, modal, notification, format actor, dan pola error existing. Ekstrak tampilan/filter/detail bersama bila dipakai kedua tab; jangan menyalin dua halaman besar yang hanya berbeda API.
5. Pisahkan state filter/pagination/log yang dipilih per tab; pergantian tab tidak boleh mengirim hasil log sekolah ke tabel administrator.
6. Pastikan active menu/submenu, kelompok tab, nama tab, serta breadcrumb mengikuti navigation path baru tanpa fallback NotFound.

Output: klik submenu baru membuka kedua tab asli aplikasi dan masing-masing memuat data yang benar.

### Langkah 8 — UI filter, tabel, dan detail

1. Tampilkan judul sesuai tab dan ringkasan fungsi yang singkat. Hindari istilah teknis server pada alur pengguna.
2. Tab sekolah platform memiliki filter sekolah dengan pencarian/pagination opsi bila daftar besar; jangan mengambil seluruh record sekolah beserta field sensitif hanya untuk dropdown.
3. Letakkan filter tanggal, aksi, modul, pelaku, hasil, pencarian, tombol Terapkan/Reset, dan Muat Ulang dengan layout responsif.
4. Perubahan filter mengembalikan page ke 1. Gunakan abort/request sequence supaya respons lama tidak menimpa hasil filter terbaru.
5. Tabel mengikuti kolom bagian 2. Status diberi teks dan warna, tidak bergantung warna saja. Data legacy diberi fallback jujur seperti “Tidak diketahui”, bukan otomatis “Berhasil”.
6. Detail menampilkan waktu/zona, actor, sekolah tujuan, aksi, target, hasil, IP bila diizinkan, request ID, dan metadata aman. Jangan menampilkan JSON request/response mentah.
7. Render deskripsi/nama sebagai teks, tidak memakai v-html. Empty state berbeda dari error; sediakan retry yang mempertahankan filter.
8. Gunakan modal/detail accessible dengan label, fokus, Escape, dan pengembalian fokus. Log panjang boleh scroll tanpa memotong kontrol.
9. Tidak ada tombol edit/hapus log. Tidak perlu polling agresif; muat ulang manual cukup tahap awal.

Output: dua tab mudah digunakan di desktop/mobile serta keyboard, dengan informasi audit yang terbaca.

### Langkah 9 — Jaga halaman sekolah existing tetap kompatibel

1. Terapkan filter/detail bersama sejauh cocok, tetap memakai service/guard sekolah.
2. Reuse path `sistem_log` dan navigasi seed sekolah existing. Jangan mengganti path sehingga tab aktif yang tersimpan rusak tanpa alasan.
3. Tampilkan actor/outcome baru dan riwayat legacy dengan fallback yang aman. Pertahankan load error/retry dan request sequence existing.
4. Periksa role akun sekolah/pegawai yang sudah dapat mengakses halaman sesuai kebijakan existing. Jangan memberi akses audit ke seluruh pegawai hanya karena namanya muncul pada log.
5. Jika kebijakan akses detail sensitif berbeda dari list, tegakkan di backend. Jangan hanya menyembunyikan tombol frontend.

Output: peningkatan log platform tidak membuka kebocoran atau merusak log sekolah.

### Langkah 10 — Tinjau integrasi dan persiapan rilis

1. Baca diff seluruh fitur, pastikan perubahan hanya pada log/navigasi dan integrasi auth/domain yang diperlukan.
2. Dokumentasikan event coverage final serta batas best effort/atomic yang nyata. Jangan menulis “semua aktivitas tercatat” bila masih ada pengecualian.
3. Siapkan urutan migrasi additive → API kompatibel → frontend/registry → sync navigasi sesuai mekanisme deployment repository.
4. Tinjau dry-run sync navigasi menggunakan script existing serta syarat release SHA aktual. Jangan menebak flag script dari dokumen ini.
5. Jangan menampilkan tab melalui seed produksi sebelum komponen/API versi kompatibel siap dipakai.

Output: perubahan dapat ditinjau dan dirilis tanpa menu mati atau kehilangan riwayat.

## 8. Rencana verifikasi minimum

### Seed dan navigasi — wajib dibuktikan

- Tambahkan/perbarui tes `Backend/test/seeds/tab-seeds.spec.ts`, `menu-seeds.spec.ts`, dan tes navigation sync yang relevan.
- DB kosong: seed navigasi menghasilkan Pengaturan → satu System Log → dua tab dalam urutan yang benar.
- DB existing dengan ID tidak berurutan: hubungan tab memakai ID hasil lookup, bukan asumsi angka.
- Jalankan dua kali: tidak ada menu/submenu/tab duplikat; ID existing tetap.
- Missing/duplicate reference: gagal jelas dan transaksi tidak menyisakan navigasi parsial.
- API navigation administrator mengembalikan kedua path; registry mengarah ke komponen nyata dan sidebar membuka kelompok yang benar.
- Sekolah tetap memiliki satu submenu Sistem Log existing dan tidak mendapat tab administrator.

### Backend dan pencatatan

- Sekolah A tidak bisa membaca list/detail/filter actor sekolah B melalui UUID/query/log ID.
- Token sekolah/mobile ditolak endpoint administrator; token platform mengikuti kebijakan akses yang benar.
- Administrator melakukan aksi pada sekolah A: scope ADMINISTRATOR, actor platform, sekolah tujuan A; tidak masuk tab log sekolah.
- Pegawai/admin sekolah melakukan aksi: scope SCHOOL dan tenant benar; satu event per aksi.
- Login sukses/gagal dan logout memiliki atribusi sesuai bukti auth; tidak mencatat token/password.
- Kegagalan mutasi tidak menjadi SUCCESS; transaksi yang rollback tidak meninggalkan audit sukses.
- Error pencatat best effort tidak mengubah respons bisnis yang sudah committed; failure logging operasional aman.
- Pencarian/filter/list/count memakai scope sama, tanggal benar, pagination dibatasi, sort stabil.
- Meta legacy berisi secret disanitasi saat dibaca; body bersarang/file biner/control character tidak bocor.
- Migrasi data lama tidak mengklasifikasikan log tanpa sekolah sebagai administrator tanpa bukti.
- Uji database nyata untuk migrasi dan isolation query; mock saja tidak membuktikan semuanya.

### Frontend/browser

- Klik Pengaturan → System Log: tepat dua tab tampil, sekolah dahulu lalu administrator.
- Ganti tab, filter sekolah/tanggal, pagination, reset, refresh, dan detail; respons stale tidak mencampur data.
- Log sekolah dan administrator memiliki data/kolom sesuai scope; sekolah tujuan tidak menggantikan identitas actor.
- Loading, kosong, error/retry, forbidden, serta data legacy tampil jelas.
- Desktop/mobile, mode terang/gelap, keyboard/fokus, scroll tabel/detail, dan timezone diuji.
- Halaman sekolah existing tetap bekerja tanpa NotFound atau perubahan izin yang tidak disengaja.

### Runner dan perintah

Dari `Backend`, sesuaikan placeholder dengan file tes nyata yang dibuat:

```powershell
npx.cmd prisma validate
npm.cmd run test -- --runInBand <pola-tes-audit-auth-dan-sistem-logs-yang-benar>
npx.cmd jest --config test/jest-seeds.json --runInBand
npm.cmd run build
```

Tes PostgreSQL seed/integrasi memakai database uji dan env yang disyaratkan file tes; baca setup terlebih dahulu. Jangan memakai database produksi atau menyebut tes skipped sebagai lulus.

Dari `Frontend`:

```powershell
npm.cmd run test -- <path-tes-log-dan-navigasi-yang-benar>
npm.cmd run build
```

Jalankan tes terkait dan satu build final per aplikasi setelah perubahan final. Tidak perlu build ulang setiap mengubah satu kelas CSS. Simpan bukti browser dan hasil tes pada subfolder evidence issue ini, tanpa credential/data pribadi yang tidak perlu.

Jika browser, DB uji, atau sesi akun tidak tersedia, tandai pemeriksaan terkait BELUM DIVERIFIKASI. Build/unit test tidak membuktikan isolasi tenant atau kualitas tampilan dengan sendirinya.

## 9. Kriteria selesai

- [ ] Satu submenu baru System Log berada di Pengaturan administrator Selanga melalui seed.
- [ ] Submenu tersebut terhubung ke tepat dua TabAdmin: System Log Sekolah dan System Log Administrator.
- [ ] Seed/sync dapat dijalankan ulang tanpa duplikasi, tanpa ID hardcode, dan tanpa full seed data produksi.
- [ ] Kedua tab memiliki registry/halaman/API nyata, tanpa placeholder atau NotFound.
- [ ] Platform dapat memantau log sekolah dengan filter sekolah dan log administrator pada tab terpisah.
- [ ] Aksi administrator terhadap sekolah tetap tercatat sebagai aktivitas administrator.
- [ ] Halaman sekolah existing tetap hanya menampilkan log sekolahnya dan tidak memperoleh akses platform.
- [ ] Actor, scope, outcome, target, dan waktu tercatat dengan benar; log legacy ditampilkan tanpa atribusi rekaan.
- [ ] Password/token/key/data pribadi yang tidak diperlukan tidak tersimpan atau bocor pada detail.
- [ ] Cakupan event dan kebijakan gagal tulis audit terdokumentasi; tidak ada klaim cakupan yang belum dibuktikan.
- [ ] Filter, pagination, detail, retry, dan aksesibilitas bekerja pada desktop/mobile.
- [ ] Tes seed, API/auth/isolation, migrasi, frontend, dan bukti browser selesai atau keterbatasannya dicatat.
- [ ] Tidak ada endpoint/tombol edit atau hapus audit log dalam fitur ini.

## 10. Pelaporan dan rollback

Setelah implementasi, tambahkan laporan: file berubah, migration, endpoint final, seed/path tab, cakupan event, hasil tes, lokasi screenshot, dan hal yang belum terverifikasi. Ubah status DONE hanya bila persyaratan wajib benar-benar selesai.

Rollback tidak boleh menghapus riwayat audit. Pertahankan schema additive dan data log bila aplikasi dikembalikan ke versi sebelumnya yang kompatibel. Nonaktifkan/revert hanya navigation mapping baru bila perlu, dengan menjaga tab/submenu existing dan referensinya; jangan menghapus seluruh tabel navigasi.

Jangan reset database, menjalankan full seed akun/data demo, menghapus log, atau menimpa perubahan issue lain sebagai cara memperbaiki navigasi. Retensi/purge adalah keputusan terpisah dari rollback fitur.
