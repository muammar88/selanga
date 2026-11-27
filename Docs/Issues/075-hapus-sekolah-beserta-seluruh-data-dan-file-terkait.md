# Issue 075 — Hapus sekolah beserta seluruh data dan file terkait

Tanggal 27 November 2026.
Status **PARTIAL** — implementasi, migration, PostgreSQL native, audit, dan build final selesai; bukti browser terautentikasi belum tersedia.
Root kerja `D:\PROJECT\Selanga`.
Terkait issue 073 dan pemisahan worker builder pada issue 074.
Audit implementasi **3/3 selesai**, ditambah dua putaran regresi follow-up untuk envelope API, junction cleanup, logo/ikon legacy, dan shared-reference canonical path. Build final dijalankan tiga tahap karena source berubah: total lima invocation Backend/Frontend. Build Docker/APK tidak diperlukan.

## 1. Permintaan pengguna dan hasil akhir

Administrator harus dapat menghapus sekolah meskipun sekolah memiliki siswa, pegawai, pembayaran, langganan, atau riwayat build APK. Seluruh data operasional dan file milik sekolah tersebut ikut dihapus permanen. Data sekolah lain dan data platform bersama tetap tersedia.

Kasus awal adalah `DELETE /sekolah/1` yang saat ini menghasilkan Conflict dengan pesan `Sekolah memiliki riwayat pembayaran, langganan, atau build yang harus dipertahankan.` Setelah perbaikan, keberadaan riwayat tersebut menjadi bagian pekerjaan penghapusan.

Keputusan default issue ini mempertahankan satu catatan System Log Administrator tentang tindakan penghapusan, dengan snapshot identitas sekolah dan administrator. Catatan tersebut tidak mempertahankan data operasional sekolah atau foreign key ke sekolah yang telah dihapus. Keputusan ini mengikuti usulan diskusi sebelumnya dan harus disebut dalam laporan akhir agar pengguna dapat memverifikasinya.

## 2. Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, git status, dan diff sasaran sebelum mengedit. Pertahankan pekerjaan pengguna yang sudah ada.
2. Kerjakan semua bagian dalam cakupan sampai selesai. Jika menemukan requirement belum dikerjakan, langsung kerjakan lalu verifikasi. Jangan berhenti pada daftar saran atau placeholder.
3. Jangan terlalu banyak bertanya. Gunakan keputusan default issue, pola existing, dan penilaian teknis untuk pilihan rutin. Pertanyaan hanya untuk keputusan material yang belum diotorisasi, akses/secret yang belum tersedia, penghapusan data nyata, atau deploy/publikasi.
4. Implementasi dan pengujian pada fixture uji terisolasi termasuk cakupan. Penghapusan sekolah/data pengguna nyata tetap memerlukan otorisasi konkret saat pelaksanaan.
5. Wajib melakukan tiga putaran audit setelah implementasi. Pada setiap putaran, perbaiki temuan langsung dan ulangi pemeriksaan yang terdampak.
6. Build hanya dilakukan satu kali dalam satu tahap final setelah ketiga audit selesai. Jangan build pada setiap fitur atau setiap audit.
7. Dilarang menggunakan Docker lokal untuk testing, termasuk Docker build/run/compose dan Testcontainers. Gunakan proses native dan PostgreSQL uji terisolasi.
8. Telusuri pemilik data dan invariant sebelum mengubah schema. Reuse controller/service, Prisma transaction, audit service, worker APK, serta penyimpanan existing yang cocok.
9. Jangan menghapus seluruh direktori uploads/private root, menjalankan TRUNCATE, menonaktifkan foreign key, atau menjalankan resetdb sebagai cara mengimplementasikan hapus satu sekolah.
10. Jangan mengklaim DONE saat pengujian relasi database nyata atau skenario kegagalan material belum terbukti. Catat blocker dan selesaikan bagian independen terlebih dahulu.

## 3. Temuan awal yang harus diperbaiki

