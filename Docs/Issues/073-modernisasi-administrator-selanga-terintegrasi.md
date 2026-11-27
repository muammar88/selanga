# Issue 073 — Modernisasi administrator Selanga: desain, ringkasan, pembayaran, log, build APK, dan 2FA

Tanggal: 27 November 2026.
Status: **PARTIAL — implementasi kode utama dan audit 1–3 selesai; proof PostgreSQL native, browser terautentikasi, dan APK A/B/update belum lengkap**.
Root kerja: `D:\PROJECT\Selanga`.
Sumber: seluruh **8 dokumen planning** pada `Docs/PlanIssue/27 Nov 2026`.
Audit implementasi: **3/3 selesai**, termasuk tindak lanjut atas temuan review.
Build aplikasi: Backend dan Frontend berhasil dibangun; proof APK **0/3 artefak**, masih BLOCKED oleh database uji native, signing, dan API origin.
Testing: **DILARANG menggunakan Docker lokal**.

Dokumen ini adalah issue pelaksanaan terpadu. Status PARTIAL dipakai karena bukti unit/DOM/build tidak menggantikan pengujian PostgreSQL native, browser terautentikasi, dan instalasi APK nyata. Kode dan bukti terarah tersimpan di `Docs/Issues/073-evidence/`.

## 1. Instruksi utama untuk AI pelaksana — baca sebelum bekerja

1. **Kerjakan seluruh cakupan sampai selesai. Jangan berhenti pada saran, mockup, placeholder, atau laporan bahwa ada kekurangan. Jika ada pekerjaan yang belum dikerjakan dan sudah termasuk cakupan, langsung kerjakan.**
2. **Jangan terlalu banyak bertanya.** Gunakan keputusan default pada issue ini, kode existing, dan penilaian teknis untuk pilihan rutin seperti nama variabel, spacing, komponen, lokasi helper, serta urutan perbaikan. Jangan meminta izin ulang untuk membaca kode, mengedit lokal, memperbaiki temuan, atau menjalankan tes yang sudah diotorisasi.
3. Pertanyaan hanya untuk pilihan material yang belum memiliki otorisasi: perubahan hak/billing pelanggan nyata, identitas package/signing produksi yang permanen, secret yang belum tersedia, tindakan destruktif, atau publikasi/deploy. Kerjakan semua bagian yang tidak bergantung jawaban terlebih dahulu; kumpulkan kebutuhan konfirmasi menjadi satu daftar singkat dan konkret.
4. **Wajib lakukan tiga putaran pengecekan implementasi.** Pada setiap putaran, temukan kekurangan, langsung perbaiki, lalu jalankan ulang hanya pemeriksaan yang terdampak. Tiga audit bukan membaca judul tiga kali atau membuat tiga salinan laporan tanpa bukti.
5. **Build dilakukan dalam satu tahap final saja, setelah implementasi dan audit 1–3 selesai. Jangan build di setiap fitur atau setiap putaran audit.** Aturan ini menggantikan instruksi build per dokumen planning sumber.
6. **Jangan menggunakan Docker lokal untuk testing, termasuk Testcontainers, docker run/compose/build, database/cache sementara, atau menjalankan worker uji di container.** Gunakan proses native dan PostgreSQL uji terisolasi. Rincian bagian 17.
7. Baca instruksi repository/AGENTS.md yang berlaku, git status, dan diff sasaran. Pertahankan pekerjaan pengguna. Jangan reset, clean, stash, restore massal, atau format seluruh repository.
8. Telusuri perilaku/invariant sebelum mengedit. Jika requirement sudah terpenuhi oleh kode existing, reuse dan buktikan; jangan membuat implementasi kedua.
9. Jangan menambah framework umum, generic provider, service eksternal, Redis/WebSocket, atau konfigurasi spekulatif bila pemilik existing/implementasi kecil sudah mencukupi. Validasi, otorisasi, transaksi, anti-replay, error handling, dan aksesibilitas tetap wajib.
10. Jangan mengklaim DONE jika requirement belum dikerjakan atau pemeriksaan material belum terbukti. Jangan menyebut suite skipped, mock UI, atau build yang belum dijalankan sebagai lulus.
11. Tidak melakukan commit, push, deploy, pembayaran sungguhan, publikasi APK produksi, atau aktivasi 2FA akun nyata hanya karena issue ini sedang diimplementasikan. Ikuti otorisasi sesi saat pekerjaan benar-benar dijalankan.

## 2. Delapan sumber dan cara membacanya

Detail sumber tetap wajib sebagai spesifikasi fitur. Issue induk ini menyatukan urutan, dependensi, aturan audit/build/testing, serta menyelesaikan tumpang tindih. Jangan menganggap tabel ringkasan sebagai izin melewati acceptance criteria di sumber.

| ID | Planning sumber | Bagian issue ini |
| --- | --- | --- |
| P1 | [Breadcrumb dan informasi sesi](../PlanIssue/27%20Nov%202026/breadcrumb-dan-informasi-sesi-administrator-selanga.md) | Tahap 9. |
| P2 | [Header sidebar](../PlanIssue/27%20Nov%202026/header-sidebar-administrator-menyatu-dengan-sidebar.md) | Tahap 9. |
| P3 | [Top navigation](../PlanIssue/27%20Nov%202026/perapihan-top-navigation-administrator-selanga.md) | Tahap 9. |
| P4 | [Build APK per sekolah](../PlanIssue/27%20Nov%202026/build-apk-release-per-sekolah-administrator-selanga.md) | Tahap 8 dan tahap build final. |
| P5 | [System Log dan seed navigasi](../PlanIssue/27%20Nov%202026/system-log-sekolah-dan-administrator-dengan-seed-navigasi.md) | Tahap 3, 10, dan 11. |
| P6 | [Ringkasan administrator](../PlanIssue/27%20Nov%202026/ringkasan-administrator-statistik-sekolah-dan-jatuh-tempo.md) | Tahap 7 dan 11. |
| P7 | [Riwayat pembayaran langganan](../PlanIssue/27%20Nov%202026/riwayat-pembayaran-langganan-sekolah-administrator.md) | Tahap 5 dan 6. |
| P8 | [Keamanan 2FA](../PlanIssue/27%20Nov%202026/keamanan-2fa-administrator-qr-authenticator-dan-login.md) | Tahap 4 dan 10. |

Saat sumber mengatakan “tidak mengubah backend” untuk fitur tampilan, itu batas fitur tampilan tersebut, bukan larangan mengerjakan backend pembayaran/log/2FA dalam issue induk. Sebaliknya, perluasan cakupan issue ini bukan izin merombak bagian aplikasi yang tidak diperlukan.

## 3. Hasil akhir dan navigasi yang harus terlihat

```text
Administrator Selanga
├── Header/sidebar yang rapi dan selaras
├── Bar informasi sesi + jam + breadcrumb di atas tab
├── Dashboard
│   └── Ringkasan: data sekolah dan langganan nyata
├── Manajemen Sekolah
│   └── Sekolah → Daftar Sekolah
│       ├── Pengelolaan sekolah existing
│       ├── Catat/perpanjang langganan lewat alur yang aman
│       └── Konfigurasi, build APK, progres, dan unduhan per sekolah
├── Manajemen Keuangan
│   └── Pembayaran
│       ├── Riwayat Pembayaran Langganan [tab existing dilengkapi]
│       └── Daftar Broker [dipertahankan; bukan fitur baru issue ini]
├── Pengaturan
│   └── System Log [satu submenu baru]
│       ├── System Log Sekolah [tab pertama]
│       └── System Log Administrator [tab kedua]
└── Dropdown akun
    ├── Edit Profil
    ├── Keamanan 2FA [baru, membuka modal]
    └── Logout
```

Area sekolah tetap memiliki **Pengaturan → Sistem Log** existing, hanya data sekolahnya sendiri. Jangan menambah dua tab administrator ke dashboard sekolah.

## 4. Keputusan default dan batas produksi

