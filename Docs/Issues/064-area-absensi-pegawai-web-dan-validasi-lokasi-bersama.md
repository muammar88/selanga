# Issue 064 - Area absensi pegawai web dan validasi lokasi bersama

## Status dan tujuan

- Status: `OPEN - REGRESI DIPERBAIKI DAN TERVERIFIKASI; ARTIFACT FRONTEND BELUM FINAL`.
- Tanggal: 26 November 2026.
- Prioritas: tinggi; pemeriksaan lokasi adalah batas kepercayaan server.
- Area: Frontend Vue, Backend NestJS, dan integrasi lokasi absensi pegawai Flutter Mobile.
- Audit implementasi: `3/3`; audit regresi: `3/3`.
- Percobaan build final Frontend: `1/1` berhasil sebelum lima perbaikan regresi; artifact sekarang tidak mencakup source terbaru.

Pengguna membutuhkan alternatif absensi melalui browser bagi pegawai yang tidak bisa memakai Android. Pegawai login dengan akun yang sama dengan mobile, melihat area khusus absensi, dan melakukan absensi berdasarkan posisi perangkat. Tampilan harus selaras dengan tema landing page sekolah yang aktif.

Permintaan saat dokumen dibuat adalah **menulis issue, bukan langsung mengimplementasikan aplikasi**. Instruksi implementasi di bawah berlaku ketika AI ditugaskan mengerjakan issue ini.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, status Git, dan diff terkait sebelum mengedit. Pertahankan pekerjaan lain; jangan reset, clean, stash, atau restore massal.
2. Setelah diberi tugas implementasi, kerjakan sampai selesai. **Jangan terlalu banyak bertanya.** Tidak perlu bertanya untuk mulai, melanjutkan langkah, memilih nama helper, menambahkan tes relevan, atau memperbaiki temuan.
3. Gunakan pola repository dan keputusan awal di issue ini. Pertanyaan hanya untuk pilihan material terkait akses, data, keamanan, atau perubahan sulit dibatalkan yang belum terjawab. Gabungkan pertanyaan penting dalam satu pesan, sambil meneruskan pekerjaan independen.
4. Telusuri perilaku dan pemilik aturan sebelum mengubah kode. Gunakan kembali autentikasi, tema, aturan jadwal, timezone, dan pencatatan absensi yang sesuai. Jangan membuat dua mesin aturan untuk web dan mobile.
5. Setelah implementasi awal, lakukan **tepat TIGA putaran pengecekan seluruh issue**. Pada setiap putaran, **langsung kerjakan bagian yang belum dikerjakan dan perbaiki kesalahan**, kemudian verifikasi bagian terdampak. Jangan hanya memberikan daftar pekerjaan kepada pengguna.
6. Tiga putaran adalah tiga audit kelengkapan, bukan tiga implementasi, tiga kali seluruh tes, atau tiga build. Ulang tes hanya bila perubahan/temuan baru membutuhkannya.
7. **Build hanya SATU percobaan TOTAL, khusus Frontend, di AKHIR setelah ketiga audit, semua perbaikan, dan tes selesai.** Jangan build Backend, APK, appbundle, Docker, atau memicu CI sebagai build tambahan. Pemeriksaan Backend/Mobile menggunakan tes dan analisis tanpa build distribusi.
8. Build gagal tetap menghabiskan jatah `1/1`. Perbaiki penyebab yang dapat ditangani dan periksa tanpa build, lalu laporkan artifact belum terverifikasi. Jangan menjalankan percobaan kedua lewat alias/perintah lain.
9. Jangan commit, push, deploy, reset database, seed penuh, atau mengubah data produksi tanpa instruksi pengguna. Pengujian database hanya pada database tes terisolasi.
10. Catat bukti nyata, hambatan, dan keterbatasan; jangan mengaku sudah menguji lokasi fisik/perangkat bila hanya menggunakan mock.

## Temuan awal dan dampaknya

Temuan berikut berasal dari pembacaan source saat issue dibuat; periksa ulang karena kode bisa berubah.

| Temuan | Bukti awal | Dampak/perbaikan yang dituju |
| --- | --- | --- |
| Area pegawai web sudah ada, tetapi bukan khusus absensi | Tema `default/Pegawai.vue` memuat presensi, jadwal mengajar, pengumuman, dan dashboard | Gunakan fondasi existing, sederhanakan area pegawai pribadi ke absensi |
| Web memakai alur presensi berbeda dari mobile | Web mengirim ke `/pegawai/presensi`; mobile memiliki aksi `masuk` dan `pulang` | Samakan aturan domain tanpa menyamakan token/guard secara sembarangan |
| Aksi mobile belum menerima posisi perangkat | Controller mobile `checkIn`/`checkOut` hanya meneruskan identitas; service mencatat tanpa pemeriksaan koordinat | Tambahkan payload lokasi, validasi server, dan integrasi klien |
| Struktur penyimpanan lokasi sudah tersedia | `Sekolah.latitude`, `longitude`, `attendance_radius`; `Presensi.check_in_latitude/longitude`, `check_out_latitude/longitude` | Reuse kolom; jangan membuat tabel/migrasi duplikat |
| Logout web tema default hanya membersihkan penyimpanan browser | `leaveEmployeeArea()`; UI menjelaskan sesi server masih berlaku | Buat alur logout cookie yang benar untuk area ini; telusuri dukungan pencabutan sesi existing |
| Cookie pegawai masih memakai `secure: false` pada controller yang dibaca | `auth_pegawai.controller.ts` | Terapkan kebijakan cookie produksi HTTPS melalui pola konfigurasi repository |

