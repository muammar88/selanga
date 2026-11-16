# Issue 005 — Sederhanakan Logo Selanga dan Terapkan Lintas Platform

## Status

`SUPERSEDED — SELESAI DENGAN LOGO YANG DIBERIKAN PENGGUNA`

## Keputusan Akhir Pengguna

Pada 16 November 2026, pengguna menolak arah logo empat kelopak yang dibuat
sebagai interpretasi baru dan meminta logo yang diberikan pengguna dipakai apa
adanya. Arahan ini menggantikan seluruh instruksi untuk membuat brand mark
baru; logo tidak boleh digambar ulang, ditracing, disederhanakan, atau diubah
geometrinya.

Sumber final adalah `C:\Users\ASUS Vivobook\Downloads\Logo Selanga.png`.
File tersebut disalin tanpa perubahan menjadi
`Frontend/src/assets/images/brand/selanga-logo.png` dengan ukuran 754.674 byte
dan SHA-256:

```text
EC6B9C70E4CA3F2DBBF8AA77A127E961C53F393DB611FFD39F7F8D14E3B85099
```

Spesifikasi pembuatan logo baru dan acceptance criteria di bawah dipertahankan
sebagai catatan historis. Kriteria final adalah bagian keputusan pengguna dan
`Laporan Penyelesaian Aktual` di akhir dokumen.

## Ringkasan

Logo Selanga saat ini terlalu kompleks untuk dipakai sebagai identitas utama pada ukuran kecil. Logo memiliki banyak kelopak, gradient, highlight, lengkungan, detail tiga dimensi, dan elemen pixel. Detail tersebut masih terlihat pada ukuran besar, tetapi kehilangan bentuk dan keterbacaan pada navbar, sidebar, login, loading, favicon, dan icon aplikasi mobile.

Buat sistem logo baru yang lebih sederhana dengan tetap mempertahankan karakter bunga/pinwheel dan palet Selanga. Logo baru harus berupa brand mark empat kelopak yang bersih, mudah dikenali, dan tetap terbaca mulai ukuran 16 px.

Logo lama tidak boleh langsung dihapus. Simpan sebagai aset arsip agar dapat dipulihkan dan dibandingkan. Setelah desain baru divalidasi, jadikan brand mark sederhana sebagai sumber identitas platform Selanga pada frontend, favicon, loading, dan aset default aplikasi Mobile.

Issue ini harus diselesaikan sampai seluruh acceptance criteria terpenuhi. Jika masih ada pekerjaan dalam ruang lingkup issue yang belum dikerjakan, AI harus langsung melanjutkannya tanpa menunggu perintah tambahan.

## Instruksi Khusus untuk AI Pelaksana

1. Baca seluruh issue sebelum mengubah file.
2. Audit semua aset dan pemakaian logo platform, favicon, loading, launcher icon, splash, serta fallback tenant sebelum membuat desain baru.
3. Kerjakan secara mandiri dan **jangan terlalu banyak bertanya**. Ikuti spesifikasi visual dan teknis dalam issue ini.
4. Hanya bertanya apabila terdapat keputusan merek yang benar-benar tidak tercakup, konflik dengan logo sekolah milik pengguna, atau tindakan yang berisiko menghapus aset produksi.
5. Jangan berhenti setelah membuat SVG. Selesaikan ekspor raster, favicon, integrasi frontend, fallback Mobile, inspeksi visual, dan dokumentasi.
6. Jangan menimpa logo sekolah/tenant yang berasal dari API, database, upload pengguna, atau konfigurasi white-label.
7. Jangan menggunakan generator gambar AI untuk menghasilkan bentuk final yang tidak deterministik. Logo sederhana harus dibuat sebagai SVG terkontrol agar geometri, warna, dan skalanya dapat diaudit.
8. Jangan menambah dependency runtime hanya untuk menampilkan logo. Frontend dapat memakai SVG secara native; Mobile memakai ekspor PNG karena `flutter_svg` tidak terpasang.
9. Jangan menjalankan production build di tengah pekerjaan.
10. Lakukan **satu fase build final saja** setelah seluruh aset, source, format, pemeriksaan visual, test, analyze, dan validasi selesai.
11. Dalam fase final, setiap target yang benar-benar diperlukan hanya boleh dibangun **satu kali**. Jangan menjalankan frontend build atau Android build tiga kali untuk mencoba-coba.
12. Jika build final gagal, baca seluruh error, perbaiki akar masalah dalam satu rangkaian, lalu ulangi hanya target yang gagal dan hanya jika diperlukan. Catat alasan pengulangan.
13. Periksa status Git dan jangan menimpa perubahan pengguna yang tidak terkait.