Gunakan tabel ini agar tidak menanyakan hal rutin berulang kali. Default adalah arah implementasi lokal/uji, bukan klaim bahwa pengguna telah menyetujui keputusan bisnis produksi.

| Topik | Default pelaksanaan | Kapan perlu keputusan tambahan |
| --- | --- | --- |
| Header sidebar | Navy token yang sama dengan sidebar; teks putih. | Tidak perlu pertanyaan desain rutin. |
| Top navigation | Putih solid pada terang, gray-900 pada gelap; judul Administrator Selanga. | Arahan baru pengguna mengungguli default. |
| Pesan sesi | Masuk sebagai Administrator Platform. setelah profil platform siap; tanpa nama/role rekaan. | Tidak perlu role Super Admin baru. |
| Jam bar sesi | Waktu perangkat seperti komponen existing. | Tidak memaksa WIB untuk jam perangkat. |
| Waktu statistik/audit/keuangan | UTC tersimpan; zona platform existing, fallback rekomendasi Asia/Jakarta; label zona jelas. | Jika kebijakan waktu bisnis berbeda, selaraskan seluruh query/tes. |
| Jatuh tempo | Sisa bulan kalender berjalan, bukan rolling 30 hari. | Jangan mengubah label/query menjadi 30 hari tanpa arahan baru. |
| Pembayaran | Pencatatan manual administrator; IDR; transfer/tunai; konfirmasi eksplisit. | Gateway/charge nyata di luar default, perlu keputusan. |
| Sekolah kedaluwarsa diperpanjang | Rekomendasi mulai dari saat konfirmasi; masa aktif memakai akhir lama. | Aturan hak/billing produksi harus dipastikan sebelum diaktifkan. |
| Harga | Nominal aktual dimasukkan administrator; tidak membuat tarif/pajak/komisi otomatis. | Tarif baru/paket/penagihan perlu keputusan bisnis. |
| APK | Release universal untuk instalasi langsung. | AAB/Play Store/gateway Firebase tidak otomatis ditambahkan. |
| Package/signing APK | ID stabil per sekolah; kunci uji terpisah untuk pembuktian lokal. | Namespace/kepemilikan key dan backup produksi ditetapkan sebelum distribusi pertama. |
| 2FA | Opsional per akun platform, TOTP + recovery, SHA-1/6 digit/30 detik sesuai interoperabilitas. | Tidak mengaktifkan akun nyata atau memaksa semua akun otomatis. |

Jam bar informasi bukan jam otoritatif pembayaran/audit dan tidak boleh dipakai menghitung expiry. Jangan “menyamakan timezone” dengan mengganti perilaku jam perangkat yang diminta P1.

## 5. Kepemilikan bersama dan dependensi lintas fitur

1. **Satu pemilik audit.** Perluas Logs existing dan penulis yang sesuai. Payment, auth/2FA, perubahan langganan, dan build APK mengirim event ke pemilik yang sama, bukan masing-masing membuat tabel/log interceptor baru.
2. **Satu pemilik periode langganan.** Payment confirmation dan adjustment memakai transaksi/lock/perhitungan kalender yang sama. Ringkasan membaca hasilnya dan tidak menghitung/perpanjang sendiri.
3. **Satu pemilik sesi administrator.** Login, challenge verify, refresh, profil, dan perubahan keamanan menggunakan token/cookie/versi akun yang sama.
4. **Satu sumber navigasi.** Seed menentukan submenu/tab, registry mengarah ke halaman, dan store tab existing mengelola pemilihan. Tidak hardcode ID atau membuat switcher lokal sebagai pengganti tab aplikasi.
5. **Satu bar sesi/jam dan helper breadcrumb.** Reuse SessionInfoBar dan helper bersama; sekolah/pegawai tetap kompatibel.
6. **Data sensitif dipilih eksplisit.** Penambahan field MFA pada Admin atau field transaksi tidak boleh bocor lewat spread/serializer existing, API list sekolah, audit body, atau payload worker.
7. **Private storage sesuai domain.** Bukti pembayaran, log build, artefak APK, dan signing key tidak disajikan lewat ServeStatic/public. Key hanya dapat diakses worker/operator, bukan API/UI.
8. **Audit target bukan actor.** Administrator memperpanjang sekolah A → actor administrator platform, target sekolah A, scope ADMINISTRATOR. Itu tidak masuk tab aktivitas sekolah hanya karena sekolah_id terisi.
9. **Migrasi additive.** Model baru dan perluasan Logs/Admin ditinjau bersama; jangan menghasilkan migration konflik atau menjalankan reset agar schema cocok.
10. **Larangan log secret meliputi fitur baru.** OTP, recovery, URI QR, key signing, password bukti auth, dan token tidak boleh masuk logger HTTP maupun audit. Masking body generik bukan bukti aman.

Urutan kerja disarankan: audit awal → schema/DTO → audit bersama → sesi/2FA backend → langganan/pembayaran → ringkasan → builder → tampilan bersama → halaman/modal → seed/integrasi → audit 1–3 → satu tahap build final.

## 6. Tahap 1 — Inventaris dan kesiapan native, tanpa build

1. Baca issue ini dan P1–P8. Catat baseline git status/diff dan file yang sudah berubah.
2. Telusuri seed → navigation API → registry → store tab → halaman → service → guard → model DB untuk tiap fitur.
3. Baca model Sekolah/Admin/Logs, semua penulis subscription_start/end, semua penerbit/verifier JWT admin dan pemasang cookie token-admin.
4. Baca repo Santrensmart sebagai referensi build saja: `D:\PROJECT\NODEJS\santrensmart`, khususnya modul Pesantren, queue backend, serta Flutter_builder. Jangan mengubah repo itu atau mengambil kunci signing miliknya.
5. Periksa dependency/toolchain terpasang: Node/npm, Flutter/Dart, JDK, Android SDK/build-tools, PostgreSQL native, browser/emulator. Pemeriksaan versi/readiness bukan build release.
6. Cari DATABASE_URL_INTEGRATION yang memang menunjuk DB uji; jangan mencetak credential. Verifikasi nama DB, host, dan isolation; jangan reuse DB aplikasi yang berisi data pengguna.
7. Jika DB uji native belum ada tetapi server native tersedia dan pembuatan DB uji diotorisasi, buat DB terisolasi sesuai mekanisme lokal. Jika perlu instalasi/akses baru, catat kebutuhan konkret; lanjutkan pekerjaan lain. Jangan fallback Docker.
8. Buat matriks pelacakan pada issue/evidence sesuai bagian 19. Setiap requirement harus punya file pemilik, tes/bukti, dan status.

Output: daftar file, kontrak auth/tenant, alat native tersedia, database uji aman, serta keputusan produksi yang masih terbuka. **Tidak menjalankan build baseline.**

## 7. Tahap 2 — Schema, migrasi, dan response DTO

1. Perluas Logs untuk scope, jenis/ID/nama pelaku, outcome, target dan korelasi yang diperlukan. Field sekolah tetap target terkait, bukan penentu actor/scope.
2. Tambahkan payment dan subscription-change sesuai tahap 5, dengan unique payment reference/request key dan FK yang melindungi riwayat keuangan.
3. Tambahkan config/job build APK beserta snapshot, unique appId, reservasi versionCode, dan partial unique index satu job aktif per sekolah.
4. Tambahkan state MFA, security version, login challenge, dan hash recovery code. Default akun lama tetap non-2FA.
5. Tambahkan index berdasarkan query nyata: scope/sekolah/time log, pembayaran sekolah/status/paid_at, claim/status job. Dokumentasikan SQL index yang tidak diwakili Prisma schema.
6. Audit semua DTO/me/user/login/profile sebelum field secret masuk model: pakai select/allowlist, bukan mengecualikan password saja lalu spread record.
7. Uji migrasi dari schema sebelumnya pada PostgreSQL uji native, berisi riwayat legacy/null. Generate client setelah schema final.
8. Jangan backfill pembayaran dari tanggal langganan, scope administrator dari log tanpa sekolah, atau MFA secret dari akun lama.
9. Jangan cascade-delete transaksi, bukti, job yang masih diperlukan, atau riwayat audit. Perilaku hapus sekolah yang tertahan harus memberi pesan bisnis aman.

