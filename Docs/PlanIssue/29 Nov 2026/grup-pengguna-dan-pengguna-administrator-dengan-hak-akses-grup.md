# Planning issue — Grup Pengguna dan Pengguna platform dengan hak akses grup

Tanggal: 29 November 2026.
Status: PLANNED — keputusan kewenangan dan pemetaan akun lama belum dikonfirmasi.
Root repository: `D:\PROJECT\Selanga`.
Lingkup: panel Administrator Platform, bukan grup/pengguna sekolah.

## 1. Permintaan pengguna

Pada Pengaturan → Sistem:

1. Tambahkan tab/halaman **Grup Pengguna** untuk menambah, mengedit, dan menghapus grup, termasuk menentukan hak akses grup.
2. Lengkapi tab **Pengguna** yang sudah tersedia agar akun terhubung dengan grup pengguna.
3. Gunakan komponen tabel bersama **BaseTable** pada kedua halaman.
4. Form tambah/edit harus berada dalam komponen modal formulir bersama, disebut **BaseModal** dalam dokumen ini.
5. Hanya administrator yang dapat mengakses submenu Sistem dan kedua tab tersebut.
6. Pada daftar hak akses grup, submenu Sistem dan semua tab di dalamnya tidak ditampilkan. Jangan menyediakan pilihan untuk memberikan akses pengelolaan sistem kepada grup biasa.

Sesi saat dokumen dibuat hanya meminta planning. Tidak ada perubahan aplikasi, migrasi, seed, commit, push, ataupun deploy yang dijalankan.

## 2. Keputusan keamanan yang belum dijawab — wajib diselesaikan sebelum implementasi kewenangan

Pada diskusi sebelumnya ditanyakan arti “administrator”, tetapi belum ada jawaban. Model akun platform saat ini bernama `Admin` untuk seluruh akun dan belum membedakan pengelola penuh dari anggota grup. Jangan menyimpulkan semua row Admin boleh membuka Sistem, dan jangan memilih administrator utama berdasarkan ID terkecil, username tertentu, atau akun yang sedang login.

Usulan rancangan berikut dipakai untuk membuat langkah kerja konkret, **belum merupakan persetujuan pengguna atas penetapan hak istimewa**:

- `ADMINISTRATOR`: pengelola penuh platform, boleh mengelola Sistem; kewenangannya terpisah dari grup.
- `GROUP_USER`: akun operasional platform, memiliki tepat satu grup dan mengikuti hak akses grup; tidak boleh membuka Sistem.
- Grant pada tab berarti dapat memakai fitur tab beserta operasi bisnis existing yang dipetakan ke tab tersebut. Belum ada checkbox terpisah untuk lihat/tambah/edit/hapus.

Sebelum mengubah schema/backfill/guard untuk pemakaian nyata, konfirmasikan secara ringkas:

1. Apakah pemisahan ADMINISTRATOR dan GROUP_USER di atas sesuai maksud pengguna?
2. Akun lama mana yang tetap menjadi ADMINISTRATOR, dan ke grup mana akun lain dipindahkan? Minta identitas akun yang eksplisit melalui mekanisme aman; jangan meminta password.
3. Apakah akses per tab berikut seluruh operasi bisnisnya sudah cukup, atau dibutuhkan pembeda akses baca dan mutasi? Ini material karena menyangkut operasi pembayaran, konfigurasi, dan pengelolaan sekolah.

AI pelaksana boleh membaca source, menyusun inventaris endpoint, dan merapikan kontrak rencana sambil menunggu jawaban. Jangan menjalankan promosi/demosi, backfill produksi, atau mengaktifkan akun terbatas sebelum keputusan ini selesai. Setelah jawaban tersedia, tulis keputusan final di dokumen agar langkah berikutnya tidak lagi bersifat dugaan. Jika jawaban mengubah rancangan, sesuaikan bagian schema/API/tes sebelum menulis implementasi.

## 3. Navigasi dan UX final yang dituju

```text
Administrator Platform
└── Pengaturan
    ├── Sistem                         [khusus ADMINISTRATOR]
    │   ├── Grup Pengguna              [tab baru: grup_pengguna]
    │   └── Pengguna                   [tab existing: pengguna]
    └── System Log                     [existing, pertahankan]
```

Urutan tab Sistem: Grup Pengguna lalu Pengguna. Reuse path `pengguna`; jangan membuat tab duplikat seperti `daftar_pengguna`.

ADMINISTRATOR melihat Sistem. GROUP_USER tidak menerima Sistem dalam respons navigasi dan tidak melihatnya di sidebar/tab. Akses langsung API dan upaya membuka komponen yang disembunyikan tetap ditolak. Menyembunyikan elemen frontend saja tidak memenuhi issue.

Grup Pengguna:

- BaseTable dengan pencarian, pagination, loading, kondisi kosong, error/retry, dan aksi Edit/Hapus.
- Kolom: Nama grup, Deskripsi, Jumlah pengguna aktif, Jumlah tab yang diizinkan, dan Aksi.
- Form BaseModal: Nama grup, Deskripsi, dan pohon pilihan akses menu → submenu → tab.
- Checkbox induk hanya alat memilih anak yang boleh didelegasikan; bukan grant wildcard.
- Sistem dan seluruh tab anaknya dikeluarkan dari pohon oleh backend dan frontend.
- Grup dengan anggota yang masih merujuk kepadanya tidak dapat dihapus; minta pindahkan anggota terlebih dahulu. Jangan cascade menghapus akun.

