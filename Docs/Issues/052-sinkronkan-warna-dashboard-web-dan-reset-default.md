# Issue 052 - Sinkronkan Warna Dashboard Web dan Tombol Kembali ke Default

## Status, tujuan, dan batas pekerjaan

- Status: `CORRECTED` - pagination, tombol/judul, modal sekolah, kontras hover/aktif, gradien header, dan focus input sudah dikoreksi serta lolos verifikasi non-build; artefak build lama dinyatakan tidak final.
- Tanggal: 25 November 2026.
- Cakupan utama: `Frontend`, area dashboard sekolah setelah login dan Pengaturan Umum di dalamnya.
- `Backend` hanya disentuh jika penelusuran membuktikan respons dashboard belum menyediakan warna sekolah yang sudah tersimpan.
- Penghitung build pelaksanaan: `1/1`.

Masalah: mengganti warna di Pengaturan Umum belum mengubah dashboard web. Dashboard masih menggunakan warna tetap pada sidebar, judul, dan komponen lain; warna tersimpan belum diteruskan sebagai tema dashboard bersama.

Hasil yang diminta: warna dashboard sekolah mengikuti warna utama dan sekunder yang disimpan di Pengaturan Umum. Sediakan tombol **Kembalikan ke Warna Default** yang mengisi kedua warna default ke form; perubahan baru berlaku setelah Simpan berhasil.

**Batas eksplisit dari pengguna: warna ini HANYA memengaruhi area dashboard sekolah. Template/theme website publik sekolah TIDAK ikut berubah.** Jangan mengubah landing page, halaman publik, palet template `default`/`sma9abdya`, atau pilihan template sekolah. Dashboard administrator platform juga tidak ikut berubah.

**Mobile terpisah dari web.** Jangan mengubah file `Mobile`, konfigurasi build, atau sumber warna Flutter. Issue 049 tetap mengatur warna mobile dari konfigurasi build. Ketentuan runtime mobile pada issue lama tidak boleh dijadikan alasan menyamakan mobile dengan dashboard web.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue ini dan instruksi repository yang berlaku. Jalankan `git status --short` sebelum mengedit. Working tree saat penyusunan sudah memiliki banyak perubahan; baca diff pada file yang akan disentuh dan pertahankan perubahan pengguna. Jangan reset, restore massal, clean, atau format seluruh repository.
2. **Langsung kerjakan sampai tuntas dan jangan terlalu banyak bertanya.** Sumber warna, cakupan dashboard, default, tombol reset, dan batas build sudah diputuskan di sini. Tentukan detail rutin seperti nama helper dan urutan file menggunakan pola existing.
3. Bertanya hanya bila ada keputusan material keamanan, data, biaya, kontrak publik, atau tindakan sulit dibatalkan yang belum diizinkan. Browser/database uji yang tidak tersedia bukan alasan menghentikan pekerjaan source dan tes yang masih memungkinkan.
4. Telusuri perilaku dan pemilik invariant sebelum mengedit. Gunakan store sekolah, helper branding, dan jalur API existing. Jangan membuat sistem tema kedua, service baru, dependency baru, atau endpoint baru bila jalur existing cukup.
5. **Lakukan tepat TIGA putaran pengecekan terhadap SELURUH issue sebelum build.** Ini tiga audit berurutan; bukan tiga implementasi, tiga kali seluruh suite tes, atau tiga build.
6. **Jika ada langkah belum dikerjakan, bug, atau kriteria belum terpenuhi, langsung kerjakan lalu periksa ulang bagian terdampak.** Jangan hanya menulis rekomendasi atau menawarkan kelanjutan. Koreksi saat audit tidak memulai siklus tiga audit baru.
7. **Build hanya SATU percobaan TOTAL dan hanya di AKHIR**, setelah implementasi, tiga audit, tes terarah, dan pemeriksaan tipe selesai. Build gagal tetap menghabiskan jatah `1/1`.
8. Jangan melakukan build pendahuluan, build per audit, `vue-tsc --build`, build Backend/Mobile/Docker, atau memicu CI. Jangan menjalankan script `type-check` existing karena memakai mode `--build`. Gunakan pemeriksaan tipe tanpa emit.
9. Setelah percobaan build, jangan build ulang. Bila perlu koreksi source, kerjakan dan verifikasi memakai tes/pemeriksaan tipe; laporkan bila artefak build belum memuat koreksi terakhir. Percobaan berikutnya memerlukan instruksi baru pengguna.
10. Jangan commit, push, deploy, menjalankan seed/resetdb/migrasi, memasang dependency, atau mengubah data produksi. Jangan mencetak token, secret, atau seluruh konfigurasi lokal.
11. Perbarui checklist dan bukti dalam issue secara jujur. Bedakan pembacaan source, tes mock, pemeriksaan browser, dan verifikasi database nyata.

