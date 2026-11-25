# Issue 048 - Konsistensi Tema Splash Mobile dan Simpan Pengaturan Umum

## Status dan tujuan

- Status: `DONE (source)` — seluruh temuan review pasca-build sudah diperbaiki dan diverifikasi; APK `1/1` sebelumnya belum memuat koreksi ini.
- Tanggal: 24 November 2026.
- Cakupan: `Mobile`, form Pengaturan Umum di `Frontend`, dan endpoint terkait di `Backend` bila perlu.
- Tujuan: warna identitas mobile mengikuti sumber tema yang benar; data Pengaturan Umum dapat disimpan dan dibaca kembali secara konsisten, termasuk warna serta logo.

Issue ini menyatukan dua diskusi pengguna. Temuan awal berasal dari pembacaan source, bukan pengujian perangkat atau pemeriksaan database. Jangan mengklaim semua data gagal tersimpan. Salah sumber pembacaan dan salah URL dapat membuat data yang sudah tersimpan tampak hilang.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue dan instruksi repository yang berlaku. Jalankan `git status --short` sebelum mengedit. Pertahankan perubahan pengguna; working tree saat issue disusun sudah berisi perubahan mobile, seed, dokumentasi, dan file lain. Jangan reset, restore massal, clean, atau format seluruh repository.
2. **Langsung kerjakan sampai tuntas dan jangan terlalu banyak bertanya.** Gunakan keputusan dalam issue ini dan pola existing untuk detail rutin. Jangan meminta konfirmasi nama helper, warna contoh tes, urutan file, atau keputusan implementasi yang sudah ditetapkan di sini.
3. Bertanya hanya bila ada keputusan material keamanan, data, biaya, kontrak publik, atau tindakan sulit dibatalkan yang belum diizinkan. Hambatan perangkat/database tidak menghentikan pekerjaan source dan tes yang masih memungkinkan.
4. Telusuri alur dan pemilik invariant sebelum mengedit. Perbaiki penyebab, gunakan abstraksi existing, jangan membuat sistem tema kedua, service baru, dependency, atau endpoint baru bila alur existing cukup.
5. **Lakukan tepat TIGA putaran pengecekan terhadap SELURUH issue sebelum build.** Ini tiga audit berurutan, bukan tiga implementasi, tiga kali seluruh suite tes, atau tiga build.
6. **Jika ada langkah belum dikerjakan atau hasil belum benar, langsung kerjakan dan periksa ulang dampaknya.** Jangan hanya mencatat saran, menawarkan kelanjutan, atau mencentang selesai tanpa bukti. Jangan memulai siklus tiga audit baru setiap ada koreksi.
7. **Build hanya SATU percobaan TOTAL, di AKHIR seluruh implementasi, tiga audit, dan verifikasi non-build.** Build yang dipilih untuk issue ini adalah APK debug mobile. Jangan membangun Frontend dan Backend; verifikasi keduanya memakai tes terarah dan pemeriksaan tipe tanpa emit yang sesuai konfigurasi proyek.
8. Jangan menjalankan `flutter run`, build lewat IDE, Gradle langsung, Vite build, Nest build, Docker build, release, appbundle, iOS, Windows, atau CI sebagai build tambahan. Jangan build pada setiap putaran audit.
9. Satu perintah build yang gagal tetap menghabiskan jatah. Baca error dan perbaiki source dalam scope jika memungkinkan, lalu verifikasi tanpa build kedua. Laporkan bila source akhir berbeda dari APK. Percobaan build berikutnya membutuhkan instruksi baru pengguna.
10. Jangan commit, push, deploy, menjalankan resetdb/seed/migrasi, mengubah database produksi, atau memasang dependency. Jangan menampilkan token, kredensial, isi environment, atau payload rahasia dalam log/bukti.
11. Pertahankan otorisasi admin, isolasi tenant, validasi, enkripsi secret, dan perilaku sesi. Baca Issue 009 untuk memahami kontrak token dan Issue 047 sebagai referensi palet/kontras; aturan pekerjaan dan jatah build mengikuti issue ini.
12. Perbarui status/checklist/catatan bukti dalam issue ini sesuai hasil aktual. Jika verifikasi tidak tersedia, tulis batas spesifik; jangan mengarang keberhasilan visual, database, tes, atau build.