Pengguna:

- BaseTable dengan pencarian/pagination dan aksi Tambah/Edit/Hapus untuk akun biasa.
- Kolom: Nama lengkap, Username, Jenis akun, Grup, Status, dan Aksi.
- Form BaseModal: Nama lengkap, Username, Grup; Password wajib saat tambah dan opsional saat edit akun biasa. Password kosong saat edit berarti tidak diubah.
- ADMINISTRATOR existing dapat ditampilkan untuk transparansi, tetapi promosi/demosi, pembuatan administrator baru, perubahan password administrator lain, dan penghapusannya tidak ditambahkan melalui form biasa dalam rancangan awal ini. Identitas sendiri tetap dikelola lewat profil existing.
- Aksi Hapus akun biasa menggunakan penonaktifan logis agar referensi transaksi/audit tidak rusak. Tampilkan konsekuensi ini pada konfirmasi, lalu keluarkan akun dari daftar aktif secara default. Jangan membuat hard delete yang menghapus riwayat.
- Tidak ada override hak akses per akun; satu sumber izin adalah grup, selain kewenangan administrator yang eksplisit.

## 4. Temuan source yang menjadi dasar

Path relatif terhadap root. Baca ulang sebelum implementasi karena kondisi bisa berubah.

| File / area | Temuan | Implikasi |
| --- | --- | --- |
| `Backend/seeds/subMenuAdmin.seed.ts` | Pengaturan → Sistem sudah ada, `tab_paths: ['pengguna']`. | Tambahkan `grup_pengguna` ke submenu existing; jangan buat Sistem baru. |
| `Backend/seeds/tabAdmin.seed.ts` | Tab `pengguna` sudah ada; seed membuat tab yang belum ada berdasarkan path. | Tambahkan tab baru secara idempotent; jangan mengganti ID existing. |
| `Frontend/src/views/administrator/components/registry/tabComponents.ts` | Path pengguna mengarah ke `modules/Administrator/pages/DaftarPengguna.vue`. | Pertahankan kontrak path navigasi dan lengkapi/mapping pemilik fitur yang nyata. |
| `Frontend/src/modules/Administrator/pages/DaftarPengguna.vue` | Placeholder judul dan teks. | Belum ada CRUD frontend yang dapat dianggap selesai. |
| `Backend/src/administrator/user/user.controller.ts` | Controller `/user` sudah memakai JwtAdminAuthGuard. | Reuse endpoint existing bila cocok; guard sekarang baru autentikasi. |
| `Backend/src/administrator/user/user.service.ts` | CRUD masih placeholder string; lookup by username/id dipakai auth. | Implementasikan CRUD tanpa merusak lookup autentikasi. |
| `Backend/src/administrator/user/dto/` | CreateUserDto kosong, UpdateUserDto PartialType. | Tambahkan validasi dan whitelist field yang eksplisit. |
| `Backend/prisma/schema.prisma`, model `Admin` | Akun platform beserta password/MFA/security_version dan relasi transaksi. Belum ada role/grup. | Tambah model/relasi platform terpisah; jangan hapus akun beserta sejarahnya. |
| Model `GroupSekolah`, `UserSekolah` | Grup dan pengguna terikat tenant sekolah. | Bukan tempat menyimpan grup platform. Jangan reuse tabel tenant untuk otorisasi platform. |
| `Frontend/src/modules/Sekolah/Grup/` | Contoh tree akses dan form grup sekolah. | Pelajari UX; jangan salin layanan/model/otorisasinya tanpa pemeriksaan. |
| `Frontend/src/components/Table/BaseTable.vue` | Tabel bersama dengan pagination, search, slot cell dan actions. | Reuse untuk kedua halaman. |
| `Frontend/src/components/Modal/Form.vue` | Modal form dasar: dialog, form submit, footer, focus/keyboard handling. | Import sebagai `BaseModal`; file bernama BaseModal.vue belum ditemukan saat planning. |
| `Frontend/src/components/Modal/SchoolForm.vue` | Wrapper Form.vue dengan tema sekolah. | Jangan pakai wrapper tenant sekolah untuk fitur platform. |
| `Backend/src/administrator/common/strategies/jwt.strategy.ts` | Validate membaca akun dari DB, memeriksa security_version dan MFA. | Tempat memasok identitas server yang sah, bukan mempercayai role dari browser. |
| `Backend/src/administrator/common/guards/jwt-auth.guard.ts` | Hanya `AuthGuard('jwt-admin')`. | Perlu penegakan policy akses selain login. |
| `Backend/src/administrator/administrator.service.ts` | Menyusun semua navigasi admin tanpa parameter identitas. | Ubah agar respons bergantung hak akses pemanggil. |
| `Backend/src/administrator/auth/` | Login, refresh, sesi, MFA sudah berjalan. | Pertahankan issuer/audience/type token, MFA, dan mekanisme pencabutan sesi. |
| `Backend/src/update_profile/`, `Frontend/src/stores/authStore.ts` | Profil akun sendiri dan identitas frontend. | Perlu data kewenangan publik yang aman dan kompatibel dengan pengguna sekolah. |
| `Backend/src/common/audit/` | Infrastruktur audit existing. | Reuse untuk perubahan akun/grup tanpa menyimpan secret. |
| `Backend/scripts/sync-production-navigation.ts` | Sinkronisasi navigasi terarah existing. | Pelajari dry-run dan kontraknya; jangan menjalankan full seed produksi. |