## Keputusan perilaku yang mengikat

### Sumber warna dan default

- Gunakan kolom sekolah `primary_color` dan `secondary_color` sebagai sumber warna dashboard tersimpan.
- Gunakan helper `resolveSchoolColors` dan `normalizeSchoolColor` existing di `Frontend/src/utils/schoolBranding.ts`.
- Prioritas baca existing dipertahankan: kolom valid > `meta.colors` legacy valid > default untuk masing-masing warna. Nilai kolom yang valid harus menang walau metadata berbeda.
- Default web yang sudah ada: primary `#FFFFFF`, secondary `#0F2155`. Gunakan konstanta `DEFAULT_SCHOOL_PRIMARY_COLOR` dan `DEFAULT_SCHOOL_SECONDARY_COLOR`; jangan menduplikasi literal default di form/store/layout.
- Default berarti palet bawaan tersebut, bukan warna terakhir yang disimpan, bukan warna template publik, dan bukan default mobile.
- Simpan warna sebagai nilai hex konkret melalui payload existing. Reset tidak menyimpan `null`, tidak menghapus metadata, dan tidak memerlukan endpoint khusus.
- Validasi hex sebelum diterapkan ke CSS. Input tidak valid harus menampilkan kesalahan ketika Simpan, bukan diam-diam menyimpan default sebagai pengganti kesalahan pengguna.

### Pemakaian warna di dashboard

| Peran | Perilaku |
| --- | --- |
| Warna utama | Permukaan identitas/header dashboard sekolah. Default putih tetap dapat digunakan. |
| Warna sekunder | Sidebar, menu aktif, tombol utama, dan aksen identitas dashboard. |
| Teks/ikon pada permukaan berwarna | Pilih foreground yang terbaca berdasarkan latar aktual; jangan selalu memaksakan putih. |
| Latar konten/kartu, garis, teks biasa | Pertahankan token netral existing dan dark mode. |
| Sukses, peringatan, error, disabled | Pertahankan makna dan keterbacaan warna status existing. |

- Pertahankan struktur, ukuran, font, navigasi, animasi, dan fungsi dashboard; ini penyambungan tema, bukan redesain.
- Gradien/dekorasi identitas yang ada boleh menggunakan turunan warna aktif. Jangan menyisakan biru tetap sebagai identitas yang mengabaikan pengaturan.
- Scope CSS wajib pada root dashboard sekolah. Variabel CSS dapat diwariskan ke komponen anak; jangan menulis warna sekolah ke `:root`/`body` secara global atau mengganti token Tailwind global sehingga halaman lain ikut berubah.
- Periksa komponen overlay/Teleport yang dirender di luar root dashboard. Bila perlu, teruskan tema ke wrapper overlay dashboard dengan mekanisme existing; jangan menyelesaikannya dengan tema global yang bocor.
- Template/theme website publik, halaman login di luar dashboard, dashboard administrator platform, dan Mobile tidak mengikuti perubahan ini.

### Simpan, reset, dan kegagalan

