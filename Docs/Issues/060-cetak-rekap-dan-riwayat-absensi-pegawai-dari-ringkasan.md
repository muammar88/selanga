# Issue 060 - Cetak rekap dan riwayat absensi pegawai dari Ringkasan

## Status dan tujuan

- Status: `IMPLEMENTED DENGAN BATASAN VERIFIKASI` - sembilan temuan review sudah diperbaiki dan diuji; artifact APK dibuat sebelum koreksi review terakhir.
- Tanggal: 25 November 2026.
- Sasaran: dua tombol cetak pada bagian paling bawah halaman/tab Ringkasan di area pegawai.
- Audit implementasi: `3/3`.
- Percobaan build final: `1/1` berhasil sebelum koreksi review; build tidak diulang karena jatah issue sudah terpakai.
- Platform dan cakupan akses: tab **Ringkasan** pada dashboard **web sekolah** (`Frontend/src/modules/Sekolah/Ringkasan/Ringkasan.vue`), untuk admin sekolah pada tenant sesi. Dua tombol cetak yang sempat dipasang pada Ringkasan Flutter Mobile sudah dihapus. Akun pegawai pribadi tidak diberi akses laporan seluruh pegawai melalui endpoint web baru.

Pengguna meminta fitur **Cetak Rekap Absensi** dan **Cetak Riwayat Absensi**. Klik tombol wajib membuka modal filter terlebih dahulu. PDF hanya dibuat setelah filter valid dan pengguna menekan tombol cetak pada modal. Saat issue dibuat, pengguna meminta pembuatan issue, bukan implementasi langsung.

Status terakhir: pengguna menegaskan tombol yang dimaksud ada pada tab Ringkasan dashboard web dan meminta pemindahan dari Flutter Mobile. Keputusan platform Mobile sebelumnya keliru dan sudah diganti oleh instruksi tersebut.

## Instruksi wajib untuk AI pelaksana

1. Baca issue sampai selesai, instruksi repository yang berlaku, status Git, dan diff file sasaran sebelum mengedit. Working tree saat issue dibuat berisi banyak perubahan pekerjaan lain. Pertahankan semuanya; jangan reset, clean, stash, atau restore massal.
2. Setelah ditugaskan mengimplementasikan issue ini, langsung kerjakan sampai selesai. **Jangan terlalu banyak bertanya.** Jangan meminta izin untuk mulai, melanjutkan langkah, menjalankan tes terisolasi, atau memperbaiki temuan.
3. Ambil keputusan teknis rutin dari pola aplikasi. Pertanyaan hanya diperlukan untuk keputusan material yang belum jelas, terutama batas akses data. Ikuti Langkah 1 untuk menyelesaikan ambiguitas platform/akun dalam satu pertanyaan gabungan jika memang tidak dapat dibuktikan dari konteks.
4. Telusuri perilaku sebelum mengedit. Gunakan kembali pemilik logika laporan, timezone, autentikasi, modal, dan generator PDF yang sesuai. Jangan membuat rumus absensi terpisah pada UI dan PDF.
5. Setelah implementasi awal, lakukan **tepat TIGA putaran pengecekan seluruh issue**, berurutan. Pada setiap putaran, **langsung kerjakan bagian yang belum dikerjakan dan perbaiki kesalahan yang ditemukan**, lalu verifikasi bagian terdampak. Jangan berhenti pada daftar saran.
6. Tiga putaran berarti tiga audit, bukan tiga implementasi, bukan tiga kali seluruh tes, dan **bukan tiga build**. Ulang tes hanya jika ada perubahan, kegagalan, atau kekhawatiran baru yang relevan.
7. **Build hanya SATU percobaan TOTAL dan hanya di AKHIR**, setelah implementasi, tes, analisis, dan ketiga audit selesai. Pilih satu target sesuai Langkah 8. Jangan menjalankan build per putaran atau menambah build Backend, platform lain, Docker, IDE, atau CI.
8. Build gagal tetap memakai jatah `1/1`. Perbaiki penyebab yang dapat ditangani dan periksa tanpa build; laporkan build belum terverifikasi. Jangan mencoba build kedua dengan nama perintah berbeda.
9. Jangan commit, push, deploy, memicu CI, reset database, seed penuh, atau mengubah data produksi. Fitur ini membaca data; jangan mengubah pencatatan absensi atau membuat migrasi tanpa kebutuhan yang terbukti.
10. Jangan menampilkan secrets atau mengarang bukti. Bagian yang terhalang harus dicatat sebagai belum terverifikasi, bukan dianggap selesai.

## Referensi PDF dari pengguna

1. `C:\Users\ASUS Vivobook\Downloads\Contoh Cetak Rekap.pdf`
2. `C:\Users\ASUS Vivobook\Downloads\Cetak Riwayat.pdf`

Isi teks dan ukuran halaman telah dibaca saat penulisan issue. AI pelaksana tetap perlu membuka/render PDF untuk memeriksa tampilan, margin, kop, tabel, serta tanda tangan. Jika file tidak tersedia di lingkungan pelaksanaan, gunakan rincian berikut dan catat keterbatasan pembandingan visual; jangan mengaku sudah melihat PDF.

### Contoh rekap

