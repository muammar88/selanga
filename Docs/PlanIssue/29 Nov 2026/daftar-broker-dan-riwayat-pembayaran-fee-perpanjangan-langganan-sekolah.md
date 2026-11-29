# Planning issue — Daftar Broker dan Riwayat Pembayaran Fee perpanjangan langganan sekolah

Tanggal: 29 November 2026.
Status: PLANNED — belum implementasi; keputusan terbuka tercantum pada bagian 3.
Root repository: `D:\PROJECT\Selanga`.
Area: panel Administrator Platform → Manajemen Keuangan → Pembayaran.

## 1. Permintaan dan aturan yang sudah dipastikan pengguna

1. Reuse tab **Daftar Broker** yang sudah terdaftar pada submenu Pembayaran.
2. Tambahkan tab **Riwayat Pembayaran Fee Broker** pada submenu yang sama.
3. Broker adalah orang yang berhak atas fee dari perpanjangan langganan sekolah yang terhubung dengannya.
4. Satu sekolah dapat memiliki beberapa broker. Satu transaksi perpanjangan dapat menghasilkan fee bagi beberapa broker.
5. Fee berupa nominal rupiah tetap, ditentukan di awal pada hubungan sekolah–broker, bukan persentase dan bukan satu tarif global broker.
6. Satu broker dapat mempunyai nominal fee berbeda pada sekolah yang berbeda.
7. Sekolah membayar langganan per tahun. Fee dihitung sekali untuk satu perpanjangan tahunan, bukan dikalikan 12 bulan.
8. Setiap pembayaran perpanjangan yang sah otomatis menambah hak fee broker terkait.
9. Fee hanya diberikan saat **perpanjangan**, bukan saat pendaftaran/aktivasi langganan pertama.
10. Tidak ada batas jumlah tahun atau tanggal habis hubungan broker. Selama hubungan tersebut berlaku dan sekolah melakukan perpanjangan, broker mendapat fee.
11. Broker dapat ditentukan sejak sekolah didaftarkan. Pendaftaran dan penentuan broker sendiri tidak menciptakan utang fee.
12. Harus dapat dilihat berapa fee dari setiap transaksi sekolah yang sudah dibayar dan berapa sisanya.

Pencatatan hak fee tidak sama dengan transfer uang. Otomatis bertambah berarti sistem membuat kewajiban fee; pembayaran uang kepada broker tetap dicatat terpisah oleh pengguna yang berwenang.

Dokumen ini hanya planning. Tidak ada perubahan aplikasi, migrasi, transaksi uang, seed, commit, push, maupun deploy pada sesi penyusunan rencana.

## 2. Gambaran sistem dan contoh hasil

Alur data:

```text
Broker ← Hubungan sekolah–broker + nominal fee → Sekolah
                                                    ↓
                               Pembayaran perpanjangan tahunan CONFIRMED
                                                    ↓
                               Hak fee tersimpan per transaksi per broker
                                                    ↓
                               Pembayaran fee + alokasi ke hak fee tertentu
                                                    ↓
                                    Total fee / terbayar / sisa
```

Contoh tarif:

| Sekolah | Broker | Fee per perpanjangan tahunan |
| --- | --- | ---: |
| Sekolah A | Budi | Rp100.000 |
| Sekolah A | Ani | Rp75.000 |
| Sekolah B | Budi | Rp150.000 |

Pendaftaran Sekolah A: tidak ada fee. Perpanjangan tahunan Sekolah A dikonfirmasi: tercatat hak Budi Rp100.000 dan Ani Rp75.000. Pembayaran sebagian Rp60.000 kepada Budi untuk transaksi itu menghasilkan sisa Budi Rp40.000; sisa Ani tetap Rp75.000.

Perpanjangan tahunan berikutnya membuat hak fee baru, bukan menimpa fee tahun sebelumnya. Perubahan tarif atau rekening di masa depan tidak boleh mengubah catatan transaksi lama.

## 3. Keputusan terbuka yang tidak boleh ditebak AI pelaksana

### 3.1 Perpanjangan setelah kedaluwarsa

Pertanyaan diskusi terakhir belum dijawab: apakah sekolah yang langganannya sudah kedaluwarsa kemudian membayar kembali tetap dianggap perpanjangan yang menghasilkan fee?

Usulan: ya, karena sekolah tersebut sudah melewati periode awal; kedaluwarsa hanya memengaruhi perhitungan tanggal layanan. **Ini usulan, bukan konfirmasi pengguna.** Catat jawaban final sebelum mengaktifkan accrual fee untuk kasus ini. Analisis source, schema draft, dan tes kasus lain dapat disiapkan lebih dahulu.

### 3.2 Penanda periode awal dan sekolah lama

Source saat planning belum membedakan transaksi INITIAL dan RENEWAL. Pendaftaran sekolah justru langsung menetapkan periode langganan dan, bila actor tersedia, menulis perubahan bertipe ADJUSTMENT dengan alasan “Masa awal sekolah saat pendaftaran”. INITIAL di dokumen ini adalah klasifikasi lifecycle yang direncanakan, bukan enum ledger existing. Karena itu **jangan menyimpulkan transaksi pembayaran pertama di database pasti pembayaran awal**: transaksi pertama yang dicatat bisa sudah merupakan perpanjangan sekolah lama.