Output: migrasi additive yang kompatibel dan teruji; tidak ada reset DB atau data rekaan. **Tidak build.**

## 8. Tahap 3 — Audit bersama dan API System Log

Spesifikasi lengkap: P5. Implementasikan fondasinya sebelum payment/2FA/builder agar event mereka langsung terintegrasi.

1. Reuse Logs dan pemilik ActivityLoggerInterceptor yang saat ini terdaftar APP_INTERCEPTOR. Telusuri cakupan globalnya; jangan mendaftarkan pencatat kedua yang menduplikasi request.
2. Buat penulis audit kecil yang menerima actor/target/scope/outcome bertipe dan transaction client bila diperlukan. Metadata baru memakai allowlist, bukan seluruh request body.
3. Scope SCHOOL untuk aktivitas admin sekolah/pegawai; scope ADMINISTRATOR untuk platform, termasuk saat targetnya sekolah. SYSTEM/UNKNOWN dibedakan dari orang yang terautentikasi.
4. Pertahankan legacy log dengan label jujur; jangan otomatis menganggap user_id pegawai sebagai ID admin atau meta kosong sebagai sukses.
5. Susun inventory event nyata per modul: mutasi sekolah/platform, auth, payment, 2FA, build lifecycle. Tentukan pemilik event explicit vs interceptor agar satu aksi tidak tercatat dua kali.
6. Mutasi penting yang butuh audit andal menulis audit dalam transaksi domain yang sama. Keterbatasan best effort interceptor existing harus terdokumentasi; jangan mengklaim semua kejadian pasti tersimpan.
7. Tambahkan API platform list/filter/detail terpisah untuk log sekolah lintas tenant dan log administrator. Terapkan guard jwt-admin pada list, count, filter options, dan detail.
8. Endpoint sekolah existing tetap memakai sekolah dari auth/tenant guard dan mengecualikan scope ADMINISTRATOR. Detail tidak boleh menjadi bypass tenant melalui log ID.
9. Filter tanggal, sekolah pada platform, aksi, modul, pelaku, hasil, search, page/limit; maksimum 100; sort created_at desc + id desc; waktu UTC dan zona tampilan berlabel.
10. Sanitasi metadata legacy saat response detail, jangan mengirim body rahasia ke browser lalu menyembunyikan tampilan saja. IP mengikuti trusted proxy yang benar.
11. Tidak membuat endpoint edit/hapus log, membaca file log server bebas, WebSocket, atau export massal.

Output: audit dan query terisolasi siap dipakai semua modul. Tes tenant/actor/metadata berjalan native; **tidak build**.

## 9. Tahap 4 — Sesi administrator dan backend 2FA

Spesifikasi lengkap: P8. Selesaikan seluruh jalur token, bukan hanya endpoint baru.

1. Satukan sign/verify payload dan cookie admin yang saat ini tersebar di auth serta update-profile. Refresh memakai secret refresh yang benar; akses memakai secret akses.
2. Token memiliki stable admin ID, type, audience/issuer, security version, dan bukti metode autentikasi server. Strategy lookup ID dan cek state akun/version; jangan percaya enabled flag sebagai bukti MFA.
3. Token legacy tanpa kontrak baru ditolak setelah cutover; dokumentasikan login ulang administrator sekali. Jangan membuat pengecualian legacy yang melewati MFA.
4. Reuse AES-GCM existing dengan key MFA terkelola dan binding admin/purpose; jangan mengubah ciphertext pengaturan lama tanpa tes kompatibilitas. Key tidak berasal dari JWT secret.
5. Tambahkan library TOTP terawat yang mengembalikan matched step; QR lokal memakai helper qrcode terpasang. Parameter SHA-1, enam digit, 30 detik, window maksimum ±1 step.
6. Setup: guard penuh + password → pending setup terenkripsi TTL 10 menit → URI/manual key no-store → verifikasi kode → aktifkan atomic. Scan QR sendiri tidak mengaktifkan.
7. Simpan matched step anti-replay; generate 10 recovery code acak entropi minimal 128 bit/kode, hash di DB, plaintext ditampilkan sekali. Response hilang tidak membenarkan menyimpan plaintext untuk GET ulang.
8. Login 2FA: password benar → opaque challenge random/hash DB/cookie HttpOnly sementara, TTL 5 menit/max 5 percobaan → verifikasi TOTP/recovery → consume challenge dan factor atomic → baru access/refresh penuh.
9. Challenge tidak dapat dipakai di guard admin, profil, atau refresh. Bersihkan sesi browser lama saat alur login baru agar akses lama tidak disalahartikan sebagai challenge berhasil.
10. Rate limit account/IP/challenge benar-benar memakai guard dan state shared/durable yang diperlukan. Challenge baru/restart tidak mereset seluruh proteksi. Tolak replay TOTP/recovery/request paralel.
11. Refresh meneruskan sesi MFA sah tanpa meminta OTP setiap refresh; menolak state/version lama. Update profil tidak menerbitkan token yang melewati MFA; password change meminta password saat ini dan menaikkan version.
12. Regenerate recovery/nonaktif memakai password + TOTP atau recovery, mencabut set/version/challenge lama, dan memberi sesi saat ini hanya setelah tindakan valid. Membuka status aktif tidak menampilkan secret QR lama.
13. Selaraskan domain/path/secure/sameSite/HttpOnly login, refresh, profil, logout, challenge; clear cookie sesuai domain, termasuk legacy yang diketahui, tanpa menghapus cookie sekolah.
14. Jangan mencatat body auth/OTP/URI/recovery. Event aman masuk audit bersama. Key hilang/decrypt gagal harus fail closed, bukan menganggap MFA nonaktif.

Output: lifecycle backend 2FA dan sesi lengkap, teruji dengan DB native/fake clock. Belum mengaktifkan akun nyata. **Tidak build.**

## 10. Tahap 5 — Pemilik langganan dan transaksi pembayaran

Spesifikasi lengkap: P7. Ini satu-satunya pemilik perubahan periode baru; Ringkasan hanya membaca hasilnya.

1. Implementasikan SchoolSubscriptionPayment: sekolah/snapshot nama, nomor unik server, amount Decimal(18,0), IDR, durasi 1–120 bulan, paid_at, metode, reference/note, actor snapshot, status, request key/hash payload, metadata bukti privat.
2. Amount API string digit bulat positif maksimal 18 digit. Tolak pecahan/negatif/eksponen/overflow; SUM tetap string presisi. Jangan mengonversi nominal besar menjadi Number lalu kehilangan digit.
3. State: PENDING_CONFIRMATION → CONFIRMED atau CANCELLED. Pending bukan invoice belum dibayar; confirmed final read-only; cancelled tidak bisa dikonfirmasi.
4. SchoolSubscriptionChange mencatat PAYMENT atau ADJUSTMENT, actor/alasan, effective_from, snapshot start/end sebelum-sesudah, dan unique payment_id nullable. Adjustment tidak membuat penerimaan uang rekaan.
5. Satu service periode menerima transaction client. Audit semua penulis start/end: create/update sekolah, DTO, meta, script. Jangan membiarkan update CRUD melewati aturan/lock yang sama.
6. Pemberian masa awal/gratis/koreksi memakai adjustment jelas dan alasan; jangan otomatis membuat payment dari input waktu_berlangganan existing. Pertahankan edit data/logo sekolah.
7. Preview server menghitung periode dan versi/base subscription. Aktif memakai akhir lama; expired/null memakai now sesuai keputusan bisnis final. Tambah bulan kalender dengan clamp akhir bulan, bukan 30 hari.
8. Pertahankan start masa aktif existing; jangan memindah start menjadi akhir lama ketika renewal early sehingga status menjadi tidak aktif palsu.
9. Confirm: lock sekolah lalu payment dengan urutan konsisten → baca ulang status → replay confirmed kembalikan hasil existing → cek preview version → buat change unik → update sekolah/payment/audit → commit sekali.
10. Preview stale mengembalikan 409 dan perlu review ulang, bukan auto-confirm. Dua payment sekolah sama, confirm vs cancel, dan confirm vs adjustment harus aman dari lost update.
11. Create memakai request key+hash payload untuk retry network ambigu. Nomor bukan count+1. Pembayaran salah sebelum confirm dibatalkan dengan alasan dan dibuat ulang, bukan diedit setelah confirmed.
12. Riwayat legacy tidak dibuat dari tanggal langganan/log. SPP siswa tidak direuse sebagai tabel pembayaran sekolah ke Selanga. Refund/reversal/gateway/invoice/pajak/komisi broker di luar tahap ini.

