# Issue 027 — Perbaiki Referensi Seed Menu dan Submenu Tanpa Index Array

## Status dan tujuan

`SELESAI` — dibuat 21 November 2026 dan diselesaikan 21 November 2026. Empat seed telah diubah untuk me-resolve tab berdasarkan path dan menu induk berdasarkan nama. Seed menu/submenu admin sekarang melakukan create/update idempoten secara berurutan pada data valid.

Ubah referensi tab pada empat seed Selanga agar mengikuti prinsip SantrenSmart: cari tab berdasarkan **path**, cari menu induk berdasarkan **name**, lalu simpan ID hasil pencarian. Hapus ketergantungan pada posisi array hasil `findMany()`. Pertahankan susunan dan isi menu Selanga, serta buat seed menu/submenu admin dapat dijalankan ulang tanpa menambah duplikat baru.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Pertahankan perubahan pengguna dan file yang tidak berhubungan.
2. **Langsung implementasikan seluruh langkah yang belum selesai.** Jika sebagian sudah dikerjakan, periksa hasilnya dan lanjutkan sisanya. Jangan berhenti setelah analisis, membuat rencana, atau menawarkan untuk melanjutkan.
3. **Jangan terlalu banyak bertanya.** Keputusan rutin sudah ditetapkan dalam issue ini. Bertanya hanya bila ada keputusan material mengenai keamanan, data pengguna, biaya, kontrak publik, atau tindakan sulit dibatalkan yang belum dijawab source dan issue. Jika database uji tidak tersedia, kerjakan source dan tes mock terlebih dahulu.
4. Telusuri relasi seed → database → pembacaan menu dan hak akses sebelum mengedit. Gunakan implementasi terkecil yang lengkap pada layer seed. Jangan memindahkan tanggung jawab pencarian referensi seed ke service API atau frontend.
5. **Build hanya SATU KALI TOTAL, hanya di AKHIR**, setelah implementasi, tes terarah, dan typecheck lulus. Build yang dimaksud adalah `npm run build` di direktori `Backend`. Jangan build Backend tiga kali, build Frontend/Mobile, rebuild Docker, atau memicu build CI untuk issue ini.
6. Sebelum build final, gunakan tes dan TypeScript `--noEmit`; jangan menjalankan `nest build`, watch build, atau build terselubung untuk preview. Jangan push yang memicu CI.
7. Jika satu build final gagal, diagnosis dan perbaiki penyebab dalam lingkup, lalu verifikasi dengan tes/typecheck. Jangan melakukan build kedua tanpa instruksi baru pengguna. Catat kegagalan dan jelaskan jika output build belum mewakili source final; jangan mengklaim build sukses.
8. Jangan menjalankan seluruh `prisma/seed.ts`, reset database, migrasi, atau seed pada produksi untuk membuktikan perubahan ini. Runner penuh juga menulis data lain di luar lingkup. Gunakan mock atau database uji terisolasi yang benar-benar diketahui aman.
9. Jangan commit, push, deploy, menghapus duplikat existing, mengubah primary key, atau memperluas fitur menu tanpa permintaan pengguna. Dependency baru dan migrasi schema tidak diperlukan untuk solusi dasar issue ini.
10. Tandai status dan checklist berdasarkan bukti nyata. Bila masih ada pekerjaan dalam lingkup yang dapat diselesaikan, langsung kerjakan sebelum mengakhiri. Laporkan hambatan konkret dan langkah yang belum terbukti bila ada.

## Sumber dan temuan awal

Root proyek: `D:\PROJECT\Selanga`. Semua path berikut relatif terhadap root, kecuali referensi SantrenSmart.

File implementasi utama:

- `Backend/seeds/menu.seed.ts`
- `Backend/seeds/menuAdmin.seed.ts`
- `Backend/seeds/subMenu.seed.ts`
- `Backend/seeds/subMenuAdmin.seed.ts`

Baca juga:

- `Backend/seeds/tab.seed.ts` dan `Backend/seeds/tabAdmin.seed.ts`: sumber path tab Selanga.
- `Backend/prisma/schema.prisma`: model `Menu`, `Submenu`, `Tab`, `MenuAdmin`, `SubMenuAdmin`, dan `TabAdmin`.
- `Backend/prisma/seed.ts`: caller dan urutan pemanggilan seed.
- `Backend/src/administrator/administrator.service.ts`: pembacaan tab menu/submenu admin.
- `Backend/src/sekolah/sekolah.service.ts` dan `Backend/src/sekolah/grup/grup.service.ts`: pembacaan tab sekolah dan hak akses.
- `Backend/package.json`, `Backend/tsconfig.json`, `Backend/tsconfig.build.json`, dan konfigurasi tes yang berlaku.

Referensi utama:

`D:\PROJECT\NODEJS\santrensmart\apps\Backend\prisma\seeds\submenu.seed.ts`

Referensi tambahan di folder SantrenSmart yang sama: `menu.seed.ts`, `menu-admin.seed.ts`, dan `submenu-admin.seed.ts`. Referensi hanya dibaca, jangan diedit. Jika tidak tersedia, kontrak dan tabel di issue ini cukup untuk melanjutkan.

Temuan yang sudah dikonfirmasi:

| Area | Masalah saat issue dibuat | Perbaikan yang dibutuhkan |
| --- | --- | --- |
| Empat seed sasaran | Tab dipilih dengan `tabs[0]`, `tabs[37]`, dan index lainnya; query tidak menjamin urutan | Resolve ID menggunakan path tab |
| Submenu admin | Menu induk memakai `menus[1]`, `menus[2]`, `menus[3]` | Resolve ID menggunakan nama menu |
| Menu/submenu sekolah | Sudah memakai pola cari existing lalu create/update | Pertahankan dan perbaiki resolver referensinya |
| Menu/submenu admin | Memakai `createMany({ skipDuplicates: true })` | Ganti dengan cari existing lalu create/update |
| Schema | Nama/path menu admin dan submenu admin tidak memiliki unique constraint untuk mencegah duplikasi bisnis | Jangan menganggap `skipDuplicates` membuat seed idempoten; jangan memakai Prisma `upsert` dengan field non-unique |
| Konsumen API | Membaca `tab` sebagai JSON berisi objek `{ id }`, lalu mencari tab berdasarkan ID | Pertahankan format penyimpanan dan kontrak API |
| Caller | Sudah memanggil tab admin → menu admin → submenu admin, dan tab → menu → submenu sekolah | Pertahankan urutan dan kompatibilitas export/import |

**Koreksi istilah:** SantrenSmart tidak menyimpan nama tab sebagai pengganti ID. Referensi tab dicari berdasarkan `path`; `name` dipakai untuk mencari menu induk. JSON yang disimpan tetap `[{ "id": ... }]`.

## Invariant dan keputusan implementasi

1. Pertahankan semua nama, ikon, path menu/submenu, susunan tab di setiap menu/submenu, dan relasi bisnis Selanga saat ini. Jangan menyalin daftar fitur pesantren SantrenSmart ke Selanga.
2. Menu tanpa tab langsung tetap menggunakan nilai existing `tab: ''`. Menu/submenu yang punya tab menyimpan JSON array objek `{ id: number }`, dalam urutan tabel di bawah. Jangan menyimpan path/name sebagai isi field `id`.
3. Primary key dan `created_at` record existing tidak berubah. Update memperbaiki referensi `tab` dan field yang memang dimiliki seed; `updated_at` boleh berubah. Hak akses yang mengacu ke ID menu/submenu/tab tetap dipertahankan.
4. Identitas menu untuk pencarian existing adalah `name`. Identitas submenu adalah pasangan `menu_id` dan `name`. Jangan memakai path saja untuk submenu: `Pengaturan Umum` dan `Daftar Grup` saat ini sama-sama memiliki path submenu `pengaturan_umum` dan tetap harus menjadi dua record berbeda.
5. Baca tab dengan minimal `id` dan `path`; baca menu induk dengan minimal `id` dan `name`. Buat resolver atau map lokal yang mudah dipahami. Helper bersama hanya jika benar-benar mengurangi duplikasi validasi; jangan membuat service/interface baru untuk empat seed sederhana.
6. Semua tab/menu induk yang didefinisikan issue ini wajib tersedia. Jika hilang, lempar error yang menyebut seed, path/nama yang hilang, serta seed prasyarat. Jangan menyaring ID hilang dengan `.filter(Boolean)` lalu menyimpan menu tidak lengkap. Jangan diam-diam `continue` untuk menu induk hilang atau `return` sukses ketika tidak ada tab.
7. Resolve dan validasi seluruh referensi yang diperlukan satu fungsi seed **sebelum write pertama fungsi tersebut**, sehingga kesalahan referensi di entri terakhir tidak meninggalkan sebagian hasil fungsi tertulis. Ini bukan jaminan atomisitas empat seed; jangan mengklaim transaksi lintas seed jika tidak diimplementasikan.
8. Path tab wajib mengarah ke satu tab. Jika database memiliki beberapa tab dengan path yang sama, gagal secara jelas sebelum write, tanpa memilih ID arbitrer atau menghapus tab. Hal yang sama berlaku jika ada lebih dari satu calon menu bernama sama atau submenu dengan pasangan identitas sama yang akan diubah. Validasi konflik pada identitas yang dipakai seed; jangan mengubah data di luar lingkup.
9. Tidak ada pruning/deleteMany atau penggabungan duplikat otomatis. ID duplikat lama mungkin masih dirujuk hak akses/data lain. Laporkan konflik agar dapat ditangani sebagai pekerjaan data terpisah; implementasi dan tes kasus database valid tetap diselesaikan.
10. Idempotensi yang ditargetkan adalah pemanggilan ulang **berurutan** pada data tanpa konflik: tidak menambah record baru dan memperbarui relasi yang salah pada record existing. Karena schema tidak memiliki unique constraint bisnis, jangan mengklaim aman untuk dua seed berjalan bersamaan. Jalankan runner secara berurutan seperti existing; perubahan constraint/concurrency bukan lingkup issue ini.