## 5. Model data usulan setelah keputusan bagian 2 disetujui

Gunakan model platform tersendiri dengan nama mengikuti konvensi Prisma repository. Nama kerja berikut harus dipakai konsisten pada implementasi/tes:

### AdminGroup

- `id`: integer autoincrement.
- `name`: wajib, trim, panjang 1–100.
- `normalized_name`: wajib unik, hasil trim + lowercase untuk mencegah grup duplikat berbeda kapitalisasi. Isi hanya oleh server.
- `description`: nullable, maksimal 500 karakter.
- `allowed_tab_paths`: PostgreSQL `String[]`, default array kosong. Gunakan path stabil, bukan urutan/ID hardcode.
- `created_at`, `updated_at`.
- Relasi ke Admin. Tidak ada sekolah_id pada grup platform.

### Perluasan Admin

- `system_role`: enum `ADMINISTRATOR | GROUP_USER` setelah keputusan final.
- `group_id`: nullable FK ke AdminGroup, `onDelete: Restrict`, index.
- `is_active`: boolean, default true untuk mempertahankan status akun lama saat backfill yang disetujui.
- Constraint: ADMINISTRATOR tidak memakai group_id; GROUP_USER wajib memiliki group_id. Tegakkan di DTO/service dan constraint SQL migration bila Prisma belum dapat mengekspresikannya.
- Akun GROUP_USER yang dinonaktifkan tetap menyimpan referensi grup sampai dipindahkan bila diperlukan; pengecekan hapus grup menghitung semua referensi, bukan hanya anggota aktif.
- Jangan mengubah atau menghapus field password, MFA, security_version, dan relasi transaksi existing.

Constraint DB/FK/unique adalah perlindungan utama terhadap request bersamaan. Pemeriksaan aplikasi saja tidak cukup untuk duplikat nama atau hapus grup yang sedang dipakai.

Hak akses awal per tab:

- `allowed_tab_paths: []` berarti akun dapat login/profil/logout tetapi tidak mendapat fitur bisnis. Tampilkan halaman “Belum ada akses” tanpa memilih dashboard bisnis otomatis.
- Tidak ada nilai `*`, akses otomatis seluruh menu, atau pewarisan semua tab baru di masa depan.
- Parent menu/submenu diturunkan dari tab yang lolos; bukan izin terpisah yang dapat melewati larangan Sistem.
- Path tidak dikenal, placeholder yang belum didukung backend, tab Sistem, serta tab yang tidak aman didelegasikan tidak boleh masuk grant baru. Tolak payload invalid dengan 400; jangan diam-diam memberikan akses lebih luas.
- Ketika tab dihapus dari katalog, grant lama tidak boleh menjadi wildcard atau memetakan ke tab lain. Effective access selalu diiriskan dengan katalog valid terbaru.

## 6. Kontrak keamanan dan katalog akses

### Satu policy backend sebagai sumber keputusan

Buat pemilik policy yang kecil di `administrator/common` (misalnya service policy dan decorator metadata endpoint). Policy dipakai oleh guard, pembentuk navigasi, dan validator grant. Jangan membuat tiga daftar pengecualian Sistem yang dapat berbeda.

Katalog disusun dari navigasi platform existing dengan identitas path dan pemetaan endpoint yang eksplisit. Larangan Sistem meliputi submenu `sistem` serta seluruh tab yang benar-benar terhubung kepadanya, termasuk `pengguna` dan `grup_pengguna`, meskipun salah satunya juga direferensikan di tempat lain.

Pemetaan endpoint harus membedakan:

1. **Khusus administrator:** CRUD pengguna/grup, katalog pengaturan grant, dan operasi pengelolaan kewenangan.
2. **Sesi sendiri:** profil sendiri, penggantian password sendiri, MFA, logout/refresh, navigasi terfilter. GROUP_USER tetap dapat memakai alur ini dengan aturan existing; bukan akses ke profil akun lain.
3. **Fitur terdelegasi:** memerlukan minimal satu tab yang dipetakan secara eksplisit pada endpoint tersebut, setelah memenuhi guard bisnis/MFA existing.

Endpoint bisnis tanpa mapping tidak boleh otomatis terbuka untuk GROUP_USER. Perlakukan sebagai khusus administrator sampai diklasifikasikan. ADMINISTRATOR tetap melewati pemeriksaan grant grup, tetapi tetap tunduk pada guard autentikasi/MFA dan invariant bisnis existing.