## Kondisi Saat Issue Dibuat

### Frontend

- Logo platform kanonis saat ini:

  ```text
  Frontend/src/assets/images/brand/selanga-logo.png
  ```

- Logo tersebut sudah digunakan oleh landing administrator, login administrator, loading screen, sidebar administrator, fallback sidebar sekolah, area pegawai, dan beberapa komponen lain.
- Favicon platform saat ini:

  ```text
  Frontend/public/favicon.ico
  Frontend/public/favicon-32x32.png
  Frontend/public/apple-touch-icon.png
  ```

- `Frontend/index.html` sudah mendeklarasikan favicon dan Apple Touch Icon.
- Halaman sekolah menggunakan icon sekolah dari API dan fallback favicon Selanga.
- Loading administrator dan sekolah berbagi `Frontend/src/components/LoadingScreen.vue` dengan variant yang berbeda.

### Mobile

- Project Flutter tersedia di `Mobile/`.
- `Mobile/pubspec.yaml` sudah mendaftarkan `assets/images/`.
- Tidak ada dependency `flutter_svg`; jangan menambahkannya hanya untuk issue ini.
- Android launcher icon tersedia pada folder `mipmap-*`.
- iOS AppIcon tersedia di `Mobile/ios/Runner/Assets.xcassets/AppIcon.appiconset/`.
- Mobile mendukung branding tenant dan logo sekolah. Logo Selanga baru hanya menjadi identitas/fallback platform, bukan pengganti branding tenant yang valid.

## Tujuan

Setelah issue selesai:

1. Selanga memiliki brand mark sederhana yang terbaca pada 16, 24, 32, 48, 64, dan 180 px.
2. Bentuk logo tetap dapat dikenali sebagai evolusi dari bunga/pinwheel lama.
3. Logo memakai maksimal empat warna utama dan tidak bergantung pada efek 3D.
4. Tersedia SVG kanonis yang mudah diaudit dan diskalakan.
5. Tersedia ekspor PNG transparan untuk kebutuhan raster.
6. Tersedia favicon valid yang berasal dari brand mark sederhana.
7. Frontend menggunakan satu sumber logo platform yang jelas.
8. Wordmark “Selanga” tetap menggunakan Satoshi melalui teks HTML/CSS, bukan teks raster buram.
9. Mobile memiliki fallback/splash/platform icon yang konsisten tanpa menimpa logo tenant.
10. Logo lama disimpan sebagai arsip dan tidak lagi digunakan oleh source aktif setelah migrasi selesai.
11. Tidak ada aset duplikat yang membingungkan tanpa dokumentasi.
12. Build hanya dilakukan pada fase final dan setiap target dibangun maksimal satu kali.

## Prinsip Desain Wajib

### Bentuk utama

Gunakan brand mark **empat kelopak/pinwheel**:

- Empat kelopak tersusun mengelilingi satu pusat.
- Setiap kelopak menggunakan siluet sederhana berbentuk daun/tetesan melengkung.
- Kelopak mengarah searah putaran agar memberikan kesan gerak, konektivitas, dan transformasi.
- Bentuk harus seimbang secara optik, bukan sekadar empat oval yang diputar.
- Gunakan ruang negatif yang cukup di antara kelopak agar tidak menyatu pada ukuran 16 px.
- Gunakan satu pusat lingkaran sederhana untuk menyatukan komposisi.
- Jangan memakai elemen pixel kotak dari logo lama.
- Jangan memakai lebih dari empat kelopak.
- Jangan memakai outline tipis yang akan hilang pada ukuran kecil.

### Palet

Gunakan hanya palet Selanga berikut:

```text
Deep navy  #051E52
Royal blue #075BCB
Cyan       #04AEEA
Gold       #FFC928
Orange     #F59E0B (opsional dan sangat terbatas)
```

Komposisi warna yang direkomendasikan:

- Dua kelopak berwarna royal blue/deep navy.
- Dua kelopak berwarna gold.
- Cyan boleh menjadi aksen kecil atau satu variasi kelopak biru.
- Pusat menggunakan gold atau deep navy, dipilih berdasarkan kontras terbaik.
- Orange hanya boleh muncul sebagai koreksi kecil pada varian raster besar; brand mark dasar SVG sebaiknya tetap flat.

