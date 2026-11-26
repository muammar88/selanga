# Issue 066 - Pesan sesi sesuai pengguna dan breadcrumb di kanan

## Status dan tujuan

- Status: `DONE` - implementasi, tes terarah, tiga audit, dan satu build selesai.
- Tanggal: 26 November 2026.
- Cakupan utama: area informasi di atas tab dashboard sekolah, sebagaimana screenshot pengguna.
- Audit pelaksanaan: `3/3`.
- Percobaan build pelaksanaan TOTAL: `1/1`.

Ganti strip breadcrumb abu-abu dengan baris informasi: pesan sesi sesuai pengguna di kiri dan breadcrumb di kanan. Background menyatu dengan background konten di sekitarnya. Gaya breadcrumb mengikuti referensi pengguna: parent lebih redup, pemisah `/`, item aktif lebih tegas. Ikon perisai dan penegasan bagian awal pesan mengikuti referensi, sedangkan warna mengikuti tema sekolah yang sedang aktif, bukan menyalin warna hijau referensi secara tetap.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue dan instruksi repository yang berlaku. Jalankan `git status --short`, lalu baca diff file terkait sebelum mengedit. Banyak pekerjaan lain sedang berlangsung; jangan menimpa perubahan pengguna, melakukan reset/clean/stash, atau format massal.
2. **Langsung implementasikan sampai selesai; jangan terlalu banyak bertanya.** Gunakan keputusan dalam issue dan pola existing untuk pilihan teknis rutin. Jangan berhenti pada rencana atau meminta konfirmasi ukuran, jarak, nama helper, dan izin edit lokal.
3. Bertanya hanya jika ada keputusan material tentang keamanan, data, biaya, atau tindakan sulit dibalik yang belum diizinkan. Jangan meminta kredensial atau rahasia melalui chat.
4. Telusuri alur login -> profil/sesi -> role -> layout -> tab aktif -> breadcrumb sebelum mengedit. Reuse pemilik perilaku existing. Jangan membuat store autentikasi kedua, sistem navigasi kedua, atau dependency baru untuk kebutuhan ini.
5. Setelah implementasi awal, lakukan **tepat TIGA putaran pengecekan seluruh issue secara berurutan**. Jika ada langkah yang belum selesai atau perilaku salah, **langsung kerjakan dan verifikasi bagian terdampak pada putaran tersebut**. Jangan hanya menulis daftar saran. Perbaikan tidak mengulang hitungan dari nol.
6. Tiga putaran adalah audit, **bukan tiga build dan bukan kewajiban mengulang semua tes tiga kali**. Ulangi tes hanya jika perubahan/temuan baru membutuhkannya.
7. Jalankan **SATU percobaan build TOTAL, hanya di akhir**, setelah implementasi, tes relevan, dan audit `3/3` selesai: `npm.cmd run build` dari `Frontend` pada Windows; di Linux gunakan `npm run build` sebagai pengganti.
8. Jangan melakukan build baseline, `build-only`, `vite build` tambahan, build Backend/Mobile/Docker, atau memicu CI untuk mengakali batas satu build. Tes dan pemeriksaan tipe tanpa bundling boleh dilakukan sebelumnya; baca script/config agar perintah verifikasi tidak memicu bundle tambahan.
9. Build gagal tetap dihitung `1/1`. Perbaiki penyebab dalam lingkup issue dan periksa tanpa build, kemudian laporkan bahwa hasil setelah perbaikan belum diverifikasi dengan build. Jangan menjalankan build kedua atau mengklaim build lulus.
10. Jangan commit, push, deploy, reset/seed database, atau menulis data produksi. Tugas ini implementasi lokal dan bukti lokal.

## Permintaan pengguna dan keputusan desain

Referensi pertama adalah dashboard SMAN 9 ABDYA: breadcrumb `Dashboard` berada pada strip abu-abu di bawah header dan di atas tab. Referensi kedua memberi contoh pesan sesi berikon perisai dan breadcrumb dengan hierarki yang jelas. Screenshot kedua adalah acuan tampilan, bukan kode yang perlu diambil dari proyek lain.