Lokasi browser bukan bukti kehadiran yang mustahil dipalsukan. Laptop bisa menggunakan Wi-Fi atau sumber lain, sehingga akurasinya dapat lebih buruk daripada HP. Jangan menjanjikan deteksi GPS palsu sempurna dan jangan mengganti lokasi gagal dengan IP, koordinat sekolah, atau koordinat dummy.

## Batas cakupan dan keputusan awal

1. Sasaran adalah **akun pegawai pribadi**, bukan dashboard administrator/operator sekolah. Jangan menghapus fitur pengelolaan pegawai milik admin.
2. Gunakan `/login-pegawai` dan `/pegawai` existing jika sesuai route aktual. Akses dari landing page berlabel jelas, misalnya `Absensi Pegawai`.
3. Akun, kata sandi, tenant, dan record presensi sama dengan mobile; tidak ada registrasi atau database akun baru. Sesi web tetap menggunakan mekanisme browser yang aman, bukan menyalin token mobile ke localStorage.
4. Cakupan awal halaman: identitas singkat, status hari ini, jadwal, masuk, pulang, riwayat pribadi bulanan, ringkasan pribadi yang sudah tersedia, dan keluar. Riwayat/ringkasan adalah keputusan awal agar sepadan dengan absensi mobile; jangan menambah PDF, pengajuan izin, profil editor, dashboard mengajar, atau fitur lain.
5. Tampilan mengikuti tema sekolah aktif, minimal jalur tema `default`, `sma9abdya`, dan fallback tema lain yang menggunakan area pegawai. Periksa resolusi tema aktual; hindari salinan logika absensi di setiap tema.
6. Pemeriksaan lokasi berlaku pada pencatatan mandiri **web dan mobile**. Perubahan mobile terbatas pada pengambilan lokasi, pengiriman payload, dan keadaan error terkait. Jangan merombak seluruh aplikasi mobile.
7. Endpoint administrasi koreksi presensi boleh tetap memiliki kewenangan existing dengan guard admin. Akun pegawai tidak boleh menggunakannya sebagai jalan pintas.
8. Backend wajib menolak aksi mandiri tanpa lokasi. Aplikasi mobile lama yang belum mengirim lokasi akan perlu diperbarui; dokumentasikan kompatibilitas ini. Jangan menambah fallback menerima tanpa lokasi untuk menjaga aplikasi lama.

## Peta source untuk ditelusuri

Ini referensi awal, bukan daftar file yang wajib diubah seluruhnya.

| Lokasi | Peran |
| --- | --- |
| `Frontend/src/views/sekolah/{LandingView,LoginPegawaiView,PegawaiView}.vue` | Resolusi tema, metadata, dan halaman sekolah |
| `Frontend/src/themes/default/{Landing,LoginPegawai,Pegawai}.vue` | Tema default dan area pegawai existing |
| `Frontend/src/themes/default/components/` dan `theme.css` | Header, footer, komponen keadaan, dan gaya bersama |
| `Frontend/src/themes/sma9abdya/` | Tema lain beserta navigasi/konten pegawai existing |
| `Frontend/src/service/api_pegawai.ts`, `createApiService.ts` | Cookie, refresh, kegagalan autentikasi |
| `Frontend/src/utils/pegawaiAttendanceTime.ts` | Alur waktu presensi web existing; periksa sebelum reuse |
| `Backend/src/sekolah/auth_pegawai/`, `common/guards/jwt-pegawai-auth.guard.ts` | Login, refresh, cookie, dan identitas pegawai web |
| `Backend/src/sekolah/pegawai/` | Telusuri pemilik endpoint `/pegawai/presensi` aktual |
| `Backend/src/sekolah/presensi/`, `presensi_pegawai/` | Presensi dan riwayat existing; bedakan hak admin/pribadi |
| `Backend/src/mobile/absensi/mobile-employee-attendance.{controller,service}.ts` | Aksi masuk/pulang, status, capability, dan riwayat mobile |
| `Backend/src/mobile/absensi/attendance-support.ts` | Identitas, sekolah, tanggal, dan rentang riwayat |
| `Backend/src/sekolah/common/time/` | Timezone dan evaluasi keterlambatan |
| `Backend/src/sekolah/pengaturan_umum/` | Konfigurasi koordinat/radius sekolah existing |
| `Backend/prisma/schema.prisma` | Kolom lokasi, presensi, indeks unik, dan konfigurasi sekolah |
| `Mobile/lib/features/attendance/{data,presentation,models}/` | Klien API, controller, UI dan model absensi |
| `Mobile/lib/features/auth/`, `Mobile/lib/core/session/` | Akun, sesi, refresh, dan logout mobile existing |
| `Mobile/pubspec.yaml`, `Mobile/android/` | Dependency lokasi dan permission Android |

## Langkah 1 - Audit alur yang ada sebelum mengedit

1. Telusuri route landing -> login -> area pegawai -> request -> guard -> service -> database untuk web dan mobile. Identifikasi semua endpoint yang dapat menulis presensi mandiri.
2. Periksa kesamaan sumber akun dan penolakan akun nonaktif. Pastikan tenant dari domain/route cocok dengan tenant sesi dan pegawai masih anggota sekolah tersebut.
3. Catat aturan existing: jendela masuk/pulang, hari libur, izin, jadwal kosong, evaluasi terlambat, timezone, unik pegawai/tanggal, dan perilaku request ulang.
4. Telusuri pengaturan koordinat/radius termasuk satuannya pada UI, DTO, seed, dan pemakaian lain. Gunakan meter pada kontrak baru; jika penyimpanan existing berbeda, lakukan konversi eksplisit dan tes. Jangan mengubah arti nilai existing diam-diam.
5. Temukan pemilik domain yang layak dipakai bersama. Bila service mobile sekarang memiliki seluruh aturan, pindahkan secara koheren ke modul domain bersama dan jadikan controller web/mobile adaptor identitas/payload. Jangan membuat service web yang menyalin aturan mobile atau memanggil HTTP internal ke controller mobile.
6. Tuliskan ringkasan keputusan arsitektur dan daftar jalur bypass yang harus ditutup di catatan implementasi issue.

