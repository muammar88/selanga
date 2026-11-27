# Planning issue — Riwayat Pembayaran Langganan sekolah pada administrator Selanga

Tanggal: 27 November 2026.
Status: PLANNED — dokumen rencana, belum mengubah aplikasi/database.
Workspace: `D:\PROJECT\Selanga`.

## 1. Tujuan dan keputusan cakupan

Pengguna ingin administrator melihat daftar pembayaran langganan yang pernah dilakukan pelanggan sekolah. Fitur harus menampilkan transaksi pembayaran nyata, bukan menyimpulkan pembayaran dari perubahan tanggal langganan.

Hasil akhir yang dituju:

1. Tab Riwayat Pembayaran Langganan dapat dibuka melalui navigasi administrator existing.
2. Administrator mencatat pembayaran sekolah, memeriksa detail/bukti, dan mengonfirmasi penerimaan.
3. Konfirmasi menyimpan hasil pembayaran serta memperpanjang langganan tepat satu kali secara atomic.
4. Daftar/filter/detail dan ringkasan nominal berasal dari transaksi tersimpan yang statusnya jelas.
5. Pembayaran terkonfirmasi tidak dapat diedit, dihapus, atau dibatalkan diam-diam melalui CRUD umum.

**Asumsi default: pembayaran manual, dicatat administrator platform**, misalnya transfer atau tunai. Pengguna belum menjawab apakah sekolah membayar melalui gateway. Jangan menyebut alur manual ini sebagai keputusan eksplisit pengguna. Jika gateway dipilih, revisi kontrak sebelum implementasi; jangan menambahkan payment gateway/webhook/billing otomatis sekarang.

Keputusan bisnis material yang harus dipastikan sebelum jalur produksi diaktifkan:

- Pembayaran manual atau gateway.
- Aturan periode jika sekolah sudah kedaluwarsa: rekomendasi dimulai dari saat konfirmasi, bukan menambah masa dari tanggal lampau. Ini mengubah perilaku perpanjangan existing dan tidak boleh diterapkan diam-diam.
- Harga tidak ditetapkan dokumen ini. Rekomendasi tahap awal adalah nominal aktual yang dimasukkan administrator, bukan tarif otomatis/paket harga rekaan.
- Zona tanggal transaksi direkomendasikan mengikuti zona platform yang disepakati, fallback rancangan Asia/Jakarta. Jangan memakai zona OS/browser tanpa label.

Kode persiapan, migrasi additive, dan tes dapat direncanakan menggunakan kontrak rekomendasi. Aktivasi produksi yang mengubah hak langganan harus mengikuti keputusan bisnis final. Permintaan sesi penyusunan hanya membuat dokumen, bukan langsung mengimplementasikan atau deploy.

## 2. Temuan kode yang harus dibaca ulang

Semua path relatif terhadap workspace.

| File/area | Kondisi aktual saat perencanaan | Implikasi |
| --- | --- | --- |
| `Backend/seeds/tabAdmin.seed.ts` | Sudah ada nama Riwayat Pembayaran Langganan, path `riwayat_pembayaran_langganan`. | Reuse, jangan membuat tab duplikat. |
| `Backend/seeds/subMenuAdmin.seed.ts` | Manajemen Keuangan → Pembayaran mempunyai tab_paths `riwayat_pembayaran_langganan` dan `daftar_broker`. | Pertahankan hubungan dan tab lain; tidak perlu submenu baru. |
| `Frontend/src/views/administrator/components/registry/tabComponents.ts` | Belum memetakan path riwayat pembayaran pada pemeriksaan awal. | Tambahkan mapping ke halaman nyata. |
| `Frontend/src/modules/Administrator/pages/` | Belum ada halaman RiwayatPembayaranLangganan pada pemeriksaan awal. | Buat pemilik fitur di folder modul administrator yang sesuai. |
| `Backend/prisma/schema.prisma`, model Sekolah | Baru menyimpan tanggal subscription_start_at/end_at, bukan ledger pembayaran. | Tambahkan model transaksi eksplisit. |
| Model SppPayment dan modul pembayaran SPP | Pembayaran siswa kepada sekolah, bukan langganan sekolah kepada Selanga. | Jangan memakai tabel/service SPP untuk bisnis ini. |
| `Backend/src/administrator/sekolah/sekolah.service.ts` | Create memberi masa awal; update menambah bulan dari end lama dan menimpa start menjadi end lama. Belum mencatat nominal/metode pembayaran. | Tidak boleh dianggap sebagai bukti uang diterima; perlu konsolidasi jalur perubahan langganan. |
| `Backend/src/administrator/sekolah/dto/create-sekolah.dto.ts` dan `update-sekolah.dto.ts` | Memiliki waktu_berlangganan; DTO update juga mendeklarasikan start/end. | Audit validation pipe dan semua jalur tulis; jangan membiarkan bypass konfirmasi lewat update sekolah umum. |
| `Frontend/src/modules/Administrator/Daftar_sekolah/Daftar_sekolah.vue` | Tombol Perpanjang ada, handleRenewSubscription masih kosong. | Integrasikan dengan alur pencatatan pembayaran yang sama, bukan membuat jalur perpanjangan berbayar kedua. |
| `Frontend/src/modules/Administrator/Daftar_sekolah/components/SekolahFormModal.vue` | Form sekolah dapat mengirim durasi langganan. | Pisahkan penyesuaian nonpembayaran dari transaksi berbayar secara jelas. |
| `Backend/src/administrator/common/guards/jwt-auth.guard.ts` dan `strategies/jwt.strategy.ts` | Guard platform memakai jwt-admin; identitas aktual berisi id/username/fullname. | Gunakan identitas server, tidak menerima admin pencatat/pengonfirmasi dari body. |
| `Frontend/src/service/api_administrator.ts`, service sekolah | Client auth/response envelope existing. | Reuse instance HTTP; jangan membuat client yang melewati auth. |
| `Backend/src/common/security/` dan modul private file existing | Ada pola pengamanan file privat pada fitur lain. | Pelajari dan reuse helper yang cocok; jangan memakai static public untuk bukti transfer. |
| Planning System Log dan Ringkasan pada folder ini | Belum dianggap implementasi selesai. | Integrasi audit/ringkasan mengikuti kondisi kode aktual, jangan membuat dependency ke fitur yang baru direncanakan. |

