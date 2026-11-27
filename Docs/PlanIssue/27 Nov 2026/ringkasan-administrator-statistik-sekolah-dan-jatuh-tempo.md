# Planning issue — Ringkasan administrator dengan statistik sekolah dan jatuh tempo

Tanggal: 27 November 2026.
Status: PLANNED — dokumen rencana; kode aplikasi dan database belum diubah.
Root: `D:\PROJECT\Selanga`.
Target: tab Ringkasan pada administrator platform Selanga, bukan dashboard sekolah.

## 1. Permintaan dan hasil yang dituju

Pengguna ingin memperbaiki desain Ringkasan administrator dan menampilkan data yang membantu pengelolaan Selanga, terutama jumlah sekolah terdaftar serta sekolah yang jatuh tempo dalam satu bulan ini.

Hasil yang dituju:

1. Judul halaman `Ringkasan`, deskripsi singkat, waktu data diperbarui, dan tombol Muat Ulang.
2. Empat kartu utama: Total Sekolah Terdaftar, Langganan Aktif, Akan Jatuh Tempo Bulan Ini, dan Langganan Kedaluwarsa.
3. Daftar sekolah yang perlu ditindaklanjuti, dengan default sekolah yang akan jatuh tempo bulan ini, paling dekat dahulu.
4. Grafik jumlah sekolah terdaftar per bulan selama enam bulan kalender termasuk bulan berjalan.
5. Daftar singkat lima sekolah terbaru.
6. Kondisi loading, kosong, error/retry, serta tampilan responsif dan mode gelap yang baik.

Tidak memakai angka contoh, data acak, persentase pertumbuhan rekaan, atau statistik dari satu halaman pagination sekolah.

### Asumsi yang belum diputuskan pengguna

Pengguna belum menjawab pilihan **bulan kalender berjalan atau 30 hari ke depan**. Default rencana ini adalah bulan kalender berjalan, dengan kartu “Akan Jatuh Tempo Bulan Ini” menghitung sekolah yang belum kedaluwarsa mulai saat data dihitung sampai awal bulan berikutnya. Jangan menyebut default ini keputusan eksplisit pengguna. Jika pengguna memilih 30 hari, ubah label, batas waktu, query, dan tes secara konsisten.

Zona waktu agregasi platform direkomendasikan `Asia/Jakarta` agar hasil administrator konsisten, bukan bergantung zona browser/server OS. Ini pilihan implementasi yang harus dicatat, belum pilihan eksplisit pengguna. Gunakan zona platform existing jika proyek ternyata sudah memilikinya. Jangan memakai zona tiap sekolah untuk menghitung satu kartu platform karena batas bulannya dapat berbeda.

Tidak perlu membuat pilihan rentang statistik atau sistem konfigurasi timezone baru untuk dua asumsi ini. Tampilkan periode/zona dengan jelas pada UI.

Permintaan sesi ini hanya membuat planning. Tidak menjalankan implementasi, migrasi, seed produksi, commit, push, atau deploy saat menyusun dokumen.

## 2. Temuan kode dan pemilik perubahan

Path berikut relatif terhadap root. Baca ulang sebelum implementasi.