## Pemetaan lengkap yang harus dipakai

Angka index di tabel hanya dokumentasi untuk menerjemahkan source lama. **Implementasi final tidak boleh menggunakan index tersebut sebagai resolver.** Path tab mengacu ke `tab.seed.ts` atau `tabAdmin.seed.ts`, bukan path submenu.

### A. `menu.seed.ts` — tab sekolah

| Menu | Index lama → path tab, sesuai urutan |
| --- | --- |
| Dashboard | `0 → ringkasan`, `37 → pembayaran_spp` |

Menu `Absensi`, `Pegawai`, `Siswa`, `Publik`, `Laporan`, dan `Pengaturan` tetap tidak memiliki tab langsung.

### B. `menuAdmin.seed.ts` — tab admin pusat

| Menu | Index lama → path tab, sesuai urutan |
| --- | --- |
| Dashboard | `0 → ringkasan`, `1 → statistik_sekolah` |

Menu `Manajemen Sekolah`, `Manajemen Keuangan`, dan `Pengaturan` tetap tidak memiliki tab langsung. Pertahankan path menu existing, termasuk `#` pada ketiganya.

### C. `subMenu.seed.ts` — tab sekolah

| Menu induk | Submenu | Index lama → path tab, sesuai urutan |
| --- | --- | --- |
| Absensi | Absensi Pegawai | `1 → riwayat_absensi_pegawai`, `9 → riwayat_izin_pegawai`, `10 → daftar_hari_libur`, `36 → daftar_hari_libur_tahunan`, `11 → waktu_kerja` |
| Absensi | Absensi Siswa | `2 → riwayat_absensi_siswa` |
| Pegawai | Daftar Pegawai | `3 → daftar_pegawai` |
| Siswa | Daftar Siswa | `4 → daftar_siswa`, `14 → jadwal_mata_pelajaran`, `24 → daftar_kelas`, `35 → orang_tua_wali`, `38 → tahun_ajaran` |
| Siswa | Ruangan & Jurusan | `12 → daftar_ruangan`, `23 → daftar_jurusan` |
| Siswa | Mata Pelajaran | `13 → daftar_mata_pelajaran` |
| Siswa | SPP | `26 → riwayat_pembayaran_spp`, `28 → siswa_belum_bayar_spp`, `27 → ringkasan_pembayaran_spp`, `29 → biaya_spp` |
| Publik | Berita & Pengumuman | `41 → hero_settings`, `39 → daftar_pengumuman`, `5 → daftar_berita`, `30 → gallery`, `31 → agenda_kegiatan_sekolah`, `40 → daftar_prestasi` |
| Publik | Profil Sekolah | `43 → visi_misi_tujuan`, `44 → struktur_organisasi`, `42 → ekstrakulikuler` |
| Publik | PPDB | `19 → ppdb`, `45 → jalur_ppdb`, `20 → pendaftar_ppdb`, `22 → pendaftar_ppdb_lulus`, `21 → laporan_ppdb` |
| Laporan | Laporan Umum | `6 → laporan_umum` |
| Laporan | Laporan Absensi | `7 → laporan_absensi` |
| Pengaturan | Pengaturan Umum | `8 → pengaturan` |
| Pengaturan | Daftar Grup | `15 → daftar_grup` |
| Pengaturan | Daftar Pengguna | `16 → daftar_pengguna` |
| Pengaturan | Sistem Log | `17 → sistem_log` |
| Pengaturan | Telegram | `32 → pesan_telegram`, `33 → settings_telegram` |
| Pengaturan | API & Langganan | `18 → api`, `25 → riwayat_berlangganan` |

