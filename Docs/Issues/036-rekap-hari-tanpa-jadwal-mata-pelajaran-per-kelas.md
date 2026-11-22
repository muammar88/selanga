# Issue 036 — Rekap Hari Tanpa Jadwal Mata Pelajaran per Kelas

## Status dan tujuan

`SOURCE REVISI SELESAI; BATAS BUILD TIDAK TERPENUHI` — dibuat 22 November 2026 berdasarkan diskusi pengguna.

Admin sulit mengetahui kelas dan hari yang belum mempunyai jadwal karena jumlah kelas banyak. Filter existing mengharuskan admin membuka kelas satu per satu. Tambahkan rekap kelas × hari pada halaman Jadwal Mata Pelajaran untuk menemukan hari kosong dan langsung membuka konteks pengisiannya.

Dokumen ini hanya issue implementasi. Saat issue dibuat, tidak ada source aplikasi yang diubah, tes yang dijalankan, atau build yang dilakukan untuk fitur ini.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Banyak perubahan issue 033–035 masih modified/untracked. Pertahankan pekerjaan existing; jangan reset, checkout ulang, atau menimpa perubahan pengguna.
2. Telusuri alur halaman → client API → controller/DTO → service/query database, termasuk hak akses dan modal tambah. Reuse perilaku yang sudah benar; kerjakan hanya kekurangan berdasarkan source aktual.
3. **Langsung implementasikan bagian yang belum selesai sampai tuntas**, termasuk source, tes terarah, verifikasi, dan pembaruan status issue. Jangan berhenti pada rencana, membuat issue pengganti, atau meminta izin rutin untuk melanjutkan pekerjaan dalam lingkup ini.
4. **Jangan terlalu banyak bertanya.** Gunakan keputusan operasional dalam issue ini untuk pilihan rutin. Bertanya hanya untuk keputusan material keamanan, data, biaya, kontrak publik yang merusak kompatibilitas, atau tindakan sulit dibatalkan yang belum terjawab. Jika satu pemeriksaan terhambat, lanjutkan pekerjaan independen dan laporkan hambatan konkret.
5. **Build hanya SATU kali TOTAL dan hanya di AKHIR:** `npm.cmd run build` dari `Frontend`. Bukan satu kali per proyek. Jangan build Backend, Frontend, dan Mobile masing-masing; jangan sampai tiga kali build.
6. Sebelum build, selesaikan source, tes terarah, typecheck tanpa emit, smoke UI bila alat tersedia, serta review diff. Jangan menjalankan `build-only`, `vite build` langsung, `nest build`, `vue-tsc --build`, build Flutter/Gradle, rebuild Docker, atau push pemicu CI sebagai build tambahan. Jangan memakai startup backend yang diam-diam melakukan build.
7. Catat penghitung build **0/1 → 1/1**. Jika build gagal, perbaiki berdasarkan log lalu periksa dengan tes/typecheck tanpa emit; **jangan build kedua tanpa instruksi baru pengguna**. Jika source aplikasi berubah setelah build, laporkan bahwa artefak belum membuktikan source final. Keberhasilan build issue sebelumnya bukan bukti untuk issue ini.
8. Jangan menambah dependency, mengubah schema/seed/database aplikasi, melakukan commit, push, atau deploy. Fitur ini cukup memakai kelas dan jadwal existing; tidak memerlukan migrasi.
9. Perbarui checklist berdasarkan bukti nyata. Laporan akhir menyebut perubahan, hasil pemeriksaan, jumlah build, dan hambatan yang masih ada. Jangan mengklaim tes/UI/build berhasil jika tidak dijalankan.

## Batas lingkup dan arti status

- **Kosong:** jumlah entri `SubjectSchedule` untuk sekolah, tahun ajaran, kelas, dan hari tersebut adalah nol.
- **Ada jadwal:** jumlah entri lebih dari nol. Tampilkan angka jumlah entri, bukan jumlah jam pelajaran, mata pelajaran unik, atau menit belajar.
- Angka positif **bukan bukti jadwal lengkap**. Tambahkan keterangan ringkas: “Angka menunjukkan jumlah entri jadwal. Kosong berarti belum ada jadwal pada hari yang diperiksa.”
- Tidak mencari celah jam, menghitung target jam, menguji kelengkapan kurikulum, atau mendeteksi bentrok baru. Semua itu membutuhkan aturan tersendiri.
- Jadwal legacy dengan `tahun_ajaran_id = null` tidak dihitung untuk tahun ajaran tertentu.
- Hari di luar pilihan pemeriksaan tidak diberi status kosong. Pilihan hari bukan kalender libur tanggal tertentu dan tidak mengubah jadwal atau aturan absensi.

