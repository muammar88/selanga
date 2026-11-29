# Issue 078 — Integrasi administrator, akses grup, fee broker, Broadcast, dan builder production

Tanggal: 29 November 2026.
Status: **PLANNED — belum implementasi issue ini**.
Root repository: `D:\PROJECT\Selanga`.
Sumber: seluruh **7 planning** dalam `Docs/PlanIssue/29 Nov 2026`.

## 1. Tujuan dan instruksi utama untuk AI pelaksana

Selesaikan tujuh planning sebagai satu rangkaian perubahan yang konsisten: navigasi administrator, komponen tabel, background breadcrumb, akun/grup dan otorisasi, broker/fee, pesan sekolah, serta deployment Flutter builder dan CI/CD. Jangan menganggap pekerjaan selesai hanya karena tab baru terlihat.

**Kerjakan berurutan sesuai issue induk ini. Jangan terlalu banyak bertanya.** Gunakan source, keputusan yang sudah disepakati pengguna, dan default teknis dalam dokumen untuk pilihan rutin. Jangan berhenti pada rencana/analisis ketika sesi berikutnya meminta implementasi. Jika menemukan requirement yang belum dikerjakan dan masih dalam cakupan yang diotorisasi, **langsung kerjakan, lalu periksa hasilnya**.

Aturan wajib:

1. Baca seluruh issue ini dan ketujuh planning sumber. Source aktual diperiksa sebelum mengedit; planning bukan bukti implementasi sudah ada.
2. Lindungi perubahan pengguna. Jangan reset/revert/commit seluruh working tree atau ikut menghapus file pengguna di luar cakupan.
3. Laksanakan T0–T10 menurut dependensi bagian 5. Jika suatu gerbang tertahan, lanjutkan pekerjaan independen yang aman; jangan melewati gerbang keamanan/data/signing.
4. Setelah implementasi, lakukan **tiga putaran pengecekan: audit 1, audit 2, audit 3**. Setiap putaran meninjau semua requirement, dengan fokus tambahan yang berbeda. Temuan yang dapat dikerjakan langsung diperbaiki, bukan hanya ditulis sebagai saran.
5. **Build hanya dalam satu tahap final, sesudah ketiga audit selesai. Jangan build pada setiap planning, setiap fitur, atau setiap putaran audit.** Ketentuan hitung invocation ada di bagian 13.
6. Tes terarah, validasi schema, type-check, pemeriksaan shell/YAML, dan pengujian dev boleh dilakukan sebelum build final. Jangan memakai wrapper tes yang diam-diam memanggil build produksi berulang.
7. Pertanyaan dibatasi pada keputusan material keamanan, pemetaan data nyata, aturan uang yang belum dipastikan, akses yang belum tersedia, kapasitas berbayar, atau tindakan eksternal yang belum diotorisasi. Gabungkan dalam satu daftar singkat; jangan bertanya persetujuan per file/per langkah.
8. “Jangan banyak bertanya” bukan izin menebak administrator utama, signer, pemilik sekolah lama, saldo fee, atau secret. Tidak adanya jawaban bukan persetujuan.
9. Tidak menggunakan Docker lokal pada workstation untuk build/run/Compose/Testcontainers. Gunakan proses native dan DB uji terisolasi; bukti image/container/APK diperoleh di CI/lingkungan nonlokal yang sudah diotorisasi.
10. Jangan mengulang implementasi yang sudah benar. Tandai terpenuhi dengan bukti dan lanjutkan requirement berikutnya.
11. Catat status jujur per requirement: TODO, IN_PROGRESS, PASS, FAIL, BLOCKED. Tidak tersedia akses bukan PASS. Requirement wajib tidak boleh diubah menjadi opsional hanya agar selesai.
12. Permintaan sesi pembuatan issue ini hanya menulis dokumen. Implementasi, mutasi produksi, pengiriman pesan, pembayaran, push, dan deploy belum dijalankan. Pada sesi pelaksanaan, ikuti otorisasi pengguna yang benar-benar berlaku.

## 2. Daftar seluruh planning sumber dan pemetaan cakupan

Link berikut merupakan spesifikasi detail yang tetap wajib dibaca, bukan pekerjaan opsional.

| ID | Planning sumber | Bagian pelaksanaan induk |
| --- | --- | --- |
| P01 | [BaseTable System Log, pembayaran, dan ikon tab](<../PlanIssue/29 Nov 2026/standardisasi-basetable-system-log-dan-riwayat-pembayaran-langganan-serta-ikon-tab.md>) | T2, T6, audit, build final |
| P02 | [Background breadcrumb administrator](<../PlanIssue/29 Nov 2026/samakan-background-breadcrumb-dan-container-administrator.md>) | T2, audit visual |
| P03 | [Grup Pengguna, Pengguna, dan hak akses grup](<../PlanIssue/29 Nov 2026/grup-pengguna-dan-pengguna-administrator-dengan-hak-akses-grup.md>) | T0, T3, T6, T8–T10 |
| P04 | [Broker dan pembayaran fee perpanjangan](<../PlanIssue/29 Nov 2026/daftar-broker-dan-riwayat-pembayaran-fee-perpanjangan-langganan-sekolah.md>) | T0, T4, T6, T8–T10 |
| P05 | [Hapus Role & Permission dan Konfigurasi](<../PlanIssue/29 Nov 2026/hapus-tab-role-permission-dan-submenu-konfigurasi-administrator.md>) | T1, T6, T8–T10 |
| P06 | [Informasi, Broadcast, dan notifikasi admin sekolah](<../PlanIssue/29 Nov 2026/informasi-broadcast-dan-notifikasi-khusus-administrator-sekolah.md>) | T0, T5, T6, T8–T10 |
| P07 | [Flutter builder production dan CI/CD](<../PlanIssue/29 Nov 2026/implementasi-flutter-builder-production-dan-cicd-selanga.md>) | T0 inventaris awal, T7, T8–T10 |

Issue 073–077 dan evidence 074 boleh dibaca sebagai konteks implementasi existing. Jangan otomatis mengulang semua pekerjaannya atau mengubah hasil historis menjadi klaim bukti baru. Issue ini merangkum folder **29 Nov 2026**, bukan seluruh folder 27 Nov 2026.

## 3. Aturan penyelarasan bila planning bertemu atau tampak bertentangan