## Langkah 2 - Tetapkan kontrak lokasi dan invariant server

1. Setiap aksi masuk/pulang baru menerima `latitude`, `longitude`, `accuracy` dalam meter, dan `captured_at` waktu pengambilan posisi. Gunakan DTO/pola penamaan repository secara konsisten dan dokumentasikan contoh request/response.
2. Tolak field wajib hilang, null, string yang tidak sesuai kontrak, nonfinite, lintang di luar -90..90, bujur di luar -180..180, akurasi negatif, dan timestamp tidak valid. Koordinat nol sah; jangan gunakan pemeriksaan truthy.
3. Koordinat pusat sekolah dan radius berasal dari sekolah pada sesi di database. Klien tidak boleh menentukan pusat/radius, waktu presensi, hasil jarak, atau status `di dalam area` yang dipercaya server.
4. Konfigurasi sekolah harus lengkap, koordinat valid, radius finite dan positif. Bila belum siap, tolak pencatatan dengan pesan meminta pegawai menghubungi operator; jangan menerima absensi tanpa lokasi atau mengarang radius default.
5. Gunakan helper jarak yang sudah ada bila sesuai; jika belum ada, helper Haversine kecil dengan keluaran meter cukup. Jarak pusat yang sama adalah 0 dan batas radius bersifat inklusif (`distance <= radius`).
6. Tolak posisi kadaluarsa atau akurasi yang terlalu buruk, selain menolak posisi di luar radius. Periksa kebijakan existing terlebih dahulu. Bila belum ada: gunakan umur maksimum 60 detik, toleransi timestamp masa depan 30 detik, dan akurasi maksimum `min(100 meter, radius sekolah)`. Simpan sebagai konstanta domain yang terdokumentasi, bukan menu konfigurasi baru. Timestamp/accuracy tetap klaim perangkat, bukan bukti anti-pemalsuan.
7. Jangan memperbesar radius dengan nilai accuracy dari klien. Posisi dengan jarak di luar radius tetap ditolak walaupun lingkaran akurasinya menyentuh sekolah. Jelaskan kebijakan tersebut di pesan/UI yang relevan.
8. Validasi lokasi dan aturan jadwal harus terjadi sebelum write baru. Simpan koordinat masuk/pulang pada kolom masing-masing dalam write yang sama dengan waktu server. Kegagalan tidak boleh meninggalkan catatan parsial.
9. Pertahankan idempotensi: request ulang terhadap aksi yang sudah tercatat tidak mengubah waktu/koordinat pertama. Tidak boleh menciptakan catatan baru atau mengisi koordinat historis dengan posisi saat retry. Dokumentasikan urutan validasi terhadap pengembalian hasil aksi existing.
10. Pertahankan perlindungan balapan request pada database, termasuk pulang hanya setelah masuk dan write pulang bersyarat. Jangan hanya mengandalkan tombol disabled atau cek-read lalu update tanpa syarat.
11. Gunakan waktu server dan timezone sekolah untuk tanggal, jadwal, serta evaluasi keterlambatan; jangan percaya jam perangkat. Periksa ulang aturan di server walaupun UI menampilkan tombol aktif.
12. Response memiliki alasan stabil yang bisa dipetakan UI: konfigurasi lokasi belum siap, posisi usang, akurasi kurang, di luar area, jadwal tertutup, dan sesi invalid. Jangan membocorkan stack trace/token atau lokasi pegawai lain.

## Langkah 3 - Integrasikan Backend tanpa jalur bypass

1. Tambahkan status lokasi sekolah yang diperlukan pada response pribadi, terbatas pada konfigurasi absensi yang relevan. Tidak perlu mengungkap koordinat pribadi pegawai pada landing publik.
2. Sediakan adaptor web ber-guard pegawai untuk status hari ini, masuk, pulang, dan riwayat pribadi; gunakan kontrak domain bersama dengan mobile.
3. Ambil pegawai/sekolah dari identitas terverifikasi. Abaikan/tolak ID pegawai, sekolah, atau peran bebas dari body/query yang mencoba mengganti sasaran.
4. Hubungkan endpoint mandiri mobile ke kontrak dan validator yang sama. Perbarui dokumentasi API dan tes yang terkena perubahan payload.
5. Tutup endpoint mandiri lama yang bisa menerima tanpa lokasi: alihkan secara internal ke domain tervalidasi dengan kontrak yang jelas, atau tolak secara eksplisit. Jangan menyisakan jalur `/pegawai/presensi` lama yang tetap menulis bebas.
6. Pastikan akun pegawai tidak bisa memakai endpoint admin koreksi/CRUD presensi. Pertahankan hak admin existing dan audit yang tersedia; jangan menerapkan GPS pribadi kepada koreksi administratif secara membabi buta.
7. Gunakan kolom koordinat existing; migrasi hanya jika kebutuhan yang terbukti belum terwakili. Jangan mewajibkan lokasi pada record historis atau menghapus record lama.
8. Jika butuh menyimpan accuracy/timestamp untuk alasan nyata, jelaskan kebutuhan, migrasi nullable, dan kompatibilitasnya terlebih dahulu dalam catatan; jangan menambah schema hanya untuk menyalin seluruh payload.