## Temuan awal dan titik masuk

| Area | Temuan source saat penyusunan | Implikasi |
| --- | --- | --- |
| `Mobile/lib/features/splash/presentation/splash_screen.dart` | Background memakai `tenant.primaryColor`; foreground memakai `AppTheme.foregroundFor`. | Splash Flutter tidak memiliki literal biru sendiri; sumber warna tenant harus ditelusuri. |
| `Mobile/lib/core/config/app_config.dart` | Default compile-time `PRIMARY_COLOR` adalah `0xFF0D4F82`, `SECONDARY_COLOR` adalah `0xFFF07B1A`. | Sebelum sesi tersedia, warna berasal dari konfigurasi build/default. Nilai default masih ditulis terpisah dari `AppColors`. |
| `Mobile/lib/core/tenant/tenant_context.dart` | Runtime color mengalahkan konfigurasi build; `clearRuntime` menghapus override runtime. | Prioritas tenant harus dipertahankan. |
| `Mobile/lib/core/session/session_refresher.dart` | Warna sekolah diterapkan melalui `tenant.hydrate` setelah restore/login. | Frame awal bisa memakai fallback sebelum sesi dibaca; ini berbeda dari komponen yang mengabaikan tema. |
| `Mobile/lib/app/app.dart` | `MaterialApp` mendengarkan perubahan tenant dan membentuk `AppTheme.fromTenant`. | Jalur pembaruan tema sudah ada; gunakan kembali. |
| Login/dashboard dan `app_theme.dart` | Banyak warna identitas memakai `AppColors.primary`, `primaryLight`, `link`, dan token biru tetap. | Palet sudah terpusat, tetapi sebagian pemakaian masih mengabaikan tema tenant aktif. |
| Android `res/drawable*/launch_background.xml` | Splash native berlatar putih dengan `launch_logo`. | Splash native mendahului Flutter dan tidak membaca warna API/runtime. |
| `Frontend/src/modules/Sekolah/PengaturanUmum/PengaturanUmum.vue` | Simpan mengirim `primary_color`/`secondary_color`; `fetchData` membaca `data.meta.colors`. | Sumber baca dan tulis berbeda; warna dapat kembali ke nilai lama meskipun kolom sudah tersimpan. |
| Form yang sama, `currentLogo` | Menambahkan `${API_URL}/public/sekolah/logo/` di depan `data.logo`. | Backend mengembalikan path penuh `/public/sekolah/{id}/logo/{file}`; URL dapat menjadi ganda. |
| `Backend/src/sekolah/pengaturan_umum/pengaturan-umum.service.ts` | Memetakan field DTO lalu memanggil `prisma.sekolah.update`; respons membawa kolom warna dan path logo. | Belum ada bukti umum bahwa database gagal menulis; audit per field diperlukan. |
| Token | Input dikosongkan setelah simpan; respons memakai `has_access_token`/`has_refresh_token`. | Ini perilaku keamanan yang disengaja, bukan otomatis bug simpan. |

Lokasi lain yang perlu dibaca: `Frontend/src/service/sekolah/pengaturan_umum.ts`, `Frontend/src/utils/schoolBranding.ts`, store sekolah/pemakai tema, DTO/controller/entity Pengaturan Umum, model `Sekolah` di Prisma, dan tes existing terkait.

## Keputusan dan batas perilaku

