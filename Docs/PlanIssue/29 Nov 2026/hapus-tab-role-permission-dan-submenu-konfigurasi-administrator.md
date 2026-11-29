# Planning issue — Hapus tab Role & Permission dan submenu Konfigurasi administrator

Tanggal: 29 November 2026.
Status: PLANNED — hanya rencana; aplikasi dan database belum diubah.
Root repository: `D:\PROJECT\Selanga`.
Target: navigasi panel Administrator Platform Selanga.

## 1. Permintaan final dan hasil yang dituju

Pengguna meminta menghapus:

- Tab **Role & Permission**, path `role_permission`, pada tabel navigasi `TabAdmin`.
- Submenu **Konfigurasi**, path `konfigurasi`, di bawah menu **Pengaturan**, pada `SubMenuAdmin`.

Hasil akhir: kedua elemen tidak ada pada seed aktif, data navigasi setelah sinkronisasi, respons API navigasi administrator, sidebar, tab, maupun breadcrumb yang diturunkan dari navigasi tersebut.

Menu Pengaturan tetap ada. Submenu Sistem, tab Pengguna, System Log, Pembayaran, dan navigasi lain dipertahankan. Jika Grup Pengguna sudah diimplementasikan, tab tersebut tetap berada pada Sistem. Pengaturan hak akses grup dimiliki Sistem → Grup Pengguna, bukan tab Role & Permission yang dihapus.

Sesi pembuatan dokumen hanya untuk planning. Jangan menjalankan penghapusan data, sinkronisasi navigasi, commit, push, atau deploy pada sesi ini.

## 2. Keputusan yang menggantikan planning terdahulu

Planning `grup-pengguna-dan-pengguna-administrator-dengan-hak-akses-grup.md` sebelumnya meminta mempertahankan Konfigurasi dan role_permission. Permintaan pengguna terbaru **menggantikan dua arahan tersebut**.

Jangan menghidupkan kembali tab/submenu ini ketika mengimplementasikan Grup Pengguna. Penghapusan navigasi tidak berarti menghapus guard, policy, data grup, maupun hak akses yang diperlukan aplikasi.

Implementasi penghapusan ini tidak harus menunggu fitur Grup Pengguna selesai. Halaman Role & Permission belum dipetakan sebagai halaman aktif dalam registry yang diperiksa; jangan membuat halaman pengganti hanya untuk menghapus navigasinya.

## 3. Temuan source aktual

Semua path relatif terhadap root. Baca ulang sebelum implementasi.

| File / area | Temuan | Tindakan |
| --- | --- | --- |
| `Backend/seeds/tabAdmin.seed.ts` | Mendefinisikan tab Role & Permission, path role_permission. Seed membuat tab yang hilang, bukan menghapus tab lama. | Hapus definisi tab dari daftar seed aktif. |
| `Backend/seeds/subMenuAdmin.seed.ts` | Mendefinisikan Konfigurasi di Pengaturan dengan tab_paths role_permission. Upsert mempertahankan row lain. | Hapus definisi submenu dan tambahkan retirement terarah untuk row lama. |
| `Backend/seeds/menuAdmin.seed.ts` | Mendefinisikan Pengaturan dan menu lain. | Jangan menghapus Pengaturan atau menomori ulang ID. |
| `Backend/scripts/sync-production-navigation.ts` | Memanggil seed sekolah dan administrator dalam transaksi Serializable; memiliki guard release SHA/runtime/schema. | Reuse jalur sinkronisasi dan transaksi existing, jangan bypass guard. |
| Script yang sama, main/CLI | Membaca NAVIGATION_RELEASE_SHA; **belum ada flag dry-run** saat planning. | Jangan menjalankan flag khayalan --dry-run yang ternyata tidak dicek dan malah tetap memutasi DB. |
| `Backend/src/administrator/administrator.service.ts` | Membangun navigasi dari row database; JSON field tab berisi referensi ID TabAdmin. | Penghapusan seed saja tidak mengubah respons database existing. Bersihkan referensi dan data secara nyata. |
| `Frontend/src/views/administrator/components/registry/tabComponents.ts` | Tidak ditemukan mapping role_permission pada pemeriksaan. | Periksa ulang; hapus hanya mapping/import yang benar-benar ada dan tidak dipakai lainnya. |
| `Frontend/src/views/administrator/components/widgets/Sidebar/SidebarArea.vue` | Watcher navigasi mencari active path, sync kelompok tab jika valid, atau membuka kelompok awal jika tidak valid; kosong → clearTab. | Reuse perilaku ini untuk tab lama. Jangan menambah blacklist global pada store bersama. |
| `Frontend/src/stores/useTabStore.ts` | Store tab dipakai bersama, memiliki syncActiveTabGroup dan navigationGuard. | Pertahankan kontrak dan perlindungan perpindahan halaman/form. |
| `Frontend/src/views/administrator/DashboardView.vue` | Memuat navigasi melalui API lalu meneruskannya ke layout. | Setelah sinkronisasi, refresh navigasi/halaman memberi data terbaru. Tidak perlu polling baru. |
| `Backend/test/seeds/menu-seeds.spec.ts` | Expected tab/submenu, relasi Pengaturan, dan tes missing prerequisite memakai role_permission. | Perbarui expected target dan ganti kasus prerequisite dengan tab yang masih diwajibkan. |
| `Frontend/src/views/administrator/components/widgets/Sidebar/__tests__/SidebarArea.spec.ts` | Fixture memakai Konfigurasi/role_permission untuk tes ikon dan klik. | Ganti fixture dengan submenu yang tetap valid, sambil mempertahankan cakupan tes ikon/interaksi. |