## Langkah 4 - Rapikan login, sesi, dan logout web

1. Gunakan akun existing yang sama dengan mobile. Login salah, akun nonaktif, sesi kedaluwarsa, dan lintas tenant harus ditangani tanpa membuka area pribadi.
2. LocalStorage profil bukan bukti autentikasi. Saat refresh/direct URL, verifikasi melalui API ber-guard dan tangani 401/403 sesuai pola sesi repository.
3. Pertahankan cookie HttpOnly dan gunakan Secure pada produksi HTTPS. Gunakan konfigurasi domain/path/SameSite existing yang benar; jangan melonggarkan CORS atau menonaktifkan perlindungan untuk mengatasi login.
4. Periksa perlindungan CSRF/origin yang berlaku untuk endpoint cookie yang menulis data. Ikuti mekanisme repository; bila belum ada, terapkan perlindungan yang sesuai arsitektur, bukan menganggap cookie HttpOnly cukup mencegah CSRF.
5. Implementasikan endpoint/alur logout web jika belum ada: hapus cookie akses dan refresh dengan atribut domain/path yang cocok serta bersihkan state browser. Gunakan pencabutan refresh/sesi existing bila tersedia.
6. Jangan mengaku token stateless yang sudah tersalin otomatis dicabut hanya karena cookie dihapus. Dokumentasikan jaminan logout sebenarnya; jangan memperluas tugas menjadi penulisan ulang seluruh autentikasi tanpa kebutuhan.
7. Pastikan refresh tidak berulang tanpa batas, tidak mengirim ulang write secara membabi buta, dan sesi pegawai tidak bertabrakan dengan sesi administrator.

## Langkah 5 - Buat area web khusus absensi sesuai tema landing

1. Gunakan warna, logo, font, latar, header/footer, dan tombol dari tema aktif. Utamakan komponen logika absensi bersama dengan wrapper tema yang tipis.
2. Setelah login, tampilkan nama/foto atau fallback, sekolah, tanggal/jam sekolah, jadwal masuk/pulang, status hari ini, dan tombol tindakan yang sesuai capability server.
3. Hapus menu/konten jadwal mengajar, pengumuman, dan fitur nonabsensi dari area pegawai pribadi ini. Navigasi publik landing boleh tetap ada sebagai bagian template; jangan merusak halaman publik atau admin.
4. Minta lokasi dalam konteks tindakan pengguna melalui Geolocation API browser dengan akurasi tinggi, tanpa cache (`maximumAge: 0`) dan timeout terbatas. Ambil posisi baru setiap aksi; jangan mengambil terus-menerus di background.
5. Tampilkan keadaan: meminta izin, mencari lokasi, posisi siap, mengirim, berhasil, ditolak, timeout, browser tidak mendukung, dan akurasi kurang. Berikan tombol coba lagi dan instruksi izin yang singkat.
6. Jelaskan kebutuhan HTTPS/izin lokasi. Localhost dapat dipakai pengujian sesuai dukungan browser; domain HTTP biasa tidak dianggap lingkungan geolocation yang valid. Jangan meminta pegawai mengatur browser menjadi tidak aman.
7. Tampilkan jarak/akurasi dan hasil verifikasi bila tersedia, tanpa menyatakan berhasil sebelum response server. Peta bukan kewajiban; jangan menambah layanan peta berbayar/API key untuk issue ini.
8. Cegah klik ganda selama pengambilan lokasi/pengiriman. Jika POST timeout, muat status server terlebih dahulu sebelum menawarkan ulang; jangan menyimpulkan write pasti gagal.
9. Riwayat/ringkasan hanya milik pegawai pada sesi, filter bulan memakai kontrak existing, dan daftar mengikuti pagination. Tampilkan waktu kosong secara jujur serta bedakan kosong dari gagal muat.
10. Navigasi, focus, label, status pembaca layar, kontras, dan tombol harus dapat dipakai dengan keyboard. Periksa lebar 360, 768, dan 1440 piksel tanpa scroll horizontal yang tidak perlu.
11. Gunakan label `Keluar` dengan perilaku logout sebenarnya. Jangan menampilkan rincian implementasi endpoint/token kepada pengguna produk.

## Langkah 6 - Lengkapi pengambilan lokasi pada mobile

1. Periksa dependency terpasang terlebih dahulu. Jika belum ada pemilik fitur lokasi, tambahkan dependency Flutter lokasi yang terpelihara dan kompatibel SDK, beserta lockfile dan permission minimum yang diperlukan.
2. Minta lokasi foreground saat tindakan absensi. Jangan meminta background location atau pelacakan di luar tindakan absensi.
3. Tangani layanan lokasi mati, izin ditolak, ditolak permanen, timeout, akurasi kurang, serta lokasi usang dengan pesan dan retry yang sesuai; akses pengaturan hanya melalui tindakan pengguna.
4. Kirim payload lokasi yang sama pada masuk/pulang dan pertahankan perilaku refresh status setelah hasil meragukan. Tidak boleh fallback mengirim tanpa koordinat.
5. Pertahankan jadwal, capability, riwayat, ringkasan, dan navigasi absensi mobile existing. Tambahkan konfigurasi platform lain hanya bila platform itu memang didukung proyek saat pelaksanaan; jangan mengaku dukungan yang belum diuji.
6. Dokumentasikan kebutuhan pembaruan klien mobile dan konfigurasi sekolah sebelum backend ketat dirilis. Tidak ada deployment dalam issue ini; jangan membuat mode bypass sementara di produksi.

