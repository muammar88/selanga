# Issue 067 - Pisahkan halaman Pengaturan dan Cetak Kartu Siswa dari Daftar Siswa

## Status dan tujuan

- Status: `IMPLEMENTED - TERVERIFIKASI LOKAL` (revisi follow-up sesudah build).
- Tanggal: 26 November 2026.
- Area: dashboard web sekolah, menu Siswa, submenu Daftar Siswa.
- Terkait: issue 058, 059, 061, 062, 063, 065, dan 066.
- Audit implementasi: `3/3`.
- Percobaan build pelaksanaan: `1/1` berhasil sebelum revisi follow-up; tidak ada build kedua.

Pengguna menemukan navigasi berulang pada halaman Daftar Siswa. Pengaturan Kartu Siswa sudah tersedia sebagai tab utama di atas, tetapi halaman Daftar Siswa masih memiliki tab internal Data Siswa, Pengaturan Kartu Siswa, dan Cetak Kartu Siswa. Pengguna meminta pemisahan menjadi tab utama dan halaman masing-masing.

Dokumen ini merupakan instruksi pekerjaan berikutnya. Penulisan issue tidak berarti fitur sudah diperbaiki, diuji, atau dibangun.

## Hasil akhir yang wajib

Saat pengguna membuka **Siswa → Daftar Siswa**, bar tab utama menampilkan urutan berikut, sesuai hak akses pengguna:

**Daftar Siswa | Pengaturan Kartu Siswa | Cetak Kartu Siswa | Orang Tua / Wali**

| Tab utama | Key navigasi | Isi halaman |
| --- | --- | --- |
| Daftar Siswa | `daftar_siswa` | Tabel, pencarian, pagination, tambah/edit/hapus, QR, dan kenaikan kelas siswa existing. |
| Pengaturan Kartu Siswa | `pengaturan_kartu_siswa` | Editor dan pratinjau desain kartu existing. |
| Cetak Kartu Siswa | `cetak_kartu_siswa` | Filter, pemilihan siswa, pratinjau, dan cetak massal existing. |
| Orang Tua / Wali | `orang_tua_wali` | Halaman existing, tanpa perubahan fungsi. |

- Hapus seluruh bar tab internal Data Siswa / Pengaturan Kartu Siswa / Cetak Kartu Siswa dari halaman Daftar Siswa.
- Daftar Siswa tidak lagi merender editor maupun halaman cetak, termasuk instance tersembunyi.
- Editor dan cetak harus dapat dibuka langsung melalui tab utama; tidak perlu membuka tab internal terlebih dahulu.
- Tab Daftar Siswa tetap menjadi tab awal bagi pengguna yang berhak; fallback bagi akses terbatas mengikuti pola navigasi existing.
- Tetap gunakan submenu sidebar Daftar Siswa sebagai wadah navigasi tersebut. Tidak menambah tiga submenu sidebar atau sistem routing baru.
- Pemisahan halaman berarti komponen aktif berbeda melalui sistem tab dashboard existing; tidak mewajibkan URL browser baru.