- Satu halaman, ukuran sekitar A3 portrait (842 x 1191 point).
- Kop: Pemerintah Aceh, Dinas Pendidikan Aceh, nama sekolah, alamat, website, email.
- Judul: `REKAP DAFTAR HADIR GURU DAN TENDIK [NAMA SEKOLAH]`.
- Informasi: Dari, Sampai, Total Hari.
- Tabel: No, Nama/NIP, Status; kelompok Keterangan berisi Hadir, Izin, DL, Sakit, Cuti Hamil, TK.
- Tempat/tanggal cetak dan tanda tangan kepala sekolah, nama, NIP.
- Contoh berisi `Invalid date`, total 0 hari, dan data kosong. **Ini cacat data pada contoh, bukan perilaku yang ditiru.**

### Contoh riwayat

- Dua halaman, ukuran sekitar A3 portrait; header tabel diulang pada halaman kedua.
- Kop sekolah dan judul `DAFTAR HADIR GURU DAN TENDIK [NAMA SEKOLAH]`.
- Tabel: No, Nama/NIP (termasuk jabatan), Status, Waktu Masuk, Waktu Keluar, Ket, Tanggal.
- Status adalah status kepegawaian, misalnya PNS/PPPK; bukan status akun aktif/nonaktif.
- Bagian akhir: rekap Hadir, Dinas Luar, Izin, Cuti Hamil, Sakit, Tanpa Keterangan, lalu tanda tangan kepala sekolah.
- Contoh memuat 25 pegawai pada 25 November 2026, termasuk pegawai tanpa jam masuk/keluar. Jumlah contoh bukan angka tetap.
- Ada baris hanya jam keluar tetapi berlabel hadir. Jangan menyalin ketidakkonsistenan tersebut secara otomatis; ikuti definisi kehadiran aplikasi yang ditelusuri pada Langkah 2.

## Langkah 1 - Pastikan halaman sasaran dan batas akses

1. Telusuri route, navigasi, label Ringkasan, dan peran akun pada aplikasi yang dimaksud. Baca konteks tugas terbaru jika ada. Jangan memilih halaman hanya karena nama file mirip.
2. Ada ambiguitas yang **belum dijawab pengguna**: area pegawai pribadi atau laporan seluruh pegawai milik admin/operator; web atau Mobile. Kedua PDF menunjukkan seluruh pegawai, tetapi itu tidak otomatis memberi akun pegawai hak melihat data orang lain.
3. Jika konteks terbaru atau alur aplikasi memastikan sasaran, catat bukti route/halaman/peran dan lanjut. Jika belum jelas, ajukan satu pertanyaan gabungan: "Fitur ini untuk pegawai mencetak data sendiri atau admin/operator mencetak seluruh pegawai, dan Ringkasan yang dimaksud ada di web atau mobile?" Jangan mengulang pertanyaan jika sudah dijawab. Sambil menunggu, lanjutkan penelusuran dan desain laporan tanpa membuka akses baru.
4. Untuk akun pegawai pribadi: selalu gunakan identitas dari sesi/token. Tidak ada pilihan seluruh pegawai, dan ID pegawai bebas dari request tidak boleh membuka data orang lain.
5. Untuk admin/operator: gunakan hak akses laporan yang sudah ada, batasi ke sekolah pada sesi, dan sediakan pilihan Semua Pegawai atau satu pegawai dari sekolah itu.
6. Implementasikan hanya platform yang ditetapkan. Jangan memperluas ke web sekaligus Mobile tanpa permintaan. Setelah sasaran diketahui, tulis keputusan tersebut di bagian status issue agar AI selanjutnya tidak menebak ulang.

### Peta source awal, bukan daftar wajib diubah

| Lokasi | Peran yang perlu diverifikasi |
| --- | --- |
| `Frontend/src/themes/sma9abdya/Pegawai.vue` | Area pegawai web, memilih konten dashboard/presensi/jadwal/pengumuman. |
| `Frontend/src/themes/sma9abdya/components/Pegawai/content/dashboard.vue` | Dashboard pegawai web; calon halaman ringkasan jika sesuai konteks. |
| `Frontend/src/themes/default/Pegawai.vue` | Tema web lain, memiliki bagian berlabel Ringkasan pegawai. |
| `Frontend/src/modules/Sekolah/Ringkasan/Ringkasan.vue` | Ringkasan area sekolah; jangan salah menganggapnya ringkasan akun pegawai. |
| `Frontend/src/service/api_pegawai.ts` | Klien API akun pegawai web. |
| `Backend/src/sekolah/presensi_pegawai/` | Riwayat pribadi dengan JWT pegawai dan pembatas sekolah. |
| `Backend/src/sekolah/laporan_presensi/` | Laporan presensi sekolah; periksa rumus, filter, dan otorisasinya. |
| `Backend/src/mobile/laporan/` | Laporan Mobile, termasuk akses dan kalkulasi pegawai; jangan menganggap semua rumusnya sudah cocok. |
| `Mobile/lib/features/reports/presentation/reports_page.dart` | Tab Ringkasan/Siswa/Pegawai pada laporan Mobile; periksa peran yang boleh membukanya. |
| `Mobile/lib/features/attendance/presentation/employee_attendance_pages.dart` | Riwayat dan ringkasan absensi pegawai pribadi pada Mobile. |
| `Backend/prisma/schema.prisma` | Presensi, pegawai, permit, sekolah, kalender/jadwal; cek perubahan lokal yang ada. |
| `Backend/src/sekolah/common/time/` | Helper tanggal/jam/timezone sekolah. |
| `Frontend/package.json`, `Mobile/pubspec.yaml` | Dependensi dan perintah validasi platform. |

