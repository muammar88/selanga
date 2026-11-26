# Issue 063 - Tangani kegagalan muat gambar setelah simpan Pengaturan Kartu Siswa

## Status dan tujuan

- Status: `IMPLEMENTASI FRONTEND LULUS BUILD - PERSISTENSI BACKEND BELUM TERVERIFIKASI`.
- Tanggal: 26 November 2026.
- Area: Frontend web sekolah, Pengaturan Kartu Siswa.
- Audit implementasi: `3/3`.
- Percobaan build implementasi issue ini: `1/1`.

Pengaturan dapat berhasil disimpan, tetapi permintaan gambar setelahnya dapat gagal. Saat ini kegagalan tersebut diabaikan sehingga pengguna melihat notifikasi sukses dengan preview gambar kosong, tanpa penjelasan atau cara mencoba lagi. Perbaiki komunikasi status dan pemulihan pemuatan gambar tanpa menyamakan kegagalan preview dengan kegagalan penyimpanan database.

Dokumen ini hanya instruksi implementasi. Pembuatan issue tidak mengubah kode atau menjalankan build. Jatah build issue ini terpisah dari build issue 061.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, `git status --short`, serta diff file sasaran sebelum mengedit. Banyak perubahan lokal berkaitan dengan issue 061 dan 062. Pertahankan pekerjaan tersebut; jangan reset, clean, stash, atau restore massal.
2. **Langsung kerjakan sampai selesai dan jangan terlalu banyak bertanya.** Keputusan perilaku dan cakupan sudah ditentukan di bawah. Jangan meminta konfirmasi untuk mulai, melanjutkan, memperbaiki temuan, menjalankan tes, atau memilih detail UI rutin.
3. Bertanya hanya untuk keputusan material yang belum diizinkan tentang keamanan, data, biaya, produksi, atau tindakan sulit dibalik. Jika browser atau backend pengujian tidak tersedia, lanjutkan bagian independen dan laporkan batas buktinya.
4. Telusuri alur dan invariant sebelum mengedit. Gunakan pemilik state editor serta komponen aset existing. Jangan membuat framework upload atau dependency baru untuk masalah ini.
5. **Setelah implementasi awal, lakukan tepat TIGA putaran pengecekan terhadap seluruh kewajiban issue ini. Pada setiap putaran, jika ada pekerjaan tertinggal atau salah, langsung kerjakan dan verifikasi perbaikannya.** Jangan berhenti pada saran atau daftar temuan.
6. Tiga audit bukan tiga implementasi ulang, bukan kewajiban mengulang seluruh tes tiga kali, dan **bukan tiga build**. Ulang tes hanya jika perubahan, kegagalan, atau risiko baru memerlukannya.
7. **Build hanya SATU percobaan TOTAL di AKHIR**, sesudah implementasi, pemeriksaan non-build, dan tiga audit selesai. Build gagal tetap dihitung `1/1`. Jangan menjalankan build kedua lewat alias, IDE, script lain, atau CI.
8. Build yang diizinkan hanya `npm.cmd run build` dari direktori `Frontend`. Jangan menjalankan `build-only`, `vite build`, atau build Backend, Mobile, APK, Windows, dan Docker. Gunakan dev server untuk browser.
9. Jangan commit, push, deploy, memicu CI, melakukan migrasi/reset database, atau memodifikasi data produksi. Uji persistensi nyata hanya pada lingkungan pengujian yang sudah diizinkan; jika tidak tersedia, nyatakan belum terbukti.
10. Catat bukti nyata, bukan klaim berdasarkan nama fungsi atau class CSS. Jangan menandai selesai penuh bila pekerjaan wajib masih tertinggal atau bukti penting belum tersedia.

## Masalah dan batas bukti awal

Alur source saat issue dibuat:

1. `save()` mengirim FormData melalui `pengaturanKartuSiswaService.update()`.
2. Backend memvalidasi layout/unggahan, menyimpan per sekolah, lalu mengembalikan konfigurasi dan boolean keberadaan aset.
3. `applySaveResponse()` menerapkan respons dan membersihkan file/preview lokal yang telah disimpan.
4. Fungsi tersebut memanggil `void loadAssetPreviews(data)`.
5. `loadAssetPreviews()` mengambil aset yang ditandai ada melalui endpoint blob berotorisasi.
6. Saat permintaan aset gagal, fungsi hanya mengembalikan `{ key, url: null }`. UI tidak membedakan kegagalan dengan kondisi belum ada gambar.
7. Notifikasi simpan sukses tidak mencerminkan kegagalan preview yang terjadi sesudahnya.