Sebelum backfill/rilis, pastikan bersama pemilik data:

- Apakah periode yang diberikan saat pendaftaran memang periode awal, sehingga pembayaran untuk memperpanjangnya adalah RENEWAL? Ini rancangan yang disarankan.
- Bagaimana menetapkan baseline INITIAL/RENEWAL sekolah lama yang riwayatnya tidak lengkap? Siapkan daftar sekolah dengan klasifikasi yang dapat ditinjau, bukan inferensi dari urutan ID atau tanggal akhir semata.

Jangan membiarkan pengguna memilih RENEWAL bebas hanya untuk menghasilkan fee tanpa pemeriksaan lifecycle sekolah. Jangan memakai status `isActive` sebagai satu-satunya indikator renewal.

### 3.3 Pilihan implementasi yang disarankan, bukan aturan yang sudah diminta

Untuk menyediakan catatan yang dapat dipakai sehari-hari, rencana ini mengusulkan pembayaran fee sebagian dan satu pembayaran broker untuk beberapa hak fee. Keduanya didukung melalui alokasi nominal yang eksplisit. Ini tidak mengizinkan payout bank otomatis.

Jika rincian pembayaran atau arti periode awal dikoreksi pengguna sebelum implementasi, revisi kontrak dan tes dokumen terlebih dahulu. Tidak perlu menanyakan ulang aturan nominal tetap, tarif per sekolah, atau masa berlaku tanpa batas yang sudah dinyatakan.

## 4. Temuan source yang diperiksa

Path relatif terhadap root repository. Baca ulang source sebelum mengedit.

| File / area | Kondisi saat planning | Tindakan |
| --- | --- | --- |
| `Backend/seeds/tabAdmin.seed.ts` | Ada tab `Daftar Broker`, path `daftar_broker`. | Reuse identitas/path, jangan membuat duplikat. |
| `Backend/seeds/subMenuAdmin.seed.ts` | Pembayaran memiliki `riwayat_pembayaran_langganan` dan `daftar_broker`. | Tambah `riwayat_pembayaran_fee_broker` sebagai tab ketiga. |
| `Frontend/src/views/administrator/components/registry/tabComponents.ts` | Belum memetakan Daftar Broker pada pemeriksaan awal. | Tambahkan mapping dua halaman broker. |
| `Backend/prisma/schema.prisma` | Belum ada model broker/fee. | Tambahkan data broker, hubungan sekolah, hak fee, pembayaran, dan alokasi. |
| Model `SchoolSubscriptionPayment` | Nominal Decimal(18,0), status pending/confirmed/cancelled, duration_months, request_key/hash, snapshot sekolah. | Pertahankan presisi, idempotensi, dan riwayat. Tambah klasifikasi lifecycle yang diperlukan. |
| Model `SchoolSubscriptionChange` | Ledger perubahan periode, termasuk payment_id unik. | Reuse sebagai bukti perubahan layanan; jangan membuat perhitungan periode kedua. |
| `Backend/src/administrator/subscription-payments/subscription-payments.service.ts`, confirm | Mengunci sekolah lalu payment, transaksi Serializable, mencegah konfirmasi ganda, memeriksa expectedRevision. | Catat hak fee dalam transaksi yang sama dengan konfirmasi. |
| Service yang sama, cancel | Hanya pending boleh dibatalkan. | Pertahankan aturan: tidak menambah fitur membatalkan confirmed/refund pada issue ini. |
| `Backend/src/administrator/subscription-payments/subscription-period.service.ts` | Menerima 1–120 bulan; aktif memperpanjang dari tanggal akhir, tidak aktif dari waktu efektif. | Jangan ganti algoritme kalender; tetapkan kebijakan input tahunan pada boundary baru. |
| `Backend/src/administrator/subscription-payments/dto/subscription-payment.dto.ts` | DTO menerima durationMonths 1–120. | Aturan baru tahunan harus konsisten backend/frontend, tidak cukup mengganti label. |
| `Backend/src/administrator/sekolah/sekolah.service.ts`, create | Menetapkan awal/akhir langganan dari waktu_berlangganan; bila actor tersedia, mencatat ADJUSTMENT beralasan masa awal dalam transaksi. | Tempat menyimpan hubungan broker saat pendaftaran, tanpa membuat fee. Jangan menganggap ada enum INITIAL existing. |
| `Frontend/src/modules/Administrator/Daftar_sekolah/components/SekolahFormModal.vue` | Form sekolah existing. | Tambahkan pilihan beberapa broker dan nominal masing-masing sesuai payload create/update aktual. |
| `Frontend/src/modules/Administrator/RiwayatPembayaranLangganan/` | Form/detail pembayaran dan halaman riwayat existing. | Tambah label lifecycle, preview fee, dan rincian sisa per broker pada detail transaksi. |
| `Backend/src/administrator/sekolah/school-deletion.service.ts` | Alur penghapusan sekolah menghapus subscriptionChange/payment. | Wajib proteksi agar fee/transaksi keuangan terkait tidak ikut hilang atau membuat job gagal di tengah proses. |
| `Frontend/src/components/Table/BaseTable.vue` | Komponen tabel/pagination bersama. | Gunakan pada halaman dan tabel detail fee yang relevan. |
| `Frontend/src/components/Modal/Form.vue` | Modal form dasar existing; BaseModal.vue belum ditemukan. | Import sebagai BaseModal; jangan membuat overlay/Teleport/form dasar baru. |
| `Backend/src/common/audit/` dan guard platform | Infrastruktur audit/auth existing. | Reuse dan integrasikan dengan policy akses terbaru jika planning grup pengguna sudah diimplementasikan. |

