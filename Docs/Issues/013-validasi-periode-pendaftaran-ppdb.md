# Issue 013 - Validasi Periode Pendaftaran PPDB di Backend

## Status dan Prioritas

- Status: `DONE` - implementasi, regresi penghapusan alur, dan build final selesai.
- Severity: `HIGH`.
- Label audit: `PPDB-SCHEDULE`.
- Tanggal penyusunan: 19 November 2026.
- Cakupan: validasi jadwal pendaftaran publik dan tambah pendaftar oleh admin sekolah, serta validasi konfigurasi tanggal PPDB.

## Tujuan

Backend hanya menerima pendaftaran baru apabila PPDB milik sekolah terkait berstatus aktif dan tanggal saat submit berada dalam jadwal pendaftaran. Aturan wajib berlaku saat API dipanggil langsung tanpa frontend, termasuk endpoint tambah pendaftar admin sekolah. Perubahan jadwal yang sudah tersimpan menjadi acuan request berikutnya.

## Instruksi Wajib untuk AI Pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Pertahankan perubahan pengguna yang tidak terkait; jangan reset, clean, stash, atau menimpanya.
2. **Langsung kerjakan implementasi sampai selesai dan jangan terlalu banyak bertanya.** Keputusan bisnis tersedia di bawah. Putuskan detail rutin menggunakan pola repository, tanpa bertanya tentang nama helper, import, fixture, atau penyesuaian mock.
3. Jika masih ada pekerjaan atau checklist dalam cakupan yang belum selesai dan dapat dikerjakan, **langsung kerjakan**. Jangan berhenti pada rencana, implementasi sebagian, atau tawaran untuk mengerjakan tes nanti.
4. Tanyakan hanya untuk keputusan material yang belum tercakup, akses yang benar-benar menghalangi, atau tindakan produksi/data yang sulit dibalik. Jika satu langkah terhalang lingkungan, lanjutkan pekerjaan independen dan catat hambatannya.
5. Gunakan mekanisme terkecil yang sesuai arsitektur. Jangan menambah dependency tanggal, service generik, konfigurasi zona waktu dinamis, bypass admin, atau refactor besar yang tidak diperlukan.
6. Jangan mengakses database produksi, mengubah data lama otomatis, deploy, commit, atau push. Gunakan fixture dummy dan database pengujian terisolasi jika diperlukan.
7. **Jalankan build backend satu kali saja, di paling akhir setelah seluruh edit, tes, pemeriksaan statis, dan review selesai.** Jangan build saat investigasi atau setelah tiap tahap. Jangan menjalankan tiga rangkaian build. Jangan menjalankan build frontend karena implementasi utama issue ini berada di backend.
8. Jika build final gagal, jangan mengulang build otomatis. Diagnosis dan perbaiki penyebab dalam cakupan, gunakan pemeriksaan tanpa emit bila diperlukan, lalu laporkan bahwa build final gagal dan belum diverifikasi ulang. Jangan mengklaim build berhasil.
9. Jangan mengklaim tes, reproduksi runtime, atau build sudah berhasil tanpa bukti aktual. Isi bagian hasil pelaksanaan dengan perintah, hasil, dan pekerjaan tersisa.

## Fakta Awal dan Batas Bukti