Pemeriksaan sebelum issue: 20 tes backend terkait dan 7 tes editor lulus. Tes memakai mock untuk database/service sehingga bukan bukti simpan dan reload database nyata. Tidak ada bukti bahwa semua kegagalan preview berarti database gagal menyimpan.

## Keputusan perilaku

| Kondisi | Perilaku wajib |
| --- | --- |
| Server menyatakan aset tidak ada | Tampilkan “Belum ada gambar”; jangan request aset tersebut. |
| Server menyatakan aset ada dan request berjalan | Tampilkan status pemuatan yang jelas. Jangan menganggap belum ada gambar. |
| Request atau pembacaan gambar gagal | Tampilkan kegagalan pada aset terkait serta tombol “Coba lagi”. Jangan hanya menampilkan placeholder kosong. |
| Sebagian aset gagal | Aset yang berhasil tetap tampil. Jelaskan aset mana yang gagal; jangan blokir seluruh editor. |
| Simpan konfigurasi gagal | Tampilkan error simpan; pertahankan draft, file lokal, dan flag penghapusan untuk percobaan berikutnya. |
| Simpan sukses, gambar gagal dimuat kembali | Tetap akui konfigurasi tersimpan. Tampilkan peringatan persisten bahwa beberapa gambar belum dapat dimuat; sediakan retry. Jangan mengirim simpan kedua secara otomatis. |
| Retry berhasil | Gambar muncul dan error aset tersebut hilang. Error aset lain tetap ada. |
| Retry gagal | Error tetap terlihat, loading berhenti, pengguna bisa mencoba lagi. |
| Pengguna memilih gambar lokal baru atau menghapus aset | Preview mengikuti draft terbaru. Hasil request lama tidak boleh mengembalikan gambar atau error yang tidak lagi relevan. |
| Respons request datang setelah unmount atau batch baru | Abaikan hasil lama dan bebaskan object URL yang tidak digunakan. |

Kalimat yang dapat digunakan: “Pengaturan tersimpan, tetapi beberapa gambar belum dapat dimuat. Coba muat ulang gambar yang gagal.” Jangan menulis “Gagal menyimpan” jika PUT sebenarnya berhasil. Jika notifikasi sukses sudah sempat muncul sebelum GET aset selesai, kegagalan berikutnya tetap wajib menghasilkan peringatan persisten yang terlihat.

## Cakupan dan invariant

1. Berlaku untuk latar depan, latar belakang, tanda tangan, dan stempel; pada pemuatan awal, pemuatan setelah simpan, dan percobaan ulang.
2. Pertahankan endpoint, autentikasi sekolah, otorisasi aset, dan envelope respons existing. Jangan membuat aset privat menjadi URL publik sebagai jalan pintas.
3. Backend tidak perlu diubah kecuali ada bukti kontrak existing menghalangi perbaikan. Jangan mengubah skema, mekanisme simpan database, atau default template untuk memperbaiki status preview.
4. Status loading/error preview merupakan state UI, bukan draft template. Memuat atau mencoba lagi tidak boleh membuat `hasUnsavedChanges` aktif atau mengubah baseline.
5. Jangan mengubah koordinat kartu 648 × 408, skala drag, konten tersimpan, atau desain spacing issue 061.
6. Dukung dua jalur existing: tab dashboard `pengaturan_kartu_siswa` yang memuat editor langsung dan editor di dalam Daftar Siswa. Jangan hanya menguji salah satu jalur dan menganggap keduanya terbukti.
7. Jangan merusak komponen cetak issue 062 yang mungkin memakai renderer/helper sama. Fokus pada pemilik state editor dan panel aset.
8. Request preview gagal tidak boleh menghapus aset server, menandai flag hapus, menjalankan reset, membuang file lokal baru, atau mengirim ulang upload.

## Peta file

