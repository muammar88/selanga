# Issue 059 - Sinkronkan seed menu dan submenu setiap deploy

## Status dan tujuan

- Status: `IN PROGRESS` - implementasi lokal sudah dimulai; deploy produksi belum dijalankan.
- Tanggal: 25 November 2026.
- Workflow sasaran: `.github/workflows/main.yml`.
- Cakupan: sinkronisasi navigasi sekolah dan administrator platform pada setiap deploy melalui workflow tersebut.
- Audit pelaksanaan: `1/3`.
- Build lokal pelaksanaan: `0/1`.

Setiap deploy harus memakai definisi navigasi dari commit yang sedang dirilis. Menu/submenu baru ditambahkan, item existing diperbarui, ID existing dipertahankan, dan frontend baru hanya diaktifkan setelah sinkronisasi sukses. Jangan menjalankan seed database lengkap.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, `git status --short`, dan diff file terkait sebelum mengedit. Working tree saat issue ditulis berisi banyak perubahan pekerjaan lain. Jangan reset, clean, stash, atau menimpa perubahan pengguna.
2. Langsung kerjakan sampai selesai. Jangan terlalu banyak bertanya atau berhenti hanya pada rencana. Ambil keputusan teknis rutin dari pola repository dan keputusan dalam issue ini.
3. Bertanya hanya jika ada keputusan material terkait keamanan, data nyata, biaya, atau tindakan sulit dibalik yang belum diizinkan. Jangan meminta konfirmasi ulang untuk membaca source, mengedit implementasi, atau menjalankan tes terisolasi.
4. Telusuri perilaku dan dependensi sebelum mengedit. Perluas implementasi existing; jangan membuat sistem seed kedua, framework, atau dependency baru tanpa kebutuhan nyata.
5. Lakukan tepat **TIGA putaran pengecekan seluruh issue**, secara berurutan, setelah implementasi awal dan sebelum build final. Ini tiga audit, bukan tiga build dan bukan kewajiban mengulang semua tes tiga kali.
6. Pada setiap putaran, jika ada langkah belum dikerjakan atau hasil salah, **langsung kerjakan dan verifikasi bagian terdampak**. Jangan hanya mencatat saran. Perbaikan tidak mengulang hitungan audit dari nol.
7. Lakukan **SATU percobaan build lokal TOTAL, hanya di akhir**, setelah tiga audit, tes relevan, dan typecheck selesai. Build final: `npm run build` dari `Backend` (`npm.cmd run build` pada Windows). Jangan build Frontend, Mobile, atau Docker secara lokal untuk issue ini. Jangan menjalankan `nest build` terpisah atau proses lain yang diam-diam melakukan build tambahan.
8. Tes, parser YAML, shell syntax check, formatter terarah, dan `tsc --noEmit` boleh dilakukan sebelum build; semuanya bukan build aplikasi. Jangan memakai `tsc` yang menghasilkan output sebagai build tambahan.
9. Jika build final gagal, jatah tetap `1/1`: perbaiki penyebab yang dapat ditangani, lakukan pemeriksaan tanpa build, lalu laporkan bahwa build akhir belum terbukti lulus. Jangan mengklaim selesai terverifikasi atau melakukan build kedua secara diam-diam.
10. Pekerjaan ini mengizinkan implementasi dan tes terisolasi. Jangan commit, push, memicu workflow, deploy, atau menjalankan sinkronisasi terhadap database produksi saat mengerjakan issue. Jangan mencetak secrets atau connection string.
11. Build image frontend yang sudah menjadi pekerjaan CI pada deploy mendatang tetap dipertahankan satu kali per run. Batas build lokal `1/1` bukan alasan menghapus build CI. Jangan menambahkan build frontend di runner sebelum `docker build`, karena Dockerfile sudah menjalankannya.

## Temuan awal yang harus diperiksa ulang