Model `TabAdmin`, `SubMenuAdmin`, dan `MenuAdmin` tidak perlu dihapus atau diganti schema. Ini perubahan isi navigasi dan rekonsiliasi data terarah, bukan penghapusan sistem permission.

## 4. Invariant dan batas aman

1. Hanya identitas tab role_permission dan submenu konfigurasi di Pengaturan yang dipensiunkan. Jangan menghapus semua tab yang tidak terdaftar di seed.
2. Jangan memakai ID hardcode, posisi array, atau pencarian substring nama sebagai identitas penghapusan.
3. Tab dicari berdasarkan exact path role_permission; submenu berdasarkan exact path konfigurasi dan induk Pengaturan yang telah diselesaikan secara tidak ambigu.
4. Jika ada duplikasi path/induk yang membuat target ambigu, hentikan dengan error yang jelas. Jangan menebak row yang benar.
5. Jika submenu target ternyata memiliki tab lain di luar role_permission, hentikan apply dan laporkan detail nonrahasia. Jangan ikut menghapus fitur tambahan yang tidak tercakup permintaan.
6. Field JSON tab pada MenuAdmin/SubMenuAdmin harus diparse dan divalidasi. Jangan mengganti string memakai regex/LIKE atau menghapus angka ID secara substring.
7. Hapus hanya referensi ID tab sasaran dari semua array referensi navigasi administrator, lalu hapus row submenu dan tab sasaran. Pertahankan urutan serta properti entri lain.
8. Semua perubahan retirement commit/rollback bersama dalam transaksi yang sudah sesuai pemilik seed/sync. Gagal parse/validasi tidak boleh meninggalkan sebagian referensi terhapus.
9. Data sekolah (`Menu`, `Submenu`, `Tab`), akun, grup, transaksi, log, dan konfigurasi aplikasi bukan sasaran penghapusan.
10. Jalankan berulang harus aman: target sudah tidak ada berarti no-op, bukan error atau recreate. ID row lain tetap sama.
11. Jangan membersihkan localStorage/sessionStorage seluruh aplikasi. Selesaikan stale tab memakai navigasi terbaru dan store API existing.
12. Jangan menghapus alias ikon shield/tools/screwdriver-wrench hanya karena submenu ini dihapus; alias tersebut dapat dipakai fitur lain.

## 5. Strategi implementasi yang harus diikuti

Hapus definisi seed **dan** retire data existing. Menyembunyikan elemen di frontend saja tidak menyelesaikan permintaan karena API/seed masih dapat menghidupkannya kembali.