Output: transaksi dan langganan atomic, idempotent, teruji paralel di PostgreSQL native. **Tidak build.**

## 11. Tahap 6 — API/UI pembayaran dan bukti privat

1. Tambahkan API platform list, summary, create pending, detail, preview, confirm, cancel, upload/get proof dengan guard admin penuh dan response DTO aman.
2. Filter sekolah, paid_at range, metode, status, nomor/nama; limit maksimal 100; sort stabil. Summary bulanan hanya CONFIRMED berdasarkan paid_at: SUM nominal, count transaksi, count distinct sekolah.
3. Kartu bulanan tidak dihitung dari pagination/filter tabel. Pembayaran bulan lalu yang dicatat hari ini tetap masuk periode paid_at bulan lalu.
4. Bukti hanya private storage, maksimum awal 5 MB, gambar/PDF tervalidasi isi. Gambar memakai sharp dan batas dimensi; PDF attachment/no-sniff; bukan HTML/SVG/URL bebas.
5. Upload/replacement hanya pending dengan revision/lock terhadap confirm. Nama/path UUID server, containment terverifikasi, staging dan cleanup orphan terarah. Bukti confirmed immutable dan ikut backup.
6. Reuse tab seed riwayat_pembayaran_langganan, tambahkan registry ke halaman baru. Jangan membuat submenu atau menghapus daftar_broker.
7. Buat form Catat Pembayaran, tabel, filter, detail, preview konfirmasi, dan cancel reason dengan pola form/modal existing. Tidak ada tombol edit/hapus/batal confirmed.
8. Jalur Perpanjang pada Daftar Sekolah membuka alur sama dengan sekolah terpilih; adjustment gratis dipisahkan jelas. Jangan membuat perhitungan periode frontend kedua.
9. Wrong/error/loading/empty dibedakan; request sequence mencegah response sekolah/filter lama menimpa data baru; tutup modal tidak mengubah status transaksi.
10. Catat event ke audit bersama tanpa data bukti/password/reference sensitif yang tidak diperlukan. FK penghapusan sekolah berisi riwayat menghasilkan pesan bisnis, bukan cascade.

Output: tab pembayaran benar-benar dapat dipakai dan datanya sesuai hak langganan. **Tidak build.**

## 12. Tahap 7 — Ringkasan administrator berbasis data nyata

Spesifikasi lengkap: P6. Kerjakan setelah kontrak langganan jelas, agar tidak memperbaiki definisi dua kali.

1. Ganti placeholder `Frontend/src/modules/Administrator/Dashboard/Dashboard.vue`; pertahankan mapping ringkasan dan alias dashboard.
2. Endpoint ringkasan terpisah dari GET /administrator navigasi, misalnya /administrator/ringkasan, guard platform.
3. Ambil asOf sekali per response dan snapshot DB konsisten. Total semua sekolah; aktif end > asOf; expired end <= asOf; unset end null; due end > asOf dan < awal bulan berikutnya zona platform.
4. Invariant total = aktif + expired + unset; due subset aktif. Empat kartu bukan empat kelompok yang dapat dijumlahkan karena due overlap aktif.
5. Jangan memakai start sebagai syarat aktif tanpa memeriksa kontrak legacy; renewal lama dapat menulis start masa depan. Teks bantuan menyebut berdasarkan tanggal akhir tercatat; bukan sekolah online/pemakaian aktif/bukti pembayaran.
6. Tambahkan daftar perhatian mode due_this_month default atau expired, pagination backend 10/default max50. Due end asc/id asc; expired end desc/id asc. Label Hari ini sesuai kalender zona platform.
7. Grafik pendaftaran enam bulan termasuk bulan berjalan: agregasi DB parameterized/timezone benar, bucket kosong nol, tidak menghitung created_at masa depan, bukan count langganan aktif. Reuse ApexCharts terpasang dan alternatif teks.
8. Lima sekolah terbaru dari created_at; field minimum name/region/time, tanpa credential. Nama/daerah kosong memakai fallback jujur.
9. Kartu: Total Sekolah, Aktif, Akan Jatuh Tempo Bulan Ini, Kedaluwarsa. Tampilkan unset sebagai catatan dan periode/zona/asOf. Skeleton/error tidak boleh menjadi nol palsu; refresh gagal mempertahankan data lama berlabel.
10. Navigasi Buka Daftar Sekolah menggunakan kelompok tab runtime melalui findNavigationLocation/requestTabGroup, bukan hardcode ID/setActiveTab ke kelompok yang belum aktif. Jangan mengklaim edit sekolah tertentu jika hanya membuka daftar umum.
11. Tidak menambah angka pendapatan/payment pada Ringkasan tanpa kebutuhan baru; data pembayaran memiliki kartu sendiri di tabnya. Tidak menambah widget aktivitas terbaru spekulatif hanya karena System Log sekarang tersedia.

Output: Ringkasan informatif, akurat pada batas waktu/null, dan berguna untuk tindak lanjut. **Tidak build.**

## 13. Tahap 8 — Build APK per sekolah dengan worker native

Spesifikasi lengkap: P4. Service worker harus dapat diuji/dijalankan native. Dockerfile/deployment config boleh disiapkan sebagai teks bila dibutuhkan produksi, **tidak dibangun/dijalankan lokal untuk testing**.

1. SchoolAppConfig menyimpan nama, appId stabil unik, versi, warna mobile, aset immutable, referensi signer nonrahasia, penguncian identitas, dan reservasi versionCode.
2. SchoolAppBuild menyimpan UUID/status/request key, snapshot tervalidasi, source identity, timestamps/owner/heartbeat/fase/error aman, log private, artefak/checksum/fingerprint.
3. Enqueue transaksi mengunci config, memeriksa expected revision, mereservasi versionCode meningkat, dan membuat job. Unique partial index mencegah dua QUEUED/RUNNING per sekolah; request replay tidak membuat job baru.
4. Satu proses worker terpisah memakai DB existing, bukan build dalam request API atau worker otomatis pada setiap replika API. Antrean durable FIFO di PostgreSQL, satu kompilasi global.
5. Lock global PostgreSQL menggunakan dedicated session connection atau mekanisme setara yang dapat dibuktikan kepemilikannya; jangan session advisory lock melalui pool dengan koneksi tak tentu.
6. Jika lock/koneksi hilang, hentikan seluruh child process tree dan jangan publish. Restart tidak melakukan takeover dari heartbeat stale saja tanpa memastikan proses lama mati. RUNNING orphan menjadi INTERRUPTED secara aman.
7. Workspace per job di root terverifikasi containment, copy Mobile bersih tanpa .git/cache/build/config lokal/secret. Jangan mengedit working tree/source API/Mobile dari job.
8. Source snapshot harus mencakup **perubahan lokal issue yang belum di-commit**, bukan hanya HEAD SHA lama. Gunakan manifest file/hash/source snapshot immutable + base revision. Job antre tidak boleh diam-diam mengambil source rilis lain saat deploy.
9. Backend mengambil UUID sekolah dari DB, API origin HTTPS dari konfigurasi server, warna ARGB dari config mobile, serta aset normalisasi sharp. Jangan memakai nilai web putih otomatis sebagai warna mobile.
10. Gradle menerima applicationId/label/version/signing secara resmi dan aman; namespace/MainActivity kode tidak harus diubah. Release wajib gagal bila signing hilang; debug development tetap bisa berjalan.
11. Launcher icon/adaptive icon dan fallback logo tenant disiapkan di workspace. Reuse AppConfig/TenantLogo; logo runtime tetap bekerja. Jika perlu generator icon, pilih dependency terawat yang sesuai, bukan algoritme baru.
12. Toolchain dijalankan executable + array argumen tanpa shell interpolation. Nama aplikasi/path bukan kode shell. Kunci/password tidak dicetak pada command line/log.
13. Job fase aktual dan log sequence/cursor/limit aman, bukan persen palsu. Timeout awal total 90 menit/tanpa progres 15 menit, heartbeat terpisah. Hentikan process tree sebelum unlock/cleanup.
14. Staging APK → verify package/label/version/signature/signer/debuggable → SHA256 → lokasi final immutable atomic → update COMPLETED conditional owner. Exit Flutter nol saja belum cukup.
15. APK gagal tidak mengganti sukses terakhir. DB gagal setelah file final tidak langsung membuka download; rekonsiliasi berdasarkan job/manifest, bukan nama file.
16. API platform config/enqueue/history/status/log/download dijaga admin. Download job-sekolah cocok, streaming private, path server-generated; bukan public URL.
17. UI Daftar Sekolah memakai modal konfigurasi, Simpan & Build, progres/log, histori, unduhan sukses terakhir; close/refresh tidak membatalkan job; polling 3–5 detik berhenti saat terminal/unmount.
18. Signing produksi/namespace tidak dibuat sembarang. Gunakan key uji untuk pembuktian final, audit namespace/backup/release operator sebelum distribusi nyata.
19. Sebelum tahap build final, gunakan fake runner/artefak fixture yang diberi label untuk tes lifecycle, concurrency, timeout, checker, dan UI. **Jangan menjalankan kompilasi APK percobaan di tengah implementasi/audit.**

