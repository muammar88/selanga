# Planning issue — Informasi, Broadcast, dan notifikasi khusus administrator sekolah

Tanggal: 29 November 2026.
Status: PLANNED — dokumen rencana, belum implementasi.
Root repository: `D:\PROJECT\Selanga`.
Area pengirim: Administrator Platform. Area penerima: administrator sekolah.

## 1. Kebutuhan yang dinyatakan pengguna

1. Tambahkan submenu **Informasi** dengan tab/halaman **Broadcast**. Pengguna menulis “Broadcash”; dokumen ini memakai ejaan Broadcast secara konsisten untuk fitur pengiriman pesan.
2. Halaman tersebut menampilkan seluruh pesan administrator platform yang ditujukan kepada administrator sekolah.
3. Administrator platform dapat mengirim pesan manual kepada sekolah tertentu; rancangan juga mendukung beberapa/semua sekolah melalui pemilihan target yang eksplisit.
4. Administrator sekolah menerima pesan manual dan pesan otomatis dari sistem melalui area notifikasi.
5. Tambahkan tombol bell di samping identitas/nama sekolah pada top navigation dashboard sekolah.
6. Pesan hanya untuk administrator sekolah, bukan pegawai/pengguna sekolah lainnya.
7. Ada penanda jika terdapat pesan yang belum dibaca. Penanda hilang setelah tidak ada pesan belum dibaca.

Otomatis menerima notifikasi tidak berarti mengirim email, Telegram, WhatsApp, push perangkat, atau SMS. Kanal versi awal adalah kotak pesan di dalam aplikasi.

Sesi penyusunan dokumen hanya membuat planning. Kode, database, seed, pengiriman pesan nyata, commit, push, dan deploy belum diubah/dijalankan.

## 2. Usulan/default rancangan dan hal yang belum dikonfirmasi

Pada diskusi terakhir, posisi Informasi di bawah Pengaturan dan contoh pemicu pesan otomatis baru berupa usulan, belum dijawab pengguna. Bedakan dari kebutuhan pasti pada bagian 1.

Default implementasi yang disarankan untuk rencana ini:

```text
Administrator Platform
└── Pengaturan
    ├── Sistem                         [existing]
    ├── System Log                     [existing]
    └── Informasi                      [submenu baru, path informasi]
        └── Broadcast                  [tab baru, path broadcast]
```

Posisi Pengaturan adalah default yang dapat direvisi sebelum implementasi bila pengguna memilih menu induk lain. Jangan membuat menu utama Informasi dan submenu Informasi sekaligus. Jangan menghidupkan kembali submenu Konfigurasi atau tab Role & Permission yang sudah diminta dihapus.

Untuk pesan otomatis, usulan awal yang konkret adalah **pembayaran langganan berhasil dikonfirmasi**, satu pesan untuk satu payment. Pengingat masa langganan akan berakhir belum memiliki ketentuan hari pengiriman/jadwal dan **tidak boleh diaktifkan berdasarkan angka tebakan**.

Saat implementasi dimulai, catat pemicu otomatis final yang disetujui pada issue ini. Jika belum ada keputusan, lanjutkan modul pesan, manual broadcast, inbox, dan status baca; integrasi pemicu otomatis tetap diberi status belum final, bukan diklaim selesai. Jangan membuat scheduler generik, konfigurasi rule, atau reminder H-7/H-30 tanpa kebutuhan yang telah dipastikan.

Pilihan teknis lain di dokumen ini adalah rekomendasi implementasi, bukan kutipan permintaan pengguna: status baca per akun admin sekolah yang saat ini diwakili row Sekolah, refresh berkala 30 detik, body teks biasa, dan pesan terkirim immutable.

## 3. Temuan source aktual

Semua path relatif terhadap root. Baca ulang source sebelum mengedit.