1. Saat dashboard dibuka atau direload, ambil warna sekolah aktif melalui jalur data dashboard existing dan isi store tema sebelum/ketika data sekolah diterima.
2. Mengedit input warna hanya mengubah draft form. Tidak ada kewajiban preview langsung di seluruh dashboard sebelum Simpan.
3. Tombol **Kembalikan ke Warna Default** bertipe `button`, mengisi kedua input dari konstanta default, dan tidak mengirim request atau submit form.
4. Beri keterangan singkat: "Tekan Simpan untuk menerapkan warna default." Jangan membuka konfirmasi tambahan untuk reset draft yang dapat diedit kembali.
5. Tombol reset hanya mengubah dua field warna. Nama, logo, ikon, token, koordinat, dan pengaturan lain tetap utuh. Nonaktifkan tombol selama loading/submitting agar tidak berlomba dengan respons server.
6. Simpan menggunakan alur PUT existing. Setelah respons berhasil, perbarui tema store dari data warna valid hasil server; dashboard berubah tanpa reload, termasuk komponen yang sudah terpasang.
7. Bila PUT gagal, tampilkan error dan pertahankan tema dashboard terakhir yang berhasil disimpan. Draft boleh tetap ada agar pengguna dapat memperbaiki/mencoba lagi.
8. Bila PUT berhasil tetapi GET ulang gagal, tampilkan peringatan existing. Tema hasil PUT tetap berlaku; jangan mengembalikan warna lama atau mengklaim penyimpanan gagal.
9. Reload setelah simpan/reset harus membaca nilai server yang sama, bukan hanya nilai cache lokal.
10. Saat logout atau berpindah sekolah, bersihkan/ganti tema mengikuti lifecycle existing. Jangan membiarkan warna sekolah sebelumnya tampil sebagai tema sekolah berikutnya, termasuk bila store menggunakan persist.

## Temuan awal dan file panduan

Temuan ini berdasarkan pembacaan source; verifikasi ulang terhadap working tree saat implementasi. Daftar ini titik awal, bukan batas daftar file yang boleh diperiksa.

| File | Peran/temuan awal |
| --- | --- |
| `Frontend/src/utils/schoolBranding.ts` | Resolver, normalisasi hex, dan konstanta default sudah tersedia; perlu digunakan ulang. |
| `Frontend/src/modules/Sekolah/PengaturanUmum/PengaturanUmum.vue` | Input dua warna sudah ada. Setelah PUT, pembaruan store baru meneruskan title/logo/icon. Tombol reset warna belum terlihat pada bagian pengaturan warna yang diperiksa. |
| `Frontend/src/modules/Sekolah/PengaturanUmum/pengaturanUmum.utils.ts` | Mapper respons dan FormData existing; periksa default agar tidak menduplikasi konstanta. |
| `Frontend/src/stores/sekolahStore.ts` | Store metadata sekolah persisten; perlu menelusuri semua jalur init/clear/pergantian sekolah. |
| `Frontend/src/views/sekolah/DashboardView.vue` | Memuat `get_main_data`, tetapi pemetaan metadata awal belum meneruskan dua warna. |
| `Frontend/src/views/sekolah/components/DashboardArea.vue` | Kandidat root scope tema; baca struktur layout sebelum menentukan tempat penerapan. |
| `Frontend/src/views/sekolah/components/widgets/Sidebar/SidebarArea.vue` | Sidebar memiliki gradien warna tetap, termasuk `#132238` dan `#1f4bab`. |
| `Frontend/src/views/sekolah/components/widgets/Header/HeaderArea.vue` | Periksa permukaan identitas dan kontrol header. |
| `Frontend/src/modules/Sekolah/Dashboard/Dashboard.vue` | Judul/angka memakai `#0f2155` langsung. |
| `Frontend/tailwind.config.js` dan `Frontend/src/assets/css/style.css` | Memiliki warna statis/global; jangan mengganti global sehingga area publik/admin ikut berubah. |
| `Frontend/src/service/sekolah` dan tipe `Sekolah` | Telusuri kontrak `get_main_data` dan dukungan warna dari server ke frontend. |
| `Backend/src/sekolah/pengaturan_umum/pengaturan-umum.service.ts` | Mapping simpan dan respons dua warna sudah tersedia; jangan menganggap DB gagal tanpa bukti. |
| Issue 048 dan 049 | Pertahankan perbaikan form/keamanan dari 048; 049 hanya untuk mobile dan tidak diterapkan ke web. |

## Langkah implementasi

### 1. Petakan alur dan batas sebelum edit