Susunan desktop yang dituju:

```text
[perisai] Sesi administrator aktif. Seluruh aksi Anda ...       Dashboard / Ringkasan
---------------------------------------------------------------------------------
[Ringkasan] [Pembayaran SPP] ...
```

Teks pada ilustrasi disingkat hanya untuk sketsa; UI wajib memakai kalimat lengkap. Breadcrumb pada sketsa juga contoh, bukan label tetap untuk seluruh halaman.

| Kondisi sesi | Pesan yang ditampilkan |
| --- | --- |
| Administrator sekolah teridentifikasi | `Sesi administrator aktif. Seluruh aksi Anda pada panel ini tercatat dalam audit log sistem.` |
| Pegawai teridentifikasi | `Sesi pegawai aktif. Selamat datang di panel pegawai. Silakan akses layanan sesuai hak akses Anda.` |
| Identitas masih dimuat / gagal dimuat / role tidak dikenal | `Informasi sesi belum tersedia.` |

- Tebalkan hanya kalimat pembuka, misalnya `Sesi administrator aktif.`; sisa pesan normal.
- Administrator di sini mencakup admin sekolah pada dashboard referensi; jangan keliru menganggap hanya administrator platform karena nama folder `administrator`.
- Jangan menampilkan pesan administrator sementara menunggu profil pegawai selesai dimuat.
- Jangan menambahkan nama pribadi, daftar jabatan, role baru, atau rotasi pesan otomatis yang tidak diminta. Pesan berubah mengikuti sesi pengguna, bukan timer atau tab aktif.
- Pesan ini informasi UI, bukan bukti otorisasi atau indikator keberhasilan penulisan audit setiap request.

## Temuan awal berdasarkan source

Verifikasi kembali sebelum implementasi karena working tree dapat berubah.

| Lokasi | Temuan dan konsekuensi |
| --- | --- |
| `Frontend/src/views/sekolah/components/widgets/Content/ContentViews.vue` | Pemilik strip breadcrumb saat ini; memakai `bg-gray-200`, rata kiri, serta computed berdasarkan menu/submenu yang memiliki tab aktif. Area ini adalah titik perubahan utama. |
| File yang sama | Breadcrumb saat ini hanya menghasilkan `[menu.name]` atau `[menu.name, sub.name]`, belum selalu memasukkan nama tab aktif. Perlu kebijakan hierarki konsisten dan pencegahan label duplikat. |
| `Frontend/src/stores/useTabStore.ts` | Menyimpan `activeTabPath` dan daftar tab; sudah menangani sinkronisasi grup tanpa mengganti tab aktif yang masih sah. Pertahankan perilaku itu. |
| `Frontend/src/views/sekolah/DashboardView.vue` | Mengambil navigasi/branding lalu memanggil `authStore.fetchUser(false)` saat mount. Ada masa profil belum tersedia. |
| `Frontend/src/stores/authStore.ts` | `fetchUser` mengambil profil, lalu menimpa `role` dari `localStorage('user-role')`; juga langsung return jika `user` sudah ada. Nilai cache/storage lama dapat menghasilkan pesan sesi salah. Ini temuan risiko, bukan bukti seluruh alur login pasti rusak. |
| `Backend/src/sekolah/auth/auth.service.ts` | Jalur login sekolah memiliki role `admin` dan `pegawai`. Jangan mengasumsikan string backend selalu `administrator`. |
| `Frontend/src/router/index.ts` | Ada dashboard sekolah serta area `/pegawai/:subPage?` tersendiri. Jangan mengubah semua pegawai agar memakai layout admin hanya demi pesan. |
| `Frontend/src/themes/default/Pegawai.vue`, `Frontend/src/themes/sma9abdya/Pegawai.vue` | Titik masuk area pegawai terpisah; sedang memiliki perubahan pekerjaan lain. Telusuri pemilik header/konten yang digunakan sebelum menambahkan pesan pegawai. |
| `Frontend/src/views/sekolah/components/DashboardArea.vue` | Menyediakan scope tema sekolah dan layout header, sidebar, konten. |
| `Frontend/src/utils/schoolBranding.ts`, `Frontend/src/composables/useSchoolDashboardTheme.ts` | Mekanisme warna sekolah existing. Gunakan token yang cocok setelah memeriksa nilainya; jangan hardcode biru/hijau untuk semua sekolah. |
| `Frontend/src/views/sekolah/components/__tests__/DashboardArea.spec.ts` | Contoh tes mount Vue dengan Pinia dan router tanpa dependency tes baru. |
| `Frontend/vitest.config.ts`, `Frontend/package.json` | Vitest memakai jsdom dan pola `src/**/__tests__/**/*.spec.ts`; script build adalah Vite. |
| `Docs/Issues/051-perbaiki-pencatatan-system-log-tambah-edit-data.md` | Status audit log masih `PARTIAL` saat dibaca: source diperbaiki tetapi persistensi database nyata belum terbukti. Jangan mengklaim banner membuktikan seluruh aksi berhasil tercatat. |

