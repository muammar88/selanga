# Issue 028 — Implementasi CRUD Jenis Absensi Umum per Sekolah

## Status dan tujuan

`IMPLEMENTASI TERSEDIA — VERIFIKASI INTEGRASI BELUM SELESAI` — dibuat 21 November 2026; source tersedia, tetapi migrasi database dan smoke test browser belum dibuktikan.

Implementasikan halaman dan API **Jenis Absensi Umum** pada tenant sekolah. Admin sekolah dapat melihat, mencari, menambah, mengedit, mengaktifkan/menonaktifkan, dan menghapus jenis absensi milik sekolahnya. Gunakan tabel dan modal bersama yang sudah digunakan halaman lain.

Jenis absensi adalah **kategori kegiatan**, misalnya Upacara Senin, Apel Pagi, dan Salat Duha. Bukan status Hadir/Izin/Sakit/Alpa. Satu jenis nantinya dapat digunakan banyak jadwal. Issue ini menetapkan keputusan implementasi dari diskusi pengguna agar pelaksana dapat langsung bekerja.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Jangan menimpa perubahan pengguna.
2. **Langsung kerjakan semua pekerjaan dalam issue yang belum selesai.** Jika implementasi sudah sebagian tersedia, telusuri, gunakan kembali yang benar, dan tuntaskan sisanya. Jangan berhenti pada analisis, rencana, atau tawaran untuk melanjutkan.
3. **Jangan terlalu banyak bertanya.** Gunakan keputusan issue dan pola repository untuk pilihan rutin. Bertanya hanya jika ada keputusan keamanan, data, biaya, kontrak publik, atau tindakan sulit dibatalkan yang belum dapat dijawab dari konteks. Jika alat/database uji tidak tersedia, lanjutkan pekerjaan source dan pengujian yang dapat dilakukan, lalu laporkan hambatan secara konkret.
4. Telusuri alur menu → registry komponen → service frontend → guard → controller/service → Prisma sebelum mengedit. Tempatkan invariant pada layer yang bertanggung jawab. Jangan sekadar menyalin kelemahan halaman referensi.
5. **Build hanya SATU KALI TOTAL dan hanya di AKHIR:** jalankan `npm run build` di `Frontend` sesudah implementasi dan pemeriksaan non-build selesai. Backend dibuktikan dengan tes terarah dan `tsc --noEmit`, bukan build kedua. Pilihan ini sengaja membatasi total build sesuai permintaan pengguna; artefak produksi Backend tidak dibuktikan pada issue ini.
6. Jangan menjalankan build di tengah pekerjaan, `build-only`, `nest build`, watch build, Flutter build, rebuild Docker, atau push yang memicu CI. Prisma generate, validasi schema, tes terarah, dan typecheck tanpa emit boleh dilakukan sebelum build final.
7. Jika satu build final gagal, baca log, perbaiki penyebab dalam lingkup, dan verifikasi lewat tes/typecheck tanpa build ulang. Jangan melakukan build kedua tanpa instruksi baru pengguna. Laporkan bahwa build gagal dan artefak belum terbukti sesuai source final.
8. Jangan reset database, menggunakan `db push` sebagai pengganti migrasi, menjalankan seed penuh, atau memigrasikan produksi. Migrasi uji hanya pada database terisolasi yang diketahui aman. Jangan commit, push, atau deploy tanpa permintaan pengguna.
9. Jangan menambah dependency, framework permission, generic CRUD engine, atau fitur jadwal hanya demi issue ini. Gunakan komponen dan fasilitas yang sudah tersedia.
10. Update status/checklist berdasarkan bukti nyata. Sebelum mengakhiri, selesaikan semua sisa pekerjaan dalam lingkup yang masih dapat dikerjakan. Laporkan yang belum terbukti; jangan mengklaim selesai jika kriteria penting belum terpenuhi.

## Temuan awal dan referensi

Semua path relatif terhadap `D:\PROJECT\Selanga`. Temuan ini harus diperiksa lagi saat pelaksanaan karena source dapat berubah.