## 5. Invariant keuangan dan lifecycle

1. Hak fee hanya dibuat untuk pembayaran **RENEWAL, durasi 12 bulan, CONFIRMED**.
2. INITIAL, pendaftaran sekolah, perpanjangan gratis/adjustment, pending, cancelled, dan sekadar perubahan tanggal langganan tidak membuat fee.
3. Satu pasangan sumber pembayaran–broker menghasilkan maksimal satu hak fee. Enforce unique constraint database, bukan hanya pemeriksaan kode.
4. Konfirmasi, pembaruan tanggal layanan, snapshot fee, dan audit relevan commit/rollback bersama. Jangan membuat fee dari event frontend, background task tanpa jaminan, atau setelah transaksi konfirmasi selesai.
5. Fee mengikuti hubungan dan nominal yang disetujui pada preview konfirmasi terbaru. Fee yang sudah tercatat tidak dihitung ulang dari tarif sekolah saat ini.
6. Penghapusan/nonaktif hubungan broker berlaku untuk transaksi berikutnya; hak fee lama dan pembayarannya tetap ada.
7. Sisa hak fee = nominal hak fee − jumlah alokasi pembayaran fee yang valid. Tidak boleh negatif.
8. Satu pembayaran fee hanya untuk satu broker; alokasinya boleh melintasi sekolah/transaksi milik broker yang sama.
9. Total pembayaran fee harus tepat sama dengan jumlah alokasinya. Tidak ada uang muka atau dana mengambang yang belum dialokasikan pada versi ini.
10. Pembayaran fee sebagian diperbolehkan; alokasi tidak boleh melebihi sisa setiap hak fee, termasuk saat request bersamaan.
11. Semua nominal menggunakan integer rupiah via Decimal(18,0)/string, bukan floating point/Number untuk operasi uang.
12. Summary utang tidak dipengaruhi pagination; hitung dari seluruh record yang sesuai filter dengan definisi konsisten.
13. Tidak ada penghapusan atau edit bebas catatan pembayaran fee yang sudah dibukukan. Koreksi menggunakan void dengan alasan dan audit, lalu pencatatan ulang bila diperlukan.
14. Pembayaran fee adalah pencatatan manual uang yang sudah dibayar. Tidak ada transfer bank otomatis, scheduler payout, pajak, potongan, persentase, maupun fee prorata pada issue ini.

## 6. Kebijakan tahunan dan kompatibilitas riwayat

Untuk transaksi baru dalam alur tahunan ini, server menetapkan/menvalidasi durationMonths = 12 dan frontend menampilkan “1 tahun (12 bulan)”. Pertahankan perhitungan kalender melalui SubscriptionPeriodService, jangan mengganti setahun menjadi 365 hari.

- Riwayat lama dengan durasi 1–120 bulan tetap dapat dibaca tanpa diubah menjadi 12.
- Pending lama non-12 bulan tidak boleh diam-diam dikonfirmasi sebagai renewal tahunan atau menghasilkan fee. Tampilkan konflik kebijakan yang jelas dan arahkan untuk membatalkan pending lalu mencatat transaksi tahunan yang sesuai. Jangan mengubah nominal/durasi pending otomatis.
- Adjustment existing tetap boleh mengikuti kontraknya untuk perubahan nonpembayaran, tetapi tidak menghasilkan fee dan tidak dijadikan bukti pembayaran tahunan.
- Pembayaran untuk beberapa tahun sekaligus, cicilan biaya langganan, atau periode parsial tidak diinterpretasikan sendiri. Tidak termasuk kontrak versi awal ini.
- Pembayaran yang sudah confirmed sebelum fitur aktif tidak otomatis menghasilkan utang broker secara retrospektif. Reconfirm transaksi lama harus tetap no-op, bukan jalur backfill fee.
- Rekonsiliasi fee historis memerlukan data dan otorisasi tersendiri; jangan menciptakan utang lama dari tarif broker yang baru diisi sekarang.

## 7. Model data yang direncanakan

Nama model berikut adalah nama kerja konkret. Ikuti konvensi source terbaru bila ada model setara; jangan membuat duplikasi.

### Broker

`id`, `name`, `phone` nullable, `bank_name` nullable, `account_number` nullable string (leading zero dipertahankan), `account_holder` nullable, `note` nullable, `is_active`, timestamps. Broker bukan akun login dan tidak otomatis mendapat akses dashboard.