| File | Kondisi saat perencanaan | Tindakan |
| --- | --- | --- |
| `Frontend/src/modules/Administrator/Dashboard/Dashboard.vue` | Placeholder: Dashboard Overview, empat Metric, semua angka `1,234`; belum mengambil data. | Pemilik utama desain/halaman Ringkasan. |
| `Frontend/src/views/administrator/components/registry/tabComponents.ts` | Path `ringkasan` dan alias `dashboard` mengarah ke Dashboard.vue. | Pertahankan kompatibilitas kedua mapping; tidak membuat tab Ringkasan baru. |
| `Backend/seeds/tabAdmin.seed.ts` dan `menuAdmin.seed.ts` | Ringkasan sudah menjadi tab kelompok Dashboard. | Referensi; tidak perlu seed/submenu baru untuk issue ini. |
| `Frontend/src/service/administrator.ts` | `get_main_data` mengambil `/administrator` untuk navigasi. | Jangan mencampur payload statistik ke endpoint navigasi. |
| `Backend/src/administrator/administrator.controller.ts` | GET `/administrator` dijaga JwtAdminAuthGuard dan mengembalikan navigasi. | Tambahkan route ringkasan terpisah atau controller khusus di modul yang sama. |
| `Backend/src/administrator/administrator.service.ts` | Menyusun menu/submenu/tab. | Jangan menambah perhitungan statistik ke method index navigasi. |
| `Backend/src/administrator/administrator.module.ts` | Tempat registrasi controller/service ringkasan. | Tambahkan pemilik query ringkasan yang kecil. |
| `Backend/src/administrator/sekolah/sekolah.service.ts` | Daftar sekolah sudah search/pagination. Saat perpanjangan, start diisi akhir langganan sebelumnya dan end ditambah bulan. | Referensi semantik subscription; jangan hitung agregat dari hasil pagination ini. |
| `Backend/prisma/schema.prisma`, model Sekolah | Memiliki id/uuid/name/kabupaten_kota/created_at dan subscription_start_at/end_at nullable. Tidak ada field aktivitas pemakaian yang dibutuhkan kartu ini. | Sumber data utama; secara default tidak memerlukan tabel baru. |
| `Frontend/src/modules/Administrator/Daftar_sekolah/Daftar_sekolah.vue` | Tabel dan modal pengelolaan sekolah existing. | Referensi aksi tindak lanjut; jangan merombak halaman ini. |
| `Frontend/src/stores/useTabStore.ts` | Tab tujuan hanya bisa aktif bila ada pada kelompok tabs; requestTabGroup/addTab mengganti kelompok. | Jangan menggunakan setActiveTab('daftar_sekolah') sendirian untuk berpindah dari kelompok Dashboard. |
| `Frontend/src/utils/tabNavigation.ts` | findNavigationLocation dapat menemukan kelompok tab dari navigasi runtime. | Reuse bila menyediakan tautan ke pengelolaan sekolah. |
| `Frontend/src/main.ts` dan `Frontend/package.json` | vue3-apexcharts/apexcharts sudah terpasang dan diregistrasi. | Reuse untuk grafik; tidak menambah dependency chart. |

## 3. Definisi statistik dan invariant waktu

Gunakan satu `asOf` server per respons. Semua count, daftar, status, dan periode dihitung terhadap waktu tersebut. Waktu dikirim sebagai ISO UTC; label ditampilkan dalam zona platform.

### Definisi kartu

| Metrik | Definisi |
| --- | --- |
| Total Sekolah Terdaftar | Count semua record Sekolah yang ada, tanpa mengikuti pagination/pencarian daftar UI. |
| Langganan Aktif | Record dengan subscription_end_at > asOf. Ini ringkasan tanggal akhir yang tercatat, bukan jumlah sekolah online, pengguna aktif, atau bukti pembayaran. |
| Akan Jatuh Tempo Bulan Ini | Subset langganan aktif: subscription_end_at > asOf dan < awal bulan berikutnya pada zona platform. |
| Langganan Kedaluwarsa | subscription_end_at <= asOf. |
| Belum Diatur (informasi pendukung) | subscription_end_at null, tidak dianggap aktif atau kedaluwarsa. |

Invariant: `total = aktif + kedaluwarsa + belumDiatur`; `akanJatuhTempoBulanIni <= aktif`. Kartu jatuh tempo overlap dengan aktif, sehingga empat kartu utama tidak boleh dijumlahkan sebagai empat kelompok terpisah.

Tampilkan informasi kecil “Tanggal akhir belum diatur: N sekolah” bila N > 0. Ini bukan kartu utama kelima. Nama/daerah kosong ditampilkan `—`, bukan data palsu.

### Mengapa tidak langsung memakai start <= asOf

Pada source saat perencanaan, perpanjangan menulis subscription_start_at menjadi tanggal akhir periode sebelumnya. Start dapat berada di masa depan meskipun sekolah masih memiliki langganan yang belum berakhir. Memakai start sebagai syarat aktif akan salah mengeluarkan sekolah yang diperpanjang lebih awal.