## Langkah 7 - Tes terarah sebelum audit dan build

Gunakan test harness existing dan data sintetis. Tambahkan tes invariant dan batas akses, bukan tes yang hanya mengulang baris implementasi.

| Skenario | Hasil wajib |
| --- | --- |
| Login web memakai akun mobile; salah sandi/nonaktif | Akun benar dapat masuk; yang tidak valid ditolak |
| Direct URL, localStorage palsu, sesi habis, logout | Tidak membuka data pribadi tanpa sesi; cookie/state logout dibersihkan |
| Tenant/pegawai dimanipulasi, role admin palsu | Tidak bisa membaca/menulis data lintas akun/sekolah |
| Endpoint lama dan endpoint admin dicoba sebagai pegawai | Tidak bisa bypass aturan lokasi/hak akses |
| Payload koordinat kosong/null/string invalid/nonfinite/di luar rentang | Ditolak sebelum write; angka nol yang valid tidak dianggap kosong |
| Konfigurasi sekolah hilang/radius nol/negatif/invalid | Ditolak dengan pesan konfigurasi; data tidak berubah |
| Titik sama, di dalam, tepat batas, di luar radius | Perhitungan meter dan batas inklusif benar; luar radius ditolak |
| Accuracy buruk/negatif, timestamp usang/masa depan | Kebijakan kualitas/freshness diterapkan konsisten di dua klien |
| Posisi di luar radius dengan accuracy besar | Tidak diterima melalui pembesaran radius |
| Masuk/pulang valid dari web dan mobile | Tersimpan pada record pribadi yang sama, waktu server dan koordinat benar |
| Dua request bersamaan atau retry sesudah sukses | Tidak duplikat; waktu/koordinat pertama tidak tertimpa |
| Pulang sebelum masuk, jadwal tertutup, libur, izin | Aturan existing tetap berlaku dan diperiksa server |
| Perangkat beda timezone dan pergantian tanggal sekolah | Tanggal/jadwal/evaluasi konsisten dengan timezone sekolah |
| Izin lokasi ditolak, GPS mati, timeout, HTTP tidak aman | Pesan dan retry benar; tidak ada write tanpa lokasi |
| POST timeout setelah server sukses | Status dimuat ulang; tidak menimpa hasil pertama |
| Riwayat lama tanpa koordinat, kosong, pagination, API gagal | Tidak merusak data lama; tampilan jujur dan hanya data sendiri |
| Tema aktif/fallback, 360/768/1440 px, keyboard | Selaras landing, responsif, fokus/label/status dapat diakses |
| Logout/CSRF/origin dan refresh bersamaan | Cookie sesuai konfigurasi; write tidak sah ditolak; refresh tidak loop |

1. Backend: jalankan Jest terarah, termasuk HTTP/guard dan integrasi database terisolasi untuk concurrency bila harness tersedia. Gunakan TypeScript `--noEmit` dengan konfigurasi yang sesuai; jangan `nest build`.
2. Frontend: jalankan Vitest terarah dan Vue/TypeScript tanpa emit. Baca konfigurasi dahulu: script `type-check` saat issue dibuat memakai `vue-tsc --build`; jangan pakai script tersebut sebagai pemeriksaan tanpa build. Pilih invocation `vue-tsc --noEmit` dengan project yang benar.
3. Mobile: jalankan tes API/controller/UI terkait dan `flutter analyze`; jangan build APK/appbundle. Validasi konfigurasi permission secara statis serta uji perangkat jika tersedia.
4. Lakukan smoke test web dengan posisi browser simulasi di dalam/luar area serta izin ditolak. Bedakan bukti simulasi dari pengujian fisik. Jika browser/perangkat/DB tes tidak tersedia, catat skenario yang belum terbukti, lanjutkan pemeriksaan yang bisa dilakukan.
5. Ulang tes hanya pada bagian yang berubah/gagal atau punya risiko baru. Jangan mengulang seluruh suite tiga kali untuk memenuhi angka audit.

## Langkah 8 - Tepat tiga putaran audit, perbaiki langsung

Pada **setiap putaran**, baca ulang seluruh persyaratan dan checklist, cocokkan dengan source/diff dan bukti tes. Fokus berikut hanya membantu kedalaman, bukan membatasi bagian yang harus diperiksa.

1. **Audit 1/3 - Kelengkapan alur:** landing, login, tema, status, lokasi, masuk/pulang, riwayat, logout, serta integrasi mobile. Langsung implementasikan bagian tertinggal dan uji perubahan terkait.
2. **Audit 2/3 - Keamanan dan data:** guard, tenant, CSRF/cookie, endpoint bypass, DTO, konfigurasi/radius, kualitas lokasi, timezone, idempotensi, concurrency, histori dan kompatibilitas klien lama. Langsung perbaiki temuan dan verifikasi invariant terdampak.
3. **Audit 3/3 - Regresi dan kesiapan akhir:** baca kembali issue/diff keseluruhan, cek error/retry, aksesibilitas, tema/fallback, tes, dokumentasi, dan scope. Selesaikan kekurangan lalu tes bagian yang berubah sebelum build.

Catat hasil ringkas masing-masing putaran: temuan, perbaikan/file, bukti verifikasi, dan hambatan nyata. Jika perbaikan pada putaran ketiga mengubah bagian yang sudah dicek, verifikasi ulang bagian itu dalam putaran ketiga sebelum menutupnya. Jangan berhenti dengan pekerjaan yang bisa diselesaikan hanya karena penghitung sudah `3/3`.