Kelemahan yang harus ditangani: strip background terpisah; pesan belum tersedia; sumber role berpotensi tertukar oleh cache/storage; breadcrumb belum memperjelas tab aktif; tata letak perlu mengakomodasi kalimat panjang dan layar sempit; cakupan logging nyata tidak boleh dianggap terbukti hanya dari teks banner.

## Langkah implementasi

### 1. Pastikan sumber identitas dan cakupan layout

1. Baca file di tabel serta komponen login, profil, logout, dan resolver layout yang benar-benar diimpor.
2. Catat route yang menampilkan dashboard sekolah untuk admin dan pegawai, serta route pegawai terpisah pada kedua tema.
3. Telusuri respons profil yang berasal dari sesi terautentikasi. Tentukan field/konteks sesi existing yang membedakan `admin` dan `pegawai`; jangan menebak dari nama akun, tenant, menu yang terlihat, atau URL semata.
4. Normalisasi hanya nilai role yang terbukti digunakan. `admin` sekolah harus menghasilkan label administrator; `pegawai` menghasilkan label pegawai. Role kosong/tidak dikenal menghasilkan pesan netral, bukan fallback administrator.
5. Jika profil sudah memberi role, jangan biarkan storage menimpanya. Jika profil belum memberi konteks yang diperlukan, perluas respons profil existing secara minimal dengan informasi role dari sesi server; jangan mengekspos token, password, atau refresh token. Jangan menambah endpoint khusus banner.
6. Periksa reset cache pengguna saat logout/login dan pergantian konteks. Perbaiki sumber cache salah hanya sejauh diperlukan agar banner tidak memakai akun sebelumnya. Jika fetch bisa selesai setelah sesi berganti, pastikan respons lama tidak menimpa sesi baru dengan pola existing yang paling sederhana.
7. Jangan membaca cookie HttpOnly dari JavaScript dan jangan memakai label pesan untuk mengatur permission. Pertahankan guard dan pemeriksaan hak akses server.

Hasil: sumber role, nilai yang didukung, pemilik pesan, dan layout yang menggunakannya jelas sebelum perubahan tampilan.

### 2. Buat pesan sesi pada pemilik tampilan yang tepat