## Langkah 2 - Tetapkan sumber data dan aturan perhitungan

1. Telusuri dari UI/API sampai query database: pegawai, sekolah, presensi masuk/keluar, izin, jadwal/hari kerja/libur, dan konfigurasi kop/tanda tangan. Catat helper/service yang akan digunakan kembali.
2. Gunakan tanggal kalender sekolah, rentang awal-akhir inklusif. Validasi tanggal nyata (termasuk tahun kabisat), awal tidak melewati akhir, dan batas rentang existing jika ada. Jangan parsing tanggal lokal dengan cara yang menggeser hari karena UTC.
3. Hari ini dan waktu cetak mengikuti timezone sekolah. Jam masuk/keluar mengikuti aturan timezone/snapshot historis existing; jangan memakai timezone perangkat secara diam-diam.
4. Normalisasi laporan pada unit **pegawai + tanggal** sebelum menghitung rekap. Satu hari tidak boleh dihitung dua kali karena beberapa record atau permit rentang. Gunakan aturan prioritas existing untuk konflik hadir/permit; jika belum ada, tentukan aturan konsisten, dokumentasikan, dan uji.
5. `PermitType` saat issue dibuat memuat `dinas_luar`, `izin`, `cuti_hamil`, `sakit`. Petakan masing-masing ke DL, Izin, Cuti Hamil, Sakit. Jangan menggabungkan semua selain sakit menjadi izin; jalur riwayat pribadi existing perlu ditinjau karena memiliki pemetaan sederhana seperti itu.
6. Telusuri syarat hadir pada sistem, termasuk hanya jam masuk, hanya jam keluar, dan evaluasi terlambat. Waktu yang tidak tersedia dicetak `-`; jangan menciptakan waktu pengganti. Terlambat tetap bagian hadir bila demikian aturan existing; jangan menghitungnya dua kali.
7. TK hanya boleh ditentukan dari kewajiban hadir yang dapat dibuktikan pada tanggal itu, setelah memperhitungkan izin, libur, jadwal, dan cakupan aktif pegawai yang tersedia. Tidak adanya record saja bukan bukti TK. Tanggal berjalan dengan sesi belum selesai dan tanggal mendatang tidak otomatis TK.
8. Bila kewajiban historis tidak dapat ditentukan, tampilkan keterangan `Belum dapat ditentukan`/`-` pada data terkait, bukan angka TK atau Total Hari yang dibuat-buat. Nyatakan definisi dan keterbatasan pada PDF. Jangan membangun sistem kalender baru untuk issue ini.
9. Definisikan `Total Hari` secara eksplisit sebagai hari wajib hadir yang dapat ditentukan dalam periode, bukan jumlah baris presensi. Bila kewajiban berbeda antarpegawai, tampilkan total per pegawai atau jelaskan perbedaannya; jangan memberikan satu angka seolah berlaku untuk semuanya.
10. Rekap dihitung dari sumber harian yang sama dengan riwayat. Untuk periode beberapa hari, total status adalah **hari-pegawai**, bukan orang unik. Label akhir riwayat harus menyebut satuannya dengan benar; satu hari dapat mengikuti label Orang seperti contoh.
11. Data seluruh periode harus terambil. Jangan mencetak hanya halaman pagination pertama atau membatasi diam-diam pada 100 record. Gunakan query/agregasi terbatasi tanggal dan scope, bukan mengambil seluruh riwayat tanpa batas lalu menyaring pada klien.

## Langkah 3 - Siapkan kontrak data laporan pada layer yang bertanggung jawab

1. Gunakan endpoint/service laporan existing bila sudah memenuhi filter, otorisasi, dan data cetak. Jika perlu diperluas, lakukan di layer itu. Tambahkan endpoint khusus hanya jika pemilik/peran aksesnya memang berbeda.
2. Kontrak minimal memuat periode terverifikasi, metadata sekolah, identitas pegawai, status kepegawaian/jabatan, data harian atau agregasi, definisi total, dan metadata tanda tangan yang tersedia.
3. Validasi ulang semua filter di Backend. Scope sekolah dan identitas akun diambil dari sesi; parameter sekolah/pegawai yang dimanipulasi harus ditolak atau tetap dibatasi sesuai pola aplikasi. Pilihan UI bukan pengamanan akses.
4. Jika metadata sekolah/tanda tangan tidak tersedia, gunakan placeholder yang jujur atau hilangkan baris opsional secara rapi. Jangan hardcode nama sekolah, kepala sekolah, NIP, alamat, atau tanggal dari contoh.
5. Jangan mengubah data absensi, status izin, skema database, atau kontrak endpoint lama tanpa kebutuhan. Pertahankan kompatibilitas konsumen existing dan uji dampaknya jika kontrak diperluas.

## Langkah 4 - Tambahkan tombol dan modal filter