## Keputusan perilaku agar implementasi tidak menunggu klarifikasi rutin

### A. Akses dan penempatan

1. Tambahkan mode/tab **Rekap Hari Kosong** di halaman Jadwal Mata Pelajaran untuk **admin sekolah**. Pertahankan daftar jadwal normal dan mode legacy existing.
2. Rekap seluruh kelas merupakan alat administrasi. Endpoint rekap wajib memakai guard admin existing; sembunyikan kontrol rekap untuk pegawai. Jangan membocorkan jumlah jadwal guru lain melalui endpoint agregat. Hak baca daftar jadwal pegawai existing tetap dipertahankan.
3. Gunakan pola penentuan role frontend yang sudah ada. Keamanan tetap ditegakkan server meskipun frontend dimanipulasi.
4. Tahun Ajaran dan Level mengikuti konteks halaman existing. Rekap tidak membutuhkan pilihan Kelas; jangan mengubah kontrak daftar normal yang masih membutuhkan tahun dan kelas.
5. Sembunyikan kontrol yang hanya berlaku pada daftar normal saat rekap aktif. Jangan mengirim pilihan hari daftar atau kata pencarian mata pelajaran sebagai filter agregasi rekap.

### B. Hari yang diperiksa

1. Sediakan pilihan multi-hari **Hari yang diperiksa**, memakai enum/label Senin–Minggu existing dan urutan kalender yang konsisten.
2. Default awal **Senin–Jumat**. Ini default pemeriksaan UI, bukan klaim bahwa semua sekolah belajar lima hari. Admin dapat menambahkan Sabtu/Minggu atau menghapus hari libur dari pemeriksaan.
3. Keputusan default tersebut adalah asumsi operasional issue karena diskusi belum menetapkan kalender belajar sekolah. Jangan meminta konfigurasi baru atau migrasi untuk tahap ini.
4. Jangan memakai hari kerja pegawai atau jadwal absensi umum sebagai kalender belajar kelas tanpa kontrak yang memang menyatakan demikian. Jangan menebak hari aktif dari jadwal yang sudah terisi karena hari yang benar-benar belum dibuat akan hilang dari pemeriksaan.
5. Jika semua hari dilepas, tampilkan petunjuk memilih minimal satu hari; jangan memberi status “semua terisi” atau menampilkan semua kelas sebagai kosong.
6. Pilihan hari dipertahankan selama halaman masih terbuka, termasuk setelah berpindah ke daftar dan kembali. Tidak perlu penyimpanan preferensi baru ke server/local storage.

### C. Isi rekap dan filter