| File | Peran |
| --- | --- |
| `Frontend/src/modules/Sekolah/DaftarSiswa/components/PengaturanKartuSiswa.vue` | Pemilik state, `loadAssetPreviews`, versi request, object URL, `applyServerData`, `applySaveResponse`, dan notifikasi simpan. Sasaran utama. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/components/KartuSiswaAssetField.vue` | Tampilkan loading/error/retry per aset dan fallback kosong yang benar. |
| `Frontend/src/service/sekolah/pengaturan_kartu_siswa.ts` | GET/PUT/reset dan GET aset blob berotorisasi. Reuse `getAsset`. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/components/KartuSiswaPreview.vue` | Baca hubungan gambar dengan preview kartu. Ubah hanya jika diperlukan untuk pelaporan gagal decode. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/DaftarSiswa.vue` | Jalur editor di dalam halaman dan penjagaan draft. |
| `Frontend/src/views/sekolah/components/registry/tabComponents.ts` | Jalur tab dashboard langsung. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/__tests__/PengaturanKartuSiswa.editor.spec.ts` | Tes integrasi editor memakai service mock. |
| `Frontend/src/modules/Sekolah/DaftarSiswa/__tests__/KartuSiswaAssetField.spec.ts` | Tes state panel aset, placeholder, serta event retry jika diperlukan. |
| `Backend/src/sekolah/pengaturan_kartu_siswa/` | Acuan kontrak dan batas simpan; jangan mengubah tanpa kebutuhan terbukti. |

## Langkah 1 - Telusuri dan reproduksi kegagalan

1. Baca instruksi repository dan diff terbaru. Source mungkin telah berubah sejak issue dibuat.
2. Telusuri GET pengaturan → boolean aset → GET blob → object URL → panel aset dan preview kartu.
3. Telusuri PUT → respons → penerapan draft → pemuatan ulang aset → notifikasi. Catat kapan baseline berubah dan kapan preview lokal dibersihkan.
4. Baca versi request dan cleanup unmount yang sudah ada. Reuse mekanisme yang cocok; jangan menambah guard duplikat tanpa memahami fungsinya.
5. Reproduksi dengan service mock atau browser stub: PUT berhasil, respons berisi `assets.background_depan: true`, lalu GET aset ditolak. Pastikan dapat menunjukkan masalah sebelum perbaikan melalui tes regresi.
6. Bedakan tiga keadaan: aset belum ada, request gagal, dan blob berhasil diterima tetapi tidak dapat didekode sebagai gambar.

Hasil: penyebab dan batas perubahan jelas, tanpa mengasumsikan database gagal.

## Langkah 2 - Kelola status dan request aset di editor

1. Tambahkan representasi sederhana status per aset: tidak ada, memuat, siap, atau gagal. Pilih struktur paling sesuai dengan state existing; tidak memerlukan service global baru.
2. Status awal diturunkan dari respons server dan draft lokal. Aset `false` tidak perlu diambil. Aset `true` yang gagal harus dapat dibedakan dari aset kosong.
3. Tangkap kegagalan per aset agar satu kegagalan tidak menggagalkan seluruh batch. Simpan error yang aman untuk pengguna; jangan menampilkan token, URL privat, stack trace, atau isi respons sensitif.
4. Lindungi penerapan hasil menggunakan versi request existing, identitas request per aset, atau pola sederhana yang setara. Hasil lama tidak boleh menimpa batch baru, file lokal baru, penghapusan lokal, atau state sesudah reset.
5. Cleanup object URL secara tepat saat diganti, diabaikan karena stale, dihapus dari draft, atau komponen unmount. Jangan revoke URL yang masih dipakai sebagai preview aktif.
6. Jika gambar gagal didekode, laporkan melalui status aset yang sama. Gunakan event/native image decoding yang sesuai; jangan membuat parser gambar sendiri. Error dari elemen gambar lama tidak boleh menandai request baru gagal.
7. Pertahankan draft yang diedit saat PUT berjalan. Menunggu preview tidak boleh menonaktifkan kemampuan mempertahankan perubahan terbaru yang sudah ditangani `applySaveResponse()`.
8. Status/error request aset tidak ikut masuk ke `snapshot()`, payload simpan, atau pembanding dirty-state.

Hasil: error aset memiliki pemilik yang jelas dan aman terhadap hasil request terlambat.

## Langkah 3 - Tampilkan pesan dan sediakan retry yang benar