1. Tambahkan pemilihan pesan reaktif berdasarkan sesi yang telah diidentifikasi pada langkah 1.
2. Tampilkan pesan di baris bekas strip breadcrumb, di atas tab sekolah. Gunakan ikon perisai dari library yang sudah terpasang, dengan `aria-hidden="true"` karena maknanya sudah ada di teks.
3. Terapkan juga pesan pegawai pada pemilik area informasi sesi di area pegawai yang benar-benar digunakan, termasuk tema default dan sma9abdya jika keduanya aktif didukung. Jangan memaksakan tab/sidebar dashboard sekolah ke area pegawai.
4. Jika beberapa layout membutuhkan pesan yang sama, gunakan satu komponen presentasi kecil yang menerima konteks/pesan dari pemilik sesi. Jika satu layout sudah mencakup semuanya, cukup perluas layout tersebut. Hindari duplikasi mapping pesan di beberapa template.
5. Saat loading/gagal/role tidak dikenal, pakai pesan netral pada tabel; setelah profil siap, pesan berubah tanpa reload. Jangan memanggil API profil berulang dari setiap render atau pergantian tab.
6. Periksa interceptor/logging existing dan issue 051 secara baca untuk mencatat batas klaim kalimat administrator. Teks administrator tetap persis permintaan pengguna; jangan memperluas issue ini menjadi pencatatan semua GET/klik atau perombakan audit log. Jika ada celah logging, tulis lokasi dan batas buktinya dalam laporan, jangan menyatakan cakupan penuh telah terverifikasi.

### 3. Rapikan breadcrumb menggunakan navigasi dan tab existing

1. Pertahankan lookup dari `navigation` dan `tabStore.activeTabPath`. Jangan memakai array indeks, label hardcode, atau `route.path` saja karena pergantian konten dapat terjadi melalui tab tanpa perubahan URL.
2. Bentuk hierarki dari menu -> submenu bila ada -> nama tab aktif. Hilangkan label berurutan yang sama, misalnya menu `Dashboard`, tab `Dashboard` menjadi satu item.
3. Contoh: menu `Dashboard`, tab `Ringkasan` menghasilkan `Dashboard / Ringkasan`. Menu `Absensi`, submenu `Absensi Pegawai`, tab `Riwayat` menghasilkan `Absensi / Absensi Pegawai / Riwayat` bila data aktual memang demikian.
4. Gunakan nama dari data aktual; jangan mengganti nama tab/menu agar cocok contoh. Jika tidak ada kecocokan navigasi tetapi tab aktif sah, tampilkan nama tab itu. Jika tidak ada identitas halaman yang sah, sembunyikan breadcrumb tanpa separator kosong atau error.
5. Tempatkan breadcrumb di kanan pada baris pesan desktop. Gunakan `<nav aria-label="Breadcrumb">` dengan daftar berurutan; item terakhir `aria-current="page"`. Separator `/` dekoratif disembunyikan dari pembaca layar.
6. Parent lebih redup, item terakhir lebih tegas, ukuran ringkas tetapi terbaca. Jangan menambah link palsu `href="#"`; parent boleh berupa teks bila belum ada tujuan navigasi sah.
7. Pertahankan pergantian tab, fokus keyboard, `tablist`/`tabpanel`, fallback komponen, sidebar, dan scroll konten existing. Perubahan breadcrumb tidak boleh mereset grup tab atau me-remount seluruh layout.

### 4. Samakan background dan tangani responsivitas

1. Hilangkan `bg-gray-200` pada strip lama. Tentukan surface bersama/transparent yang benar-benar menyatu dengan area konten sekitar, termasuk saat tema gelap aktif. Jangan menebak bahwa semua surface sama dengan warna aksen sekolah.
2. Pakai warna teks/ikon dari mekanisme tema existing yang tetap memiliki kontras; teks normal tidak boleh memakai warna aksen terang yang sulit dibaca di atas putih.
3. Jangan menyalin kotak hijau banner referensi, gradient/dekorasi baru, atau border tebal yang membuat strip terpisah lagi. Identitas visual mengikuti sekolah aktif.
4. Desktop: pesan kiri dapat membungkus, breadcrumb kanan tetap di ujung baris dengan gap memadai. Hindari tinggi tetap yang memotong kalimat.
5. Layar sempit: susun pesan lalu breadcrumb pada baris berikutnya. Terapkan `min-width: 0` dan pembungkusan kata yang sesuai agar label panjang tidak menambah scroll horizontal seluruh halaman. Jangan menyembunyikan pesan atau breadcrumb demi membuatnya muat.
6. Bila animasi breadcrumb existing dipertahankan, hindari gangguan baca dan hormati `prefers-reduced-motion`. Tidak perlu animasi baru.