Inventaris harus mencakup controller `/user`, `/administrator/*`, endpoint profil, media/upload/proof/download, polling/status build, dan endpoint platform di luar folder administrator. Jangan mengandalkan prefix URL sebagai satu-satunya penentu policy. Untuk endpoint pendukung yang dipakai beberapa fitur, daftar tab yang berhak harus eksplisit.

Terapkan policy pada lapisan guard yang sudah dilalui endpoint platform; bila memperluas JwtAdminAuthGuard setelah autentikasi, audit penggunaan guard di luar administrator agar profil/MFA tidak terkunci. Jangan membuat ketergantungan melingkar AuthModule ↔ UserModule ↔ policy. Policy yang hanya membutuhkan Prisma/common dapat dimiliki modul bersama yang tidak mengimpor auth/user.

### Identitas dan perubahan izin

- Role/grup/status efektif diambil dari DB; jangan menerima role, actorId, allowed paths, is_active, atau security_version dari payload browser sebagai identitas pemanggil.
- Akun nonaktif ditolak pada login, challenge MFA completion, access token validation, serta refresh. Periksa semua jalur; menolak login saja tidak mencabut sesi lama.
- Password akun biasa berubah, akun dipindah grup, atau akun dinonaktifkan: naikkan security_version secara atomik supaya token/challenge lama tidak tetap berlaku.
- Grant grup dibaca efektif pada request baru melalui policy server. Pencabutan grant berlaku mulai request berikutnya tanpa menunggu token kedaluwarsa; jangan bergantung pada daftar izin yang dibekukan dalam JWT.
- Identitas publik hanya memuat field aman seperti id/fullname/username/systemRole/group/isActive/effectiveTabPaths. Jangan membocorkan hash password, secret TOTP, recovery code, lockout detail, atau token.
- Jangan mengurangi persyaratan MFA pada pembayaran, build, profil, atau endpoint sensitif lain yang sudah ada. Grant tab bukan pengganti verifikasi sensitif tersebut.

## 7. Kontrak API yang dituju

Reuse envelope respons existing dari TransformInterceptor; baca perilakunya sebelum menentukan parsing client. Jangan membungkus `data` dua kali.

| Method/path kerja | Kewenangan | Perilaku |
| --- | --- | --- |
| `GET /administrator/user-groups` | ADMINISTRATOR | search, page, limit; `{ list, total, page, limit }`. |
| `GET /administrator/user-groups/access-options` | ADMINISTRATOR | Pohon menu/submenu/tab yang boleh didelegasikan; Sistem tidak ada. |
| `GET /administrator/user-groups/:id` | ADMINISTRATOR | Detail grup dan grant validnya. Daftarkan route access-options sebelum :id. |
| `POST /administrator/user-groups` | ADMINISTRATOR | Validasi nama/deskripsi/tab paths; buat grup. |
| `PATCH /administrator/user-groups/:id` | ADMINISTRATOR | Ubah nama/deskripsi/grant; audit perubahan. |
| `DELETE /administrator/user-groups/:id` | ADMINISTRATOR | 409 bila masih dirujuk akun; 404 jika tidak ada. |
| `GET /user` | ADMINISTRATOR | Lengkapi controller existing; list aman, search/page/limit, filter status bila diperlukan. |
| `GET /user/:id` | ADMINISTRATOR | Detail akun aman, tanpa secret. |
| `POST /user` | ADMINISTRATOR | Buat GROUP_USER dengan grup valid dan password hash. Tidak menerima promosi role. |
| `PATCH /user/:id` | ADMINISTRATOR | Ubah akun biasa; validasi field; password opsional; pindah grup. |
| `DELETE /user/:id` | ADMINISTRATOR | Nonaktifkan akun biasa, cabut sesi; bukan hard delete. |
| `GET /administrator` | Sesi platform valid | Navigasi berdasarkan identitas dan grant terbaru. |
| Profil/login/refresh existing | Sesuai alur existing | Tambahkan metadata kewenangan aman dan pemeriksaan status; tetap kompatibel. |

Nomor ID harus positive integer, bukan konversi `+id` tanpa validasi. Pagination: default page 1, limit 10, maksimum limit 100; search trim dengan panjang dibatasi. Username trim dan mengikuti aturan kompatibel login existing; hash memakai bcrypt dan cost existing yang dipakai repository. Batasi password maksimal 72 byte UTF-8 agar tidak terpotong bcrypt; gunakan kebijakan minimum existing, dan bila belum ada tetapkan minimum 12 karakter untuk akun baru. Jangan trim password.

Gunakan 401 untuk sesi tidak sah, 403 untuk kewenangan tidak cukup, 400 validasi, 404 record hilang, 409 konflik unik/FK. Terjemahkan error Prisma menjadi pesan yang jelas tanpa detail SQL/secret. Jangan mengandalkan whitelist global yang membuang field berbahaya secara diam-diam; endpoint mutasi akun/grup harus menolak field kewenangan yang tidak diizinkan melalui DTO/validasi yang sesuai.

## 8. Urutan implementasi terperinci

### Langkah 1 — Baseline dan keputusan final