1. Pada `KartuSiswaAssetField`, tambahkan prop/event minimal untuk status dan retry. Reuse label/deskripsi/tema yang ada.
2. Tampilkan “Belum ada gambar” hanya untuk kondisi kosong. Saat loading atau gagal tanpa gambar, gunakan pesan yang sesuai.
3. Tambahkan tombol “Coba lagi” pada aset gagal. Tombol memakai `type="button"`, label jelas, fokus keyboard terlihat, dan status loading yang dapat diumumkan dengan semantik aksesibilitas yang sesuai.
4. Retry hanya memanggil GET aset terkait. Jangan memanggil PUT, reset, GET konfigurasi penuh yang menimpa draft, atau memuat ulang halaman.
5. Cegah request retry ganda untuk aset sama selama request berjalan. Aset lain tetap dapat digunakan.
6. Retry satu aset tidak boleh mengosongkan preview sukses milik aset lain atau menghapus seluruh daftar error.
7. Saat pengguna memilih pengganti lokal atau menghapus aset, hilangkan pesan lama yang tidak lagi relevan terhadap tampilan draft tersebut. Jangan menampilkan retry aset server yang sedang ditandai untuk dihapus.
8. Bila aset gagal merupakan bagian dari preview kartu, tampilkan peringatan persisten yang terlihat di editor bahwa preview belum lengkap; jangan membiarkan pengguna menganggap tampilan kartu sudah lengkap hanya karena kotak unggahan berada di luar layar.
9. Pastikan pesan dan tombol tidak overflow pada 390 px, tetap terbaca di dark mode, dan mengikuti padding existing.

Hasil: pengguna memahami gambar mana yang gagal dan dapat pulih tanpa kehilangan perubahan.

## Langkah 4 - Selaraskan notifikasi simpan dengan hasil preview

1. Tetapkan sukses/gagal simpan berdasarkan hasil PUT dan bentuk respons yang valid, bukan hasil GET gambar.
2. Jika PUT gagal, gunakan pesan error simpan existing dan pertahankan draft. Jangan menampilkan pesan bahwa data tersimpan.
3. Jika PUT sukses dan preview berhasil, pertahankan notifikasi sukses existing. Jika masih ada draft terbaru yang belum disimpan, pertahankan peringatan perubahan terbaru existing.
4. Jika PUT sukses tetapi aset gagal dimuat ulang, tampilkan peringatan yang mengakui konfigurasi tersimpan sekaligus menjelaskan preview belum lengkap. Jangan menimpa informasi draft terbaru yang belum tersimpan dengan pesan sukses tanpa syarat.
5. Pilih urutan async yang sederhana. Boleh menunggu hasil batch preview atau mengeluarkan peringatan setelahnya; yang wajib adalah error tidak diam-diam hilang, UI tidak tersangkut loading, dan respons lama tidak memunculkan pesan pada editor yang sudah ditinggalkan.
6. Retry berhasil membersihkan peringatan terkait ketika tidak ada kegagalan aset tersisa. Tidak perlu menampilkan ulang notifikasi simpan sukses karena retry bukan proses simpan.
7. Untuk pemuatan awal yang gagal sebagian, tetap tampilkan konfigurasi dan bagian preview yang tersedia, dengan error/retry aset yang gagal. Jangan mengganti seluruh editor menjadi error load konfigurasi.

Hasil: pengguna dapat membedakan data tersimpan, preview belum lengkap, dan perubahan terbaru belum tersimpan.

## Langkah 5 - Tambahkan tes perilaku terarah

Reuse suite existing, service mock, dan fasilitas mount yang terpasang. Gunakan promise yang dapat dikendalikan untuk race condition; jangan menulis tes yang hanya membandingkan class CSS atau snapshot besar.

Kasus wajib:

1. Aset `false`: tidak ada GET aset dan fallback kosong tampil.
2. Aset `true` berhasil: loading berubah menjadi gambar, tanpa fallback kosong atau error.
3. GET satu aset gagal saat load awal: pesan gagal dan retry tampil; aset lain tetap tampil dan editor tetap dapat digunakan.
4. PUT sukses lalu GET aset gagal: konfigurasi dianggap tersimpan, peringatan preview tampil, dan tidak ada PUT kedua otomatis.
5. PUT gagal: draft/file/flag penghapusan tetap ada dan tidak ada pesan simpan sukses.
6. Retry berhasil: hanya GET aset gagal yang diulang, gambar muncul, error terkait hilang, draft dan preview aset lain tetap sama.
7. Retry gagal serta klik ganda: loading selesai, error tetap dapat dipulihkan, dan tidak terjadi request ganda untuk aset sama.
8. Respons retry/batch lama datang setelah pengguna memilih pengganti atau menghapus aset: draft terbaru dan preview efektif tetap benar.
9. Hasil request datang sesudah unmount atau batch baru: tidak menerapkan state/notifikasi lama; object URL yang tidak dipakai direvoke.
10. Blob tidak valid / event error decode: diperlakukan sebagai gagal tampil, bukan sukses preview.
11. Selama PUT berjalan pengguna mengedit field: perubahan terbaru tetap ada sesudah PUT dan pengambilan preview selesai; pesan dirty-state tetap akurat.
12. Pergantian status loading/error/retry tidak mengubah dirty-state. Hapus aset, reset, dan cleanup existing tidak rusak.

Beberapa kasus boleh digabung dalam tes yang tetap mudah dibaca. Mock `getAsset` dengan blob dan mekanisme decode yang sesuai; jangan membiarkan seluruh tes error decode selalu dianggap sukses melalui mock global tanpa tes kegagalannya.

Dari direktori `Frontend`, jalankan:

```powershell
npm.cmd run test -- src/modules/Sekolah/DaftarSiswa/__tests__
npx.cmd vue-tsc --noEmit -p tsconfig.app.json
```

Jangan gunakan `npm.cmd run type-check` karena script saat issue dibuat memakai `vue-tsc --build`. Error tipe existing di luar perubahan harus dipisahkan dari error akibat issue ini. Jika helper/renderer bersama cetak berubah, jalankan tes konsumen terkait yang benar-benar terdampak, tanpa build tambahan.

Hasil: kegagalan dan pemulihan dibuktikan oleh tes perilaku yang relevan.

## Langkah 6 - Verifikasi browser dan batas persistensi

1. Gunakan dev server existing, atau jalankan satu `npm.cmd run dev` jika diperlukan. Jangan build untuk membuka browser.
2. Buka tab dashboard langsung `pengaturan_kartu_siswa`. Periksa juga jalur editor di Daftar Siswa jika masih tersedia.
3. Gunakan stub/intersepsi lokal atau fasilitas pengujian yang tersedia untuk membuat satu GET gambar gagal setelah PUT berhasil. Jangan sengaja merusak berkas/data produksi.
4. Pastikan peringatan simpan/preview dan nama aset yang gagal terlihat; preview aset sukses tetap ada.
5. Pulihkan respons GET lalu klik retry. Pastikan hanya GET aset terkait yang terjadi, pesan gagal hilang, dan isi form tidak berubah.
6. Ulangi kegagalan pada load awal dan pada blob tidak valid. Periksa ukuran desktop dan 390 px, akses keyboard, dan dark mode existing.
7. Bila tersedia lingkungan backend/database pengujian yang diizinkan, lakukan: ubah layout/konten → unggah gambar → simpan → reload → pastikan konfigurasi dan gambar tetap ada. Pisahkan bukti ini dari bukti mock.
8. Jika lingkungan tersebut tidak tersedia, catat persistensi nyata sebagai `BELUM TERVERIFIKASI`. Jangan meminta kredensial produksi, melakukan seed penuh, atau mengklaim mock sebagai bukti database nyata.
9. Simpan bukti relevan di `Docs/Issues/063-evidence/`: minimal gambar kondisi gagal dan sesudah retry, serta catatan jalur, ukuran layar, dan apakah memakai stub. Jangan merekam data siswa nyata, cookie, token, atau kredensial.
10. Jika browser tidak tersedia, tetap selesaikan implementasi dan tes; tandai bukti browser sebagai belum tersedia, bukan lulus.

Hasil: perilaku UI dibuktikan atau keterbatasan verifikasi dijelaskan secara jujur.

## Langkah 7 - Lakukan tepat tiga putaran audit

Pada setiap putaran, cocokkan seluruh langkah dan kriteria penerimaan dengan implementasi; fokus berikut hanya membantu urutan pemeriksaan.