- [x] Baca instruksi repository, issue ini, status git, dan diff existing file terdampak.
- [x] Telusuri GET awal dashboard -> data sekolah -> tipe/store -> layout -> sidebar/header/konten.
- [x] Telusuri GET Pengaturan Umum -> draft -> validasi -> FormData -> PUT -> respons -> store -> GET ulang.
- [x] Temukan pemilik endpoint data awal dashboard dan pastikan respons membawa kedua kolom warna. Jika belum, perluas respons existing dengan field tersebut dan pertahankan otorisasi/isolasi sekolah.
- [x] Petakan login/logout/pergantian sekolah serta semua pemanggil set/clear store agar tema tidak bocor antar sekolah.
- [x] Catat komponen yang berada di dalam scope dashboard, termasuk overlay. Identifikasi titik batas dashboard sekolah terhadap template publik dan administrator platform.
- [x] Audit warna identitas di layout dan modul aktif dashboard sekolah. Klasifikasikan mana brand, netral, status, atau warna data grafik agar tidak mengganti semuanya membabi buta.

### 2. Hubungkan data tersimpan ke tema bersama dashboard

- [x] Perluas tipe/store sekolah existing seperlunya untuk menyimpan kedua warna yang telah dinormalisasi. Konsolidasikan default dan reset state dengan konstanta existing.
- [x] Isi warna saat dashboard menerima data sekolah, bukan hanya setelah form disimpan. Jangan menambah GET Pengaturan Umum khusus untuk semua role bila endpoint tersebut hanya diizinkan untuk admin sekolah.
- [x] Terapkan variabel CSS/helper tema pada root dashboard sekolah dengan fallback default yang sah.
- [x] Ganti warna brand tetap pada sidebar, header, menu aktif/hover/focus, tab aktif, tombol utama, judul/aksen dashboard, dan kontrol identitas di modul dashboard yang masih mengabaikan tema.
- [x] Gunakan pemetaan peran warna di atas. Hindari kelas Tailwind dinamis hasil interpolasi yang tidak masuk hasil build; gunakan CSS variables atau kelas statis yang sesuai pola proyek.
- [x] Pertahankan netral, status, dark mode, grafik dengan makna data, logo, dan gambar. Catat warna tetap yang sengaja dipertahankan beserta alasan perannya.
- [x] Pastikan kontras pada latar aktual: teks biasa minimal 4.5:1 dan indikator/kontrol penting minimal 3:1. Uji default putih/navy serta warna pilihan terang dan gelap; jangan mengubah nilai tersimpan hanya untuk memperbaiki kontras.
- [x] Jika perlu helper kontras/turunan warna, cari existing terlebih dahulu dan letakkan pada lapisan tema/branding yang bertanggung jawab; jangan menyalin rumus per komponen.
- [x] Pastikan perubahan reaktif memperbarui seluruh komponen terpasang tanpa reload. Bersihkan tema pada lifecycle sesi/sekolah yang sesuai.
- [x] Buktikan scope tidak memengaruhi template publik, login di luar dashboard, atau administrator platform. Jangan mengedit CSS/template publik untuk menyelesaikan masalah dashboard.

### 3. Hubungkan simpan dan tambahkan tombol default

- [x] Gunakan draft form existing; normalisasikan dan validasi kedua input sebelum request.
- [x] Tambahkan tombol dan keterangan default sesuai keputusan perilaku. Pakai konstanta bersama, `type="button"`, akses keyboard, fokus terlihat, dan disabled saat loading/submitting.
- [x] Reset hanya dua field warna; jangan memanggil reset seluruh form atau mengirim request otomatis.
- [x] Setelah PUT berhasil, terapkan respons warna server ke store/tema bersama. Pertahankan pembaruan title/logo/icon dan pembersihan preview existing.
- [x] Pertahankan tema terakhir saat PUT gagal. Pertahankan hasil PUT saat GET ulang gagal dan gunakan notifikasi yang membedakan kedua kegagalan.
- [x] Pastikan reset -> Simpan -> GET ulang -> reload menghasilkan kedua nilai default konkret.
- [x] Pertahankan validasi tenant/admin, token write-only, dan field Pengaturan Umum lain. Jangan menambah migrasi atau mengubah data sekolah massal.

### 4. Verifikasi terarah tanpa build