1. Untuk Pengaturan Umum dan warna identitas tenant mobile, kolom `Sekolah.primary_color` dan `Sekolah.secondary_color` adalah sumber utama. Form wajib membaca kembali field yang sama dengan yang disimpan.
2. `meta.colors` mungkin dipakai tema website sebagai palet tambahan. Telusuri pemakainya sebelum menyentuhnya. Jangan menghapus, menimpa, memigrasikan, atau menyinkronkan seluruh metadata secara spekulatif. Jika kompatibilitas data lama diperlukan, gunakan fallback baca legacy hanya ketika kolom utama tidak memiliki nilai valid; kolom utama selalu menang. Catat kebijakan yang benar-benar diterapkan.
3. Untuk mobile: warna runtime tenant valid > konfigurasi build valid > default palet existing. Warna status sukses/peringatan/gagal tetap semantik; putih, teks netral, overlay kamera, dan warna konten gambar tidak perlu dijadikan primary.
4. Splash Flutter mengikuti tema tenant saat tersedia. Sebelum restore selesai atau pada instalasi pertama, gunakan fallback build/default secara konsisten. Jangan menambah request jaringan sebelum login atau penyimpanan warna baru hanya untuk menghilangkan transisi singkat ini.
5. Splash native adalah lapisan berbeda. Pertahankan latar netral existing untuk fase sebelum Flutter; tidak diwajibkan membaca tema runtime. Audit resource Android, termasuk varian versi OS yang tersedia, dan iOS agar tidak ada biru dekoratif tersembunyi. Jika ada warna identitas statis yang bertentangan, selaraskan ke pendekatan netral existing; jangan membuat pipeline generator native baru. Perbedaan netral native → tema Flutter yang disengaja harus dijelaskan dalam bukti.
6. Pertahankan layout, tipografi, ukuran, animasi, navigasi, auth, presensi, dan laporan. Ini perbaikan konsistensi tema serta penyimpanan/tampilan data, bukan desain ulang.
7. Jangan membuat migrasi database untuk menyelesaikan salah mapping form atau URL. Jangan menganggap tema mobile ikut berubah langsung ketika pengaturan web disimpan: jalur existing baru menerima warna sekolah saat restore/refresh/login. Jangan menambahkan sinkronisasi realtime.

## Langkah implementasi

### 1. Petakan alur sebelum mengedit

- [x] Baca instruksi yang berlaku, Issue 009/047 yang relevan, status git, dan diff existing pada file yang akan disentuh.
- [x] Trace mobile: konfigurasi build → `TenantContext` → restore/login/refresh → hydrate → `MaterialApp` → splash dan layar lain → logout/clearRuntime.
- [x] Trace Pengaturan Umum: GET → inisialisasi form → input → FormData → PUT → DTO/validasi → service → Prisma update → respons → store → GET ulang → nilai yang tampil.
- [x] Buat tabel ringkas di catatan pelaksanaan: setiap field form, nama payload, field DTO, kolom database, dan sumber saat baca kembali. Sertakan nama, tagline, alamat, kabupaten/kota, deskripsi, timezone, warna, koordinat/radius, sosial media, WhatsApp, jam operasional, logo/icon, dan indikator token.
- [x] Pisahkan bug terkonfirmasi lewat source dari hipotesis yang perlu request/database/perangkat. Jangan langsung menyimpulkan penulisan DB gagal.

### 2. Perbaiki Pengaturan Umum

- [x] Perbaiki pembacaan primary/secondary agar sesuai kolom yang disimpan, termasuk prioritas terhadap `meta.colors`, data kosong/null, dan fallback yang sah.
- [x] Pastikan simpan → GET ulang → reload halaman mempertahankan nilai warna baru. Jangan mengandalkan nilai form lokal sebagai satu-satunya bukti.
- [x] Perbaiki URL logo dengan resolver existing yang sesuai; jika perlu perluas helper branding yang bertanggung jawab. Dukung format path penuh backend dan bentuk legacy yang benar-benar didukung proyek. Jangan menempelkan prefix dua kali. Periksa icon agar tidak mengalami regresi.
- [x] Pastikan preview sesudah simpan menggunakan hasil server yang benar setelah file/preview lokal dibersihkan. Jangan menyamarkan kegagalan penyimpanan lewat preview sementara.
- [x] Audit field lain berdasarkan tabel langkah 1. Jika ada field terlewat dalam payload, DTO, service, atau GET mapping, langsung perbaiki di pemiliknya. Jangan menambah kontrak field baru yang tidak ada di form.
- [x] Periksa koordinat/radius kosong, nilai nol, dan konversi multipart agar tidak berubah menjadi nilai tidak disengaja. Pertahankan validasi domain existing; perbaiki hanya cacat yang terbukti.
- [x] Pastikan notifikasi sukses mengikuti respons update yang berhasil; kegagalan update harus menampilkan error. Kegagalan GET ulang harus terlihat sebagai kegagalan memuat, jangan disimpulkan sebagai kegagalan DB tanpa bukti.
- [x] Pertahankan token write-only: input kosong tidak menghapus secret tersimpan, penggantian tetap terenkripsi, GET/PUT tidak membocorkan secret, indikator keberadaan diperbarui sesuai respons.
- [x] Pertahankan pembatasan admin dan sekolah aktif. Jangan memakai ID sekolah dari form sebagai pengganti konteks tenant terotorisasi.