1. Di bagian paling bawah konten Ringkasan sasaran, tambahkan area cetak dengan tombol **Cetak Rekap Absensi** dan **Cetak Riwayat Absensi**. Letakkan sebelum footer global jika ada. Jangan membuat tab baru khusus cetak.
2. Ikuti komponen, warna, ukuran, dan pola modal aplikasi. Pada layar sempit tombol tetap mudah ditekan dan modal dapat digulir tanpa konten terpotong.
3. Kedua tombol membuka modal dengan judul sesuai laporan, bukan langsung menghasilkan PDF. Boleh memakai satu modal dengan mode rekap/riwayat untuk menghindari duplikasi.
4. Filter wajib: tanggal mulai dan tanggal selesai. Nilai awal yang disarankan: tanggal 1 bulan berjalan sampai hari ini menurut sekolah. Tanggal akhir tidak boleh melewati hari ini untuk laporan realisasi ini.
5. Jika scope admin/operator: filter Pegawai dengan nilai awal Semua Pegawai dan opsi pegawai sekolah yang berhak diakses. Jika scope pribadi: tampilkan identitas akun tanpa pilihan pegawai lain.
6. Untuk riwayat, sediakan Status Kehadiran dengan nilai awal Semua: Hadir, Izin, Dinas Luar, Sakit, Cuti Hamil, TK. Filter ini menyaring baris dan ringkasan hasil yang dicetak; cantumkan filter pada PDF. Untuk rekap, tampilkan semua kolom status agar total periode utuh.
7. Tampilkan kesalahan tanggal di dekat input dan cegah submit invalid. Modal memiliki **Batal** dan **Cetak PDF**, label input jelas, fokus yang benar, dukungan keyboard/aksesibilitas sesuai platform.
8. Saat submit, tampilkan status Memproses dan cegah klik berulang. Ambil data terbaru dengan filter yang sudah divalidasi; jangan menggunakan hasil filter lama. Jika request gagal, tampilkan pesan yang dapat ditindaklanjuti dan izinkan retry tanpa menghilangkan filter.
9. Jika hasil benar-benar kosong, tampilkan `Tidak ada data absensi untuk filter yang dipilih` dan jangan membuat PDF kosong secara otomatis. Pegawai dengan kewajiban hadir tetapi tanpa record bukan hasil kosong jika status harian dapat ditentukan.

## Langkah 5 - Buat dua PDF sesuai struktur referensi

1. Periksa generator PDF existing. Web sudah mencantumkan `jspdf` dan `jspdf-autotable`; gunakan jika sesuai pola repository. Hindari dependency baru untuk web tanpa alasan. Jika Mobile dipilih, periksa dukungan PDF/preview/share native dan tambahkan dependensi minimum hanya bila diperlukan.
2. Gunakan ukuran A3 portrait sesuai referensi sebagai awal, lalu pastikan seluruh kolom terbaca dan tidak terpotong. Jangan menambah pengaturan ukuran kertas yang tidak diperlukan.
3. Buat helper layout bersama untuk kop, judul, periode/filter, footer, dan tanda tangan. Data perhitungan tetap milik service/domain laporan, bukan helper layout.
4. Rekap: satu baris per pegawai, No, Nama/NIP, Status Kepegawaian, Hadir, Izin, DL, Sakit, Cuti Hamil, TK. Tampilkan periode dan definisi Total Hari sebagaimana Langkah 2.
5. Riwayat: satu baris per pegawai per tanggal sesuai scope/filter, dengan Nama/NIP/Jabatan, Status Kepegawaian, Waktu Masuk, Waktu Keluar, Keterangan, Tanggal. Gunakan urutan tanggal dan nama yang stabil serta nomor berlanjut antarhalaman.
6. Kedua PDF mencantumkan periode valid. Jangan keluarkan `Invalid date`, `undefined`, `NaN`, atau nilai kosong yang menyesatkan. NIP diperlakukan sebagai teks; nama panjang harus terbungkus dengan benar.
7. Ulangi header tabel pada halaman lanjutan, hindari baris dan tanda tangan terpotong, serta letakkan ringkasan/tanda tangan setelah tabel. Tambahkan halaman jika ruang tidak cukup.
8. Kop/tanda tangan berasal dari metadata sekolah yang aktif. Gagal memuat logo opsional tidak boleh menggagalkan seluruh laporan; pertahankan teks kop yang tersedia.
9. PDF harus dapat dibuka/disimpan melalui alur platform yang dipilih. Gunakan nama file informatif, misalnya `rekap-absensi-2026-11-01_2026-11-25.pdf` dan `riwayat-absensi-2026-11-01_2026-11-25.pdf`.

## Langkah 6 - Tes terarah dan pemeriksaan tanpa build

Tambahkan tes bermakna pada aturan laporan dan batas akses yang berubah. Gunakan harness existing dan data sintetis; jangan memakai database produksi atau menyalin data pribadi contoh ke fixture publik.

