# Issue 053 - Perbaiki Error Logger saat Simpan Default Warna

## Status dan tujuan

- Status: `DONE` - implementasi, verifikasi non-build, tiga audit, dan satu build Backend final selesai.
- Tanggal: 25 November 2026.
- Cakupan utama: `Backend`, interceptor logging HTTP bersama dan tes regresi Pengaturan Umum.
- Penghitung build implementasi issue ini: `1/1`.

Pengguna menekan Kembalikan ke Warna Default lalu Simpan pada Pengaturan Umum dashboard sekolah. Request ke endpoint berikut gagal:

```text
PUT /sekolah/550e8400-e29b-41d4-a716-446655440000/pengaturan-umum
Content-Type: multipart/form-data; boundary=...

{"message":"Cannot convert undefined or null to object","error":"TypeError"}
```

URL yang dilaporkan: `http://api.sman9abdya.local:3000/sekolah/550e8400-e29b-41d4-a716-446655440000/pengaturan-umum`. Ini konteks laporan, bukan izin mengubah sekolah/database tersebut untuk pengujian.

Tujuan: request simpan default warna berhasil melewati logger dan diteruskan ke parser multipart, validasi, controller, dan service. Logger tidak boleh menggagalkan request hanya karena body belum tersedia. Masking secret dan error domain harus tetap benar.

## Penyebab yang sudah direproduksi

1. `LoggingInterceptor` terdaftar global sebagai `APP_INTERCEPTOR` di `Backend/src/app.module.ts`.
2. `PUT` Pengaturan Umum memakai `FileFieldsInterceptor` pada controller untuk menerima field form dan file logo/icon.
3. Logger global membaca body sebelum interceptor multipart pada route mengisinya. Pada saat itu, `request.body` dapat berupa `undefined` meskipun form yang dikirim pengguna berisi data.
4. `maskSensitiveData(undefined)` mengembalikan `undefined`.
5. Cabang multipart logger menjalankan `Object.keys(maskedBody)` tanpa memastikan nilainya objek.
6. JavaScript melempar `TypeError: Cannot convert undefined or null to object` di `Backend/src/common/interceptors/logging.interceptor.ts`, sekitar baris 33 pada source saat diagnosis.
7. Request terhenti sebelum proses simpan. Ini tidak membuktikan warna default, database, atau tombol reset bermasalah.

Reproduksi lokal sudah dilakukan dengan interceptor asli, context tiruan berisi `method: 'PUT'`, header multipart, dan `body: undefined`. Hasilnya sama persis dengan error pengguna. GET dengan body undefined tidak memicu error tersebut dalam reproduksi ini. Belum ada request terautentikasi ke server pengguna atau perubahan database nyata.

Bug berada pada logger bersama; request multipart lain dapat terdampak. Perbaiki pada pemiliknya, bukan dengan pengecualian URL Pengaturan Umum atau mengubah form menjadi JSON.

## Instruksi wajib untuk AI pelaksana

