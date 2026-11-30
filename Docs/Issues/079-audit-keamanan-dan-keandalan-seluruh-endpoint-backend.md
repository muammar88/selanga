# Issue 079 — Audit keamanan dan keandalan seluruh endpoint backend Selanga

Tanggal: 29 November 2026.
Status: **IMPLEMENTED — source audit dan build final selesai; bukti runtime PostgreSQL/browser deployment tetap PARTIAL/BLOCKED seperti dicatat di evidence**.
Root repository: `D:\PROJECT\Selanga`.
Area utama: `Backend/src`; frontend/mobile disentuh hanya bila kontrak API yang diperbaiki memang mempunyai konsumen di sana.

## 1. Tujuan dan instruksi untuk AI pelaksana

Periksa **setiap endpoint backend yang benar-benar terdaftar**, temukan kelemahan dengan bukti, dan tangani bug yang terbukti dalam cakupan. Jangan menyatakan semua endpoint aman hanya karena ada decorator guard, unit test lulus, atau aplikasi berhasil dibuild.

Instruksi pelaksanaan:

1. Baca seluruh issue, AGENTS.md yang berlaku, source terkini, dan git status sebelum bekerja. Jangan menimpa perubahan pengguna.
2. Jangan terlalu banyak bertanya. Pilihan teknis rutin diselesaikan melalui source, pola repository, dan keputusan pengguna yang sudah tersedia.
3. Jika menemukan bug yang jelas dan perbaikannya mempertahankan kontrak yang sah, langsung perbaiki beserta tes regresi. Jangan berhenti pada daftar saran untuk pekerjaan yang sudah diotorisasi.
4. Pertanyaan hanya untuk keputusan material: perluasan/pengurangan kewenangan bisnis yang ambigu, perubahan kontrak publik yang tidak bisa dimigrasikan aman, perubahan data nyata, uang, signing/secret, atau akses eksternal yang belum tersedia. Gabungkan dalam satu daftar ringkas dan teruskan pemeriksaan independen.
5. Status autentikasi, tenant, dan ownership ditentukan server. Jangan menjadikan nilai role/sekolah_id/actor_id di browser sebagai sumber kewenangan.
6. Audit aktif menggunakan aplikasi dan database pengujian terisolasi. Jangan melakukan fuzzing, load test, exploit, pendaftaran, payout, penghapusan sekolah, atau build APK pada pelanggan/production.
7. Jangan menjalankan Docker lokal, Testcontainers, reset DB pelanggan, atau menggunakan credential production untuk tes. Reuse DB native/nonlokal pengujian yang telah diotorisasi.
8. Setelah pekerjaan utama, lakukan **tiga putaran audit** sesuai bagian 12. Bila masih ada yang belum dikerjakan dan dapat diselesaikan, **langsung kerjakan lalu periksa ulang bagian terdampak**.
9. **Build hanya satu tahap final setelah audit 1–3.** Jangan npm build pada setiap endpoint, kelompok fitur, atau putaran audit. Tes terarah/type-check boleh dilakukan sebelumnya.
10. Pembuatan dokumen ini bukan pelaksanaan audit, mutasi data, commit, push, atau deployment. Ikuti otorisasi pengguna pada sesi implementasi; push ke master dapat memicu deploy.

## 2. Baseline inventaris yang sudah diketahui

Pembacaan AST TypeScript serta relasi module dari AppModule pada saat penyusunan issue menemukan:

| Ukuran baseline | Jumlah |
| --- | ---: |
| File controller | 83 |
| Class controller yang terdaftar melalui module | 85 |
| Definisi handler/route API | 354 |
| Kombinasi HTTP method + URL yang unik | 353 |
| Definisi GET | 183 |
| Definisi POST | 79 |
| Definisi PUT | 38 |
| Definisi PATCH | 20 |
| Definisi DELETE | 34 |

Distribusi berdasarkan **folder pemilik source**, bukan klasifikasi izin/penerima:

| Folder/kelompok | Definisi route |
| --- | ---: |
| administrator | 78 |
| sekolah | 236 |
| mobile | 22 |
| public | 11 |
| update_profile | 6 |
| app.controller.ts | 1 |
| Total | 354 |

Jangan menganggap semua route di folder administrator hanya bisa diakses akun platform: SchoolNotificationsController berada di folder tersebut tetapi melayani admin sekolah. Jangan menganggap route dengan kata public selalu aman dibuka tanpa memeriksa data yang dikembalikan.

Baseline ini **belum menghitung route Swagger, static file serving, HEAD/OPTIONS otomatis framework sebagai handler bisnis terpisah**. Permukaan tersebut tetap diaudit pada bagian 6, Tahap H. Jika source berubah, hitung ulang dan jelaskan selisih; jangan memaksa jumlah tetap 354.

## 3. Temuan awal yang sudah terbukti dari source: route laporan umum bertabrakan

Kedua controller berikut mendefinisikan method/path yang sama:

```text
GET /sekolah/:uuid/laporan-umum
```