| Temuan terverifikasi melalui pembacaan kode | Lokasi | Dampak |
| --- | --- | --- |
| Logo dihapus sebelum `prisma.sekolah.delete()` berhasil. | `Backend/src/administrator/sekolah/sekolah.service.ts`, method `remove()` | Jika database menolak delete, sekolah tetap ada tetapi logo dapat sudah hilang. |
| P2003 diterjemahkan menjadi larangan menghapus sekolah bersejarah. | Service yang sama | Permintaan pengguna belum terpenuhi. |
| Banyak foreign key sekolah memakai Restrict/default, termasuk data pembayaran/langganan/build. | `Backend/prisma/schema.prisma` | Delete parent langsung tidak cukup. |
| Beberapa tabel anak tidak memiliki FK langsung ke Sekolah. | `ImagePhoto`, `BeritaTag`, `AgendaTag`, serta tabel SPP | Mengandalkan cascade langsung dari Sekolah berisiko melewatkan data. |
| `SppIntallmentInfo` dan `SppPayment` memiliki `sekolah_id` tanpa relation langsung ke Sekolah. | Schema Prisma | Data tersebut perlu ditangani eksplisit. |
| Logs sekolah dan administrator memakai tabel `Logs` yang sama. | Schema dan `AuditLogService` | Kebijakan hapus log harus membedakan scope dan menjaga catatan tindakan penghapusan. |
| Build berjalan pada proses worker mandiri dan filesystem dapat dibagi antarkontainer. | `Backend/src/mobile-build`, issue 074 | Penghapusan row saja tidak menghentikan kompilasi atau publikasi file. |
| Konfirmasi UI hanya menanyakan penghapusan sekolah. | `Frontend/src/modules/Administrator/Daftar_sekolah/Daftar_sekolah.vue` | Dampak penghapusan seluruh data belum dijelaskan. |

Verifikasi kembali lokasi dan perilaku ketika mulai implementasi karena issue 073/074 dapat mengubah kode.

## 4. Kontrak perilaku dan batas kepemilikan

- Hapus seluruh data tenant, termasuk akun/sesi sekolah dan mobile, siswa/orang tua, pegawai, akademik, absensi, SPP, PPDB, konten, konfigurasi, langganan, pembayaran langganan, log sekolah, dan build sekolah.
- Hapus file privat/publik yang dimiliki tenant, termasuk bukti pembayaran, dokumen PPDB, foto, logo/icon, gambar bangunan sidebar, source snapshot, workspace, APK, dan build log.
- Pertahankan Admin platform, MFA/sesi Admin platform, Site, seed menu/tab/submenu, WorkDay/JabatanDefault atau master bersama lain berdasarkan kepemilikan aktual.
- File seed/default yang dipakai bersama dan URL eksternal tidak boleh dihapus sebagai file tenant. Periksa referensi aktual sebelum menghapus legacy file yang berada pada direktori bersama.
- Permintaan ulang harus aman. Hapus data berdasarkan sekolah/UUID yang sama tanpa mengulang pekerjaan pada sekolah lain atau path yang kemudian dipakai ulang.
- Sekolah yang sedang dihapus tidak boleh menerima login, pembayaran, upload, enqueue APK, atau perubahan data baru. Session/token yang telah terbit juga harus ditolak.
- Status sukses penuh baru berarti database tenant dan file eksklusif tenant selesai dibersihkan. Jika masih menunggu worker/pembersihan, tampilkan status proses yang jujur.
- Pemulihan setelah crash harus dapat melanjutkan pekerjaan dari catatan persisten. State penting tidak boleh hanya disimpan di memory API.

## 5. Langkah 1 — Inventaris seluruh relasi dan file

1. Telusuri `Sekolah` dan seluruh foreign key di schema serta migration SQL. Periksa juga constraint aktual PostgreSQL pada database uji, termasuk implicit many-to-many bila ada.
2. Buat matriks semua tabel dengan kolom nama model, tenant key/relasi induk, urutan hapus, constraint, file terkait, serta keputusan hapus/pertahankan dan alasan kepemilikannya.
3. Sertakan tabel yang hanya memiliki scalar `sekolah_id`, relasi lewat parent, JSON/meta, dan data legacy. Jangan membatasi inventaris pada daftar relation milik model Sekolah.
4. Baca minimal model Sekolah, Pegawai, Siswa, Parent, UserSekolah, GroupSekolah, MobileSession, Presensi, PresensiSiswa, PresensiSiswaUmum, JenisAbsensiUmum, JadwalAbsensiUmum/Group, TahunAjaran, SubjectSchedule, Spp/SppSiswa/SppPayment/SppIntallmentInfo, PPDB beserta turunannya, Gallery/ImagePhoto, Berita/Agenda beserta tag join, Logs, SchoolSubscriptionPayment/Change, SchoolAppConfig/Build.
5. Periksa relasi lintas anak, misalnya pencatat absensi ke Pegawai, payment SPP ke penerima, pendaftar PPDB ke Siswa, dan subscription change ke payment. Turunkan urutan hapus dari FK aktual.
6. Telusuri semua penulis file pada service upload, PPDB, pembayaran langganan, kartu siswa, galeri, branding, dan mobile-build. Catat root konfigurasi dan storage name yang perlu dikumpulkan sebelum row hilang.
7. Periksa cache tenant, token/session, job tertunda, file upload yang sedang diproses, serta proses background yang dapat menulis kembali setelah delete dimulai.