| Pertemuan | Keputusan induk yang harus diikuti |
| --- | --- |
| Setiap planning mencantumkan npm build | Pindahkan semua build ke T9. Jangan mengeksekusi blok perintah planning mentah dari atas ke bawah. |
| P07 memiliki tiga review sendiri | Gunakan tiga audit global bagian 12 yang juga mencakup builder. Tidak perlu tiga audit tambahan khusus builder. |
| P03 pernah mempertahankan Konfigurasi | Permintaan terbaru/P05 berlaku: hapus konfigurasi/role_permission. Jangan buat ulang pada seed grup. |
| P01 menjaga durasi/langganan existing, P04 menambah aturan tahunan | Larangan P01 berlaku untuk migrasi presentasi. Perubahan domain tahunan dikerjakan sekali di T4 dengan aturan P04 dan kompatibilitas legacy; bukan alasan membatalkan fitur broker. |
| P01 menyebut tidak perlu perubahan backend/seed | Itu batas subpekerjaan tabel, bukan larangan backend untuk P03–P07. Pisahkan alasan perubahan dalam evidence. |
| Beberapa planning menyebut dry-run navigasi | Script sync yang diperiksa belum mendukung dry-run. T1 harus menyediakan preview read-only yang benar; jangan menjalankan flag yang belum diimplementasikan. |
| P03 mengatur grant tab; P06 khusus administrator | Sistem dan Broadcast tidak dapat didelegasikan dalam rancangan awal. Keduanya disembunyikan dari katalog grant dan ditolak backend bagi GROUP_USER. Jangan menawarkan checkbox yang endpoint-nya selalu menolak. |
| Broker dan pesan otomatis menyentuh confirm pembayaran | Integrasikan dalam transaksi sumber yang sama melalui helper menerima TransactionClient. Tidak ada dua salinan confirm atau side effect dari frontend. |
| P04 mencegah sekolah dengan riwayat fee dihapus; P06 menyimpan snapshot penerima | Jika ada fee: tolak deletion sebelum job destruktif. Jika tidak ada fee dan deletion valid: receipt Broadcast menjadi orphan terkontrol dengan FK SetNull/snapshot. Jangan menghapus fee demi memenuhi deletion. |
| Builder dan API memakai Prisma/schema yang sama | Finalisasi schema/domain sebelum memaketkan image builder; jangan memakai worker client lama yang tidak kompatibel. |
| Beberapa planning meminta sync navigasi | Satu pemilik sinkronisasi pada rilis final. Jangan sync produksi per fitur atau dua kali dari workflow dan script berbeda. Preview/tes idempotency di DB uji tidak dihitung apply produksi. |

Prioritas pelaksanaan: instruksi sistem/pengguna/repository yang berlaku, keputusan pengguna terbaru, aturan penyelarasan induk ini, lalu rincian planning sumber. Jangan mengabaikan constraint keamanan/keuangan sumber hanya karena tidak disalin kata per kata ke issue ini.

## 4. Keputusan material yang masih terbuka dan cara menanganinya

Selesaikan hanya pertanyaan yang belum terjawab dalam sesi pelaksanaan. Jangan menanyakan ulang aturan broker yang sudah pasti.

| ID | Keputusan | Yang boleh dilanjutkan sambil menunggu | Yang belum boleh diaktifkan/dilakukan |
| --- | --- | --- | --- |
| D01 | Definisi ADMINISTRATOR vs GROUP_USER dan granularitas akses tab beserta mutasi bisnis | Inventaris endpoint, draft policy/tes, UI komponen independen | Aktivasi akun terbatas atau grant bisnis nyata berdasarkan asumsi |
| D02 | Akun lama mana yang tetap admin penuh, dan pemetaan akun lain ke grup | Draft schema/migration, dry-run mapping tanpa apply | Promosi/demosi/backfill nyata, pemilihan berdasarkan ID terkecil/username tebakan |
| D03 | Baseline INITIAL/RENEWAL sekolah lama dan apakah periode pendaftaran adalah periode awal | CRUD broker, assignment, draft ledger/tes dengan fixture eksplisit | Penciptaan utang fee nyata untuk sekolah yang klasifikasinya belum sah |
| D04 | Sekolah expired lalu membayar lagi termasuk renewal penghasil fee atau tidak | Kasus renewal yang sudah jelas dan pipeline pencatatan fee | Mengasumsikan fee untuk kasus expired yang belum diputuskan |
| D05 | Pemicu pesan otomatis yang benar-benar diinginkan | Manual Broadcast, inbox, bell, status baca, helper domain | Mengaktifkan reminder H-7/H-30 atau event baru berdasarkan tebakan |
| D06 | Signer/package sekolah existing, kapasitas aktual OutletPulsa, dan akses/otorisasi rilis | Kode workflow/deploy, pemeriksaan native/static, runbook | Mengganti key/package, upgrade berbayar, cleanup luas, deploy/build APK production tanpa syarat |

Default teknis yang dapat dipilih tanpa pertanyaan rutin: Informasi di bawah Pengaturan, ejaan Broadcast, polling 30 detik, plain text, satu grup per akun biasa, nominal string/Decimal, alokasi payout eksplisit, komponen dasar existing. Default tersebut tidak menyelesaikan D01–D06 secara diam-diam.

Usulan pesan otomatis paling kecil adalah payment-confirmed satu kali per payment; tetap bedakan usulan dari pemicu yang sudah disepakati. Pengingat expiry dengan jadwal yang belum ditentukan tidak menjadi alasan menunda manual inbox, dan tidak boleh diklaim sudah selesai.

Ajukan satu daftar ringkas setelah memeriksa konteks/source yang dapat menjawabnya. Teruskan pekerjaan independen, dan tandai hanya requirement yang benar-benar bergantung sebagai BLOCKED. Jangan berhenti seluruh issue karena akses production belum tersedia.

## 5. Urutan pengerjaan dan dependensi

| Tahap | Pekerjaan | Ketergantungan / alasan urutan | Hasil sebelum lanjut |
| --- | --- | --- | --- |
| T0 | Inventaris, bukti baseline, matriks requirement, keputusan, kapasitas baca saja | Awal; temukan blocker production lebih dini | Peta source/data/runtime dan daftar keputusan nyata |
| T1 | Retirement Konfigurasi/Role & Permission dan preview sync | Setelah baseline; mencegah katalog akses memuat fitur yang dipensiunkan | Seed/cleanup/preview serta tes legacy benar |
| T2 | BaseTable, alias ikon, background breadcrumb | Independen dari backfill; menjadi pola UI fitur baru | Tiga tabel konsisten dan background menyatu |
| T3 | Grup/pengguna dan policy akses platform | D01–D02; sebelum endpoint bisnis baru dirilis | Model, auth, CRUD, katalog/navigasi berizin |
| T4 | Broker, assignment, lifecycle tahunan, hak fee, payout | Policy T3; D03–D04 untuk kasus terkait | Ledger fee konsisten dan UI broker lengkap |
| T5 | Broadcast, inbox sekolah, bell/read status | Policy T3; D05 untuk automatic event | Pengiriman/receipt/inbox aman dan UI nyata |
| T6 | Integrasi lintas fitur, final navigasi, confirm dan deletion | T1–T5; satu kontrak perilaku final | Tidak ada duplikasi policy/confirm/sync dan tes lintas fitur lulus |
| T7 | Builder/CI-CD/storage/deploy/runbook siap | Kontrak domain/schema final T6; kapasitas dari T0 | Konfigurasi rilis dapat ditinjau tanpa build awal |
| T8 | Audit 1 → perbaikan → audit 2 → perbaikan → audit 3 → perbaikan | Implementasi selesai; tidak menjalankan build | Semua requirement yang dapat dikerjakan telah beres dan terbukti |
| T9 | Satu tahap build final | Ketiga audit selesai, source rilis stabil | Artefak final/identitas/log invocation atau blocker spesifik |
| T10 | Runtime verification, rollout terotorisasi, laporan | Artefak T9; syarat production terpenuhi | Bukti nyata, status jujur, backup/rollback siap |