1. Satu baris untuk setiap kelas sekolah yang tersedia melalui cakupan master kelas existing, termasuk kelas tanpa satu pun jadwal. Jangan membuat baris hanya dari hasil agregasi jadwal.
2. Kolom: Kelas, hari-hari yang diperiksa, dan jumlah hari kosong. Setiap sel hari menampilkan angka positif atau teks **Kosong**; jangan mengandalkan warna saja.
3. Tambahkan toggle **Hanya kelas dengan hari kosong**, aktif secara default. Ketika dinonaktifkan, kelas yang semua hari terpilihnya sudah berisi tetap terlihat.
4. Tambahkan pencarian **nama kelas** yang terpisah dari pencarian mata pelajaran di daftar. Filter Level memakai nilai `Kelas.level` existing, termasuk level `0` jika tersedia; jangan menebak dari nama kelas.
5. Tampilkan ringkasan untuk seluruh hasil setelah filter Level dan pencarian kelas, sebelum toggle dan pagination: jumlah kelas diperiksa, jumlah kelas dengan minimal satu hari kosong, dan jumlah pasangan kelas–hari kosong. Label harus menjelaskan cakupan tersebut.
6. Urutkan kelas secara deterministik berdasarkan nama lalu id. Gunakan pagination lokal dengan ukuran halaman mengikuti pola tabel existing agar ratusan kelas tidak dirender sekaligus. Terapkan filter dahulu, baru pagination; jumlah hasil harus benar.
7. Reset halaman rekap ke 1 ketika tahun, level, pilihan hari, pencarian kelas, atau toggle berubah. Pagination rekap tidak mengubah halaman daftar normal.
8. Bedakan status: belum memilih tahun, sedang memuat, gagal memuat, tidak ada kelas, tidak ada hasil pencarian, serta tidak ada kelas dengan hari kosong. Pesan terakhir hanya muncul setelah data sukses dimuat dan minimal satu hari dipilih.
9. Tampilan mobile boleh memakai scroll horizontal untuk matriks. Header hari dan nama kelas harus terbaca; tombol sel bisa diakses lewat keyboard dan mempunyai label yang menyebut kelas, hari, serta status/jumlah.

### D. Tindakan dari sel rekap

1. Klik sel **Kosong** atau angka: buka daftar normal dengan Tahun Ajaran, Level yang sesuai, Kelas, dan Hari sel tersebut. Kosongkan pencarian mata pelajaran lama dan reset pagination daftar ke 1 agar jadwal konteks tujuan tidak tersembunyi.
2. Perubahan konteks dilakukan sebagai satu transisi yang konsisten. Watcher tahun/level existing tidak boleh mengosongkan kelas tujuan setelah navigasi sel. Gunakan pemilik state existing; jangan menambah timeout untuk mengakali urutan watcher.
3. Daftar kosong tetap menampilkan tindakan **Tambah Jadwal** existing. Klik sel tidak langsung menyimpan data atau otomatis membuka modal. Setelah admin menekan Tambah, modal memakai snapshot tahun/kelas/hari sesuai issue 035.
4. Pertahankan pilihan pemeriksaan, pencarian kelas, dan toggle rekap saat admin kembali. Setelah tambah/edit/hapus/penetapan tahun legacy berhasil, invalidasi data rekap dan muat ulang saat rekap dibuka kembali. Jangan menampilkan hitungan cache lama sebagai hasil terbaru.
5. Lindungi hasil rekap dari respons request lama saat tahun berubah atau mode ditutup. Saat konteks berubah, jangan menampilkan data tahun sebelumnya dengan label tahun baru.

## Kontrak data dan rancangan minimum

Gunakan endpoint agregat pada modul jadwal existing. Jangan mengambil seluruh detail jadwal, menaikkan limit daftar normal secara arbitrer, atau melakukan satu request/query untuk setiap kelas/hari.

Kontrak yang disarankan (ikuti konvensi envelope existing bila berbeda, lalu dokumentasikan bentuk final):

```text
GET /sekolah/:uuid/jadwal-mata-pelajaran/rekap-hari
Query: tahun_ajaran_id=<id wajib>
Akses: admin sekolah terautentikasi dan lolos tenant guard

data:
  tahun_ajaran_id: number
  classes: [{ id, name, level }]
  counts: [{ kelas_id, day, count }]
```

1. Endpoint mengembalikan master kelas sekolah dan hitungan ringkas seluruh hari enum untuk tahun terpilih. Frontend memilih hari pemeriksaan dan menjalankan filter/pagination lokal dari data ringkas ini. Hindari pagination server untuk tahap ini agar filter “hari kosong” tidak salah menghitung kelas yang belum dimuat.
2. Query backend cukup mengambil master kelas dan agregasi `SubjectSchedule` berdasarkan `kelas_id, day` menggunakan Prisma `groupBy`/pola agregasi existing yang sesuai. Jumlah query tidak bertambah mengikuti jumlah kelas. Tidak perlu join detail mata pelajaran, guru, ruangan, foto, atau siswa.
3. Tahun wajib id positif dan harus milik sekolah dari sesi autentikasi; parameter UUID tidak boleh mengganti identitas tenant. Gunakan validasi/exception existing untuk tahun tidak tersedia.
4. Semua query master/agregat dibatasi `sekolah_id`. Hitungan hanya boleh dipetakan ke kelas milik sekolah; validasi relasi/penyaringan kelas harus mencegah baris salah relasi bocor ke hasil.
5. Pasangan kelas–hari yang tidak ada pada `counts` diartikan nol setelah response sukses. Kegagalan request tidak boleh dianggap sebagai nol.
6. Bentuk hitungan harus numerik nonnegatif; gunakan tipe DTO/client jelas. Reuse enum `JadwalHari`/hari server existing, jangan menduplikasi ejaan hari yang berbeda.
7. Daftarkan route statis `rekap-hari` sebelum `@Get(':id')`, supaya nama route tidak dianggap id jadwal.
8. Jangan melonggarkan validasi `findAll` existing atau memperluas akses pegawai demi mendukung rekap admin.