Pertahankan ejaan path `ekstrakulikuler` yang ada di sumber. Tab `riwayat_izin_absen_siswa` (index lama 34) memang tidak dipakai empat seed saat ini; jangan menambahkan asosiasi baru sebagai bagian pekerjaan ini.

### D. `subMenuAdmin.seed.ts` — tab dan menu admin pusat

| Index menu lama → nama menu induk | Submenu | Index tab lama → path tab, sesuai urutan |
| --- | --- | --- |
| `1 → Manajemen Sekolah` | Sekolah | `2 → daftar_sekolah` |
| `2 → Manajemen Keuangan` | Pembayaran | `3 → riwayat_pembayaran_langganan`, `7 → daftar_broker` |
| `3 → Pengaturan` | Sistem | `4 → pengguna` |
| `3 → Pengaturan` | Konfigurasi | `5 → role_permission` |

Tab admin `backup_restore` (index lama 6) tidak dipakai empat seed saat ini; jangan menambahkannya. Jangan memperbaiki istilah submenu atau memindahkan broker ke menu lain tanpa permintaan baru.

## Langkah implementasi dan keluaran setiap langkah

### 1. Audit baseline tanpa build

- Baca source pada bagian sumber, periksa status Git, dan cocokkan tabel pemetaan dengan definisi tab saat ini.
- Telusuri pembacaan JSON dan hak akses: pastikan kontrak `{ id }` benar-benar tetap diperlukan.
- Pastikan urutan caller benar. Jangan merombak runner seed yang sudah benar.
- Jika source sudah berubah sejak issue dibuat, pertahankan perubahan pengguna; terapkan prinsip resolver pada definisi terkini dan catat deviasi yang material. Jangan mengembalikan fitur baru ke baseline lama.
- Keluaran: pemetaan terkonfirmasi dan daftar kecil file implementasi/tes yang diperlukan.

### 2. Ganti resolver tab pada menu sekolah dan admin

- Query tab sesuai model masing-masing, termasuk field `path`.
- Resolve Dashboard sesuai tabel A/B, lalu serialize ke JSON objek ID dalam urutan yang ditentukan.
- Validasi referensi hilang/ambigu sebelum write. Gunakan pesan error yang membantu menemukan seed prasyarat.
- Pertahankan create/update menu sekolah. Ubah menu admin dari `createMany` menjadi cari existing berdasarkan nama lalu create/update; jangan mengganti ID existing.
- Periksa calon record existing sebelum mulai write agar konflik identitas diketahui lebih awal.
- Keluaran: kedua menu seed bebas akses positional dan dapat memperbaiki JSON existing pada pemanggilan ulang.

### 3. Ganti resolver pada submenu sekolah dan admin

- Resolve setiap daftar path pada tabel C/D menggunakan ID tab yang benar.
- Resolve menu induk berdasarkan nama, termasuk semua menu induk admin yang sebelumnya memakai index.
- Validasi keseluruhan definisi dan calon record existing sebelum write pertama.
- Pertahankan create/update submenu sekolah. Terapkan pola yang sama pada submenu admin berdasarkan pasangan `menu_id` + `name`.
- Pertahankan `created_at` saat update. Jangan menambahkan delete/create, pruning, field baru, atau perubahan kontrak API.
- Keluaran: seluruh submenu tersambung ke induk dan tab yang benar, terlepas dari urutan hasil query dan nilai ID database.