Hasilnya harus berupa inventaris lengkap, bukan hanya contoh model pada issue ini. Jika ditemukan relasi baru saat audit, langsung lengkapi implementasinya.

## 6. Langkah 2 — Siapkan lifecycle penghapusan yang dapat dilanjutkan

1. Gunakan pemilik existing bila sudah ada. Jika belum ada, tambahkan state penghapusan sekolah dan satu tabel tugas penghapusan persisten yang kecil, khusus kebutuhan ini. Hindari framework antrean umum baru.
2. Tugas menyimpan ID/UUID sekolah, snapshot nama, actor administrator, fase, manifest file/path tervalidasi, percobaan terakhir, serta pesan gagal aman. Row tugas harus tetap tersedia setelah Sekolah dihapus dan tidak ikut cascade.
3. Mulai permintaan dengan transaksi yang mengunci row Sekolah, menandai sekolah sedang dihapus, serta membuat/menggunakan tugas aktif yang sama. Jangan menghapus file pada tahap ini.
4. Tetapkan aturan retry dan satu eksekutor aktif untuk tugas yang sama. Reuse pola locking PostgreSQL yang sesuai. Pastikan lock pekerjaan pembersihan tidak bertabrakan dengan advisory lock global APK.
5. Perbarui guard/resolusi tenant pada sekolah, mobile, dan jalur publik yang dapat menulis. Tolak sekolah berstatus penghapusan dan invalidasi cache/session terkait.
6. Koordinasikan writer existing yang relevan dengan row lock/status dalam transaksi saat commit. Pemeriksaan status sebelum transaksi saja tidak menutup race dengan delete.
7. Tangani file in-flight yang selesai sesudah status berubah. Penulis harus memeriksa kepemilikan/status sebelum publikasi dan membersihkan staging miliknya bila commit ditolak.
8. Gunakan transaksi singkat untuk tiap fase. Jangan menahan transaksi database sambil menunggu Flutter berhenti atau menghapus ribuan file.
9. Tentukan jalur pemulihan yang benar-benar berjalan setelah restart, misalnya runner ringan di proses pemilik yang sudah tersedia. Dokumentasi retry manual saja tidak memenuhi pemulihan otomatis.

Hasil langkah ini memastikan penghapusan dapat dimulai, diulang, dan dilanjutkan tanpa tenant kembali aktif atau menulis data baru selama proses.

## 7. Langkah 3 — Hentikan build dan pekerjaan tenant secara terarah

1. Blok enqueue baru segera setelah status penghapusan ditetapkan. Tangani race enqueue yang sedang membuat source snapshot sebelum transaksi job.
2. Batalkan/akhiri job QUEUED sekolah sasaran agar tidak diambil worker. Gunakan status yang tersedia jika maknanya sesuai atau tambah status yang diperlukan beserta seluruh pemanggilnya.
3. Untuk job RUNNING, sediakan sinyal pembatalan persisten yang diperiksa worker pada interval bounded. Reuse mekanisme penghentian process tree existing untuk menghentikan Flutter/Gradle beserta descendant.
4. Pembatalan harus terarah ke job sekolah sasaran. Jangan mematikan semua proses Node/Java atau menghentikan worker sekolah lain.
5. Jangan menghapus workspace/file/database job RUNNING sampai penghentian descendant terkonfirmasi. Jika worker tidak dapat mengonfirmasi, tugas tetap pending/failed-retry dengan pesan operator yang jelas.
6. Worker wajib memeriksa status/kepemilikan job dan penghapusan sekolah sebelum kompilasi serta sebelum publish/commit. Hasil build yang sudah tidak berhak dipublikasikan harus dibersihkan.
7. Koordinasikan checkpoint publikasi dengan penguncian yang sama agar sekolah tidak terhapus di antara pemeriksaan status dan publikasi. Tangani APK yang sudah ditulis tetapi commit gagal.
8. Periksa recovery worker ketika job/tugas sedang dihapus dan ketika container restart. Pastikan job sekolah lain tetap berjalan sesuai aturan antrean.