1. Baca AGENTS.md yang berlaku dan `git status --short`; lindungi perubahan pengguna.
2. Selesaikan keputusan bagian 2. Catat daftar akun lama yang disetujui untuk tiap kewenangan; jangan mencantumkan secret.
3. Baca file pada bagian 4 dan uji baseline login/password/MFA/refresh/navigasi pada data uji.
4. Buat tabel inventaris setiap handler platform: controller/method/path, guard saat ini, klasifikasi administrator/sesi sendiri/grant tab, tab terkait, dan pembatasan sensitif existing.
5. Pastikan tab yang ditawarkan pada access-options benar-benar punya halaman dan policy endpoint. Placeholder tidak dijanjikan sebagai fitur berfungsi.
6. Periksa kontrak Form.vue (props/event) dan BaseTable sebelum membuat form/list.

Output: keputusan role final, inventaris endpoint lengkap, serta file terdampak. Jangan melanjutkan perubahan data sebelum pemetaan akun selesai.

### Langkah 2 — Schema dan migrasi aman

1. Tambahkan AdminGroup dan field Admin secara additive. Susun migrasi SQL bertahap agar akun existing tidak langsung mendapat role salah.
2. Buat backfill terarah berdasarkan identitas yang disetujui. Mode dry-run harus menunjukkan jumlah dan akun sasaran tanpa password/secret.
3. Pastikan sekurangnya satu administrator aktif hasil backfill dan semua GROUP_USER punya grup valid sebelum menerapkan constraint final.
4. Jalankan seluruh migrasi pada database pengujian berisi contoh akun lama, MFA, serta referensi pembayaran/build. Buktikan data lama tetap utuh.
5. Jangan memakai `prisma migrate reset`, full seed, atau `db push` pada database berisi data pengguna sebagai pengganti migrasi.
6. Generate Prisma client; perbaiki typing yang terpengaruh termasuk mock auth/profile. Jangan menonaktifkan type checking.

Output: schema, migration, dan proses backfill yang dapat ditinjau; bukan eksekusi produksi otomatis.

### Langkah 3 — Policy, auth, dan pembatasan API

1. Implementasikan pemilik policy bagian 6 dengan tes terlebih dahulu untuk admin, anggota grup, grup kosong, serta akun nonaktif.
2. Perluas lookup identitas tanpa mengubah kebutuhan internal auth terhadap hash password. Pisahkan pemilihan field publik CRUD dari lookup internal login.
3. Terapkan status/role/group efektif pada strategy dan jalur login/MFA/refresh. Pertahankan issuer/audience/type/version/MFA checks.
4. Terapkan guard sesuai inventaris endpoint, termasuk alias dan endpoint pendukung. Semua handler tanpa grant eksplisit ditolak bagi GROUP_USER.
5. Sesuaikan profil publik/auth identity agar frontend mengetahui jenis akun dan akses efektif tanpa secret.
6. Uji pemanggilan langsung API dengan token GROUP_USER, termasuk payload yang mencoba mengubah role dan memasukkan tab Sistem.

Output: akun terbatas aman dipakai sebelum UI diaktifkan. Jangan merilis frontend grup sementara API lama masih mengizinkan seluruh akun platform.

### Langkah 4 — CRUD grup dan pengguna

1. Buat modul grup platform di bawah administrator dan daftarkan di AdministratorModule. Gunakan PrismaService dan policy yang sama.
2. Lengkapi DTO create/update grup, validasi katalog tab, keunikan normalized_name, search, list/count, serta FK conflict handling.
3. Lengkapi UserService CRUD dan DTO existing. Jangan mengubah `findOneByUsername` / `findOneById` menjadi respons publik yang menghilangkan field yang dibutuhkan auth.
4. Gunakan transaksi untuk perubahan data dan security_version terkait. FK Restrict menjamin grup tidak terhapus di tengah assignment akun baru.
5. Tolak mutasi administratif lewat CRUD biasa terhadap akun ADMINISTRATOR dan akun sendiri; jangan membuka jalur promosi role tersembunyi.
6. Tambahkan audit create/update/delete grup dan create/update/deactivate akun. Catat actor/target dan perubahan akses yang aman; password/secret tidak boleh masuk metadata atau log request mentah.
7. Pastikan layanan audit mematuhi mekanisme redaksi dan kegagalan transaksi existing; tes bahwa tindakan gagal tidak dicatat sebagai berhasil.

Output: API nyata dengan validasi, bukan placeholder string, dan relasi grup konsisten.

### Langkah 5 — Navigasi dan seed

1. Tambah tab `grup_pengguna` dengan ikon yang benar-benar tersedia di resolver Tabler, misalnya `users-group`.
2. Ubah tab_paths Sistem menjadi `['grup_pengguna', 'pengguna']`; pertahankan menu/submenu/ID existing serta tab lainnya.
3. Update kontrak/tes seed dan script sinkronisasi terarah bila ada daftar expected paths yang perlu mengikuti perubahan.
4. Ubah AdministratorController agar meneruskan identitas terautentikasi; AdministratorService membangun navigasi terfilter memakai policy server.
5. ADMINISTRATOR tetap mendapat navigasi penuh existing. GROUP_USER hanya menerima tab yang efektif; buang submenu/menu tanpa anak atau direct tab yang diizinkan.
6. Sistem selalu dibuang untuk GROUP_USER walaupun payload/DB grant berisi path terlarang. Jangan menghapus Sistem dari katalog navigasi administrator secara global.
7. Sesuai keputusan pengguna berikutnya, tab `role_permission` dan submenu `konfigurasi` dihapus melalui planning `hapus-tab-role-permission-dan-submenu-konfigurasi-administrator.md`. Jangan membuat ulang keduanya saat menjalankan seed fitur ini. Halaman pengaturan grant dimiliki Grup Pengguna; pertahankan navigasi lain.