| Pemilik | File | Autentikasi |
| --- | --- | --- |
| Administrator platform | `Backend/src/administrator/laporan_umum/laporan_umum.controller.ts` | JwtAdminAuthGuard + AdminTabAccess('laporan_umum') |
| Dashboard sekolah | `Backend/src/sekolah/laporan_umum/laporan_umum.controller.ts` | JwtSekolahAuthGuard |

Keduanya terhubung ke module aplikasi. Ini bukti **duplikasi route dengan guard berbeda**, bukan bukti bahwa kedua jalur pasti dapat digunakan secara benar. Pengaruh aktual urutan registrasi harus dibuktikan pada HTTP test: handler lebih dulu dapat menutupi handler lain. Jangan menyimpulkan Nest akan memilih handler berdasarkan cookie atau mencoba guard berikutnya jika guard pertama menolak.

Perbaikan target yang paling kecil dan jelas:

- Pertahankan URL sekolah: `GET /sekolah/:uuid/laporan-umum`.
- Pindahkan URL administrator menjadi `GET /administrator/sekolah/:uuid/laporan-umum`.
- Update `Frontend/src/service/administrator/laporan_umum.ts` agar memanggil URL administrator baru.
- Pertahankan client sekolah di `Frontend/src/service/sekolah/laporan_umum.ts` dan halaman sekolah pada URL sekolah.
- Reuse LaporanUmumService existing; jangan menduplikasi query laporan.
- Jangan menambah fallback guard gabungan atau dua handler pada URL lama untuk menutupi benturan.
- Cari seluruh konsumen lain, dokumentasi, dan tes sebelum mengubah kontrak. Jika ada konsumen eksternal yang sudah diketahui membutuhkan URL administrator lama, catat kebutuhan migrasi yang konkret; jangan membuat alias bertabrakan lagi.

Tes wajib untuk perbaikan ini:

1. Admin platform berizin dapat membaca laporan sekolah yang dituju melalui URL administrator.
2. GROUP_USER tanpa grant laporan ditolak; dengan grant yang sah mengikuti kebijakan platform existing.
3. Admin sekolah A dapat membaca laporan A melalui URL sekolah; A tidak boleh membaca B.
4. Token sekolah tidak boleh memakai URL administrator dan token platform tidak memperoleh akses sekolah melalui route sekolah sebagai jalan alternatif.
5. Tanpa sesi ditolak pada kedua route; input UUID/tanggal invalid ditangani jelas.
6. Registrasi gabungan module menghasilkan satu handler untuk setiap kombinasi method/path, tanpa bergantung pada urutan import.

Jika hanya duplikasi ini yang dipecah tanpa perubahan route lain, jumlah definisi tetap 354 dan jumlah route unik menjadi 354. Ini ekspektasi rekonsiliasi, bukan target angka yang boleh dicapai dengan menghapus fitur lain.

## 4. Batas audit dan definisi selesai

Audit mencakup endpoint REST, controller pendukung upload/download, auth/refresh/MFA, profile, public PPDB, notifikasi, fee/pembayaran, school deletion, dan school app builds. Audit juga memeriksa middleware/guard/interceptor/filter/response serializer dan entry file statis yang memengaruhi endpoint.

Tidak termasuk pemindaian host/jaringan pihak lain, pentest server referensi SantrenSmart, upgrade framework massal, redesign frontend, menambah fitur baru, mengubah skema hak akses sekolah secara spekulatif, atau memaksa seluruh API memakai pola URL baru tanpa kebutuhan.

Selesai berarti seluruh handler punya hasil pemeriksaan dan bukti yang dapat ditelusuri. Temuan kritis/tinggi yang dapat diperbaiki sudah diperbaiki dan dites. Bagian yang butuh DB/browser/keputusan eksternal tetapi belum tersedia harus tetap BLOCKED/PARTIAL; jangan diubah menjadi PASS.

## 5. Artefak yang dibuat saat pelaksanaan

Buat folder `Docs/Issues/079-evidence/` pada sesi pelaksanaan. Gunakan sedikit artefak yang jelas:

1. `endpoint-inventory.json`: data inventaris terstruktur yang bisa dibandingkan sebelum/sesudah.
2. `endpoint-audit-matrix.md`: satu baris per definisi handler, termasuk route yang duplikat sampai diperbaiki.
3. `findings-and-verification.md`: temuan, reproduksi aman, perubahan, hasil tes, audit 1/2/3, dan keterbatasan.
4. `build-final.md`: target/source identity/perintah/exit code/count invocation; dibuat hanya saat build final benar-benar dilakukan.

Tidak perlu ratusan file log atau salinan command berulang. Jangan masukkan secret, cookie, token utuh, data siswa/pelanggan, dump DB, atau berkas upload nyata ke Git/evidence.

Kolom minimum setiap baris inventaris/matriks:

| Kolom | Isi yang diharapkan |
| --- | --- |
| ID | E001, E002, dst.; identitas tetap dipertahankan ketika route diperbaiki |
| Method dan URL penuh | Gabungan prefix controller + method, termasuk alias/version/host constraint bila ada |
| Pemilik | File:line, class, handler, module yang mendaftarkan |
| Pemakai | Platform ADMINISTRATOR/GROUP_USER, admin sekolah, pegawai, mobile, anonim; jangan digabung sebagai “login” saja |
| Data sasaran | Tenant, resource ID, owner ID, atau data publik yang diizinkan |
| Auth dan policy | Guard/strategy/decorator/cookie atau bearer, aturan grant/role/MFA yang benar-benar berlaku |
| Validasi | Param/query/body/file/limit/pagination/date dan field berbahaya yang ditolak |
| Read/write dan efek samping | DB/files/session/job/audit/external request yang bisa berubah |
| Risiko dan skenario | Pemeriksaan yang relevan, alasan yang tidak berlaku, prioritas |
| Bukti | Tes HTTP/service/DB atau source trace yang membuktikan kontrol; jangan “sudah dicek” tanpa referensi |
| Status | TODO, IN_PROGRESS, PASS, FAIL, BLOCKED; NOT_APPLICABLE hanya per kontrol dengan alasan |
| Temuan dan perbaikan | ID finding, file perubahan, hasil verifikasi sesudahnya |

Semua endpoint wajib punya baris. NOT_APPLICABLE untuk upload pada endpoint tanpa file diperbolehkan; NOT_APPLICABLE untuk seluruh endpoint karena sulit dites tidak diperbolehkan.

## 6. Urutan pengerjaan

### Tahap A — Baseline, inventaris, dan aplikasi uji

1. Baca aturan repository dan jalankan git status --short. Pertahankan perubahan pengguna dan file upload yang sudah berstatus terhapus sebelum pekerjaan ini.
2. Inspeksi AppModule, semua module imports/controllers, main.ts, Swagger setup, static module, guard, dan interceptor global.
3. Buat alat inventaris kecil memakai TypeScript compiler API yang sudah terpasang atau mekanisme introspeksi Nest yang sesuai. Jangan hanya menghitung baris rg karena komentar, class ganda, array path, dan controller tidak terdaftar dapat menyesatkan.
4. Gabungkan route prefix + method. Periksa alias decorator, array route, controller object path, inheritance, host/version, RouterModule, dan dynamic registration bila benar-benar ada. Ekspresi yang tidak bisa diselesaikan harus dilaporkan; jangan diam-diam dihitung nol.
5. Cocokkan AST dengan module graph dan, bila lingkungan tersedia, route registration aplikasi pengujian. Runtime lama production bukan bukti source lokal terbaru sudah dirilis.
6. Cari duplicate method/path, padanan pola parameter (`:uuid` dan `:sekolah_uuid` bisa memiliki bentuk URL yang sama), dan shadowing static route oleh parameter seperti `:id`.
7. Buat fixture aktor: anonim; admin platform; GROUP_USER diberi/tidak diberi grant; admin sekolah A/B; pegawai A/B dengan grup berbeda; akun nonaktif; mobile dengan hak sah/tidak sah. Jangan memakai akun production atau memilih admin berdasarkan ID tertentu.
8. Fixture data memakai minimal tenant A dan B dengan record yang sengaja berbeda. ID resource tenant B harus diketahui dalam tes agar serangan mengganti ID benar-benar diuji.
9. Periksa konfigurasi DB/runner integration. Catat bahwa target adalah DB disposable/native/nonlokal uji; jangan reset database yang tidak diverifikasi.

Hasil: inventaris lengkap, rekonsiliasi angka baseline, matriks awal, dan fixture yang dapat dipakai ulang.

### Tahap B — Selesaikan duplikasi route terlebih dahulu

1. Implementasikan pemisahan route laporan umum bagian 3.
2. Update client administrator dan tes; client sekolah tetap memakai route sekolah.
3. Gunakan HTTP test yang memasang kedua controller/module sekaligus dengan guard sebenarnya. Jangan mengganti kedua guard menjadi always-true dalam bukti otorisasi.
4. Uji urutan registrasi dan assertion route unik, lalu perbarui inventaris. Tambahkan regresi agar route duplikat ini tidak muncul lagi.
5. Jika inventaris menemukan benturan lain, lakukan analisis konsumen dan pemilik serupa sebelum memperbaikinya.

Hasil: tidak ada route bisnis yang bergantung pada guard mana yang kebetulan terdaftar lebih dahulu.

### Tahap C — Autentikasi, role, dan hak akses per endpoint

Lakukan untuk **setiap endpoint**, bukan hanya auth controller:

1. Tentukan apakah endpoint memang publik atau memerlukan sesi. Endpoint publik sah tidak diberi guard sembarangan; periksa batas datanya.
2. Untuk endpoint privat, uji tanpa sesi, token rusak/kedaluwarsa, dan jenis sesi salah (platform/sekolah/pegawai/mobile). Cookie yang berbeda tidak boleh tertukar.
3. Trace JWT signature, issuer/audience/type/version dan status account/session sesuai implementasi masing-masing. Jangan menganggap semua jenis token memiliki field yang sama.
4. Periksa refresh/logout/MFA challenge/setup/recovery/password change agar token lama/challenge yang sudah dicabut tidak menghidupkan akses kembali. Uji replay yang relevan dan rate limit mekanisme sensitif.
5. Untuk platform, pastikan JwtAdminAuthGuard dan AdminAccessPolicyService mengklasifikasikan semua handler termasuk endpoint helper/file/status. Grant pada halaman baca tidak boleh tanpa sengaja memberi akses mutasi uang atau sekolah lain.
6. Untuk sekolah, JwtSekolahAuthGuard menerima role admin dan pegawai pada strategy existing. Periksa kebutuhan role/tenant guard tambahan untuk route yang memang admin-only. Kehadiran JwtSekolahAuthGuard saja bukan bukti admin-only.
7. Untuk pegawai/mobile, periksa batas data sendiri, izin laporan/kepala sekolah, kelas/jadwal/grup yang benar. Jangan menganggap semua pegawai boleh mengakses seluruh resource tenant.
8. Jangan membuat role baru atau mengubah hak bisnis ambigu hanya untuk menutup audit. Catat expected behavior yang belum jelas sebagai keputusan material dan lanjutkan area lain.

Hasil: setiap baris matriks mempunyai model aktor dan denial/success yang spesifik.

### Tahap D — Isolasi tenant, ownership, dan kebocoran data

1. Cocokkan UUID tenant pada route dengan identitas terautentikasi ketika aktor hanya berhak satu tenant. Periksa variasi nama param uuid/sekolah_uuid/sekolah_id.
2. Telusuri hingga Prisma query: query record tidak cukup `where: { id }` apabila ID berasal dari pengguna dan resource harus tenant-scoped. Periksa nested connect/update/delete dan seluruh ID array.
3. Uji IDOR: login A → ganti UUID route ke B; route tetap A → ganti resource ID menjadi milik B; ganti ID di body/query/nested relation; gunakan endpoint detail/export/options/count/file alternatif.
4. List, search, summary, pagination count, dropdown options, laporan, dan download harus memakai scope konsisten. Respons count/aggregate juga dapat membocorkan data walau list difilter.
5. Endpoint multi-tenant administrator harus menegakkan policy platform, lalu memakai sekolah sasaran yang tervalidasi; jangan secara keliru membatasi admin platform ke tenant akun sekolah fiktif.
6. Periksa select/DTO/serializer agar password hash, JWT secret, refresh token, TOTP/recovery, storage path internal, dan data pribadi yang tidak dibutuhkan tidak keluar dari list/detail/error/log.
7. Public PPDB/landing/berita hanya mengeluarkan data yang memang publik; gunakan fixture data sensitif untuk membuktikan field tersebut tidak ikut response.
8. 403/404 mengikuti kontrak yang tepat. Untuk resource asing yang keberadaannya perlu disembunyikan, kembalikan 404 tanpa metadata record; jangan menghapus kemampuan operator mendiagnosis error melalui log aman.

Hasil: bukti positive dan negative per resource/tenant, bukan sekadar UUID valid.

### Tahap E — Validasi input dan kontrak respons

1. Param ID/UUID, query pagination, tanggal/waktu, enum, durasi, nominal, boolean dan nested arrays harus divalidasi dengan tipe serta batas yang relevan.
2. Periksa whitelist dan field kewenangan: is_active/system_role/security_version/actor_id/sekolah_id/status confirmed/read_at tidak boleh bebas diubah lewat mass assignment. Jika field memang bagian kontrak administrator, validasi policy dan transisinya.
3. PATCH harus membedakan field tidak dikirim, null, string kosong, dan array kosong; jangan menghapus relasi atau password akibat input yang tidak dimaksudkan.
4. Pagination dibatasi, sorting/filter hanya field yang diizinkan. Cegah query yang mengunduh seluruh tabel padahal diminta satu halaman, terutama nested allocations/recipients/logs.
5. Cari raw SQL dan pastikan parameter binding; jangan membangun SQL/ORDER BY dari string request tanpa allowlist. ORM dipakai bukan alasan melewatkan raw query.
6. Periksa tanggal valid, urutan from/until, batas eksklusif, zona waktu, dan kalender perpanjangan existing. Jangan mengubah aturan bisnis tanggal tanpa bukti kesalahan.
7. Nominal uang memakai integer rupiah Decimal/string; tidak memakai float atau Number untuk saldo. Pastikan nilai besar, negatif, nol, notasi eksponen, NaN dan overflow ditangani sesuai kontrak.
8. Periksa TransformInterceptor, HttpExceptionFilter, response serializer, file stream/@Res agar status HTTP/envelope/body benar. Error internal tidak boleh mengeluarkan query SQL/credential/stack mentah kepada client.
9. Jaga kompatibilitas konsumen. Perubahan error/envelope global perlu tes regresi luas yang relevan; jangan menormalisasi seluruh API sebagai refactor terpisah tanpa kebutuhan audit.

Hasil: input buruk ditolak sebelum efek samping dan respons tidak membocorkan data.

### Tahap F — Upload, download, file statis, dan proses eksternal