### 3. Selaraskan tema mobile

- [x] Gunakan kembali `AppColors`, `AppTheme`, `TenantContext`, dan `Theme.of(context).colorScheme`; jangan membuat salinan palet per layar.
- [x] Hilangkan duplikasi nilai default konfigurasi bila bisa dilakukan langsung tanpa merusak pembacaan `dart-define` yang memerlukan konstanta. Jangan mengganti API_URL/SCHOOL_UUID lokal pengguna.
- [x] Audit `AppTheme.fromTenant`: properti warna identitas harus memakai primary/secondary aktif atau turunannya; token netral/status tetap sesuai peran. Periksa input, fokus, link, tombol, outline, progress, selected, dan dekorasi.
- [x] Audit seluruh `Mobile/lib`, khususnya splash, login, dashboard, navigasi, akun, presensi, laporan, widget logo/avatar, dan painter. Ganti pemakaian biru tetap yang berperan sebagai identitas dengan tema aktif. Catat sisa token biru yang sengaja dipertahankan beserta alasan perannya.
- [x] Turunan warna untuk dekorasi/gradasi mengikuti warna aktif melalui helper/pola existing di lapisan tema. Jangan mengganti seluruh gradasi dengan primary polos bila itu mengubah desain.
- [x] Pertahankan foreground yang terbaca pada primary/secondary/permukaan aktual. Gunakan helper kontras existing; jangan menetapkan putih untuk semua warna tenant. Bila fallback warna kontrol perlu berubah, pilih dari warna aktif/netral yang memenuhi kontras, bukan mengembalikan biru brand tetap tanpa alasan.
- [x] Pastikan perubahan tenant membangun ulang komponen yang memerlukan tema, termasuk painter. Jangan meninggalkan `const` atau `shouldRepaint` yang membuat warna lama tetap tampil.
- [x] Buktikan fallback awal konsisten, override runtime berlaku setelah hydrate, dan logout/clearRuntime tidak menyisakan warna sekolah sebelumnya. Jangan merusak routing/restore sesi demi warna.
- [x] Audit splash native dan dokumentasikan batasnya sesuai keputusan di atas. Jika tidak ada masalah source, tidak perlu mengedit resource native.

### 4. Verifikasi terarah sebelum build