## Langkah 9 - Satu build final dan laporan

1. Pastikan implementasi, ketiga audit, semua koreksi, tes terarah dan analisis selesai. Pastikan belum ada build distribusi pada pelaksanaan issue ini.
2. Dari direktori `Frontend`, jalankan **`npm.cmd run build` tepat satu kali**. Catat exit code dan ringkasan hasil; ini satu-satunya build yang dijadwalkan.
3. Jika berhasil, periksa artifact/preview yang sudah dihasilkan bila perlu, tanpa rebuild. Backend dan Mobile tidak memiliki artifact distribusi baru; laporkan bahwa pembuktiannya berupa tes/analisis.
4. Jika gagal, jangan ulang build. Perbaiki penyebab yang dapat ditangani dan lakukan verifikasi tanpa build, lalu catat bahwa artifact final belum terverifikasi. Jika ada perubahan source setelah build sukses, nyatakan artifact tidak mencakup perubahan tersebut; jangan mengklaim build final cocok dengan source.
5. Update status issue sesuai bukti. Bagian wajib yang terhalang harus tetap ditandai belum selesai/belum terverifikasi; jangan mencentang karena direncanakan.
6. Laporan akhir singkat: perubahan, tes/analisis, audit `3/3`, build `1/1` beserta hasil, kompatibilitas klien, dan hambatan yang benar-benar ada. Jangan sertakan log besar atau secrets.

## Checklist penerimaan

- [x] Akun pegawai existing dapat login web; akses tenant/akun lain ditolak.
- [x] Area pegawai pribadi hanya memuat fitur absensi dan selaras tema landing aktif/fallback.
- [x] Masuk, pulang, status, riwayat/ringkasan pribadi dan logout berfungsi.
- [x] Web dan mobile mengambil posisi baru dengan izin foreground serta menangani kegagalan lokasi.
- [x] Server memvalidasi payload, konfigurasi sekolah, umur posisi, accuracy, jarak dan jadwal sebelum write baru.
- [x] Waktu server, timezone sekolah, koordinat per aksi, idempotensi dan concurrency tetap benar.
- [x] Semua jalur mandiri lama ditutup dari bypass; hak koreksi administratif tetap terpisah.
- [x] Cookie produksi/CSRF/origin diperiksa dan logout tidak sekadar membersihkan localStorage.
- [x] Data historis tetap utuh; tidak ada fallback tanpa lokasi atau koordinat buatan.
- [x] Tes/analisis relevan lulus atau keterbatasannya dicatat secara spesifik.
- [x] Ketiga putaran audit selesai dengan perbaikan langsung, bukan daftar saran.
- [x] Satu percobaan build Frontend dilakukan hanya di akhir; tidak ada build Backend/Mobile/CI tambahan. Artifact menjadi stale setelah regresi pasca-build diperbaiki.
- [x] Perubahan kontrak dan kebutuhan pembaruan mobile didokumentasikan; tidak ada deploy/commit/push otomatis.

## Catatan pelaksanaan (diisi AI ketika implementasi)