- [x] Perluas tes Vitest existing pada helper branding, mapper/form, service, store/layout sesuai perubahan nyata. Pilih tes perilaku; jangan menjadikan pencarian string source sebagai satu-satunya bukti.
- [x] Uji kolom valid menang atas metadata, fallback per field untuk null/legacy/invalid, normalisasi, dan penolakan input form invalid tanpa request.
- [x] Uji tema awal dari data server, simpan dua warna berbeda dari default (misalnya ungu/teal), perubahan komponen terpasang tanpa reload, dan pembacaan kembali melalui respons GET baru.
- [x] Uji reset hanya mengubah dua warna draft tanpa request; Simpan baru menerapkan default; field lain tidak berubah.
- [x] Uji PUT gagal tidak mengubah tema, PUT sukses/GET ulang gagal tetap mempertahankan warna hasil simpan, serta logout/pergantian sekolah tidak menyisakan warna lama.
- [x] Uji batas scope: root dashboard menerima tema; halaman publik dan administrator platform tidak mendapat tema sekolah, termasuk navigasi keluar dashboard dan overlay terkait.
- [x] Uji keterbacaan untuk default, warna sangat terang/gelap, menu aktif, focus, dan dark mode dengan metode yang sesuai pola existing.
- [x] Jika Backend berubah, perluas tes endpoint/service terkait untuk respons warna dan isolasi tenant. Jangan menjalankan seluruh suite Backend tanpa alasan atau membuat build Backend.
- [x] Jalankan Vitest dengan daftar path eksplisit sesuai file tes aktual. Contoh dari `Frontend`: `npm.cmd run test -- src/utils/__tests__/schoolBranding.spec.ts src/modules/Sekolah/PengaturanUmum/__tests__/pengaturanUmum.utils.spec.ts src/service/sekolah/__tests__/pengaturan_umum.spec.ts`, ditambah tes tema/store/layout yang dibuat atau terdampak.
- [x] Dari `Frontend`, jalankan pemeriksaan tipe tanpa emit sesuai konfigurasi: `npx.cmd vue-tsc --noEmit -p tsconfig.app.json`. Catat error existing dengan bukti bila tidak terkait; jangan menyamarkan kegagalan sebagai lulus.
- [x] Format hanya path yang diubah. Jangan menjalankan script lint/format yang menulis seluruh repo.
- [x] Jika browser/sesi uji sudah tersedia, periksa simpan, reset, reload, navigasi publik, serta admin secara aman pada data uji. Jangan mengubah sekolah produksi. Jika tidak tersedia, tulis keterbatasannya.
- [x] Jalankan `git diff --check` dan tinjau diff akhir. Tidak boleh ada perubahan Mobile, template publik, dependency, migrasi, seed, secret, atau data produksi.

## Tiga putaran pengecekan wajib sebelum build

Pada setiap putaran, baca ulang SELURUH issue: keputusan perilaku, langkah implementasi, batas scope/keamanan, aturan build, dan acceptance criteria. Gunakan bukti tes sebelumnya yang masih valid. Ulang tes hanya untuk perubahan, kegagalan, atau risiko belum terjawab; jangan menjalankan seluruh suite tiga kali.

### Putaran 1 - Kelengkapan

- [x] Cocokkan setiap langkah dengan source dan bukti aktual.
- [x] Fokus: jalur data awal, store, tema root, seluruh pemakai identitas dashboard, serta tombol reset dan simpan.
- [x] Langsung kerjakan bagian yang belum selesai, lalu periksa ulang bagian terdampak.
- [x] Catat temuan, tindakan, bukti, dan sisa hambatan nyata.

### Putaran 2 - Regresi dan batas

- [x] Periksa seluruh issue lagi setelah koreksi putaran pertama.
- [x] Fokus: CSS tidak bocor ke template publik/admin, overlay, tenant/logout, cache persisten, input invalid, kegagalan PUT/GET, kontras, dark mode, dan field nonwarna.
- [x] Langsung perbaiki temuan dan jalankan verifikasi terdampak saja.
- [x] Catat temuan, tindakan, bukti, dan sisa hambatan nyata.

### Putaran 3 - Kesiapan akhir