### 4. Tambahkan dan jalankan tes terarah tanpa build

Gunakan Jest/dependency yang sudah terpasang. Tempatkan tes dan konfigurasi sesuai pola repository; pastikan tes seed di luar `src` benar-benar ditemukan (Jest default saat issue dibuat memakai `rootDir: src`). Jangan mengubah konfigurasi semua tes hanya untuk memaksakan satu tes. Gunakan konfigurasi terarah bila diperlukan. Mock Prisma cukup untuk membuktikan kontrak resolver dan write; jangan mengeksekusi runner penuh.

Skenario wajib:

1. **Urutan acak dan ID tidak berurutan:** kembalikan tab dan menu induk dalam urutan berbeda dari seed serta ID contoh seperti 901, 42, 710. Pastikan JSON dan `menu_id` memakai hasil lookup yang benar untuk keempat seed, bukan posisi atau ID fixture.
2. **Pemetaan lengkap:** buktikan seluruh daftar tab pada tabel A–D, termasuk urutannya, cocok dengan payload yang ditulis. Fixture tab harus berasal dari kontrak yang diketahui; jangan menghitung expected dari helper implementasi yang sedang dites.
3. **Database kosong pada menu/submenu, tab prasyarat tersedia:** record yang dibutuhkan dibuat dengan referensi benar. Untuk submenu, menu induk prasyarat harus tersedia.
4. **Pemanggilan ulang berurutan:** gunakan mock dengan state atau database uji terisolasi; panggil seed dua kali. Jumlah record bisnis tidak bertambah, ID/`created_at` tetap, dan JSON salah pada existing diperbarui. Mock statis yang selalu mengembalikan `null` tidak membuktikan idempotensi.
5. **Tab wajib hilang dan semua tab kosong:** seed menolak dengan pesan jelas sebelum create/update mana pun; tidak menghasilkan menu sebagian atau sukses diam-diam.
6. **Menu induk hilang:** submenu seed menolak sebelum write. Uji induk yang diperlukan entri terakhir juga, agar validasi tidak hanya berjalan sambil menulis.
7. **Referensi/identitas ambigu:** path tab ganda, nama menu induk ganda, atau pasangan submenu existing ganda menghasilkan kegagalan jelas sebelum write. Tidak ada penghapusan atau pemilihan ID acak.
8. **Dua submenu berbeda dengan path sama:** `Pengaturan Umum` dan `Daftar Grup` tetap dua record dengan tab masing-masing; lookup existing tidak menggabungkannya.
9. **Kontrak kompatibel:** JSON dapat diparse menjadi array objek ID numerik; menu tanpa tab langsung tetap `''`. Tidak ada perubahan signature/export yang memutus caller.

Jalankan hanya tes terarah yang relevan. Jika ada kegagalan, perbaiki dan ulangi tes terdampak; jangan menjalankan semua suite berulang tanpa alasan.

Keluaran: hasil tes nyata dan lokasi tes, dengan bukti bahwa pemeriksaan mencakup empat seed.

### 5. Typecheck dan review akhir tanpa build

- Jalankan TypeScript lokal dengan `--noEmit` dari `Backend`, misalnya `npx --no-install tsc --noEmit --incremental false -p tsconfig.json` bila sesuai konfigurasi aktual. Pastikan empat seed dan tes terkait tercakup; jangan hanya memeriksa `src` lalu mengklaim seed lolos.
- Review diff untuk memastikan tidak ada akses referensi `tabs[index]`/`menus[index]`, ID hardcoded, atau silent filter terhadap referensi wajib dalam empat seed.
- Pastikan tidak ada perubahan schema, API, hak akses, daftar fitur, maupun seed tab yang tidak diperlukan.
- Catat bila ada error existing di luar perubahan; jangan menyembunyikannya atau memperluas pekerjaan tanpa kebutuhan. Selesaikan pemeriksaan terarah yang masih bisa dilakukan.
- Keluaran: tes dan typecheck selesai, source final sudah direview, siap satu build final.

### 6. Build SATU KALI di akhir dan dokumentasikan