| Lokasi | Perilaku saat issue ditulis |
| --- | --- |
| `.github/workflows/main.yml` | Push `master` dan `workflow_dispatch`; build/push image frontend bertag SHA, SSH ke server, ganti frontend, verifikasi image/revision/health, simpan state dan rollback. Belum menjalankan sinkronisasi navigasi. |
| `Backend/scripts/sync-production-navigation.ts` | Transaksi navigasi produksi; menyiapkan tiga tab tertentu, mengubah submenu akademik lama, menjalankan seed menu/submenu sekolah, serta mempertahankan akses ekuivalen absensi tertentu. Belum mencakup seluruh navigasi admin. |
| `scripts/deploy-backend-production.sh` | Memanggil script sinkronisasi dari image backend dalam deploy backend terpisah. Bukan bagian workflow frontend di atas. |
| `Backend/seeds/menu.seed.ts`, `menuAdmin.seed.ts` | Membuat atau memperbarui menu berdasarkan nama; ID dan `created_at` existing dipertahankan. |
| `Backend/seeds/subMenu.seed.ts`, `subMenuAdmin.seed.ts` | Membuat atau memperbarui submenu berdasarkan pasangan parent ID dan nama; referensi tab diambil dari path. |
| `Backend/seeds/tab.seed.ts`, `tabAdmin.seed.ts` | Menambahkan path yang belum ada dalam transaksi; sengaja mempertahankan metadata tab existing. Jangan mengubah kontrak ini tanpa menyesuaikan kebutuhan dan tes existing. |
| `Backend/seeds/seedReference.ts` | Menolak referensi hilang atau ambigu; jangan mengganti dengan memilih record pertama sembarangan. |
| `Backend/prisma/seed.ts` | Seed lengkap juga membuat akun dan data contoh. Tidak cocok dijalankan setiap deploy produksi. |
| `Backend/Dockerfile` | Source backend, dependency, dan Prisma Client berada di image backend. Image yang sedang berjalan dapat berasal dari commit lebih lama daripada frontend baru. |
| `Backend/test/seeds/*`, `Backend/test/jest-seeds.json` | Tes existing untuk pengulangan seed, referensi, dan preservasi ID. Gunakan kembali yang relevan. |

Temuan di tabel adalah pembacaan source lokal, bukan pemeriksaan kondisi server terbaru.

## Keputusan perilaku

- Sinkronkan sekolah dan administrator: `tab`, `menu`, `submenu`, `tabAdmin`, `menuAdmin`, dan `subMenuAdmin`.
- Menu/submenu mengikuti definisi seed terbaru untuk field yang memang dikelola seed, termasuk nama, icon, path, parent, dan relasi tab, sepanjang identitas item existing dapat dicocokkan dengan aman.
- Identitas existing saat ini memakai nama untuk menu dan parent ID + nama untuk submenu. Rename/pemindahan tidak otomatis dapat dikenali. Untuk perubahan nyata dalam rilis, tambahkan pemetaan eksplisit yang mempertahankan ID; jangan membuat mekanisme pencocokan samar atau migrasi spekulatif.
- Siapkan seluruh tab yang diperlukan sebelum menu dan submenu. Tab yang hilang dibuat; ID dan metadata tab existing tetap dipertahankan sesuai kontrak seed tab saat ini. Perubahan metadata tab existing hanya melalui perubahan eksplisit yang memang dibutuhkan rilis.
- Item yang tidak tercantum lagi dalam seed **tidak otomatis dihapus**. Jangan memakai truncate, reset, deleteMany massal, atau reseed data bisnis.
- Jangan membuat akun, siswa, pegawai, transaksi, data contoh, atau mengubah kredensial.
- Jangan otomatis memberikan akses menu/tab baru kepada semua pengguna atau grup. Pertahankan migrasi akses ekuivalen existing pada script absensi; jangan memperluas hak akses di luar tujuan migrasi tersebut.
- Seluruh perubahan navigasi dan migrasi akses terkait harus atomik: error menyebabkan rollback transaksi dan exit code nonzero.
- Kegagalan sinkronisasi menghentikan aktivasi frontend baru dan tidak boleh dilaporkan sebagai deploy sukses.
- Jika sinkronisasi sudah sukses tetapi frontend gagal, rollback frontend existing tetap berlaku. Data navigasi tidak otomatis dikembalikan; karena itu perubahan harus kompatibel dengan frontend sebelumnya dan kebijakan ini harus dijelaskan di log/dokumentasi.

## Langkah implementasi

### 1. Petakan alur aktual dan tentukan sumber rilis