Broker yang sudah terkait keuangan tidak di-hard-delete. Aksi hapus/arsip hanya boleh menghentikan penggunaan baru setelah hubungan aktif dan saldo belum bayar diperiksa. Jangan arsip diam-diam yang menghilangkan hak fee dari hubungan sekolah aktif.

### SchoolBroker

`id`, `sekolah_id`, `broker_id`, `fee_amount Decimal(18,0)`, `is_active`, `revision` integer, timestamps; unique `(sekolah_id, broker_id)` dan index yang diperlukan.

- Fee wajib positif, maksimal 18 digit integer rupiah. Tidak memakai fee 0 untuk menyamarkan hubungan nonaktif.
- Tarif dimiliki pasangan sekolah–broker, bukan field global Broker.
- Perubahan tarif/status menaikkan revision; audit menyimpan perubahan aman.
- Saat update sekolah, omission field broker berarti tidak mengubah hubungan; array kosong berarti menonaktifkan seluruh hubungan, dengan UI eksplisit. Jangan menghapus hubungan karena multipart parser gagal membaca JSON.
- Server memvalidasi duplicate broker ID, broker tidak ada/nonaktif, nominal invalid, serta sekolah yang sedang dihapus.

### BrokerFeeAccrual

`id` UUID, `subscription_payment_id` FK, `school_broker_id` FK, `broker_id` FK, `sekolah_id` FK, snapshot nama broker/sekolah/nomor transaksi, `fee_amount Decimal(18,0)`, revision tarif sumber, `accrued_at`, timestamps yang diperlukan.

- Unique `(subscription_payment_id, broker_id)`.
- Hubungan ke sumber pembayaran dan identitas memakai Restrict untuk menjaga riwayat pada versi awal ini.
- Record immutable setelah confirmed. Simpan nominal dan nama sebagai snapshot; jangan menghitung hak lama dari SchoolBroker.
- Status belum/sebagian/lunas diturunkan dari alokasi valid, tidak disimpan sebagai flag yang bisa berbeda dari uangnya.

### BrokerFeePayment

`id` UUID, nomor pembayaran unik, `broker_id`, snapshot identitas broker dan rekening tujuan saat pembayaran, `amount Decimal(18,0)`, `paid_at`, method TRANSFER/CASH, reference/note, actor ID/nama snapshot, status POSTED/VOIDED, `request_key`, `request_payload_hash`, `void_reason`, void actor/time, timestamps.

- Unique `(recorded_by_admin_id, request_key)` dengan hash payload kanonik. Key sama/payload sama mengembalikan record yang sama; key sama/payload berbeda menghasilkan 409.
- Reference dan catatan cukup untuk pencatatan awal. Upload bukti file pembayaran broker bukan syarat versi awal dan tidak perlu menyalin subsistem upload bila belum diminta.
- Data rekening adalah informasi terbatas; jangan masuk navigasi publik, log request mentah, atau respons sekolah.

### BrokerFeePaymentAllocation

`id`, `payment_id`, `accrual_id`, `amount Decimal(18,0)`; unique `(payment_id, accrual_id)`, FK Restrict, constraint nominal positif.

Service memvalidasi broker yang sama, total alokasi, sisa tersedia dan status payment. Agregasi hanya menghitung payment berstatus POSTED; VOIDED tidak mengurangi sisa.

Tidak perlu kolom saldo broker yang diperbarui manual. Gunakan agregasi hak fee dan alokasi dengan indeks yang sesuai. Jika menyimpan summary cache kemudian, itu pekerjaan terpisah dengan bukti kebutuhan.

## 8. Titik integrasi dan perlindungan concurrency

### Konfirmasi perpanjangan

1. Pertahankan urutan existing: lock sekolah melalui `lockWritableSchool`, lalu lock payment sumber.
2. Jika payment sudah CONFIRMED, kembalikan detail existing tanpa membuat accrual tambahan, termasuk transaksi confirmed sebelum fitur.
3. Validasi status pending, durasi tahunan, purpose lifecycle, dan revision preview.
4. Baca hubungan broker aktif dalam snapshot terkunci; semua mutasi SchoolBroker harus mengambil lock sekolah yang sama agar perubahan tarif dan confirm terurut.
5. Preview baru memuat purpose, daftar broker+nominal, dan total fee. Revision/hash preview harus mencakup revision langganan existing, klasifikasi lifecycle/baseline, dan daftar hubungan aktif beserta tarif/revision secara terurut.
6. Tarif/hubungan berubah setelah preview: tolak 409 stale preview, minta review ulang. Jangan konfirmasi menggunakan fee yang berbeda dari preview tanpa pemberitahuan.
7. Tulis perubahan periode, status confirmed, accrual per broker, dan audit di transaksi Serializable existing. Kegagalan salah satu menggagalkan seluruhnya.
8. Tidak ada broker aktif: renewal tetap boleh dikonfirmasi dengan preview “Tidak ada fee broker”, dan tidak menciptakan accrual palsu.

### Pencatatan pembayaran fee