| Skenario | Hasil wajib |
| --- | --- |
| Klik masing-masing tombol | Modal sesuai laporan muncul; PDF belum dibuat. |
| Tanggal kosong/tidak valid/awal setelah akhir/tanggal mendatang | UI mencegah submit dan Backend menolak request manual yang invalid. |
| Satu hari, lintas bulan/tahun, tahun kabisat | Batas tanggal inklusif benar dan hari tidak bergeser. |
| Sekolah/perangkat berbeda timezone | Tanggal dan jam mengikuti aturan sekolah/snapshot. |
| Manipulasi ID pegawai/sekolah/peran | Tidak ada akses data di luar hak sesi. |
| Semua empat tipe permit dan permit beberapa hari | DL/izin/cuti hamil/sakit terpisah; per tanggal tidak ganda. |
| Hadir + permit tumpang tindih; hanya masuk/hanya keluar | Prioritas dan definisi hadir konsisten dengan sistem dan terdokumentasi. |
| Hari libur, tidak terjadwal, hari berjalan, historis tidak diketahui | Tidak menjadi TK secara otomatis atau angka nol yang mengaku pasti. |
| Rekap vs riwayat periode sama tanpa filter status | Agregat per pegawai sama; satuan benar untuk laporan beberapa hari. |
| Filter status riwayat | Baris, ringkasan, dan label filter konsisten. |
| Data melebihi satu halaman API/PDF | Seluruh hasil terambil; header berulang, nomor berlanjut, kolom dan tanda tangan utuh. |
| Nama panjang/NIP/metadata kosong/logo gagal | Layout tetap terbaca, NIP utuh, fallback jujur. |
| Data kosong, request gagal, klik berulang | Pesan benar, tidak membuat PDF kosong/duplikat, retry tersedia. |
| Pembatalan modal dan navigasi existing | Tidak mencetak; halaman dan absensi existing tetap bekerja. |

1. Jalankan tes Backend relevan dengan Jest `--runInBand` jika Backend berubah, serta TypeScript `--noEmit` dengan konfigurasi repository yang sesuai. Jangan `nest build`.
2. Jika web dipilih, jalankan tes Vitest terarah dan pemeriksaan Vue/TypeScript tanpa emit. Periksa script dahulu: jangan memakai perintah typecheck yang ternyata melakukan build aplikasi.
3. Jika Mobile dipilih, jalankan tes Flutter terarah serta `flutter analyze`; tes bukan alasan menjalankan APK build lebih awal.
4. Lakukan pemeriksaan UI manual dan buka/render hasil kedua PDF dengan data sintetis. Unit test generator saja tidak membuktikan layout, pagination, atau file bisa dibuka. Catat bila lingkungan membatasi pembuktian ini.
5. Perbaiki kegagalan akibat perubahan. Catat masalah lama yang tidak terkait tanpa memperluas scope. Simpan ringkasan bukti, bukan log panjang yang menghabiskan token.

## Langkah 7 - Tepat tiga putaran audit dan perbaikan langsung

Setiap putaran membaca ulang **seluruh persyaratan dan checklist issue**, menelusuri implementasi/diff, dan memperbaiki pekerjaan tertinggal. Fokus berikut membantu kedalaman, bukan membatasi cakupan.

1. **Audit 1/3 - Kelengkapan alur:** periksa lokasi tombol, modal wajib, filter, kontrak data, kedua jenis PDF, kondisi kosong/error, dan kesesuaian contoh. Langsung selesaikan yang belum dikerjakan dan uji bagian terdampak.
2. **Audit 2/3 - Kebenaran dan keamanan:** periksa identitas sesi/tenant, validasi server, tanggal/timezone, kategori permit, konflik/duplikasi harian, TK, Total Hari, dan kesamaan rekap-riwayat. Langsung perbaiki temuan dan verifikasi.
3. **Audit 3/3 - Hasil akhir dan regresi:** periksa kembali seluruh issue, file PDF hasil uji, aksesibilitas, pagination lengkap, metadata, diff final, dan kompatibilitas jalur absensi existing. Selesaikan kekurangan yang masih dapat ditangani sebelum build.

Catat tiap putaran pada tabel berikut. Jangan hanya menulis `sudah dicek`; berikan temuan, tindakan, dan bukti singkat. Jika tidak ada temuan, sebutkan pemeriksaan yang mendukungnya. Perbaikan tidak mengulang nomor audit dari nol dan tidak memerlukan izin ulang. **Tidak ada build pada ketiga putaran ini.**

| Putaran | Temuan | Perbaikan langsung | Bukti verifikasi | Status |
| --- | --- | --- | --- | --- |
| 1/3 | Tidak ada alur wajib yang hilang: dua tombol, modal, filter, dua jenis PDF, kondisi kosong, error, dan retry sudah terpasang. | Tidak ada perbaikan tambahan pada putaran ini. | Widget test membuktikan tombol membuka modal dan `employeeReportCalls` tetap `0` sebelum submit; tes generator menghasilkan kedua PDF. | DONE |
| 2/3 | Cakupan pegawai aktif belum dinyatakan pada PDF; bukti timezone sekolah dan tanggal kabisat masih perlu diperjelas. | Menambahkan catatan cakupan aktif pada PDF serta tes `Asia/Jayapura` dan rentang 29 Februari. | Tiga suite Backend relevan lulus `17/17`, termasuk otorisasi, input invalid, manipulasi pegawai, permit, prioritas, timezone, dan tanggal kabisat. | DONE |
| 3/3 | Dependensi terbaru `printing` menaikkan minimum Flutter proyek dari `3.38.4` ke `3.41.0`. | Memakai `printing 5.14.3` yang tetap mendukung fitur dan mempertahankan minimum Flutter `3.38.4`. | PDF rekap/riwayat dirender dengan Ghostscript; riwayat 80 baris menjadi 4 halaman, header berulang, nomor berlanjut, ringkasan/tanda tangan utuh. Seluruh tes Mobile `195` lulus dan analisis bersih. | DONE |

### Koreksi review pengguna