- **Pemilik domain bersama:** `EmployeeAttendanceService` di `Backend/src/sekolah/presensi_pegawai/employee-attendance.service.ts`. Controller web `sekolah/:uuid/pegawai/absensi/*` dan controller mobile `/mobile/:uuid/absensi-pegawai/*` hanya menjadi adaptor identitas/payload. Modul `EmployeeAttendanceModule` dipakai oleh kedua jalur.
- **Endpoint web pribadi:** `GET .../pegawai/absensi/hari-ini`, `POST .../pegawai/absensi/masuk`, `POST .../pegawai/absensi/pulang`, dan `GET .../pegawai/absensi/riwayat?month=YYYY-MM&page=1&limit=10`. Endpoint lama `POST .../pegawai/presensi` ditutup dan sekarang menghasilkan 404.
- **Kontrak aksi:** body masuk/pulang wajib berisi `latitude`, `longitude`, `accuracy`, dan `captured_at` ISO-8601. Contoh: `{"latitude":4.695135,"longitude":96.759255,"accuracy":12,"captured_at":"2026-11-26T01:02:03.000Z"}`. Respons sukses berisi `action.verification.distance_meters`, `accuracy_meters`, dan `radius_meters` serta status terbaru.
- **Satuan dan kebijakan lokasi:** `Sekolah.attendance_radius` dan `accuracy` menggunakan meter. Radius wajib finite dan positif; titik pusat dan radius diambil dari record sekolah sesi, bukan body klien. Maksimum usia posisi 60 detik, toleransi waktu masa depan 30 detik, dan akurasi maksimum `min(100 meter, radius sekolah)`. Jarak Haversine memakai batas inklusif. Akurasi tidak memperbesar radius.
- **Konfigurasi sekolah:** koordinat pusat harus valid dan radius positif. Konfigurasi kosong/tidak lengkap menonaktifkan capability tindakan dan aksi baru ditolak dengan `location_not_configured`; tidak ada fallback IP, koordinat pusat, atau koordinat dummy.
- **Keamanan sesi:** web memakai cookie HttpOnly `token-pegawai` dan refresh yang Secure + SameSite Strict di produksi. Refresh memverifikasi sekolah dan status aktif pegawai. Mutasi cookie web dilindungi pemeriksaan Origin tenant/same-origin. Logout `POST sekolah/:uuid/logout_pegawai` menghapus kedua cookie dan state browser. Token akses JWT yang sudah tersalin tetap stateless sampai kedaluwarsa; logout ini tidak diklaim sebagai pencabutan seluruh access token.
- **Kompatibilitas klien:** mobile versi baru mengirim payload lokasi foreground dan memakai `geolocator ^14.0.2` dengan permission Android foreground serta deskripsi izin iOS. Build mobile lama yang belum mengirim lokasi akan menerima HTTP 400 setelah backend ketat dirilis; tidak ada mode bypass tanpa lokasi.
- **Audit 1/3:** alur landing -> login -> area -> status -> lokasi -> masuk/pulang -> riwayat -> logout dan kedua adaptor controller diperiksa. Ditambahkan workspace absensi bersama bertema, tautan landing eksplisit, pagination/filter riwayat, refresh status setelah hasil POST meragukan, dan area mobile yang menampilkan kegagalan lokasi.
- **Audit 2/3:** guard tenant/role, identitas body yang dibuang oleh whitelist DTO, endpoint lama, hak admin, cookie/origin, payload nonfinite/boolean/rentang, konfigurasi radius, freshness/accuracy, batas jarak, timezone, idempotensi, dan update bersyarat diperiksa. Ditemukan lalu diperbaiki celah konversi boolean pada DTO dan penerapan batas akurasi yang belum ada di klien mobile.
- **Audit 3/3:** regresi tema/fallback, urutan aksi pada layar sempit, overflow header, teks rusak, logout timeout, status kosong/gagal, aksesibilitas, dan kecocokan dokumentasi diperiksa. Smoke browser dijalankan pada default dan `sma9abdya`, lebar 360/768/1440, posisi simulasi di dalam/luar area, serta izin ditolak.
- **Backend:** TypeScript `--noEmit` dengan `tsconfig.build.json` lulus; 62 tes terarah lulus setelah perbaikan regresi, termasuk domain cookie `sch.id`, DTO/guard HTTP, tenant, akun nonaktif, cookie, validasi kualitas lokasi, batas radius, idempotensi, dan konflik pulang.
- **Frontend:** 13 tes terarah lulus setelah perbaikan regresi, termasuk refresh capability pada batas jadwal/pergantian tanggal, recovery timeout berhasil maupun gagal, logout gagal, dan penolakan seluruh antrean saat refresh sesi gagal. `vue-tsc --noEmit -p tsconfig.app.json` masih melaporkan error lama pada modul di luar Issue 064 (CKEditor, beberapa service admin, laporan umum, dan komponen PPDB); tidak ada error pada file workspace absensi baru.
- **Mobile:** `flutter analyze --no-pub` lulus tanpa issue; 82 tes terarah lulus termasuk payload API, controller lokasi, dashboard, capability, riwayat, dan regresi UI.
- **Bukti UI:** `Docs/Issues/064-evidence/browser-verification.json`, lima screenshot default, screenshot `sma9abdya`, dan `browser-smoke.mjs`. Smoke membuktikan payload posisi dikirim, penolakan luar area/izin ditolak tampil, dua tema aktif dirender, tidak ada overflow pada 360/768/1440 px, serta tidak ada input/tombol tanpa label pada state yang diuji.
- **Audit regresi 1/3:** alur status web diperiksa terhadap batas jadwal dan pergantian tanggal. Ditambahkan timer capability server, refresh saat tab kembali terlihat, serta pemuatan riwayat bila bulan sekolah berubah.
- **Audit regresi 2/3:** timeout POST sekarang masuk state `verifying`; status berhasil dimuat dipindahkan ke state `recovered` sehingga tombol dapat aktif kembali, sedangkan status gagal tetap mengunci aksi dan menyediakan recovery khusus. Logout hanya membersihkan state setelah server mengonfirmasi; kegagalan/timeout mempertahankan halaman dan sesi lokal.
- **Audit regresi 3/3:** antrean refresh sesi sekarang menolak seluruh waiter ketika refresh gagal, dan domain cookie tidak lagi memakai public suffix `sch.id`, `co.id`, atau sejenisnya. Build tidak diulang karena batas issue tetap `1/1`.
- **Build Frontend `1/1`:** `npm.cmd run build` sebelumnya berhasil dengan exit code 0 dalam 40,10 detik dan 8.116 modul. Karena lima perbaikan regresi dilakukan setelah build, artifact `Frontend/dist` **tidak mencakup source terbaru** dan belum boleh disebut artifact final.
- **Hambatan/risiko tersisa:** artifact Frontend perlu diverifikasi pada siklus build berikutnya karena jatah build issue ini sudah terpakai. Pengujian GPS fisik/perangkat mobile nyata belum dilakukan; smoke browser memakai posisi dan respons API simulasi. Integrasi database PostgreSQL terisolasi sudah diverifikasi pada pemeriksaan lanjutan di bawah. Lokasi perangkat tetap berupa klaim klien dan tidak menjamin anti-spoofing sempurna.

## Penyempurnaan responsivitas smartphone - 26 November 2026