Output: satu submenu Sistem dengan dua tab, dan navigasi per akun yang konsisten dengan API.

### Langkah 6 — Halaman Grup Pengguna dan BaseModal

1. Buat pemilik fitur `Frontend/src/modules/Administrator/GrupPengguna/GrupPengguna.vue`, komponen `components/GrupPenggunaFormModal.vue`, dan service `Frontend/src/service/administrator/userGroups.ts`.
2. Import tabel dari `@/components/Table/BaseTable.vue`.
3. Import modal dasar sebagai `import BaseModal from '@/components/Modal/Form.vue'`. Jangan membuat modal overlay/Teleport sendiri dan jangan membuat salinan BaseModal.vue. Istilah BaseModal pada permintaan pengguna dipenuhi melalui komponen dasar existing ini.
4. Form.vue sudah memiliki elemen form. Taruh field pada default slot, jangan membuat nested form. Bind props `show`, `title`, `loading`, `submitLabel` dan event sesuai source aktual.
5. Implementasikan list/search/page-change server-side; reset page ke 1 saat search. Bind pagination currentPage/totalPages/totalRow/perPage sesuai kontrak BaseTable. Jangan slice ulang data API.
6. Form tambah memulai state kosong; form edit memuat record dipilih. Reset errors dan state saat buka ulang. Gunakan ID stabil sebagai row key.
7. Load access-options dari API khusus; render checkbox dengan label, parent indeterminate, dan Select all hanya untuk tab yang benar-benar didelegasikan. Parent tanpa anak valid tidak ditampilkan.
8. Simpan hanya array path leaf tab. Preview pilihan/jumlah akses tidak boleh menghitung parent sebagai grant tambahan.
9. Simpan sukses menutup modal dan refresh list; gagal mempertahankan form dan menampilkan error yang bisa dibaca. Cegah submit ganda dan gunakan loading modal existing.
10. Hapus melalui konfirmasi bersama existing. Konflik grup dipakai menampilkan pesan memindahkan pengguna, tanpa menghapus anggota atau menampilkan sukses palsu.

Output: CRUD grup dengan BaseTable/BaseModal dan daftar akses yang tidak memuat Sistem.

### Langkah 7 — Lengkapi halaman Pengguna

1. Lengkapi pemilik existing atau pindahkan ke folder fitur `Administrator/Pengguna/` sambil memperbarui registry `pengguna`. Jangan meninggalkan dua halaman aktif untuk path sama.
2. Buat service platform users memakai `/user` existing dan parsing envelope yang telah diverifikasi.
3. Gunakan BaseTable dengan kolom bagian 3, pencarian/pagination server-side, loading/empty/error/retry.
4. Buat `PenggunaFormModal.vue` memakai import BaseModal yang sama dari Form.vue.
5. Pilihan grup berasal dari API, bukan daftar hardcode. Bila belum ada grup, jelaskan bahwa grup harus dibuat terlebih dahulu dan cegah submit akun biasa tanpa grup.
6. Password input kosong saat edit, tidak pernah diisi hash/password dari server. Kirim field password hanya bila diubah.
7. Jenis akun tidak menjadi select bebas dalam form biasa; payload create selalu untuk GROUP_USER, server tetap memvalidasi.
8. Tampilkan administrator existing tanpa tombol mutasi yang dilarang. Tampilan disabled bukan pengganti penolakan server.
9. Hapus akun biasa menampilkan konfirmasi penonaktifan, lalu refresh daftar. Tidak menyediakan aktivasi ulang atau promosi admin sebagai fitur tambahan tanpa permintaan.
10. Perbarui daftar opsi grup/jumlah anggota setelah perubahan yang relevan tanpa membuat cache izin yang stale.

Output: halaman Pengguna berfungsi dan setiap akun biasa terhubung satu grup.

### Langkah 8 — Integrasi frontend dan sesi

1. Tambahkan metadata kewenangan aman pada tipe auth frontend dengan kompatibilitas profil sekolah existing.
2. GROUP_USER tidak boleh merender komponen Sistem melalui manipulasi activeTabPath atau tab store lama; tampilkan akses ditolak bila state tidak sesuai identitas terbaru.
3. Inisialisasi tab dari navigasi yang sudah terfilter. Jika tidak ada tab yang diizinkan, tampilkan “Belum ada akses”; jangan fallback otomatis ke dashboard/ringkasan.
4. Saat profil/navigasi diperbarui, keluarkan tab yang tidak lagi diizinkan dari store. Respons 403 menampilkan penolakan dan memicu pembaruan identitas/navigasi yang diperlukan; jangan loop request tanpa batas.
5. 401 setelah security_version berubah mengikuti alur logout/login existing. Jangan menampilkan data akun sebelumnya saat akun berganti.
6. Uji akun ADMINISTRATOR dan GROUP_USER di sesi terpisah; jangan memakai manipulasi localStorage sebagai bukti keamanan backend.