1. Terima brokerId, paidAt, method/reference/note, requestKey, serta array `{ accrualId, amount }`. Amount total boleh dikirim untuk verifikasi, tetapi hitung ulang dari alokasi di server.
2. Normalisasi ID/amount dan cek idempotency. Jangan mengembalikan sukses sebelum transaksi valid selesai.
3. Lock broker sebagai titik serialisasi payout/void untuk broker tersebut; lock accrual yang dituju secara urut ID. Semua jalur payout/void mengikuti urutan konsisten ini.
4. Hitung ulang sisa dari alokasi POSTED di dalam transaksi setelah lock. Tolak overpayment, duplicate accrual ID, accrual broker lain, dan nominal tidak positif.
5. Simpan payment+allocation+audit secara atomik. Uji request berbeda yang bersamaan agar total tidak melebihi fee.
6. Tangani unique race/idempotency dan serialization conflict dengan retry terbatas yang sesuai pola repository atau 409 yang dapat dicoba ulang dengan requestKey sama. Jangan retry tanpa batas.

### Koreksi pembayaran fee

Void hanya mengubah POSTED → VOIDED dengan alasan wajib, actor/time, audit, dan lock broker/payment yang konsisten. Alokasi tidak dihapus; saldo dihitung ulang tanpa record VOIDED. Void berulang mengembalikan hasil existing tanpa membuka saldo dua kali. Pembayaran baru setelah koreksi memakai requestKey baru.

### Penghapusan sekolah

Alur deletion existing menghapus transaksi sumber. Untuk versi awal, **tolak permintaan penghapusan sekolah yang mempunyai BrokerFeeAccrual, termasuk fee yang sudah lunas**, dengan 409 dan penjelasan riwayat keuangan harus dipertahankan. Lakukan pemeriksaan pada permintaan sebelum job berjalan dan pada batas transaksi sebelum deletion database, bukan hanya menunggu FK gagal di tengah job.

Konfirmasi renewal dan permintaan deletion harus menggunakan lock sekolah/kebijakan `deletion_requested_at` existing sehingga tidak ada accrual baru setelah sekolah masuk proses hapus. Sekolah tanpa riwayat fee tetap mengikuti deletion existing; bersihkan SchoolBroker nonfinansial dengan urutan yang aman. Jangan menghapus accrual/alokasi/payout untuk memaksa penghapusan sekolah. Dukungan arsip sekolah sambil mempertahankan ledger adalah rancangan terpisah bila dibutuhkan.

## 9. Kontrak API dan halaman

Semua endpoint broker adalah API platform dengan guard autentikasi dan policy kewenangan terbaru. Jika fitur grup pengguna sudah diimplementasikan, petakan grant tab secara eksplisit; jangan membuka endpoint hanya karena pengguna mempunyai JWT. Token sekolah/pegawai tidak boleh mengaksesnya.

| Endpoint kerja | Fungsi |
| --- | --- |
| `GET/POST /administrator/brokers` | List paginated/search dan create broker. |
| `GET/PATCH /administrator/brokers/:id` | Detail/update identitas; detail mencakup summary fee dan sekolah terkait. |
| `POST /administrator/brokers/:id/archive` | Arsip terkendali dengan pemeriksaan hubungan/saldo; tidak menghapus ledger. |
| `GET /administrator/broker-options` | Pilihan broker aktif untuk form sekolah; field minimum. |
| Create/update sekolah existing | Terima assignment beberapa broker+tarif dalam transaksi yang sama dengan perubahan sekolah. |
| `GET /administrator/broker-fees` | List hak fee; filter broker, sekolah, transaksi sumber, status saldo, tanggal; `{list,total}` dan summary global filter. |
| `GET/POST /administrator/broker-fee-payments` | Riwayat dan pencatatan payout dengan allocations serta idempotency. |
| `GET /administrator/broker-fee-payments/:id` | Detail payout dan rincian alokasi sumber. |
| `POST /administrator/broker-fee-payments/:id/void` | Koreksi payout, alasan wajib, audit. |
| Preview/detail subscription payment existing | Tambah purpose, preview fee atau snapshot accrual, paid/outstanding per broker. |

Periksa envelope TransformInterceptor sebelum menulis client; jangan menghasilkan `data.data` berlapis. Semua nominal keluar sebagai string. Pagination default 10/maksimum 100, ID valid, search dibatasi, waktu disimpan UTC dan ditampilkan sesuai zona platform existing. Static route/options harus terdaftar sebelum route `:id` bila berbagi controller.

Halaman **Daftar Broker**:

- BaseTable: Nama, Kontak, Sekolah terkait, Total hak fee, Sudah dibayar, Sisa, Status, Aksi.
- Tambah/edit broker dan detail memakai modal dasar; detail menunjukkan hubungan sekolah dan fee per transaksi.
- Total seluruh filter dihitung API, bukan menjumlah halaman yang terlihat. Label periode/filter harus menjelaskan cakupan total.

Halaman **Riwayat Pembayaran Fee Broker**:

- BaseTable: Nomor pembayaran, Tanggal, Broker, Nominal, Metode, Referensi, Status, Pencatat, Detail.
- Tombol Catat Pembayaran Fee membuka BaseModal: pilih broker → pilih hak fee belum lunas → isi alokasi → tampilkan total → tanggal/metode/referensi/catatan → submit.
- Daftar hak fee menampilkan sekolah, nomor transaksi sumber, tahun/periode, hak fee, sudah dibayar, sisa. Jika panjang, sediakan pagination/filter API; jangan memuat seluruh histori tanpa batas.
- Detail memperlihatkan alokasi dan tombol Void yang berizin dengan konfirmasi/alasan. Void bukan menghapus riwayat.

Form sekolah:

- Pilihan broker dapat lebih dari satu dengan satu input fee untuk masing-masing pilihan.
- Broker duplikat dicegah frontend dan backend. Boleh tanpa broker.
- Nilai fee ditampilkan sebagai rupiah tetapi payload digit string. Tidak menggunakan persentase atau tarif global.
- Edit hubungan menjelaskan bahwa perubahan hanya memengaruhi konfirmasi berikutnya; fee yang sudah tercatat tetap.

Semua form baru memakai `import BaseModal from '@/components/Modal/Form.vue'`. Komponen itu sudah memiliki form, footer, fokus dan close handling; jangan membuat nested form/overlay kedua. Gunakan BaseTable existing untuk list, matikan default CRUD/search/numbering bila kontrol tersebut ditangani khusus agar tidak ganda. Jangan memakai wrapper SchoolForm yang khusus tema tenant sekolah.

## 10. Langkah implementasi berurutan

### Langkah 1 — Baseline dan keputusan

1. Baca AGENTS.md yang berlaku, cek git status, lindungi pekerjaan existing.
2. Baca file pada bagian 4, terutama confirm/create sekolah/deletion service dan DTO.
3. Selesaikan keputusan expired dan baseline lifecycle bagian 3. Catat keputusan final sebelum implementasi kasus yang bergantung padanya.
4. Periksa apakah planning BaseTable, breadcrumb, serta grup pengguna sudah diimplementasikan. Reuse hasil nyata; jangan menganggap seluruh planning sudah menjadi kode.
5. Inventaris permission endpoint baru dan integrasi endpoint lama, serta mekanisme revisi preview/idempotency/deletion existing.

Output: aturan lifecycle final, kontrak purpose, daftar file dan dependency nyata.

### Langkah 2 — Schema dan migrasi additive

1. Tambahkan lima model bagian 7, reverse relations, constraint unique/FK/check/index.
2. Tambahkan klasifikasi transaksi `INITIAL/RENEWAL` serta state baseline yang benar-benar diperlukan untuk lifecycle, mengikuti keputusan bagian 3. Catatan legacy tak terklasifikasi harus tetap bisa dibaca; jangan memberinya RENEWAL default massal.
3. Siapkan migrasi pada DB pengujian yang berisi sekolah/transaksi lama. Jangan mengubah amount, tanggal, duration, atau membuat accrual untuk data lama.
4. Tambahkan baseline terarah/dry-run untuk sekolah lama yang sudah ditinjau. Jangan mengandalkan full seed.
5. Prisma validate/generate dan pemeriksaan constraint pada DB uji. Jangan memakai reset/db push pada database pengguna.

Output: schema dan migrasi aman yang mempertahankan histori existing.

### Langkah 3 — Broker dan hubungan sekolah

1. Buat modul `Backend/src/administrator/brokers/` untuk identitas broker dan endpoint pilihan.
2. Extend DTO sekolah secara eksplisit dengan nested validation assignment. Pelajari format multipart existing; parse JSON broker array dengan error 400 yang jelas bila diperlukan.
3. Simpan sekolah dan assignment secara atomik; tidak ada fee saat create INITIAL.
4. Update assignment memakai lock sekolah, revision, audit; jangan ubah accrual historis.
5. Terapkan aturan arsip broker dan penghapusan sekolah sebelum mengaktifkan accrual di production.

Output: tarif per sekolah tersimpan benar dan lifecycle data aman.

### Langkah 4 — Hak fee otomatis pada confirm

1. Buat pemilik logika fee di `administrator/broker-fees/` dengan helper yang menerima Prisma.TransactionClient; jangan membuka transaksi terpisah dari confirm.
2. Extend preview dengan purpose, broker/tarif, total fee, revision/hash deterministik.
3. Integrasikan accrual hanya pada renewal tahunan confirmed melalui alur bagian 8.
4. Terapkan kebijakan 12 bulan pada DTO/server dan form transaksi baru; legacy tetap dibaca, pending non-12 ditangani jelas.
5. Extend detail transaksi dengan snapshot fee dan sisa terbayar yang dihitung dari alokasi valid.
6. Tes rollback seluruh transaksi dan konfirmasi ganda sebelum melanjutkan payout.

Output: fee bertambah otomatis sekali per broker per renewal yang sah.

### Langkah 5 — Pembayaran fee dan summary

1. Implementasikan list accrual, filter, summary, payout, detail payout, dan void.
2. Gunakan decimal/string, idempotency hash, locking, constraint, dan audit sesuai bagian 5/8.
3. Hitung status BELUM_DIBAYAR/SEBAGIAN/LUNAS dari saldo; jangan menyamakan status payout dengan status accrual.
4. Batasi alokasi hanya broker sama dan uang yang belum dibayar. Summary tidak boleh terduplikasi akibat join beberapa alokasi; gunakan aggregate yang benar.
5. Uji payout sebagian, lintas beberapa transaksi, concurrent overpayment, retry, dan void.