1. Endpoint publik adalah `POST /sekolah/:uuid/public/ppdb/register`, pada `Backend/src/public/ppdb/ppdb.controller.ts`.
2. `PpdbPublicService.registerInternal()` di `Backend/src/public/ppdb/ppdb.service.ts` mengambil PPDB dengan filter ID, sekolah, dan `active: true`. Query hanya memilih `id` dan `sekolah_id`; tidak mengambil atau memeriksa `start_date` dan `end_date`.
3. Setelah pemeriksaan sekolah, jalur, duplikasi, dan JSON, alur publik menyimpan berkas lewat `saveValidatedFiles()` kemudian membuat record `pendaftarPpdb`. Belum ada pemeriksaan tanggal pada alur tersebut.
4. Endpoint internal `POST /sekolah/:uuid/pendaftar-ppdb` dilindungi `JwtSekolahAuthGuard`. `CreatePipe` hanya memastikan PPDB berada pada sekolah yang sesuai; `PendaftarPpdbService.create()` belum memeriksa status aktif atau jadwal.
5. Pencarian source menemukan dua lokasi pembuatan pendaftar tersebut. Periksa ulang saat implementasi agar endpoint tambahan yang baru ditambahkan tidak terlewat.
6. `Backend/src/sekolah/ppdb/ppdb.service.ts` mengelola konfigurasi, termasuk konversi input dengan `new Date(...)`. File ini bukan lokasi submit publik.
7. Model `Ppdb` pada `Backend/prisma/schema.prisma` menyimpan kedua tanggal sebagai `DateTime @db.Date`: tanggal kalender tanpa jam, bukan timestamp penutupan.
8. DTO konfigurasi saat penyusunan hanya memeriksa tanggal sebagai string tidak kosong. Belum ada validasi tanggal kalender ketat atau urutan mulai <= selesai pada service yang dibaca.
9. `Frontend/src/themes/sma9abdya/components/PPDB/usePpdbData.ts` sudah menghitung status jadwal, tetapi menggunakan waktu browser. Ini tidak melindungi API dan bukan sumber otoritatif backend.
10. `PrismaService` yang dibaca tidak menambahkan pemeriksaan jadwal otomatis.
11. Temuan terkonfirmasi melalui penelusuran source. Belum ada reproduksi runtime, audit database produksi, atau bukti insiden produksi dalam penyusunan issue ini.

## Keputusan Bisnis dan Invariant

| Aspek | Aturan yang harus diterapkan |
| --- | --- |
| Zona waktu | WIB, `Asia/Jakarta`, tanpa mengikuti zona waktu OS/server/browser |
| Sumber waktu | Jam server; abaikan tanggal/waktu kiriman klien untuk keputusan jadwal |
| Sumber konfigurasi | Database pada setiap submit, dibatasi sekolah dan ID PPDB; jangan cache jadwal |
| Status aktif | `active: true` wajib, tetapi tetap harus memenuhi jadwal |
| Tanggal buka | Mulai pukul 00.00 WIB pada `start_date` |
| Tanggal tutup | Seluruh hari `end_date` masih menerima; ditutup tepat pukul 00.00 WIB hari berikutnya |
| Periode satu hari | Sah jika `start_date = end_date` |
| Cakupan | Pendaftaran publik dan tambah pendaftar oleh admin; tidak ada pengecualian admin |
| Sebelum buka | HTTP 400, pesan `Pendaftaran PPDB belum dibuka.` |
| Setelah tutup | HTTP 400, pesan `Pendaftaran PPDB sudah ditutup.` |
| PPDB tidak aktif | HTTP 400 dengan pesan bisnis yang jelas; jangan menerima pendaftaran |
| Data jadwal rusak | Tolak secara aman dengan HTTP 400; jangan menganggap jadwal terbuka |
| Jadwal berubah | Request berikutnya membaca jadwal terbaru yang sudah commit |
| Update berjalan bersamaan | Keputusan memakai snapshot konfigurasi yang dibaca pada validasi submit. Tidak perlu mengunci konfigurasi sampai upload selesai; perubahan setelah pembacaan berlaku untuk submit berikutnya |
| Operasi setelah pendaftaran | Cek status, daftar/detail, akses berkas berizin, dan proses kelulusan tidak diblokir hanya karena jadwal berakhir |

Contoh: jadwal 1–30 Juni 2026 menerima mulai `2026-05-31T17:00:00.000Z` dan menolak mulai `2026-06-30T17:00:00.000Z`. Pada `2026-06-30T16:59:59.999Z` masih boleh. Semua contoh tersebut menggunakan WIB = UTC+07:00.

## File yang Perlu Dibaca