| File / area | Kondisi saat planning | Implikasi |
| --- | --- | --- |
| `Frontend/src/views/sekolah/components/widgets/Header/HeaderArea.vue` | Header tinggi 4.3rem; sisi kanan memakai DropdownUser; bell belum dipasang. | Tempat menempatkan bell sebagai sibling identitas akun sekolah, bukan di dalam dropdown profil. |
| `Frontend/src/views/sekolah/components/widgets/Header/DropdownNotification.vue` | Bell/dropdown sudah ada, tetapi data notifikasi hardcode dan dot selalu muncul. | Extend komponen ini, hapus data contoh, hubungkan ke API/state nyata. |
| `Frontend/src/views/sekolah/components/widgets/Header/DropdownUser.vue` | Wrapper AccountDropdown school. | Pertahankan event profil/logout dan layout akun. |
| `Frontend/src/components/AccountDropdown.vue` | Komponen bersama identitas/menu akun sekolah dan platform. | Jangan menambah bell secara global di sini sehingga ikut muncul pada akun platform/pegawai tanpa syarat. |
| `Frontend/src/stores/authStore.ts` | Identitas terautentikasi memiliki role opsional. | Render/fetch pesan hanya setelah role admin sekolah dipastikan; null bukan admin. |
| `Backend/src/sekolah/common/strategies/jwt.strategy.ts` | Role sekolah aktual adalah `admin` atau `pegawai`. Hasil validate memuat sekolah_id/uuid/role. | Gunakan identitas hasil verifikasi ini; jangan mengasumsikan semua JwtSekolahAuthGuard adalah admin sekolah. |
| `Backend/src/sekolah/auth/auth.service.ts` | Admin sekolah login memakai row Sekolah; pegawai menggunakan row Pegawai dan grup sekolah. | Status baca pada versi saat ini dapat dimiliki pasangan pesan–sekolah karena satu akun admin sekolah diwakili Sekolah. |
| `Backend/prisma/schema.prisma` | Belum ditemukan model broadcast/notifikasi penerima/status baca khusus fitur ini. | Tambahkan model terarah, jangan memakai log audit sebagai inbox. |
| `Backend/seeds/subMenuAdmin.seed.ts`, `tabAdmin.seed.ts` | Pemilik submenu/tab platform. | Tambah Informasi/Broadcast dengan lookup identitas existing dan seed idempotent. |
| `Frontend/src/views/administrator/components/registry/tabComponents.ts` | Registry halaman platform. | Mapping broadcast ke halaman fitur baru. |
| `Backend/src/administrator/subscription-payments/subscription-payments.service.ts`, confirm | Konfirmasi pembayaran memakai transaksi, lock sekolah/payment, dan idempotensi confirmed. | Integrasi pesan otomatis pembayaran dapat commit atomik di jalur ini bila pemicunya disepakati. |
| `Backend/src/common/service/school-tenant-policy.ts` | Ada lockWritableSchool, deletion_requested_at, dan aturan sekolah sedang dihapus. | Pengiriman pesan harus menghormati lifecycle sekolah dan lock order. |
| `Backend/src/administrator/sekolah/school-deletion.service.ts` | Penghapusan tenant memakai job dan penghapusan data bertahap. | Tambahkan cleanup penerima pesan agar FK tidak merusak job. |
| `Frontend/src/components/Table/BaseTable.vue`, `components/Modal/Form.vue` | Tabel dan modal formulir dasar existing. | Reuse pada Broadcast dan modal tulis/detail, tidak membuat tabel/modal dasar kedua. |
| `Frontend/src/service/api_sekolah.ts` | Client dengan refresh sesi sekolah existing. | Reuse; jangan memakai client platform untuk inbox sekolah. |

Jangan mencampur notifikasi platform ini dengan pengumuman publik sekolah, pengumuman pegawai, pesan contoh DropdownMessage, atau Activity Logs. Audience dan aturan aksesnya berbeda.

## 4. Model interaksi dan status baca

### Pengirim platform

- Halaman Broadcast memakai BaseTable: Waktu kirim, Judul, Sumber (Manual/Sistem), Pengirim, Cakupan penerima, Jumlah penerima, Sudah dibaca, dan Detail.
- Filter: pencarian, sumber, rentang waktu; pagination API.
- Tombol Tulis Pesan membuka BaseModal dengan Judul, Isi pesan, dan target: satu/beberapa sekolah atau semua sekolah yang memenuhi syarat saat kirim.
- Sebelum submit, tampilkan ringkasan target serta jumlah sekolah. Mode semua sekolah harus dipilih secara eksplisit, bukan default.
- Setelah terkirim, judul/isi/target tidak dapat diedit atau dihapus bebas. Jika ada kesalahan, kirim pesan koreksi agar pesan yang sudah dibaca tetap dapat diaudit. Draft, jadwal kirim, lampiran, recall, dan edit pascakirim bukan cakupan versi awal.
- Detail menampilkan isi lengkap dan daftar penerima paginated beserta read_at. Membuka detail di platform tidak menandai pesan sekolah sebagai dibaca.