## 3. Navigasi dan susunan tampilan

```text
Manajemen Keuangan
└── Pembayaran
    ├── Riwayat Pembayaran Langganan   [tab existing yang dilengkapi]
    └── Daftar Broker                 [tetap, di luar issue ini]
```

Halaman yang direkomendasikan:

```text
Riwayat Pembayaran Langganan                   [Catat Pembayaran]
Ringkasan pembayaran diterima bulan berjalan — periode/zona jelas
[Total diterima] [Jumlah transaksi] [Sekolah membayar]

[Sekolah] [Tanggal pembayaran] [Metode] [Status] [Pencarian]
[Terapkan] [Reset] [Muat Ulang]

No transaksi | Sekolah | Dibayar pada | Durasi | Nominal | Metode | Status | Detail
Pagination
```

- Nama/status/label berbahasa Indonesia. Format uang id-ID, mata uang IDR tetap tahap awal.
- Kartu bulanan menghitung seluruh transaksi CONFIRMED pada bulan berjalan berdasarkan paid_at, bukan jumlah baris halaman/filter.
- Kartu tidak berubah makna saat tabel difilter. Tampilkan label “Bulan berjalan” dan periode agar tidak disalahartikan sebagai total hasil filter.
- Tabel memiliki loading, kosong, error/retry dan scroll horizontal terbatas pada tabel.
- Detail menampilkan nomor transaksi, sekolah, nominal, durasi, paid_at, metode/referensi, catatan, bukti privat, pencatat/pengonfirmasi, recorded_at/confirmed_at, serta periode/langganan sebelum-sesudah.
- Jangan menyebut nomor internal sebagai nomor invoice pajak atau kuitansi resmi tanpa kebutuhan tersendiri.
- Tidak menampilkan angka contoh atau status lunas pada transaksi yang baru dicatat.

## 4. Model domain dan state machine

### Pembayaran

Model baru yang disarankan: `SchoolSubscriptionPayment`, dengan field mengikuti konvensi repository:

- ID internal UUID dan nomor transaksi unik buatan server.
- sekolah_id, serta snapshot nama sekolah untuk keterbacaan riwayat.
- amount bertipe Decimal(18,0) untuk rupiah bulat; currency IDR.
- duration_months bilangan bulat positif, rekomendasi batas awal 1–120 bulan.
- paid_at: waktu pembayaran yang dilaporkan/dicatat, berbeda dari created_at/confirmed_at.
- method: BANK_TRANSFER atau CASH untuk tahap manual awal; referensi transfer/catatan opsional berbatas panjang.
- status: PENDING_CONFIRMATION, CONFIRMED, CANCELLED.
- recorded_by_admin_id dan snapshot nama, confirmed_by_admin_id/nama/time, cancelled_by_admin_id/nama/time/reason.
- request_key untuk idempotensi pencatatan, unik pada scope actor + operasi; simpan hash payload canonical agar replay dengan payload berbeda ditolak.
- Referensi bukti pembayaran privat, nullable sesuai metode/kebijakan yang disepakati.
- Metadata periode sebelum/sesudah melalui relasi ke perubahan langganan yang diterapkan saat konfirmasi.