## 8. Langkah 4 — Hapus database tenant secara atomik

1. Setelah writer/build aman, ambil ulang row dan manifest data/file dalam transaksi. Persist manifest yang dibutuhkan cleanup sebelum row sumber dihapus.
2. Pilih urutan delete eksplisit pada service pemilik berdasarkan matriks relasi sebagai default. Cascade dapat dipakai pada relasi ownership yang tepat jika sudah tersedia atau diperlukan. Jangan mengubah semua Restrict menjadi Cascade tanpa analisis dampak pada endpoint delete objek individual.
3. Hapus anak terdalam lebih dahulu. Tangani join tag dan ImagePhoto sebelum induknya, pembayaran SPP sebelum relasi penerima/SppSiswa, presensi sebelum Pegawai/Siswa/TahunAjaran, dan subscription change sebelum payment sesuai FK aktual.
4. Hapus tabel dengan scalar tenant key yang tidak tersambung cascade, termasuk SppIntallmentInfo dan SppPayment. Predicate harus eksplisit berdasarkan tenant atau kumpulan ID induk yang tervalidasi.
5. Hapus Logs scope SEKOLAH milik tenant, termasuk log legacy dengan sekolah_id yang sama sesuai aturan klasifikasi existing. Untuk log platform terkait sekolah, simpan hanya snapshot minimum dan lepaskan sekolah_id jika keputusan mempertahankan audit diterapkan. Jangan menyimpan akun/token/berkas pribadi tenant dalam metadata audit yang dipertahankan.
6. Hapus SchoolAppBuild, SchoolAppConfig, langganan, dan pembayaran sekolah. Keberadaan riwayat tersebut tidak boleh lagi menghasilkan penolakan permanen.
7. Hapus Sekolah setelah semua dependensi terpenuhi. Tandai fase database selesai pada tugas yang independen.
8. Tulis satu audit ADMINISTRATOR `SCHOOL_DELETED` di transaksi yang sama, dengan sekolah_id null, target ID/UUID sebagai snapshot, nama sekolah, actor, dan ringkasan jumlah data. Gunakan AuditLogService existing serta sanitasi metadata.
9. Jika transaksi gagal, seluruh delete database dan audit sukses harus rollback. File tetap utuh dan tugas dapat dicoba ulang. Tampilkan error aman yang membantu diagnosis constraint sebenarnya.
10. Jika perubahan schema diperlukan, tambahkan migration baru. Jangan mengedit migration lama yang sudah diterapkan untuk menyamarkan drift. Validasi Prisma dan uji upgrade database existing yang berisi data.

Catatan log penghapusan mencatat database sudah dihapus. Fase pembersihan file tetap dilaporkan oleh tugas hingga selesai, sehingga kegagalan filesystem tidak dilaporkan sebagai sukses penuh.

## 9. Langkah 5 — Bersihkan file setelah commit dengan retry

1. Jalankan cleanup setelah commit database berhasil. Manifest persisten harus mencakup file yang hanya dapat diketahui dari row yang sudah dihapus.
2. Bersihkan root tenant seperti `uploads/sekolah/<id>` sesuai layout aktual, private PPDB, bukti pembayaran langganan, aset app config, snapshot/workspace per job, APK, dan build log. Jangan berasumsi semua file berada pada folder bernama ID sekolah.
3. Untuk file legacy pada folder bersama seperti `uploads/sekolah/logo`, hanya hapus jika terbukti eksklusif tenant. Pertahankan file default/seed atau file yang masih direferensikan sekolah lain.
4. Path manifest harus berasal dari storage name terpercaya, dinormalisasi dan diperiksa containment terhadap root yang diizinkan. Tolak traversal, absolute path tak diizinkan, dan symlink yang mengarah keluar. URL http/https bukan target filesystem lokal.
5. File yang sudah tidak ada dianggap selesai. Permission error, disk/storage unavailable, atau file masih terkunci harus dicatat dan dijadwalkan ulang. Jangan menelan kegagalan lalu menandai tugas selesai.
6. Simpan kemajuan secara idempotent dan tahan crash, termasuk saat API mati setelah commit database atau di tengah cleanup. Tugas independen tetap bisa dijalankan tanpa row Sekolah.
7. Pada arsitektur issue 074, cleanup harus berjalan di proses yang memiliki akses storage bersama. Jangan mencoba menghapus path container builder melalui filesystem lokal API yang berbeda.
8. Tandai tugas COMPLETED hanya setelah seluruh file eksklusif tenant selesai. Informasi manifest sensitif dibersihkan/diminimalkan setelah selesai sesuai kebutuhan retry dan audit.