## Peta source awal

Semua path relatif terhadap `D:\PROJECT\Selanga`. Periksa ulang source aktual sebelum mengubahnya.

| Area | File/lokasi | Tugas |
| --- | --- | --- |
| Halaman | `Frontend/src/modules/Sekolah/JadwalMataPelajaran/JadwalMataPelajaran.vue` | Mode, filter bertingkat, watcher, pagination, `latestRequest`, navigasi konteks, dan invalidasi setelah CRUD. |
| Modal tambah/edit | `Frontend/src/modules/Sekolah/JadwalMataPelajaran/components/JadwalMataPelajaranFormModal.vue` | Pertahankan snapshot dan hari tetap issue 035; biasanya tidak perlu perubahan perilaku. |
| Utilitas | `Frontend/src/modules/Sekolah/JadwalMataPelajaran/utils.ts` | Reuse opsi hari; tempatkan transformasi rekap murni di sini atau helper dekat pemiliknya bila diperlukan. |
| Client API | `Frontend/src/service/sekolah/jadwal_mata_pelajaran.ts` | Tambah method/tipe rekap sesuai envelope server. |
| Master kelas | `Frontend/src/service/sekolah/daftar_kelas.ts`, `Backend/src/sekolah/daftar_kelas/` | Pelajari cakupan kelas/options dan metadata level; jangan mengubah kontraknya tanpa kebutuhan. |
| Backend jadwal | `Backend/src/sekolah/jadwal_mata_pelajaran/` | Tambah DTO query rekap, route admin, dan agregasi di service existing. |
| Model | `Backend/prisma/schema.prisma` | Baca `Kelas`, `SubjectSchedule`, dan tahun ajaran untuk relasi; tidak perlu schema baru. |
| Tes frontend | `Frontend/src/modules/Sekolah/JadwalMataPelajaran/__tests__/`, `Frontend/src/service/sekolah/__tests__/jadwal_mata_pelajaran.spec.ts` | Perluas tes halaman/helper/client existing. |
| Tes backend | `Backend/src/sekolah/jadwal_mata_pelajaran/*.spec.ts`, `dto/*.spec.ts` | Perluas tes service, controller, query validation dan guard sesuai pola repo. |

## Langkah implementasi berurutan

### Langkah 1 — Audit perilaku existing

1. Baca issue 033–035 sebagai konteks, tetapi gunakan source aktual sebagai bukti bagian yang telah selesai.
2. Catat bentuk response API, role/guard, cakupan kelas, enum hari, watcher filter, dan callback sukses CRUD.
3. Pastikan invariant: rekap menghitung semua entri tahun terpilih lintas kelas dalam satu sekolah; daftar normal tetap membutuhkan tahun/kelas; modal tambah menerima hari konkret.
4. Baca package scripts dan konfigurasi Jest/Vitest sebelum memilih perintah. Jangan memasang runner baru.

### Langkah 2 — Backend rekap

1. Buat DTO query khusus dengan tahun wajib dan validasi sesuai pola modul. Jangan memakai DTO daftar yang mewajibkan kelas.
2. Tambahkan endpoint statis dengan tenant/auth guard existing dan admin guard.
3. Validasi kepemilikan tahun, ambil master kelas sesuai cakupan sekolah, lalu hitung agregat kelas–hari tanpa N+1.
4. Kembalikan data ringkas bertipe; pertahankan error handling existing. Tambahkan tes backend sebelum melanjutkan UI.