Jumlah nominal dikirim sebagai string digit pada API untuk menghindari kehilangan presisi JSON/Number. Terima rupiah bulat >0 dan <=18 digit; tolak negatif, pecahan, notasi eksponen, NaN, separator ribuan mentah, serta angka di luar batas. Frontend memformat untuk tampilan tetapi mengirim nilai canonical. SUM database juga dikirim string, tidak di-cast ke number tanpa batas aman.

### Perubahan langganan

Karena pembayaran dan penambahan masa gratis adalah hal berbeda, gunakan satu pemilik perubahan langganan yang jelas. Model kecil `SchoolSubscriptionChange` dapat menyimpan:

- sekolah_id, jenis PAYMENT atau ADJUSTMENT, payment_id nullable dengan unique constraint, waktu, actor snapshot, alasan.
- Snapshot subscription_start/end sebelum dan sesudah, durasi, serta effective_from untuk rentang yang diberikan.
- Referensi pembayaran hanya untuk jenis PAYMENT; adjustment tidak memiliki nominal pembayaran rekaan.

Tidak perlu interface/payment provider framework. Service langganan yang sama menerima konteks transaksi Prisma agar konfirmasi pembayaran dan perubahan sekolah dapat committed/rollback bersama.

Pertahankan data sejarah pembayaran walau nama sekolah/admin berubah. Penghapusan sekolah dengan riwayat keuangan harus ditolak dengan pesan bisnis atau memakai kebijakan arsip yang sudah tersedia; jangan cascade-delete pembayaran/bukti. Snapshot nama bukan pengganti aturan FK/data retention yang aman.

### Transisi minimum

```text
Catat pembayaran → PENDING_CONFIRMATION
PENDING_CONFIRMATION → CONFIRMED  [terapkan perpanjangan tepat sekali]
PENDING_CONFIRMATION → CANCELLED [alasan wajib; tanpa perpanjangan]
```

PENDING_CONFIRMATION berarti catatan pembayaran yang menunggu pemeriksaan administrator, bukan invoice belum dibayar atau status yang membuktikan uang telah diterima.

- Data nominal/sekolah/durasi pembayaran tidak diedit setelah dibuat. Jika salah sebelum konfirmasi, batalkan dengan alasan dan buat catatan baru.
- CONFIRMED bersifat final pada cakupan awal: tidak dapat dibatalkan/diedit/dihapus melalui endpoint ini.
- CANCELLED tidak dapat dikonfirmasi ulang.
- Pengembalian dana, chargeback, reversal konfirmasi, cicilan, invoice, piutang, komisi broker, pajak, dan diskon otomatis di luar cakupan. Jangan menambahkan tombolnya tanpa rancangan tersendiri.
- Repeated confirm atas pembayaran yang sudah CONFIRMED mengembalikan hasil existing, tanpa menambah bulan lagi.

## 5. Aturan periode dan concurrency

Default rekomendasi yang perlu disahkan sebelum produksi:

1. Hitung now sekali saat konfirmasi. paid_at dapat lampau tetapi tidak otomatis menjadi awal masa langganan.
2. Jika end lama > now: effective_from = end lama. Tambahkan durasi bulan kalender dari titik itu; jangan menghilangkan masa aktif tersisa.
3. Jika end lama null atau <= now: effective_from = now. Rekomendasi ini menghindari masa perpanjangan habis untuk menutup gap lampau; jangan menerapkannya sebelum keputusan bisnis jelas.
4. Bulan adalah bulan kalender, bukan 30 hari. Gunakan aturan clamp akhir bulan yang terdokumentasi: 31 Januari +1 bulan menjadi hari terakhir Februari pada zona yang disepakati.
5. Untuk langganan yang masih aktif, pertahankan start masa berjalan existing; untuk langganan yang sudah berakhir/belum ada, start baru menjadi effective_from. Snapshot sebelum-sesudah disimpan.
6. Jangan memasukkan tanggal start/end dari body pembayaran. Backend yang menghitung.

Frontend menampilkan preview periode dari backend sebelum konfirmasi. Preview membawa versi/base subscription yang diperiksa saat confirm. Jika sekolah sudah diperpanjang oleh proses lain, return 409 dan preview terbaru; jangan diam-diam memakai preview lama untuk menentukan hak langganan.

Konfirmasi harus merupakan satu transaksi DB:

1. Resolve payment/sekolah dan identitas admin dari server.
2. Ambil lock sekolah lalu payment dengan urutan tetap di semua penulis langganan, atau pola serializable dengan retry konflik terkontrol yang setara.
3. Baca ulang status. Jika CONFIRMED, kembalikan hasil existing sebelum membuat perubahan baru; jika CANCELLED, tolak.
4. Periksa snapshot/versi preview dan input valid.
5. Buat SchoolSubscriptionChange dengan payment_id unik.
6. Update start/end sekolah dan status/confirmed metadata pembayaran.
7. Simpan audit event atomic jika pemilik audit tersedia; minimum domain change record tetap wajib berada pada transaksi yang sama.
8. Commit sekali. Jika tahap mana pun gagal, rollback semua; jangan ada pembayaran CONFIRMED tanpa perubahan periode, atau sekolah diperpanjang tanpa pembayaran CONFIRMED.

Uji dua konfirmasi payment yang sama, dua payment berbeda pada sekolah sama, dan konfirmasi bersamaan dengan adjustment. Semua penulis memakai pemilik/lock yang sama agar tidak ada lost update.

## 6. Kontrak API usulan

Prefix mengikuti router aktual administrator, misalnya `/administrator/subscription-payments`. Semua route dijaga JwtAdminAuthGuard platform; token sekolah/mobile tidak boleh dipakai.

| Operasi | Tujuan |
| --- | --- |
| GET resource | List berhalaman + filter school/date/method/status/search. |
| GET resource/summary | Tiga angka bulan berjalan, timezone, batas periode, dan asOf. |
| POST resource | Catat PENDING_CONFIRMATION; wajib request key untuk replay aman. |
| GET resource/:id | Detail aman dengan data immutable dan metadata periode. |
| GET resource/:id/confirmation-preview | Hitung periode rekomendasi dan expected subscription revision. |
| POST resource/:id/confirm | Konfirmasi atomic dengan expected revision. |
| POST resource/:id/cancel | Batalkan pending dengan alasan wajib. |
| POST resource/:id/proof | Upload bukti ke pending payment, dengan pembatasan perubahan/concurrency. |
| GET resource/:id/proof | Baca bukti lewat endpoint terautentikasi, bukan URL public. |

Tidak menyediakan generic PATCH/DELETE payment. Nomor transaksi server unik dari UUID/sequence yang aman; jangan memakai count+1. Pencarian nomor/nama sekolah memakai parameterized query/Prisma.

Validasi list: page >=1, limit 1–100, enum dikenal, school ID valid, tanggal valid, start <= end. Rentang tanggal tabel mengacu paid_at dan zona berlabel, batas akhir eksklusif. Urutan stabil paid_at desc lalu id desc.

Status 409 untuk transisi tidak sah/preview stale/key replay berbeda. Auth gagal, not found, atau validasi tidak boleh dibungkus menjadi generic 500 oleh catch service. Respons tidak mengekspos password sekolah/admin, secret JWT, absolute path bukti, atau stack trace.

## 7. Langkah implementasi rinci

### Langkah 1 — Audit awal, kontrak bisnis, dan jalur perubahan langganan

1. Baca AGENTS.md/instruksi ancestor/folder yang berlaku bila tersedia.
2. Jalankan git status --short; jangan menimpa pekerjaan lain.
3. Baca file bagian 2, pola transaksi Prisma, response envelope, guard admin, error filter, dan penyimpanan privat existing.
4. Cari semua penulisan subscription_start_at/end_at, termasuk create/update sekolah, meta, seed, script, dan endpoint lain. Catat siapa pemiliknya.
5. Tetapkan inventory: pembayaran manual, pemberian masa awal, adjustment gratis/koreksi, serta import historis bila ada.
6. Catat keputusan bisnis terbuka bagian 1 dan 5. Persiapan tidak boleh menghasilkan perubahan hak produksi berdasarkan asumsi yang belum disepakati.

Output: daftar jalur tulis, aturan periode final untuk implementasi, dan file yang perlu diubah.

### Langkah 2 — Schema dan migrasi additive

1. Tambahkan model payment dan subscription change sesuai bagian 4 dengan FK, timestamp, enum, dan amount Decimal(18,0).
2. Tambahkan unique payment number/request key/payment_id pada domain change; tambahkan check amount >0, duration sesuai batas, dan constraint state yang dapat ditegakkan DB.
3. Tambahkan index untuk status/paid_at, sekolah/paid_at, dan metode bila query membutuhkannya.
4. Pastikan deletion policy tidak menghapus pembayaran saat sekolah/admin dihapus; gunakan Restrict atau strategi snapshot + SetNull untuk identitas admin bila cocok dengan kebijakan existing.
5. Buat migrasi additive. Jangan mengisi payment dari tanggal subscription lama atau log seed.
6. Uji migration pada DB uji berisi sekolah dengan langganan aktif, expired, null, serta data lama; generate Prisma client.