## 10. Langkah 6 — Perbarui API dan konfirmasi administrator

1. Pertahankan endpoint `DELETE /sekolah/:id` dan guard administrator existing. Tambahkan actor context yang diperlukan audit tanpa memperluas akses sekolah/mobile.
2. Jalur yang selesai penuh dapat mengembalikan 204. Jika menunggu penghentian build atau cleanup, kembalikan 202 beserta ID tugas/status. Tambahkan endpoint status terotorisasi yang kecil agar UI dapat memantau sampai selesai atau error yang bisa dicoba ulang.
3. Sesuaikan frontend service agar membedakan 204 dan 202. Jangan menampilkan `Sekolah berhasil dihapus` ketika respons baru menyatakan proses dimulai.
4. Ubah konfirmasi agar menyebut nama sekolah, penghapusan permanen seluruh data, pembayaran, akun, dokumen, dan APK. Gunakan mekanisme konfirmasi existing. Render nama sebagai teks aman atau escape sebelum memasukkannya ke HTML dialog.
5. Cegah klik ganda saat request berlangsung. Pada status pending, tampilkan `Sedang dihapus`, nonaktifkan aksi edit/build/pembayaran sekolah tersebut, dan sediakan pemantauan/retry sesuai kontrak tugas.
6. Setelah selesai, refresh daftar dan pagination, total sekolah, ringkasan administrator, riwayat pembayaran, dan cache/tab yang relevan agar data yang dihapus tidak tetap terlihat.
7. Tentukan perilaku request ulang terhadap ID yang sudah hilang sesuai kontrak existing, misalnya 404 bila tidak ada tugas yang dapat diakses. Jika tugas masih berjalan, kembalikan tugas yang sama. Jangan salah menghapus sekolah baru dengan ID/path yang dipakai ulang.

## 11. Langkah 7 — Pengujian terarah tanpa build

1. Siapkan PostgreSQL native uji terisolasi dengan sekolah A dan B, Admin platform, master bersama, serta file fixture pada root sementara yang terpisah dari uploads pengguna.
2. Isi A dengan setiap jenis relasi dari matriks inventaris, termasuk data tanpa FK langsung, log legacy, payment langganan terkonfirmasi, subscription change, dan build completed. Isi B dengan data serupa untuk mendeteksi penghapusan lintas tenant.
3. Hapus A melalui endpoint autentikasi administrator. Verifikasi seluruh row tenant A hilang, file eksklusifnya hilang, tugas selesai, audit penghapusan tersedia, dan seluruh data/file B serta master bersama tetap utuh.
4. Uji kegagalan transaksi pada pertengahan delete. Pastikan row dan file tenant tidak terhapus sebagian, audit sukses tidak tercatat, serta retry dapat menyelesaikan tugas.
5. Uji cleanup gagal karena permission/storage terkunci lalu dipulihkan. Pastikan manifest bertahan, status pending jujur, dan retry setelah restart menyelesaikannya tanpa row sekolah.
6. Uji duplicate DELETE dan dua eksekutor cleanup bersamaan, delete saat enqueue/payment/upload, serta token/sesi lama. Pastikan tenant tidak hidup kembali dan tidak ada orphan baru.
7. Uji build QUEUED dan RUNNING melalui toolchain simulasi native yang memiliki child/grandchild. Pastikan descendant berhenti sebelum cleanup, hasil yang terlambat tidak dipublikasikan, dan build sekolah B tetap berjalan.
8. Uji shared seed logo, URL eksternal, path traversal, symlink keluar root, serta file yang sudah hilang. Verifikasi file di luar tenant tidak tersentuh.
9. Uji upgrade migration pada database uji berisi data existing jika schema berubah. Jangan reset database pengguna atau mengandalkan mock Prisma sebagai satu-satunya bukti FK/transaksi.
10. Jalankan test relevan existing dan test regresi minimum untuk skenario di atas. Type-check tanpa emit diperbolehkan sebelum build final. Tidak perlu kompilasi APK nyata untuk issue penghapusan ini.