| File/kelompok | Tujuan |
| --- | --- |
| `Backend/src/public/ppdb/ppdb.controller.ts`, `ppdb.service.ts`, `ppdb.module.ts` | Endpoint publik, alur validasi, penyimpanan berkas dan pendaftar |
| `Backend/src/public/ppdb/ppdb.http.spec.ts` | Perluas tes HTTP asli dengan Prisma mock dan storage pengujian |
| `Backend/src/public/ppdb/ppdb-storage.service.ts` | Pertahankan keamanan upload dan pembersihan berkas saat gagal |
| `Backend/src/sekolah/pendaftar_ppdb/pendaftar_ppdb.controller.ts`, `pendaftar_ppdb.service.ts`, `pendaftar_ppdb.module.ts` | Jalur tambah pendaftar admin dan wiring mekanisme bersama |
| `Backend/src/sekolah/pendaftar_ppdb/pipes/create.pipe.ts`, `dto/create.dto.ts` | Validasi input dan kepemilikan sekolah |
| `Backend/src/sekolah/ppdb/ppdb.service.ts`, `dto/create.dto.ts`, `dto/update.dto.ts`, `pipes/create.pipe.ts`, `pipes/update.pipe.ts` | Create/update jadwal; perhatikan pipe update saat ini memakai CreateDto |
| Tes `*.spec.ts` pada modul PPDB dan pendaftar sekolah | Sesuaikan fixture dan tambah regresi terkait |
| `Backend/prisma/schema.prisma`, `Backend/src/prisma/prisma.service.ts` | Representasi kolom DATE dan perilaku Prisma |
| `Backend/src/common/filters/http-exception.filter.ts`, `Backend/package.json` | Kontrak error dan perintah verifikasi |

Nomor baris dapat bergeser. Gunakan nama fungsi dan pencarian source sebagai acuan.

## Langkah Implementasi Berurutan

### 1. Konfirmasi alur dan susun perubahan minimum

1. Cari semua pemanggilan `pendaftarPpdb.create`, `createMany`, dan `upsert` pada source runtime.
2. Telusuri controller, guard, pipe, dan service sebelum penyimpanan. Catat jalur yang membutuhkan pemeriksaan bersama.
3. Pertahankan validasi kepemilikan sekolah, jalur, duplikasi, JSON, pembatasan upload, dan autentikasi yang sudah ada.

### 2. Buat satu mekanisme validasi jadwal

1. Letakkan helper atau provider bersama pada lapisan yang dapat dipakai kedua service pendaftaran, mengikuti pola modul repository. Jangan menggandakan perbandingan tanggal di tiap endpoint.
2. Ambil konfigurasi PPDB dari database menggunakan ID dan identitas sekolah yang sudah diverifikasi. Pastikan status aktif dan kedua tanggal tersedia pada proses validasi.
3. Untuk perbandingan tanggal, pendekatan sederhana adalah mengubah waktu server menjadi tanggal kalender WIB memakai API native `Intl.DateTimeFormat` dengan `timeZone: 'Asia/Jakarta'` dan `formatToParts`, lalu membandingkan tanggal berformat `YYYY-MM-DD` dengan tanggal DATE database yang sudah dinormalisasi.
4. Untuk kolom DATE Prisma, ambil bagian tanggal UTC dari nilai `Date` yang dikembalikan driver setelah memastikan representasinya. Jangan menerapkan konversi WIB pada kolom DATE seolah-olah itu timestamp kegiatan. Buktikan dengan tes representasi Prisma/fixture yang sesuai.
5. Jangan memakai `setHours()` berdasarkan zona waktu mesin, memotong hasil `toLocaleDateString()` yang formatnya ambigu, atau membandingkan `now <= end_date` pada midnight UTC.
6. Tolak tanggal tidak valid, rentang terbalik, PPDB tidak aktif, sebelum buka, dan setelah tutup. Mekanisme harus mudah diuji dengan waktu tetap; jangan membuat framework clock baru.

### 3. Terapkan di kedua jalur submit