Output: transaksi baru dapat disimpan tanpa mengubah riwayat lama atau masa langganan existing.

### Langkah 3 — Pemilik perubahan langganan yang sama

1. Buat service kecil yang memiliki perhitungan kalender, lock, dan update subscription; bisa menerima transaction client.
2. Jalur konfirmasi pembayaran memakai service ini dengan referensi payment unik.
3. Pindahkan penambahan masa nonpembayaran yang tetap diperlukan ke operasi ADJUSTMENT dengan alasan wajib dan actor server.
4. Jangan otomatis membuat payment ketika admin mengedit sekolah atau memberi masa awal. Catat perubahan nonfinansial sebagai adjustment/masa awal yang jujur.
5. Audit DTO/update sekolah agar tidak dapat menulis tanggal akhir langsung dan melewati pemilik ini. Jangan sekadar menghapus field dari UI sementara backend masih menerima bypass.
6. Jika waktu_berlangganan tetap diterima untuk kompatibilitas, ia harus dirutekan sebagai adjustment eksplisit dengan alasan yang benar. Jangan mengubah pembayaran menjadi bonus secara diam-diam; beri pesan/kontrak yang jelas kepada pemanggil.
7. Pertahankan fungsi edit profil/logo sekolah; pemisahan billing tidak boleh merusak CRUD nonlangganan.

Output: semua perubahan periode memakai aturan/concurrency yang sama, tanpa memalsukan pembayaran.

### Langkah 4 — Pencatatan dan konfirmasi pembayaran

1. DTO menerima school ID, amount canonical, durasi, paid_at ISO dengan offset, metode/referensi/catatan terbatas, dan request key.
2. Tolak tanggal pembayaran di masa depan untuk alur penerimaan manual ini, gunakan waktu server untuk recorded_at, serta tetap izinkan pencatatan lampau yang sah.
3. Ambil sekolah/actor dari sumber server; simpan snapshot nonrahasia.
4. Replay request key+payload sama mengembalikan catatan yang sama; beda payload ditolak. Key tetap digunakan saat retry request ambigu karena network putus.
5. Preview konfirmasi dan confirm mengikuti bagian 5, dengan conditional status check serta lock/transaction.
6. Batalkan hanya pending dengan alasan dan audit. Confirm versus cancel bersamaan harus menghasilkan tepat satu transisi terminal.
7. Pada error transaksi, jangan mengirim respons sukses atau memperpanjang di luar transaksi. Gunakan rollback dan error bisnis yang dapat ditindaklanjuti.

Output: satu pembayaran hanya dapat menerapkan satu perpanjangan, aman dari klik ganda dan request paralel.

### Langkah 5 — Bukti pembayaran privat

1. Gunakan pola private storage yang sesuai dari repository, dengan root terpisah dari static /public.
2. Batas awal bukti: satu file JPEG/PNG/WebP atau PDF, maksimum 5 MB. Validasi MIME/content, bukan ekstensi saja; tolak SVG/HTML/executable.
3. Gambar diproses aman memakai sharp existing dengan batas dimensi/decompression; PDF diunduh sebagai attachment, jangan render HTML/active content dari upload.
4. Nama/path dibuat server dari UUID, verifikasi containment. Jangan menerima URL/path bukti bebas dari browser.
5. Upload hanya ke pending payment. Setelah confirmed/cancelled, bukti immutable pada tahap awal. Penggantian pending harus memakai revision/lock agar tidak bertabrakan dengan confirm.
6. Penulisan file memakai staging dan rekam metadata DB; kegagalan tidak meninggalkan referensi file palsu. Bersihkan orphan secara terarah, jangan menghapus bukti attached atau confirmed.
7. GET bukti memeriksa token platform dan relasi payment; pakai attachment, nosniff, nama aman, dan streaming. Jangan membocorkan absolute path atau menambahkan folder ke ServeStatic.
8. Backup bukti mengikuti backup transaksi; rollback tidak menghapus dokumen keuangan.

Output: bukti dapat dilihat administrator yang berwenang tanpa menjadi file public.

### Langkah 6 — List, detail, dan ringkasan