### Penerima sekolah

- Bell tampil hanya pada sesi sekolah dengan role `admin`, di samping trigger identitas/nama sekolah di sisi kanan header. Tetap terlihat di mobile walau teks identitas dipendekkan.
- Dot/badge jumlah hanya muncul saat unreadCount > 0. Angka boleh dibatasi tampilan menjadi 99+, tetapi angka API tetap benar.
- Klik bell membuka dropdown daftar pesan terbaru. Membuka dropdown tidak menandai semua pesan sudah dibaca.
- Klik satu pesan membuka detail; setelah detail berhasil dimuat untuk admin sekolah yang sah, kirim permintaan mark-read untuk pesan tersebut.
- Tandai dibaca hanya setelah API mark-read berhasil. Jika gagal, tampilkan retry dan pertahankan unread state; jangan menampilkan sukses palsu.
- Sisa unreadCount berasal dari server, bukan hanya jumlah item belum dibaca pada halaman dropdown yang sedang dimuat.
- Detail pesan sudah dibaca tetap dapat dibuka. Pesan tidak hilang hanya karena dibaca.
- Untuk histori lebih lama, sediakan aksi Lihat Semua dalam modal/panel inbox dengan pagination, tanpa membuat tab navigasi sekolah yang tidak diminta.
- Tidak ada otomatis mark-all-read pada klik bell/scroll/hover. Tombol tandai semua dibaca tidak diperlukan pada versi awal.

### Kepemilikan status baca

Source saat planning memakai satu row Sekolah sebagai akun login administrator sekolah. Karena itu satu receipt per pesan–sekolah adalah status baca akun sekolah, berlaku di semua perangkat sesi akun tersebut.

Jangan mengartikan status ini sebagai “setiap pegawai admin grup harus membaca sendiri”. Role `pegawai` tetap bukan penerima meskipun nama grupnya Administrator. Jika kelak ada banyak akun admin sekolah terpisah, kepemilikan receipt harus direvisi secara eksplisit sebelum migrasi ke model multiakun.

## 5. Model data yang disarankan

### SchoolBroadcast

- `id`: UUID.
- `title`: teks wajib trim, 1–160 karakter.
- `body`: teks biasa wajib, 1–10.000 karakter; render escaped, bukan HTML melalui v-html.
- `source`: MANUAL atau SYSTEM.
- `sender_admin_id`: nullable FK Admin dengan perilaku penghapusan kompatibel, plus snapshot nama pengirim.
- `audience_mode`: SELECTED atau ALL_AT_SEND.
- `recipient_count_at_send`: jumlah snapshot penerima saat commit, bukan jumlah sekolah saat detail dibuka.
- `sent_at`, `created_at`.
- Identitas idempotency manual: actor + request_key unik dan request_payload_hash.
- Identitas otomatis: event_key unik nullable; misalnya `subscription-payment-confirmed:<paymentUuid>` setelah pemicu final disepakati.

### SchoolBroadcastRecipient

- `id`: UUID.
- `broadcast_id`: FK broadcast.
- `sekolah_id`: nullable FK sekolah dengan onDelete SetNull untuk menjaga metadata penerima pada histori platform ketika sekolah dihapus.
- Snapshot UUID/nama sekolah saat kirim. UUID disimpan agar riwayat tetap dapat dibedakan tanpa membuka data tenant yang dihapus.
- `read_at`: nullable timestamp server.
- Unique `(broadcast_id, school_uuid_snapshot)`; receipt sekolah baru dengan UUID berbeda tidak mewarisi receipt sekolah yang dihapus.
- Index list inbox `(sekolah_id, broadcast_id)` serta index yang sesuai untuk unread/list by date; verifikasi query plan bila perlu.

Semua penerima adalah ADMIN SEKOLAH secara tetap untuk modul ini. Tidak perlu field audience role yang dapat diubah pengguna menjadi pegawai.

Invariants:

1. Pesan dan seluruh receipt commit bersama; gagal mengirim berarti tidak ada broadcast setengah jadi yang diklaim berhasil.
2. Target semua sekolah adalah snapshot saat kirim, bukan query dinamis yang memberikan pesan lama kepada sekolah yang baru didaftarkan kemudian.
3. Hanya sekolah existing yang tidak sedang dihapus dapat menjadi penerima baru. Status langganan aktif bukan syarat umum menerima pesan; sekolah kedaluwarsa masih perlu menerima informasi bila bisa mengakses dashboard.
4. Receipt yang sudah dibaca tetap dibaca; mark-read ulang/concurrent tidak mengubah read_at pertama atau membuat count negatif.
5. Sumber/manual actor/event_key/read_at/recipient_count ditentukan server, bukan field kewenangan dari browser.
6. Payload retry yang sama menghasilkan broadcast sama; requestKey sama dengan payload berbeda menghasilkan 409. Key/hash tidak boleh dipakai lintas actor untuk membaca pesan orang lain.
7. Isi pesan SYSTEM tidak memuat password, token, secret MFA, rekening broker, atau detail internal yang tidak ditujukan kepada sekolah.

## 6. Otorisasi dan isolasi tenant

### API pengirim

Gunakan JwtAdminAuthGuard serta policy kewenangan platform yang benar-benar tersedia saat implementasi. Fitur ini diminta untuk administrator platform; bila pemisahan ADMINISTRATOR/GROUP_USER dari planning sebelumnya sudah ada, kirim/list/detail Broadcast default khusus ADMINISTRATOR sampai ada keputusan delegasi eksplisit. Jangan menganggap tab terlihat berarti endpoint aman.

### API penerima

- Wajib autentikasi sekolah + pemeriksaan `req.user.role === 'admin'` secara server-side.
- JwtSekolahAuthGuard saja tidak cukup karena strategy juga menerima pegawai.
- UUID route harus sesuai identitas tenant terverifikasi. sekolah_id untuk query berasal dari req.user, bukan body/query yang dikirim browser.
- List/count/detail/mark-read semuanya memakai scope sekolah yang sama.
- Mencoba membuka/menandai pesan sekolah lain menghasilkan 404, tanpa membocorkan judul atau keberadaan receipt tenant lain.
- Token pegawai menghasilkan 403 pada inbox meskipun pegawai berada dalam sekolah penerima. Token platform tidak menggantikan sesi sekolah pada route inbox.
- Tidak ada endpoint publik untuk menerima/list/mark-read.

Guard langganan existing perlu ditelusuri: inbox admin sekolah sebaiknya tetap tersedia bagi akun yang sah ketika langganan kedaluwarsa, tanpa membuka endpoint bisnis lain. Jika guard global menutup seluruh dashboard, catat keterbatasan dan selesaikan pengecualian terbatas inbox sesuai arsitektur, bukan menonaktifkan guard global.

## 7. Kontrak API kerja

Path harus mengikuti pola route source terbaru; nama berikut adalah target yang konkret, bukan endpoint yang dianggap sudah tersedia.

| Method/path | Perilaku |
| --- | --- |
| `GET /administrator/broadcasts` | List paginated/search/source/date, metadata penerima dan read count. |
| `GET /administrator/broadcasts/school-options` | Opsi sekolah minimum, paginated/search, exclude deletion pending. |
| `POST /administrator/broadcasts` | Kirim MANUAL: title, body, mode SELECTED/ALL_AT_SEND, selected school UUIDs untuk SELECTED, requestKey. |
| `GET /administrator/broadcasts/:id` | Isi dan metadata pesan. |
| `GET /administrator/broadcasts/:id/recipients` | Daftar penerima/read_at paginated, scope pengirim berizin. |
| `GET /sekolah/:sekolah_uuid/notifications` | Pesan sekolah sendiri, newest first dengan tie-breaker id, pagination/unread filter. |
| `GET /sekolah/:sekolah_uuid/notifications/unread-count` | Total receipt belum dibaca untuk admin sekolah ini. |
| `GET /sekolah/:sekolah_uuid/notifications/:id` | Detail hanya jika receipt tenant sesuai; GET tidak mengubah status baca. |
| `POST /sekolah/:sekolah_uuid/notifications/:id/read` | Mark-read atomik/idempotent; respons readAt dan unreadCount terbaru dari transaksi/snapshot yang konsisten. |

Route :id menggunakan ID broadcast yang memiliki receipt sekolah; gunakan kontrak tersebut konsisten pada client/tes. Static unread-count/school-options didefinisikan sebelum route :id bila berbagi controller.