1. Jalur publik: jalankan validasi sebelum `saveValidatedFiles()` dan sebelum insert pendaftar. Request yang ditolak tidak boleh menulis berkas permanen atau record pendaftar. Multipart yang ditampung terbatas di memori oleh interceptor boleh tetap mengikuti mekanisme saat ini.
2. Jalur admin: jalankan mekanisme sama pada service sebelum insert, menggunakan sekolah hasil resolusi UUID. Validasi pada pipe saja tidak cukup karena aturan bisnis harus berada pada alur service.
3. Pertahankan pembatasan sekolah dan pemeriksaan keterkaitan jalur yang sudah ada. Jangan menerima ID PPDB sekolah lain.
4. Sesuaikan catch pada service agar `BadRequestException`/`HttpException` validasi tetap menjadi 400, bukan dibungkus menjadi 500. Error penyimpanan tak terduga tetap menghasilkan respons aman sesuai kontrak aplikasi.
5. Pertahankan kontrak sukses, keamanan berkas, dan pembersihan berkas jika insert database gagal.

### 4. Validasi konfigurasi create/update PPDB

1. Validasi tanggal kalender secara ketat. Input form saat ini berbentuk `YYYY-MM-DD`; jangan menerima tanggal mustahil yang otomatis dinormalisasi JavaScript seperti 30 Februari. Periksa pemanggil/fixture lama sebelum mempersempit format, dan pertahankan kompatibilitas yang memang diperlukan dengan normalisasi eksplisit.
2. Wajib `start_date <= end_date`; tanggal sama diperbolehkan.
3. Untuk update parsial, gabungkan tanggal kiriman dengan tanggal tersimpan sebelum memeriksa rentang. Jangan hanya memeriksa pasangan tanggal jika keduanya dikirim.
4. Selaraskan pipe dan DTO update dengan kontrak parsial `UpdateDto` bila diperlukan; pastikan validasi terkait tahun ajaran tetap berjalan ketika field tersebut dikirim.
5. Validasi sebelum mutasi/transaksi yang menonaktifkan PPDB lain, menghapus alur, atau menulis perubahan. Input salah menghasilkan 400 tanpa perubahan parsial pada database.
6. Jangan mengubah data historis secara otomatis. Tidak diperlukan perubahan schema/migrasi untuk menegakkan jadwal pada alur service ini.

### 5. Tulis tes terarah dan periksa regresi

Gunakan waktu tetap dan fixture dummy. Jangan bergantung pada tanggal hari eksekusi tes. Jalankan HTTP controller + service nyata dengan database mock sebagaimana tes publik yang sudah ada; jangan memock service pendaftaran yang sedang diuji.

| Skenario | Hasil wajib |
| --- | --- |
| Satu milidetik sebelum pembukaan | 400; tidak ada insert atau penyimpanan berkas permanen |
| Tepat pembukaan pukul 00.00 WIB | Berhasil bila input lain valid |
| Tengah periode | Berhasil |
| Hari penutupan pukul 23.59.59.999 WIB | Berhasil |
| Tepat hari berikutnya pukul 00.00 WIB | 400; tidak ada insert/berkas permanen |
| Mulai = selesai | Menerima hanya sepanjang tanggal WIB tersebut |
| `active: false` walaupun tanggal cocok | Ditolak |
| ID PPDB sekolah lain | Ditolak tanpa bocor data sekolah lain |
| Tanggal database rusak/rentang terbalik | Ditolak secara aman |
| Jadwal dibuka, ditutup/digeser, lalu submit berikutnya | Mengikuti nilai database terbaru tanpa restart atau cache |
| Request langsung melalui API publik | Validasi berjalan tanpa frontend |
| Request melalui endpoint tambah pendaftar admin | Aturan sama, termasuk respons 400 yang tidak berubah menjadi 500 |
| Create konfigurasi tanggal tidak valid/terbalik | 400; tidak menonaktifkan PPDB lain atau menyimpan perubahan |
| Update hanya tanggal mulai/akhir sehingga rentang terbalik | 400; konfigurasi dan alur lama tetap utuh |
| Update parsial valid | Berhasil; field yang tidak dikirim tetap dipertahankan |
| Zona waktu proses berbeda dari WIB | Batas keputusan tetap sama; jangan mengubah zona waktu global aplikasi |
| Insert gagal setelah file tersimpan pada request sah | Pembersihan berkas tetap bekerja |
| Cek status setelah penutupan | Tetap dapat dipakai sesuai validasi sebelumnya |