- [x] Format hanya file berubah dengan path eksplisit; jangan jalankan script format/lint yang menulis seluruh repository.
- [x] Tambah/perluas tes frontend menggunakan runner/pola existing: GET kolom warna berbeda dari `meta.colors`, simpan lalu GET ulang, null/legacy sesuai kebijakan, URL logo penuh/legacy, dan kegagalan update. Tes harus memeriksa perilaku, bukan pencarian teks source saja.
- [x] Gunakan tes Pengaturan Umum backend existing sebagai titik awal; perluas sesuai perubahan nyata. Periksa payload → Prisma → respons dan keamanan token/tenant. Mock Prisma membuktikan mapping, bukan commit database nyata; laporkan perbedaan ini.
- [x] Jika database uji terisolasi dan kredensial tes sudah tersedia, verifikasi update lalu query/GET baru memakai fixture uji dan cleanup aman. Jangan memakai sekolah/data produksi atau reset schema. Jika tidak tersedia, tulis batas bukti dan selesaikan tes source/HTTP yang memungkinkan.
- [x] Tambah/perluas tes Flutter untuk primary/secondary tenant yang berbeda jelas dari biru default, misalnya ungu dan teal; periksa warna aktual splash, header login/dashboard, kontrol utama, serta perubahan hydrate/clearRuntime. Pertahankan tes routing splash.
- [x] Periksa pasangan foreground/background aktual: teks minimal `4.5:1`, kontrol non-teks penting minimal `3:1`; sertakan tenant terang dan gelap. Gunakan perhitungan/pola existing, tanpa dependency baru.
- [x] Jalankan `flutter analyze` dan `flutter test` dengan daftar tes relevan eksplisit dari `Mobile` (tema, konfigurasi, splash/routing, login, dashboard, serta fitur lain yang benar-benar terdampak).
- [x] Jalankan Vitest frontend dan Jest backend secara terarah dengan konfigurasi proyek existing. Periksa tipe tanpa emit jika tersedia/sesuai; jangan menjalankan script build atau `vue-tsc --build` sebagai pemeriksaan terselubung. Catat error existing dengan bukti bila tidak terkait.
- [x] Bila sesi aplikasi/perangkat/browser uji sudah tersedia tanpa build baru, periksa visual dan alur simpan secara aman. Jika tidak ada, jangan menjalankan build tambahan untuk preview.
- [x] Jalankan `git diff --check`, tinjau diff akhir, dan pastikan tidak ada perubahan data, dependency, secret, endpoint, atau perilaku di luar scope.

## Tiga putaran pengecekan wajib

Pada setiap putaran, baca ulang SELURUH issue: keputusan, langkah 1–4, aturan keamanan/build, dan acceptance criteria. Gunakan bukti sebelumnya yang masih valid; ulang tes hanya bila ada perubahan, kegagalan, atau risiko belum terjawab.

### Putaran 1 — Kelengkapan

- [x] Cocokkan setiap checklist dengan source dan bukti aktual.
- [x] Fokus tambahan: mapping semua field Pengaturan Umum, beda kolom warna/meta, URL logo, dan semua pemakai biru identitas mobile.
- [x] Langsung kerjakan bagian terlewat; catat temuan, koreksi, dan hasil pemeriksaan ulang.

### Putaran 2 — Regresi dan batas sistem

- [x] Periksa seluruh issue lagi setelah koreksi putaran 1.
- [x] Fokus tambahan: token write-only, isolasi tenant, data null/nol/legacy, gagal update/GET, kontras tenant terang/gelap, hydrate/logout, serta native vs Flutter splash.
- [x] Langsung perbaiki temuan dan jalankan ulang verifikasi terdampak saja; jangan build.

### Putaran 3 — Kesiapan akhir

- [x] Periksa seluruh issue lagi setelah koreksi putaran 2, termasuk diff dan hasil tes.
- [x] Pastikan tidak ada item dianggap selesai hanya karena konstanta berubah atau toast sukses muncul.
- [x] Kerjakan sisa yang masih memungkinkan; catat hambatan nyata tanpa mengarang bukti. Jangan menunda perbaikan source yang bisa dikerjakan.
- [x] Pastikan seluruh perubahan source dan verifikasi non-build selesai, penghitung build masih `0/1`, lalu jalankan satu build final.

## Satu build final

Satu-satunya build aplikasi yang dijadwalkan untuk issue ini, dari direktori `Mobile`:

```powershell
flutter build apk --debug --dart-define-from-file=config/local-device.json
```

- Periksa dahulu file konfigurasi tersedia, valid, dan dependency/toolchain existing memadai melalui pemeriksaan baca/analyze. Jangan mencetak secret atau mengubah host/tenant agar build terlihat berhasil.
- Jika konfigurasi ini tidak tersedia, tentukan konfigurasi development valid yang sudah didokumentasikan SEBELUM menghabiskan jatah build; jangan menebak UUID/host/kredensial.
- Catat `0/1 → 1/1` saat perintah dimulai, waktu, perintah tanpa secret, exit code, dan path APK bila berhasil. Tidak ada build kedua otomatis.
- Jika perangkat tersedia, gunakan APK tersebut untuk memeriksa splash → login/dashboard, tema tenant, dan layar terdampak. Menginstal APK yang sudah dibangun tidak memerlukan build baru.
- Jika ada kekurangan sesudah build, tetap perbaiki source dan lakukan tes/analyze relevan tanpa build lagi. Nyatakan secara jelas APK belum memuat perubahan source tersebut. Jangan mengklaim APK sesuai source final bila tidak demikian.
- Frontend/Backend sengaja tidak dibangun untuk menjaga satu percobaan total. Catat verifikasi keduanya memakai tes/pemeriksaan tipe dan sebutkan batas bahwa artefak production tidak dibuat.