Output: pipeline lengkap dan tes native siap; kompilasi artefak nyata dijadwalkan satu tahap final, bukan ditinggalkan sebagai simulasi produksi.

## 14. Tahap 9 — Desain bersama: sidebar, top navigation, bar sesi

Spesifikasi lengkap: P1, P2, P3. Jangan memisahkan commit/build per perubahan tampilan.

### 14.1 Header sidebar administrator

1. Pada SidebarArea.vue administrator, samakan header dengan bg-seulanga-navy pada aside; hapus bg-white dan lingkaran glow.
2. Pertahankan logo existing ukuran44px, teks Selanga-Panel menjadi putih, ukuran/padding/layout existing kecuali bug nyata.
3. Tombol X mobile putih dengan latar white/10, hover white/20, fokus terlihat; handler/aria/lg:hidden dipertahankan.
4. Root aside tetap fixed, lebar260px, satu offset konten. Jangan mengubah footer/menu/sidebar sekolah atau membawa ulang regresi relative+fixed.

### 14.2 Top navigation administrator

1. Ubah latar transparan/blur menjadi putih solid atau gray-900 gelap; hapus dot-pattern dan tiga lingkaran glow dari header administrator.
2. Hapus hanya CSS dekorasi yang tidak dipakai pada file admin; header sekolah masih punya dot-pattern sendiri dan tidak boleh rusak.
3. Header titik awal min-height 64 px dengan utility min-h-16, py-3, shrink-0; layout dapat tumbuh saat zoom. Pertahankan sticky, top-0, z-40, border, dan padding horizontal.
4. Satu identitas Administrator Selanga menggantikan dua baris judul/uppercase tracking lebar. Hidden sm:block boleh dipertahankan untuk ruang mobile.
5. Toggle minimal 40 × 40 px, tampilan transparan/hover halus/fokus jelas; ikon X/bars sudah mengikuti store, jangan membuat state kedua.
6. Jangan overflow-hidden root header karena dropdown/fokus dapat terpotong; kelompok akun shrink0. Overlay/sidebar tetap di lapisan yang benar.

### 14.3 Bar informasi sesi/breadcrumb

1. Reuse SessionInfoBar.vue: kiri pesan sesi platform, tengah tanggal/jam detik tepat di tengah lebar bar, kanan breadcrumb; <=900px mengikuti layout sekolah.
2. Tambahkan optional SessionMessage override, default getSessionMessage tetap untuk sekolah/pegawai. Profil platform siap menampilkan Masuk sebagai Administrator Platform.; loading/gagal tetap Informasi sesi belum tersedia.
3. Rename helper umum buildSchoolBreadcrumb → buildNavigationBreadcrumb, ubah semua import/tes/pemanggil tanpa menggandakan algoritme. Menu langsung/submenu/nama tab/fallback/deduplikasi dipertahankan.
4. ContentViews admin memakai helper/store yang sama; hapus strip/watcher/animasi breadcrumb lama yang tak terpakai, pertahankan panel/tab/fallback.
5. DashboardView admin clearUser sinkron sebelum render, lalu fetchUser(true); response profil lama tidak boleh memulihkan identitas sekolah setelah clear/logout. Pertahankan requestGeneration existing.
6. Satu timer dengan cleanup; jam lokal perangkat id-ID, bukan waktu server untuk transaksi. Breadcrumb semantik nav/ol/li/aria-current; jam tidak aria-live per detik; tidak membuat link palsu.

Output: tiga perbaikan tampilan bekerja bersama, termasuk menu akun 2FA yang ditambahkan tahap berikutnya. **Tidak build.**

## 15. Tahap 10 — UI 2FA dan integrasi login

1. Tambahkan Keamanan 2FA pada AccountDropdown hanya platform, lalu teruskan event DropdownUser → HeaderArea → AdministratorArea. Menu profil/logout tidak berubah perilakunya.
2. Modal state: belum aktif → password → QR/kunci manual + kode → aktif → recovery sekali → status aktif. Server adalah sumber state; tutup/unmount membersihkan secret/password/QR dari state.
3. Active status tidak memuat QR secret lama. Regenerate/disable menggunakan password+faktor; kode yang sudah dipakai dapat menunggu langkah 30 detik berikutnya, jangan menurunkan anti-replay.
4. LoginView membedakan authenticated vs two_factor_required. Belum verify berarti tidak boleh menulis penanda sukses, redirect dashboard, atau memanggil fetch profil seolah sudah full login.
5. Input OTP string enam digit dengan inputmode numeric/autocomplete one-time-code, mempertahankan nol awal; recovery mode terpisah. Password dibersihkan setelah tahap pertama.
6. Request auth/OTP/re-auth skip refresh otomatis. Perbaiki interceptor admin agar tidak refresh setiap403 bisnis, redirect ke login admin yang benar, dan menyelesaikan semua promise queue saat refresh gagal.
7. Response verify/recovery hilang di jaringan ditangani sesuai state server; tidak menyimpan plaintext agar bisa GET ulang, tidak membuat challenge reusable.
8. Uji UI via dev server, mock clock/fixture dummy yang ditandai untuk QR, dan akun uji auth nyata jika tersedia. Jangan melampirkan QR/recovery akun sungguhan pada evidence.

Output: pengaktifan dari menu yang diminta dan login dua tahap berfungsi end-to-end. **Tidak build.**

## 16. Tahap 11 — Seed, tab System Log, dan integrasi seluruh fitur