Output: pembayaran dapat ditelusuri ke sumber serta sisa tepat.

### Langkah 6 — Navigasi dan frontend

1. Tambah seed tab baru `riwayat_pembayaran_fee_broker` dan mapping registry kedua halaman. Reuse `daftar_broker` dan submenu Pembayaran.
2. Update kontrak/tes seed dan dry-run sync terarah bila daftar expected paths berubah. Tidak menjalankan full seed produksi.
3. Buat `Frontend/src/modules/Administrator/DaftarBroker/`, `RiwayatPembayaranFeeBroker/`, serta service `administrator/brokers.ts` dan `administrator/brokerFees.ts` sesuai kontrak final.
4. Bangun BaseTable dan BaseModal sesuai bagian 9; loading/error/empty/retry/reset page, pembatalan state request lama, serta submit ganda harus ditangani.
5. Tambahkan broker+tarif pada form sekolah existing. Pastikan form edit tidak mengosongkan hubungan tanpa sengaja.
6. Tambahkan label tahunan/lifecycle, preview fee, dan rincian fee pada transaksi langganan. Saat stale preview tampilkan data baru dan minta konfirmasi ulang.
7. Payout memakai requestKey yang sama ketika retry pengiriman yang sama. Setelah sukses/reset form, buat key baru.
8. Verifikasi permission kedua tab dan endpoint. Jangan mengubah fitur grup pengguna bila belum dibangun; catat keterbatasan otorisasi existing dan gunakan guard platform yang berlaku tanpa membuat bypass baru.

Output: dua tab broker dan integrasi sekolah/transaksi dapat dipakai end-to-end.

## 11. Tes yang wajib tersedia

### Aturan bisnis dan integrasi backend

- Pendaftaran INITIAL + assignment broker: nol accrual. Adjustment gratis: nol accrual.
- Renewal 12 bulan dengan dua broker: dua accrual sesuai tarif masing-masing.
- Broker sama di dua sekolah: tarif berbeda dipakai benar.
- Renewal tahunan berikutnya: accrual baru tanpa mengubah yang lama; tanpa batas jumlah tahun.
- Pending/cancelled/non-12/legacy confirmed/reconfirm: tidak membuat fee baru.
- Renewal sekolah expired mengikuti keputusan final bagian 3, dengan tes eksplisit.
- Sekolah legacy dengan transaksi pembayaran pertama tercatat tetapi baseline periode awal sudah ada tidak salah dianggap INITIAL.
- Perubahan tarif/hubungan sesudah preview: 409; review terbaru menghasilkan snapshot benar.
- Confirm bersamaan/retry: maksimal satu accrual per payment/broker; kegagalan accrual me-rollback status/periode/audit terkait.
- Broker tanpa assignment tidak mendapat fee; tanpa broker tidak menghalangi renewal.
- Payout sebagian/sisa tepat; beberapa accrual broker sama dapat dilunasi sekaligus; broker berbeda/duplicate IDs/overpayment ditolak.
- Idempotency same key/same payload tidak double payout; same key/different payload 409; race dua request berbeda tidak membuat sisa negatif.
- Void mengembalikan sisa dengan tepat, tidak menghapus riwayat, dan void ulang tidak menambah saldo dua kali.
- Summary list broker/transaksi tidak dipengaruhi pagination dan tidak double count akibat join allocation.
- Penghapusan sekolah dengan riwayat fee ditolak sebelum job destruktif; race confirm/deletion tidak menghilangkan data. Sekolah tanpa fee tetap dapat mengikuti deletion existing.
- Auth/policy platform, input validation, nominal besar aman, rekening leading zero, secret tidak bocor.

Race/rollback/FK/aggregate penting harus dibuktikan pada PostgreSQL pengujian terisolasi, bukan hanya mock Prisma. Jangan menghubungkan tes destruktif ke DB produksi.

### Frontend dan browser

- BaseTable pagination/search/empty/error; form broker dan assignment beberapa broker dalam BaseModal.
- Tarif tiap sekolah berbeda, input invalid/duplikat ditolak, edit membuka data benar, submit error tidak menghilangkan isian.
- Preview fee sama dengan hasil confirm; stale preview memerlukan review ulang.
- Payout sebagian dan beberapa transaksi menampilkan total/sisa tepat; retry tidak menghasilkan dua baris pembayaran.
- Detail transaksi sekolah menampilkan fee Budi/Ani secara independen.
- Payout POSTED/VOIDED dibedakan; hak fee belum/sebagian/lunas diperbarui setelah refresh.
- Light/dark, layar sempit/lebar, keyboard/fokus modal, angka panjang, loading ganda, pergantian akun/izin.
- Gunakan mock untuk mutasi finansial di tes frontend; browser memakai data uji, bukan transfer uang nyata.

## 12. Perintah verifikasi

Nama direktori baru di bawah mengikuti bagian 10; sesuaikan argumen runner bila source final menggunakan nama lain. Periksa runner benar-benar menemukan tes.