Untuk issue Ringkasan, status di atas adalah klasifikasi berdasarkan **tanggal akhir tercatat**. Jelaskan tooltip/subteks “Berdasarkan tanggal akhir langganan”. Jangan mengubah mekanisme perpanjangan/izin login/billing sebagai efek samping dashboard. Jika audit awal menemukan aturan subscription resmi lain, gunakan aturan pemilik domain tersebut dan perbarui seluruh definisi/tes sebelum mengimplementasikan UI.

### Batas waktu yang wajib jelas

- Bulan berikutnya memakai batas awal eksklusif, bukan 23:59:59 yang rawan kehilangan pecahan detik.
- Contoh asOf 27 November: kartu akan jatuh tempo mencakup sisa 27 November sampai sebelum 1 Desember, tidak memasukkan sekolah yang sudah berakhir pada 3 November.
- Sekolah berakhir lebih awal pada hari yang sama sudah masuk kedaluwarsa. Yang berakhir setelah asOf hari itu diberi label “Hari ini”.
- Sisa hari dihitung dari selisih tanggal kalender pada zona platform, bukan pembulatan durasi milidetik yang menghasilkan “1 hari” untuk satu menit.
- Timestamp tepat asOf masuk kedaluwarsa; tepat awal bulan berikutnya tidak masuk kartu bulan ini.
- Waktu client tidak digunakan untuk mengubah klasifikasi server atau mengganti bulan agregasi.

## 4. Susunan desain yang direkomendasikan

```text
Ringkasan                         Diperbarui ... [Muat Ulang]
Kondisi sekolah dan masa berlangganan Selanga

[Total sekolah] [Aktif] [Jatuh tempo bulan ini] [Kedaluwarsa]
Periode jatuh tempo ... • zona ... • Belum diatur N sekolah

Sekolah yang Perlu Perhatian
[Akan jatuh tempo bulan ini] [Kedaluwarsa]
Nama | Kabupaten/kota | Berakhir | Sisa waktu/status | Aksi
Pagination

[Pendaftaran Sekolah — 6 bulan]    [5 Sekolah Terbaru]
```

- Gunakan warna navy/biru Selanga, teks utama jelas, border halus, radius sekitar rounded-xl/2xl, shadow ringan bila diperlukan.
- Hindari radius kartu berlebihan, uppercase/tracking panjang, glow, dan dekorasi yang mendominasi data.
- Angka memakai format id-ID dan menjadi fokus visual. Ikon adalah pendukung, bukan satu-satunya pembeda.
- Amber untuk mendekati akhir, merah untuk kedaluwarsa, hijau/biru untuk aktif; semua tetap disertai label teks.
- Grid kartu: satu kolom pada layar sangat sempit, dua pada ukuran menengah, empat ketika ruang cukup. Tidak memperkecil font sampai sulit dibaca demi empat kolom.
- Tabel boleh scroll horizontal di wrapper tabel saja; seluruh halaman tidak overflow.
- Grafik enam bucket bulan dengan label Indonesia, integer count mulai nol, tooltip jelas, dan ringkasan teks/tabel aksesibel.
- Grafik menunjukkan **pendaftaran record sekolah**, bukan jumlah sekolah aktif atau pendapatan. Bulan berjalan diberi keterangan belum selesai.
- Sekolah terbaru menampilkan nama, daerah jika ada, dan tanggal pendaftaran. Tidak menampilkan username/password/secret.

Kartu utama tidak wajib dijadikan link pada tahap awal. Untuk versi minimum yang lengkap, dua pilihan pada daftar perhatian cukup memfilter “Akan jatuh tempo bulan ini” dan “Kedaluwarsa”. Jangan menampilkan kartu seolah klikabel bila tidak memiliki aksi.

## 5. Kontrak API yang disarankan

Tambahkan endpoint administrator terpisah, misalnya `GET /administrator/ringkasan`, dengan `JwtAdminAuthGuard` platform. Bukan endpoint publik atau endpoint sekolah.

Query minimum:

- `attention=due_this_month|expired`, default due_this_month.
- `page` integer >=1, default 1.
- `limit` integer 1–50, default 10.

Tidak perlu menerima asOf/timezone/SQL filter bebas dari client. Tidak perlu date picker laporan umum untuk dashboard awal ini.

DTO response aman, mengikuti response envelope existing:

```ts
{
  asOf: string,                    // ISO UTC yang sama untuk seluruh respons
  timezone: string,
  duePeriod: { from: string, untilExclusive: string },
  metrics: {
    totalSchools: number,
    activeSubscriptions: number,
    dueThisMonth: number,
    expiredSubscriptions: number,
    unsetSubscriptions: number,
  },
  attention: {
    mode: 'due_this_month' | 'expired',
    page: number,
    limit: number,
    total: number,
    items: Array<{
      id: number,
      uuid: string,
      name: string | null,
      region: string | null,
      subscriptionEndAt: string,
      status: 'due_today' | 'due_soon' | 'expired',
      remainingCalendarDays: number,
    }>,
  },
  registrationsByMonth: Array<{ month: string, count: number }>,
  recentSchools: Array<{
    id: number,
    uuid: string,
    name: string | null,
    region: string | null,
    createdAt: string,
  }>,
}
```

Mode daftar/pagination tidak mengubah makna kartu maupun grafik. Semua statistik tetap keseluruhan platform. Seluruh field response memakai select eksplisit; jangan mengambil record sekolah lengkap yang membawa password/JWT/access token.

Data agregat dan daftar dalam satu respons harus memakai snapshot DB yang konsisten, misalnya transaksi read-only dengan isolation RepeatableRead. Jangan menahan transaksi selama render/network client. Pada pagination berikutnya, asOf diperbarui dan tanggal update UI mengikuti respons terbaru; tidak menjanjikan snapshot lintas request.

Untuk grafik, agregasi di database dengan bucketing timezone yang benar dan query parameterized. Isi bulan kosong dengan nol sehingga selalu enam bucket berurutan. Jangan mengambil seluruh sekolah ke Node/browser hanya untuk menghitung pendaftaran bulanan. Reuse runtime/SQL native yang tepat sebelum menambahkan library tanggal.

## 6. Langkah implementasi berurutan

### Langkah 1 — Audit awal dan pastikan sumber data

1. Baca AGENTS.md/instruksi ancestor dan folder yang berlaku bila tersedia.
2. Jalankan git status --short; jangan reset/stash/menimpa perubahan pengguna.
3. Baca file bagian 2. Pastikan target Dashboard.vue administrator, bukan Ringkasan sekolah.
4. Telusuri auth/admin API response envelope, semantik timestamp Prisma/PostgreSQL, timezone aplikasi, dan aturan perpanjangan saat ini.
5. Konfirmasi metrik tidak sudah tersedia pada endpoint yang dapat direuse. Jangan memakai laporan sekolah individual untuk count platform.
6. Catat default kalender/zona bagian 1 dan batas semantik subscription bagian 3. Jika arahan pengguna baru tersedia, perbarui kontrak sebelum mengedit.

Output: sumber data, definisi waktu, API response shape, dan daftar file yang benar-benar perlu diubah.

### Langkah 2 — Implementasikan query ringkasan pada layer administrator

1. Tambahkan service/controller ringkasan pada modul administrator; pemisahan kecil sesuai kebutuhan, bukan generic analytics framework.
2. Gunakan PrismaService existing dan guard platform. Jangan mengubah GET /administrator yang menjadi sumber navigasi.
3. Validasi mode/page/limit dengan DTO. Tolak input tidak valid; jangan menjadikan query string sebagai SQL.
4. Ambil asOf sekali, tentukan enam bulan agregasi serta awal bulan berikutnya pada zona platform.
5. Query count total/aktif/expired/null dan due subset berdasarkan definisi bagian 3. Reuse satu pembentuk filter agar count/list tidak berbeda batas waktunya.
6. Query daftar perhatian berhalaman: due diurut end_at asc lalu id asc; expired diurut end_at desc lalu id asc agar yang baru berakhir terlihat dulu. Tulis urutan tersebut pada UI bila perlu.
7. Query lima sekolah terbaru dengan created_at desc, id desc dan field minimum.
8. Agregasi enam bulan di DB; gunakan interval start bulan pertama hingga asOf untuk tidak menghitung created_at di masa depan. Isi bucket kosong nol.
9. Pastikan query beroperasi pada snapshot konsisten dalam satu respons. Tidak menambah cache/cron/materialized table pada tahap awal.
10. Tambahkan index hanya jika pemeriksaan query menunjukkan kebutuhan nyata. Jika ada index baru, buat migration additive; tidak reset data atau mengubah schema langganan.