### 5. Verifikasi terarah sebelum build

Ikuti pola tes Vue/Pinia existing dan mock sesi/navigasi; tidak perlu database nyata untuk membuktikan tampilan ini. Tes harus memeriksa perilaku, bukan mencocokkan seluruh template atau daftar class secara kaku.

| Skenario | Bukti yang diharapkan |
| --- | --- |
| Admin sekolah, role `admin` | Kalimat administrator tampil persis; bukan pesan pegawai. |
| Pegawai | Kalimat pegawai tampil persis pada layout yang benar; tidak ada kalimat audit administrator. |
| Loading -> profil pegawai siap | Pesan netral berubah menjadi pegawai, tanpa kilatan administrator dan tanpa reload. |
| Profil gagal / role asing | Pesan netral; tidak crash atau menganggap pengguna administrator. |
| Role storage berbeda dari sesi valid | Pesan mengikuti sesi valid; perubahan storage tidak memberi privilege atau label administrator. |
| Logout admin -> login pegawai | Pesan/profil lama hilang, termasuk bila ada respons profil lama yang terlambat. |
| Menu langsung, submenu, pergantian tab | Hierarki dan item aktif sesuai tab sebenarnya; tidak ada duplikasi berurutan. |
| Navigasi kosong, tab tidak cocok, label panjang | Fallback aman sesuai langkah 3, tanpa `/` menggantung atau error render. |
| Interaksi tab/sidebar | Perilaku existing tetap bekerja; breadcrumb tidak mengubah tab aktif dengan sendirinya. |
| Breadcrumb aksesibel | Landmark, urutan, current page dan separator benar; tidak ada link palsu. |

1. Tambahkan tes di folder `__tests__` dekat pemilik komponen/helper. Gunakan command `npm.cmd test -- <path-file-tes-yang-benar-benar-dibuat>` dari `Frontend`; ganti placeholder dengan path aktual, jangan menjalankan string placeholder.
2. Jalankan juga tes regresi existing yang terdampak, terutama tab, tema, dan akun jika pemiliknya berubah. Jika respons profil backend berubah, tambahkan/jalankan tes terarah kontrak tersebut tanpa build Backend.
3. Periksa visual menggunakan dev server/pola browser yang tersedia pada lebar sekitar 360, 768, dan 1440 px, sidebar terbuka/tertutup, light/dark jika didukung, serta tema sekolah berbeda. Dev server bukan build produksi.
4. Simpan screenshot lokal/bukti hasil di `Docs/Issues/066-evidence/` bila tool tersedia. Jika browser/sesi tidak tersedia, laporkan batas tersebut secara jujur dan selesaikan tes yang bisa dilakukan; mock tidak membuktikan kontras/layout browser sebenarnya.
5. Jangan menjalankan suite seluruh repository atau format/lint auto-fix massal untuk perubahan ini. Catat kegagalan existing terpisah dari regresi issue.

## Tiga putaran pengecekan wajib

Pada **setiap putaran**, baca kembali seluruh requirement, periksa diff aktual, cari bagian belum selesai, dan langsung perbaiki. Fokus berikut membantu pembagian perhatian, tetapi bukan alasan melewati requirement lain.

| Putaran | Fokus pemeriksaan | Jika ada kekurangan |
| --- | --- | --- |
| 1 | Alur role/sesi, mapping pesan, loading/error, cache akun sebelumnya, batas klaim audit. | Perbaiki sumber perilaku dan tes kasus yang gagal, lalu tandai `1/3`. |
| 2 | Breadcrumb aktual, navigasi/tab, layout admin/pegawai, background, layar kecil, aksesibilitas, tema. | Kerjakan bagian tertinggal dan tes/inspeksi perubahan, lalu tandai `2/3`. |
| 3 | Semua acceptance criteria, regresi, diff, bukti, instruksi pembatasan scope, kesiapan build final. | Tutup kekurangan yang dapat dikerjakan, verifikasi terdampak, lalu tandai `3/3`. |