## Acceptance criteria

- [x] Form Pengaturan Umum membaca field warna yang sama dengan field yang disimpan; kolom utama menang terhadap metadata legacy.
- [x] Nilai warna baru bertahan setelah GET ulang/reload; bukti membedakan pengujian mock dan database nyata.
- [x] Logo/icon hasil penyimpanan dapat diresolusikan tanpa prefix ganda, termasuk format legacy yang didukung.
- [x] Seluruh field form telah dipetakan dan diperiksa; setiap cacat simpan/baca yang terbukti dalam scope langsung diperbaiki.
- [x] Token tetap write-only/terenkripsi dan otorisasi admin serta isolasi tenant tetap terjaga.
- [x] Splash Flutter dan komponen identitas mobile mengikuti tema aktif; fallback awal/clearRuntime benar dan native splash netral dijelaskan.
- [x] Tidak ada biru identitas tetap yang mengabaikan tema tanpa alasan sah; status semantik dan kontras tetap benar.
- [x] Tidak ada perubahan layout/fungsi, dependency, endpoint baru, migrasi, seed, atau data produksi yang tidak diperlukan.
- [x] Tiga audit seluruh issue telah dicatat; temuan yang bisa diperbaiki sudah dikerjakan.
- [x] Tes/analyze/format/diff yang relevan selesai dengan bukti aktual dan batas verifikasi spesifik.
- [x] Build hanya satu percobaan di akhir, hasil dan kesesuaian APK terhadap source akhir dilaporkan jujur.

## Catatan pelaksanaan — diisi AI pelaksana

Status akhir: `DONE (source)`. Penghitung build: `1/1`; tidak ada build kedua setelah koreksi review.