Output: tampilan, store, dan respons API memakai kewenangan yang sama.

## 9. Tes dan bukti minimum

### Backend

- Policy: admin penuh, grup kosong, tab diberikan/ditolak, Sistem selalu ditolak bagi GROUP_USER, path tidak dikenal tidak memberi izin, parent tidak memberi wildcard.
- HTTP integration dengan aplikasi/guard nyata: GET/POST/PATCH/DELETE pengguna dan grup ditolak bagi GROUP_USER; token sekolah/pegawai ditolak pada API platform; tanpa sesi 401.
- Setidaknya satu endpoint bisnis yang diberikan dan satu yang ditolak beserta mutasi/endpoint pendukungnya; audit seluruh inventaris untuk memastikan tidak ada handler tanpa klasifikasi yang terbuka.
- Katalog dan navigation filtering: Sistem tidak ada untuk anggota; admin tetap melihatnya; subtree kosong dibuang; path stale tidak memberi izin.
- CRUD: validasi, duplicate group/username, ID invalid, group tidak ada, forbidden payload role/access, hash tidak pernah keluar, password kosong edit tidak mengubah hash.
- Concurrency dengan DB pengujian nyata: hapus grup bersamaan assignment pengguna tidak menghasilkan orphan; normalized group name tetap unik.
- Sesi: nonaktif/pindah grup/ganti password mencabut token lama; login/MFA completion/refresh tidak dapat menghidupkan akun nonaktif; pencabutan grant grup berlaku request berikutnya.
- Migrasi: data akun/MFA/transaksi lama utuh dan pemetaan admin mengikuti daftar yang disetujui; tidak ada promosi otomatis dari ID/username.
- Audit: actor/target benar dan password/MFA secret tidak masuk respons maupun metadata.
- Jalankan regresi auth, MFA, profile, pembayaran sensitif, serta seed navigation yang terpengaruh. Jangan hanya mengganti assertion agar tes lama lewat ketika makna akses berubah.

### Frontend

- Grup/Pengguna mount BaseTable dan Form.vue asli untuk membuktikan integrasi event/modal/pagination. Mock service, bukan seluruh komponen dasar.
- Tambah/edit/grup selection, reset form saat buka ulang, error validasi/server, submit ganda, loading/empty/retry, dan konfirmasi hapus konflik/sukses.
- Pohon akses tidak memiliki Sistem/tab anak; select-all tidak menyelipkan path terlarang; parent indeterminate dan label checkbox bekerja.
- Pengguna edit tidak mengirim password kosong; username/role/grup aman; admin row tidak menawarkan aksi yang dilarang.
- Navigasi dan registry baru, tab lama pengguna tetap berfungsi, akun tanpa akses tidak mendapat dashboard, tab tersisa dibersihkan setelah akses dicabut.
- Profil dashboard sekolah yang memakai store/shared modal tetap kompatibel.

### Browser

- Dua tab ada dalam satu submenu Sistem dan hanya terlihat untuk administrator.
- Form benar-benar berada dalam modal dasar, mendukung fokus keyboard, Escape/close sesuai kontrak, loading submit, layar sempit, serta light/dark sesuai dukungan komponen existing.
- BaseTable konsisten dengan halaman lain; tidak ada pagination/search/tombol CRUD ganda.
- Uji lifecycle: admin membuat grup → memilih akses fitur A → membuat akun anggota → anggota login melihat A tanpa Sistem → API fitur B dan Sistem ditolak → admin mencabut A → request anggota berikutnya ditolak.
- Gunakan data uji; jangan membuat/mengubah akun produksi untuk membuktikan alur.

## 10. Perintah verifikasi dan cara menjalankannya

Gunakan runner repository, tanpa dependency baru. Jalankan perintah satu per satu pada folder yang ditentukan; simpan exit code/ringkasan. Nama tes baru disesuaikan dengan file implementasi final, bukan dianggap sudah ada.

Di `D:\PROJECT\Selanga\Backend`:

```powershell
npx.cmd prisma validate
npx.cmd prisma generate
npm.cmd run test -- --runInBand --testPathPatterns="administrator/(user|user-groups|common|auth)|update_profile"
npx.cmd jest --config test/jest-seeds.json --runInBand
npm.cmd run build
```

Tes integration PostgreSQL harus memakai database disposable yang terisolasi. Periksa konfigurasi runner integration repository sebelum membuat runner baru. Jangan mengarahkan migration/concurrency tests ke DATABASE_URL produksi. Jika suite seed/integration memerlukan konfigurasi lingkungan tambahan, dokumentasikan nama variabel dan langkah tanpa nilainya yang rahasia.

Di `D:\PROJECT\Selanga\Frontend`:

```powershell
npm.cmd run test -- src/modules/Administrator/GrupPengguna src/modules/Administrator/Pengguna src/components/Table/__tests__ src/components/Modal/__tests__ src/stores/__tests__ src/views/administrator/components/widgets/Content/__tests__
npm.cmd run type-check
npm.cmd run build
```