### Larangan visual

Logo final tidak boleh memakai:

- Efek 3D atau bevel.
- Gloss/highlight putih.
- Bayangan di dalam file SVG.
- Blur atau glow.
- Gradient kompleks.
- Detail pixel dekoratif.
- Stroke sangat tipis.
- Foto, tekstur, atau background permanen.
- Tulisan kecil di dalam brand mark.
- Bentuk yang menyerupai logo SantrenSmart atau merek lain.

### Flat versus gradient

Gunakan warna flat sebagai versi utama. Bila gradient benar-benar diperlukan untuk varian pemasaran besar, buat sebagai varian terpisah dan jangan gunakan untuk favicon, sidebar, atau launcher icon.

## Sistem Aset yang Harus Dibuat

### 1. SVG kanonis

Buat:

```text
Frontend/src/assets/images/brand/selanga-mark.svg
```

Ketentuan:

- `viewBox` persegi, disarankan `0 0 64 64`.
- Tidak memiliki width/height tetap yang menghambat scaling.
- Background transparan.
- Gunakan path/geometri sederhana.
- Gunakan `fill` warna brand secara eksplisit.
- Tidak memakai external CSS, font, script, embedded raster, filter, mask kompleks, atau metadata generator berlebihan.
- Tidak mengandung teks.
- Tidak mempunyai area kosong ekstrem yang membuat logo terlihat terlalu kecil.
- Semua bentuk berada dalam viewBox dan tidak terpotong.

### 2. PNG transparan

Buat ekspor dari SVG kanonis, bukan menggambar ulang secara terpisah:

```text
Frontend/src/assets/images/brand/selanga-mark.png
Frontend/public/brand/selanga-mark-64.png
Frontend/public/brand/selanga-mark-192.png
Frontend/public/brand/selanga-mark-512.png
```

Ketentuan:

- `selanga-mark.png` boleh 512x512 sebagai fallback/import raster.
- Seluruh PNG transparan dan berbentuk persegi.
- Gunakan resampling berkualitas tinggi.
- Jangan memperbesar hasil PNG kecil untuk membuat ukuran besar.
- Sumber seluruh ukuran harus SVG yang sama.

### 3. Favicon dan touch icon

Perbarui:

```text
Frontend/public/favicon.ico
Frontend/public/favicon-32x32.png
Frontend/public/apple-touch-icon.png
```

Ketentuan:

- `favicon.ico` valid dan memuat 16x16, 32x32, serta 48x48 bila alat tersedia.
- `favicon-32x32.png` tepat 32x32.
- `apple-touch-icon.png` tepat 180x180.
- Sediakan safe area sekitar 8–12%.
- Jangan sekadar mengganti ekstensi PNG menjadi `.ico`.
- Inspeksi favicon pada background terang dan gelap.
- Jika transparansi membuat icon hilang, gunakan bidang deep navy sederhana khusus touch/launcher icon. Jangan menambahkan background ke SVG kanonis.

### 4. Arsip logo lama

Simpan logo lama sebagai:

```text
Frontend/src/assets/images/brand/archive/selanga-logo-detailed.png
```

Ketentuan:

- Pindahkan/salin dengan aman sebelum mengganti referensi.
- Jangan mengubah isi file arsip.
- Tambahkan README singkat di folder `archive/` yang menjelaskan bahwa aset tersebut adalah logo detail lama dan tidak digunakan oleh UI aktif.
- Jangan menghapus arsip dalam issue ini.

### 5. Wordmark

Jangan membuat teks “Selanga” menjadi PNG. Untuk frontend, bentuk lockup horizontal dari:

- `selanga-mark.svg` sebagai simbol.
- Teks HTML “Selanga” menggunakan Satoshi Bold/Black.
- Sublabel seperti “Administrator” tetap berupa teks HTML bila diperlukan.

Keuntungan pendekatan ini:

- Teks tetap tajam dan aksesibel.
- Tidak perlu membuat banyak aset horizontal.
- Warna wordmark dapat menyesuaikan background.
- Tidak ada masalah font eksternal di dalam SVG `<img>`.

## Invariant Branding dan Multi-Tenant