Catat ringkas tiap putaran: temuan, tindakan, tes/bukti dan hasil. Jangan sekadar menulis tiga kali `sudah dicek`. Jangan mengulang seluruh tes yang sudah lulus tanpa alasan baru. Keterbatasan lingkungan yang benar-benar tidak bisa diatasi harus ditulis sebagai belum terverifikasi, bukan dicentang selesai.

## Build sekali di akhir dan pelaporan

1. Pastikan implementasi, tiga audit, dan tes relevan selesai. Sebelum titik ini penghitung build tetap `0/1`.
2. Jalankan satu kali `npm.cmd run build` dari `Frontend` dan catat exit code/ringkasan hasil. Penghitung menjadi `1/1` baik sukses maupun gagal.
3. Bila gagal, ikuti instruksi build gagal di atas. Jangan mengulang otomatis atau memakai command build alternatif. Jelaskan kegagalan beserta status perbaikannya.
4. Perbarui dokumen ini dengan file material yang berubah, tes aktual dan hasilnya, catatan audit `3/3`, hasil build `1/1`, serta bukti visual/keterbatasan. Jangan menyatakan `DONE` bila masih ada requirement wajib yang belum dikerjakan; gunakan `PARTIAL` dan jelaskan bagian spesifik.
5. Jawaban akhir cukup menjelaskan hasil, bukti pengujian, tiga audit, satu build, dan keterbatasan material. Jangan menawarkan untuk melanjutkan pekerjaan yang sebenarnya masih bisa diselesaikan pada sesi yang sama.

## Hasil pelaksanaan

### File material yang berubah

- `Frontend/src/components/Session/SessionInfoBar.vue`: komponen presentasi bersama untuk ikon
  perisai, pesan sesi, dan breadcrumb aksesibel/responsif.
- `Frontend/src/utils/sessionInfo.ts`: normalisasi `admin`/`pegawai`, mapping pesan persis, dan
  pembentukan hierarki menu -> submenu -> tab aktif tanpa duplikasi berurutan.
- `Frontend/src/views/sekolah/components/widgets/Content/ContentViews.vue`: mengganti strip lama,
  memakai role dari store sesi, dan menampilkan breadcrumb tab aktual.
- `Frontend/src/views/sekolah/DashboardView.vue`: membersihkan identitas dashboard sebelumnya
  secara sinkron saat layout dipasang.
- `Frontend/src/stores/authStore.ts`: berhenti menimpa role dari `localStorage`, memuat profil per
  konteks, dan memakai generasi request agar respons lama tidak memulihkan sesi yang sudah dibersihkan.
- `Frontend/src/components/Pegawai/EmployeeAttendanceWorkspace.vue`: menampilkan pesan pegawai pada
  area pegawai yang dipakai tema default dan sma9abdya.
- `Backend/src/update_profile/update-profile.service.ts`: mengembalikan role dari sesi pada respons
  profil sekolah/pegawai setelah serialisasi field sensitif.
- `Backend/src/sekolah/profil_pegawai/profil_pegawai.controller.ts`: menambahkan role pegawai dari
  konteks autentikasi guard ke respons profil area pegawai.

### Tes dan bukti

- Frontend: `npm.cmd test -- src/utils/__tests__/sessionInfo.spec.ts
  src/stores/__tests__/authStore.spec.ts
  src/views/sekolah/components/widgets/Content/__tests__/ContentViews.spec.ts
  src/components/Pegawai/__tests__/EmployeeAttendanceWorkspace.spec.ts`
  -> `4` file, `21` tes lulus.
- Backend: `npm.cmd test -- --runInBand src/update_profile/update-profile.service.spec.ts
  src/sekolah/profil_pegawai/profil_pegawai.controller.spec.ts`
  -> `2` suite, `8` tes lulus.
- Browser: screenshot komponen asli melalui Vite dev server dan Chrome headless pada admin
  `360x800`, `768x900`, `1440x900`, mode gelap desktop, serta pegawai `360x800` disimpan di
  `Docs/Issues/066-evidence/`. Detail metode dan batas bukti ada di folder tersebut.