Perluas tes HTTP publik dan tes service admin/configuration yang ada. Tambahkan tes HTTP admin terarah bila diperlukan untuk membuktikan filter/pipe tidak mengubah penolakan menjadi 500. Perbarui fixture sukses lama agar punya jadwal valid dengan waktu terkendali; jangan melonggarkan validator hanya agar mock lama lulus.

Untuk pembaruan konfigurasi, minimal buktikan alur update menulis tanggal yang benar dan submit berikutnya membaca nilai baru. Mock yang hanya mengganti respons query tidak cukup untuk membuktikan endpoint update bekerja; gunakan tes update terpisah yang memeriksa mutasinya atau tes alur gabungan.

### 6. Verifikasi dan satu build final

1. Setelah seluruh edit selesai, jalankan tes yang relevan dari direktori `Backend`, misalnya `npm.cmd test -- --runInBand --runTestsByPath src/public/ppdb/ppdb.http.spec.ts src/sekolah/ppdb/ppdb.service.spec.ts src/sekolah/pendaftar_ppdb/pendaftar_ppdb.service.spec.ts`, ditambah file tes baru yang dibuat. Sesuaikan daftar dengan perubahan aktual.
2. Perbaiki kegagalan dalam cakupan. Ulangi hanya tes yang perlu setelah perubahan; jangan mengulang semua pemeriksaan tanpa alasan.
3. Bila memerlukan pemeriksaan kompilasi sebelum build, gunakan compiler lokal `npx.cmd --no-install tsc --noEmit -p tsconfig.build.json`. Periksa konfigurasi repository terlebih dahulu. Jangan menjalankan build terselubung lewat pretest/script lain.
4. Review diff dan jalankan `git diff --check`. Pastikan tidak ada perubahan tak terkait, bypass, cache jadwal, perubahan data produksi, atau error bisnis yang menjadi 500.
5. **Sesudah semua langkah di atas selesai, jalankan `npm.cmd run build` di `Backend` tepat satu kali.** Tidak ada build frontend, build per tahap, atau rangkaian build tambahan.
6. Isi hasil pelaksanaan. Pencatatan dokumentasi setelah build tidak memerlukan build lagi.

## Kriteria Penerimaan / Checklist

- [x] Seluruh jalur submit pendaftaran runtime sudah ditelusuri.
- [x] Satu mekanisme validasi backend digunakan pendaftaran publik dan admin.
- [x] PPDB harus aktif dan milik sekolah yang benar.
- [x] Sebelum buka dan setelah tutup ditolak HTTP 400 tanpa insert atau file permanen.
- [x] Pembukaan inklusif, penutupan sepanjang hari, dan periode satu hari bekerja menurut WIB.
- [x] Perubahan konfigurasi yang sudah commit berlaku pada submit berikutnya.
- [x] Create/update konfigurasi menolak tanggal tidak valid dan rentang terbalik tanpa mutasi parsial.
- [x] Update parsial menghitung rentang menggunakan nilai lama untuk field yang tidak dikirim.
- [x] Respons bisnis tetap 400 melalui controller/filter sebenarnya, bukan 500.
- [x] Validasi sekolah/jalur/duplikasi dan keamanan upload sebelumnya tetap terjaga.
- [x] Cek status dan operasi pascapendaftaran tetap bekerja setelah penutupan.
- [x] Tes terarah, termasuk batas WIB dan regresi upload, sudah lulus.
- [x] Review diff dan pemeriksaan statis selesai sebelum build.
- [x] Build backend dijalankan satu kali di akhir, hasil aktual dicatat.
- [x] Pekerjaan tersisa yang dapat dikerjakan telah langsung diselesaikan; hambatan nyata dilaporkan.

## Hasil Pelaksanaan

Isi oleh AI pelaksana setelah mengerjakan, jangan mengisi dengan hasil perkiraan.