1. Logo sekolah dari API/upload selalu diprioritaskan pada area tenant.
2. Brand mark Selanga hanya menggantikan identitas platform lama dan fallback tenant.
3. Jangan mengganti logo mitra/sekolah pada marquee landing administrator.
4. Jangan mengganti icon sekolah yang disimpan di backend.
5. Jangan mengubah endpoint logo sekolah.
6. Jangan memasukkan aset tenant tertentu ke source platform.
7. Mobile white-label tetap boleh memakai branding tenant dari build/runtime config.
8. Launcher icon default Selanga tidak boleh dianggap sebagai launcher icon final seluruh tenant; dokumentasikan cara tenant dapat menggantinya pada pipeline white-label mendatang.
9. Alt text harus membedakan “Logo Selanga” dan “Logo {Nama Sekolah}”.

## Langkah Implementasi

### 1. Audit awal

- Baca status Git dan identifikasi perubahan pengguna.
- Cari seluruh aset bernama logo, favicon, icon, splash, AppIcon, dan launcher.
- Cari seluruh import/referensi `selanga-logo`, `/logo.png`, `/logo-blue.png`, favicon, dan fallback platform.
- Periksa `Frontend/index.html`, `LoadingScreen.vue`, login, landing, sidebar, serta theme pegawai.
- Periksa `Mobile/pubspec.yaml`, `tenant_logo.dart`, splash screen, launcher icon Android, dan AppIcon iOS.
- Jangan menjalankan build.

### 2. Arsipkan logo detail lama

- Pastikan file kanonis lama valid.
- Buat folder `brand/archive/` jika belum ada.
- Simpan logo lama dengan nama `selanga-logo-detailed.png`.
- Tambahkan README yang menjelaskan status arsip.
- Verifikasi hash atau ukuran sebelum dan sesudah pemindahan/salinan agar tidak rusak.
- Jangan menghapus file lama sebelum seluruh referensi dimigrasikan.

### 3. Buat SVG brand mark sederhana

- Tulis SVG secara manual dan terkontrol.
- Gunakan empat kelopak dan satu pusat.
- Gunakan palet wajib.
- Mulai dari bentuk paling sederhana yang memenuhi karakter pinwheel.
- Pastikan seluruh path memiliki tepi bersih pada skala kecil.
- Jangan menambah detail hanya karena ruang SVG masih tersedia.
- Validasi file sebagai XML/SVG.
- Pastikan tidak ada script atau referensi eksternal.

### 4. Buat lembar proof visual sebelum integrasi

Buat file bukti atau halaman sementara yang menampilkan brand mark pada:

- 16x16.
- 24x24.
- 32x32.
- 48x48.
- 64x64.
- 180x180.
- Background putih.
- Background warm white.
- Background navy.
- Background hitam/gelap netral.

Periksa:

- Kelopak masih dapat dibedakan.
- Pusat tidak menutup ruang negatif.
- Tidak ada warna yang hilang pada background tertentu.
- Bentuk tidak tampak seperti bintang tajam, kipas biasa, atau simbol merek lain.

Jika perlu koreksi, lakukan pada SVG sumber sebelum membuat seluruh ekspor final. Jangan menjalankan build untuk menguji desain logo.

### 5. Ekspor raster dan favicon

- Gunakan SVG final sebagai satu-satunya sumber.
- Gunakan alat lokal yang sudah tersedia, browser rendering, atau library development yang sudah terpasang.
- Jangan menambah dependency runtime.
- Buat seluruh PNG dan ICO sesuai ukuran.
- Validasi dimensi, mime type, alpha channel, dan kemampuan file untuk dibuka.
- Inspeksi hasil 16px dan 32px secara visual.

### 6. Terapkan pada frontend administrator

Perbarui minimal:

- Landing administrator.
- Login administrator.
- Loading administrator.
- Sidebar administrator.
- Favicon metadata.

Ketentuan:

- Gunakan SVG kanonis untuk UI web bila kompatibel.
- Jangan menambahkan filter brightness/invert yang mengubah warna logo.
- Pertahankan teks “Selanga” dalam HTML/Satoshi.
- Sesuaikan ukuran/padding container bila logo baru mempunyai proporsi berbeda.
- Jangan mendesain ulang kembali halaman yang sudah selesai.

### 7. Terapkan sebagai fallback area sekolah/pegawai

Perbarui seluruh fallback platform yang masih memakai aset detail lama.

Ketentuan:

- Logo sekolah valid tetap prioritas.
- Logo baru hanya muncul ketika logo sekolah kosong/default/gagal.
- Jangan mengganti logo sekolah pada halaman publik.
- Loading school tetap menggunakan variant school.
- Pastikan alt text sesuai sumber logo yang tampil.

### 8. Bersihkan referensi platform lama