1. **Audit 1/3:** periksa kondisi kosong/loading/siap/gagal, pesan PUT sukses versus GET gagal, retry per aset, dan pemilik state. Langsung kerjakan kewajiban yang belum ada.
2. **Audit 2/3:** periksa partial failure, blob rusak, respons terlambat, perubahan lokal saat request, retry ganda, unmount, object URL, dan dirty-state. Langsung perbaiki kesalahan lalu jalankan tes yang terdampak.
3. **Audit 3/3:** periksa seluruh kewajiban sekali lagi, dua jalur editor, aksesibilitas/responsivitas, regresi simpan/reset, bukti browser, diff akhir, dan catatan keterbatasan. Selesaikan pekerjaan yang masih kurang sebelum build.

Isi tabel audit dengan temuan nyata, perubahan yang dilakukan, serta bukti. Jangan mengulang semua tes jika tidak ada perubahan atau risiko baru. Jika suatu kewajiban tidak dapat dibuktikan karena lingkungan, tulis batasnya secara eksplisit; jangan mengubah tanda belum terbukti menjadi lulus.

## Langkah 8 - Build satu kali di akhir

1. Pastikan implementasi, tes, pemeriksaan tipe tanpa emit, perbaikan temuan, dan ketiga audit telah selesai sebelum build.
2. Dari direktori `Frontend`, jalankan **tepat satu percobaan**:

   ```powershell
   npm.cmd run build
   ```

3. Catat perintah, hasil, dan percobaan `1/1`, termasuk bila gagal. Jangan menjalankan build ulang.
4. Jika gagal, perbaiki penyebab yang ada dalam cakupan bila aman dan gunakan pemeriksaan non-build yang relevan. Laporkan bahwa revisi setelah perbaikan belum tercakup build; jangan mengklaim build final lulus.
5. Setelah build berhasil, hindari perubahan source lagi. Jika harus memperbaiki kegagalan nyata, catat bahwa hasil build sebelumnya belum mencakup revisi terbaru dan jangan memakai build kedua.
6. Perbarui issue dengan file berubah, hasil tes/tipe, tiga audit, satu build, lokasi bukti, dan keterbatasan. Jangan commit/push/deploy.

## Kriteria penerimaan

- [x] Aset kosong, loading, berhasil, dan gagal dapat dibedakan dengan jelas.
- [x] GET aset gagal dan decode gambar gagal tidak lagi diabaikan diam-diam.
- [x] Aset sukses tetap tampil ketika aset lain gagal.
- [x] PUT sukses dengan GET gagal tetap diakui tersimpan dan disertai peringatan preview persisten.
- [x] PUT gagal mempertahankan draft/file/flag dan menampilkan error simpan.
- [x] Retry per aset tersedia, tidak ganda, dan hanya menjalankan GET terkait.
- [x] Retry tidak menimpa draft atau mengosongkan preview aset lain.
- [x] Request lama, penggantian/penghapusan lokal, reset, dan unmount ditangani tanpa state stale atau kebocoran object URL.
- [x] Status preview tidak memengaruhi dirty-state atau payload template.
- [x] Perubahan terbaru saat simpan tetap dipertahankan.
- [x] Endpoint privat, isolasi sekolah, koordinat kartu, spacing, serta konsumen cetak existing tetap sesuai.
- [x] Kedua jalur editor diperiksa, atau keterbatasan akses jalur dicatat.
- [x] Pesan dan retry dapat diakses dengan keyboard serta terbaca pada ponsel dan dark mode.
- [x] Tes perilaku dan pemeriksaan tipe dijalankan, dengan hasil aktual dicatat.
- [x] Bukti browser dicatat sesuai kenyataan; mock tidak diklaim sebagai persistensi database nyata.
- [x] Tiga audit selesai dan seluruh pekerjaan kurang yang ditemukan langsung ditangani.
- [x] Build dicoba hanya sekali pada akhir; hasil dan cakupan revisinya dicatat.

## Catatan pelaksanaan - diisi AI pelaksana