Pagination default 10/maksimum 100, pencarian maksimum 140 karakter, title/body divalidasi, duplicate target dinormalisasi, ID invalid ditolak. SELECTED tanpa target ditolak; mode ALL tidak menerima daftar target terselubung. Selected target yang hilang/sedang dihapus menyebabkan error yang jelas tanpa pengiriman sebagian diam-diam.

Gunakan envelope TransformInterceptor yang sudah ada; periksa agar client tidak salah membaca data berlapis. Balas 401 sesi invalid, 403 role tidak berhak, 404 pesan tenant lain/tidak ada, 400 input invalid, 409 idempotency conflict/target berubah jika relevan.

## 8. Delivery, idempotency, dan refresh

### Pengiriman manual

1. Validasi actor dan input, canonicalize mode/target untuk hash idempotency.
2. Dalam transaksi, tentukan snapshot sekolah eligible; SELECTED harus cocok seluruhnya, ALL_AT_SEND memakai seluruh sekolah eligible saat itu.
3. Koordinasikan dengan penghapusan sekolah menggunakan mekanisme lock tenant existing. Bila mengambil banyak lock, urutkan sekolah ID agar tidak deadlock. Periksa ulang deletion state setelah lock.
4. Buat satu broadcast dan receipt memakai bulk insert, tanpa side effect email/HTTP eksternal. Jangan loop transaksi independen per sekolah lalu mengembalikan sukses penuh saat sebagian gagal.
5. Simpan audit pengiriman yang aman, minimal actor/id broadcast/jumlah target/mode; jangan menyalin seluruh isi pesan ke log mentah.
6. Unique constraint menangani retry/race. Key sama/payload sama mengembalikan hasil existing; key sama/payload berbeda 409.
7. ALL_AT_SEND tanpa sekolah eligible ditolak dengan pesan jelas, bukan sukses pesan terkirim ke nol penerima.

Untuk skala awal gunakan transaksi+bulk insert existing; jangan membuat queue/scheduler generik sebelum ada bukti volume melebihi batas aman. Ukur dengan jumlah sekolah representatif pada staging. Jika bulk seluruh sekolah tidak dapat selesai dalam batas transaksi wajar, laporkan bukti dan revisi desain delivery/status sebelum rilis, bukan membiarkan timeout parsial.

### Pesan otomatis — setelah pemicu final dipastikan

Untuk payment-confirmed yang diusulkan, helper domain menerima Prisma.TransactionClient dan menulis broadcast SYSTEM + satu receipt sekolah dalam transaksi confirm pembayaran yang sama. Event key berbasis payment ID mencegah duplikasi. Confirm ulang yang sudah sukses tidak mengirim lagi. Transaksi rollback tidak menghasilkan pesan sukses palsu.

Teks menjelaskan nomor transaksi, nominal aman, dan periode yang sudah berhasil diperbarui. Jangan memasukkan fee broker karena penerimanya sekolah. Tidak mengirim notifikasi retrospektif untuk semua payment confirmed lama pada startup.

Tidak perlu outbox untuk delivery inbox yang berada di database sama. Jika kelak ditambah kanal eksternal, desain side effect dan retry harus dipisahkan; bukan bagian issue ini.

### Refresh bell

- Gunakan polling unread-count setiap 30 detik pada tab browser terlihat dan sesi admin sekolah valid; tidak perlu WebSocket.
- Refresh segera saat mount, kembali focus/visible, membuka bell, dan sesudah mark-read.
- Hentikan timer/listener/request aktif saat unmount, logout, role/tenant berganti; jangan polling untuk role pegawai/null.
- Hanya satu sumber state notifikasi aktif per header; jangan membuat timer pada setiap item/modal.
- Gunakan request generation/abort dan cegah request bertumpuk. Respons sekolah lama tidak boleh menimpa sekolah baru.
- Jika permintaan count lama selesai setelah mark-read, abaikan respons lama atau refresh ulang dengan generation terbaru agar badge tidak muncul kembali akibat race lokal.
- Offline/server error tidak menghapus count menjadi nol seolah semua dibaca. Tampilkan kondisi gagal yang wajar dan retry tanpa loop rapat.
- Dua perangkat akan konsisten paling lambat refresh berikutnya; ini bukan delivery realtime seketika. Nyatakan batas 30 detik pada bukti verifikasi, jangan menjanjikan push instan.

## 9. Langkah implementasi berurutan

### Langkah 1 — Baseline dan keputusan produk