Urutan ini adalah urutan integrasi, bukan perintah mendiamkan pekerjaan independen saat menunggu keputusan. T1/T2 dan analisis T7 dapat diselesaikan bila bagian T3/T4 tertahan. Jangan merilis akun terbatas sebelum policy menyeluruh benar atau mengaktifkan fee sebelum proteksi deletion siap.

## 6. T0 — Baseline, pemilik perilaku, dan evidence

1. Baca instruksi repository dan seluruh sumber P01–P07. Cari ulang file yang disebut jika sudah dipindah.
2. Jalankan git status --short; catat perubahan existing termasuk modifikasi sekolah/header/sidebar dan penghapusan upload yang bukan pekerjaan issue ini. Jangan memperbaiki/memasukkan perubahan tersebut tanpa kaitan.
3. Telusuri alur sekarang: navigasi API → sidebar/tab store → registry; login/MFA/refresh → identitas; sekolah → periode → pembayaran; deletion job; enqueue → snapshot → worker → APK/download; dropdown akun/bell.
4. Buat `Docs/Issues/078-evidence/requirement-matrix.md` saat implementasi. Salin seluruh acceptance criteria P01–P07 menjadi ID unik, misalnya P01-AC01, dan P07-A01 sampai A16. Jangan hanya mencatat tujuh judul sebagai bukti coverage.
5. Kolom matriks minimum: ID sumber, requirement konkret, tahap, file pemilik, dependensi/keputusan, status, tes/bukti, temuan belum selesai. Tambahkan requirement lintas fitur X01–X08 bagian 11.
6. Siapkan DB PostgreSQL pengujian native/nonlokal terisolasi dengan akun/sekolah/transaksi legacy representatif. Verifikasi target koneksi tanpa mencetak secret. Jangan menggunakan DB pelanggan untuk tes migration/concurrency.
7. Inventaris endpoint platform termasuk /user, profil, upload/proof/download, status build, alias route dan controller di luar folder administrator. Klasifikasikan admin-only, sesi sendiri, atau grant fitur; jangan berdasarkan prefix saja.
8. Periksa kondisi production secara baca saja bila akses sudah tersedia: Compose project/file/override, mounts, UID, volume internal build, worker hidup, antrean, image/digest, disk/RAM/CPU. Snapshot kapasitas planning lama bukan fakta terkini.
9. SantrenSmart hanya referensi baca saja. Jangan salin secret/keystore, deploy, restart, build, atau cleanup di sana. Jangan menjalankan Docker lokal.
10. Putuskan mode build final bagian 13 berdasarkan akses yang tersedia agar tidak melakukan build native lalu mengulangnya tanpa alasan lewat CI.

Hasil: matriks lengkap, baseline aman, keputusan yang masih terbuka, peta endpoint/storage dan perkiraan biaya sumber daya. Tes baseline relevan boleh dijalankan; build baseline tidak dijalankan.

## 7. T1–T3 — Navigasi bersih, komponen konsisten, fondasi hak akses

### T1. Retirement navigasi yang diminta dihapus

1. Hapus definisi role_permission dari seed TabAdmin dan konfigurasi dari SubMenuAdmin, tetap pertahankan Pengaturan/Sistem/System Log.
2. Tambah retirement idempotent pada pemilik seed/sync existing yang menerima TransactionClient; tidak memakai ID hardcode atau PrismaClient baru di dalam transaksi.
3. Resolve identitas exact path dan induk Pengaturan; duplikat ambigu, JSON tab rusak, atau submenu target memuat tab tambahan harus berhenti sebelum partial write.
4. Parse semua referensi JSON MenuAdmin/SubMenuAdmin, buang hanya ID tab sasaran, pertahankan urutan/properti/ID lainnya; hapus submenu dan tab target secara atomik.
5. Implementasi preview read-only yang benar dan reject argumen CLI tidak dikenal; jangan memakai flag dry-run yang belum ada. Apply membaca ulang state di transaksi.
6. Uji fresh seed, data legacy, ulang dua kali no-op, missing target, ID acak, rollback, dan referensi silang. Perbarui fixture prerequisite role_permission menjadi tab yang tetap diwajibkan.
7. Uji stale activeTabPath melalui watcher navigasi existing. Jangan blacklist role_permission pada store bersama atau mengosongkan seluruh localStorage.

### T2. BaseTable, ikon, dan breadcrumb