1. Baca file pada tabel, seed tab/menu/submenu secara lengkap, dan tes existing terkait.
2. Catat urutan workflow saat ini: checkout → build/push frontend → persiapan deploy server → aktivasi frontend → health check → state sukses.
3. Identifikasi cara mengirim source sinkronisasi **dari checkout commit yang sama dengan image frontend**, bukan membaca source dari backend lama atau menjalankan `git pull` branch yang dapat berubah.
4. Pendekatan awal yang disarankan: paketkan entry point sinkronisasi dan semua import seed/helper yang diperlukan dari checkout, sertakan identitas SHA dan checksum, kirim ke direktori staging khusus rilis, kemudian jalankan menggunakan runtime/dependency backend existing. Jangan sertakan `.env`, `node_modules`, uploads, atau source lain yang tidak diperlukan.
5. Pastikan source staging dapat me-resolve dependency dan Prisma Client dengan benar. Jangan menganggap TypeScript di `/tmp` otomatis menemukan `node_modules` milik `/app`. Gunakan lokasi atau konfigurasi runtime yang jelas, tanpa menimpa source/dependency aplikasi berjalan.
6. Periksa kecocokan runtime/Prisma Client/schema backend existing dengan source sinkronisasi terbaru. Jika tidak kompatibel, gagal dengan pesan jelas sebelum menulis database; jangan diam-diam memakai seed lama, memasang dependency lewat jaringan saat deploy, atau menjalankan migrasi schema otomatis dari workflow frontend.
7. Bila pendekatan awal tidak cocok dengan arsitektur aktual, pilih alternatif paling sederhana yang tetap membuktikan SHA source dan kompatibilitas runtime. Jelaskan pilihan tersebut dalam hasil akhir. Jangan memperluas pekerjaan menjadi sistem deploy backend baru.

### 2. Lengkapi sinkronisasi existing

1. Jadikan `Backend/scripts/sync-production-navigation.ts` tetap sebagai entry point produksi yang juga dapat dipakai script deploy backend existing.
2. Pisahkan fungsi yang dapat dites dari eksekusi CLI hanya bila diperlukan agar import tes tidak membuka koneksi atau menjalankan seed otomatis.
3. Gunakan definisi seed existing sebagai sumber data; jangan menyalin array navigasi ke workflow atau membuat daftar tab kedua yang harus diperbarui manual.
4. Jalankan persiapan tab sekolah/admin → menu sekolah/admin → submenu sekolah/admin dalam satu transaksi yang benar.
5. **Jangan langsung memanggil seed tab existing melalui `tx as PrismaClient`.** Seed tab saat ini memanggil `$transaction` sendiri, sedangkan transaction client Prisma tidak menyediakan transaksi bersarang tersebut. Sesuaikan pemilik transaksi secara kecil dan koheren agar fungsi dapat dipakai seed lengkap maupun sinkronisasi atomik. Type assertion tidak memperbaiki kemampuan runtime.
6. Pertahankan preservasi ID, `created_at`, penolakan duplikat, dan error referensi. Pertahankan normalisasi submenu akademik serta migrasi akses absensi yang sudah diperlukan; hindari perubahan akses tanpa alasan.
7. Pastikan error terlapor tanpa secrets, koneksi ditutup, dan proses keluar nonzero saat gagal. Log sukses hanya setelah transaksi commit.

### 3. Hubungkan ke workflow deploy