Pemilik retirement yang disarankan adalah helper kecil di folder Backend/seeds, dipanggil dari alur seed administrator yang menerima Prisma.TransactionClient, misalnya pada subMenuAdminSeed setelah prasyarat navigasi terselesaikan dan sebelum transaksi selesai. Dengan demikian sinkronisasi existing dan full seed pada lingkungan pengembangan memakai aturan retirement yang sama.

Jangan menduplikasi SQL penghapusan pada beberapa entry point. Seed tab yang definisinya sudah dihapus tidak lagi membuat role_permission; seed submenu menyelesaikan retirement secara idempotent. Jika source terbaru memiliki pemilik rekonsiliasi yang setara, extend di sana.

Helper harus membaca identitas dan referensi, memvalidasi target, lalu mengubah data terarah sesuai bagian 4. Pada script sync, seluruhnya tetap berada dalam transaksi Serializable existing beserta runtime/release guards. Jangan memanggil PrismaClient baru dari dalam helper seed.

Untuk preview read-only, tambahkan mode yang eksplisit dan benar-benar diimplementasikan pada CLI sinkronisasi atau entry point retirement yang sama. Pilih satu jalur yang sederhana dan dokumentasikan kontraknya. Mode preview hanya membaca dan melaporkan target/referensi/jumlah perubahan; **tidak memanggil seed yang menulis lalu mengklaim dry-run**.

Apply harus membaca ulang dan memvalidasi keadaan dalam transaksi, bukan mempercayai ID dari preview sebelumnya. Perubahan di antara preview dan apply harus terdeteksi sebagai kondisi aktual, bukan diabaikan. Jangan memperkenalkan framework migrasi navigasi generik untuk dua identitas tetap ini.

## 6. Langkah kerja untuk AI pelaksana

### Langkah 1 — Baca aturan dan baseline

1. Baca AGENTS.md yang berlaku, jalankan git status --short, dan catat pekerjaan existing.
2. Baca semua file bagian 3 dan cari ulang exact path role_permission/konfigurasi di source, script, tes, dan planning aktif.
3. Pisahkan referensi navigasi sasaran dari kata umum “konfigurasi” untuk fitur lain. Jangan replace kata tersebut secara global.
4. Periksa apakah fitur grup pengguna sudah nyata di schema/policy; jika sudah, inventaris grant yang menyebut role_permission tanpa menghapus grant lain.
5. Pada DB pengujian, catat target dan referensi JSON awal. Jangan mencetak connection string atau data akun.

Output: daftar perubahan terarah dan fixture legacy yang mewakili database existing.

### Langkah 2 — Perbarui seed dan retirement

1. Hapus objek tab Role & Permission dari tabAdmin.seed.ts.
2. Hapus objek submenu Konfigurasi dari subMenuAdmin.seed.ts.
3. Implementasikan helper retirement sesuai bagian 4–5. Validasi duplikasi/JSON/tab tambahan sebelum menulis.
4. Bersihkan referensi target di MenuAdmin/SubMenuAdmin termasuk referensi alternatif di luar submenu target, tanpa menghapus entri lain.
5. Hapus row submenu sasaran lalu row tab sasaran. Jangan menghapus menu Pengaturan jika masih memiliki Sistem/System Log.
6. Jika ada grant platform yang sudah menyimpan path/ID tab ini, retire hanya grant sasaran dalam transaksi yang sesuai, atau buktikan policy existing sudah mengiriskannya ke katalog valid. Jangan memberikan akses lebih luas sebagai pengganti grant yang dihapus.
7. Tambahkan preview read-only yang benar-benar bekerja. Pastikan argumen tidak dikenal ditolak agar --dry-run yang salah tidak jatuh ke apply.
8. Pertahankan syarat NAVIGATION_RELEASE_SHA, redaksi error, compatibility guard, transaksi, dan exit code script existing.

Output: seed baru tidak membuat ulang target dan retirement menghapus data lama secara aman.

### Langkah 3 — Frontend dan stale tab