- Cari ulang `selanga-logo.png`, `/logo.png`, `/logo-blue.png`, dan nama aset lama lainnya.
- Migrasikan seluruh referensi aktif yang merupakan logo platform.
- Referensi ke file arsip hanya boleh berada pada dokumentasi arsip, bukan UI aktif.
- Jangan menghapus `/logo.png` atau `/logo-blue.png` sebelum pencarian membuktikan tidak dipakai.
- Jika aset lama benar-benar tidak dipakai, boleh dipindahkan ke arsip atau dihapus hanya setelah targetnya dipastikan dan dicatat.

### 9. Terapkan pada Mobile sebagai fallback platform

- Tambahkan PNG brand mark yang sesuai ke `Mobile/assets/images/`.
- Daftarkan aset di `pubspec.yaml` hanya bila pola wildcard/folder saat ini tidak mencakupnya.
- Gunakan brand mark pada splash/configuration fallback yang menampilkan identitas platform.
- `TenantLogo` tetap memprioritaskan logo tenant yang valid.
- Jangan menambah `flutter_svg`.
- Pastikan widget memakai `BoxFit.contain` dan tidak memotong logo.
- Tambahkan fallback error yang aman bila asset/image network gagal.

### 10. Launcher icon Android dan iOS

Gunakan brand mark sederhana sebagai launcher icon default Selanga.

Android:

- Perbarui seluruh `mipmap-mdpi` sampai `mipmap-xxxhdpi` dengan ukuran yang benar.
- Pertahankan nama resource launcher yang sudah dipakai manifest.
- Safe area harus cukup agar adaptive masking tidak memotong kelopak.
- Jangan mengubah application ID atau konfigurasi signing.

iOS:

- Perbarui seluruh file AppIcon yang direferensikan `Contents.json`.
- Pastikan setiap file mempunyai dimensi yang dinyatakan.
- iOS AppIcon tidak boleh memiliki alpha jika validator platform menolaknya; gunakan background deep navy atau warm white khusus icon platform.
- Jangan menjalankan build iOS pada Windows.

Jika repository belum memiliki pipeline generator icon, gunakan script development kecil yang deterministik dan simpan di lokasi tooling yang jelas. Script harus membaca SVG/PNG sumber yang sama, bukan memiliki geometri logo duplikat.

### 11. Dokumentasikan penggunaan logo

Buat dokumentasi ringkas, misalnya:

```text
Docs/Branding/logo-guidelines.md
```

Isi minimal:

- Preview dan lokasi aset kanonis.
- Palet warna.
- Clear space minimum.
- Ukuran minimum 16 px untuk mark.
- Penggunaan mark + wordmark HTML.
- Background yang diizinkan.
- Larangan stretch, recolor sembarang, shadow, dan penambahan efek.
- Perbedaan logo platform dan logo tenant.
- Status logo lama sebagai arsip.
- Catatan launcher icon default dan white-label tenant.

### 12. Pemeriksaan aksesibilitas dan visual

Periksa logo pada:

- Landing navbar sebelum dan sesudah scroll.
- Landing footer.
- Login administrator desktop dan mobile.
- Loading administrator.
- Sidebar administrator expanded/collapsed bila tersedia.
- Sidebar sekolah dengan logo tenant.
- Sidebar sekolah tanpa logo tenant.
- Loading sekolah dengan logo tenant dan fallback.
- Browser favicon.
- Mobile splash/fallback.
- Android launcher preview.

Pastikan:

- Logo tidak terpotong atau gepeng.
- Logo tidak diberi alt text berulang bila berada di samping teks identitas yang sama dan bersifat dekoratif.
- Alt text tersedia bila logo membawa informasi sendiri.
- Warna masih jelas pada background terang dan gelap.
- Tidak ada layout shift material.

## Strategi Test

### Frontend

- Jalankan pencarian referensi logo lama.
- Jalankan Prettier hanya pada file teks yang berubah.
- Jalankan type-check satu kali setelah source stabil.
- Bila type-check global masih memiliki baseline, pastikan tidak ada error baru pada file issue dan catat hasilnya.
- Gunakan dev server untuk screenshot/visual proof tanpa production build berulang.

### Mobile

- Jalankan formatter hanya pada file Dart yang berubah.
- Jalankan `flutter analyze --no-pub` satu kali setelah implementasi stabil.
- Jalankan test terkait tenant logo/splash satu kali.
- Tambahkan test yang membuktikan logo tenant diprioritaskan dan fallback asset Selanga dipakai saat tenant logo tidak tersedia, bila abstraction saat ini memungkinkan.
- Jangan menjalankan emulator atau APK build berulang hanya untuk melihat icon; inspeksi aset lebih dahulu.