- `Backend/seeds/tab.seed.ts`: sudah ada tab `jenis_absensi_umum` dan `jadwal_absensi_umum`; deskripsinya masih merujuk Jalur PPDB.
- `Backend/seeds/submenu.seed.ts`: tab tersebut sudah berada pada menu Absensi → Absensi Siswa. Jangan menambah tab/submenu duplikat.
- `Backend/prisma/schema.prisma`: PostgreSQL; model tenant `Sekolah`; relasi tenant memakai `sekolah_id`. Saat issue disusun belum ada model Jenis Absensi Umum.
- `Frontend/src/views/sekolah/components/registry/tabComponents.ts`: tempat pemetaan path tab ke komponen. Periksa juga pemuatan tab dan mekanisme akses existing.
- `Frontend/src/modules/Sekolah/MataPelajaran/MataPelajaran.vue`: referensi layout, pencarian, pagination, aksi, notifikasi, dan konfirmasi hapus.
- `Frontend/src/modules/Sekolah/MataPelajaran/components/MataPelajaranFormModal.vue`: referensi penggunaan modal bersama. Jangan meniru perilaku menutup modal dalam `finally` ketika simpan gagal.
- `Frontend/src/components/Table/BaseTable.vue`, `Frontend/src/components/Modal/Form.vue`, `Confirmation.vue`, dan `Notification.vue`: komponen yang wajib digunakan kembali.
- `Frontend/src/composables/usePaginations`, `useConfirmation`, dan `useNotification`: ikuti API file aktual.
- `Frontend/src/service/sekolah/mata_pelajaran.ts` dan `Frontend/src/service/api_sekolah`: referensi client dan prefix tenant; jangan menggandakan prefix URL.
- `Backend/src/sekolah/mata_pelajaran/`: referensi struktur module/controller/service/DTO dan format respons, bukan sumber kebijakan keamanan otomatis.
- `Backend/src/sekolah/common/guards/jwt-auth.guard.ts`: tersedia `JwtSekolahAuthGuard`, `SekolahTenantGuard`, dan `SekolahAdminGuard`. Periksa strategy serta identitas sesi yang sebenarnya.
- `Backend/src/sekolah/sekolah.module.ts`, `Backend/src/prisma/`, konfigurasi tes, dan `package.json` masing-masing aplikasi.

## Batas pekerjaan dan keputusan tetap

1. Bangun master jenis absensi beserta halaman dan CRUD lengkap. Akses pengelolaan untuk **admin sekolah pada tenant sendiri**. Menu tersembunyi bukan pengganti otorisasi backend. Jangan memperluas hak akun pegawai atau mobile.
2. Jangan membuat Jadwal Absensi Umum, pencatatan kehadiran, laporan, QR, GPS, atau integrasi mobile pada issue ini.
3. Jam/tanggal pelaksanaan, peserta, kelas, lokasi, dan tahun ajaran bukan field master jenis absensi; nantinya menjadi tanggung jawab jadwal.
4. Jenis nonaktif tetap terlihat dan dapat diedit/diaktifkan kembali. Nonaktif bukan soft delete. Nama jenis nonaktif tetap tidak boleh diduplikasi dalam sekolah yang sama.
5. Mengedit master tidak mengubah catatan presensi existing. Jangan memigrasikan data `Presensi` atau `PresensiSiswa` ke model baru.
6. Jenis yang belum digunakan boleh dihapus permanen. Jika relasi jadwal sudah tersedia saat pelaksanaan, jenis yang sudah digunakan tidak boleh dihapus; arahkan pengguna menonaktifkan. Jika jadwal belum tersedia, jangan membuat tabel jadwal palsu, flag `is_used`, atau query ke model yang belum ada. Dokumentasikan kewajiban foreign key `Restrict` untuk integrasi jadwal berikutnya.

## Model data dan invariant

Tambahkan model Prisma `JenisAbsensiUmum` dan relasi balik di `Sekolah`, mengikuti konvensi nama repository.

| Field | Tipe | Aturan |
| --- | --- | --- |
| `id` | Int | Primary key, autoincrement. |
| `sekolah_id` | Int | Wajib; foreign key ke `Sekolah.id`, tanpa cascade delete yang menghapus master secara tidak sengaja. |
| `name` | String | Wajib; 1–100 karakter setelah normalisasi. Nama tampilan tetap mempertahankan kapitalisasi pengguna. |
| `description` | String nullable | Maksimal 1000 karakter; trim; kosong menjadi null. |
| `is_active` | Boolean | Wajib; default true ketika create tidak menyertakan nilainya. |
| `created_at` | DateTime | Default now. |
| `updated_at` | DateTime | Default now dan updatedAt. |