Di `D:\PROJECT\Selanga\Backend`, satu per satu:

```powershell
npx.cmd prisma validate
npx.cmd prisma generate
npm.cmd run test -- --runInBand --testPathPatterns="administrator/(brokers|broker-fees|subscription-payments|sekolah)"
npx.cmd jest --config test/jest-seeds.json --runInBand
npm.cmd run build
```

Tambahkan runner integration PostgreSQL sesuai konfigurasi repository yang benar-benar ditemukan; catat perintahnya pada evidence. Konfigurasi wajib menunjuk DB disposable. Jangan membuat perintah migrate reset dengan asumsi DATABASE_URL aman.

Di `D:\PROJECT\Selanga\Frontend`, satu per satu:

```powershell
npm.cmd run test -- src/modules/Administrator/DaftarBroker src/modules/Administrator/RiwayatPembayaranFeeBroker src/modules/Administrator/RiwayatPembayaranLangganan src/modules/Administrator/Daftar_sekolah src/components/Table/__tests__ src/components/Modal/__tests__
npm.cmd run type-check
npm.cmd run build
```

Catat exit code/ringkasan, test count, dan kendala baseline/lingkungan yang nyata. Jangan menghapus tes gagal untuk meluluskan issue. Jangan formatter/lint autofix seluruh repo. Pemeriksaan source/unit/build bukan bukti browser; tulis verifikasi browser yang belum dijalankan secara jelas.

## 13. Rilis, rollback, dan batas cakupan

1. Tuntaskan keputusan lifecycle/expired dan baseline sekolah lama sebelum mencatat fee nyata.
2. Backup DB sesuai prosedur repository; uji migrasi/restore pada lingkungan aman. Jangan simpan dump/rekening/secret ke git.
3. Deploy schema additive lalu backend/worker/UI yang kompatibel. Jangan menjalankan konfirmasi melalui backend versi lama setelah accrual aktif karena fee dapat terlewat. Gunakan cutover terkoordinasi atau jeda konfirmasi singkat bila beberapa versi berjalan bersamaan.
4. Sinkronisasi navigasi memakai script terarah dengan dry-run dan otorisasi rilis yang berlaku, bukan full seed.
5. Verifikasi satu renewal uji dan payout uji pada staging, serta rekonsiliasi total fee/sisa sebelum production.
6. Rollback tidak boleh drop ledger atau menghapus payout. Jika harus mengembalikan backend lama, hentikan sementara konfirmasi renewal/payout dan rekonsiliasi transaksi pada batas cutover; jangan membiarkan fee hilang diam-diam.
7. Transaksi confirmed sebelum fitur aktif tidak dibackfill otomatis. Fitur refund confirmed, pajak/potongan, fee persentase, pembayaran multi-tahun, transfer otomatis, akses broker mandiri, dan penghapusan sekolah beserta arsip ledger bukan bagian issue ini.

Pencatatan payout sebagian/void merupakan alat pencatatan yang direncanakan di sini; bukan integrasi transfer bank. Tidak diperlukan message queue/cron/outbox untuk accrual karena sumber pembayaran dan fee berada di database yang sama dan dapat commit atomik.

## 14. Acceptance criteria dan laporan akhir

- [ ] Keputusan periode awal/legacy dan renewal setelah expired tertulis jelas.
- [ ] Daftar Broker existing terhubung halaman nyata dan tab Riwayat Pembayaran Fee Broker berada pada submenu Pembayaran yang sama.
- [ ] Broker sekolah dapat lebih dari satu; tarif tetap per pasangan sekolah–broker.
- [ ] Hanya renewal tahunan confirmed menghasilkan fee; INITIAL/adjustment/pending/cancelled tidak.
- [ ] Confirm ulang/concurrent tidak menggandakan fee; snapshot lama tidak berubah oleh tarif/rekening baru.
- [ ] Fee per transaksi, terbayar, dan sisa dapat dilihat per broker maupun sekolah.
- [ ] Pembayaran fee dialokasikan tepat; tidak ada saldo negatif/overpayment atau double payout retry.
- [ ] Void terkendali mengoreksi saldo tanpa menghapus histori.
- [ ] BaseTable dan modal dasar bersama digunakan tanpa duplikasi komponen dasar.
- [ ] Data keuangan terlindungi dari penghapusan sekolah/broker, termasuk race dengan confirm.
- [ ] Migrasi tidak membuat utang retrospektif atau mengubah riwayat lama.
- [ ] API platform berizin, validasi nominal/rekening benar, audit aman, dan guard sensitif existing tetap berlaku.
- [ ] Tes bisnis/concurrency/migrasi, regresi, type-check, build, serta browser tercatat dengan jujur.

Laporan implementasi memuat keputusan bisnis final, perubahan schema/API/UI, bukti idempotency dan concurrency, hasil rekonsiliasi fee, perintah pemeriksaan dan hasilnya, batas cutover legacy, langkah rilis yang benar-benar dijalankan, serta hal yang belum terverifikasi. Jangan menyatakan selesai hanya karena tab broker sudah tampil tanpa ledger fee dan alokasi pembayaran yang benar.