## Urutan Verifikasi Hemat Waktu dan Token

Ikuti urutan berikut secara ketat:

1. Selesaikan SVG dan proof ukuran kecil.
2. Finalkan SVG sebelum ekspor raster.
3. Ekspor dan validasi seluruh PNG/ICO/icon platform.
4. Integrasikan seluruh source frontend dan Mobile.
5. Jalankan pencarian final untuk referensi logo lama.
6. Format hanya file teks yang berubah.
7. Jalankan type-check frontend satu kali.
8. Jalankan analyze dan test Mobile satu kali.
9. Lakukan pemeriksaan visual menggunakan dev server/screenshot tanpa production build.
10. Setelah semua pemeriksaan lulus atau baseline telah diklasifikasikan, lakukan **satu fase build final**:
    - `npm run build` dari `Frontend/` maksimal satu kali.
    - `flutter build apk --debug --no-pub` dari `Mobile/` maksimal satu kali jika aset/icon Mobile diubah.
    - Jangan menjalankan `npm run build-only` setelah `npm run build`.
    - Jangan membangun APK, app bundle, release, dan debug sekaligus. Satu APK debug cukup.
    - Jangan menjalankan build iOS pada Windows.

11. Catat setiap perintah, exit code, durasi, dan lokasi artefak.

Jika build final gagal, jangan langsung mengulang. Baca semua error, perbaiki penyebabnya, jalankan pemeriksaan terarah, lalu ulangi hanya target yang gagal bila diperlukan. Pengulangan wajib dijelaskan di laporan aktual.

## Acceptance Criteria Awal (Historis — Tidak Menjadi Kriteria Final)

Bagian ini mendokumentasikan rencana awal yang telah dibatalkan oleh arahan
pengguna. Status centang di bawah tidak boleh ditafsirkan sebagai bukti bahwa
logo interpretatif masih digunakan.

### Desain logo

- [x] Brand mark memakai tepat empat kelopak dan satu pusat sederhana.
- [x] Bentuk mempertahankan karakter bunga/pinwheel Selanga.
- [x] Logo tidak memakai pixel dekoratif, 3D, bevel, glow, blur, atau detail rumit.
- [x] SVG utama memakai warna flat dari palet Selanga.
- [x] Logo dapat dibedakan pada 16, 24, 32, 48, 64, dan 180 px.
- [x] Logo terbaca pada background terang dan gelap.
- [x] Logo tidak menyerupai merek referensi atau merek lain secara jelas.

### Aset

- [x] `selanga-mark.svg` tersedia dan valid.
- [x] SVG tidak mengandung script, raster embedded, font, atau referensi eksternal.
- [x] PNG transparan 64, 192, dan 512 tersedia dengan dimensi benar.
- [x] `favicon.ico` valid dan menampilkan mark baru.
- [x] Favicon 32x32 tersedia.
- [x] Apple Touch Icon 180x180 tersedia.
- [x] Logo detail lama tersimpan di folder archive.
- [x] README arsip menjelaskan status aset lama.
- [x] Guidelines branding tersedia.

### Frontend

- [x] Landing, login, loading, dan sidebar administrator menggunakan brand mark baru.
- [x] Wordmark “Selanga” tetap berupa teks Satoshi.
- [x] Fallback area sekolah/pegawai menggunakan mark baru.
- [x] Logo sekolah dari API/upload tetap diprioritaskan.
- [x] Logo mitra tidak berubah.
- [x] Tidak ada filter CSS yang merusak warna mark.
- [x] Tidak ada referensi UI aktif ke logo detail lama.
- [x] Favicon baru dideklarasikan dengan path yang benar.
- [x] Tidak ada horizontal overflow atau layout shift material akibat logo.

### Mobile

- [x] PNG mark tersedia di `Mobile/assets/images/`.
- [x] Splash/fallback platform memakai mark sederhana.
- [x] Logo tenant tetap diprioritaskan.
- [x] Tidak ada dependency `flutter_svg` baru.
- [x] Android launcher icon memakai mark sederhana dan safe area memadai.
- [x] iOS AppIcon memakai mark sederhana dan seluruh dimensi valid.
- [x] Tidak ada perubahan application ID, signing, atau kontrak tenant.
- [x] Analyze dan test terkait lulus atau baseline diklasifikasikan dengan jelas.