1. Tambahkan persiapan/pengiriman paket rilis yang diperlukan dengan action atau sarana yang sudah tersedia dan sesuai repository. Gunakan secrets SSH existing tanpa menyalinnya ke source/log.
2. Verifikasi identitas SHA/checksum paket pada server sebelum eksekusi. Source yang dijalankan harus sama dengan commit image frontend target.
3. Jalankan sinkronisasi pada **setiap** deploy workflow: push `master` maupun manual. Jangan membatasi dengan filter perubahan seed atau melewatinya ketika tag sama.
4. Tempatkan sinkronisasi setelah validasi prasyarat rilis/Compose dan sebelum perintah yang mengganti frontend ke image baru. Pastikan persiapan tersebut belum mengaktifkan frontend target.
5. Teruskan exit code gagal sampai job GitHub Actions. Jangan memakai `|| true`, `continue-on-error`, atau menangkap error lalu meneruskan deploy.
6. Pertahankan verifikasi immutable image/revision, image rollback, validasi Compose, health check, dan metadata release yang ada. Hindari refactor unrelated terhadap script panjang existing.
7. Gunakan staging per SHA/run yang aman dari tabrakan, quoting shell yang benar, dan cleanup terbatas pada direktori staging milik run tersebut. Jangan menghapus direktori aplikasi/backup. Jangan meninggalkan source sementara yang mengandung secrets.
8. Pertahankan `cancel-in-progress: false`. Periksa konflik dengan deploy backend terpisah: gunakan koordinasi lock server yang sama untuk jalur yang sama-sama mengubah navigasi, atau mekanisme serialisasi database yang sesuai. Lock harus mencakup mutasi terkait dan tidak deadlock dengan pemanggil existing. GitHub concurrency saja tidak mengunci script deploy manual di server.
9. Buat log ringkas: SHA rilis, mulai/sukses/gagal sinkronisasi, dan hasil deploy. Jangan menyatakan navigasi sudah kembali ke versi lama hanya karena frontend di-rollback.

### 4. Tambahkan bukti pengujian yang relevan

Gunakan mock untuk alur CLI/workflow bila cukup; buktikan rollback atomik dengan PostgreSQL uji terisolasi bila tersedia. Jangan memakai database utama/produksi atau Docker lokal. Jika database uji tidak tersedia, laporkan batas bukti secara jujur dan jangan menyebut mock sebagai bukti rollback PostgreSQL.

| Kasus | Hasil wajib |
| --- | --- |
| Navigasi sekolah/admin belum lengkap | Semua tab prasyarat dan menu/submenu yang diperlukan dibuat sesuai seed. |
| Sinkronisasi diulang | Tidak menambah item duplikat; ID dan `created_at` existing tetap sama. |
| Field menu/submenu existing usang | Field yang dikelola seed diperbarui dan referensi tab benar. |
| Metadata tab existing sudah dikustomisasi | Tetap mengikuti kontrak preservasi metadata existing. |
| Item tambahan di luar seed | Tidak dihapus. |
| Referensi hilang/ambigu atau error di tengah proses | Error nonzero; tidak ada perubahan parsial yang committed. |
| Migrasi akademik/akses absensi existing | ID dan akses ekuivalen dipertahankan; tidak memberikan akses ke pengguna yang sebelumnya tidak memenuhi syarat. |
| Source/backend berjalan lebih lama daripada rilis | Tetap memakai paket seed SHA rilis, atau gagal jelas jika runtime/schema tidak kompatibel. |
| Sinkronisasi gagal | Aktivasi frontend baru tidak dijalankan dan job gagal. |
| Sinkronisasi sukses, frontend gagal | Rollback frontend existing berjalan; status data navigasi dijelaskan dengan benar. |
| Jalur push/manual serta eksekusi bersamaan | Keduanya menyinkronkan; koordinasi mencegah mutasi navigasi bersamaan. |

1. Jalankan tes seed existing yang relevan, lalu tes tambahan untuk orchestration/transaksi/source rilis dan perilaku gagal workflow. Jangan menambah tes yang hanya mencari string tanpa memeriksa perilaku penting bila harness sederhana dapat dipakai.
2. Validasi YAML dan syntax shell hasil ekstraksi script workflow dengan tool yang tersedia. Periksa heredoc dan ekspresi GitHub Actions tidak rusak.
3. Jalankan typecheck tanpa emit pada file yang berubah. `Backend/tsconfig.seeds.json` saat ini tidak memasukkan `scripts/**/*.ts`; pastikan entry point/helper sinkronisasi juga benar-benar diperiksa.
4. Jangan menjalankan seluruh suite berulang tanpa alasan. Ulangi hanya tes yang terpengaruh perbaikan baru.

## Tiga putaran audit wajib, semuanya sebelum build

Untuk setiap putaran, baca ulang seluruh issue, cocokkan dengan diff final sementara dan bukti tes, lalu perbaiki kekurangan saat itu juga. Fokus berikut membantu pemeriksaan, tetapi bukan izin mengabaikan kriteria lain.