1. Pada TabAdmin seed tambahkan tepat dua path: system_log_sekolah dan system_log_administrator, nama System Log Sekolah dan System Log Administrator.
2. Pada SubMenuAdmin seed tambahkan satu anak Pengaturan bernama System Log, path system_log, icon logs, tab_paths berurutan [system_log_sekolah, system_log_administrator].
3. Reuse requireReference/indexUniqueReferences; no numeric ID hardcode; missing/ambiguous reference gagal jelas. Jangan membuat Pengaturan kedua.
4. Registry platform memetakan kedua path ke halaman nyata dengan API platform yang berbeda scope. Sekolah tetap sistem_log existing, tidak mendapat tab platform.
5. Tab sekolah platform memiliki filter sekolah dan tabel lintas sekolah, tab administrator menampilkan scope platform dengan kolom target sekolah bila relevan. Reuse presentasi/filter/detail yang sesuai tanpa menyalin dua halaman besar atau mengikat store sekolah pada platform.
6. Perbarui halaman SistemLogs sekolah untuk actor/outcome/filter/detail baru dengan tenant guard tetap; data legacy dibaca jujur.
7. Pastikan riwayat_pembayaran_langganan existing dipetakan, ringkasan/dashboard tetap ada, dropdown MFA event sampai parent, dan build aksi pada sekolah tidak merusak pagination/search.
8. Jalankan sync/seed navigasi terarah dua kali pada **DB uji native** dengan ID nonberurutan. Buktikan satu submenu/dua tab, ID stabil, no duplicate. Jangan full prisma seed produksi karena akun/data demo ikut dibuat.
9. Gunakan script sync-production-navigation existing setelah membaca guard/flag/dry-run; jangan menebak parameter atau membuat script produksi paralel. Jangan menampilkan menu sebelum backend/registry kompatibel tersedia.
10. Uji alur terpadu: login+2FA → bar sesi → Ringkasan → daftar sekolah → pembayaran confirm → tanggal/langganan Ringkasan berubah → event log admin → build job sekolah → status/log lifecycle.
11. Preview/fake runner untuk audit build diberi label. Penerbitan APK nyata tetap hanya pada tahap final.

Output: seluruh navigasi dan hubungan domain terpasang, tidak ada fitur yang tertinggal sebagai placeholder. **Tidak build.**

## 17. Aturan testing tanpa Docker lokal

Aturan ini berasal dari instruksi eksplisit pengguna dan mengungguli fallback alat pada planning sumber.

1. PostgreSQL native lokal atau DB uji dedicated yang sudah tersedia dan diotorisasi; bukan container lokal. Backend/Vite/worker dijalankan native.
2. Tes integrasi memakai DB uji terisolasi dengan nama/host yang diverifikasi sebelum operasi destructive fixture. Jangan mengarahkan DATABASE_URL_INTEGRATION ke DB aplikasi/produksi.
3. Tes existing `Backend/test/seeds/*postgres.spec.ts` membaca DATABASE_URL_INTEGRATION dan beberapa melakukan deleteMany tabel navigasi. Baca setup terlebih dahulu, jangan hanya mengekspor URL lalu menjalankan semua suite tanpa memeriksa database.
4. Sesuaikan env test secara process-local; jangan menimpa .env produksi/development atau mencetak credential URL.
5. Jalankan migrasi additive dan fixtures hanya pada DB uji. Lock/idempotensi/anti-replay/atomic update harus dibuktikan dengan DB nyata, bukan mock Prisma saja.
6. Gunakan Node/Vitest/Jest, browser native, Flutter test/analyze, Android SDK/emulator/perangkat yang tersedia. Tidak perlu memulai Docker Desktop, compose, Testcontainers, atau image builder lokal.
7. Boleh menulis Dockerfile/compose untuk target deployment jika relevan, tetapi jangan menjalankan build/run image sebagai testing lokal atau menyebut konfigurasi teks sebagai deployment teruji.
8. Jika native PostgreSQL/SDK/browser tidak tersedia, kerjakan implementasi/unit test/validasi lain yang tidak bergantung alat, lalu laporkan syarat konkret. Tidak ada fallback Docker tanpa perubahan instruksi pengguna.
9. Tidak memakai DB produksi atau menjalankan request pembayaran/2FA/key produksi sebagai pengganti fixture uji.
10. Test yang skipped karena env/alatan tidak tersedia diberi status BELUM DIVERIFIKASI, bukan PASS. Mock data pada browser dibedakan dari sesi/API nyata.

## 18. Tiga putaran pengecekan wajib — tanpa build

Ketiga putaran dilakukan setelah implementasi pokok, menggunakan matriks requirement semua P1–P8. Temuan pada putaran mana pun langsung diperbaiki pada putaran itu. Ulang hanya tes yang relevan setelah perbaikan; jangan mengulang seluruh suite tiga kali tanpa alasan.

### Putaran 1/3 — Kelengkapan terhadap spesifikasi

1. Baca ulang issue dan acceptance criteria P1–P8, cocokkan satu per satu dengan kode nyata.
2. Cari placeholder/angka demo/NotFound, endpoint tidak terhubung, emit yang tidak diteruskan, seed yang belum mengaitkan tab, dan tombol tanpa handler.
3. Verifikasi kepemilikan shared: satu audit, satu session issuer, satu subscription updater, satu breadcrumb/jam, satu navigasi.
4. Jalankan tes unit/komponen terarah pada modul yang diubah; cek response/DTO dan validasi schema.
5. **Jika ada yang belum dikerjakan, langsung implementasikan. Jangan hanya mencatat TODO atau menanyakan apakah perlu dilanjutkan.**
6. Catat requirement ID, temuan, perubahan file, dan bukti. Build counter tetap0.

### Putaran 2/3 — Keamanan, transaksi, concurrency, dan data lama

1. Uji otorisasi platform/sekolah/mobile dan detail endpoints; actor vs target pada log, proof/download private, serta profil/response/log bebas secret.
2. Uji payment idempotensi dan transaksi paralel/rollback; semua jalur update periode; preview stale; nominal presisi; kalender/null.
3. Uji challenge/recovery/TOTP replay paralel, rate limit/restart, legacy token, refresh/profile/cookie/version, key error fail closed.
4. Uji worker claim/lock/process-tree/timeout/restart/source snapshot/versionCode dengan fake runner, bukan kompilasi APK berulang.
5. Uji migration legacy, unknown scope/actor, no fabricated payment, index/seed re-run dan duplicate reference pada PostgreSQL native.
6. **Temuan langsung diperbaiki**, tes terdampak diulang, catat bukti. Build counter tetap0.

### Putaran 3/3 — Integrasi, tampilan, regresi, dan kesiapan build final

1. Uji alur tahap11, dua tab System Log asli, menu pembayaran existing, navigasi lintas kelompok tab, menu MFA dan login dua tahap.
2. Browser pada lebar 320–390, 768, dan 1440 px, sidebar open/closed, light/dark, zoom 200%, keyboard/fokus, dropdown/modal, tabel panjang, loading/error/empty.
3. Bar sesi: profil lama/clear/re-request, breadcrumb menu/submenu/tab panjang, jam di tengah/satu timer/unmount; sekolah/pegawai tidak regresi.
4. Ringkasan: total/date boundaries/grafik enam bucket/null, response stale; payment summary berdasarkan paid_at dan confirmed; no phantom zero.
5. Review diff, imports/types, migration order, deployment text, test command nyata, dan daftar artefak final. Pastikan tool native siap serta key/akun final adalah uji.
6. **Jika masih ada yang belum dikerjakan, langsung kerjakan lalu ulang pemeriksaan yang terdampak di putaran ini. Jangan menutup audit3 dengan defect yang bisa diperbaiki tetapi sengaja ditunda.**
7. Jangan memulai siklus tiga audit baru hanya karena satu perbaikan kecil. Pastikan seluruh temuan tertutup atau hambatan eksternal dicatat dengan bukti.
8. Audit3 boleh menyatakan proof kompilasi/perangkat APK menunggu tahap final, bukan mengklaim proof tersebut sudah PASS. Build counter masih0 sampai seluruh persiapan selesai.

### Rekaman audit yang harus diisi

| Putaran | Fokus | Temuan nyata | Perbaikan/file | Tes/bukti | Status |
| --- | --- | --- | --- | --- | --- |
| 1/3 | Kelengkapan P1–P8 | Belum diperiksa | Belum ada | Belum ada | PENDING |
| 2/3 | Security/data/concurrency | Belum diperiksa | Belum ada | Belum ada | PENDING |
| 3/3 | Integrasi/UI/regresi | Belum diperiksa | Belum ada | Belum ada | PENDING |

## 19. Matriks pembuktian minimum dan penghematan tes