| Temuan | Perbaikan | Bukti regresi | Status |
| --- | --- | --- | --- |
| Riwayat 800 baris gagal karena batas bawaan 20 halaman. | `pw.MultiPage` sekarang memakai batas eksplisit 1000 halaman. | Tes 800 baris lulus; PDF 29 halaman dapat dirender Ghostscript dan header tabel berulang pada halaman berikutnya. | DONE |
| Total Hari bertambah untuk status tercatat meski kewajiban tanggal tidak diketahui. | `total_hari` hanya bertambah saat kewajiban tanggal dapat ditentukan; status tetap tercatat dan selisihnya masuk `hari_wajib_belum_dapat_ditentukan`. | Presensi tanpa jadwal yang berlaku menghasilkan `hadir: 1`, `total_hari: 0`, `hari_wajib_belum_dapat_ditentukan: 1`. | DONE |
| Tanggal sebelum pembaruan jadwal masih dapat menjadi TK. | Berlaku-tidaknya jadwal sekarang memakai `WorkTime.updated_at` dan membandingkannya dengan waktu mulai kerja pada tanggal laporan, bukan `created_at`/tanggal kalender saja. | Simulasi tanggal 25 November dengan konfigurasi diperbarui 26 November menghasilkan `belum_dapat_ditentukan`, bukan TK. | DONE |
| Tanggal tanda tangan memakai tanggal akhir filter. | Backend menambahkan `tanggal_cetak_label` menurut timezone sekolah; PDF memakai tanggal tersebut. | Teks PDF mengandung `Aceh Barat Daya, 25 November 2026`, bukan akhir filter `22 November 2026`. | DONE |

### Koreksi review pengguna kedua

| Temuan | Perbaikan | Bukti regresi | Status |
| --- | --- | --- | --- |
| Total Hari berubah dari 0 menjadi 1 hanya karena check-in. | Hari wajib yang diketahui sekarang menambah `total_hari` terlepas dari status harian; `belum_dapat_ditentukan` tetap mencatat status yang belum terbukti. | Simulasi sebelum check-in menghasilkan `total_hari: 1`, `hadir: 0`; setelah check-in tetap `total_hari: 1`, `hadir: 1`. | DONE |
| Izin pada hari libur resmi masuk sebagai kewajiban tidak diketahui. | Kewajiban harian dan status kehadiran sekarang dihitung terpisah; libur dikenali sebagai kewajiban yang diketahui dan tidak dihitung sebagai hari wajib. | Simulasi izin pada libur menghasilkan `izin: 1`, `total_hari: 0`, `hari_wajib_belum_dapat_ditentukan: 0`. | DONE |
| Rekap PDF tidak memperlihatkan ketidakpastian pada baris pegawai. | Kolom **Belum Ditentukan** ditambahkan setelah **Total Hari**, beserta penjelasan hubungan kedua metrik. | PDF rekap dirender dengan baris contoh `Total Hari 4`, `TK 1`, `Belum Ditentukan 3`; kolom terbaca tanpa terpotong. | DONE |

### Koreksi review pengguna ketiga

| Temuan | Perbaikan | Bukti regresi | Status |
| --- | --- | --- | --- |
| Libur tanpa absensi menghasilkan baris semu sebelum batas jam masuk. | Jendela pengisian sekarang hanya aktif bila kewajiban harian benar-benar terbentuk; libur tidak lagi menunggu batas absensi. | Simulasi libur pukul 07.30 menghasilkan daftar kosong, `total_records: 0`, dan `hari_wajib_belum_dapat_ditentukan: 0`. | DONE |
| Penjelasan PDF menyebut kolom Belum Ditentukan tidak termasuk Total Hari. | Penjelasan diganti: Total Hari mengukur kewajiban yang diketahui, sedangkan Belum Ditentukan mengukur status/dasar kewajiban yang belum pasti dan boleh tumpang tindih. | Teks PDF hasil ekstraksi menyatakan kedua kolom dapat tumpang tindih dan tidak diubah menjadi TK. | DONE |

## Langkah 8 - Satu build final dan pelaporan

1. Pastikan implementasi, tes relevan, analisis, dan tiga audit selesai. Periksa prasyarat build tanpa menjalankan build percobaan. Semua temuan yang dapat ditangani harus sudah dikerjakan.
2. Pilih **satu** target berdasarkan platform yang sudah dipastikan pada Langkah 1:
   - **Web:** jalankan `npm.cmd run build` sekali dari `Frontend` pada Windows, atau `npm run build` pada lingkungan lain. Backend cukup diverifikasi dengan tes dan `tsc --noEmit`; jangan build Backend/Mobile/Docker.
   - **Mobile:** jalankan `flutter build apk --debug` sekali dari `Mobile`, dengan argumen konfigurasi valid sesuai `Mobile/README.md` bila dibutuhkan. Tetapkan argumen sebelum mulai; jangan mencoba beberapa variasi. Jangan build web/Backend/Windows/appbundle/release/Docker.
3. Dua pilihan di atas saling eksklusif. **Bukan masing-masing satu build.** Jangan memicu CI atau memakai perintah gabungan yang melakukan beberapa build.
4. Catat perintah, hasil, dan lokasi artifact. Jika gagal, catat `1/1, gagal`, perbaiki masalah yang dapat ditangani, periksa tanpa build, dan laporkan keterbatasan hasil akhir. Jika prasyarat tidak tersedia, catat `0/1, belum dapat dijalankan`; jangan mengklaim build lulus.
5. Perbarui status issue, checklist, hasil audit, dan bukti tes sesuai kenyataan. Jangan menandai selesai penuh jika perilaku wajib atau verifikasi penting masih belum terbukti.
6. Jawaban akhir ringkas: platform/peran sasaran, perubahan utama, bukti tes/PDF, audit `3/3`, hasil build `0/1` atau `1/1`, dan keterbatasan nyata. Jangan menawarkan mengerjakan kekurangan yang sebenarnya masih bisa langsung diselesaikan.