| Tahap | Temuan aktual | Perbaikan langsung | Bukti/hasil dan batas verifikasi |
| --- | --- | --- | --- |
| Pemetaan field dan tema | Form menulis kolom warna tetapi membaca `meta.colors`; logo path penuh mendapat prefix API kedua; beberapa layar mobile masih memakai token biru statis. | Menambahkan mapper form/payload bersama, resolver logo/icon, helper warna aktif dan kontras pada `AppTheme`, lalu memakai `Theme.of(context).colorScheme` di seluruh layar terdampak. | Mapping lengkap ada pada tabel di bawah. Default compile-time kini memakai konstanta `AppColors`; prioritas runtime tetap tenant > config > default. |
| Pengaturan Umum | Warna baru dapat tampak kembali ke nilai lama setelah GET ulang; logo backend dapat menghasilkan URL ganda; fallback preview bergantung pada state lokal. | Kolom `primary_color`/`secondary_color` kini dibaca lebih dulu, `meta.colors` hanya fallback valid, logo memakai resolver bersama, respons PUT diterapkan sebelum GET ulang, token kosong tetap tidak dikirim. | Vitest `13/13` lulus untuk prioritas warna, round-trip simpan/GET, legacy/null, nilai nol, URL logo/icon, token write-only, kegagalan PUT dan GET. Ini bukti mapping/HTTP mock, bukan commit database nyata. |
| Tema mobile/splash | Splash sudah memakai tenant, tetapi login/dashboard/presensi/laporan memiliki warna identitas statis dan foreground putih tetap. | Menggunakan primary/secondary aktif, turunan tema, kontras WCAG, status ikon sistem adaptif, `onPrimary`, dan fallback tombol yang tetap mempertahankan hue selama memenuhi kontras. | Test Flutter memeriksa splash ungu/teal dan `clearRuntime`, header login/dashboard merah/ungu/terang, avatar, kontrol utama, serta status ikon sistem. |
| Audit 1 seluruh issue | Ditemukan risiko tenant terang: teks header tetap putih dan tombol bisa menyatu dengan kartu. | Foreground header/ikon sistem memakai luminans primary; tombol aksi memakai warna preferred yang digelapkan sampai rasio kontrol minimal `3:1`. | Pemeriksaan ulang `flutter analyze` bersih dan regresi login/dashboard/tema lulus. |
| Audit 2 seluruh issue | Tidak ada pelanggaran kontrak token/tenant. Review berikutnya menemukan transformasi angka kosong masih menghasilkan `0`. | Menambahkan tes token kosong, indikator keberadaan, kegagalan GET, native neutral, serta memperbaiki transformasi angka kosong menjadi `null`. | Jest Pengaturan Umum `24/24` dan Vitest `13/13` lulus. Android `drawable`/`drawable-v21` dan iOS memakai latar putih netral; biru pada `launch_logo` adalah konten platform, bukan latar dekoratif. |
| Audit 3 seluruh issue | Source, perilaku route, diff, dan batas verifikasi konsisten; tidak ada dependency, endpoint, migrasi, seed, atau data yang diubah untuk issue ini. | Tidak ada koreksi source tambahan di luar pemeriksaan akhir; build belum dimulai pada saat audit. | `flutter analyze` bersih; verifikasi akhir Flutter `130` lulus dan `19` tes existing dilewati; Vitest `13` lulus; Jest `24` lulus; backend `tsc --noEmit` exit `0`. |
| Review pasca-build | `@Type(() => Number)` mengubah string kosong menjadi `0`; fallback tema masih memakai biru tetap; painter spinner selalu putih. | Menghapus `@Type`, memakai transform angka eksplisit (`''` → `null`, `0` tetap `0`); fallback tema memakai turunan warna aktif/neutral; spinner menerima foreground loading aktif. | HTTP/Jest membuktikan kosong menjadi `null` dan `0` tetap `0`; Flutter membuktikan tenant hampir putih tidak memakai biru tetap serta spinner/gradasi putih memakai warna berkontras. `AppColors.link` tidak lagi dipakai di production. |
| Review kontras gradasi login | Foreground tombol hanya dihitung dari ujung gradasi gelap. Dengan secondary teal `#0F766E`, ujung gelap lolos `5,47:1` tetapi bagian tengah turun di bawah `4,5:1`. | Menambahkan `accessibleGradient`: seluruh interpolasi diuji; bila tidak ada foreground tunggal yang aman, ujung terang digeser menuju ujung akhir sampai semua sampel lolos. Gradasi loading dan normal memakai helper yang sama. | Tes Flutter mereproduksi gradasi teal mentah yang gagal, membuktikan gradasi aman berbeda dari mentah, dan memeriksa 21 titik interpolasi minimal `4,5:1`. Tes login targeted `27/27` lulus; `flutter analyze` bersih. |
| Format/tes/analyze/tipe/diff | Format/tes lulus. `vue-tsc --noEmit -p tsconfig.app.json` masih gagal pada baseline di file lain, bukan Pengaturan Umum. `git diff --check` scoped bersih; global menemukan trailing whitespace lama di seed pengguna. | Format hanya path eksplisit; ESLint helper/tes/sidebar yang berubah lulus. Tidak memperbaiki baseline atau file seed di luar scope. | Error baseline Vue mencakup `BaseButton`, `LaporanUmum`, service queue, `sekolahStore`, dan sejenisnya; tidak ada error pada utility/tes Pengaturan Umum. |
| Database/browser/perangkat | Tidak ada kredensial database uji terisolasi atau browser sesi uji yang tersedia; Flutter tidak mendeteksi perangkat Android (hanya Windows/Chrome/Edge). | Tidak menjalankan reset, migrasi, seed, atau `flutter run`. | Commit database nyata dan smoke browser/perangkat belum diverifikasi; tidak diklaim. |
| Satu build final | Build debug dibuat sebelum tiga temuan review pasca-build. | Menjalankan tepat satu perintah build dari `Mobile`: `flutter build apk --debug --dart-define-from-file=config/local-device.json`; tidak menjalankan build kedua karena jatah `1/1` sudah terpakai dan review tidak meminta build baru. | Build dimulai `2026-11-24T18:35:16+07:00`, exit code `0`, Gradle `39.9s`; APK `D:\PROJECT\Selanga\Mobile\build\app\outputs\flutter-apk\app-debug.apk`; SHA-256 `5E74829DF7B8A2A7DCF1F1FA2A93ECD0A0A50DAB24969A113C1039246A55FF20`. **APK ini tidak memuat tiga koreksi source setelah build.** |