Keputusan navigasi issue ini **menggantikan** arahan issue 058 dan 062 yang menempatkan editor/cetak sebagai tab internal. Fitur desain, validasi, keamanan, dan pencetakan dari issue lama tetap dipertahankan. Tidak perlu mengimplementasikan ulang seluruh issue lama.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, status Git, dan diff file terkait sebelum mengedit. Banyak perubahan lokal terkait dan tidak terkait sudah ada. Pertahankan semuanya; jangan reset, clean, stash, restore massal, atau menimpa pekerjaan pengguna.
2. **Langsung kerjakan sampai selesai dan jangan terlalu banyak bertanya.** Gunakan keputusan dalam issue untuk rincian rutin. Tidak perlu meminta izin mulai, melanjutkan, memperbaiki temuan, menjalankan tes terarah, atau memakai komponen existing.
3. Bertanya hanya jika ada keputusan material tentang keamanan, kehilangan data, biaya, produksi, atau tindakan sulit dibalik yang belum diizinkan. Jika verifikasi tidak tersedia, kerjakan bagian lain dan tulis keterbatasannya dengan jujur.
4. Telusuri alur aktual dan invariant sebelum mengedit. Reuse komponen editor, cetak, tab store, seed, sinkronisasi navigasi, dan mekanisme akses existing. Jangan membuat sistem paralel atau dependency baru tanpa kebutuhan nyata.
5. **Setelah implementasi awal, lakukan tepat TIGA putaran pengecekan terhadap seluruh acceptance criteria issue ini. Pada setiap putaran, jika ada kewajiban belum dikerjakan atau salah, langsung kerjakan dan verifikasi perbaikannya. Jangan hanya menuliskan saran atau menunggu perintah tambahan.**
6. Tiga audit bukan tiga implementasi, bukan tiga kali menjalankan seluruh tes, dan **bukan tiga build**. Jalankan ulang tes hanya untuk perubahan, kegagalan, atau risiko baru yang relevan.
7. **Build hanya SATU percobaan TOTAL, di AKHIR**, setelah implementasi, tes terarah, pemeriksaan tipe, dan audit 1/3, 2/3, 3/3 selesai. Perintah satu-satunya: `npm.cmd run build`, working directory `D:\PROJECT\Selanga\Frontend`.
8. Build gagal tetap dihitung `1/1`; jangan build kedua. Perbaiki bila memungkinkan memakai tes dan pemeriksaan tipe tanpa emit. Jika kode berubah sesudah build, laporkan bahwa revisi terakhir belum memiliki bukti build. Jangan mengklaim build lama membuktikan revisi baru.
9. Jangan build Backend, Mobile, APK, Windows, Docker, atau memakai alias `build-only`, `vite build`, CI, maupun proses lain sebagai percobaan build tambahan. Jangan gunakan `npm.cmd run type-check` existing karena menjalankan `vue-tsc --build`; gunakan pemeriksaan `--noEmit` dengan konfigurasi yang sesuai.
10. Jangan commit, push, deploy, memicu CI, reset database, seed penuh, atau mengubah data produksi. Siapkan dan uji sinkronisasi navigasi secara lokal/test; dokumentasikan penerapannya melalui jalur deploy existing.
11. Catat hasil nyata pada tabel pelaksanaan di akhir issue. Jangan mengklaim selesai jika UI hanya diuji dengan stub atau kewajiban penting belum terbukti. Jangan menyimpan kredensial, token QR siswa nyata, atau data pribadi nyata ke bukti.

## Temuan awal dan peta file

Temuan berikut berasal dari source lokal saat issue dibuat; verifikasi kembali sebelum bekerja karena ada perubahan lokal aktif.