1. Inventaris semua upload/download, proof pembayaran, dokumen PPDB, foto/logo, build log/APK, dan operasi delete file.
2. Uji ukuran/jumlah file, MIME versus isi aktual, nama file, extension, absolute/relative traversal, encoded separator, dan ID tenant asing. Jangan mempercayai originalname sebagai path.
3. Path hasil resolve harus berada di root storage yang benar; ownership/izin dicek sebelum read/write/delete. Symlink diuji bila operasi filesystem/lingkungan benar-benar dapat membuat atau mengikutinya.
4. Berkas privat tidak boleh diakses lewat static /public, alias route, URL encoding, direktori backup, atau cache publik. Periksa PpdbPublicFilesMiddleware/ServeStaticModule beserta direct HTTP test.
5. File response privat memerlukan policy/tenant yang sama dengan API metadata. Periksa cache headers, content disposition, content type, dan nama unduhan agar tidak menjalankan konten aktif dari origin aplikasi.
6. Endpoint yang mengambil URL eksternal, memeriksa domain, atau menghubungi layanan lain diperiksa untuk SSRF/redirect/internal address hanya jika ada operasi jaringan terkait. Gunakan server stub lokal uji, bukan scanning jaringan production.
7. Endpoint yang memulai build/process harus menggunakan argumen aman dan allowlist; jangan interpolasi request ke shell. Periksa cancel/download/log dan snapshot/signer, bukan hanya enqueue.
8. Kegagalan DB/file upload tidak meninggalkan sukses palsu, file yatim tak terkendali, atau penghapusan file record lain. Reuse lifecycle/rollback file yang cocok.

Hasil: data privat tidak dapat dibaca/diubah melalui jalur file alternatif.

### Tahap G — Transaksi, concurrency, dan invariant bisnis

Prioritaskan semua route yang mengubah uang, periode, keanggotaan, status penting, atau menghapus data:

1. Pembayaran langganan, pembayaran SPP, fee broker/payout/void: idempotency, unique constraint, snapshot nominal, sisa tidak negatif, duplicate submit dan replay requestKey.
2. Konfirmasi pembayaran: status/periode/fee/pesan otomatis yang memang aktif/audit harus mengikuti transaction boundary sebenarnya. Jangan mengaktifkan pemicu pesan yang belum disepakati hanya untuk melengkapi skenario tes.
3. Hak akses/grup/akun: group assignment versus group deletion, pencabutan sesi, administrator terakhir, dan FK yang menjaga histori. Ikuti role model yang benar-benar disetujui.
4. Presensi/izin/jadwal/tahun ajaran/PPDB migration: duplikasi, overlap, aktif tunggal, dan cross-tenant nested references sesuai invariant fitur existing.
5. Penghapusan sekolah: lock tenant, deletion_requested_at, perlindungan fee/history, race dengan confirm/upload/build, serta cleanup file/job. Jangan memakai data pelanggan untuk reproduksi.
6. School app builds: worker claim tunggal, retry/cancel, versionCode, snapshot immutability, signer, lifecycle output/log dan download terotorisasi. Simulasi toolchain boleh untuk audit API; jangan menganggapnya APK runtime nyata.
7. Uji race penting memakai PostgreSQL nyata yang terisolasi. Mock yang selalu menghasilkan satu transaksi tidak membuktikan lock/unique/Serializable benar.
8. Tangani conflict/serialization/deadlock sesuai pola repository: bounded retry yang aman atau 409 yang bisa dicoba ulang, bukan 500 tak terkendali dan bukan retry tanpa batas.
9. Audit log mencatat actor/target/outcome benar tanpa secret. Record gagal tidak dicatat sebagai berhasil, dan endpoint read biasa tidak mengubah status bisnis diam-diam.

Hasil: request ulang/bersamaan tidak menggandakan efek, melewati ownership, atau merusak data.

### Tahap H — Permukaan noncontroller dan konfigurasi lintas endpoint

1. Tinjau main.ts/AppModule untuk CORS, cookie, trust proxy, ValidationPipe, ThrottlerModule, filter/interceptor global, static serving dan Swagger.
2. Deklarasi ThrottlerModule saja belum membuktikan rate limit aktif. Cari guard/config penerapannya dan uji limit relevan pada login/refresh/MFA/public submission/aksi mahal dengan batas aman di fixture.
3. Untuk sesi cookie, periksa SameSite/Secure/HttpOnly dan risiko CSRF pada mutasi. CORS bukan bukti perlindungan CSRF. Cocokkan origin domain/subdomain sah sekolah dan jangan memutus klien mobile/bearer yang memang tidak memakai browser cookie.
4. Trust proxy hanya mengikuti topologi deployment yang sah; jangan mempercayai forwarded IP/host dari sembarang klien untuk allowlist/rate limiting/domain tenant.
5. Periksa Swagger/documentation-json/static endpoints untuk autentikasi dan kebocoran informasi. Route otomatis framework dicatat terpisah dari jumlah handler bisnis.
6. Redaksi logging request/error harus menutup password/token/MFA/body sensitif/berkas privat. Jangan menonaktifkan semua observability sebagai pengganti redaksi.
7. Tentukan kontrol global versus lokal berdasarkan pemilik invariant. Jangan memasang satu guard global yang mematikan public API atau memperbolehkan semua role agar regresi cepat hilang.