### Verifikasi dan proses

- [x] Proof visual ukuran kecil tersedia.
- [x] Screenshot integrasi frontend dan Mobile tersedia.
- [x] Seluruh file teks yang berubah diformat.
- [x] Tidak ada dependency runtime baru.
- [x] Tidak ada perubahan backend/database/API.
- [x] Type-check frontend tidak mempunyai error baru dari issue.
- [x] Production build dilakukan hanya pada fase final.
- [x] Frontend dibangun maksimal satu kali pada fase final dan berhasil.
- [x] Android debug dibangun maksimal satu kali pada fase final bila Mobile berubah dan berhasil.
- [x] Tidak ada build iOS pada Windows.
- [x] AI menulis laporan penyelesaian aktual berbasis bukti.

## Di Luar Ruang Lingkup

- Mengubah nama “Selanga”.
- Mengubah palet brand utama.
- Membuat maskot atau ilustrasi baru.
- Membuat animasi logo kompleks atau video logo.
- Mengubah logo sekolah/tenant milik pengguna.
- Mengubah logo mitra pada landing.
- Mendesain ulang landing, login, loading, atau dashboard selain penyesuaian ruang logo.
- Mengubah backend, database, atau API branding.
- Mengubah application ID/package name Mobile.
- Menyiapkan signing key produksi atau distribusi store.
- Membuat pipeline white-label launcher icon otomatis lengkap.

## Laporan Penyelesaian yang Wajib Ditulis AI

Saat selesai, tambahkan `Laporan Penyelesaian Aktual` pada issue ini yang berisi:

1. Konsep bentuk final dan alasan penyederhanaannya.
2. Daftar aset SVG, PNG, favicon, Android, dan iOS yang dibuat.
3. Lokasi arsip logo lama.
4. Seluruh area frontend yang dimigrasikan.
5. Cara logo tenant tetap dilindungi.
6. Hasil proof ukuran kecil dan background terang/gelap.
7. Hasil pemeriksaan favicon, loading, sidebar, login, landing, dan Mobile.
8. Hasil type-check, analyze, dan test.
9. Perintah build final, jumlah eksekusi per target, exit code, durasi, dan lokasi artefak.
10. Risiko atau pekerjaan tersisa yang benar-benar material.

Jangan mengubah status menjadi `DONE` atau mencentang acceptance criteria yang belum dibuktikan. Jika pekerjaan masih dapat dilanjutkan dalam ruang lingkup issue, lanjutkan langsung tanpa meminta pengguna mengulangi perintah.

## Laporan Penyelesaian Aktual

### 1. Keputusan dan sumber logo

- Arah logo baru dibatalkan atas arahan eksplisit pengguna.
- Logo yang diberikan disalin tanpa perubahan ke
  `Frontend/src/assets/images/brand/selanga-logo.png`.
- File sumber dan file kanonis memiliki ukuran dan SHA-256 yang sama persis:
  `EC6B9C70E4CA3F2DBBF8AA77A127E961C53F393DB611FFD39F7F8D14E3B85099`.
- Logo memiliki dimensi asli 1312 x 1199 px, alpha channel, dan detail visual
  yang dipertahankan penuh.
- Salinan arsip
  `Frontend/src/assets/images/brand/archive/selanga-logo-detailed.png` identik
  dengan aset kanonis dan tidak direferensikan oleh UI aktif.

### 2. Kriteria final setelah arahan pengguna

- [x] Logo yang diberikan pengguna dipakai apa adanya tanpa dibuat ulang.
- [x] Hash dan ukuran aset kanonis identik dengan file sumber pengguna.
- [x] Tidak ada source aktif frontend atau Mobile yang memakai `selanga-mark`.
- [x] Landing, login, loading, sidebar, dan fallback platform memakai aset logo
      yang diberikan.
- [x] Logo pada navbar landing tidak memiliki background putih.
- [x] Favicon, ikon Android, ikon iOS, dan fallback Mobile diturunkan dari aset
      yang sama.
- [x] Logo tenant/sekolah tetap diprioritaskan dan tidak ditimpa.
- [x] Frontend dan Android debug berhasil dibangun dari aset final.

### 3. Aset yang diperbarui

- Kanonis frontend:
  `Frontend/src/assets/images/brand/selanga-logo.png`.