1. Gunakan select DTO eksplisit dan filter tervalidasi; jangan mengirim record sekolah/admin lengkap.
2. List/count memakai filter sama; pagination stabil. Search nomor transaksi/nama snapshot sekolah sesuai kebutuhan.
3. Detail mengembalikan data pencatat/pengonfirmasi dan snapshot perubahan periode; tampilkan null secara jujur untuk pending/cancelled.
4. Summary memakai confirmed saja, rentang paid_at bulan kalender zona platform, dan asOf server. SUM amount sebagai string, count transaksi, count distinct sekolah.
5. Pembayaran dicatat bulan ini tetapi paid_at bulan lalu masuk ringkasan bulan lalu, bukan bulan ini. Keterangan UI harus menyebut basis tanggal pembayaran.
6. Nominal cancelled/pending tidak masuk total diterima. Tidak menyebut total sebagai pendapatan akuntansi formal karena belum mencakup pajak/refund/recognition.
7. Tidak menghitung summary dari page list atau dari masa berlangganan sekolah.

Output: daftar pembayaran dan angka ringkasan benar secara status, periode, presisi, dan sekolah.

### Langkah 7 — Registry dan halaman frontend

1. Buat folder fitur administrator RiwayatPembayaranLangganan dengan halaman, modal pencatatan, detail, dan service sesuai pola proyek. Hindari generic payment framework.
2. Tambahkan mapping riwayat_pembayaran_langganan ke komponen baru pada registry.
3. Reuse seed tab/submenu existing; verifikasi hubungan lewat response navigasi. Jangan membuat menu/submenu baru atau menghapus tab Daftar Broker.
4. Tambahkan tipe payment/status/summary/preview dan client api_administrator. Periksa unwrapping envelope agar tidak salah membaca response.
5. Kartu bulanan, filter, tabel, pagination, status teks/warna, serta detail mengikuti bagian 3.
6. Gunakan request sequence/abort supaya filter/sekolah/tab yang berubah tidak menerima response lama. Cleanup request saat unmount.
7. Render catatan/nama/reference sebagai teks tanpa v-html. Error terpisah dari kosong; tampilkan retry dan waktu refresh dengan jujur.

Output: tab existing membuka fitur nyata, daftar berfungsi, dan data tidak tercampur antarfilter.

### Langkah 8 — Form catat, review konfirmasi, dan integrasi perpanjangan

1. Form pencatatan memilih sekolah, nominal, durasi, paid_at, metode, referensi, catatan, dan bukti bila digunakan. Tidak meminta admin actor atau tanggal akhir baru.
2. Label “Catat Pembayaran” membuat PENDING_CONFIRMATION; jangan menulis “Berhasil dibayar” sebelum diverifikasi.
3. Detail pending menyediakan Konfirmasi Penerimaan dan Batalkan dengan alasan. Preview menampilkan periode sebelum/sesudah, nominal, serta sekolah yang akan diperpanjang.
4. Confirm adalah aksi eksplisit; disable double submit tetapi backend tetap idempotent. Saat timeout, cek detail/request replay sebelum menyuruh pengguna membuat pembayaran lagi.
5. Preview stale menampilkan pesan dan memuat ulang preview, meminta pengguna meninjau perubahan periode sebelum mengirim confirm baru. Jangan auto-confirm setelah 409.
6. Pembayaran confirmed hanya read-only; tidak ada tombol hapus/edit nominal/batal biasa.
7. Tombol Perpanjang pada Daftar Sekolah memakai alur yang sama dengan sekolah terpilih, melalui reuse modal/komponen atau navigasi runtime yang cocok. Jangan menggandakan logika perhitungan/API transaksi.
8. Jika perpanjangan gratis diperlukan, tampilkan operasi Penyesuaian Langganan yang jelas, alasan wajib, tanpa nominal pembayaran. Tidak perlu menyisipkan adjustment ke tabel pembayaran.
9. Tidak menganggap sekolah lama pernah membayar; empty state menjelaskan belum ada transaksi yang dicatat.

Output: administrator memahami perbedaan pencatatan, konfirmasi pembayaran, dan penyesuaian nonpembayaran.

### Langkah 9 — Audit, akses, dan kompatibilitas