- Permintaan lanjutan pengguna: pastikan area pegawai responsif terutama pada smartphone.
- Komponen bersama `EmployeeAttendanceWorkspace.vue` kini mengubah tabel riwayat menjadi kartu berlabel pada lebar sampai 700 px; tampilan tabel desktop tetap tersedia. Role tabel/baris/sel dipertahankan untuk teknologi bantu ketika CSS mengubah layout.
- Tombol absensi memenuhi lebar kartu dengan tinggi minimum 48 px pada smartphone; kontrol tombol lainnya minimum 44 px. Pagination memakai dua kolom tombol dengan nomor halaman pada baris sendiri. Filter bulan selebar panel pada smartphone, tinggi minimum 44 px dan font 16 px untuk menghindari pembesaran otomatis saat fokus pada browser mobile.
- Grid/flex dapat menyusut dan teks panjang dapat membungkus, termasuk nama pegawai, NIP, jabatan, pesan lokasi, dan evaluasi. Ditambahkan focus ring bersama tanpa mengubah aturan domain atau pencatatan absensi.
- Verifikasi Edge headless terhadap source Vite terbaru: dua tema (`default`, `sma9abdya`), viewport 320x740, 360x800, 390x844, 430x932, 844x390 (landscape), 768x1024, dan 1440x1000. Kedua tema juga diperiksa pada viewport 390 px dengan ukuran font root 200%.
- Data uji memuat nama/NIP panjang, catatan evaluasi tanpa spasi, dan pagination sampai 1001 halaman. Seluruh pemeriksaan lulus: tanpa overflow horizontal halaman/workspace/riwayat, pagination tersedia, dan tidak ada tombol workspace dengan tinggi di bawah 44 px.
- Bukti: `Docs/Issues/064-evidence/responsive-verification.json`, screenshot `responsive-*.png`, serta mode `ISSUE064_RESPONSIVE=1` pada `browser-smoke.mjs`. Mode ini menggunakan mock API dan emulasi browser; tidak menyatakan pengujian pada perangkat fisik atau Safari iOS.
- Tes regresi Frontend: 13/13 lulus (workspace, lokasi browser, antrean refresh). Tidak menambahkan unit test CSS yang menduplikasi implementasi; bukti layout diperoleh melalui browser.
- Build tidak diulang. Batas build tetap 1/1 dan artifact lama tetap belum mencakup source terbaru.
- Koreksi urutan sesuai arahan pengguna: pada mobile/tablet (sampai 900 px), informasi pegawai tampil sebelum bagian tindakan absensi dan riwayat, mengikuti urutan DOM. Override CSS `order` yang sebelumnya menaruh identitas di bawah sudah dihapus. Mode responsif browser memeriksa posisi geometris identitas di atas konten absensi; lulus pada kedua tema di lebar 320/360/390/430/768/844 px, tanpa overflow. Screenshot dan `responsive-verification.json` diperbarui; build tidak diulang.

## Verifikasi penyimpanan PostgreSQL nyata - 26 November 2026

- Permintaan pengguna: periksa seluruh proses absensi dan pastikan data benar-benar dapat disimpan ke database.
- Koneksi Prisma ke PostgreSQL lokal berhasil. Pemeriksaan read-only pada konfigurasi aplikasi menemukan 6 sekolah dengan koordinat/radius yang valid, tanpa menampilkan identitas pegawai atau mengubah data aplikasi.
- Ditambahkan runner `Backend/scripts/verify-issue064-database.cjs`. Dari `Backend`, jalankan `node scripts/verify-issue064-database.cjs`. Runner hanya menerima server lokal, membuat database baru bernama unik `selanga_issue064_test_<timestamp>`, menyinkronkan schema menggunakan `prisma db push --skip-generate`, menjalankan tes integrasi, lalu menghapus hanya database sementara yang dibuat runner itu sendiri. Tidak ada reset/seed/migrasi database `selanga_db` dan tidak ada build aplikasi.
- Tes `mobile-employee-attendance.integration.spec.ts` memakai service domain yang sama untuk web/mobile dengan Prisma dan PostgreSQL asli. Ditambah pemeriksaan koordinat tersimpan, tenant/pegawai, evaluasi, retry, riwayat, dan penolakan write invalid.
- Hasil aktual: **4/4 tes integrasi PostgreSQL lulus**, exit code 0; database sementara berhasil dihapus setelah pengujian.
- Masuk bersamaan: tersimpan tepat satu record untuk pegawai/tanggal, waktu masuk server dan salah satu pasangan koordinat request tersimpan utuh; sekolah/pegawai dan evaluasi `ON_TIME`/timezone benar.
- Pulang bersamaan: memperbarui record yang sama, bukan menambah record; waktu dan salah satu pasangan koordinat pulang tersimpan utuh.
- Retry pada waktu/posisi berbeda: waktu dan koordinat masuk/pulang pertama tetap utuh; seluruh record sebelum/sesudah retry identik. Riwayat membaca ID, tanggal, waktu masuk/pulang yang sama dari database.
- Request di luar radius, posisi usang, akurasi buruk, serta pulang sebelum masuk ditolak HTTP-domain 400 dan tidak menambah record.
- Pengujian pendukung saat pemeriksaan ini: **62/62 tes Backend** (service, kontrak HTTP web/mobile, guard, cookie/sesi) dan **13/13 tes Frontend** lulus. Pengujian HTTP tersebut memakai mock service; empat tes database memakai service nyata, bukan pengujian browser end-to-end terhadap server produksi.
- Mobile: `flutter test --no-pub test/attendance_api_test.dart test/employee_attendance_controller_test.dart test/dashboard_screen_test.dart` berhasil, exit code 0: **76 tes lulus, 18 tes dilewati oleh suite existing**. Cakupan meliputi payload lokasi, larangan write saat izin gagal, status/capability, pergantian jadwal, dan logout; bukan GPS perangkat fisik.
- Batas bukti: tidak membuat absensi pegawai nyata, tidak menguji GPS fisik, tidak melakukan deployment, dan tidak mengulang build. Keberhasilan database lokal tidak otomatis membuktikan konfigurasi server produksi.