1. Baca SELURUH issue dan instruksi repository yang berlaku. Jalankan `git status --short`, lalu baca diff file yang akan disentuh. Working tree berisi banyak perubahan pengguna; pertahankan semuanya. Jangan reset, restore massal, clean, atau format seluruh repository.
2. **Langsung kerjakan sampai tuntas dan jangan terlalu banyak bertanya.** Penyebab, target, cakupan, dan batas build sudah jelas. Tentukan nama tes/helper dan detail rutin berdasarkan pola existing tanpa meminta konfirmasi.
3. Bertanya hanya untuk keputusan material keamanan, data, biaya, kontrak publik, atau tindakan sulit dibatalkan yang belum diizinkan. Tidak tersedianya browser/database uji tidak menghentikan perbaikan source dan tes yang bisa dilakukan.
4. Trace alur request dan invariant sebelum edit. Gunakan interceptor, parser multipart, dan tes existing. Buat perbaikan kecil pada lapisan logger; jangan menambah dependency, service, endpoint, atau sistem logging baru.
5. **Lakukan tepat TIGA putaran pengecekan terhadap SELURUH issue sebelum build.** Tiga audit, bukan tiga implementasi, tiga kali seluruh suite tes, atau tiga build.
6. **Jika masih ada langkah belum dikerjakan atau perilaku salah, langsung kerjakan lalu periksa ulang bagian terdampak.** Jangan hanya menulis rekomendasi atau menawarkan kelanjutan. Koreksi tidak memulai siklus tiga audit baru.
7. **Build hanya SATU percobaan TOTAL dan hanya di AKHIR** setelah implementasi, tes, pemeriksaan tipe, dan tiga audit. Build gagal tetap menghabiskan jatah `1/1`.
8. Jangan menjalankan build pendahuluan/per audit, `nest start`, `start:dev`, `start:debug`, build IDE, Frontend/Mobile/Docker build, atau memicu CI. Sebagian perintah start Nest dapat membangun aplikasi sehingga tidak digunakan sebagai cara preview sebelum build final.
9. Setelah satu percobaan build, jangan build ulang. Bila ada koreksi, kerjakan source dan tes non-build, lalu laporkan bahwa artefak belum memuat koreksi. Build tambahan membutuhkan instruksi baru pengguna.
10. Jangan commit, push, deploy, restart server pengguna, menjalankan seed/resetdb/migrasi, memasang dependency, atau mengubah data produksi. Jangan mencetak token, cookie, secret, atau konfigurasi lokal lengkap.
11. Laporkan bukti secara jujur. Tes mock/HTTP terisolasi tidak membuktikan commit database nyata atau server pengguna telah memakai kode baru.

## Batas dan invariant yang harus dipertahankan

- Body yang belum tersedia adalah kondisi normal sebelum parsing multipart. Logger cukup menulis penanda `[Multipart/Form-Data]` bila belum ada field yang aman untuk dicatat; tidak perlu memindahkan parser global atau menunda logging demi menampilkan semua field.
- Guard pemeriksaan objek ditempatkan sebelum operasi yang membutuhkan objek. Nilai `undefined`/`null` tidak boleh mencapai `Object.keys` tanpa perlindungan.
- Jangan mengganti `request.body` dengan `{}` atau memodifikasi body request demi logging. Parser dan controller tetap menerima data asli. Variabel lokal logger boleh dinormalisasi seperlunya.
- Bila body sudah tersedia, masking field sensitif bersarang tetap berjalan sebelum data ditulis ke log. Jangan mencatat body mentah, bearer token, cookie, atau buffer gambar.
- Request harus diteruskan tepat satu kali. Respons downstream tetap utuh. Error validasi, otorisasi, service, dan database tetap diteruskan; jangan menangkap semua error lalu mengembalikan sukses palsu.
- Pertahankan perilaku GET, POST, PUT, PATCH, dan DELETE yang relevan. Perbaikan tidak boleh khusus untuk tombol default atau UUID tertentu.
- Kontrak Pengaturan Umum, FormData, validasi DTO, admin/tenant guard, pemrosesan gambar, dan enkripsi token tetap berlaku.
- Default web tetap primary `#FFFFFF` dan secondary `#0F2155`. Jangan mengubah warna default, desain, atau mekanisme tema untuk menyelesaikan error logger.
- Tema hanya berlaku pada dashboard sekolah sebagaimana Issue 052. Jangan mengubah template publik, administrator platform, atau Mobile.
- Issue ini terpisah dari Issue 052. Satu build yang diizinkan di sini adalah build Backend; jangan memakai issue ini sebagai izin membangun ulang Frontend Issue 052.

## File panduan