1. Baca AGENTS.md yang berlaku, git status --short, dan lindungi pekerjaan pengguna.
2. Baca file pada bagian 3, guard sekolah/platform, response envelope, pola service, dan tes header/modal yang ada.
3. Catat final penempatan Informasi serta event otomatis yang disetujui. Pengingat expiry tetap di luar implementasi sampai aturan waktunya ditetapkan.
4. Periksa pemilik identitas sekolah pada top navigation agar bell benar-benar di samping nama akun sekolah tanpa mengubah header platform/pegawai.
5. Telusuri subscription guard/deletion dan mekanisme lifecycle sekolah sebelum menetapkan endpoint inbox.

Output: scope fitur final dan daftar file nyata; tidak menganggap planning lain sudah diimplementasikan.

### Langkah 2 — Schema dan modul pesan

1. Tambah model bagian 5 dengan unique/FK/index dan migrasi additive.
2. Uji migrate pada DB kosong serta DB dengan sekolah/akun/transaksi lama. Tidak mengubah tabel pengumuman/pegawai atau membuat pesan contoh produksi.
3. Buat pemilik domain pesan di common/broadcasts atau lokasi setara yang dapat diakses pengirim platform dan inbox sekolah tanpa ketergantungan melingkar.
4. Pisahkan controller platform dan sekolah, reuse service domain/Prisma; jangan frontend memanggil service platform memakai cookie sekolah.
5. Integrasikan FK SetNull/receipt snapshot pada deletion dan buktikan job penghapusan sekolah tetap bekerja tanpa membuka pesan orphan ke sekolah lain.

Output: storage/domain terarah dengan isolasi tenant dan lifecycle aman.

### Langkah 3 — API pengirim dan inbox

1. Implementasi DTO, policy actor, create/list/detail/recipients, target snapshot, idempotency, dan audit.
2. Implementasi admin-school-only guard pada semua route inbox, scope dari req.user, UUID route check, serta 404 tenant lain.
3. Implementasi unread-count dan mark-read atomik: update hanya receipt sekolah ini yang read_at masih null, lalu baca state terbaru. Concurrent duplicate read tetap satu read_at.
4. List/detail mengembalikan body/metadata aman; render content sebagai plain text.
5. Tambah tes HTTP dengan guard nyata untuk pegawai, tenant lain, serta platform token yang salah kanal sebelum membangun UI.

Output: pengiriman/inbox benar dari API, bukan hanya visibilitas tombol.

### Langkah 4 — Navigasi dan halaman Broadcast

1. Tambah submenu informasi di menu Pengaturan existing dan tab broadcast memakai lookup path/nama yang tidak ambigu. Seed idempotent, ID existing tidak berubah.
2. Mapping broadcast ke `Frontend/src/modules/Administrator/Broadcast/Broadcast.vue` dan tambah service `Frontend/src/service/administrator/broadcasts.ts`.
3. Halaman memakai BaseTable untuk list dan pagination API; form tambah/detail memakai `import BaseModal from '@/components/Modal/Form.vue'`.
4. Form.vue sudah memiliki form/footer/Teleport; jangan membuat nested form atau overlay kedua.
5. Tampilkan target selected/all secara jelas, preview jumlah target, loading/error/empty/retry. Jangan default ke semua sekolah.
6. Setelah submit sukses tutup/reset dan refresh list; error mempertahankan input dan requestKey agar retry tidak menggandakan pesan.
7. Detail recipients paginated, read count berasal dari server. Platform view tidak memanggil endpoint read milik sekolah.
8. Update expected seed/navigation tests tanpa membuat ulang Konfigurasi/role_permission.

Output: pusat riwayat pesan manual/sistem yang dapat dipakai administrator berizin.

### Langkah 5 — Bell dan inbox administrator sekolah