| Pemeriksaan | Status awal | Temuan, tindakan, dan bukti |
| --- | --- | --- |
| Implementasi | Selesai di source | Status per aset `empty/loading/ready/error`, error aman per aset, validasi decode, retry tunggal, object URL cleanup, dan peringatan preview persisten ditambahkan. Status aset tidak masuk `snapshot()`, payload PUT, atau baseline draft. PUT tetap penentu utama keberhasilan simpan; konfigurasi yang tersimpan tidak dilaporkan gagal hanya karena GET preview gagal. |
| Tes perilaku | Lulus | `npm.cmd run test -- src/modules/Sekolah/DaftarSiswa/__tests__`: 8 file, 44 tes lulus. Cakupan mencakup aset false tanpa GET, partial failure, retry berhasil/gagal, retry ganda, PUT sukses lalu GET gagal, PUT gagal dengan file lokal tetap ada, decode rusak, stale response setelah pilihan lokal, hapus/reset/unmount, dirty-state, dan konsumen cetak. |
| Tipe tanpa emit/build | Gagal karena temuan existing | `npx.cmd vue-tsc --noEmit -p tsconfig.app.json` dijalankan sekali. Tidak ada error pada file sasaran Issue 063; error berasal dari CKEditor, Logo, modal PPDB, service auth, store backup, DashboardView administrator, dan icon header lama. |
| Browser / dua jalur editor | Lulus dengan intersepsi lokal | Jalur tab dashboard langsung `pengaturan_kartu_siswa` dan editor di Daftar Siswa keduanya berhasil dibuka. Browser memverifikasi partial failure, aset sukses tetap tampil, retry hanya GET aset terkait, peringatan setelah PUT sukses, decode blob gagal, mode gelap 390 px, dan tidak ada overflow. |
| Persistensi backend nyata | Belum terverifikasi | Pisahkan dari bukti mock/stub. |
| Audit 1/3 | Selesai | Kondisi kosong/loading/siap/gagal, pesan PUT versus GET, retry per aset, dan kepemilikan state diperiksa. Tidak ditemukan kewajiban yang belum diterapkan. |
| Audit 2/3 | Selesai | Partial failure, decode rusak, respons terlambat setelah pilihan lokal/hapus/reset/unmount, retry ganda, object URL stale, serta dirty-state diperiksa dengan tes yang dapat dikendalikan. Tidak ada kebocoran atau penerapan batch lama yang tersisa. |
| Audit 3/3 | Selesai | Seluruh kriteria dan diff file sasaran diperiksa. Kedua jalur editor, aksesibilitas, responsivitas 390 px, dark mode, regresi simpan/reset, dan konsumen cetak lulus pada tes/browser. Persistensi backend tetap dicatat belum terbukti. |
| Build 1/1 | Lulus | `npm.cmd run build` dari `Frontend` berhasil: 8.131 modul ditransformasi dan build selesai dalam 69 detik. Output `dist/` dibuat. Warning existing meliputi aset `pattern1.png` yang diselesaikan runtime, compiler macro `defineProps`/`defineEmits`, dan beberapa chunk di atas 1.000 kB; tidak ada kegagalan build. |

## Hasil implementasi

File yang berubah:

- `Frontend/src/modules/Sekolah/DaftarSiswa/pengaturanKartuSiswa.ts`
- `Frontend/src/modules/Sekolah/DaftarSiswa/components/PengaturanKartuSiswa.vue`
- `Frontend/src/modules/Sekolah/DaftarSiswa/components/KartuSiswaAssetField.vue`
- `Frontend/src/modules/Sekolah/DaftarSiswa/__tests__/PengaturanKartuSiswa.editor.spec.ts`
- `Frontend/src/modules/Sekolah/DaftarSiswa/__tests__/KartuSiswaAssetField.spec.ts`

Bukti browser:

- `Docs/Issues/063-evidence/gagal-muat-1440.png`
- `Docs/Issues/063-evidence/setelah-retry-1440.png`
- `Docs/Issues/063-evidence/gagal-mobile-390-dark.png`
- `Docs/Issues/063-evidence/browser-verification.json`
- `Docs/Issues/063-evidence/browser-verification.mjs`

Catatan bukti:

- PUT hanya terjadi satu kali pada skenario simpan dan tidak terulang setelah retry preview.
- Retry pada aset latar depan hanya menambah request GET `background_depan`.
- Stempel yang berhasil tetap terlihat saat latar depan gagal.
- Persistensi backend/database dan unggahan nyata setelah reload belum dibuktikan; semua respons API browser berasal dari intersepsi lokal.

Laporan akhir cukup menjelaskan perubahan utama, hasil pemeriksaan, tiga audit, satu build, lokasi bukti, dan keterbatasan material. Bedakan status implementasi, bukti browser, dan bukti persistensi nyata; jangan menyatakan semuanya selesai jika salah satunya belum terbukti.