- Setelah langkah 1–5 selesai, jalankan **satu kali `npm run build` di `Backend`**.
- Jangan menjalankan build Frontend, Mobile, Docker, atau CI. Perubahan ini adalah perbaikan seed Backend.
- Build Nest saja bukan bukti perilaku seed; hasil tes dan typecheck langkah sebelumnya tetap wajib.
- Catat perintah, hasil/exit code, dan jumlah percobaan build. Bila gagal, ikuti instruksi batas build pada awal issue.
- Perbarui status issue, checklist, file yang berubah, hasil tes/typecheck/build, dan keterbatasan. Jangan menandai selesai jika implementasi atau bukti wajib masih kurang.

## Kriteria penerimaan

- [x] Empat seed tidak lagi merujuk tab atau menu induk melalui posisi hasil query.
- [x] Tab dicari berdasarkan path dan menu induk berdasarkan nama, sesuai model sekolah/admin masing-masing.
- [x] Seluruh pemetaan dan urutan tab sesuai tabel A–D atau deviasi source terkini yang dijelaskan.
- [x] JSON tetap `[{ id: number }]`; nama/ikon/path menu dan submenu Selanga dipertahankan.
- [x] Menu/submenu admin melakukan create/update yang idempoten untuk pemanggilan berurutan pada data valid.
- [x] Update mempertahankan primary key dan `created_at`, serta memperbaiki referensi existing yang salah.
- [x] Referensi wajib hilang/ambigu dan konflik identitas ditolak sebelum write pertama di fungsi seed terkait.
- [x] Tidak ada penghapusan data, pruning, migrasi, perubahan hak akses, atau eksekusi seed penuh/produksi.
- [x] Tes terarah membuktikan urutan acak, ID bebas, mapping lengkap, seed ulang, error prasyarat, dan identitas submenu yang benar.
- [x] Typecheck tanpa emit mencakup seed yang diubah dan lulus, atau hambatan existing dijelaskan secara spesifik.
- [x] Satu build Backend dilakukan hanya di akhir; hasil dan jumlah percobaannya dicatat secara jujur.
- [x] Seluruh pekerjaan yang masih dapat diselesaikan dalam lingkup sudah dikerjakan; hambatan tersisa dilaporkan konkret.

## Catatan pelaksanaan

Implementasi selesai pada 21 November 2026.

### Perubahan source

- `Backend/seeds/menu.seed.ts`
- `Backend/seeds/menuAdmin.seed.ts`
- `Backend/seeds/subMenu.seed.ts`
- `Backend/seeds/subMenuAdmin.seed.ts`
- `Backend/seeds/seedReference.ts`

Resolver bersama hanya berisi lookup unik dan validasi referensi wajib. Seluruh pemetaan, referensi, dan konflik identitas di-resolve sebelum write pertama pada fungsi seed terkait. Write update tidak menyertakan `created_at`, sehingga primary key dan waktu pembuatan record existing tetap.

### Tes, typecheck, dan build

- Tes: `npx.cmd --no-install jest --config test/jest-seeds.json --runInBand` dari `Backend`.
- Hasil tes: 1 suite lulus, 18 tes lulus, exit code 0.
- Cakupan: urutan query dibalik, ID 901/42/710 dan ID non-berurutan, mapping lengkap A–D, database menu/submenu kosong, pemanggilan ulang, perbaikan JSON existing, tab kosong/hilang, menu induk hilang, referensi ganda, identitas submenu ganda, serta dua submenu `Pengaturan Umum`/`Daftar Grup` dengan path sama.
- Konfigurasi tes terarah: `Backend/test/jest-seeds.json`; file tes: `Backend/test/seeds/menu-seeds.spec.ts`.
- Typecheck: `npx.cmd --no-install tsc --noEmit -p tsconfig.seeds.json` dari `Backend`; exit code 0.
- Konfigurasi typecheck seed: `Backend/tsconfig.seeds.json`.
- Build final: `npm.cmd run build` dari `Backend`; 1 percobaan, exit code 0.

### Keterbatasan verifikasi

Tidak ada database uji terisolasi yang dipakai dan runner `prisma/seed.ts` tidak dijalankan. Perilaku seed dibuktikan dengan mock Prisma stateful sesuai batasan issue. Tidak ada perubahan schema, API, caller, hak akses, seed tab, commit, push, atau deploy. Perubahan pengguna yang sudah ada pada `Backend/seeds/tab.seed.ts` dipertahankan dan tidak termasuk perubahan Issue 027.