| File | Yang perlu diperiksa |
| --- | --- |
| `Backend/src/common/interceptors/logging.interceptor.ts` | Cabang multipart, pemeriksaan body, masking, penerusan request/response/error. |
| `Backend/src/common/interceptors/logging.interceptor.spec.ts` | Sudah ada tes masking secret bersarang untuk JSON; perlu tes regresi multipart. |
| `Backend/src/app.module.ts` | Pendaftaran logger global sebelum pemrosesan multipart route. |
| `Backend/src/sekolah/pengaturan_umum/pengaturan-umum.controller.ts` | PUT memakai FileFieldsInterceptor; file opsional; guard tetap dipertahankan. |
| `Backend/src/sekolah/pengaturan_umum/pengaturan-umum.http.spec.ts` | Fixture HTTP Nest terisolasi dengan JWT uji; saat diagnosis belum memasang logger global sehingga bug ini lolos. |
| `Backend/src/sekolah/pengaturan_umum/pengaturan-umum.service.spec.ts` | Bukti mapping penyimpanan dan keamanan token yang dapat digunakan ulang. |
| `Frontend/src/service/sekolah/pengaturan_umum.ts` dan util form Pengaturan Umum | Baca untuk memastikan kontrak FormData, tidak perlu diubah kecuali ada cacat berbeda yang terbukti dan masih dalam scope. |

## Langkah implementasi

### 1. Trace dan buktikan kegagalan sebelum perbaikan

- [x] Baca instruksi, issue, status git, dan diff file terkait; catat baseline tanpa mencetak secret.
- [x] Trace form reset -> Simpan -> FormData -> logger global -> FileFieldsInterceptor -> DTO -> service -> respons.
- [x] Tambahkan tes unit `PUT` multipart dengan body `undefined` menggunakan interceptor asli dan context tiruan. Pastikan tes gagal pada kode lama karena TypeError yang sama.
- [x] Periksa fixture HTTP existing: aktifkan logger global dalam aplikasi uji dengan urutan yang setara aplikasi sebenarnya. Jangan membuat fixture yang sengaja mengisi body sebelum logger lalu mengklaim bug sudah direproduksi.

### 2. Perbaiki logger pada pemilik invariant

- [x] Lindungi enumerasi field multipart ketika masked body belum tersedia atau bukan objek yang dapat dienumerasi.
- [x] Pertahankan penanda multipart dan masking untuk body yang memang sudah tersedia; jangan berusaha memaksa body tersedia di awal pipeline.
- [x] Jangan mengubah body request, header multipart/boundary, parser, DTO, service, atau form hanya agar logger tidak error.
- [x] Pertahankan response/error logging dan penerusan downstream tepat satu kali.
- [x] Tinjau bagian logger yang berubah agar tidak ada jalan baru yang menulis secret atau buffer file mentah.

### 3. Tes regresi unit dan HTTP

- [x] Uji `PUT` multipart body undefined dan null: tidak throw sinkron, handler dipanggil satu kali, hasil Observable tetap diterima, log berisi penanda multipart.
- [x] Uji multipart objek kosong dan objek berisi field: tidak error; field nonrahasia yang tersedia boleh dicatat.
- [x] Uji multipart dengan token/password bersarang: nilai secret tidak muncul pada log. Pertahankan tes masking JSON existing.
- [x] Uji GET tanpa body dan mutation JSON yang relevan tetap berjalan.
- [x] Uji error downstream tetap diterima pemanggil dengan identitas/status yang sama; tidak diganti respons sukses atau TypeError logger.
- [x] Pada tes HTTP Pengaturan Umum, pasang logger global dan kirim `.field('primary_color', '#FFFFFF')` serta `.field('secondary_color', '#0F2155')` menggunakan Supertest, tanpa file. Gunakan fixture admin/sekolah uji existing.
- [x] Pastikan PUT menghasilkan respons berhasil dan service menerima dua nilai default, sekolah dari konteks tenant terotorisasi, serta file logo/icon yang tidak diberikan tetap opsional.
- [x] Uji GET baru setelah PUT dengan fixture tersimpan terisolasi bila diperlukan untuk membuktikan nilai respons konsisten. Bila service dimock, jelaskan bahwa ini bukti kontrak HTTP, bukan commit database.
- [x] Pertahankan tes role bukan admin, tenant berbeda, validasi warna tidak sah, dan token tidak bocor. Tambah tes hanya bila cakupan existing belum membuktikan perilaku terkait perubahan.
- [x] Bila fixture upload existing tersedia, jalankan tesnya untuk memastikan perbaikan logger tidak mengganggu file; jangan menambah pengolahan gambar baru.