Aturan nama dan keunikan:

1. Normalisasi nama dengan trim dan ubah deret whitespace menjadi satu spasi. Contoh `  Upacara   Senin ` menjadi `Upacara Senin`. Tolak hasil kosong.
2. Nama dianggap sama tanpa membedakan huruf besar/kecil. `Upacara Senin` dan `UPACARA SENIN` tidak boleh ada bersama pada sekolah yang sama, termasuk saat request bersamaan.
3. Pilihan implementasi sederhana: field internal `name_normalized` berisi nama yang sudah dirapikan lalu `toLowerCase()`, dengan `@@unique([sekolah_id, name_normalized])`. Semua create/update wajib menurunkannya dari `name` pada backend; jangan menerima nilai ini dari klien. Tidak perlu ditampilkan dalam respons. Jika repository sudah punya pola ekuivalen yang aman terhadap konkurensi, gunakan pola tersebut dan jelaskan.
4. Sekolah berbeda boleh mempunyai nama sama. Saat edit, nama sendiri yang tidak berubah tidak dianggap duplikat.
5. Constraint database adalah perlindungan utama terhadap race. Pemeriksaan duplikat sebelum write saja tidak cukup. Petakan pelanggaran unique yang sesuai menjadi 409 dengan pesan jelas.
6. Buat migrasi additive yang dapat ditinjau, tanpa menghapus atau mengubah data model presensi existing. Gunakan index tenant yang diperlukan tanpa menggandakan index yang sudah dicakup unique composite. Jelaskan rollback tanpa menjalankan penghapusan data.

## Kontrak API

Base path: `/sekolah/:uuid/jenis-absensi-umum`, relatif terhadap prefix API aplikasi yang sudah berlaku.

| Method | Path lanjutan | Perilaku |
| --- | --- | --- |
| GET | `/` | Daftar tenant, pencarian, pagination; jenis aktif dan nonaktif ditampilkan. |
| GET | `/:id` | Detail satu jenis pada tenant sendiri. |
| POST | `/` | Tambah jenis. |
| PUT | `/:id` | Edit nama, deskripsi, dan status aktif. |
| DELETE | `/:id` | Hapus bila tidak digunakan oleh relasi yang sudah tersedia. |

Payload create: `{ name, description?, is_active? }`. PUT mengirim data form lengkap dengan `name`, `description` nullable, dan `is_active` boolean. Identitas tenant, ID, timestamps, dan nama normalisasi bukan input yang dapat dikendalikan klien.

- Daftar memakai `search`, `page` default 1, `limit` default 10. Validasi integer `page >= 1` dan `1 <= limit <= 100`; input pagination tidak valid menghasilkan 400. Batasi panjang search 100 karakter.
- Pencarian pada nama, case insensitive, dengan normalisasi spasi yang sama. Scope tenant diterapkan di query database dan count. Urutan stabil: `name asc`, lalu `id asc`.
- Respons daftar mengikuti pola halaman referensi: `{ data: { list: [...], total: number } }`; respons detail/create/update `{ data: item }`. Sesuaikan envelope global yang benar-benar berlaku agar tidak terjadi `data.data` tambahan. Gunakan satu representasi timestamp konsisten dengan konvensi frontend existing.
- Gunakan DTO dan type konkret pada backend serta frontend. Tolak field terlarang melalui validasi existing atau pastikan eksplisit tidak pernah digunakan pada write; jangan spread seluruh body ke Prisma.
- Urutan pemeriksaan: autentikasi → kecocokan UUID tenant dan hak admin → validasi input → operasi dengan scope tenant. Semua ID path harus integer positif.
- Tenant diperoleh dari identitas sesi yang diverifikasi terhadap UUID path. ID record sekolah lain menghasilkan 404 pada detail/edit/hapus dalam tenant yang sah, tanpa membocorkan isi atau keberadaan record tersebut.
- Status: 400 input salah, 401 tanpa sesi sah, 403 sesi tidak berhak/tenant URL berbeda, 404 record tidak ditemukan dalam scope, 409 nama duplikat atau masih digunakan. Jangan menangkap semua error lalu mengubahnya menjadi 500.
- Jika ada relasi jadwal, foreign key `Restrict` harus menjaga hapus terhadap request bersamaan; pemeriksaan jumlah penggunaan saja tidak cukup. Tangani error foreign key menjadi konflik yang ramah pengguna.