Hasil: endpoint tidak aman melalui alias/middleware/config walaupun controller utamanya sudah benar.

## 7. Checklist minimum per endpoint

Untuk setiap E-ID, jawab pertanyaan berikut di matriks. Bukti yang sama dapat direferensikan beberapa endpoint bila invariant dan pemilik kontrol memang sama, tetapi tiap baris tetap diperiksa.

| Kontrol | Pertanyaan wajib |
| --- | --- |
| Registrasi | Route aktif? Duplikat, alias, prefix, parameter shadowing? |
| Auth | Publik atau privat? Token/cookie salah tipe ditolak? |
| Role/grant | Aktor sah/tidak sah dibedakan? Helper route tidak membuka privilege lain? |
| Tenant/owner | Route/resource/nested IDs terikat tenant/owner yang benar? |
| Input | Param/query/body/file tervalidasi dan bounded? |
| Output | Hanya field yang diperlukan, error/secret tidak bocor? |
| Efek samping | Read tidak mengubah state tanpa kontrak; mutasi atomik/idempotent bila diperlukan? |
| Concurrency | Unique/lock/FK/transisi status benar untuk jenis operasi ini? |
| Resource abuse | Pagination, body/file/process, rate limit/timeout sesuai risiko? |
| Kompatibilitas | Client yang sah tetap bekerja sesudah perubahan? |
| Bukti | Skenario sukses dan penolakan relevan benar-benar diverifikasi? |

Jangan menulis 354 salinan test boilerplate. Gunakan fixture/table-driven test untuk policy dan endpoint yang polanya sama, lalu tes service/query/DB spesifik untuk invariant masing-masing. Shared guard test tidak menggantikan pengecekan bahwa setiap handler benar-benar memakai guard tersebut dan service-nya scoped.

## 8. Prioritas temuan dan cara memperbaikinya

| Prioritas | Contoh dampak | Penanganan |
| --- | --- | --- |
| P0/Kritis | Bypass auth dengan dampak luas, secret/key terbuka, eksekusi perintah arbitrary, kerusakan uang/data massal | Hentikan jalur uji berbahaya; buat reproduksi terisolasi, perbaiki akar sebab segera; koordinasikan remediation secret/data nyata bila diperlukan |
| P1/Tinggi | IDOR tenant lain, eskalasi role, file privat dapat diunduh, double payout/overpayment, delete di luar hak | Perbaiki sebelum merilis endpoint terkait dan tambah regresi denial/concurrency |
| P2/Sedang | Route bentrok/fitur sah tertutup, validasi atau limit dapat disalahgunakan dengan dampak terbatas, state race | Perbaiki dalam issue, buktikan kontrak dan regresi |
| P3/Rendah | Dokumentasi/evidence tidak konsisten atau kontrol minor tanpa dampak langsung terbukti | Rapikan setelah risiko tinggi; jangan membesar-besarkan sebagai exploit |

Severity ditentukan dampak/reproduksi, bukan nama kategori. Tidak semua missing decorator adalah bypass; tidak semua 500 adalah kebocoran data. Jangan menandai endpoint sebagai vulnerable tanpa membuktikan batas yang dilanggar.

Setiap finding menyimpan: E-ID terkait, expected/actual, precondition, langkah reproduksi tanpa secret, dampak, akar masalah, perbaikan, tes sebelum/sesudah, serta risiko migrasi/kompatibilitas.

## 9. File kunci untuk memulai penelusuran

- Registrasi: `Backend/src/app.module.ts`, `Backend/src/main.ts`, semua `*.module.ts` dan `*.controller.ts`.
- Platform: `administrator/common/guards/jwt-auth.guard.ts`, `administrator/common/strategies/jwt.strategy.ts`, `administrator/common/admin-access-policy.service.ts`, `administrator/common/admin-navigation.service.ts`, auth/user/user-groups.
- Sekolah: `sekolah/common/guards/jwt-auth.guard.ts`, `jwt-pegawai-auth.guard.ts`, strategy jwt-sekolah, auth/auth_pegawai, current-sekolah decorators.
- Mobile: `mobile/common/guards/jwt-auth.guard.ts`, strategy jwt-mobile dan auth/session service.
- Data/file: `common/service/school-tenant-policy.ts`, `common/interceptors/school-tenant-write.interceptor.ts`, `common/security/ppdb-public-files.*`, upload/download controller/service.
- Transaksi berisiko: subscription-payments, brokers, pembayaran_spp, presensi/permit/jadwal/tahun_ajaran, school-deletion, school-app-builds/mobile-build.
- Respons/log: `common/interceptors/transform.interceptor.ts`, `logging.interceptor.ts`, `sekolah/common/interceptors/activity-logger.interceptor.ts`, `common/filters/http-exception.filter.ts`, entity serializers.
- Konsumen laporan awal: `Frontend/src/service/administrator/laporan_umum.ts` dan `Frontend/src/service/sekolah/laporan_umum.ts`.