### 4. Verifikasi non-build dan tinjau diff

- [x] Dari `Backend`, jalankan tes terarah dengan path eksplisit menggunakan dependency existing:

```powershell
npx.cmd jest --runInBand src/common/interceptors/logging.interceptor.spec.ts src/sekolah/pengaturan_umum/pengaturan-umum.http.spec.ts src/sekolah/pengaturan_umum/pengaturan-umum.service.spec.ts
```

- [x] Tambahkan path tes lain hanya jika benar-benar terdampak atau hasil tes mengungkap risiko baru. Jangan mengulang seluruh suite tiga kali.
- [x] Dari `Backend`, jalankan pemeriksaan tipe tanpa emit: `npx.cmd tsc --noEmit --incremental false -p tsconfig.json`. Ini bukan `nest build`; catat error existing dengan bukti jika ada.
- [x] Format hanya file yang diubah, menggunakan formatter existing dengan path eksplisit; jangan menjalankan script format/lint yang menulis seluruh repo.
- [x] Jalankan `git diff --check` untuk file terkait dan baca diff akhir. Pertahankan perubahan pengguna di file yang sama.
- [x] Jika browser/sesi dan data uji terisolasi sudah tersedia, periksa Kembalikan ke Warna Default -> Simpan -> GET ulang. Jangan memakai sekolah produksi. Jika tidak tersedia, tulis batasnya dan tetap selesaikan source/tes.

## Tiga putaran pengecekan wajib sebelum build

Baca ulang SELURUH issue pada setiap putaran: penyebab, invariant, langkah, tes, keamanan, acceptance criteria, dan aturan build. Gunakan bukti sebelumnya yang masih valid; ulang tes hanya setelah perubahan, kegagalan, atau risiko belum terjawab.

### Putaran 1 - Kelengkapan

- [x] Cocokkan setiap langkah dengan source dan bukti nyata, terutama body undefined/null sebelum parsing multipart.
- [x] Pastikan tes HTTP memasang logger global sehingga benar-benar mencakup akar bug.
- [x] Langsung kerjakan yang terlewat, verifikasi bagian terdampak, dan catat hasilnya.

### Putaran 2 - Regresi dan keamanan

- [x] Periksa seluruh issue lagi; fokus pada masking secret, body tidak dimutasi, file opsional, role/tenant, dan error downstream.
- [x] Pastikan tidak ada fallback sukses palsu atau perubahan frontend/warna/database yang dipakai menutupi masalah logger.
- [x] Langsung perbaiki temuan dan jalankan tes terdampak saja; catat hasilnya.

### Putaran 3 - Kesiapan akhir

- [x] Periksa seluruh issue lagi setelah koreksi putaran kedua, termasuk checklist, diff, bukti unit/HTTP, dan batas database/browser.
- [x] Kerjakan semua sisa yang masih memungkinkan. Jangan mencentang langkah hanya berdasarkan pesan sukses atau tes tanpa logger.
- [x] Pastikan seluruh verifikasi non-build selesai dan penghitung masih `0/1` sebelum memulai satu build final.

## Satu build Backend di akhir

Satu-satunya perintah build untuk pelaksanaan issue ini, dari direktori `Backend`:

```powershell
npm.cmd run build
```

- Periksa dependency/toolchain/config melalui pembacaan, tes, dan pemeriksaan tipe sebelum memakai jatah build.
- Catat waktu, perintah, perubahan penghitung `0/1 -> 1/1`, exit code, dan path artefak jika berhasil.
- Build gagal tetap `1/1`. Jangan mengulang melalui perintah alternatif, IDE, CI, atau start Nest.
- Bila ada koreksi setelah build, kerjakan dan tes tanpa build ulang; nyatakan artefak belum memuat source terakhir.
- Build lokal tidak berarti server pengguna sudah diperbarui. Jangan restart/deploy tanpa instruksi pengguna.

## Acceptance criteria