1. Extend DropdownNotification.vue existing, hapus seluruh notifikasi demo dan dot statis.
2. Pasang sebagai sibling sebelum trigger DropdownUser pada area identitas kanan HeaderArea, hanya untuk authStore.user.role === 'admin'. Jika role belum tersedia, jangan fetch atau menampilkan data sesi sebelumnya.
3. Buat client `Frontend/src/service/sekolah/notifications.ts` memakai api_sekolah dan UUID tenant yang sah dari konteks existing.
4. Implementasikan state count/list/detail/read/error dan lifecycle polling bagian 8 dalam satu pemilik composable/store yang sesuai pola repository, tanpa framework event baru.
5. Dropdown menampilkan judul/sumber/waktu/status belum dibaca; klik membuka detail modal, baru mark-read setelah detail berhasil dimuat.
6. Hubungkan Lihat Semua ke inbox modal/panel paginated. Jangan memuat seluruh histori tanpa batas atau membuat tab baru sekolah tanpa kebutuhan.
7. Perbarui count dari hasil API, bukan decrement buta. Simpan server state; tidak memakai localStorage sebagai sumber read status.
8. Tambahkan label aria pada bell, aria-expanded/controls, fokus keyboard, Escape/click outside/focus return, aria-live untuk status yang wajar. Ukuran dropdown harus muat di viewport mobile.
9. Pertahankan tinggi header 4.3rem, event profil/logout, dan identitas sekolah. Jangan mengubah AccountDropdown global untuk menambahkan bell kepada semua jenis akun.

Output: bell fungsional dengan indikator yang sesuai unread server.

### Langkah 6 — Pesan otomatis dan verifikasi end-to-end

1. Implementasikan hanya pemicu final yang disepakati. Jika payment-confirmed dipilih, gunakan integrasi transaction/event_key bagian 8.
2. Uji confirm ulang, rollback, retry, dan sekolah tanpa sesi aktif. Pesan tersimpan meskipun admin sekolah belum login.
3. Uji alur manual satu/beberapa/semua sekolah → admin sekolah login → badge → detail → read → badge hilang jika count nol.
4. Uji dua sekolah dan dua perangkat untuk memastikan isolasi serta sinkronisasi read.
5. Jika event otomatis belum final, laporkan bagian tersebut belum diimplementasikan; jangan menyatakan seluruh fitur selesai hanya karena manual broadcast bekerja.

## 10. Tes dan pembuktian minimum

### Backend

- Seed baru idempotent; Informasi/Broadcast terhubung menu induk benar; navigasi lain utuh.
- MANUAL selected satu/beberapa sekolah dan ALL_AT_SEND membuat snapshot penerima tepat, tanpa duplicate receipt.
- Sekolah baru setelah broadcast semua tidak menerima pesan lama; sekolah deletion pending tidak menjadi target.
- Retry same key/same payload tidak menggandakan broadcast; same key/different payload 409; race concurrent diuji pada DB terisolasi.
- Kegagalan create receipt me-rollback broadcast; tidak ada pengiriman sebagian yang dilaporkan sukses.
- Role pegawai/null/sesi platform salah kanal ditolak pada inbox; UUID route tenant lain dan read tenant lain tidak membocorkan pesan.
- GET detail/list tidak mengubah read_at; mark-read idempotent dan read_at pertama tetap pada request bersamaan.
- Unread count meliputi seluruh inbox, bukan satu page; count tidak negatif dan detail sudah dibaca tetap tersedia.
- Deletion sekolah memutus relasi penerima secara aman, snapshot histori platform tetap, sekolah lain tidak terpengaruh.
- SYSTEM event yang dipilih hanya menghasilkan satu pesan per sumber; rollback dan legacy confirmed tidak mengirim pesan palsu/retrospektif.
- Validasi title/body/target, parameter page/search, dan XSS plain text; metadata rahasia tidak masuk respons/log.

### Frontend

- Broadcast memakai BaseTable/Form.vue asli untuk menguji submit/pagination/modal; mock service, bukan semua komponen dasar.
- Target ALL harus eksplisit; selected kosong ditolak; error submit mempertahankan input; retry memakai key sama.
- Bell tidak ada dan tidak mengirim request untuk pegawai/null; tampil untuk admin sekolah.
- unread 0 tidak ada badge; unread > 0 ada badge; membuka dropdown tidak mark-read; detail sukses + read sukses memperbarui count.
- Read gagal mempertahankan badge dan dapat diulang; respons count lama tidak membalikkan read lokal yang sudah berhasil.
- Count tetap benar saat list hanya satu page dan ketika pesan baru masuk saat pesan lain sedang dibaca.
- Fake timer membuktikan polling 30 detik, pause saat hidden, refresh focus, serta cleanup unmount/logout/tenant change; tidak memakai sleep panjang dalam tes.
- Header/profil/logout/menu pegawai/platform tetap berfungsi; mobile keyboard/fokus/dropdown dapat digunakan.

### Browser