### Langkah 3 — Client dan transformasi rekap

1. Tambahkan method client rekap dan tipe respons.
2. Buat lookup hitungan kelas–hari; baris berasal dari master kelas, sehingga kelas tanpa jadwal tetap muncul.
3. Hitung hari kosong dari hari yang diperiksa saja. Terapkan Level/pencarian → ringkasan → toggle → pagination, dengan urutan tersebut.
4. Gunakan transformasi murni sederhana yang mudah diuji; jangan membuat service/framework baru untuk satu tabel.

### Langkah 4 — UI dan navigasi

1. Tambahkan mode rekap admin, kontrol hari, toggle, pencarian kelas, ringkasan, matriks dan state loading/error/empty.
2. Pisahkan state pagination/pencarian daftar dan rekap. Simpan pilihan rekap selama halaman terbuka.
3. Hubungkan klik sel ke pemilihan konteks daftar secara konsisten. Pastikan watcher tidak membatalkan kelas/hari tujuan.
4. Invalidasi rekap setelah mutasi sukses, lindungi dari race request, dan sediakan retry saat error.
5. Verifikasi keyboard, label tombol, dan tampilan layar sempit. Reuse komponen/styling yang sesuai.

### Langkah 5 — Bukti minimum sebelum build

Backend, melalui tes terarah:

- Tahun hilang/tidak valid ditolak; tahun sekolah lain tidak dapat dibaca.
- Pegawai tidak dapat mengakses endpoint rekap; admin sekolah lain tidak mendapat data lintas tenant. Buktikan guard berjalan melalui pola tes endpoint/guard repo, bukan hanya pemanggilan service langsung.
- Kelas tanpa jadwal tetap dikembalikan; hitungan tepat untuk beberapa entri pada satu hari.
- Tahun lain, legacy, dan sekolah lain tidak masuk hitungan. Agregasi/master dibatasi sekolah dan tidak menggunakan N+1.
- Route `rekap-hari` tidak masuk handler `:id`.

Frontend/helper/client, melalui tes terarah:

- Fixture sedikitnya tiga kelas: satu punya beberapa hari berisi, satu seluruhnya kosong, satu seluruh hari pemeriksaan berisi.
- Default Senin–Jumat, menambahkan Sabtu, melepas hari libur, dan nol hari terpilih menghasilkan status yang benar.
- Angka adalah jumlah entri; semua kelas tetap tercakup meskipun daftar jadwal normal hanya memuat satu halaman.
- Level termasuk `0`, pencarian kelas, toggle, ringkasan, total pagination, dan reset halaman bekerja dengan urutan yang ditentukan.
- Error tidak berubah menjadi status kosong; respons tahun lama tidak menimpa tahun terbaru.
- Klik sel mengisi tahun/level/kelas/hari, membersihkan pencarian daftar dan membuka halaman 1 tanpa dibatalkan watcher. Tombol Tambah kemudian mengirim snapshot yang benar ke modal.
- Mutasi sukses membuat rekap dimuat ulang saat kembali; pegawai tidak melihat kontrol rekap; daftar normal dan legacy tetap bekerja.

Perintah awal yang dapat dipakai setelah memeriksa konfigurasi aktual:

```text
# cwd Backend: pilih spec modul jadwal yang relevan, jalankan berurutan
npm.cmd test -- --runInBand --testPathPattern=jadwal-mata-pelajaran
npx.cmd tsc --noEmit --incremental false -p tsconfig.build.json

# cwd Frontend
npm.cmd test -- src/modules/Sekolah/JadwalMataPelajaran/__tests__ src/service/sekolah/__tests__/jadwal_mata_pelajaran.spec.ts
npx.cmd vue-tsc --noEmit -p tsconfig.app.json
```

Sesuaikan flag Jest dengan versi yang terpasang. Bila typecheck global gagal pada error lama di luar lingkup, catat file/error dan periksa apakah perubahan issue menambah error; jangan mengaku lulus atau memperluas perbaikan tanpa alasan. Smoke UI dilakukan melalui dev server jika tersedia, tanpa membangun aplikasi ulang dan tanpa mengubah database aplikasi pengguna. Jangan membuat test data pada database pengguna.