- [x] PUT multipart tanpa body pada tahap logger tidak lagi menghasilkan TypeError.
- [x] Simpan dua warna default tanpa logo/icon melewati logger dan mencapai service melalui tes HTTP terisolasi.
- [x] Kedua warna default dan konteks sekolah diteruskan dengan benar; request body tidak dimutasi demi logging.
- [x] Masking secret JSON/multipart bersarang tetap benar; tidak ada token, cookie, atau buffer mentah bocor ke log.
- [x] Handler dipanggil tepat satu kali dan respons/error downstream tetap utuh.
- [x] Guard, validasi, file opsional, kontrak form, dan keamanan token tidak mengalami regresi.
- [x] Tidak ada perubahan tema, Mobile, template publik, dependency, migrasi, seed, atau data produksi untuk memperbaiki bug ini.
- [x] Tiga audit seluruh issue selesai dan kekurangan yang dapat dikerjakan sudah langsung ditangani.
- [x] Tes, tipe, diff, dan batas bukti HTTP/mock/database/browser dilaporkan jujur.
- [x] Build Backend hanya satu percobaan di akhir, dengan hasil dan kesesuaian artefak terhadap source akhir tercatat.

## Catatan pelaksanaan - diisi AI pelaksana

| Tahap | Temuan | Tindakan langsung | Bukti dan batas verifikasi |
| --- | --- | --- | --- |
| Reproduksi dan trace | Tes baru gagal pada source lama dengan `TypeError: Cannot convert undefined or null to object` di `Object.keys(maskedBody)`. | Tambah fixture unit dan HTTP dengan logger global sebelum parser multipart. | Baseline gagal direproduksi secara lokal; tidak ada akses ke server/database pengguna. |
| Perbaikan logger | Body multipart belum tersedia dan Buffer belum memiliki guard yang aman. | Tambah `hasEnumerableFields`, fallback `[No Body]`, dan mask Buffer sebagai `[Buffer]`; body request tidak diubah. | Perubahan terbatas pada `logging.interceptor.ts`; parser, controller, DTO, service, dan form tidak diubah. |
| Tes unit/HTTP dan tipe | Perlu bukti TypeError, masking, body immutability, HTTP global logger, dan regresi. | Jalankan 3 suite terarah dan `tsc --noEmit`; format serta diff check file terkait. | Jest: 3 suite / 34 tes lulus. Type-check tidak melaporkan file Issue 053; error lama di file lain tercatat. Diff check terarah lulus. |
| Audit 1 | Unit, HTTP, logger global, dan jalur default warna tercakup. | Tidak ada kekurangan pada putaran ini. | Unit body undefined/null/empty dan HTTP PUT default lulus. |
| Audit 2 | Buffer belum diuji secara eksplisit; file opsional dan role/tenant sudah tercakup fixture existing. | Tambah tes Buffer dan jalankan ulang unit. | Buffer tersamar `[Buffer]`; role pegawai 403; file logo/icon tetap `undefined`; body tidak dimutasi. |
| Audit 3 | Checklist, diff, tes, dan batas build diperiksa ulang. | Perbarui dokumen dan pertahankan build `0/1` sampai satu percobaan final. | 34 tes lulus; type-check tanpa emit dijalankan; diff terarah bersih; browser/database nyata tidak digunakan. |
| Build final | Source final dan seluruh verifikasi non-build selesai. | Jalankan satu percobaan `npm.cmd run build` dari `Backend`; tidak ada build ulang. | Penghitung `0/1 -> 1/1`; exit code 0; selesai 2026-11-25 13:21:18 +07:00; `Backend/dist/common/interceptors/logging.interceptor.js` (3.920 byte) memuat `hasEnumerableFields`, penanda multipart, dan guard Buffer. Server pengguna belum restart/deploy. |

Laporan akhir menyebutkan penyebab, perubahan, tes/tipe, tiga audit, jumlah percobaan build, path artefak, dan apakah server pengguna sudah atau belum memakai koreksi. Jangan menyatakan masalah server pengguna selesai hanya karena source lokal sudah benar.