Periksa akun platform, admin sekolah A/B, dan pegawai sekolah A dengan data uji. Ambil bukti badge sebelum/sesudah baca, tidak ada badge untuk nol unread, pesan pribadi A tidak terlihat di B, dan bell tidak terlihat untuk pegawai. Periksa light/dark serta viewport sekitar 390 px dan 1280 px.

Jika akses browser/DB belum tersedia, tulis keterbatasannya. Build/unit test bukan bukti delivery di browser.

## 11. Perintah verifikasi

Gunakan konfigurasi runner repository. Nama folder tes baru mengikuti pemilik akhir; sesuaikan path secara jujur dan pastikan runner menemukan tes.

Di `D:\PROJECT\Selanga\Backend`:

```powershell
npx.cmd prisma validate
npx.cmd prisma generate
npm.cmd run test -- --runInBand --testPathPatterns="broadcasts|notifications|administrator/subscription-payments|school-deletion"
npx.cmd jest --config test/jest-seeds.json --runInBand
npm.cmd run build
```

Tes migration/transaction/concurrency/tenant isolation memerlukan PostgreSQL pengujian disposable dan konfigurasi integration yang benar-benar diperiksa. Jangan menjalankan tes destruktif terhadap DATABASE_URL produksi. Catat runner serta nama variabel konfigurasi tanpa menyalin nilainya.

Di `D:\PROJECT\Selanga\Frontend`:

```powershell
npm.cmd run test -- src/modules/Administrator/Broadcast src/views/sekolah/components/widgets/Header src/components/Modal/__tests__ src/components/Table/__tests__
npm.cmd run type-check
npm.cmd run build
```

Catat exit code, jumlah tes, hasil build, dan kegagalan baseline/lingkungan secara spesifik. Jangan formatter/lint autofix seluruh repository atau menghapus tes gagal untuk meluluskan issue.

## 12. Rilis, rollback, dan acceptance criteria

Rilis: migrasi additive diuji lebih dahulu, backend inbox/guard siap sebelum bell ditampilkan, lalu frontend serta navigasi disinkronkan melalui prosedur rilis existing. Pelajari script sync aktual; jangan mengasumsikan flag dry-run tersedia. Tidak menjalankan full seed produksi yang juga mengisi data contoh.

Pesan sungguhan hanya dikirim dalam sesi implementasi/uji yang memang diotorisasi untuk itu. Pengujian default memakai DB/staging dengan target uji, bukan broadcast seluruh sekolah produksi.

Rollback frontend boleh menyembunyikan fitur, tetapi tidak menghapus pesan/receipt/read_at yang sudah sah. Jangan mengembalikan backend ke versi yang melewati pembatasan role/tenant pada route yang masih terbuka. Migrasi balik/drop tabel bukan rollback otomatis; preserve data pesan dan audit.

- [ ] Lokasi Informasi dan pemicu pesan otomatis final tercatat; usulan belum final tidak diklaim sebagai fitur selesai.
- [ ] Submenu Informasi/tab Broadcast ada satu kali dengan navigasi lain tetap utuh.
- [ ] Broadcast list dan form memakai BaseTable/modal dasar bersama.
- [ ] Pesan manual satu/beberapa/semua sekolah memakai target snapshot dan idempotency.
- [ ] Pesan otomatis yang disepakati terintegrasi atomik dan tidak dikirim ganda.
- [ ] Hanya administrator sekolah menerima/membaca pesan; pegawai dan tenant lain ditolak oleh API.
- [ ] Bell berada di samping identitas sekolah, responsif, dan tidak tampil bagi role lain.
- [ ] Badge mencerminkan total belum dibaca; dropdown tidak mark-all; membaca satu pesan hanya mengubah receipt tersebut.
- [ ] Status baca tersimpan server dan konsisten antarperangkat setelah refresh/polling.
- [ ] Data demo hilang; loading/empty/error/retry tidak menampilkan status palsu.
- [ ] Tenant deletion, XSS, stale response, concurrent read/send, serta cleanup timer/request telah dibuktikan.
- [ ] Tes, type-check, build, migration/integration, dan browser tercatat atau kendalanya dinyatakan jelas.

Laporan akhir menyebut file/schema/API yang berubah, aturan role dan target penerima, event otomatis yang benar-benar aktif, batas polling 30 detik, hasil tes/browser, status rilis, serta hal yang belum terverifikasi. Jangan menyebut inbox aman hanya karena bell disembunyikan di frontend.