Output: endpoint mengembalikan data nyata yang konsisten dan tidak membocorkan field sekolah sensitif.

### Langkah 3 — Tambahkan client API dan tipe frontend

1. Tambahkan service ringkasan administrator yang memakai instance api_administrator existing.
2. Tentukan tipe response sesuai DTO server. Periksa unwrapping response existing agar tidak salah membaca data.data atau menganggap payload mentah sudah list.
3. Jangan membuat instance axios baru yang melewati auth interceptor atau menulis host server tetap.
4. State minimum: data, mode perhatian, page, loading awal, refreshing, error, dan sequence/abort request.
5. AsOf dan timezone dari server menjadi sumber label data diperbarui dan tanggal tabel/grafik.

Output: satu jalur fetch bertipe dan dapat diuji, tanpa perhitungan total dari halaman daftar sekolah.

### Langkah 4 — Ganti placeholder dengan kartu dan header

1. Ganti Dashboard Overview dengan Ringkasan dan deskripsi Indonesia yang singkat.
2. Hapus v-for Metric dan angka 1,234. Buat empat kartu dari metrik backend.
3. Tampilkan label periode jatuh tempo, timezone, serta catatan tanggal akhir belum diatur bila ada.
4. Muat awal memakai skeleton/indikator; jangan menampilkan 0 sebelum request selesai karena 0 memiliki makna data nyata.
5. Jika fetch awal gagal, tampilkan error dan Coba Lagi. Jangan mengganti error menjadi statistik nol.
6. Muat Ulang mempertahankan mode/page yang dipilih. Jika refresh gagal tetapi ada data lama, tampilkan data lama sebagai belum diperbarui dengan timestamp lama dan peringatan jelas.
7. Pertahankan alias dashboard/ringkasan pada registry dan kontrak props existing bila masih dipakai.

Output: kartu informatif dengan state data yang jujur dan tampilan sesuai area administrator.

### Langkah 5 — Daftar perhatian dan tindak lanjut

1. Default daftar adalah Akan Jatuh Tempo Bulan Ini; sediakan pilihan Kedaluwarsa.
2. Saat pilihan berubah, reset page ke 1 dan ambil data baru. Abaikan response lama yang datang terlambat.
3. Tampilkan kolom nama sekolah, kabupaten/kota, tanggal akhir, status/sisa waktu, serta aksi yang benar-benar tersedia.
4. Due hari ini diberi label Hari ini, bukan 0 hari lagi tanpa konteks. Expired menunjukkan Kedaluwarsa dan tanggalnya.
5. Gunakan pagination backend dan total mode terkait. Jangan menghitung jumlah kartu dari items.length.
6. Empty state due: Tidak ada sekolah yang akan jatuh tempo pada sisa bulan ini. Empty expired memakai pesan berbeda.
7. Untuk tindak lanjut minimum, tombol Kelola Sekolah menuju kelompok Daftar Sekolah lewat navigasi runtime yang sah. Reuse findNavigationLocation dan requestTabGroup/setActiveTab, dengan data navigasi disalurkan melalui pola props/context yang sudah sesuai.
8. Jangan menggunakan ID tab hardcode, URL palsu, atau setActiveTab sendirian ketika tab tujuan belum ada pada kelompok aktif.
9. Jika aksi hanya membuka daftar umum, label harus jujur “Buka Daftar Sekolah”, jangan menyatakan Detail/Edit sekolah tertentu. Handoff pemilihan sekolah langsung hanya ditambahkan bila ada mekanisme existing yang cocok; tidak perlu membuat global selectedSchool store untuk kebutuhan tunggal ini.

Output: angka dapat ditindaklanjuti melalui daftar perhatian dan navigasi pengelolaan yang benar.

### Langkah 6 — Grafik dan sekolah terbaru