1. Semua endpoint termasuk summary/detail/proof/preview memakai guard platform. Uji token sekolah/mobile ditolak.
2. Audit actor dari strategi jwt-admin aktual, bukan role fiktif dalam fixture. Hak pencatatan/konfirmasi mengikuti akun platform existing; pemisahan petugas dua orang bukan requirement tahap ini.
3. Jika System Log sudah diimplementasikan, tulis event PAYMENT_RECORDED/CONFIRMED/CANCELLED dan SUBSCRIPTION_ADJUSTED melalui pemilik audit yang sama tanpa duplikasi interceptor.
4. Jika audit bersama belum ada, domain subscription change tetap durable. Jangan menjadikan fitur keuangan bergantung pada halaman log placeholder.
5. Periksa cookie auth/CSRF dan proteksi mutasi yang berlaku di aplikasi; jangan memperkenalkan jalur baru yang melewati kebijakan existing.
6. Pastikan Ringkasan sekolah/administrator tetap membaca tanggal terbaru dan tidak salah karena start kembali ditimpa oleh renewal. Jika aturan start diperbaiki, perbarui tes/keterangan Ringkasan yang memang terdampak.
7. Catat transaksi aktif/pending jika sekolah ingin dihapus; tampilkan error bisnis, bukan foreign key exception mentah.

Output: akses aman, riwayat terlindungi, dan fitur yang sudah ada tetap konsisten.

### Langkah 10 — Migrasi operasional, riwayat lama, dan rilis

1. Jangan backfill pembayaran dari subscription_start/end, log audit, atau nominal rekaan.
2. Jika ada data transaksi resmi lama di spreadsheet/sumber lain, import adalah pekerjaan tersendiri dengan deduplikasi dan keputusan eksplisit apakah subscription sudah pernah diterapkan. Import tidak otomatis memperpanjang ulang.
3. Siapkan migration additive dan deploy API/registry/UI sesuai urutan repository; jangan menjalankan full seed akun/data demo di produksi.
4. Karena tab sudah ada, sinkronisasi navigasi hanya diperlukan bila database target belum memiliki record tersebut. Gunakan sync navigasi terarah yang existing, bukan full prisma seed.
5. Dokumentasikan nominal/metode/status final, aturan periode, timezone, readiness keputusan bisnis, backup bukti/transaksi, serta runbook error/retry.
6. Sebelum produksi, pastikan pilihan pada bagian 1/5 disetujui berdasarkan konteks sesi saat implementasi. Jangan mengubah billing pelanggan secara diam-diam untuk menyelesaikan tugas teknis.

Output: fitur siap ditinjau tanpa memalsukan riwayat atau menerapkan ulang masa langganan.

## 8. Rencana pengujian minimum

### Domain dan database nyata

- Amount positif rupiah bulat, batas Decimal, serialisasi string, penolakan pecahan/negatif/eksponen/overflow, dan SUM tetap tepat.
- Durasi integer/batas valid, sekolah valid, paid_at tidak di masa depan, actor dari server.
- Create replay key sama/payload sama menghasilkan satu transaksi; payload berbeda ditolak.
- Confirm pertama menghasilkan payment CONFIRMED + satu change + tanggal sekolah berubah. Confirm ulang tidak mengubah tanggal.
- Dua confirm payment sama bersamaan: satu perubahan. Dua payment berbeda pada sekolah sama: kedua periode tersusun tanpa lost update.
- Confirm vs cancel bersamaan: hanya satu transisi terminal. Cancelled tidak dapat dikonfirmasi; confirmed tidak bisa dibatalkan/diedit/dihapus.
- Confirm vs adjustment/legacy update serentak memakai lock yang sama. Tidak ada bypass lewat DTO update/meta sekolah.
- Fault injection setelah perubahan sekolah sebelum update payment menyebabkan rollback semua; fault setelah commit/retry tidak memperpanjang ulang.
- Preview stale setelah sekolah berubah ditolak 409. Replay confirmed tetap mengembalikan hasil existing, bukan gagal karena preview lama lalu mencoba perpanjangan lagi.
- Sekolah aktif/expired/null, tanggal akhir tepat now, 31 Januari +1 bulan, tahun kabisat, timezone tengah malam, dan bulan kalender lintas tahun.
- Awal masa berlangganan yang masih aktif tidak tertimpa menjadi masa depan.
- Migration mempertahankan sekolah/langganan lama dan tidak membuat payment fiktif. FK deletion/unique constraints dibuktikan lewat PostgreSQL, bukan mock saja.

### API, file, dan laporan

- Token platform valid diterima; tanpa login/token sekolah/mobile ditolak pada seluruh route, termasuk proof/summary/preview.
- Semua transisi/status/filter/limit invalid menghasilkan error yang benar, bukan 500 generik.
- List/count konsisten, sort stabil, search aman, summary hanya confirmed dan count distinct sekolah.
- paid_at bulan lalu dicatat sekarang tidak masuk summary bulan ini; batas awal bulan berikutnya eksklusif.
- Response tidak membawa credential, absolute path, atau data sekolah tidak diperlukan.
- Proof terlalu besar, ekstensi palsu, SVG/HTML, file rusak, path traversal ditolak. Confirm/upload bersamaan tidak mengubah bukti confirmed.
- Tidak ada akses /public ke bukti; download terautentikasi dengan header aman; cleanup tidak menghapus bukti attached.