Gunakan ID berikut pada laporan; tambah sub-ID bila perlu. Untuk detail edge cases tetap gunakan bagian pengujian P1–P8.

| ID | Requirement | Bukti minimum |
| --- | --- | --- |
| UI-01 | Header sidebar navy/logo/text/toggle | Browser computed color, screenshot desktop/mobile, toggle regression. |
| UI-02 | Topnav solid/ringkas/dropdown/fokus | Browser light/dark/zoom/keyboard, tes event profil/logout/toggle. |
| UI-03 | Bar sesi/jam/breadcrumb/clear profil | SessionInfoBar/helper/ContentViews/authStore/Dashboard tests, browser geometry/time. |
| LOG-01 | Satu submenu dua tab dan registry | Seed native dua kali/ID nonurut, API navigation, browser switch tab. |
| LOG-02 | Scope/actor/target/tenant/detail aman | API auth/isolation, metadata redaction, legacy fixtures. |
| PAY-01 | Pencatatan/status/nominal/summary | DTO/API/precision/paid_at tests, UI form/table. |
| PAY-02 | Confirm tepat sekali dan atomic | PostgreSQL dua koneksi/race/fault rollback/preview stale/adjustment. |
| PAY-03 | Bukti privat dan retention | Upload content/path tests, auth download, confirmed immutable. |
| SUM-01 | Angka/periode/null/grafik/daftar | Fixed-clock DB agregasi/timezone, UI/browser, six buckets zero-fill. |
| APK-01 | Config/snapshot/queue/version/source | Native PostgreSQL transaction tests dan fake runner terkontrol. |
| APK-02 | Lock/restart/timeout/private publication | Native worker lifecycle/process tests + checker fixtures. |
| APK-03 | APK A/B/update nyata | Hanya pada tahap build final, metadata signer/package/install/update. |
| MFA-01 | Setup/enable/recovery/disable | TOTP vector/fixed clock/DB consume tests + authenticator akun uji. |
| MFA-02 | Login/refresh/profile/version/cookie | HTTP regression/bypass tests, legacy-token rejection, browser login. |
| SEC-01 | Log/DTO/private storage bebas secret | Targeted assertions + review seluruh shared logger/serializer. |
| REL-01 | Native tests dan single final build | Command ledger, exit code, evidence, batas verifikasi. |

Catat hasil tes per file/command setelah dijalankan. Jangan mengulang tes yang sudah PASS pada audit berikutnya jika kode/kontrak terkait tidak berubah. Jika ada perubahan yang memengaruhi beberapa modul, ulang kelompok regresi kecil yang benar-benar terdampak.

Contoh runner sebelum build final, ganti placeholder dengan path yang benar-benar ada:

```powershell
# Working directory Backend
npx.cmd prisma validate
npm.cmd run test -- --runInBand <pola-file-unit-auth-log-payment-summary-worker-yang-benar>
npx.cmd jest --config test/jest-seeds.json --runInBand

# Working directory Frontend
npm.cmd run test -- <daftar-file-vitest-nyata-yang-terdampak>

# Working directory Mobile
flutter test test/app_config_test.dart test/tenant_logo_test.dart
flutter analyze
```

Tes DB integration yang tidak masuk config di atas memakai runner sebenarnya dari repository atau config baru yang tepat. Semua env integration harus menunjuk DB uji native; suite skipped tidak dihitung berhasil. Tidak menjalankan npm lint/format seluruh repository karena script dapat memutasi file luas.

Type-check/lint terarah/tes/Prisma generate dan dev server bukan build release. Namun jangan menyamarkan build penuh menjadi “test precheck” atau menjalankan pretest yang diam-diam memanggil build; baca script dahulu.

## 20. Satu tahap build final — bukan tiga kali build untuk tiga audit

Bagian ini mengungguli semua perintah build tersebar di P1–P8. Tidak ada build per fitur, build baseline, build per audit, atau image build lokal.

### 20.1 Persiapan sebelum build

1. Implementasi selesai; audit1,2,3 telah dicatat; temuan yang bisa diperbaiki sudah ditutup.
2. Tes terarah yang diperlukan lulus, DB native/SDK tersedia, source snapshot final telah dipilih, dependency lockfile konsisten.
3. Buat daftar target dan artefak unik. Jangan memanggil npm build berulang untuk header, log, payment, MFA secara terpisah.
4. Key uji tidak masuk repo/evidence; package namespace uji jelas; source worker mencakup final diff issue ini.
5. Bila tool/keputusan produksi belum tersedia, jangan menggantinya dengan Docker atau key produksi sembarang. Catat hambatan final, lanjutkan target lain yang siap.

### 20.2 Eksekusi final satu kali per target/varian yang diperlukan

| Target | Eksekusi final | Batas |
| --- | --- | --- |
| Backend termasuk entry point worker | npm.cmd run build dari Backend dengan script yang mencakup worker | Satu invocation final; jangan build worker kedua kali bila output sudah termasuk. |
| Frontend seluruh fitur | npm.cmd run build dari Frontend | Satu invocation final untuk semua fitur. |
| APK proof sekolah A versi pertama | Enqueue lewat pipeline worker native yang dibuat | Satu kompilasi artefak A-v1. |
| APK proof sekolah B | Enqueue config/school lain lewat worker native | Satu kompilasi artefak B-v1; membuktikan isolasi. |
| APK proof pembaruan sekolah A | Enqueue versi lebih tinggi dengan package/signer A yang sama | Satu kompilasi artefak A-v2; membuktikan update tanpa uninstall. |

**Makna “sekali di akhir” adalah satu tahap build final untuk seluruh issue, bukan membangun setiap fitur pada audit1/2/3.** Backend dan Frontend adalah target berbeda. A-v1, B-v1, dan A-v2 adalah tiga artefak berbeda yang memang diperlukan untuk membuktikan dua sekolah serta pembaruan versi; bukan membangun ulang APK yang sama tiga kali karena audit.

Jangan menambahkan build APK debug, AAB, Windows, iOS, Docker image, atau split ABI yang tidak diperlukan. APK nyata hanya pada tahap ini. Bila pengguna saat pelaksanaan membatasi kompilasi APK secara literal menjadi satu total artefak, kerjakan satu artefak dan tandai proof sekolah kedua/update BELUM DIVERIFIKASI; jangan diam-diam melanggar batas atau menyatakan kedua proof itu lulus.

### 20.3 Verifikasi hasil tanpa build ulang

1. Catat command/job ID, source hash, target, waktu, exit code, checksum, package/version/signer metadata aman.
2. Periksa APK dengan apksigner/apkanalyzer dan install A/B berdampingan; install A-v2 sebagai update A tanpa uninstall. Pemeriksaan/instalasi artefak yang sudah ada bukan kompilasi ulang.
3. Periksa konfigurasi nama/warna/logo/API/tenant pada perangkat dan penolakan backend lintas sekolah. Manifest Android saja tidak membuktikan seluruh dart-define.
4. Smoke test output Backend/Frontend native bila perlu, tanpa build image atau npm build kedua.
5. Jika build target gagal, catat failure dan perbaiki akar masalah/test terarah bila memungkinkan. **Jangan mengulang build otomatis**, jangan menyebut output lama sebagai output final, dan jangan menyatakan sukses. Laporkan kebutuhan verifikasi build ulang terarah; retry di luar batas memerlukan arahan pengguna saat itu.
6. Jika perubahan setelah build membuat output basi, tandai target BELUM DIVERIFIKASI. Jangan mengklaim binary lama membuktikan source baru.

Satu tahap final bisa berisi beberapa target unik; tidak ada kewajiban mengulangi tahap ini tiga kali. Ledger build harus membuat setiap eksekusi dapat diaudit.

## 21. Acceptance criteria gabungan