## Langkah implementasi berurutan

### 1. Audit dan cocokkan pola existing

1. Baca file referensi dan perubahan lokal; periksa apakah fitur sudah sebagian dibuat.
2. Telusuri registry tab sampai komponen, serta base URL API sampai identitas `request.user`.
3. Pastikan hak admin dan pembatasan tenant diterapkan memakai guard existing yang sesuai; jangan hanya mengandalkan UUID dari localStorage/path.
4. Periksa apakah model jadwal sudah ada. Terapkan aturan penggunaan hanya pada relasi nyata yang sudah tersedia.

Hasil: jalur integrasi dan kepemilikan data jelas, tanpa membuat komponen/menu/model duplikat.

### 2. Tambahkan model dan migrasi

1. Tambahkan model, relasi balik sekolah, constraint unik normalisasi, dan migrasi additive sesuai bagian model data.
2. Jalankan Prisma validate dan generate memakai konfigurasi proyek yang sebenarnya. Baca diff SQL migrasi sebelum menerapkannya.
3. Jika database uji aman tersedia, terapkan migrasi di sana dan buktikan foreign key serta unique composite. Jangan menyentuh produksi.
4. Jika database uji tidak tersedia, tetap siapkan migrasi dan tes service; nyatakan verifikasi SQL/runtime database belum dilakukan. Jangan mengklaim mock membuktikan constraint database.

Hasil: schema dan generated client mendukung CRUD tanpa merusak data existing.

### 3. Implementasikan backend

1. Buat area `Backend/src/sekolah/jenis_absensi_umum/` berisi module, controller, service, dan DTO mengikuti pola Nest proyek.
2. Daftarkan module di `SekolahModule`; gunakan Prisma dan provider auth melalui import/export yang sesuai, tanpa menggandakan instance auth service.
3. Implementasikan seluruh endpoint di atas. Pusatkan normalisasi nama di satu tempat dalam domain ini agar create/update konsisten.
4. Terapkan scope `sekolah_id` pada list, count, detail, update, dan delete. Pastikan operasi tulis benar-benar mengenai record pada scope yang sudah diverifikasi.
5. Tangani unique conflict dan, jika relevan, foreign key conflict secara spesifik. Jangan expose detail SQL, stack trace, atau data tenant lain.
6. Tambahkan tes terarah sebagaimana matriks pengujian. Ikuti pola dokumentasi API existing bila tersedia.

Hasil: API dapat digunakan halaman dan menolak akses lintas tenant maupun duplikasi konkuren.

### 4. Buat service dan halaman frontend

1. Tambahkan service `Frontend/src/service/sekolah/jenis_absensi_umum.ts` beserta type item/payload/response. Gunakan client `api_sekolah` existing.
2. Tambahkan halaman `Frontend/src/modules/Sekolah/JenisAbsensiUmum/JenisAbsensiUmum.vue` dan modal `components/JenisAbsensiUmumFormModal.vue`.
3. Gunakan `BaseTable.vue` dengan kolom Nama, Deskripsi, Status, Tanggal Diperbarui, dan Aksi. Tampilkan deskripsi kosong sebagai tanda pengganti, badge aktif/nonaktif, serta tombol edit dan hapus sesuai pola existing.
4. Gunakan pencarian dan pagination existing; search baru kembali ke halaman pertama. Tampilkan loading, kondisi kosong, dan kegagalan muat secara jelas. Setelah hapus item terakhir di halaman terakhir, pindah ke halaman valid dan muat ulang.
5. Gunakan modal `Form.vue` yang sama untuk tambah/edit. Isian: Nama wajib, Deskripsi opsional, dan Status Aktif default true untuk tambah. Gunakan komponen input/toggle existing yang cocok; label dan error harus dapat diakses keyboard/pembaca layar.
6. Reset form dan error saat tambah dibuka; isi data terpilih saat edit. Jangan biarkan respons lama menimpa record/modal yang sudah berganti jika memakai fetch detail asinkron.
7. Validasi dasar di frontend untuk kenyamanan pengguna; backend tetap sumber validasi utama. `is_active: false` harus terkirim sebagai false, bukan berubah ke true karena fallback truthy.
8. Saat simpan, tampilkan status submitting dan cegah submit ganda. Modal hanya ditutup setelah request berhasil. Jika gagal, pertahankan isian, tampilkan pesan server yang aman, dan izinkan retry.
9. Gunakan `Confirmation.vue` untuk hapus. Nama kegiatan adalah teks pengguna: render sebagai teks aman atau escape jika composable memakai HTML; jangan memasukkan nama mentah ke string HTML konfirmasi. Cegah klik hapus berulang saat request berjalan.
10. Setelah simpan/hapus berhasil, muat ulang tabel dan tampilkan notifikasi. Bedakan write berhasil tetapi refresh gagal agar pengguna tidak mengulangi create yang sebenarnya sudah tersimpan.