1. Reuse ApexCharts terpasang, tampilkan count pendaftaran enam bulan sebagai bar chart sederhana tanpa grafik 3D/dekorasi berlebihan.
2. Label bulan menggunakan zona/periode backend, misalnya Jun–Nov 2026; tooltip menampilkan jumlah sekolah terdaftar.
3. Axis count integer mulai nol; tidak menampilkan garis persentase/pertumbuhan yang tidak diminta.
4. Sediakan ringkasan/tabel teks untuk pembaca layar dan alternatif jika grafik tidak dapat dirender.
5. Tampilkan lima sekolah terbaru dari API, tanggal lokal platform dan fallback field kosong. Empty state jelas bila total sekolah nol.
6. Jangan menampilkan aktivitas administrator terbaru sebelum fitur System Log benar-benar tersedia. Tidak membuat dependency wajib ke planning System Log atau Build APK.

Output: informasi pertumbuhan dan pendaftaran terbaru berbasis data yang tersedia sekarang.

### Langkah 7 — Integrasi responsif dan aksesibilitas

1. Periksa grid kartu pada desktop/sidebar terbuka dan tertutup, tablet, serta mobile 320–390 px.
2. Periksa angka besar, nama sekolah panjang, daerah kosong, serta tanggal panjang agar tidak keluar kartu/tabel.
3. Teks/ikon status tetap jelas pada mode terang/gelap; warna bukan satu-satunya pembeda.
4. Tombol/tab pilihan/filter memiliki nama aksesibel, fokus keyboard, dan target klik memadai. Gunakan native button dan status loading yang dapat dipahami.
5. Loading/refresh tidak memindahkan fokus atau membuat halaman meloncat secara berlebihan.
6. Cleanup/abort request ketika unmount; jangan memulai polling/interval yang tidak dibutuhkan.

Output: Ringkasan dapat digunakan di berbagai layar tanpa mengubah header/sidebar atau desain sekolah.

### Langkah 8 — Tinjau diff dan dokumentasikan

1. Pastikan tidak ada perubahan pada perpanjangan langganan, billing, hak akses login, atau data sekolah sebagai efek samping statistik.
2. Tidak perlu seed/tab/menu baru. Jika registry berubah, jaga alias existing dan jangan memasukkan tab Statistik Sekolah yang belum diimplementasikan ke cakupan issue ini.
3. Pastikan tidak ada endpoint publik, field sensitif dalam response, query tidak dibatasi, atau agregasi di browser dari data pagination.
4. Catat file berubah, default rentang/zona yang digunakan, hasil tes, screenshot, dan batasan statistik.

Output: perubahan terarah pada Ringkasan dengan definisi yang dapat dipahami reviewer.

## 7. Rencana pengujian minimum

### Backend — jam dibekukan, data uji eksplisit

Gunakan asOf tetap dalam tes, tanpa bergantung jam mesin. Minimal kasus:

- Tidak ada sekolah: semua angka nol, daftar kosong, enam bucket bulan tetap tersedia.
- End null: total bertambah, unset bertambah, bukan aktif/expired/due.
- End sebelum asOf, tepat asOf, sesudah asOf hari sama, akhir bulan, serta tepat awal bulan berikutnya.
- Renewal early: start masa depan, end belum berakhir tetap masuk definisi aktif berdasarkan end yang tercatat.
- Pergantian November–Desember, Desember–Januari, Februari tahun kabisat, serta waktu sekitar tengah malam UTC yang sudah bulan berikutnya di zona platform.
- Invariant total = active + expired + unset; due <= active.
- Count daftar mode due/expired cocok jumlah keseluruhan mode, bukan jumlah items satu page.
- Urutan deterministik untuk dua sekolah dengan timestamp sama; pagination limit dan mode tidak valid ditolak.
- Enam bucket grafik berurutan dan bulan kosong nol; pendaftaran masa depan tidak dihitung pada grafik sampai asOf.
- Token sekolah/mobile dan tanpa autentikasi ditolak; payload response tidak memuat password, JWT secret, token, atau username yang tidak dibutuhkan.
- Pemeriksaan PostgreSQL untuk bucketing timezone/agregasi dan konsistensi query; mock Prisma saja tidak membuktikan SQL tanggal benar.

### Frontend