| File/area | Temuan dan tanggung jawab |
| --- | --- |
| `Frontend/src/modules/Sekolah/DaftarSiswa/DaftarSiswa.vue` | Memiliki `internalTabs` dengan key `siswa/kartu/cetak`, handler keyboard, guard perpindahan internal, serta panel editor/cetak. Inilah sumber tab internal yang harus dilepas. |
| `Frontend/src/views/sekolah/components/registry/tabComponents.ts` | Sudah memetakan `daftar_siswa` dan `pengaturan_kartu_siswa`; belum ada key `cetak_kartu_siswa`. |
| `Frontend/src/views/sekolah/components/widgets/Content/ContentViews.vue` | Memilih komponen dari registry memakai `activeTabPath`, dengan key komponen mengikuti path. Telusuri mount/unmount dan transisi sebelum memutuskan cara menjaga draft. |
| `Frontend/src/stores/useTabStore.ts` | Pemilik daftar dan perpindahan tab utama. Gunakan mekanisme existing, jangan membuat store kedua. |
| `Frontend/src/views/sekolah/components/widgets/Sidebar/SidebarArea.vue`, `Frontend/src/views/sekolah/DashboardView.vue` | Alur pemilihan submenu, navigasi, breadcrumb, dan konteks dashboard. Pertahankan pekerjaan issue 065/066. |
| `Backend/seeds/tab.seed.ts` | Sudah mendefinisikan `pengaturan_kartu_siswa`. Tambahkan definisi `cetak_kartu_siswa` tanpa mengganti ID existing. |
| `Backend/seeds/subMenu.seed.ts` | Submenu `daftar_siswa` saat ini menghubungkan `daftar_siswa`, `pengaturan_kartu_siswa`, `orang_tua_wali`. Tambahkan tab cetak di urutan yang ditentukan. |
| `Backend/scripts/sync-production-navigation.ts` | Jalur sinkronisasi navigasi existing dari issue 059. Pastikan definisi tab baru masuk alur ini; jangan membuat script sinkronisasi paralel. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/components/PengaturanKartuSiswa.vue` | Editor existing memiliki state perubahan, watcher tab utama, dan `beforeunload`. Audit urutan guard terhadap unmount; keberadaan watcher saja bukan bukti draft aman. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/components/CetakKartuSiswa.vue` | Halaman cetak existing yang harus dipasang ke registry utama, bukan ditulis ulang. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/__tests__/` | Tes DaftarSiswa saat ini mengharapkan tab internal. Ubah ekspektasi sesuai perilaku baru; pertahankan tes editor, aset, renderer, dan cetak yang relevan. |
| `Frontend/src/views/sekolah/components/widgets/Content/__tests__/`, `Frontend/src/stores/__tests__/useTabStore.spec.ts` | Tempat tes integrasi tab utama dan perpindahan halaman existing. |
| `Backend/test/seeds/`, `Backend/test/jest-seeds.json` | Tes definisi dan sinkronisasi navigasi, idempotensi, serta preservasi ID. |

## Invariant yang harus dipertahankan

- Satu halaman bertanggung jawab untuk setiap fungsi; tidak ada editor atau cetak ganda dalam Daftar Siswa.
- Akses tetap mengikuti sesi, tenant sekolah, serta izin existing. Menu tersembunyi bukan pengganti validasi server.
- Tidak memberikan akses cetak baru secara massal tanpa menelusuri model izin. Jika perlu migrasi akses ekuivalen, batasi pada pengguna/grup yang sebelumnya sudah berhak mencetak melalui Daftar Siswa; uji pengguna tanpa hak dan pertahankan pola izin repository.
- Pergantian halaman tidak boleh diam-diam membuang draft desain, mengirim simpan otomatis, atau menghasilkan dialog konfirmasi ganda.
- Cetak memakai desain tersimpan dan data siswa sekolah aktif; snapshot, QR, jumlah kartu unik, ukuran A4, serta error/retry existing tetap benar.
- Request terlambat dan resource dari halaman lama tidak boleh mencampur data sekolah atau membuat preview lama siap dicetak. Lifecycle membatalkan/mengabaikan request dan melepas object URL/listener sesuai pola existing.
- Data siswa, template tersimpan, aset, ID navigasi existing, dan hak akses yang tidak terkait tidak berubah akibat pemisahan halaman.

## Langkah pelaksanaan

### 1. Petakan alur sebelum mengedit

1. Jalankan `git status --short`; baca diff file sasaran dan instruksi repository yang berlaku.
2. Telusuri login/navigasi dari API → submenu → tab store → registry → komponen aktif. Catat tempat tab disaring berdasarkan akses.
3. Baca komponen Daftar Siswa, editor, dan cetak; identifikasi prop/event, mount/unmount, watcher, serta kepemilikan draft dan request.
4. Periksa issue 059 dan script sinkronisasi: bagaimana tab baru dibuat, submenu diperbarui, ID dipertahankan, dan cache navigasi diperbarui saat login/reload.
5. Catat peta perubahan ringkas dan kebijakan akses ekuivalen berdasarkan bukti source. Jangan langsung mengubah UI sebelum alur data dan akses jelas.

### 2. Daftarkan tab cetak pada sumber navigasi

1. Tambahkan satu definisi tab `cetak_kartu_siswa` bernama Cetak Kartu Siswa, dengan ikon printer dari sistem ikon existing dan deskripsi yang sesuai.
2. Ubah `tab_paths` submenu `daftar_siswa` menjadi urutan: `daftar_siswa`, `pengaturan_kartu_siswa`, `cetak_kartu_siswa`, `orang_tua_wali`.
3. Pertahankan path, ID, dan relasi item existing. Jangan membuat submenu duplikat, hardcode ID, atau menghapus record navigasi lain.
4. Pastikan jalur sinkronisasi issue 059 membaca definisi baru. Ubah jalur tersebut hanya jika diperlukan; jangan menjalankan seed lengkap untuk memunculkan satu tab.
5. Jika struktur akses menyimpan ID tab secara eksplisit, siapkan pembaruan akses ekuivalen yang sempit dan idempoten dalam transaksi existing. Jangan menganggap penambahan seed otomatis menyelesaikan izin atau cache.
6. Uji sinkronisasi di fixture/test database yang memang aman: jalankan dua kali, pastikan tab hanya satu, urutan benar, ID existing tetap, dan akses pengguna tidak meluas di luar ekuivalensi yang dibuktikan.

Hasil langkah: sumber navigasi menghasilkan empat tab sesuai akses dan aman untuk database existing.

### 3. Pisahkan halaman pada frontend

1. Tambahkan key `cetak_kartu_siswa` di registry utama dengan lazy import komponen CetakKartuSiswa existing.
2. Pertahankan pemetaan `pengaturan_kartu_siswa` ke editor existing. Wrapper halaman tipis hanya bila dibutuhkan untuk heading/layout; jangan menggandakan isi komponen.
3. Hapus internalTabs, activeTab internal, handler keyboard internal, panel kartu/cetak, ref editor internal, dan import yang hanya dipakai navigasi internal di DaftarSiswa.vue.
4. Render konten data siswa langsung. Bersihkan atribut tabpanel/aria-labelledby yang menjadi tidak valid setelah tab internal dihapus.
5. Pertahankan seluruh fungsi tabel siswa dan modal existing. Jangan merombak CRUD, kenaikan kelas, atau endpoint cetak.
6. Pastikan tiap halaman mempunyai judul yang sesuai, padding konsisten, ikon, dark mode, dan responsivitas mengikuti pola dashboard. Tidak ada judul Daftar Siswa yang membungkus editor/cetak.
7. Gunakan komponen tab utama existing untuk fokus, keyboard, aria-selected, serta scroll layar kecil. Jangan menambah tablist internal pengganti.
8. Pastikan breadcrumb dan sidebar mengikuti tab aktif melalui mekanisme existing, tanpa label ganda atau path yang tidak dikenal.

Hasil langkah: masing-masing tab utama memuat satu halaman yang tepat, tanpa tab internal dan tanpa fallback NotFound.

### 4. Jaga draft editor dan lifecycle cetak

1. Buka Pengaturan Kartu Siswa langsung dari tab utama, ubah desain tanpa menyimpan, kemudian pilih Daftar Siswa dan Cetak Kartu Siswa.
2. Pastikan konfirmasi tampil sebelum draft hilang. Pilih batal: tetap di editor, nilai draft dan state aktif tetap benar. Pilih lanjut: berpindah tepat sekali dan draft tidak dianggap tersimpan.
3. Periksa pindah submenu dan keluar/reload sesuai kontrak guard existing. Pertahankan perlindungan draft yang sudah ada; jika guard gagal karena unmount lebih dahulu, perbaiki pada pemilik navigasi/lifecycle yang sesuai. Jangan mengandalkan watcher yang sudah terlambat.
4. Editor bersih tidak menampilkan konfirmasi. Simpan berhasil menghapus status perubahan; kegagalan simpan tetap menahan status draft.
5. Buka cetak secara langsung tanpa pernah membuka Daftar Siswa/editor. Filter dan pilih siswa, tampilkan preview memakai desain tersimpan, lalu buka dialog cetak.
6. Uji pindah halaman saat request preview/aset masih berlangsung. Tidak boleh ada preview lama muncul di halaman baru, listener tertinggal, atau data sekolah sebelumnya dipakai kembali.
7. Jangan membuat draft baru yang tahan reload, autosave, sistem konfirmasi kedua, atau kebijakan persistensi pilihan cetak baru. Pertahankan perilaku existing yang aman.

### 5. Perbarui dan jalankan tes terarah sebelum build

1. Ubah tes DaftarSiswa: tabel tetap tersedia dan tidak ada tab internal/editor/cetak. Jangan sekadar menghapus tes lama tanpa mengganti pembuktian tanggung jawab halaman.
2. Tambahkan/perbarui tes navigasi nyata yang membuktikan memilih tab utama membuka komponen yang sesuai, urutan benar, dan tidak ada instance editor/cetak dalam Daftar Siswa. Stub boleh untuk isolasi, tetapi jelaskan batas bukti; sertakan tes integrasi komponen nyata untuk guard draft.
3. Uji konfirmasi perpindahan: batal mempertahankan draft, lanjut berpindah, editor bersih tanpa dialog, dan tidak ada dialog ganda.
4. Uji cetak dapat dimuat mandiri dan alur filter/pilihan/preview tetap berjalan. Jalankan regresi editor/aset/cetak yang terkena dampak.
5. Tambahkan/perbarui tes seed/sinkronisasi untuk tab baru, relasi submenu, idempotensi, preservasi ID, dan akses ekuivalen jika disentuh.
6. Dari `Frontend`, jalankan tes relevan memakai `npm.cmd run test -- <path-tes-terpilih>`. Jangan menjalankan seluruh suite berulang tanpa alasan.
7. Periksa konfigurasi TypeScript lalu jalankan `vue-tsc --noEmit` dengan project frontend yang sesuai, melalui binary terpasang. Bila backend disentuh, gunakan tes seed relevan dan TypeScript `--noEmit` dengan konfigurasi terkait; tidak menjalankan build backend.
8. Catat error bawaan terpisah dari regresi perubahan. Jangan mengubah area lain hanya untuk membersihkan kegagalan tidak terkait.
9. Jika aplikasi dan akun uji tersedia, verifikasi alur dashboard nyata pada desktop dan layar kecil; simpan bukti aman di `Docs/Issues/067-evidence/`. Jangan mengklaim uji browser jika hanya mounting unit test.

### 6. Lakukan tiga putaran audit dan langsung perbaiki kekurangan

Pada **setiap putaran**, baca ulang seluruh acceptance criteria, cocokkan dengan diff dan bukti, tulis temuan, langsung kerjakan kewajiban yang tertinggal, lalu jalankan tes terkecil yang membuktikan perbaikannya. Jika perbaikan belakangan memengaruhi bagian yang sudah diaudit, cek ulang bagian tersebut dalam putaran berjalan; jangan menambah build.

| Putaran | Penekanan tambahan, selain memeriksa seluruh kriteria | Bukti yang dicatat |
| --- | --- | --- |
| 1/3 | Kelengkapan tab/halaman, sumber navigasi, pembersihan tab internal, regresi fungsi utama. | Checklist, temuan, tindakan, tes relevan. |
| 2/3 | Hak akses, ID dan sinkronisasi berulang, guard draft, request terlambat, cleanup. | Skenario normal/gagal/batal dan hasil nyata. |
| 3/3 | Tinjauan akhir diff, UX desktop/mobile, keyboard, breadcrumb, dan seluruh temuan putaran sebelumnya. | Status setiap kriteria, sisa batasan, kesiapan build. |

Jangan menandai tiga audit selesai hanya karena membaca dokumen tiga kali. Setiap putaran harus memeriksa hasil implementasi. Bila masih ada pekerjaan yang dapat dikerjakan dalam scope, kerjakan sekarang; jangan berhenti pada laporan kekurangan.

### 7. Build sekali di akhir dan laporkan hasil

1. Setelah ketiga audit dan perbaikan selesai, jalankan **sekali saja** `npm.cmd run build` dari `D:\PROJECT\Selanga\Frontend`.
2. Catat perintah, exit code, dan ringkasan output sebagai `1/1`, termasuk jika gagal. Jangan melakukan build ulang dengan nama perintah lain.
3. Bila perlu perbaikan sesudah build, gunakan tes/tipe tanpa emit dan jelaskan revisi mana yang tidak tercakup build terakhir.
4. Dokumentasikan cara perubahan navigasi masuk melalui sinkronisasi/deploy existing, termasuk refresh sesi/cache bila memang diperlukan. Persiapan ini tidak mengizinkan deploy atau perubahan produksi.
5. Perbarui status, acceptance criteria, tiga audit, dan tabel bukti dengan hasil nyata. Laporan akhir menyebut file utama, pengujian, hasil satu build, serta batasan material.

## Acceptance criteria

- [x] Bar tab utama berurutan Daftar Siswa, Pengaturan Kartu Siswa, Cetak Kartu Siswa, Orang Tua / Wali sesuai hak akses.
- [x] Setiap tab membuka halaman sendiri melalui registry existing; cetak/editor dapat dibuka langsung tanpa masuk tab internal.
- [x] Daftar Siswa tidak memiliki bar tab internal, instance editor/cetak, handler internal sisa, atau atribut ARIA yang merujuk elemen terhapus.
- [x] Pencarian/pagination dan fungsi tambah/edit/hapus, QR, kenaikan kelas existing tetap berjalan; halaman Orang Tua / Wali tetap berfungsi.
- [x] Editor dan cetak tidak digandakan; judul, tema, breadcrumb, sidebar, keyboard/fokus, dan layar kecil sesuai halaman aktif.
- [x] Draft terlindungi: batal mempertahankan nilai dan halaman; lanjut berpindah sekali; editor bersih tanpa dialog; tidak ada simpan otomatis atau dialog ganda.
- [x] Cetak mandiri tetap memakai desain tersimpan, siswa sekolah aktif, preview dan dialog cetak existing dengan error/retry yang benar.
- [x] Request terlambat, listener, serta object URL ditangani aman saat halaman/konteks berganti.
- [x] Seed dan sinkronisasi existing memasukkan tab cetak dan urutannya; pengulangan tidak menggandakan record atau mengganti ID existing.
- [x] Hak akses tidak melebar tanpa dasar; akses ekuivalen diuji bila memerlukan migrasi. Tidak mengubah data bisnis atau produksi.
- [x] Tes regresi/integrasi dan pemeriksaan tipe relevan dijalankan, hasil dan batas buktinya dicatat dengan jujur.
- [x] Audit 1/3, 2/3, 3/3 selesai; setiap kekurangan yang dapat diselesaikan langsung diperbaiki dan diverifikasi.
- [x] Build frontend dicoba tepat sekali di akhir; tidak ada build backend/mobile/Docker/CI atau build alias tambahan.
- [x] Bukti akhir dan keterbatasan terisi; tidak ada klaim uji browser/produksi yang tidak dilakukan.

## Tabel pelaksanaan — diisi AI pelaksana

| Tahap | Status awal | Bukti/perintah/temuan/perbaikan |
| --- | --- | --- |
| Pemetaan alur dan diff awal | Selesai | Alur terkonfirmasi: API dashboard memfilter tab dari `GroupSekolah.access.tabs` → `SidebarArea` → `useTabStore` → `ContentViews` → registry. `DaftarSiswa.vue` masih memiliki tiga tab internal; editor/cetak existing reuse tanpa duplikasi fungsi. Perubahan lokal lain dipertahankan. |
| Tab/seed/sinkronisasi dan akses | Selesai | Seed menambahkan `cetak_kartu_siswa` dengan ikon `printer`; submenu `Daftar Siswa` berurutan `daftar_siswa`, `pengaturan_kartu_siswa`, `cetak_kartu_siswa`, `orang_tua_wali`. Sinkronisasi existing mempertahankan ID dan menambahkan dua tab terpisah hanya pada grant yang sudah memiliki `daftar_siswa`, termasuk uji pengulangan dan grant tidak terkait. |
| Pemisahan halaman dan pembersihan tab internal | Selesai | Registry utama memetakan `pengaturan_kartu_siswa` dan `cetak_kartu_siswa` ke komponen existing. `DaftarSiswa.vue` sekarang hanya memuat tabel siswa; tab internal, panel, handler keyboard, ref editor, import editor/cetak, serta ARIA internal telah dihapus. |
| Guard draft dan lifecycle cetak | Selesai | Guard dipindahkan ke mekanisme `useTabStore`, sehingga pindah tab utama dan penggantian grup submenu ditahan sebelum state berubah. Batal mempertahankan draft, konfirmasi hanya membuat satu dialog, editor bersih tidak menampilkan dialog. Request pilih-semua, kelas, preview, aset, QR, object URL, iframe, dan listener diabaikan/dibersihkan saat halaman dilepas. |
| Tes terarah dan tipe tanpa emit | Lulus dengan batas existing | Frontend: 12 file/63 tes lulus, termasuk seluruh direktori Daftar Siswa, tab store, ContentViews, Sidebar, integrasi navigasi nyata, editor, aset, dan cetak; tambahan regresi guard 2 file/3 tes lulus. Backend: 3 suite/29 tes lulus untuk tab/menu/sinkronisasi. `tsc --noEmit -p tsconfig.seeds.json` lulus. `vue-tsc --noEmit -p tsconfig.app.json` masih gagal pada error existing di CKEditor, Logo, PPDB, Laporan Umum, service API, store backup, Dashboard administrator, dan ikon notifikasi; tidak ada diagnostik pada file Issue 067. |
| Verifikasi dashboard desktop/layar kecil | Selesai dengan stub API sintetis | Edge headless memakai API/data sintetis membuktikan empat tab berurutan, Daftar Siswa awal tanpa tab/panel/editor internal, editor dan cetak dapat dibuka langsung, ArrowRight memindahkan fokus/pilihan, breadcrumb mengikuti Cetak, guard tab dan submenu, serta editor bersih tanpa dialog. Desktop 1440 px dan mobile 390 px tidak memiliki overflow dokumen. Bukti di `Docs/Issues/067-evidence/`. |
| Audit 1/3 | Selesai | Checklist kelengkapan tab/halaman, seed/registry, pembersihan internal, dan regresi fungsi diperiksa terhadap diff. Tidak ada tab internal atau instance editor/cetak tersisa di Daftar Siswa; tes perilaku terkait lulus. |
| Audit 2/3 | Selesai | Hak akses diperiksa terhadap `GroupSekolah`/`UserSekolah`. Follow-up menetapkan migrasi hanya berjalan saat kode ini pertama kali membuat tab cetak, sehingga pencabutan izin sesudah pemisahan dihormati. Guard tab/submenu serta batal/konfirmasi diuji. Temuan lifecycle pilih-semua, opsi kelas, dan listener `beforeunload` setelah unmount diperbaiki; tes regresi lulus. |
| Audit 3/3 | Selesai | Diff akhir, keyboard, breadcrumb, responsivitas, desktop/mobile, serta temuan dua putaran sebelumnya diperiksa ulang. Browser sintetis dan 63 tes frontend menutup perilaku utama. Batas PostgreSQL/backend nyata dan type-check global existing dicatat; tidak ada klaim produksi. |
| Build frontend 1/1 | Berhasil - 1/1 | `npm.cmd run build` dari `Frontend`, exit code `0`, 8120 modul, selesai 37,40 detik. Warning existing: Browserslist/baseline data lama, dua referensi runtime `images/pattern1.png`, dua macro compiler Vue, dan chunk besar `vendor-editor`/`DashboardView`. Build ini dibuat sebelum revisi follow-up izin akses dan listener. |
| Follow-up review | Selesai, revisi sesudah build | Migrasi akses sekarang hanya berjalan bila seed transaksi benar-benar membuat tab `cetak_kartu_siswa`; tab tersebut menjadi penanda transisi satu kali. Deploy berikutnya tidak menambahkan kembali akses yang dicabut. `tab.seed.ts`/`tabAdmin.seed.ts` meneruskan daftar path yang baru dibuat; `navigation-sync.spec.ts` menguji grant yang sudah dicabut tetap tanpa tab pengaturan/cetak. Listener `beforeunload` dipasang sebelum `loadData()` dan dilepas melalui flag lifecycle; tes unmount saat load masih pending membuktikan listener lama tidak dipasang ulang. Regresi: Frontend 11 file/59 tes dan Backend 3 suite/30 tes lulus; `tsc --noEmit -p tsconfig.seeds.json` lulus. `vue-tsc --noEmit -p tsconfig.app.json` tetap hanya gagal pada error existing di luar Issue 067. |
| Batasan dan tindak lanjut penerapan | Selesai dicatat | Browser memakai stub sintetis; `DATABASE_URL_INTEGRATION` tidak tersedia sehingga PostgreSQL nyata tidak dijalankan. Produksi/deploy/CI tidak disentuh. Revisi follow-up ini belum memiliki build baru karena jatah build issue tetap `1/1`. Pada deploy berikutnya, workflow existing mengemas seed dan `sync-production-navigation.ts` dari SHA rilis lalu menjalankannya sebelum aktivasi frontend. Pengguna dengan sesi dashboard terbuka perlu reload/login agar navigasi dari API dimuat ulang. |