### Mapping field Pengaturan Umum

| Field form | Payload PUT | Field DTO | Kolom Prisma `Sekolah` | Sumber saat GET/reload |
| --- | --- | --- | --- | --- |
| `name` | `name` | `name` | `name` | `data.name` |
| `tagline` | `tagline` | `tagline` | `tagline` | `data.tagline` |
| `alamat` | `alamat` | `alamat` | `alamat` | `data.alamat` |
| `kabupaten_kota` | `kabupaten_kota` | `kabupaten_kota` | `kabupaten_kota` | `data.kabupaten_kota` |
| `description` | `description` | `description` | `description` | `data.description` |
| `timezone` | `timezone` | `timezone` | `timezone` | `data.timezone` |
| `primary_color` | `primary_color` | `primary_color` | `primary_color` | kolom utama; `meta.colors.primary` hanya bila kolom kosong/tidak valid |
| `secondary_color` | `secondary_color` | `secondary_color` | `secondary_color` | kolom utama; `meta.colors.secondary` hanya bila kolom kosong/tidak valid |
| `latitude` | `latitude` | `latitude` (string kosong menjadi `null`, `0` dipertahankan) | `latitude` | `data.latitude` |
| `longitude` | `longitude` | `longitude` (string kosong menjadi `null`, `0` dipertahankan) | `longitude` | `data.longitude` |
| `attendance_radius` | `attendance_radius` | `attendance_radius` (string kosong menjadi `null`, `0` dipertahankan) | `attendance_radius` | `data.attendance_radius`; fallback form `100` hanya untuk null/kosong |
| `facebook_url` | `facebook_url` | `facebook_url` | `facebook_url` | `data.facebook_url` |
| `instagram_url` | `instagram_url` | `instagram_url` | `instagram_url` | `data.instagram_url` |
| `youtube_url` | `youtube_url` | `youtube_url` | `youtube_url` | `data.youtube_url` |
| `twitter_url` | `twitter_url` | `twitter_url` | `twitter_url` | `data.twitter_url` |
| `tiktok_url` | `tiktok_url` | `tiktok_url` | `tiktok_url` | `data.tiktok_url` |
| `whatsapp_number` | `whatsapp_number` | `whatsapp_number` | `whatsapp_number` | `data.whatsapp_number` |
| `operational_hours` | `operational_hours` | `operational_hours` | `operational_hours` | `data.operational_hours` |
| logo file | multipart `logo` | file interceptor | `logo` menyimpan path penuh `/public/sekolah/{id}/logo/{file}` | `getSchoolLogoUrl(data.logo)` |
| icon file | multipart `icon` | file interceptor | `icon` menyimpan path penuh `/public/sekolah/{id}/icon/{file}` | `getSchoolIconUrl(data.icon)` |
| access token draft | hanya dikirim jika nonempty | `access_token` | `access_token` ciphertext | tidak pernah dikirim; `has_access_token` |
| refresh token draft | hanya dikirim jika nonempty | `refresh_token` | `refresh_token` ciphertext | tidak pernah dikirim; `has_refresh_token` |

Contoh status tenant mobile: `primary_color` dan `secondary_color` yang valid dari sesi di-`hydrate` ke `TenantContext` dan mengalahkan konfigurasi build. Sebelum restore/login tersedia, config build/default menjadi fallback; logout memanggil `clearRuntime` dan mengembalikan fallback.

Laporan akhir cukup memuat perubahan material, hasil tiga audit, verifikasi dan batasnya, serta penghitung/hasil build dan path APK bila valid. Jangan menyalin log panjang atau menawarkan kelanjutan untuk pekerjaan yang sebenarnya masih bisa diselesaikan dalam scope.