1. Migrasikan satu pemilik bersama `SistemLogPlatform.vue`, bukan menyalin dua wrapper scope.
2. Kolom log tetap Waktu, Sekolah tujuan, Pelaku, Aksi, Modul, Deskripsi, Hasil, Detail. Slot cell berisi konten, bukan elemen td/tr tambahan.
3. Migrasikan tabel RiwayatPembayaranLangganan dengan No transaksi, Sekolah, Dibayar pada, Durasi, Nominal, Metode, Status, Detail.
4. Pada ketiga tabel matikan default add/search/numbering/actions; pencarian tetap di form Terapkan existing. Detail memakai cell-detail, bukan kolom detail plus row-actions ganda.
5. Adapter pagination: currentPage=filters.page, totalPages=ceil(total/limit) minimum 1, totalRow=total API, perPage=limit. Log 20, pembayaran 10. Hapus footer/manual pageNumbers; total mengikuti BaseTable.
6. Pertahankan empty text spesifik, loading skeleton, alert/retry, requestSequence, summary endpoint independen, money string/BigInt, modal dan event Perpanjang existing. T4 kelak menambah aturan bisnis secara terpisah.
7. Alias resolver tab menormalisasi money-bill → IconCash; pertahankan cache, nama Tabler normal, prefix, fallback unknown/null. Jangan mengimpor view sidebar ke util global.
8. Root ContentViews administrator berubah dari bg-[#F9FAFB]/dark:bg-gray-950 menjadi bg-gray/dark:bg-gray-900, menyamai latar tablist. Target terang #EFF4FB, gelap #111827 sesuai config aktual.
9. SessionInfoBar tetap transparan, tabpanel/kartu/tombol tab dan layout sekolah tetap. Jangan replace class dark:bg-gray-950 secara global.
10. Jika toolbar BaseTable kosong menimbulkan ruang mengganggu, perbaiki pada pemilik BaseTable secara kecil dan uji pemanggil. Jangan menutupi dengan CSS deep/global per fitur.

### T3. Grup Pengguna dan Pengguna

1. Setelah keputusan kewenangan final, tambah AdminGroup (normalized_name unik, deskripsi, allowed_tab_paths) serta Admin.system_role/group_id/is_active. GROUP_USER tepat satu grup; ADMINISTRATOR tidak memakai grup; constraint dan FK Restrict mencegah data tidak sah.
2. Migrasi additive/backfill memakai daftar akun yang disetujui, dry-run dahulu; jangan default massal admin/grup user untuk menghindari keputusan. Bukti setidaknya satu admin aktif sebelum cutover.
3. Policy server menjadi satu sumber untuk guard, katalog grant, dan navigasi. Sistem beserta seluruh tab anak tidak dapat dipilih/diberikan, termasuk via payload palsu/referensi silang.
4. Semua endpoint bisnis tanpa klasifikasi tetap ditolak bagi GROUP_USER. Grant tab tidak melewati MFA/TOTP maupun invariant pembayaran/build existing.
5. Role/status/grup efektif dibaca dari DB. Nonaktif ditolak pada login, MFA completion, JWT validate dan refresh. Pindah grup/password/deactivate menaikkan security_version atomik. Perubahan grant berlaku request berikutnya, bukan menunggu JWT expired.
6. Lengkapi UserService CRUD tanpa merusak lookup internal auth yang membutuhkan hash. Respons publik hanya field aman; jangan membocorkan secret TOTP/recovery/hash.
7. CRUD grup lewat /administrator/user-groups, users reuse /user. Validasi nested/payload/ID/pagination; normalisasi nama grup; bcrypt sesuai pola dan batas 72 byte password. Jangan trim password.
8. Grup yang masih dirujuk akun termasuk nonaktif tidak dapat dihapus. Akun biasa dihapus logis; promosi/demosi atau mutasi administrator melalui form biasa tidak tersedia dalam rancangan awal.
9. GrupPengguna/Pengguna memakai BaseTable dan `import BaseModal from '@/components/Modal/Form.vue'`; Form.vue sudah punya form/footer/focus. Jangan membuat nested form, BaseModal duplikat, atau SchoolForm tenant untuk UI platform.
10. Sistem memuat grup_pengguna lalu pengguna. Akun tanpa grant mendapat “Belum ada akses”, bukan dashboard bisnis otomatis. Store membersihkan tab yang tidak lagi diizinkan; profil sekolah tetap kompatibel.
11. Uji HTTP guard nyata, tenant/token salah, role escalation, concurrency FK/unique, pencabutan sesi/izin, serta alur frontend. Jangan cukup menguji checkbox menyembunyikan menu.

Keluaran T1–T3: UI bersama yang dapat direuse dan fondasi keamanan yang siap menerima endpoint broker/Broadcast/build. Belum melakukan build produksi.

## 8. T4–T6 — Fee broker, Broadcast, dan integrasi transaksi

### T4. Broker dan hubungan sekolah

1. Tambah Broker, SchoolBroker, BrokerFeeAccrual, BrokerFeePayment, BrokerFeePaymentAllocation sesuai rincian P04. Nominal Decimal(18,0)/digit string, rekening string, ID/unique/FK/check/index nyata.
2. Tarif dimiliki pasangan sekolah–broker; unique pasangan; revision naik ketika tarif/status berubah. Satu sekolah boleh banyak broker dan broker boleh berbeda tarif per sekolah.
3. Tambah assignment pada create/update sekolah dalam transaksi sama, nested validation, duplicate broker ditolak. Omission berarti tidak berubah; array kosong berarti nonaktifkan dengan tindakan UI jelas. Parse multipart JSON dengan error eksplisit.
4. Pendaftaran/aktivasi awal tidak menghasilkan fee. Bedakan INITIAL/RENEWAL secara server dengan baseline yang sah; transaksi pertama di DB tidak otomatis INITIAL. Ledger pendaftaran existing adalah ADJUSTMENT beralasan masa awal, bukan enum INITIAL yang sudah ada.
5. Untuk transaksi tahunan baru durationMonths=12; kalender existing tetap dipakai. Riwayat non-12 tetap terbaca; pending non-12 tidak diubah diam-diam, arahkan cancel/recreate sesuai kontrak P04. Adjustment gratis tidak menghasilkan fee.
6. Preview konfirmasi mencakup purpose/baseline, revision periode, daftar hubungan aktif+tarif/revision terurut. Perubahan tarif/relasi sesudah preview → 409 dan review ulang.
7. Pada RENEWAL tahunan confirmed buat satu accrual per broker dengan snapshot nominal/nama/nomor transaksi. Unique payment–broker; confirmed retry/legacy no-op. Tidak ada backfill utang lama dari tarif baru.
8. Total hak fee, paid, outstanding dihitung dari accrual dan alokasi POSTED, bukan saldo manual yang mudah stale. Satu payout hanya satu broker, boleh sebagian/banyak accrual; total tepat sama alokasi dan sisa tidak negatif.
9. Payout memakai requestKey/hash; same key/same payload satu hasil, key sama/payload beda 409. Lock broker lalu accrual terurut, hitung ulang sisa dalam transaksi. Void beralasan idempotent, audit dan receipt alokasi tetap ada; VOIDED tidak mengurangi utang.
10. Jangan hard-delete broker/fee. Arsip tidak boleh diam-diam memutus hubungan aktif. School deletion dengan fee history harus ditolak di request dan batas deletion, bukan menunggu FK gagal di tengah job.
11. Buat halaman DaftarBroker dan RiwayatPembayaranFeeBroker dengan BaseTable/BaseModal, summary seluruh filter, detail alokasi/sisa, konfirmasi payout/void dan error yang jelas. Tarif tetap per renewal setahun, tidak dikali 12.
12. Uji transaksi concurrent, rollback, fee multi-broker/multi-sekolah, tarif snapshot, sumber legacy/INITIAL/adjustment, payout/void, dan deletion race pada PostgreSQL terisolasi.

### T5. Informasi/Broadcast dan inbox admin sekolah

1. Tambah SchoolBroadcast dan SchoolBroadcastRecipient; isi plain text, actor/sumber snapshot, target mode, requestKey/hash manual/event_key system, receipt/read_at, unique dan index sesuai P06.
2. Pengirim hanya admin platform yang berwenang; default Broadcast admin-only, bukan grant GROUP_USER. Inbox memakai cookie/guard sekolah plus role === admin dan tenant dari identitas server.
3. Pegawai tetap ditolak meski nama grupnya Administrator. Semua list/count/detail/read tenant-scoped; ID tenant lain 404 tanpa bocor data. Jangan menerima sekolah_id dari browser sebagai otoritas.
4. Satu/beberapa target atau ALL_AT_SEND ditetapkan saat commit. ALL eksplisit, nol target ditolak, sekolah baru tidak menerima histori ALL lama. Selected target invalid/deletion pending tidak menjadi pengiriman sebagian diam-diam.
5. Broadcast dan receipts commit atomik, idempotency server mencegah send ganda. SYSTEM tidak disimulasikan dengan source field dari browser.
6. read_at milik receipt pesan–akun sekolah, sesuai model satu admin Sekolah saat ini. GET/list/dropdown tidak menandai semua dibaca. POST read atomik menjaga timestamp baca pertama; unreadCount dari seluruh inbox server, bukan satu page.
7. Daftar Broadcast BaseTable, form/detail BaseModal, recipients paginated; pesan terkirim immutable, koreksi dengan pesan baru. Tidak menambah lampiran/schedule kanal eksternal.
8. Extend DropdownNotification sekolah existing, hapus demo/dot statis. Pasang bell di samping identitas kanan header khusus role admin; role null/pegawai tidak fetch. Pertahankan tinggi 4.3rem, profil/logout dan header platform.
9. Detail berhasil dimuat lalu read API sukses memperbarui badge; gagal baca mempertahankan unread dan retry. Badge hilang hanya unreadCount=0; pesan sudah dibaca tetap tersedia.
10. Poll count 30 detik ketika browser visible, refresh mount/focus/open/read; hentikan saat logout/unmount/tenant change. Cegah request bertumpuk dan respons stale setelah read/pergantian akun. Tidak menampilkan error sebagai count nol palsu.
11. Lihat Semua membuka inbox panel/modal paginated, bukan tab navigasi sekolah baru. Sediakan aria-label/expanded/controls, Escape/click outside/focus return dan dropdown muat mobile.
12. Jika event payment-confirmed disepakati, tulis SYSTEM + receipt memakai helper TransactionClient dalam confirm yang sama. Unique event_key payment ID; tidak mengirim fee broker atau pesan retrospektif dari data lama.
13. Uji admin A/B/pegawai, direct API, concurrent read/send, rollback, old count race, timer cleanup, plain text XSS, serta deletion receipt SetNull/snapshot.

### T6. Selesaikan bagian yang bertemu sebelum membekukan source

1. Finalisasi satu definisi navigasi/registry: hapus role_permission/konfigurasi; Sistem=[grup_pengguna,pengguna]; Pembayaran=[riwayat_pembayaran_langganan,daftar_broker,riwayat_pembayaran_fee_broker]; Informasi=[broadcast]. Pertahankan menu/tab existing lainnya.
2. Gabungkan expected seed tests satu kali terhadap bentuk akhir, fresh dan legacy. Katalog grant hanya menawarkan fitur yang UI/API-nya siap dan memang boleh didelegasikan.
3. Petakan endpoint broker read/assignment/accrual/payout/void ke policy eksplisit dengan least privilege yang sesuai keputusan D01. Permission read broker bukan otomatis izin mengubah sekolah/uang; jangan menggunakan sembarang grant shared helper untuk membuka mutasi.
4. Broadcast tetap admin-only di katalog dan backend. Endpoint opsi sekolah untuk broker/Broadcast tidak boleh membuka field privat sekolah atau berfungsi sebagai bypass tenant/policy.
5. Satu alur confirm: autentikasi/policy/MFA existing → lock sekolah → lock payment → confirmed no-op atau validasi → preview/revision → periode/status → fee bila eligible → SYSTEM bila event disepakati → audit → commit. Helper menerima tx, tidak membuka transaksi kedua.
6. Gunakan urutan lock global yang konsisten. Jika confirm juga perlu mengunci broker yang dipakai payout/arsip, dokumentasikan urutannya dan pastikan tidak ada jalur reverse broker→school yang deadlock. Tidak cukup menulis “sudah pakai transaksi”.
7. Buktikan fault injection fee/receipt/audit di transaksi menyebabkan rollback status/periode/fee/pesan bersama; retry tidak menggandakan satu pun. Jangan mock semua helper sehingga tes tidak menguji atomicity.
8. Deletion guard fee diperiksa sebelum job; receipt Broadcast SetNull hanya untuk sekolah yang deletion-nya memang diizinkan. Integrasi perubahan schema tidak merusak worker deletion/build existing.
9. Uji login GROUP_USER → navigasi filter → akses fitur → revoke; serta konfirmasi renewal → fee broker → pesan sekolah → read badge → payout broker. Pesan sekolah tidak menampilkan fee/rekening broker.
10. Perbarui matriks endpoint/policy dan requirement hingga seluruh kaitan punya bukti. Belum build atau sync production.

## 9. T7 — Builder production, CI/CD, dan runbook

P07 tetap menjadi spesifikasi operasional lengkap. Tahap ini menyiapkan dan menguji kontrak tanpa menjalankan image/APK build sebelum T9.

1. Reuse antrean PostgreSQL, snapshot sumber per job, worker, signing, log/private download, advisory lock selanga-apk-builder-v1 existing dari issue 074. Jangan membuat HTTP builder/Redis/antrean kedua atau meniru port/protokol SantrenSmart.
2. Perbaiki backend Docker build context ke root karena COPY Backend/Mobile; builder juga root context. Periksa ignore/COPY/toolchain pin terhadap source aktual. Mobile source read-only pada API untuk snapshot, bukan hanya di worker.
3. Pastikan image setelah prune menyediakan migration, paket/entry navigasi, Prisma runtime dan entry worker. Pilih satu jalur runtime navigasi yang benar-benar ada; jangan menghapus sync agar deploy lolos atau mengasumsikan ts-node masih terpasang.
4. Workflow tetap branch master/dispatch dan deploy serialized cancel-in-progress false. Paths-filter mencakup worker/backend dependencies/schema/config/build contract dan pubspec/lock; Mobile/lib/aset memperbarui API snapshot source tanpa wajib toolchain rebuild jika tidak diperlukan.
5. Tambah manual force-builder bootstrap; required builder failure memblokir deploy; skip memakai digest terakhir yang kompatibel dan tersedia, bukan tag SHA baru fiktif/latest. Bootstrap tanpa builder tidak boleh diklaim sukses penuh.
6. Rekam backend/frontend/builder digest+revision masing-masing; reused builder boleh revision lebih lama jika terbukti kompatibel. Source final/schema perubahan besar harus diperhitungkan sebelum reuse.
7. Compose production diubah terarah, bukan ditimpa repo: project selanga, service backEnd/frontEnd/postgres existing, override frontend, network/port/environment dan mount uploads/private-uploads dipertahankan. Database dan layanan host lain tidak direcreate.
8. Root privat API/worker sama /app/private-storage dengan subdir config assets, source, workspace, artifacts dan log existing. Inventaris data internal container, bekukan penulis, backup/copy/checksum sebelum mount menutupi salinan lama.
9. Verifikasi UID/GID builder 10001:10001 dan akses API ke log/APK, cache persisten terpisah, keystore runtime read-only. Jangan chown luas, permission 777, public port/socket/privileged, atau meneruskan seluruh secret API ke worker.
10. Metadata signer publik ada pada API; secret signing hanya runtime worker. Signer/package aplikasi existing tidak diganti tanpa keputusan pemilik, keystore Selanga bukan SantrenSmart.
11. Anggarkan disk terpasang/image rollback/backup/cache/workspace/artefak dan RAM seluruh layanan; angka server dalam planning lama hanya baseline historis. Preflight menolak sebelum pull/recreate jika tidak cukup. Rekomendasi RAM 8 GB bukan izin upgrade berbayar atau jaminan cukup.
12. Jangan prune image/volume otomatis. Kandidat cleanup harus spesifik dan melindungi current/rollback; SantrenSmart tidak dibersihkan dalam issue ini.
13. Satu lock deployment mencakup API/worker/frontend dan koordinasi navigasi. Lindungi job RUNNING: default defer deploy dan hentikan enqueue/claim secara terkoordinasi sebelum backup, bukan cek RUNNING lalu stop dengan race.
14. Interupsi job hanya jika diotorisasi, SIGTERM menunggu descendant Flutter/Gradle berhenti. Backup DB dan seluruh storage saat seluruh penulis quiescent; periksa arsip/dump dan restore pada DB uji terisolasi, jangan restore production untuk tes.
15. Migrate deploy hanya pending migration ditinjau, worker berhenti selama schema berubah; sync navigasi satu pemilik/satu apply rilis; API/worker kompatibel aktif dahulu, tepat satu worker, lalu frontend/penerimaan job.
16. Uji fixture paths-filter changed/skipped/manual/bootstrap/failure, shutdown/recovery/dual-worker lock, enqueue-claim race, signer/snapshot/download protection, kapasitas/mount mismatch dan rollback. YAML/shell parse tidak menjalankan deploy.
17. Runbook rollback mengembalikan image/config yang kompatibel schema tanpa menghapus DB/upload/private root/key/queue/versionCode; bootstrap rollback boleh tanpa builder, tetapi tidak menghapus data. Healthcheck membuktikan hasil rollback, error tidak disamarkan.

Hasil T7: kode/workflow/runbook siap untuk review dan satu build final; image runtime nyata dan APK belum boleh diklaim terbukti.

## 10. Bukti dan tes selama implementasi — tanpa build produksi

Gunakan tes terarah yang benar-benar membuktikan perubahan. Jalankan saat fitur dibuat dan setelah perbaikan relevan; **jangan menjalankan semua suite tiga kali hanya karena ada tiga audit**. Audit dapat memakai hasil sebelumnya jika source/dependensi terkait tidak berubah.

| Area | Bukti minimum |
| --- | --- |
| Navigasi | Fresh+legacy retirement, JSON referensi, preview no-write, idempotency, rollback, ID acak, tree akhir dan stale tab |
| Tabel/warna | Scope log, limit/total API, single page event, summary independen, nominal aman, detail row benar, money-bill alias, visual light/dark/mobile |
| Hak akses | HTTP guard nyata, no role escalation, profile/session sendiri, admin-only Sistem/Broadcast, grant bisnis, revoke/status, JWT/MFA/refresh, concurrency FK |
| Fee | Renewal/INITIAL/legacy/expired sesuai keputusan, snapshot/revision, unique confirm, payout partial/multi-allocation/retry/void, no overpayment concurrent, deletion protection |
| Pesan | Snapshot target, same key/hash, no partial delivery, tenant/role denial, GET no-read, POST idempotent, count global, stale requests, timer cleanup, XSS |
| Integrasi confirm | Satu sumber tx mencakup periode/status/fee/SYSTEM/audit; fault injection dan concurrent retry pada DB nyata |
| Builder | Runtime contract, change filter/digest/bootstrap/skip/failure, source/signer/job lock/shutdown, race deploy, backups/mount/rollback, host isolation |

Perintah acuan selama T1–T8, dari folder masing-masing, **bukan satu blok yang dieksekusi buta**:

Backend:

```powershell
npx.cmd prisma validate
npx.cmd prisma generate
npx.cmd tsc --noEmit -p tsconfig.build.json
npm.cmd run test -- --runInBand --testPathPatterns="administrator/(user|user-groups|common|auth|brokers|broker-fees|subscription-payments|sekolah|school-app-builds)|update_profile|broadcasts|notifications|mobile-build"
npx.cmd jest --config test/jest-seeds.json --runInBand
```

Frontend:

```powershell
npm.cmd run type-check
npm.cmd run test -- src/components/Table/__tests__ src/components/Modal/__tests__ src/components/Session/__tests__ src/stores/__tests__ src/utils/__tests__/tablerIcon.spec.ts src/utils/__tests__/tabNavigation.spec.ts src/modules/Administrator src/views/administrator/components/widgets/Sidebar/__tests__ src/views/administrator/components/widgets/Content/__tests__ src/views/sekolah/components/widgets/Header
```

Sesuaikan pattern/path dengan lokasi tes final. Jangan melaporkan lulus jika runner tidak menemukan tes. Pattern gabungan di atas untuk satu regresi integrasi sebelum audit selesai; saat mengerjakan/perbaikan fitur, pilih subset terdampak untuk menghemat waktu.

Periksa tsconfig/Jest aktual; command type-check harus tidak menghasilkan artefak aplikasi dist. Prisma generate adalah codegen schema, bukan build final, dan hanya diulang saat schema/client berubah. Frontend script type-check existing memakai vue-tsc --build untuk pemeriksaan tipe; itu bukan npm run build/Vite bundling, jangan diganti dengan produksi build agar lebih mudah.

Tes integration DB/concurrency/migration yang tidak tercakup runner unit wajib memakai runner PostgreSQL uji yang diinspeksi. Tidak memakai Docker lokal atau target pelanggan. YAML parser harus memahami key workflow on; shell bash -n atau parser setara hanya cek sintaks, bukan execute deploy.

Hindari lint/format autofix seluruh repository, log penuh yang memuat secret, dan tes snapshot string yang tidak membuktikan invariant.

## 11. Requirement lintas fitur yang wajib masuk matriks

| ID | Requirement tambahan hasil konsolidasi |
| --- | --- |
| X01 | Tree navigasi akhir dan katalog izin konsisten; retirement tidak dibuat ulang oleh seed fitur lain |
| X02 | Policy tunggal meliputi endpoint lama/baru/pendukung, Sistem dan Broadcast admin-only, UI sesuai API |
| X03 | Confirm payment menghasilkan periode, status, fee eligible, SYSTEM yang disepakati, audit secara atomik/idempotent |
| X04 | Deletion sekolah menghormati riwayat fee dan receipt snapshot serta tidak merusak builder/storage existing |
| X05 | Image API/worker/schema/source Mobile dan entry navigasi satu rilis kompatibel; sumber/digest tidak ambigu |
| X06 | Tiga audit lengkap dengan perbaikan segera dan hanya bukti relevan yang diulang; build tidak dijalankan pada audit |
| X07 | Satu tahap build final per mode dan reuse artefak/digest untuk rollout, bukan rebuild per review/per host |
| X08 | Keputusan terbuka/otorisasi/blocker tidak disembunyikan; data/secret/working tree pengguna terlindungi |

## 12. T8 — Wajib tiga putaran pengecekan dan perbaikan

Instruksi ini ditujukan kepada AI pelaksana: **jangan hanya menulis “audit 3/3” tanpa melakukan pemeriksaan. Jangan berhenti setelah menemukan kekurangan yang masih bisa diperbaiki. Langsung kerjakan yang belum selesai, jalankan bukti relevan, dan perbarui matriks.**

### Prosedur yang berlaku pada ketiga putaran

1. Telusuri **seluruh** requirement P01–P07 dan X01–X08, bukan hanya fitur terakhir. Baca implementasi/diff dan bukti yang terkait.
2. Untuk setiap requirement, bandingkan perilaku yang diminta dengan source, tes, dan hasil nyata. Checkbox tidak menggantikan bukti.
3. Jika ada kode/validasi/tes/integrasi/runbook dalam cakupan yang belum dibuat atau salah, langsung implementasikan/perbaiki. Jangan menyisakan “saran perbaikan” untuk sesuatu yang sudah diotorisasi.
4. Jalankan ulang hanya pemeriksaan yang terdampak perubahan atau belum punya bukti. Bukti yang unchanged boleh direferensikan, tanpa spam rerun semua suite.
5. Temuan pada audit 3 tetap diperbaiki lalu diperiksa dalam putaran itu; tidak perlu mengulang tiga audit dari awal. Jika perubahan memengaruhi area lain, cek ulang area tersebut sebelum menutup audit.
6. Bila tertahan pada D01–D06/akses/lingkungan, tulis requirement spesifik, alasan, dan pekerjaan yang telah diselesaikan. Tetap audit/perbaiki area independen. BLOCKED bukan alasan melompati audit.
7. Catat hasil setiap putaran dan temuan→perbaikan→bukti. **Tidak ada npm run build, Docker image build, Flutter/Gradle release build, atau APK compile pada audit 1–3.**

### Audit 1/3 — Kelengkapan fungsi dan alur pengguna

- Cocokkan semua acceptance criteria dengan kode/API/UI/migrasi yang benar-benar ada.
- Ikuti alur admin login → grup/pengguna → izin/navigasi → sekolah/broker → renewal → fee → payout, dan pengirim → Broadcast → inbox admin sekolah → read badge.
- Periksa field/slot/form/pagination/error/empty/reset/detail serta integrasi Perpanjang dan warna/ikon.
- Ikuti enqueue → snapshot → worker → output/download dan CI → digest → deployment → rollback secara source/fixture, tanpa compile APK.
- Temukan bagian yang baru scaffold/placeholder dan tuntaskan langsung.

### Audit 2/3 — Keamanan, uang, concurrency, dan kegagalan

- Uji bypass role/tenant, direct endpoint, payload privilege, session revoke, MFA, secret leakage, XSS.
- Periksa unique/FK/lock order/transaction boundaries, confirm retry/rollback, saldo payout/void, target snapshot/read races dan stale response.
- Periksa deletion sekolah berfee, receipt orphan, storage/signing, aktif job/claim race, backup konsisten, failure/rollback, mixed schema/image.
- Gunakan bukti PostgreSQL pengujian untuk race penting, jangan hanya mock atau membaca nama fungsi.

### Audit 3/3 — Regresi, keterpaduan akhir, dan kejelasan operator

- Baca lagi keseluruhan matriks dan seluruh temuan audit 1/2; pastikan perbaikannya benar dan tidak merusak area lain.
- Periksa final navigasi/grant/registry/seed dari fresh dan legacy, dashboard sekolah/pegawai/profil, light/dark/mobile, serta cleanup state/timer.
- Jalankan runbook secara baca/fixture: command/path/service/env source diketahui, preview tidak memutasi, signer/backup/kapasitas/rollback punya syarat lanjut jelas.
- Pastikan satu pemilik navigation apply, daftar artefak build final, mode eksekusi, serta bukti yang masih diperlukan pada image/APK nyata telah ditentukan.
- Tutup semua kekurangan yang dapat dikerjakan; bekukan source kandidat final dan catat revision/diff. Jangan mengubah requirement menjadi PASS hanya karena sudah putaran terakhir.

Output T8: audit 1/3, 2/3, 3/3 terdokumentasi; FAIL yang dapat diperbaiki sudah diperbaiki; blocker eksternal jelas. Bukti runtime yang memang memerlukan artefak dicatat “menunggu T9/T10”, bukan dipalsukan PASS.

## 13. T9 — Build hanya sekali dalam satu tahap final

Aturan pengguna: build dilakukan sekali di akhir, bukan tiga kali mengikuti tiga audit. Semua perintah build pada planning sumber ditunda ke tahap ini.

### Makna satu tahap final dan pilihan mode

Backend, frontend, image builder, dan APK adalah target artefak berbeda. Tidak ada satu invocation npm yang membangun semuanya. **Satu tahap final** berarti masing-masing target yang diperlukan dibangun sekali pada source final yang sama dan hasilnya dipakai ulang; bukan mengklaim semua jenis build adalah satu command.

Pilih berdasarkan lingkungan/otorisasi yang sudah ada, jangan bertanya rutin hanya untuk memilih command:

| Mode | Kapan dipakai | Build yang dijalankan |
| --- | --- | --- |
| A — Rilis CI/nonlokal sebagai bukti final | CI/image/signing/storage/DB uji dan akses tersedia | Satu pipeline final; image backend/frontend/builder masing-masing sekali bila required, satu APK sekolah uji setelah syarat runtime terpenuhi. Jangan menjalankan build native lokal duplikat sebelum pipeline. |
| B — Native final, runtime tertahan | CI/image/signing/capacity belum tersedia | Backend npm build sekali dan Frontend npm build sekali di akhir. Image/container/APK tetap BLOCKED/PARTIAL. Jangan menjalankan Docker lokal sebagai pengganti. |

Jangan menjalankan mode A dan B berturut-turut sekadar “untuk yakin”. Jika mode B sudah dijalankan lalu pada sesi lain akses rilis tersedia, gunakan revisi dan evidence existing, laporkan image/APK sebagai tahap runtime yang baru tersedia, dan hitung invocation aktual dengan jujur.

Pada mode A, compile yang memang dilakukan Dockerfile untuk target image adalah bagian build image target itu. Jangan menghitungnya sebagai npm build lokal tambahan atau menyembunyikan jumlah invocation. Reuse artifact/stage/cache yang cocok; tidak perlu refactor besar Dockerfile hanya untuk membuat angka invocation tampak satu.

### Langkah build final

1. Pastikan audit 1–3 selesai, tes/type-check/syntax relevan lulus, dependency/schema/codegen konsisten, dan source final sudah ditentukan. Akses/kapasitas yang diperlukan dicek sebelum memulai target mahal.
2. Catat daftar target, mode, revision/source identity, perintah yang akan dijalankan, dan expected output pada build ledger.
3. Mode B: dari Backend jalankan `npm.cmd run build` **sekali**, lalu dari Frontend `npm.cmd run build` **sekali**. Jangan juga menjalankan build-only atau vite build untuk target frontend yang sama.
4. Mode A: workflow/pipeline melakukan pemeriksaan yang sesuai, build/push target required sekali, rekam digest, dan gunakan digest tersebut untuk staging/production tanpa rebuild di host deploy. Hindari duplikasi build dari trigger otomatis + workflow_dispatch pada revision sama.
5. APK sekolah uji memakai satu job melalui aplikasi/antrean/container existing, bukan flutter build manual plus job aplikasi kedua. Push source tidak membuat APK semua sekolah. Jangan build AAB karena tidak diminta.
6. Rekam invocation sukses maupun gagal, durasi, exit code, output/checksum/digest. Jangan menyebut target yang tidak dijalankan sudah lulus.
7. Tidak ada build tambahan saat audit dokumentasi, healthcheck, recreate worker, atau rollout memakai image yang sudah ada.

Jika build gagal: jangan mengabaikannya dan jangan mengulang buta. Analisis penyebab, perbaiki, jalankan tes/type-check terdampak tanpa mengulang seluruh audit 1–3, lalu retry **hanya target yang gagal/terpengaruh** dalam tahap final yang sama bila diperlukan untuk menghasilkan artefak valid. Catat semua percobaan; jangan menulis “satu invocation” jika ada retry. Larangan utama adalah build rutin berulang per audit, bukan menyembunyikan kegagalan atau berhenti dengan artefak rusak.

Perubahan source setelah build menginvalidasi hanya artefak yang benar-benar bergantung padanya; jangan deploy artefak lama sambil mengklaim source baru sudah dibuild. Semua pengecualian/retry dijelaskan di laporan, bukan meminta konfirmasi rutin tiap command yang sudah diotorisasi.

## 14. T10 — Runtime, rollout terotorisasi, dan rollback

1. Selesaikan gerbang D01–D06 yang berhubungan dengan lingkungan nyata sebelum cutover. Kode siap bukan izin mengirim broadcast seluruh sekolah, membuat payout nyata, mengubah hak akun produksi, atau mengganti signing key.
2. Gunakan prosedur backup dan preflight P07 dengan API/worker quiescent, kapasitas aktual, mount/checksum/UID dan lingkungan signing sah. Pertahankan data publik/privat existing dan aplikasi lain pada host.
3. Migrasi pending yang ditinjau, backfill terarah yang disetujui, policy backend aktif sebelum akun terbatas, helper fee aktif sebelum renewal baru, serta inbox API sebelum bell/UI. Jangan mixed backend lama yang melewati policy/accrual.
4. Sinkronisasi navigasi final **satu kali** melalui paket rilis/SHA/lock/transaksi yang ditentukan T1/T7. Mode preview/full diff diuji dahulu; jangan full seed produksi.
5. Deploy API dan tepat satu builder yang kompatibel lalu frontend memakai digest final, jangan rebuild host. Default tidak menginterupsi APK RUNNING; defer sampai aman.
6. Verifikasi satu sekolah uji melalui job builder: COMPLETED, packageName/versionName/versionCode/app label/certificate sesuai, checksum, log privat dan download berizin. Buktikan container yang memproses, bukan proses manual lain.
7. Setelah job selesai, recreate worker dengan image/volume sama dan cek APK/log/checksum masih tersedia melalui API. Ini tidak membutuhkan compile ulang.
8. Verifikasi alur runtime akun/grup, broker/fee/payout uji, Broadcast/inbox/read uji sesuai otorisasi dan data staging. Jangan memakai pelanggan sebagai fixture.
9. Pantau API/frontend/DB, CPU/RAM/disk/restart count, mounts, dan layanan host lain. Tidak ada restart database/network lintas project atau cleanup luas untuk menyelesaikan issue.
10. Rollback harus kompatibel schema sekarang: jangan restore DB membuang transaksi baru, mengaktifkan backend lama yang memberi semua akun akses penuh, menghapus fee/payout/receipt, menurunkan versionCode, atau drop private storage/key.
11. Jika terpaksa rollback domain ke versi lama, quiesce operasi terkait dan rekonsiliasi cutover dahulu. Rollback retirement membutuhkan snapshot row/ref navigasi terarah, bukan restore seluruh database.
12. Simpan status yang jujur. Bila runtime capacity/signing/access belum tersedia, issue **PARTIAL**, sebut requirement spesifik yang tertahan; jangan menyebut builder production selesai dari YAML/mock/image-push saja.

## 15. Evidence dan format laporan

Saat implementasi buat sedikit file terarah dalam `Docs/Issues/078-evidence/`:

- `requirement-matrix.md`: semua AC P01–P07 + X01–X08, tahap/status/keputusan/tes/bukti.
- `verification.md`: baseline aman, keputusan final, endpoint policy, migrasi/tes/type-check, audit 1–3 beserta temuan/perbaikan, bukti browser dan batas verifikasi.
- `build-and-rollout.md`: mode final, semua invocation aktual, revision/digest/checksum, preflight/capacity/storage/backup, runtime APK/recreate, navigation apply, rollback dan status rilis.

Jangan membuat satu file log untuk setiap polling/command kecil, memasukkan APK besar/DB dump/secret ke Git, atau menyalin output berulang. Ringkas exit code/test count dan tautkan bukti yang relevan; gunakan redaksi rahasia.

Laporan akhir pelaksanaan wajib menyebut:

1. Status DONE hanya jika seluruh requirement material dan gerbang terkait terpenuhi; selain itu PARTIAL dengan daftar spesifik.
2. Ringkasan perubahan material dan alasan, tanpa mengulang kronologi seluruh command.
3. Audit **1/3, 2/3, 3/3** benar-benar dijalankan, temuan diperbaiki, dan bagian yang belum dapat dibuktikan.
4. Build dilakukan pada satu tahap final; jumlah invocation per backend/frontend/image/APK termasuk retry, bukan klaim “sekali” yang menutupi percobaan gagal.
5. Hasil tes, type-check, integration PostgreSQL, browser, migration dan runtime production yang benar-benar dilakukan.
6. Keputusan data/kewenangan/fee/pesan/signing yang final, serta blocker yang tersisa tanpa mengarang jawaban pengguna.
7. Identitas artefak dan status database/storage/server referensi/layanan existing, backup/rollback yang tersedia.

## 16. Checklist penerimaan issue induk

- [ ] Seluruh tujuh planning telah dipetakan sampai acceptance criterion individual, tidak ada fitur terlupakan.
- [ ] Urutan dependency dijalankan; kode existing yang sudah memenuhi requirement direuse dengan bukti.
- [ ] Role & Permission/Konfigurasi tidak dibuat ulang; Sistem, Pembayaran dan Informasi tersusun benar.
- [ ] BaseTable/ikon/background konsisten tanpa merusak filter, summary, detail, responsive layout dan dashboard sekolah.
- [ ] Grup/Pengguna benar-benar aman di API/sesi, bukan hanya UI; semua endpoint baru masuk policy.
- [ ] Fee tetap per sekolah–broker, hanya renewal tahunan sah, snapshot/idempotency/concurrency/payout/void/deletion aman.
- [ ] Broadcast dan SYSTEM yang disepakati hanya diterima admin sekolah, tenant terisolasi, badge/read server benar dan timer/state bersih.
- [ ] Confirm payment lintas fee/pesan/audit atomik dan retry-safe, tanpa side effect ganda atau utang/pesan retrospektif.
- [ ] Builder memakai arsitektur existing, CI/digest/storage/signing/capacity/queue/backup/rollback sesuai P07-A01–A16.
- [ ] Tiga putaran audit selesai dengan perbaikan langsung dan bukti aktual; tidak menjalankan build pada tiap putaran.
- [ ] Satu tahap build final, reuse artefak rilis, invocation/retry transparan, runtime yang belum tersedia tidak dipalsukan lulus.
- [ ] Tidak banyak pertanyaan rutin; hanya keputusan material yang perlu pengguna, pekerjaan independen tetap selesai.
- [ ] Tidak ada secret/data hilang, reset/full seed produksi, perubahan server referensi, atau penimpaan kerja pengguna.
- [ ] Laporan dan evidence membedakan kode siap, build terverifikasi, data tersinkron, dan production benar-benar berjalan.