Hasil: CRUD lengkap dengan pola UI konsisten dan penanganan gagal yang tidak membuang isian.

### 5. Hubungkan menu yang sudah ada

1. Daftarkan `jenis_absensi_umum` pada `tabComponents.ts` menuju halaman baru memakai pola lazy loading existing.
2. Pastikan halaman terbuka melalui menu Absensi → Absensi Siswa → Jenis Absensi Umum, tanpa fallback halaman tidak ditemukan.
3. Perbaiki deskripsi seed tab Jenis Absensi Umum yang salah agar menjelaskan pengelolaan kategori kegiatan absensi sekolah.
4. Jangan menduplikasi tab atau mengubah izin seluruh pengguna untuk membuat menu muncul. Jika data existing memerlukan pembaruan, dokumentasikan langkah update terarah dan idempoten; jangan menjalankan seed penuh.

Hasil: navigasi existing menampilkan halaman yang benar tanpa perubahan struktur menu lain.

### 6. Uji perilaku sebelum build

Gunakan tes terarah yang membuktikan aturan, bukan snapshot atau tes yang hanya meniru implementasi. Jalankan tes yang relevan satu rangkaian; ulangi bagian gagal hanya setelah ada perbaikan terkait.

| Skenario | Hasil wajib |
| --- | --- |
| Admin sekolah A tambah/edit/hapus jenis sendiri | Berhasil; relasi tenant dan nilai form benar. |
| Nama kosong/whitespace, nama >100, deskripsi >1000, boolean/pagination/ID salah | 400; tidak ada write. |
| `Upacara Senin`, ` UPACARA   SENIN ` pada sekolah sama | Konflik 409 setelah normalisasi. |
| Edit dengan nama sendiri; edit menjadi nama record lain | Yang pertama berhasil, yang kedua konflik. |
| Nama sama di sekolah A dan B | Keduanya boleh ada. |
| Dua create bersamaan dengan nama ekuivalen | Hanya satu tersimpan; yang lain 409, bukan duplikat atau 500. Uji database bila tersedia. |
| Token A memakai UUID B; token tanpa hak admin; tanpa token | Ditolak sesuai kontrak; tidak ada write. |
| Token A pada URL A meminta ID record B | Detail/edit/hapus 404; data B tidak berubah. |
| Pencarian/count/pagination | Hanya tenant sendiri; total benar dan urutan stabil. |
| Create dengan status tidak dikirim; update ke false; aktifkan kembali | Default true; false tersimpan; aktivasi ulang berhasil. |
| Hapus jenis belum digunakan | Berhasil; daftar dan pagination disegarkan. |
| Hapus jenis sudah digunakan jika relasi jadwal tersedia | 409; jadwal/riwayat tetap utuh. Jika relasi belum ada, catat tidak berlaku saat ini. |
| Simpan gagal/409/jaringan putus | Modal tetap terbuka, isian terjaga, error jelas, submit dapat dicoba lagi. |
| Klik simpan/hapus berulang saat pending | Tidak mengirim write ganda dari UI. |
| Nama berisi karakter HTML | Ditampilkan sebagai teks; tidak dieksekusi di tabel/konfirmasi. |
| Menu, pencarian, modal, konfirmasi pada desktop dan layar sempit | Dapat digunakan dengan keyboard, tidak terpotong, komponen bersama digunakan. |