- Loading awal tidak menampilkan nol palsu; response nyata tampil dalam empat kartu dengan label dan format id-ID yang benar.
- Error awal, retry, refresh gagal dengan data lama, dan timestamp last updated bekerja.
- Pilih due/expired, ganti halaman, klik refresh, serta request stale tidak menimpa state terbaru.
- List kosong berbeda dengan error; field nama/daerah kosong aman dan label Hari ini benar.
- Chart enam bucket dan daftar terbaru memakai payload server tanpa menghitung ulang statistik global.
- Navigasi Buka Daftar Sekolah menemukan kelompok tab runtime, tidak menggunakan ID tetap, dan tetap menghormati navigation guard existing.
- Alias dashboard dan ringkasan membuka halaman yang sama tanpa placeholder/NotFound.

### Browser

- Desktop 1440 × 900 dengan sidebar terbuka/tertutup, mobile 390 × 844, lebar 320 px, mode terang/gelap, dan zoom 200%.
- Dataset kosong, angka besar, nama sekolah panjang, due hari ini, expired, serta end belum diatur.
- Tabel dapat discroll tanpa seluruh halaman overflow; kartu terbaca dan grafik memiliki alternatif teks.
- Keyboard/fokus, muat ulang, berpindah pilihan daftar, pagination, serta navigasi ke Daftar Sekolah.
- Bandingkan kartu dan daftar dengan query database uji pada asOf yang sama. Jangan hanya memeriksa bahwa komponen menampilkan angka.

### Perintah pemeriksaan

Dari Backend, sesuaikan pola dengan file tes nyata:

```powershell
npm.cmd run test -- --runInBand <pola-tes-ringkasan-yang-benar>
npm.cmd run build
```

Dari Frontend:

```powershell
npm.cmd run test -- <path-tes-ringkasan-dan-navigasi-yang-benar>
npm.cmd run build
```

Gunakan database uji terpisah untuk integration test. Jika menambah migrasi/index, jalankan prisma validate dan uji migrasi sesuai mekanisme repository. Jalankan tes terkait dan satu build final per aplikasi setelah perubahan selesai; jangan menambah dependency atau menjalankan formatter seluruh repository untuk perubahan ini.

Jika browser/DB uji/sesi administrator tidak tersedia, tulis BELUM DIVERIFIKASI untuk skenario terkait. Jangan mengklaim data benar hanya karena build berhasil.

## 8. Kriteria selesai

- [ ] Angka Metric/1,234 dan teks placeholder sudah diganti data nyata serta label Indonesia.
- [ ] Empat kartu mengikuti definisi yang sama dengan backend dan daftar perhatian.
- [ ] Periode jatuh tempo/zona/asOf jelas; default kalender tidak diklaim sebagai keputusan eksplisit pengguna.
- [ ] Null subscription ditampilkan sebagai belum diatur, tidak dianggap aktif/kedaluwarsa.
- [ ] Daftar perhatian due/expired, urutan, pagination, dan label Hari ini bekerja.
- [ ] Navigasi menuju Daftar Sekolah benar dan tidak mengarang aksi detail/edit.
- [ ] Grafik enam bulan serta lima sekolah terbaru memakai query backend yang benar.
- [ ] Error/loading/refresh/data lama dibedakan dengan jelas; tidak ada nol/data contoh palsu.
- [ ] Endpoint hanya dapat dibaca administrator platform dan tidak membawa field sensitif.
- [ ] Tidak mengubah semantik perpanjangan atau akses langganan aplikasi.
- [ ] Desktop/mobile/gelap/keyboard/zoom serta kasus batas waktu diuji.
- [ ] Tes dan build selesai, bukti browser tersedia, keterbatasan aktual dilaporkan.

## 9. Pelaporan dan rollback

Tambahkan laporan implementasi pada dokumen ini atau evidence terkait: file berubah, route/DTO final, definisi hitungan/zona, hasil tes/query verifikasi, screenshot desktop/mobile/gelap, dan pemeriksaan yang belum dilakukan. Ubah status DONE hanya jika hasil wajib terbukti.

Secara default fitur ini tidak mengubah data atau memerlukan tabel baru. Rollback mengembalikan hanya diff Ringkasan/API/client yang terkait dan mempertahankan registry/tab existing. Jika ada index additive, ikuti mekanisme migration rollback repository tanpa reset DB atau menghapus sekolah. Jangan mengubah langganan untuk membuat statistik terlihat benar.