### Frontend dan browser

- Menu Manajemen Keuangan → Pembayaran membuka tab Riwayat existing; Daftar Broker tidak berubah.
- Form pending, review preview, confirm, cancel, detail read-only, upload, validation, error/retry, dan response stale diuji.
- Double click/retry timeout tidak membuat transaksi atau perpanjangan kedua.
- Refresh halaman mempertahankan transaksi di backend; summary tidak dihitung dari page items.
- Status pending tidak disebut lunas; data kosong tidak menampilkan nol palsu setelah error.
- Aksi Perpanjang dari Daftar Sekolah memakai sekolah tujuan yang benar dan jalur backend yang sama.
- Desktop/mobile, mode terang/gelap, keyboard/fokus/modal Escape, nama panjang, uang besar, tanggal/zona, serta tabel scroll diperiksa.

### Perintah verifikasi

Gunakan test runner repository dan path tes yang benar-benar dibuat; placeholder di bawah bukan perintah siap dijalankan mentah.

```powershell
# Dari Backend
npx.cmd prisma validate
npm.cmd run test -- --runInBand <pola-tes-pembayaran-langganan-dan-sekolah-yang-benar>
npm.cmd run build

# Dari Frontend
npm.cmd run test -- <path-tes-riwayat-form-dan-integrasi-sekolah-yang-benar>
npm.cmd run build
```

Integration test transaksi/concurrency/migrasi memakai database PostgreSQL uji terpisah. Jalankan tes terkait dan satu build final per aplikasi setelah perubahan selesai. Bukti browser dan transaksi uji boleh disimpan dalam subfolder evidence, tanpa credential/bukti bank pelanggan nyata.

Jika DB uji/browser/sesi tidak tersedia, tandai BELUM DIVERIFIKASI. Mock Prisma atau build web saja tidak membuktikan konfirmasi atomic, presisi nominal, atau keamanan file.

## 9. Kriteria selesai

- [ ] Tab Riwayat Pembayaran Langganan existing memiliki registry/halaman nyata, tanpa tab/submenu duplikat.
- [ ] Transaksi pembayaran tersimpan terpisah dari SPP dan penyesuaian langganan nonpembayaran.
- [ ] Form manual dan pilihan produksi sesuai keputusan bisnis final, bukan asumsi tersembunyi.
- [ ] Pending/confirmed/cancelled serta seluruh transisi dijaga backend.
- [ ] Confirm memperpanjang tepat sekali dalam transaksi yang sama, aman terhadap retry dan operasi paralel.
- [ ] Semua jalur perubahan tanggal memakai pemilik aturan/concurrency yang sama; tidak ada bypass lewat CRUD sekolah.
- [ ] Riwayat confirmed immutable; penghapusan sekolah tidak menghapus transaksi/bukti.
- [ ] Nominal dan SUM tepat tanpa kehilangan presisi; kartu berdasarkan paid_at + status confirmed.
- [ ] List/filter/pagination/detail dan bukti privat bekerja dengan guard administrator platform.
- [ ] Data langganan lama tidak diubah menjadi pembayaran rekaan atau diterapkan ulang.
- [ ] Tes domain/DB/concurrency/API/frontend dan bukti browser tersedia; keterbatasan dicatat jujur.
- [ ] Aturan periode, timezone, backup, dan prosedur retry/operasi terdokumentasi.

## 10. Laporan akhir dan rollback

Laporan implementasi memuat file berubah, migration, model/route final, aturan konfirmasi/periode, jalur renewal yang dikonsolidasikan, hasil tes nyata, screenshot, serta keputusan/keterbatasan produksi yang belum dipenuhi. Status DONE hanya setelah persyaratan wajib terbukti.

Rollback tidak menghapus transaksi, bukti, atau subscription change yang sudah committed. Nonaktifkan pencatatan/konfirmasi baru secara terkendali lalu kembalikan kode yang kompatibel schema additive bila perlu. Jangan mengembalikan end sekolah secara massal atau membuka kembali bypass renewal lama setelah transaksi finansial berjalan.

Jika kesalahan terjadi pada pembayaran confirmed, lakukan rekonsiliasi terarah berdasarkan catatan domain dan keputusan operator; bukan delete record lalu memperkirakan ulang tanggal. Refund/reversal membutuhkan rancangan bisnis tersendiri, bukan tombol batal biasa. Jangan reset DB atau menjalankan seed demo sebagai mekanisme pemulihan.