Jika halaman Pengguna dipertahankan di `pages/`, arahkan argumen tes ke lokasi tes sebenarnya dan catat perintah final. Jangan melaporkan suatu suite lulus bila runner tidak menemukan tes. Jalankan regresi bisnis yang disebut bagian 9 menggunakan path tes existing yang ditemukan saat inventaris.

Jangan menjalankan lint/format autofix seluruh repository. Kegagalan baseline/lingkungan harus disebut spesifik, bukan disembunyikan atau diatasi dengan menghapus tes.

## 11. Tahapan rilis, kompatibilitas, dan rollback

1. Finalisasi keputusan akun/role dan operasi grant sebelum rilis.
2. Siapkan backup DB dan bukti restore sesuai prosedur repository sebelum backfill pada lingkungan nyata. Jangan memasukkan dump/secret ke git.
3. Uji schema additive, backfill, constraint, backend policy, dan frontend pada staging dengan data representatif.
4. Jangan membuka akun GROUP_USER di versi backend lama yang hanya memeriksa JWT. Koordinasikan cutover; bila tidak dapat menjamin mixed version aman, gunakan jendela pemeliharaan terkontrol sampai seluruh backend memakai policy baru.
5. Sinkronisasi navigasi dilakukan dengan script terarah yang sudah diperiksa: dry-run dahulu, bandingkan perubahan hanya grup/tab Sistem, kemudian jalankan sesuai otorisasi rilis. Jangan full seed produksi.
6. Aktifkan UI setelah policy backend efektif. Verifikasi admin masih bisa login dan mengelola Sistem, anggota tidak dapat membypass, serta guard sensitif existing tetap bekerja.
7. Rollback frontend saja tidak membatalkan constraint/data. Jangan mengembalikan backend ke versi yang memberi semua akun akses penuh sementara GROUP_USER masih aktif.
8. Jika rollback backend perlu, hentikan login/cabut sesi akun terbatas terlebih dahulu dengan prosedur terarah yang ditinjau; pertahankan data grup untuk pemulihan. Jangan drop tabel/kolom atau menghapus akun/riwayat sebagai rollback cepat.
9. Kode rollback/backfill nyata harus mengikuti keputusan dan otorisasi rilis pengguna; dokumen planning ini tidak mengizinkan mutasi produksi.

## 12. Acceptance criteria

- [ ] Definisi administrator, mapping akun lama, dan granularitas grant sudah dikonfirmasi dan tertulis.
- [ ] Pengaturan → Sistem memiliki Grup Pengguna dan Pengguna tanpa duplikasi tab/menu.
- [ ] Kedua halaman memakai BaseTable; form memakai Form.vue sebagai BaseModal tanpa overlay/form duplikat.
- [ ] CRUD grup dan akun biasa nyata berfungsi; akun memiliki satu grup dan izin berasal dari grup.
- [ ] Sistem dan seluruh tab anak tidak tampil dalam pilihan akses dan ditolak jika disisipkan lewat payload.
- [ ] Hanya administrator boleh memakai navigasi, komponen, dan API Sistem.
- [ ] API bisnis menerapkan grant server-side; inventaris endpoint termasuk helper/upload/download tidak memiliki jalur bypass.
- [ ] Grup masih dirujuk akun tidak dapat dihapus, termasuk dalam race condition.
- [ ] Akun biasa dihapus secara logis; riwayat transaksi/audit dan FK tetap utuh.
- [ ] Akun nonaktif/token lama ditolak pada semua jalur sesi; grant yang dicabut tidak menunggu JWT expired.
- [ ] Hash password, TOTP secret, recovery code, dan token tidak keluar melalui CRUD/list/audit.
- [ ] Login, MFA, profil sendiri, pembayaran/build sensitif, dan dashboard sekolah tetap memenuhi aturan existing.
- [ ] Akun tanpa akses mendapat keadaan kosong yang jelas, bukan akses dashboard otomatis.
- [ ] Tes, schema validation, build, type-check, migration/concurrency proof, serta browser diperiksa sesuai bagian 9–10 atau keterbatasannya dicatat jujur.
- [ ] Rilis dan rollback aman terhadap backend versi lama; tidak ada full seed/reset DB yang merusak data.

## 13. Batas cakupan dan laporan penyelesaian

Tidak termasuk perubahan grup sekolah, hak akses lintas tenant sekolah, multi-grup per akun, override izin per pengguna, permission engine generik, promosi administrator lewat UI biasa, aktivasi ulang akun, reset MFA pengguna lain, atau redesign seluruh modal aplikasi. Bila pengguna meminta salah satunya kemudian, revisi kontrak dan tes sebelum memperluas implementasi.

Laporan implementasi harus memuat keputusan final kewenangan, file/schema yang berubah, ringkasan endpoint policy, hasil tes/build/migrasi/browser, langkah rilis yang benar-benar dijalankan, dan kekurangan yang belum terbukti. Jangan menyatakan selesai hanya karena tab dan checkbox sudah terlihat sementara API masih terbuka.