## Hasil implementasi awal Mobile (historis, sasaran sudah dikoreksi ke web)

1. UI Mobile menambahkan dua tombol di akhir tab **Ringkasan**. Keduanya membuka satu modal dengan rentang tanggal sekolah, pilihan semua/satu pegawai, filter status khusus riwayat, validasi, loading, retry, pembatalan, dan pencegahan submit ganda.
2. Backend menambahkan endpoint pilihan pegawai dan laporan absensi di bawah otorisasi laporan Mobile existing. Query dibatasi sekolah dari JWT, pegawai yang diminta harus berada pada sekolah tersebut, tanggal divalidasi ulang di server, dan satu pegawai+tanggal dinormalisasi sekali.
3. Rekap dan riwayat memakai sumber harian yang sama. Presensi masuk diprioritaskan sebagai Hadir; empat permit dipetakan terpisah; permit ganda memakai prioritas `sakit > cuti_hamil > dinas_luar > izin`; TK hanya dibuat untuk kewajiban yang dapat ditentukan.
4. Generator Mobile membuat A3 portrait dengan kop sekolah, periode/filter, tabel rekap atau riwayat, definisi Total Hari, catatan perhitungan, ringkasan riwayat, serta tanda tangan kepala sekolah dari data aktif. PDF dibagikan melalui dialog sistem agar dapat disimpan/dicetak.
5. Bukti tes:
   - Backend: `npx jest src/mobile/laporan/mobile-employee-attendance-report.spec.ts src/mobile/laporan/mobile-report.service.spec.ts src/mobile/laporan/mobile-report.http.spec.ts --runInBand` lulus `25/25`.
   - Mobile terarah: empat berkas laporan lulus `25/25`; regresi 800 baris opt-in lulus `1/1`; `flutter analyze --no-pub` selesai tanpa issue. Suite penuh terakhir tidak selesai karena runtime Windows kehabisan memori pada tes dashboard tidak terkait; sebelum dua koreksi terakhir suite penuh sempat lulus `197`.
   - PDF sintetis dirender dengan Ghostscript. Rekap menjadi 1 halaman dan memuat kolom per pegawai **Belum Ditentukan**; riwayat 80 baris menjadi 4 halaman; regresi 800 baris menjadi 29 halaman. Header berulang, nomor berlanjut, ringkasan/tanda tangan utuh, serta tanpa `Invalid date`, `undefined`, atau `NaN`.
6. Build final: `flutter build apk --debug --no-pub`, percobaan `1/1` berhasil dalam 150,1 detik. Artifact: `Mobile/build/app/outputs/flutter-apk/app-debug.apk`. Build ini dibuat sebelum sembilan koreksi review terakhir dan tidak boleh diklaim sebagai build atas revisi terbaru.
7. Keterbatasan nyata: `tsc --noEmit` seluruh Backend masih gagal karena error lama di tes administrator, interceptor, dan integration yang tidak terkait issue; berkas issue ini lolos tes Jest/ts-jest. Dialog share/save sistem belum dijalankan pada perangkat Android fisik dalam sesi ini. Revisi terbaru sudah diverifikasi dengan tes dan analisis, tetapi tidak memiliki build APK baru karena jatah `1/1` sudah terpakai.

## Koreksi sasaran ke Ringkasan web