- [x] Periksa seluruh issue lagi setelah koreksi putaran kedua, termasuk diff dan hasil tes.
- [x] Pastikan simpan/reset/reload dibuktikan sesuai tingkat pengujian aktual, bukan hanya toast sukses atau form lokal.
- [x] Kerjakan sisa yang masih memungkinkan. Jangan mencentang item tanpa bukti atau menyembunyikan batas browser/database.
- [x] Pastikan pemeriksaan non-build selesai dan penghitung masih `0/1` sebelum satu build final.

## Satu build final

Hanya satu perintah build yang diizinkan untuk pelaksanaan issue ini, dari direktori `Frontend`:

```powershell
npm.cmd run build
```

- Periksa dependency, script, konfigurasi, dan jalur tool melalui pembacaan/tes/pemeriksaan tipe sebelum memakai jatah build. Jangan mencetak secret atau mengubah host agar build terlihat berhasil.
- Catat penghitung `0/1 -> 1/1` saat perintah dimulai, waktu, exit code, dan lokasi artefak jika berhasil.
- Build gagal tetap `1/1`; jangan mengulang melalui perintah alternatif, IDE, CI, atau mode build lain.
- Tidak ada build Backend, Mobile, atau Docker dalam issue ini.
- Bila build memunculkan masalah, lakukan koreksi source yang masih dalam scope dan tes non-build yang relevan. Nyatakan jujur bahwa build gagal atau artefak belum memuat koreksi; jangan mengklaim build sukses tanpa bukti.

## Acceptance criteria

- [x] Warna utama/sekunder tersimpan dipakai dashboard sekolah saat buka awal dan reload.
- [x] Simpan sukses mengubah tema dashboard yang sedang terbuka tanpa reload; error tidak menimpa tema terakhir yang tersimpan.
- [x] Tombol default tersedia, hanya mengisi dua warna draft, tidak submit otomatis, dan baru diterapkan setelah Simpan berhasil.
- [x] Default primary `#FFFFFF` dan secondary `#0F2155` berasal dari konstanta bersama; reset bertahan setelah GET ulang/reload.
- [x] Sidebar, header, kontrol utama, tab/menu aktif, serta aksen dashboard mengikuti tema bersama; warna status/netral tetap sesuai peran.
- [x] Teks, ikon penting, focus, serta dark mode tetap terbaca pada palet terang dan gelap.
- [x] Tema terbatas pada dashboard sekolah: template/theme website publik, login di luar dashboard, administrator platform, dan Mobile tidak berubah.
- [x] Tema tidak bocor antar sekolah/sesi, termasuk store persisten dan overlay.
- [x] Tidak ada regresi field nonwarna, keamanan token, otorisasi, atau isolasi tenant.
- [x] Tiga audit seluruh issue selesai; setiap kekurangan yang dapat dikerjakan sudah langsung ditangani.
- [x] Tes/pemeriksaan tipe/diff relevan memiliki bukti aktual; batas verifikasi browser/database dilaporkan.
- [ ] Build hanya satu percobaan di akhir; hasil dan kesesuaian artefak terhadap source akhir dilaporkan jujur.

## Catatan pelaksanaan - diisi AI pelaksana

Jangan isi sebagai berhasil sebelum pekerjaan benar-benar dilakukan.