- Status akhir: selesai dan terverifikasi.
- File dan perilaku yang berubah:
  - `Backend/src/public/ppdb/ppdb-registration-window.service.ts` menjadi satu provider validasi status aktif dan jadwal untuk alur publik dan admin. Provider mengambil konfigurasi terbaru dari database pada setiap submit, membandingkan waktu server sebagai tanggal kalender WIB, dan menolak konfigurasi rusak secara aman.
  - `Backend/src/common/ppdb/ppdb-calendar-date.ts` memusatkan parsing tanggal `YYYY-MM-DD` yang ketat, pembacaan kolom Prisma `@db.Date` dari komponen UTC, dan konversi waktu server ke tanggal `Asia/Jakarta`.
  - `Backend/src/public/ppdb/ppdb.service.ts` menjalankan validasi jadwal sebelum penyimpanan berkas dan insert pendaftar publik.
  - `Backend/src/sekolah/pendaftar_ppdb/pendaftar_ppdb.service.ts` menjalankan provider yang sama sebelum insert admin serta mempertahankan `HttpException` sebagai respons bisnis.
  - `Backend/src/sekolah/ppdb/ppdb.service.ts`, DTO, dan validator konfigurasi sekarang menolak tanggal mustahil atau rentang terbalik sebelum transaksi. Update parsial menggabungkan tanggal tersimpan sebelum validasi dan hanya menulis field tanggal yang dikirim. Alur lama hanya dihapus dalam transaksi ketika field `alur` disertakan, sehingga update tanggal saja tidak dapat menghapus alur.
  - `Backend/src/sekolah/ppdb/pipes/update.pipe.ts` memakai kontrak `UpdateDto` parsial dan hanya memeriksa kepemilikan tahun ajaran ketika field tersebut dikirim.
  - Tes HTTP publik/admin, tes service admin/konfigurasi, tes pipe update, dan tes helper tanggal telah ditambahkan atau diperluas.
- Tes dan hasil aktual:
  - `npm.cmd test -- --runInBand --runTestsByPath src/common/ppdb/ppdb-calendar-date.spec.ts src/public/ppdb/ppdb.http.spec.ts src/sekolah/ppdb/ppdb.service.spec.ts src/sekolah/ppdb/pipes/update.pipe.spec.ts src/sekolah/pendaftar_ppdb/pendaftar_ppdb.service.spec.ts src/sekolah/pendaftar_ppdb/pendaftar_ppdb.http.spec.ts`
  - Hasil: 6 suite lulus, 73 tes lulus, 0 tes gagal.
  - Cakupan bukti meliputi batas satu milidetik sebelum buka, tepat saat buka, tengah periode, akhir hari tutup, satu milidetik setelah tutup, periode satu hari, PPDB tidak aktif, jadwal rusak, pembacaan jadwal terbaru, tidak ada insert/berkas saat ditolak, pembersihan berkas saat insert gagal, serta respons bisnis HTTP 400 pada controller/filter publik dan admin.
  - Regresi update membuktikan update `start_date` saja tidak memanggil `ppdbAlur.deleteMany()`, sedangkan update yang menyertakan `alur` tetap menghapus lalu mengganti alur lama.
- Pemeriksaan statis dan review:
  - `npx.cmd --no-install tsc --noEmit -p tsconfig.build.json` berhasil tanpa diagnostic.
  - ESLint untuk seluruh file implementasi produksi yang berubah berhasil tanpa error.
  - Pencarian source mengonfirmasi hanya dua insert `pendaftarPpdb.create` pada runtime, yaitu jalur publik dan admin, dan keduanya sudah memakai validasi bersama.
  - `git diff --check` berhasil tanpa whitespace error. Review memastikan perubahan pengguna lain tidak diubah.
- Build final (perintah, jumlah eksekusi, hasil):
  - Perintah: `npm.cmd run build` dari `Backend`.
  - Eksekusi: satu kali setelah koreksi penghapusan alur, seluruh tes, pemeriksaan statis, dan review selesai.
  - Hasil: berhasil (`nest build`, exit code 0).
- Risiko, hambatan, atau pekerjaan tersisa:
  - Tidak ada pekerjaan implementasi tersisa yang dapat dikerjakan dalam cakupan issue.
  - Tidak ada akses database produksi, deploy, commit, atau push yang dilakukan sesuai batas issue.