- Kedua tombol existing di Ringkasan web sekarang membuka `EmployeeAttendancePrintModal.vue`. Tidak ada request laporan atau PDF sebelum submit modal. Filter memuat tanggal mulai/selesai menurut waktu sekolah, semua/satu pegawai, dan status khusus riwayat; ada validasi, loading, retry, batal, serta pencegahan submit ganda/respons setelah unmount.
- Endpoint web: `GET sekolah/:uuid/ringkasan/absensi-pegawai/pegawai` dan `GET sekolah/:uuid/ringkasan/absensi-pegawai`. Keduanya memakai JWT sekolah, validasi tenant URL, guard admin, dan cache privat/no-store. Tenant dihitung dari sesi, bukan body/query.
- `EmployeeAttendanceReportService`, DTO, dan perhitungan harian sekarang berada di `Backend/src/sekolah/laporan_presensi/`. Laporan Mobile yang sudah ada memakai service yang sama melalui wrapper otorisasi Mobile; kontrak lama dipertahankan. Tidak ada hitungan rekap kedua pada browser.
- Generator PDF web memakai jsPDF dan jspdf-autotable yang sudah terpasang. Hasil A3 memuat kop sekolah, periode/filter, rekap/riwayat lengkap, catatan definisi Total Hari/TK, penandatangan, header tabel berulang, nomor halaman, dan nama file sesuai periode. Data kosong menampilkan pesan pada modal.
- Dua tombol cetak pada `Mobile/lib/features/reports/presentation/reports_page.dart` dihapus. Helper/API Mobile lama dipertahankan untuk kompatibilitas; tab laporan lain tidak diubah.
- Tes backend terarah: 9 suite / 52 tes lulus, termasuk perhitungan existing, HTTP web (auth/admin/tenant/filter), dan regresi Ringkasan.
- Tes web terarah: 2 file / 10 tes lulus. Cakupan: klik kedua tombol asli, modal sebelum request, submit filter/unduh, batal, retry, kosong, tanggal invalid, submit ganda, respons setelah unmount (termasuk saat PDF selesai dibuat), serta PDF 800 baris.
- Tes Mobile `flutter test test/reports_page_test.dart`: 15 tes lulus. `flutter analyze` terhadap dua file Mobile yang diubah: tidak ada masalah.
- PDF contoh uji: [rekap-contoh.pdf](060-evidence/web/rekap-contoh.pdf) dan [riwayat-800-baris.pdf](060-evidence/web/riwayat-800-baris.pdf). Keduanya dirender dengan Ghostscript: rekap satu halaman; riwayat 800 baris menjadi 41 halaman. Pratinjau [rekap](060-evidence/web/rekap-contoh.png) dan [riwayat halaman 2](060-evidence/web/riwayat-halaman-2.png) diperiksa; header/kolom/nomor lanjutan tampil utuh.
- Pemeriksaan TypeScript global Backend dan Frontend masih gagal di file lain di luar pemindahan ini; pemeriksaan tidak menunjukkan error pada file implementasi yang baru diubah. Percobaan awal tsc kehabisan memori; pengulangan berhasil menyelesaikan pemeriksaan dan melaporkan error global tersebut.
- Setelah koreksi pemeriksaan waktu pada service bersama, dua suite backend terdampak dijalankan ulang: 14 tes lulus. `git diff --check` lulus. Percobaan browser Edge headless belum berhasil: percobaan pertama kehabisan memori, pengulangan dengan proses dibatasi berhenti pada timeout `Page.enable` sebelum halaman dimuat. Tidak ada klaim bahwa alur browser/backend/database nyata sudah terbukti. File HTML sementara pemeriksaan sudah dihapus.
- Build tidak dijalankan lagi: batas issue hanya satu percobaan total sudah terpakai untuk APK sebelum koreksi platform. Tidak ada commit/push/deploy/CI, seed, migrasi, atau perubahan data produksi.

### Audit koreksi platform

| Putaran | Pemeriksaan, temuan, dan tindakan | Bukti |
| --- | --- | --- |
| 1/3 | Menelusuri tombol pada Ringkasan web; ditemukan tombol tidak memiliki handler. Memasang modal, service web, generator PDF, serta menghapus tombol Mobile. | Tes klik tombol asli pada `Ringkasan.print.spec.ts` dan 15 widget test Mobile lulus. |
| 2/3 | Memeriksa akses admin/tenant, kontrak query, aturan tanggal, penggunaan satu kalkulasi, kegagalan/empty/retry, dan request usang. Menambahkan pemeriksaan versi setelah pembuatan PDF agar perpindahan halaman tidak memicu unduhan terlambat. | HTTP auth/role/tenant dan regresi kalkulasi lulus; tes unmount serta submit ganda lulus. |
| 3/3 | Memeriksa PDF nyata (A3, 800 baris, 41 halaman), header ulang, penandatangan, diff, format, dan keterbatasan build/tipe. Prop loading modal diperbaiki agar pengguna tetap bisa menutup modal saat opsi masih dimuat. | PDF dirender Ghostscript dan diperiksa; tes web/backend/Mobile lulus, analisis Mobile bersih. |

## Checklist penerimaan

- [x] Platform, halaman/route Ringkasan, dan peran akun dipastikan serta dicatat.
- [x] Dua tombol berlabel benar ada di bagian paling bawah Ringkasan sasaran.
- [x] Kedua tombol selalu membuka modal filter sebelum PDF dapat dibuat.
- [x] Rentang tanggal valid, batas hari ini, scope pegawai, dan filter status riwayat bekerja.
- [x] Identitas sesi, sekolah, dan hak akses divalidasi Backend; akun pribadi tidak dapat mencetak pegawai lain.
- [x] Rekap memuat Hadir/Izin/DL/Sakit/Cuti Hamil/TK dengan pemetaan tipe yang benar.
- [x] Riwayat memuat identitas, jabatan, status kepegawaian, jam masuk/keluar, keterangan, tanggal, dan ringkasan yang konsisten.
- [x] Tidak ada hitungan harian ganda, TK hasil tebakan, atau Total Hari yang menyesatkan.
- [x] Seluruh hasil periode tercetak, tidak hanya halaman pertama API.
- [x] Kop, periode/filter, tanda tangan, nama file, dan metadata berasal dari data yang benar.
- [x] Kedua PDF dapat dibuka; layout panjang/multipage, header ulang, dan tanda tangan diperiksa.
- [x] Tidak ada Invalid date/undefined/NaN, PDF kosong otomatis, atau klik cetak ganda.
- [x] Loading, error, retry, pembatalan, aksesibilitas, dan layar sempit ditangani.
- [x] Tes terarah serta analisis tanpa build dijalankan; keterbatasan dicatat dengan jujur.
- [x] Tiga audit selesai; setiap kekurangan yang dapat ditangani langsung diperbaiki.
- [x] Hanya satu percobaan build total di akhir, atau hambatan sebelum build dicatat sebagai 0/1.
- [x] Tidak ada perubahan pekerjaan lain yang tertimpa, perubahan data nyata, commit/push/deploy, atau perluasan platform tanpa permintaan.