- PNG publik: 64, 192, dan 512 px.
- `favicon.ico` valid dengan frame 16, 32, dan 48 px.
- `favicon-32x32.png` berukuran 32 x 32 px.
- `apple-touch-icon.png` berukuran 180 x 180 px tanpa alpha.
- Fallback Mobile `Mobile/assets/images/selanga_logo.png`, 512 x 512 px.
- Launcher Android `mipmap-mdpi` sampai `mipmap-xxxhdpi`, masing-masing
  48, 72, 96, 144, dan 192 px.
- Splash Android `launch_logo.png`, 192 x 192 px.
- Seluruh AppIcon iOS sesuai `Contents.json`, termasuk 1024 x 1024 px.
- LaunchImage iOS 168, 336, dan 504 px.
- Generator deterministik:
  `Docs/Branding/generate-brand-assets.mjs`.

Seluruh PNG raster telah diperiksa dimensinya. ICO memiliki header dan tiga
frame 32-bit yang valid. Seluruh AppIcon iOS memiliki dimensi yang cocok dengan
manifest. Launcher Android memakai background warm white dan tidak memiliki
alpha.

### 4. Integrasi frontend dan Mobile

Aset yang sama digunakan pada landing administrator, login administrator,
loading administrator, sidebar administrator, fallback sidebar sekolah, area
pegawai, dan loading tenant. Wordmark tetap berupa teks Satoshi. Logo sekolah
dari API/upload terus diprioritaskan; aset Selanga hanya menjadi fallback saat
logo tenant kosong, default, atau gagal dimuat. Logo mitra dan endpoint logo
sekolah tidak diubah.

Bukti visual tersedia di `Docs/Branding/proof/`:

- `frontend-landing-nav-detailed-1440.png`
- `frontend-login-detailed-1440.png`
- `frontend-login-detailed-390.png`
- `frontend-loading-admin-detailed-1440.png`
- `mobile-splash-fallback-390x844.png`
- `logo-proof-backgrounds.png`
- `logo-proof-light.png`
- `logo-proof-dark.png`

Inspeksi screenshot memastikan logo detail tampil proporsional, tidak gepeng,
dan tidak memiliki bidang putih pada navbar landing. Proof background
menggunakan putih, warm white, navy, dan hitam. Pada ukuran 16 px detail asli
logo tetap mempertahankan karakter pikselnya; ini konsekuensi yang diterima
karena pengguna melarang pembuatan ulang logo.

### 5. Verifikasi

| Pemeriksaan                    | Hasil                                                                                           |
| ------------------------------ | ----------------------------------------------------------------------------------------------- |
| Pencarian source aktif         | Tidak ada `selanga-mark`, `/logo.png`, `/logo-blue.png`, atau `flutter_svg`                     |
| Prettier file frontend terkait | Exit `0`, seluruh file sesuai format                                                            |
| Frontend type-check            | Exit `1` karena baseline global 359 baris; tidak ada error import `selanga-logo` atau aset baru |
| Flutter analyze                | Lulus tanpa issue                                                                               |
| Flutter test                   | 22 test lulus                                                                                   |
| Frontend production build      | Exit `0`; wall-clock 59,24 detik; Vite 55,46 detik                                              |
| Android debug build            | Exit `0`; 34,3 detik; `assembleDebug` 28,0 detik                                                |

Type-check global masih memuat error baseline yang tidak berasal dari perubahan
logo, antara lain konfigurasi DOM library, tipe navigasi lama, dan import
`@/service/logo` pada komponen lama. Error tersebut tidak diubah dalam issue ini.

### 6. Artefak build

- Frontend: `Frontend/dist/`.
- Android:
  `Mobile/build/app/outputs/flutter-apk/app-debug.apk`.
- Ukuran APK: 179.123.270 byte (170,83 MiB).
- SHA-256 APK:
  `19F461903B85F8DC948B4B165BF98E79AB040249299F3740DE232B8DA9177EEC`.

Android debug dibangun satu kali setelah koreksi logo. Frontend production
dibangun satu kali setelah source final stabil.

### 7. Pekerjaan tersisa dan risiko

- Build iOS tidak dijalankan karena environment saat ini Windows. Seluruh
  dimensi dan referensi AppIcon/LaunchImage telah divalidasi secara statis.
- Baseline type-check global masih menjadi pekerjaan teknis terpisah dan bukan
  bagian dari perubahan logo.
- Launcher white-label tenant tetap memerlukan pipeline build tenant tersendiri;
  application ID dan konfigurasi signing tidak diubah.