1. Periksa registry administrator. Jika mapping role_permission memang tidak ada, jangan membuat perubahan dummy.
2. Jika ada halaman/route/import eksklusif yang baru ditambahkan sejak planning, hapus hanya setelah membuktikan tidak dipakai fitur lain.
3. Gunakan watcher SidebarArea existing: navigasi baru tanpa active path lama harus memilih kelompok awal yang valid; bila tidak ada kelompok valid, clearTab.
4. Uji store yang masih berisi role_permission lalu pasok navigasi hasil retirement. Pastikan tab lama hilang, active path valid/kosong, dan breadcrumb tidak mempertahankan label lama.
5. Jika perilaku existing sudah benar, tambahkan bukti tes tanpa mengubah store/SidebarArea. Jika gagal, perbaiki reconciliation pada pemilik navigasi administrator, bukan blacklist permanen di store bersama.
6. Pertahankan navigationGuard dan perilaku form belum disimpan. Tidak perlu refresh paksa/polling/reset seluruh state untuk kasus retirement ini.

Output: navigasi baru tidak menyisakan tab/breadcrumb yatim pada pemuatan berikutnya.

### Langkah 4 — Perbarui tes tanpa mengurangi cakupan

1. Di menu-seeds.spec.ts, hapus target dari expected daftar tab/submenu dan assertion relasi Konfigurasi.
2. Kasus missing prerequisite yang memakai role_permission harus diganti menjadi tab yang masih required, misalnya system_log_administrator setelah source dikonfirmasi. Tetap buktikan seed menolak prerequisite hilang sebelum write.
3. Sesuaikan MemoryPrisma/mock hanya agar mendukung operasi retirement yang benar-benar dipakai, termasuk delete/update JSON. Mock tidak boleh diam-diam mengizinkan query yang seharusnya gagal.
4. Tambahkan fixture legacy yang berisi Konfigurasi, role_permission, dan referensi silang ke ID target. Setelah sync: target hilang, semua ID/urutan/data navigasi lain tetap.
5. Buktikan fresh seed tidak membuat target, legacy retirement berhasil, ulang dua kali no-op, missing target no-op, preview tidak mengubah data, dan error parse/ambiguitas/extra tab melakukan rollback tanpa partial write.
6. Buktikan apply tidak bergantung ID hardcode dengan fixture ID acak/nonberurutan.
7. Di SidebarArea.spec.ts, ganti fixture Konfigurasi dengan submenu valid atau fixture generik bernama lain. Pertahankan tes resolve ikon, klik active tab, aria-current, label panjang, dan close sidebar mobile.
8. Tambahkan tes navigasi baru mengeluarkan active tab lama, serta kondisi navigasi kosong. Jangan menulis tes yang mengharapkan role_permission masih tersedia sebagai fitur aktif.

Output: bukti retirement data dan pemulihan frontend, bukan hanya assertion string tidak ada di source.

### Langkah 5 — Verifikasi source, tes, dan browser

Jalankan dari `D:\PROJECT\Selanga\Backend`, satu per satu:

```powershell
npx.cmd jest --config test/jest-seeds.json --runInBand
npm.cmd run build
```

Periksa konfigurasi suite seed/integration; tes DB harus menggunakan PostgreSQL pengujian yang terisolasi. Jangan menunjuk test cleanup ke DATABASE_URL produksi. Tambahkan path tes service/policy bila benar-benar diubah dan catat perintah final yang dijalankan.

Jalankan dari `D:\PROJECT\Selanga\Frontend`, satu per satu:

```powershell
npm.cmd run test -- src/views/administrator/components/widgets/Sidebar/__tests__/SidebarArea.spec.ts src/stores/__tests__/useTabStore.spec.ts src/utils/__tests__/tabNavigation.spec.ts
npm.cmd run type-check
npm.cmd run build
```

Catat exit code dan jumlah tes. Kegagalan baseline/lingkungan harus dilaporkan spesifik; jangan menghapus tes agar lulus. Jangan menjalankan formatter/lint autofix seluruh repo.

Pada browser pengembangan/staging:

1. Buka Pengaturan; Konfigurasi tidak ada, Sistem dan System Log tetap sesuai hak akun.
2. Pastikan Role & Permission tidak muncul dalam kelompok tab/breadcrumb setelah navigasi terbaru dimuat.
3. Periksa stale tab melalui fixture/sesi uji yang relevan; fallback hanya menuju halaman yang benar-benar diizinkan.
4. Uji submenu lain, desktop/mobile, dan sidebar buka/tutup.
5. Dashboard sekolah tetap mempunyai navigasi semula.

Jika browser/DB tidak tersedia, laporkan pemeriksaan yang belum dijalankan; jangan menganggap build sebagai bukti visual atau bukti data existing sudah dibersihkan.

## 7. Rilis dan rollback data

1. Tinjau diff dan preview retirement pada lingkungan aman terlebih dahulu.
2. Simpan snapshot terarah row sasaran beserta JSON referensi yang akan berubah melalui prosedur backup yang aman. Jangan mempublikasikan DB dump/secret.
3. Jalankan apply sinkronisasi hanya dalam sesi implementasi/rilis yang sudah berwenang. Gunakan mekanisme rilis existing beserta SHA yang valid; dokumen planning ini bukan perintah memutasi produksi.
4. Ingat bahwa script sync existing menyentuh navigasi sekolah dan administrator. Tinjau seluruh diff aktual; jangan mengklaim script hanya mengubah dua row tanpa bukti.
5. Setelah apply, verifikasi query target/referensi dan respons GET navigasi administrator, lalu refresh frontend. Tidak diperlukan live polling atau forced reload seluruh pengguna.
6. Seed dari rilis lama dapat membuat target kembali. Pastikan paket seed/sync yang dipakai adalah versi baru dan jangan menjalankan seed lama setelah retirement.
7. Rollback kode tidak otomatis memulihkan row yang dihapus. Jika pemulihan diperlukan, restore row/referensi sasaran dari snapshot dalam transaksi setelah memeriksa konflik ID/referensi terkini; jangan restore seluruh database atau menimpa navigasi lain.
8. Tidak ada drop tabel/schema, penghapusan akun, atau rollback transaksi bisnis untuk perubahan navigasi ini.

## 8. Acceptance criteria

- [ ] Seed aktif tidak mendefinisikan role_permission atau submenu konfigurasi administrator.
- [ ] Fresh seed menghasilkan navigasi tanpa kedua elemen tersebut.
- [ ] Sinkronisasi database legacy membersihkan row dan referensi sasaran secara terarah dan atomik.
- [ ] Preview benar-benar read-only; apply ulang idempotent; argumen CLI tidak dikenal ditolak.
- [ ] ID/data/navigasi lain, terutama Pengaturan → Sistem dan System Log, tetap utuh.
- [ ] Duplikasi ambigu, JSON rusak, atau tab tambahan dalam submenu target tidak menimbulkan penghapusan diam-diam.
- [ ] Respons navigasi, sidebar, tab aktif, dan breadcrumb tidak menyisakan target setelah refresh/reconciliation.
- [ ] Hak akses grup dan guard keamanan tidak ikut dihapus; grant stale tidak memberi akses pengganti.
- [ ] Fixture dan tes diperbarui tanpa kehilangan cakupan ikon, interaksi tab, prerequisite, dan rollback.
- [ ] Tes/build/type-check dan pemeriksaan browser/DB tercatat atau keterbatasan dinyatakan jelas.
- [ ] Planning Grup Pengguna tidak lagi mengarahkan AI untuk menghidupkan kembali Konfigurasi/role_permission.

## 9. Cakupan dan laporan penyelesaian

Tidak termasuk redesign Pengaturan, implementasi permission baru, penghapusan konfigurasi aplikasi/build, penggantian seluruh katalog ikon, maupun penghapusan tab lain yang sedang kosong.

Laporan akhir implementasi harus menjelaskan file yang berubah, data/referensi yang dipensiunkan, bukti fresh dan legacy/idempotency/preview, hasil tes serta browser, status sinkronisasi lingkungan nyata, dan langkah rollback yang tersedia. Bedakan “kode siap” dari “database target sudah disinkronkan”.