Minimal tes otomatis meliputi service/DTO, penjagaan identitas tenant/admin yang benar-benar diuji melalui guard/controller, normalisasi/konflik, dan perilaku modal saat simpan gagal memakai fasilitas tes yang sudah terpasang. Tambahkan uji database untuk constraint/race bila lingkungan aman tersedia. Mock service saja tidak membuktikan otorisasi HTTP atau constraint PostgreSQL.

Sebelum build, jalankan pemeriksaan tanpa emit dari direktori masing-masing:

- Backend: tes Jest terarah untuk modul/guard yang diubah; `npx tsc --noEmit --incremental false -p tsconfig.build.json`.
- Frontend: tes Vitest terarah; `npx vue-tsc --noEmit -p tsconfig.app.json`.
- Prisma: validasi schema dan hasil generate yang diperlukan. Jangan mencetak connection string atau secret.

Periksa script/config aktual lebih dahulu agar pemeriksaan tersebut tidak memicu build. Jika ada kegagalan existing yang tidak berkaitan, catat lokasi dan buktinya; jangan memperluas refactor atau menyatakan semua pemeriksaan lulus. Smoke test dapat memakai dev server existing tanpa production build tambahan.

### 7. Build final satu kali dan laporkan hasil

1. Pastikan semua edit, migrasi, tes, typecheck, dan pemeriksaan UI selesai sebelum tahap ini.
2. Dari `Frontend`, jalankan **`npm run build` tepat satu kali**. Jangan menjalankan build lain sebelum/sesudahnya pada pengerjaan issue ini.
3. Simpan hasil ringkas: exit code, error bila ada, dan warning material. Jika gagal, ikuti instruksi penanganan gagal di awal issue tanpa build kedua.
4. Tinjau diff akhir dan perubahan file agar tidak ada secret, generated output yang tidak semestinya, atau perubahan tidak terkait.
5. Update status/checklist issue. Laporkan perubahan, tes/typecheck, hasil satu build, status migrasi/database uji, dan hambatan yang tersisa. Sebutkan bahwa Backend belum menjalani production build karena batas satu build total.

## Kriteria penerimaan

- [x] Model dan migrasi additive tersedia; relasi sekolah serta unique tenant/nama normalisasi diterapkan.
- [ ] List, detail, create, update, aktivasi/nonaktivasi, dan delete terbukti end-to-end terhadap PostgreSQL.
- [x] Seluruh endpoint dilindungi autentikasi, kecocokan tenant, dan hak admin; akses record tenant lain ditolak.
- [ ] Nama ekuivalen terbukti tidak dapat digandakan oleh dua request bersamaan pada PostgreSQL terisolasi.
- [ ] Status nonaktif dan aktivasi ulang terbukti tersimpan end-to-end pada PostgreSQL.
- [x] Hapus mengikuti relasi nyata; tidak membuat model jadwal spekulatif atau menghapus riwayat.
- [x] Halaman terhubung ke tab existing dan menggunakan BaseTable, modal form, konfirmasi, serta notifikasi existing.
- [x] Form gagal tidak ditutup; submit ganda dicegah; nama pengguna tidak disisipkan sebagai HTML mentah.
- [ ] Pencarian, pagination, refresh setelah CRUD, loading, kosong, dan error diverifikasi melalui browser dengan data nyata.
- [ ] Tes integrasi PostgreSQL dan pemeriksaan UI browser dicatat dengan bukti.
- [x] Build Frontend dijalankan satu kali total di akhir; tidak ada build Backend/Mobile/Docker/CI tambahan.
- [ ] Semua kriteria penerimaan telah terverifikasi; status akhir tetap terbuka sampai migrasi dan uji integrasi/browser selesai.

## Catatan penyelesaian — diisi AI pelaksana