Daftar ini titik awal, bukan whitelist cakupan. Semua E-ID di inventaris tetap harus diaudit meskipun foldernya tidak disebut.

## 10. Pengujian dan perintah verifikasi

Jalankan tes terarah sesuai perubahan. Source/runner dapat berbeda saat pelaksanaan; periksa terlebih dahulu dan catat command final. Jangan mengklaim suite lulus jika tidak ada test yang ditemukan atau tes penting di-skip.

Dari `D:\PROJECT\Selanga\Backend`:

```powershell
npx.cmd prisma validate
npx.cmd tsc --noEmit -p tsconfig.build.json
npx.cmd jest --runInBand --runTestsByPath <file-tes-yang-benar-benar-diubah>
```

Placeholder `<file-tes-yang-benar-benar-diubah>` wajib diganti, bukan ditempel literal. Untuk banyak file, berikan daftar path eksplisit agar pipe/regex tidak ditafsirkan shell Windows sebagai command lain.

Runner existing yang perlu diperiksa:

- Unit src mengikuti konfigurasi Jest pada Backend/package.json.
- `Backend/test/jest-e2e.json` untuk pola e2e-spec; periksa rootDir/moduleNameMapper sebelum menaruh tes baru.
- `Backend/test/jest-seeds.json` untuk regresi registrasi/seed bila source terkait disentuh.
- Runner integration fitur seperti `jest-presensi-integration.json`, `jest-permit-integration.json`, `jest-subject-schedule-integration.json`, dan lainnya hanya dijalankan pada DB uji terisolasi yang sesuai.

Jika audit membutuhkan runner HTTP/PostgreSQL baru karena runner existing tidak mencakup kasus lintas module, buat yang paling kecil mengikuti pola repository. Jangan menyebut file `jest-integration.json` seolah sudah tersedia ketika belum ada.

Gunakan Nest TestingModule/Supertest yang sudah terpasang, boot aplikasi test dengan ValidationPipe/filter/interceptor yang relevan. Tes otorisasi tidak boleh override guard menjadi selalu lolos; dependency eksternal boleh di-stub agar pengujian aman.

Jika kontrak client frontend berubah, dari `Frontend` jalankan Vitest terarah pada service/halaman terkait dan type-check. Jika source Mobile berubah, gunakan analyze/test terarah yang relevan; jangan menambah APK release build sebagai syarat audit REST biasa.

Catat exit code, jumlah tes, skip dan alasannya. Kegagalan baseline dipisahkan dari regresi baru berdasarkan bukti; jangan otomatis menyebut semua error “baseline”. Jangan formatter/lint autofix seluruh repo.

## 11. Gerbang perbaikan dan perubahan data

1. Kontrol shared boleh diperluas bila invariant memang dimiliki bersama; tambahkan regresi untuk seluruh keluarga pemanggil yang terdampak.
2. Perbaikan harus mencakup source, DTO/query/serializer, dan client yang nyata diperlukan. Jangan menambal UI untuk menutupi API yang masih terbuka.
3. Jangan mengubah data produksi atau menghapus histori sebagai cara memperbaiki konsistensi. Jika perlu migration/backfill, buat additive migration dan dry-run pada data uji, dengan rencana rollback yang dapat ditinjau.
4. Menemukan secret yang pernah bocor memerlukan pencabutan/rotasi terkoordinasi; jangan menulis secret ke evidence atau menggantinya sembarangan. Pisahkan perbaikan kode dari remediation data/credential nyata yang membutuhkan pemilik.
5. API kompatibilitas baru hanya ditambahkan jika konsumen sah memerlukannya. Jangan mempertahankan alias yang memberikan celah agar “tidak breaking”.
6. Issue 078 dan planning lama dipakai sebagai kontrak fitur yang ada, bukan bukti fitur aman. Keputusan bisnis 078 yang masih terbuka tidak boleh diselesaikan sendiri lewat audit ini.

## 12. Tiga putaran audit setelah pemeriksaan/perbaikan utama

### Audit 1/3 — Kelengkapan dan kontrak

1. Cocokkan seluruh E-ID dengan source/module graph terbaru dan bukti. Tidak boleh ada endpoint hilang dari matriks.
2. Periksa autentikasi/aktor/tenant/input/output dan consumer compatibility untuk semua baris.
3. Pastikan duplicate route laporan umum terselesaikan dengan HTTP test gabungan, bukan hanya nama class berubah.
4. Jika ada endpoint baru placeholder, belum ditelusuri, atau tes yang belum dibuat dalam cakupan, langsung kerjakan dan verifikasi.

### Audit 2/3 — Upaya bypass dan kegagalan