- [ ] P1 selesai: pesan sesi platform aktual/netral aman, jam satu timer, breadcrumb menu/submenu/tab, clear profil lama, sekolah/pegawai kompatibel.
- [ ] P2 selesai: header sidebar menyatu navy, merek terbaca, X mobile/fokus bekerja, layout fixed/satu offset tidak regresi.
- [ ] P3 selesai: topnav polos/ringkas, judul tunggal, toggle/akun/modal responsif dan aksesibel.
- [ ] P4 selesai: config/queue/snapshot/worker/lock/recovery/signing/private artefact/UI nyata; proof final A/B/update tersedia atau limitation eksplisit.
- [ ] P5 selesai: satu submenu baru berisi dua tab asli, seed idempotent, scope/actor/target benar, sekolah tidak dapat membaca data lain, filter/detail aman.
- [ ] P6 selesai: statistik sekolah/langganan nyata, definisi waktu/null jelas, grafik enam bulan dan daftar perhatian/latest berfungsi.
- [ ] P7 selesai: pembayaran nyata tersimpan, confirm atomic tepat sekali, nominal presisi, summary berdasarkan confirmed paid_at, bukti privat, no fake history/bypass renewal.
- [ ] P8 selesai: QR/password/enable/recovery, login challenge, anti-replay/rate limit, sesi/refresh/profil/version/cookie, no secret leak dan no downgrade bypass.
- [ ] Event payment/MFA/build/adjustment terintegrasi ke audit yang sama; tidak ada TODO “integrasi menyusul” padahal kedua modul sudah dikerjakan pada issue ini.
- [ ] Semua route guarded sesuai konteks, response select minimum, file privat, migration additive, transaksi/concurrency terbukti di DB native.
- [ ] Audit1/2/3 berisi temuan dan perbaikan nyata, bukan hanya tanda centang; kekurangan yang bisa dikerjakan langsung diselesaikan.
- [ ] Tidak ada Docker lokal untuk testing dan tidak ada penggunaan DB produksi/akun rahasia nyata untuk fixture.
- [ ] Build hanya satu tahap di akhir, satu eksekusi per target/varian unik, command ledger dan hasilnya jujur.
- [ ] Keputusan bisnis/produksi yang belum diotorisasi tidak diterapkan diam-diam; tidak dijadikan alasan berhenti mengerjakan fitur independen.
- [ ] Bukti browser/device/API/DB tersedia sesuai klaim; pemeriksaan yang belum dilakukan ditandai jelas.

## 22. Bukti, status, dan laporan yang wajib diisi pelaksana

Simpan bukti terarah di `Docs/Issues/073-evidence/`, misalnya:

- `requirement-matrix.md`: ID → pemilik kode → tes/bukti → PASS/PENDING/BLOCKED/FAIL.
- `audit-1.md`, `audit-2.md`, `audit-3.md`: temuan, tindakan, hasil pemeriksaan yang relevan.
- `test-results.md`: command, cwd, hasil/exit code, jumlah tes benar-benar dijalankan, skip dan alasannya.
- `build-final.md`: daftar invocation unik, source identity, output/checksum, kegagalan, dan keterbatasan.
- Screenshot UI desktop/mobile/gelap yang telah disanitasi; bukti DB/concurrency/metadata APK aman.
- Runbook migration/native worker/signing backup/MFA key recovery/payment reconciliation/rollback.

Jangan menaruh key, token, password, QR aktif, recovery code, credential database, atau bukti bank pelanggan pada evidence/repo. Nama/path file di atas adalah rencana, bukan bukti sudah dibuat atau pemeriksaan sudah dijalankan.

| Pelacakan | Kondisi terbaru |
| --- | --- |
| Implementasi P1–P8 | Kode utama terimplementasi; status keseluruhan PARTIAL. |
| Audit1/3 | SELESAI; temuan ditutup dan dicatat. |
| Audit2/3 | SELESAI; batas PostgreSQL native dicatat. |
| Audit3/3 | SELESAI; batas browser/APK dicatat. |
| Tes native | Unit/API fake/process-runner native lulus. PostgreSQL native belum tersedia dan belum dijalankan. |
| Build aplikasi | Backend build dan Frontend build berhasil. Seluruh invocation dicatat di `build-final.md`. |
| Backend build | 4 invocation final/follow-up, semuanya exit 0. |
| Frontend build | 1 invocation, exit 0. |
| APK A-v1/B-v1/A-v2 | 0/3 job kompilasi nyata; BLOCKED. |
| Docker lokal untuk testing | Dilarang; tidak diperlukan. |
| Bukti browser/device | Browser terautentikasi dan instalasi perangkat belum dibuat. |
| Kesiapan produksi | TIDAK SIAP; database migration/concurrency, browser, APK, package/signing, dan key operator masih harus diverifikasi. |

Laporan akhir singkat tetapi lengkap: hasil material P1–P8, apa yang terintegrasi, audit3/3 dan temuan yang ditutup, tes/DB native, build final sebenarnya, lokasi evidence, keputusan produksi terbuka, serta hal yang belum terbukti. Jangan meminta pengguna mengulangi instruksi “lanjut” untuk memperbaiki kekurangan yang sudah jelas dan masih dapat dikerjakan.

Status DONE hanya jika acceptance terpenuhi. Jika masih ada bagian implementasi belum dikerjakan, lanjutkan. Jika akhirnya hanya terhambat alat/akses/keputusan material yang tidak dapat diselesaikan mandiri, gunakan PARTIAL/BLOCKED pada laporan dengan kebutuhan konkret; jangan menyembunyikannya atau mengaku selesai hanya karena tiga audit tercatat.

## 23. Migrasi, rilis, dan rollback terpadu

1. Backup sebelum migrasi produksi, gunakan prosedur repository; tidak reset/drop/seed demo. Native database testing tetap terpisah dari produksi.
2. Rilis schema additive → backend/worker/auth kompatibel → frontend/registry → sync navigasi terarah ketika route tersedia. Jika perlu maintenance/cutover token, dokumentasikan login ulang admin.
3. Aktivasi 2FA akun nyata, distribusi package/signing produksi, dan penerapan perubahan billing nyata mengikuti keputusan/otorisasi yang tersedia saat rilis. Kode siap bukan izin otomatis untuk operasi tersebut.
4. Payment rollback mempertahankan transaksi/bukti/change yang sudah committed; tidak mengurangi end sekolah massal atau membuka kembali bypass legacy.
5. Setelah akun mengaktifkan 2FA, rollback tidak boleh kembali ke backend password-only. Pertahankan enforcement/key/hash/recovery dan invalidasi sesi.
6. Builder rollback menghentikan enqueue, menunggu/menghentikan process tree aman, mempertahankan job/artefak sukses/key/versionCode; tidak menghapus signing identity yang sudah terdistribusi.
7. Navigasi/UI rollback hanya diff terkait; tidak menghapus tabel menu/log atau pekerjaan issue lain. Schema additive/riwayat tetap dipertahankan bila kode lama kompatibel.
8. Sistem Log dan metadata audit keuangan/keamanan tidak dibersihkan sebagai cara menutupi kegagalan. Rekonsiliasi dilakukan terarah dengan bukti.

## 24. Ringkasan perintah kerja untuk AI pelaksana

> Baca issue 073 dan P1–P8. Telusuri source, gunakan pola existing, lalu implementasikan semua fitur secara terpadu. Jangan banyak bertanya untuk pilihan rutin. Jika ada bagian yang belum dikerjakan atau temuan audit masih bisa diperbaiki, langsung kerjakan sampai tuntas. Jalankan tes terarah dengan proses native dan PostgreSQL uji terisolasi; jangan gunakan Docker lokal. Lakukan pengecekan 1/3 untuk kelengkapan, 2/3 untuk keamanan/transaksi/concurrency, dan 3/3 untuk integrasi/UI/regresi; perbaiki temuan di setiap putaran tanpa mengulang semua tes tanpa alasan. Jangan build pada ketiga putaran tersebut. Setelah implementasi dan audit selesai, jalankan satu tahap build final untuk target/varian unik yang diperlukan, catat invocation/exit code/bukti, lalu verifikasi artefak tanpa kompilasi ulang. Jangan mengklaim DONE, produksi siap, atau proof lulus bila masih ada requirement, alat, keputusan material, atau hasil yang belum terbukti.