## 12. Tiga putaran audit wajib

| Putaran | Fokus dan tindakan |
| --- | --- |
| Audit 1 | Cocokkan semua model/file pada matriks dengan implementasi. Cari tabel scalar tenant key, child lewat parent, JSON file references, dan state API/UI yang terlewat. Langsung kerjakan kekurangan. |
| Audit 2 | Periksa transaksi, race delete/writer/build, rollback, restart, retry cleanup, path containment, authorization, shared file, dan session lama. Jalankan ulang regresi terdampak setelah perbaikan. |
| Audit 3 | Ikuti alur melalui entry point normal sebagai administrator, periksa pending/sukses/gagal, pagination/cache, log platform, migration, dan bukti sekolah B tetap aman. Lengkapi requirement tersisa. |

Setiap putaran harus mencatat temuan, perbaikan, perintah, hasil, serta bukti yang belum tersedia. Tiga putaran bukan tiga salinan laporan. Build tetap menunggu bagian berikutnya.

## 13. Satu tahap build final dan bukti

1. Mulai setelah implementasi dan audit 1–3 selesai. Jalankan build Backend sekali dan Frontend sekali karena keduanya terdampak, dalam satu tahap final. Ikuti script repository yang tersedia.
2. Hindari build Docker lokal, build APK, dan build ulang pada setiap audit. Target penghapusan ini cukup dibuktikan dengan database/native process tests dan build aplikasi yang berubah.
3. Catat perintah, target, durasi, exit code, dan jumlah invocation aktual. Jika build gagal, perbaiki penyebab serta laporkan kegagalan. Jangan menyembunyikan retry atau mengulang semua target otomatis. Kebutuhan build ulang di luar batas sekali dilaporkan untuk keputusan pengguna.
4. Periksa diff akhir agar hanya berisi perubahan dalam cakupan dan bukti yang dibutuhkan. Jangan commit credential atau file fixture besar.
5. Simpan matriks requirement, audit 1–3, hasil tests, dan catatan build final secukupnya di `Docs/Issues/075-evidence/` saat implementasi dilakukan.

## 14. Acceptance criteria

- [x] Administrator dapat menghapus sekolah berisi data dan riwayat pembayaran/langganan/build melalui entry point normal.
- [x] Seluruh model tenant dan file terkait telah diinventaris dan ditangani, termasuk data legacy dan tabel tanpa relation langsung.
- [x] Delete database atomik dan kegagalannya tidak menghapus file sekolah yang masih ada.
- [x] Build aktif berhenti dengan descendant terkonfirmasi sebelum data/workspace dihapus. Build sekolah lain tetap aman.
- [x] Writer in-flight dan token/sesi lama tidak dapat membuat kembali data tenant yang sedang/sudah dihapus.
- [x] Cleanup setelah commit persisten, idempotent, aman terhadap restart, dan dapat retry setelah storage gagal.
- [x] Shared/default assets, Admin platform, master bersama, serta seluruh data/file sekolah lain tetap utuh.
- [x] Satu audit platform penghapusan dengan snapshot aman tetap tersedia tanpa FK ke sekolah yang hilang.
- [ ] API/UI membedakan proses pending dan selesai penuh, memberikan konfirmasi dampak, serta memperbarui daftar/cache terkait. Implementasi dan production build selesai; bukti browser terautentikasi belum tersedia.
- [x] Migration baru bila diperlukan terbukti dapat diterapkan pada data existing di PostgreSQL native uji.
- [x] Tiga audit selesai beserta perbaikan dan bukti aktual. Satu tahap build final dicatat secara jujur.
- [x] Pengujian tidak memakai Docker lokal dan tidak menghapus sekolah/data pengguna nyata tanpa otorisasi konkret.

Laporan akhir harus menyebut hasil, file utama, keputusan mempertahankan snapshot audit administrator, kontrak 202/204 yang diterapkan, hasil tests PostgreSQL/native/UI, audit 3/3, invocation build aktual, serta blocker material. Status DONE hanya diberikan setelah acceptance criteria material terbukti. Gunakan PARTIAL jika bukti atau implementasi penting masih tertunda.