1. Telusuri ulang negative cases lintas tenant/role/token, nested IDs, file paths, session replay, dan helper/download alternatif.
2. Uji concurrency/idempotency/rollback pada operasi uang/data penting dengan PostgreSQL uji nyata.
3. Periksa jalur error, log, cache, resource limit, dan middleware/static sehingga tidak ada bypass di luar handler utama.
4. Temuan yang terbukti langsung diperbaiki; ulangi hanya tes yang terdampak dan belum punya bukti.

### Audit 3/3 — Regresi dan bukti akhir

1. Baca lagi seluruh matriks, bukan hanya temuan audit 2. Pastikan perbaikan tidak membuka fitur/tenant lain atau merusak klien sah.
2. Rekonsiliasi jumlah route sebelum/sesudah, alias/migration status, finding terbuka, skip tes, dan blocker lingkungan.
3. Verifikasi temuan audit 1/2 benar-benar tertutup dengan bukti, bukan sekadar ditandai PASS.
4. Jika masih ada pekerjaan yang dapat diselesaikan, langsung kerjakan dan cek area terdampak dalam putaran ini. Tidak perlu memulai ulang tiga audit dari awal.

Pada ketiga audit: **jangan menjalankan build produksi**. Tes/type-check boleh diulang hanya jika ada perubahan atau kekurangan bukti; jangan rerun seluruh suite tiga kali tanpa kebutuhan. Blocker eksternal dicatat spesifik dan pekerjaan independen tetap dituntaskan.

## 13. Satu tahap build final

Setelah audit 1–3 selesai dan source stabil:

1. Jika tidak ada kode yang berubah dan pekerjaan benar-benar audit baca saja, build baru tidak diperlukan. Jangan mengarang artefak baru atau klaim deploy.
2. Jika backend berubah, jalankan `npm.cmd run build` **sekali dari Backend** pada tahap final.
3. Jika frontend client ikut berubah, jalankan `npm.cmd run build` **sekali dari Frontend** pada tahap yang sama. Backend dan frontend adalah target terpisah; masing-masing sekali, bukan tiga kali mengikuti audit.
4. Tidak ada Docker image build, APK/AAB, atau deploy production hanya untuk memverifikasi audit endpoint. Image release mengikuti sesi rilis yang memang diotorisasi.
5. Bila build gagal, analisis/perbaiki akar sebab, jalankan tes terdampak, lalu retry hanya target yang perlu. Catat semua invocation termasuk gagal; jangan menyebut beberapa percobaan sebagai satu.
6. Perubahan source setelah build membuat bukti artefak terkait stale; jangan deploy build lama untuk source baru. Hindari perubahan yang tidak perlu setelah tahap final.

## 14. Acceptance criteria dan format laporan akhir

- [ ] Inventaris semua route aktif lengkap, termasuk alias/duplikasi dan module pemilik; jumlah terbaru direkonsiliasi dengan baseline 354 definisi/353 unik.
- [ ] Setiap endpoint punya baris matriks dengan aktor, tenant/resource, validasi, efek samping dan bukti.
- [ ] Route laporan umum platform/sekolah terpisah dan kedua konsumen sah tetap berfungsi.
- [ ] Auth/role/grant/tenant/ownership diperiksa server-side, termasuk opsi/list/count/export/file/helper endpoint.
- [ ] Public API dibuktikan tidak membocorkan data privat; API privat menolak token/role/tenant salah.
- [ ] Input, file/network/process, error/log, CSRF/cookie/CORS dan rate/resource limit diperiksa sesuai relevansi nyata.
- [ ] Invariant uang, idempotency, FK/lock, concurrency dan rollback operasi berisiko memiliki bukti yang tepat.
- [ ] Semua P0/P1 yang dapat diperbaiki dalam cakupan sudah diperbaiki dan dites; yang terblokir tidak disamarkan PASS.
- [ ] Perubahan client/schema/migration minimal dan kompatibel; data produksi tidak dijadikan fixture.
- [ ] Audit 1/3, 2/3, 3/3 punya catatan temuan → perbaikan → hasil, tanpa build per putaran.
- [ ] Satu tahap build final per target yang berubah, atau alasan build tidak diperlukan; invocation/retry dicatat jujur.
- [ ] Tidak ada secret/data pelanggan/berkas privat masuk evidence; perubahan pengguna tetap utuh.

Laporan akhir harus membedakan:

1. **Cakupan:** jumlah handler/URL unik yang benar-benar diaudit, sisa TODO/BLOCKED, dan permukaan noncontroller yang ditinjau.
2. **Temuan:** jumlah per severity, daftar terpenting beserta E-ID/lokasi/reproduksi aman, mana sudah diperbaiki dan mana belum.
3. **Bukti:** tes HTTP/unit/PostgreSQL, type-check/build, skip/failure nyata, dan status tiga audit.
4. **Batas kesimpulan:** source lokal terverifikasi tidak berarti seluruh production aman atau sudah terdeploy. Tidak ada jaminan “bebas celah” hanya dari audit terbatas ini.

Status DONE hanya jika seluruh cakupan material terpenuhi dan temuan wajib sudah ditangani; selain itu PARTIAL dengan daftar konkret. Dokumen issue yang baru ditulis tetap PLANNED, bukan laporan audit selesai.