- Pemeriksaan tipe: `vue-tsc` masih gagal karena error existing lintas repository (antara lain
  `InputCKEditor`, `Logo`, dan dashboard administrator). Pemfilteran file issue tidak menemukan
  error baru pada komponen/helper produksi; build Vite tetap berhasil.

### Tiga putaran audit

- Putaran `1/3` - role/sesi: menemukan potensi kilatan identitas lama saat dashboard dipasang ulang.
  Ditambahkan pembersihan store sinkron dan pengamanan respons terlambat. Tes role server vs storage,
  loading/error, pergantian akun, dan respons terlambat lulus.
- Putaran `2/3` - breadcrumb/responsivitas: menemukan layout 768 px terlalu padat dan risiko isi pesan
  tidak menyusut pada 360 px. Breakpoint diturunkan ke tumpukan pada `<=900px` dan `min-width: 0`
  diterapkan pada isi pesan. Screenshot ulang membuktikan teks/label panjang membungkus tanpa overflow.
- Putaran `3/3` - acceptance/diff/kesiapan build: meninjau semua acceptance, semantik `nav`/`ol`,
  `aria-current`, separator tersembunyi, fallback navigasi, tab tetap berfungsi, diff, dan batas
  audit log. Tes akhir lulus sebelum satu-satunya build.

### Batas klaim audit log

Kalimat administrator tetap persis sesuai permintaan pengguna, tetapi teks tersebut adalah informasi
UI. `ActivityLoggerInterceptor` sumber hanya mencatat `POST`, `PUT`, `PATCH`, dan `DELETE`; issue 051
masih `PARTIAL`, dan persistensi audit pada database nyata belum dibuktikan oleh issue ini. Banner
tidak boleh dianggap bukti bahwa seluruh GET, klik, atau setiap request berhasil diaudit.

### Build tunggal

- Command: `npm.cmd run build` dari `Frontend`.
- Hasil: sukses, exit code `0`, `8120` modul ditransformasi, selesai sekitar `50.82s`.
- Build tetap mengeluarkan warning existing tentang referensi runtime `images/pattern1.png` dan
  beberapa chunk di atas 1000 kB. Tidak ada build kedua, build backend/mobile, commit, push, deploy,
  atau perubahan database.

## Acceptance criteria

- [x] Pesan sesi menggantikan area kiri strip breadcrumb lama di dashboard sekolah, di atas tab.
- [x] Admin sekolah mendapat teks administrator persis permintaan pengguna.
- [x] Pegawai mendapat teks pegawai pada layout aktual, tanpa dipaksa ke layout admin.
- [x] Loading/error/role asing aman; storage/cache sesi lama tidak menentukan pesan yang salah.
- [x] Sumber sesi existing dipakai; perubahan UI tidak memengaruhi otorisasi atau membocorkan rahasia.
- [x] Breadcrumb berada di kanan pada desktop dan membungkus dengan rapi pada layar sempit.
- [x] Hierarki berasal dari menu/submenu/tab aktual, item aktif jelas, tidak ada duplikasi berurutan/separator kosong.
- [x] Background menyatu dengan area konten; teks dan ikon mengikuti tema dan tetap terbaca.
- [x] Tidak ada overflow horizontal, pesan terpotong, atau gangguan fokus/navigasi/tab/sidebar.
- [x] Breadcrumb dan ikon memiliki semantik aksesibilitas yang benar.
- [x] Batas klaim audit didokumentasikan tanpa mengklaim semua aksi telah dibuktikan tercatat.
- [x] Tes relevan dan bukti visual aktual dicatat; keterbatasan lingkungan dinyatakan jujur.
- [x] Tiga putaran audit dilakukan; pekerjaan tertinggal langsung dituntaskan sepanjang dapat dikerjakan.
- [x] Tepat satu percobaan build di akhir; tidak ada build baseline atau pengulangan tersembunyi.
- [x] Perubahan pekerjaan lain terjaga; tidak ada commit/push/deploy atau perubahan data produksi.