- Perubahan dan file utama:
  - `Backend/prisma/schema.prisma`, migrasi `20261121120000_add_jenis_absensi_umum`, dan relasi balik `Sekolah`.
  - `Backend/src/sekolah/jenis_absensi_umum/`: module, controller, service, DTO, normalisasi, pipe ID positif, entity, tes service, dan tes HTTP. Update memakai satu operasi atomik `update` dengan scope `id` dan `sekolah_id`, lalu mengembalikan record melalui `select`.
  - `Frontend/src/modules/Sekolah/JenisAbsensiUmum/`: halaman, modal, utilitas aman untuk konfirmasi, dan tes komponen.
  - `Frontend/src/service/sekolah/jenis_absensi_umum.ts` beserta tes transport/payload.
  - Registry `tabComponents.ts`, deskripsi seed tab, dan pembaruan metadata tab idempoten di migrasi.
- Tes dan typecheck:
  - Backend terarah: 2 suite, 37 tes lulus; mencakup DTO, normalisasi, scope tenant, default status, false status, P2002/P2003, auth 401, role 403, tenant URL 403, ID dan pagination 400.
  - Frontend terarah: 3 file, 7 tes lulus; mencakup service payload false, escape HTML, normalisasi, modal tetap terbuka saat gagal, isian tetap ada, retry tersedia, request ganda dicegah, dan emit sukses hanya setelah request selesai.
  - Backend `npx tsc --noEmit --incremental false -p tsconfig.build.json`: lulus.
  - Prisma `validate`: lulus; `generate`: lulus setelah dev server Backend dihentikan sementara dan dijalankan kembali.
  - Frontend `npx vue-tsc --noEmit -p tsconfig.app.json`: gagal karena error lama di file di luar modul ini, antara lain `BaseButton.vue`, `Logo.vue`, `sekolahStore.ts`, dan `DashboardView.vue`; tidak ada error yang menunjuk modul Jenis Absensi Umum.
  - Smoke route pada dev server Backend tanpa sesi mengembalikan HTTP 401, sesuai kontrak autentikasi.
- Migrasi dan bukti database uji:
  - SQL memakai unique composite `(sekolah_id, name_normalized)` sebagai perlindungan race dan FK sekolah `ON DELETE RESTRICT`.
  - P2002 dipetakan ke 409 dan P2003 disiapkan untuk relasi jadwal masa depan.
  - Tidak ada model jadwal spekulatif atau perubahan data presensi.
  - Migrasi belum diterapkan dan race constraint belum diuji runtime karena `DATABASE_URL_INTEGRATION` tidak tersedia dan Docker tidak berjalan; mock tidak diklaim sebagai bukti constraint PostgreSQL.
  - Rollback tabel baru hanya aman jika tabel masih kosong; jika sudah ada data, data harus diekspor/dipertahankan lebih dulu. Metadata tab dapat dikembalikan dengan `UPDATE` terarah, bukan seed penuh.
- Pemeriksaan UI:
  - Komponen SFC berhasil dikompilasi oleh Vitest dan build Frontend.
  - Layout responsif memakai `BaseTable`, grid form, breakpoint `sm`, dan overflow tabel existing.
  - Belum ada uji browser visual interaktif pada desktop/layar sempit karena fasilitas browser E2E tidak tersedia.
- Jumlah build pada implementasi issue ini: 1, yaitu build Frontend final.
- Hasil build final:
  - `npm run build` dari `Frontend` selesai dengan `✓ built in 32.87s`; artefak `dist/index.html` dan chunk `JenisAbsensiUmum` dihasilkan.
  - Wrapper PowerShell mengembalikan kode 1 karena warning native ditulis ke stderr; Vite sendiri mencetak build selesai. Warning material: dynamic/static import ikon, gambar `/images/pattern1.png` tidak resolve saat build, data Browserslist usang, dan chunk `DashboardView` >1000 kB.
  - Tidak ada build kedua, build Backend, Mobile, Docker, atau CI.
- Hambatan/pekerjaan tersisa:
  - Terapkan migrasi pada database terisolasi dan jalankan uji dua create paralel untuk membuktikan constraint PostgreSQL secara runtime.
  - Jalankan uji CRUD end-to-end terhadap PostgreSQL, termasuk edit bersamaan, status nonaktif, dan aktivasi ulang.
  - Lakukan smoke test/visual pada browser dengan sesi admin sekolah setelah migrasi diterapkan.
  - Tidak ada commit, push, atau deploy.