### Audit 1 — cakupan dan perilaku

- Periksa keenam jenis navigasi, urutan tab → menu → submenu, sumber fixture tunggal, preservasi ID, dan tidak ada seed lengkap/data bisnis.
- Periksa seluruh langkah implementasi dan tabel pengujian; langsung selesaikan yang tertinggal.
- Catat file/tes yang membuktikan hasil. Ubah penghitung menjadi `1/3` hanya setelah temuan ditangani atau hambatan nyata dicatat.

### Audit 2 — kegagalan dan keselamatan data

- Periksa transaksi tanpa transaksi bersarang palsu, rollback, referensi ambigu, kompatibilitas schema/runtime, migrasi akses terbatas, serta koordinasi deploy bersamaan.
- Periksa kegagalan sinkronisasi benar-benar menghentikan frontend dan tidak menimpa state rilis sukses. Periksa paket, quoting, secrets, dan cleanup.
- Kerjakan temuan dan tes bagian yang berubah; catat hasil `2/3`.

### Audit 3 — integrasi dan kesiapan akhir

- Baca ulang seluruh issue dan diff; pastikan push/manual selalu menggunakan source commit rilis terbaru, rollback frontend tetap benar, dan tidak ada langkah belum dikerjakan yang bisa ditangani.
- Periksa bukti tes/typecheck/YAML/shell serta perubahan lokal pengguna tetap aman. Catat keterbatasan yang benar-benar belum bisa dibuktikan.
- Selesaikan temuan, lakukan verifikasi terarah, lalu catat `3/3`. Jangan menjalankan build dalam putaran audit mana pun.

## Satu build final

1. Setelah tiga audit selesai dan pemeriksaan tanpa build lulus, jalankan dari `Backend`:

   ```powershell
   npm.cmd run build
   ```

   Pada Linux, gunakan `npm run build` sebagai pengganti, bukan perintah tambahan.

2. Catat command, exit code, dan hasil; penghitung menjadi `1/1` termasuk bila gagal.
3. Jangan memicu workflow atau build Docker untuk membuktikan deploy produksi dalam pelaksanaan lokal ini. Keberhasilan server hanya boleh dinyatakan setelah deploy nyata yang diizinkan terpisah.

## Kriteria penerimaan

- [ ] Workflow menjalankan sinkronisasi setiap deploy push/manual sebelum aktivasi frontend baru.
- [ ] Source sinkronisasi terbukti berasal dari SHA rilis yang sama, dengan penanganan runtime/schema yang tidak kompatibel.
- [ ] Navigasi sekolah dan admin lengkap, tab prasyarat disiapkan, seed dapat diulang, serta ID existing dipertahankan.
- [ ] Tidak ada reset, penghapusan otomatis item lama, seed lengkap, pembuatan data contoh, atau perluasan akses massal.
- [ ] Transaksi atomik, kegagalan nonzero, dan koordinasi deploy bersamaan ditangani.
- [ ] Mekanisme verifikasi image, health check, state, dan rollback frontend existing dipertahankan.
- [ ] Tes relevan serta pemeriksaan typecheck/YAML/shell mempunyai bukti; keterbatasan PostgreSQL/server tidak disembunyikan.
- [ ] Tiga audit lengkap telah dilakukan; setiap pekerjaan tertinggal ditangani langsung sejauh dapat dilakukan dalam lingkup izin.
- [ ] Build lokal hanya satu percobaan di akhir dan hasilnya dilaporkan dengan benar.

## Laporan akhir AI pelaksana

Perbarui status issue sesuai bukti, bukan sekadar selesai mengedit. Laporkan secara ringkas:

1. File dan perilaku yang berubah, termasuk cara menjamin source seed sesuai SHA rilis.
2. Command tes/typecheck/validasi yang dijalankan dan hasil aktualnya.
3. Temuan serta perbaikan Audit 1, 2, dan 3.
4. Command dan hasil satu build final (`1/1`).
5. Batas bukti, langkah yang terhambat, serta konfirmasi bahwa produksi belum dijalankan bila memang belum.

Jangan mengklaim deploy server sudah terbukti hanya dari tes lokal. Jangan menandai semua checklist selesai jika masih ada kriteria yang belum terpenuhi.