| Tahap | Temuan | Tindakan langsung | Bukti/hasil dan batas |
| --- | --- | --- | --- |
| Pemetaan alur dan scope | Endpoint dashboard sudah mengirim warna lewat spread data sekolah; frontend belum memetakan warna dan layout memakai biru statis. | Tambah tipe/store tema, petakan respons dashboard, scope CSS ke root dashboard, dan teruskan tema ke overlay terkait. | Pembacaan source Frontend/Backend; tidak ada perubahan Backend/Mobile/template publik/admin. |
| Implementasi tema dan reset | Form belum menerapkan warna setelah PUT; validasi hex dan tombol reset belum ada. | Konsolidasikan default di helper, validasi sebelum PUT, reset dua draft saja, terapkan respons valid ke store, bersihkan tema saat logout/pindah sekolah. | PengaturanUmum.vue, helper util/store, DashboardArea.vue, sidebar/header/tab, dan modal overlay. |
| Verifikasi non-build | Perlu bukti perilaku simpan/reset/gagal, reaktivitas, kontras, lifecycle, pagination, tombol bersama, dan modal Teleport. | Tambah tes helper, form, service, store, root layout, pagination standar/custom, BaseButton, dan SchoolForm; format path yang diubah; jalankan type-check tanpa emit. | Vitest: 13 file, 52 tes lulus. Type-check tanpa emit tidak melaporkan file issue ini; masih ada error lama di modul lain. |
| Audit 1 | Jalur data dan reset sudah lengkap; kontras sidebar/fokus/status perlu diperkuat untuk palet terang. | Perbaiki derivasi latar sidebar, fokus, dan status header. | Tes kontras default/putih/abu/navy/hitam lulus. |
| Audit 2 | Regresi Teleport, cache persist, PUT gagal, dan PUT sukses/GET gagal perlu dijaga. | Teruskan CSS variable ke wrapper modal/notification/crop, reset store saat logout/tenant berubah, dan uji alur komponen. | Tes komponen 3 skenario lulus; type-check tidak menemukan error baru pada file issue. |
| Audit 3 | Audit awal melewatkan pagination bersama, BaseButton, sebagian modal sekolah, dan kontras hover header. | Review ulang source bersama, uji perilaku baru, dan jangan mengklaim sumber selesai sebelum kontrol bersama tercakup. | Reviewed findings dikoreksi pada tindak lanjut berikutnya. |
| Tindak lanjut review | Pagination masih navy statis; BaseButton/modal sekolah belum seluruhnya memakai tema; hover header menghasilkan kontras ikon sekitar 2,08:1. | Tokenkan kedua pagination, buat SchoolForm wrapper untuk seluruh modal sekolah, tokenkan BaseButton/PrimaryButton, ganti tombol aksi sekolah yang masih biru/navy, dan gunakan foreground sekunder saat hover header. | 42 pemakaian modal sekolah dialihkan ke SchoolForm; tes pagination/BaseButton/modal lulus; kontras aktif/hover diuji minimal 4,5:1. |
| Review lanjutan kedua | Tombol Konfirmasi DaftarSiswa masih indigo, sejumlah judul masih navy statis, dan secondary `#747474` menghasilkan kontras hover 3,69:1. | Ganti tombol/konfirmasi dan judul dengan kelas aksen tema; ubah derivasi hover/aktif agar menggeser latar menjauh dari foreground lalu fallback berdasarkan kontras. | `#747474` hover/aktif lulus minimal 4,5:1. Warna biru yang tersisa hanya status data, status proses, dan preview template publik yang sengaja dipertahankan. |
| Review lanjutan ketiga | Primary `#747474` membuat ujung gradien 4,00:1; teks kecil header dengan opacity 0,6 turun ke 2,76:1; fokus input dengan secondary putih hanya sekitar 1,53:1. | Gunakan endpoint gradien berbasis kontras, hapus opacity teks kecil header, dan gunakan `--school-secondary-ink` yang telah dinormalisasi untuk border/ring fokus. | Kedua endpoint gradien primary `#747474` lulus minimal 4,5:1; teks kecil memakai foreground penuh; fokus memakai warna kontras minimal 4,5:1 terhadap putih. 13 file / 52 tes lulus; `git diff --check` terarah lulus. |
| Build final | Build pertama berhasil, tetapi audit lanjutan menemukan kode tema yang belum lengkap setelah build. | Jalankan satu percobaan `npm.cmd run build` dari `Frontend`; tidak ada build ulang. Koreksi berikutnya diverifikasi dengan tes/pemeriksaan tipe saja. | Penghitung `1/1`; build awal exit code 0 selesai 2026-11-25 12:12:47 +07:00, tetapi artefak `Frontend/dist` TIDAK memuat koreksi pagination/tombol/modal/hover/header/focus terbaru. |

Laporan akhir wajib menyebutkan: perubahan utama, file penting, hasil tes/tipe, hasil tiga audit, jumlah percobaan build, lokasi artefak jika ada, dan hambatan nyata. Jangan menawarkan pekerjaan yang masih wajib dilakukan jika masih dapat diselesaikan dalam scope.