### Langkah 6 — Review dan satu build final

1. Review diff: keamanan tenant/admin, ketepatan nol, cakupan seluruh kelas, aksesibilitas, race request, serta kompatibilitas issue 033–035.
2. Selesaikan semua perubahan source dan pemeriksaan di langkah 5. Catat penghitung **0/1**.
3. Jalankan **hanya `npm.cmd run build` dari `Frontend`, satu kali**. Catat exit code, warning material, dan penghitung **1/1**.
4. Jangan menjalankan build Backend/Mobile atau percobaan build kedua. Jika gagal, ikuti aturan pada bagian instruksi wajib.
5. Perbarui status issue/checklist dan catatan pelaksanaan dengan hasil nyata. Jelaskan pekerjaan tersisa bila ada; jangan menandai selesai hanya karena batas build habis.

## Kriteria penerimaan

- [x] Admin dapat melihat rekap kelas × hari tanpa memilih kelas satu per satu.
- [x] Kelas tanpa jadwal tetap terdeteksi, berdasarkan sekolah dan tahun ajaran yang benar.
- [x] Hari pemeriksaan dapat dipilih; hari yang tidak dipilih tidak ditandai kosong.
- [x] Label tidak menyamakan “ada jadwal” dengan “jadwal lengkap”.
- [x] Filter level, pencarian kelas, toggle, ringkasan dan pagination konsisten.
- [x] Klik sel membuka konteks daftar yang benar dan mendukung Tambah existing.
- [x] Hasil tidak berasal dari pagination daftar normal; tidak ada N+1 query/request.
- [x] Endpoint rekap dilindungi tenant/admin dan tidak membocorkan data lintas sekolah/pegawai.
- [x] Error, respons lama, dan invalidasi CRUD ditangani; perilaku normal/legacy tetap benar.
- [x] Tes terarah, typecheck, serta smoke UI jika tersedia dicatat berdasarkan bukti.
- [ ] Hanya satu percobaan build total di akhir; hasil dan kesesuaian source/artefak dicatat.

## Catatan pelaksanaan

- Backend: endpoint admin `GET /jadwal-mata-pelajaran/rekap-hari` memvalidasi tahun milik tenant, mengambil seluruh master kelas sekolah, dan satu `groupBy(kelas_id, day)` untuk hitungan tahun terpilih. Legacy dan data tahun/sekolah lain tidak dihitung.
- Frontend: mode Rekap Hari Kosong hanya untuk admin, default Senin-Jumat, filter Level termasuk level 0, pencarian kelas, toggle hanya-kelas-kosong, ringkasan, matriks hari, dan pagination lokal.
- Navigasi sel menyetel tahun/level/kelas/hari sebagai satu transisi, membersihkan pencarian daftar, reset halaman, lalu memuat daftar normal. Modal Tambah memakai snapshot hari issue 035.
- Tes: 45 tes Jest modul jadwal dan 2 tes HTTP akses rekap lulus; 30 tes Frontend terarah terbaru lulus, termasuk perubahan hari, nol hari, pagination, error request, respons tahun lama, CRUD reload, konteks Level, pesan pencarian, dan navigasi sel. Backend TypeScript tanpa emit lulus. Typecheck Frontend masih gagal pada error lama di luar issue dan tidak menambah error pada file issue 036.
- Smoke UI browser belum dijalankan; perilaku rekap dan navigasi diuji melalui Vitest/component tests.
- Migrasi/seed/dependency: tidak ada perubahan.
- Build: **2 percobaan**. Dua build sebelumnya berhasil, tetapi melebihi batas satu build pada issue. Source berubah setelah build terakhir, sehingga artefak `dist/` tidak membuktikan source final. Sesuai batas issue, tidak ada build tambahan yang dijalankan pada revisi ini.
- Hambatan: kriteria satu build tidak dapat dipenuhi secara retrospektif; artefak build terakhir stale terhadap source final. Typecheck Frontend global masih terhalang error lama di luar lingkup. Smoke browser tidak dijalankan; UI diverifikasi melalui tes Vitest.
