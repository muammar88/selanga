# Issue 026 — Upload Foto Pegawai, Foto pada Daftar, dan Profil Akun Mobile dari Database

## Status dan tujuan

`SELESAI` — dibuat dan diimplementasikan 21 November 2026. Implementasi Backend,
Frontend, dan Mobile telah diverifikasi sesuai bukti di bagian catatan
pelaksanaan. APK debug final berhasil dibangun satu kali.

Pengguna meminta form tambah/edit pegawai pada administrator web memiliki upload foto, foto tersebut ditampilkan di tempat yang menampilkan daftar pegawai, dan halaman Akun mobile menampilkan profil serta foto dari database terbaru. Jika foto kosong, hilang, atau gagal dimuat, tampilkan avatar.

Dokumen ini adalah instruksi pelaksanaan untuk AI berikutnya. Pembuatan issue tidak berarti fitur sudah diimplementasikan. Kerjakan Backend, Frontend, dan integrasi Mobile sampai selesai sesuai batas lingkup di bawah.

## Instruksi wajib untuk AI pelaksana

1. Baca issue sampai selesai, instruksi repository yang berlaku, dan `git status --short`. Workspace memiliki perubahan pengguna pada banyak file, termasuk Issue 025 dan dashboard. Jangan reset, restore massal, atau menimpa perubahan lain.
2. **Langsung kerjakan seluruh langkah yang belum selesai dan masih bisa dikerjakan.** Jangan berhenti setelah analisis, endpoint saja, komponen upload saja, atau menawarkan untuk melanjutkan. Jika menemukan kekurangan dalam lingkup, selesaikan pada pekerjaan yang sama.
3. **Jangan terlalu banyak bertanya.** Gunakan keputusan issue ini untuk detail rutin. Tanyakan hanya keputusan material keamanan, data, biaya, kontrak publik, atau tindakan sulit dibatalkan yang tidak dapat diselesaikan dari instruksi dan source. Jika perangkat/server tidak tersedia, lanjutkan pekerjaan independen dan catat keterbatasannya.
4. Telusuri kepemilikan data pegawai, guard admin sekolah, kontrak JSON existing, penyimpanan media, pengambilan profil, dan lifecycle UI sebelum mengedit. Perbaiki pada pemilik invariant, bukan menempelkan fallback berbeda pada setiap halaman.
5. **Build artefak hanya SATU KALI TOTAL dan hanya di AKHIR**, yaitu APK debug pada langkah 8. Jangan melakukan tiga build untuk Backend, Frontend, dan Mobile. Verifikasi Backend/Frontend memakai tes, typecheck tanpa emit, dan preview development existing.
6. Jangan menjalankan `npm run build`, `vite build`, `nest build`, `flutter run`, build appbundle/release/Windows/iOS, Gradle langsung, rebuild Docker, atau memicu CI build. Jangan menjalankan build terselubung untuk preview. Typecheck tanpa emit, formatter terbatas, analyze, dan tes boleh dilakukan sebelum satu build final.
7. Ulangi pemeriksaan hanya jika ada perubahan, kegagalan, atau temuan baru. Jangan mengulang suite/build yang sama tanpa alasan. Jika satu build final gagal, diagnosis dan perbaiki source serta verifikasi dengan tes/analyze; jangan build kedua tanpa instruksi baru pengguna. Laporkan bila artefak tidak mewakili source final.
8. Jangan commit, push, deploy, mengubah data produksi, menghapus foto secara massal, atau memasang dependency tanpa kebutuhan nyata. Tidak perlu migrasi hanya untuk foto karena kolom `Pegawai.photo` sudah tersedia.
9. Pertahankan aksesibilitas, batas tenant, validasi upload, kompatibilitas kontrak, keamanan file, dan pemulihan kegagalan. Jangan mengurangi tes atau guard agar pekerjaan lebih pendek.
10. Laporkan perubahan nyata, cakupan daftar yang telah diinventarisasi, bukti pemeriksaan, satu percobaan build, serta hambatan tersisa. Jika masih ada pekerjaan dalam lingkup yang bisa dikerjakan, langsung lanjutkan sebelum mengakhiri.

## Keputusan lingkup yang sudah disepakati

- Tambah pegawai: foto opsional, preview, dan penyimpanan foto bersama hasil form yang jelas.
- Edit pegawai: tampilkan foto existing, bisa mengganti atau menghapusnya. Membuka/membatalkan form tidak mengubah foto database.
- Foto yang sama menjadi sumber tampilan di daftar pegawai, daftar relasi pegawai, dan Akun mobile. Jangan membuat tabel/foto salinan khusus mobile.
- Fallback foto memakai avatar konsisten berbasis inisial nama; bila nama kosong, gunakan ikon orang. Logo sekolah bukan pengganti foto pribadi.
- Akun mobile mengambil profil terbaru melalui **endpoint khusus mobile**, bukan sekadar payload login/token dan bukan endpoint profil web.
- Perubahan dari web muncul setelah membuka kembali Akun atau refresh/resume; tidak perlu logout/login ulang.
- Data nullable ditampilkan sebagai **Belum diisi**. Loading, kegagalan API, dan data kosong harus dibedakan.
- Pekerjaan ini tidak menambahkan pengeditan profil, upload foto, atau perubahan password dari aplikasi mobile. Tombol bantuan existing tidak boleh mengklaim kemampuan edit yang belum tersedia.
- “Administrator web” pada pembacaan awal mengarah ke pengelolaan sekolah `Frontend/src/modules/Sekolah/DaftarPegawai/`. Gunakan halaman/router yang benar-benar ada. Jangan membuat modul duplikat pada administrator pusat hanya karena istilah pengguna.

## Temuan awal dan file sasaran

| Area | Kondisi source saat issue dibuat | Tindakan |
| --- | --- | --- |
| Database | `Pegawai` memiliki `photo String?`, `name`, `username`, `nip`, `jabatan_id`, gender dan status; tidak memiliki email/nomor HP | Pakai kolom foto existing. Jangan mengarang sumber email/HP. |
| Form web | `PegawaiFormModal.vue` belum memiliki file input, preview, atau penghapusan foto | Tambahkan state file dan intent perubahan foto. |
| API pegawai | POST/PUT masih menerima DTO JSON tanpa foto; service create belum menyimpan foto | Tambahkan dukungan upload sambil mempertahankan request JSON lama. |
| Daftar/options | `PegawaiService.findAll` memetakan respons tanpa `photo`; `getOptions` hanya memilih `id`, `name` | Tambahkan foto pada respons aman dan relasi yang membutuhkan, tanpa menghilangkan field lama. |
| Daftar web | `DaftarPegawai.vue` mempunyai sel `pegawai_info`; halaman relasi lain banyak memakai inisial/teks | Inventarisasi, lalu gunakan tampilan foto/avatar bersama. |
| Upload existing | `sharp` dan `ImageProcessorInterceptor` sudah terpasang; `/media/:sekolah_id` memakai guard admin pusat | Reuse bagian pengolahan yang cocok; jangan memaksa token admin sekolah/mobile mengakses uploader admin pusat. |
| Profil web | `/sekolah/:uuid/pegawai/profil` memakai guard pegawai web; service mengambil relasi luas lalu menghapus beberapa secret | Buat endpoint mobile dengan select field eksplisit. Jangan menyalin respons luas tersebut. |
| Akun mobile | `_AccountPage` membaca nama/username/sekolah dari session; NIP/jabatan/email/HP memakai teks tetap; header memakai inisial | Hubungkan ke state profil database dan foto dari endpoint mobile. |
| Mobile auth | Guard mobile dan pemeriksaan UUID tenant sudah tersedia sejak Issue 025 | Pakai kembali; jangan membuat sesi/token kedua. |

File awal:

- `Backend/prisma/schema.prisma`, `Backend/src/sekolah/pegawai/{pegawai.controller.ts,pegawai.service.ts,pegawai.module.ts,dto/,entities/,pipes/}` dan tes existing.
- `Backend/src/sekolah/common/guards/jwt-auth.guard.ts` dan guard/policy pengelolaan pegawai existing. Verifikasi bahwa pegawai biasa tidak dapat mengubah foto pegawai lain.
- `Backend/src/common/interceptors/image-processor.interceptor.ts`, `Backend/src/administrator/media-upload/`, `Backend/src/update_profile/`, konfigurasi serve-static/media dan penyimpanan existing sebagai referensi.
- `Backend/src/mobile/{mobile.module.ts,auth/,common/}` serta `Backend/src/sekolah/profil_pegawai/` sebagai referensi bentuk data.
- `Frontend/src/modules/Sekolah/DaftarPegawai/DaftarPegawai.vue`, `components/PegawaiFormModal.vue`, `Frontend/src/service/sekolah/pegawai.ts`, `Frontend/src/service/api_sekolah.ts`.
- `Frontend/src/modules/Sekolah/{RiwayatAbsensiPegawai,RiwayatIzinPegawai,Pengguna,JadwalMataPelajaran,StrukturOrganisasi}/` dan modul lain hasil penelusuran.
- `Frontend/src/components/`, helper URL/media existing, `Frontend/src/themes/{default,sma9abdya}/` dan halaman portal pegawai yang sudah menampilkan identitas pegawai.
- `Mobile/lib/features/dashboard/presentation/dashboard_screen.dart`, `Mobile/lib/app/app_router.dart`, `Mobile/lib/core/network/{api_client.dart,authenticated_client.dart}`, `Mobile/lib/core/session/`, `Mobile/lib/shared/widgets/`, dan tes terkait.
- `Docs/Issues/025-endpoint-khusus-mobile-dan-integrasi-absensi-pegawai-siswa.md`: pertahankan seluruh perbaikan state absensi, scroll, dan tab awal.

## Kontrak dan invariant

### Foto pada form administrator web

1. Pilihan utama: perluas POST/PUT pegawai existing agar menerima `multipart/form-data` dengan field file `photo`, field pegawai existing, dan intent `remove_photo` pada edit. Tetap terima JSON existing tanpa file. Jangan membuat dua pegawai karena submit form dan upload diproses terpisah.
2. Semantik wajib: tidak ada file dan tidak ada intent hapus berarti pertahankan foto; file baru berarti ganti foto; `remove_photo=true` berarti kosongkan foto. File baru dan intent hapus bersamaan ditolak. Tambah tanpa foto menghasilkan `photo=null`.
3. Parse field multipart secara eksplisit. `jabatan_id` harus menjadi integer valid dan jabatan milik sekolah yang sama. Jangan memakai `Boolean('false')`, karena hasilnya true. Password kosong pada edit tetap berarti tidak mengganti password, sesuai kontrak existing.
4. Klien tidak boleh mengirim path disk/URL `photo` bebas untuk dihapus atau dibaca backend. Referensi penyimpanan dibentuk server. Pertahankan foto lama yang sah pada pembacaan legacy, tanpa melakukan fetch URL arbitrer dari backend.
5. Batas awal tetap: maksimal **5 MiB** untuk satu file, format JPEG/PNG/WebP, maksimal **20 juta piksel** sebelum decode penuh. Validasi ukuran dan isi/decode file asli sebelum resize; MIME/ekstensi kiriman browser bukan bukti file aman. Tolak SVG, file palsu, rusak, dan animasi; tangani error menjadi 400/413 sesuai pola API, bukan crash atau 500 generik.
6. Gunakan `sharp` existing untuk orientasi EXIF, menghapus metadata sensitif, mengecilkan maksimum 512 x 512 tanpa memperbesar gambar kecil, dan menghasilkan WebP berkualitas wajar (misalnya 80). Tidak perlu cropper/dependency baru. Gunakan nama acak baru agar penggantian foto tidak tertahan cache URL lama.
7. Terapkan batas Multer sebelum buffer besar diproses. `ImageProcessorInterceptor` existing mengubah buffer/size, sehingga memvalidasi hanya sesudah interceptor tidak membatasi file asli. Reuse atau perluas pemilik pengolahan yang tepat tanpa mengubah upload lain secara tidak sengaja.
8. Batasi operasi pada sekolah admin yang sah dan pegawai dalam scope tersebut. Jangan menerima `sekolah_id` klien sebagai otoritas. Pemeriksaan UUID path, tenant sesi, ID pegawai, jabatan, dan izin pengelolaan harus terjadi sebelum perubahan database/file.

### Konsistensi file dan database

1. Gunakan root media existing dengan subdirektori aman berdasarkan identitas sekolah/pegawai; jangan menyimpan absolute path Windows ke database/API. Jangan mengubah static mapping seluruh aplikasi tanpa kebutuhan.
2. Tulis file baru memakai nama unik; commit referensinya ke database; baru setelah berhasil, pertimbangkan pembersihan foto lama yang benar-benar dimiliki pegawai tersebut dan berada dalam direktori managed. Jika DB gagal, bersihkan file baru dan pertahankan foto/referensi lama.
3. Penghapusan foto: commit `photo=null` dahulu, kemudian cleanup berkas managed lama. Kegagalan cleanup tidak boleh membatalkan hasil DB yang sudah commit atau membuat UI mengklaim data tidak tersimpan; log aman dan dokumentasikan orphan spesifik tanpa menghapus file lain.
4. Dua edit bersamaan tidak boleh membuat DB menunjuk file yang sudah dihapus oleh request lain. Gunakan transaksi/operasi kondisional/lock pada record pegawai dan baca referensi lama pada waktu perubahan yang benar. Jangan memakai snapshot path lama dari form sebagai otoritas cleanup.
5. Verifikasi resolved absolute path setiap cleanup tetap di direktori intended. Jangan menghapus asset default, foto pegawai/tenant lain, path `..`, URL eksternal, atau file legacy yang kepemilikannya tidak dapat dibuktikan. Jangan melakukan pembersihan massal.
6. Jika menggunakan endpoint upload terpisah karena pola aplikasi mengharuskannya, harus ada penanganan kegagalan parsial yang setara, tanpa orphan tak terkendali, klaim sukses palsu, atau pegawai ganda saat retry. Pilihan multipart satu submit di atas lebih diutamakan untuk menyederhanakan alur.

### Endpoint profil mobile

Tambahkan `GET /mobile/:uuid/profil` dengan `JwtMobileAuthGuard`. Gunakan identitas pegawai dan sekolah dari sesi terverifikasi; tidak menerima ID pegawai lain. Tolak token tidak valid, sesi dicabut, pegawai nonaktif, atau UUID tenant berbeda.

Respons sukses `{ data: ... }` memakai DTO/type eksplisit, misalnya:

```json
{
  "data": {
    "id": 7,
    "uuid": "uuid-pegawai",
    "name": "Nama dari database",
    "username": "username_database",
    "nip": null,
    "photo_url": null,
    "jabatan": { "id": 3, "name": "Guru" },
    "gender": "perempuan",
    "status_pegawai": "honorer",
    "status_aktif": "aktif",
    "email": null,
    "phone": null,
    "school": { "uuid": "uuid-sekolah", "name": "Nama sekolah dari database" },
    "updated_at": "2026-11-21T00:00:00.000Z"
  }
}
```

- Bentuk final boleh menyesuaikan pola nama existing, tetapi dokumentasikan dan gunakan konsisten di Flutter. Jabatan/name boleh nullable mengikuti schema.
- Gunakan Prisma `select` field yang diizinkan, termasuk relasi jabatan/sekolah yang diperlukan saja. Jangan mengembalikan seluruh objek lalu mencoba menghapus secret satu per satu. Password, hash, refresh token, secret sekolah, dan informasi sesi tidak boleh keluar.
- `photo_url` dibentuk dari referensi foto database dengan resolver URL/media yang konsisten. Jangan hardcode localhost/IP development. Jika memakai URL relatif, dokumentasikan penyelesaiannya terhadap origin API yang benar; jangan menggandakan prefix `/mobile` atau `/uploads`.
- Model Pegawai saat ini tidak menyimpan email/nomor HP. Periksa apakah ada relasi pemilik data yang sah sebelum mapping. **Jika tidak ada sumber data, kirim null dan tampilkan Belum diisi.** Jangan memakai email/telepon sekolah, parent, atau pengguna lain, dan jangan menambah kolom beserta form kontak baru pada issue ini.
- Endpoint membaca DB terbaru setiap request dan membatasi cache profil agar tidak tersaji lintas akun. Tidak ada endpoint edit profil mobile baru pada lingkup ini.

### Tampilan foto/avatar bersama

1. Buat atau perluas komponen avatar/foto yang cocok pada masing-masing platform. Satu perilaku fallback per platform dipakai oleh daftar dan profil, bukan callback ad hoc di banyak halaman.
2. Foto nullable, string kosong/spasi, path legacy valid, 404, 403, decode error, atau offline tidak boleh menghasilkan ikon broken image. Fallback inisial berasal dari nama terbaru; nama kosong memakai ikon orang. Ukuran tetap agar layout tidak meloncat.
3. Reset status error ketika URL berubah. Setelah foto baru berhasil diupload, komponen harus mencoba URL baru meskipun foto sebelumnya gagal. Jangan melakukan loop mencoba ulang URL rusak atau mengganti sumber avatar ke URL yang juga gagal.
4. Jangan menyembunyikan nama/NIP karena foto. Gunakan teks alternatif/semantics yang sesuai dan hindari pembaca layar mengulang nama tanpa manfaat. Foto dekoratif di samping nama boleh dikecualikan dari semantics.
5. Daftar besar tetap dipaginasi/lazy sesuai pola existing. Foto disertakan dari query/relasi respons daftar, bukan satu panggilan profil tambahan per baris.
6. `<option>` native tidak mendukung gambar secara andal. Untuk pemilih pegawai, pertahankan akses keyboard/pembaca layar; gunakan komponen opsi bergambar existing jika tersedia, atau tampilkan avatar pegawai terpilih di samping kontrol native. Jangan mengganti seluruh sistem select hanya untuk foto.
7. Inventarisasi semua lokasi daftar/identitas pegawai. Sertakan daftar administrasi serta relasi riwayat absensi, izin, pengguna, jadwal, struktur organisasi, daftar guru/publik jika memang ada pada source. Untuk halaman publik, expose hanya field publik yang diperlukan; jangan menambahkan NIP/kontak pribadi hanya untuk mendapatkan foto. Tidak perlu menambah gambar pada pesan konfirmasi teks, CSV, atau log.

## Langkah implementasi berurutan

### 1. Audit dan inventarisasi

1. Baca source dan status git. Telusuri form web sampai DTO/service/database, serta Akun mobile sampai session/router/client.
2. Cari `pegawai`, `photo`, `avatar`, `getOptions`, dan mapping relasi pada Backend/Frontend. Catat tabel lokasi dengan kolom halaman, endpoint, bentuk foto saat ini, dan perubahan yang dibutuhkan. Jangan hanya memperbaiki Daftar Pegawai lalu menganggap semua daftar selesai.
3. Periksa helper media/komponen foto existing, izin pengelolaan pegawai, root penyimpanan, static serving, dan cara URL dipakai pada perangkat fisik.
4. Pastikan schema terbaru benar-benar belum memiliki kontak pegawai. Catat sumber setiap field profil. Jangan menjadikan token login sebagai sumber profil terbaru.

Hasil: inventaris lokasi, kontrak upload/profil, dan strategi penyimpanan yang jelas.

### 2. Implementasikan upload pada lapisan pemilik

1. Tambahkan dukungan multipart kompatibel JSON pada POST/PUT pegawai, DTO/parser eksplisit, file validation sebelum transform, pengolahan gambar, dan persistensi `photo`.
2. Terapkan semantik pertahankan/ganti/hapus serta konsistensi DB/file di atas. Jangan membuka akses melalui uploader admin pusat agar fitur tampak bekerja.
3. Pastikan response detail/list/options memiliki foto yang diperlukan. Periksa serialization: `PegawaiEntity` saat ini memiliki `refresh_token` tanpa `@Exclude`; pastikan endpoint yang disentuh menggunakan allowlist/exclusion sehingga token tidak ikut keluar. Jangan memperluas kebocoran melalui respons baru.
4. Pertahankan password hashing, aturan username, validasi jabatan, pagination, dan guard existing. Perbaiki pemetaan terkait yang diperlukan tanpa mengubah perilaku domain lain.

Hasil: tambah/edit pegawai menyimpan foto aman dan konsisten, serta API daftar bisa mengirim foto.

### 3. Hubungkan form administrator web

1. Tambahkan file input dengan label, petunjuk format/5 MiB, preview existing/baru, tombol batal memilih, dan hapus foto pada edit. Foto tidak wajib.
2. Pisahkan state file lokal, referensi existing, dan intent hapus. Memilih file tidak langsung mengubah database. Saat batal/close/reset atau pindah pegawai, bersihkan preview blob URL dan state lama.
3. Kirim FormData jika diperlukan melalui client sekolah existing; jangan hardcode multipart boundary. Pastikan angka/boolean diterima dengan benar dan edit tanpa password tidak mengubah password.
4. Disable submit selama request. Pada validasi/upload/DB gagal, pertahankan input yang masih relevan untuk retry; jangan menutup modal atau menyatakan sukses sebelum penyimpanan dikonfirmasi.
5. Setelah sukses, refresh daftar/detail dan foto. Cegah respons edit pegawai A terlambat menimpa modal pegawai B. Error foto tidak boleh menghapus foto lama diam-diam.

Hasil: tambah/edit berfungsi dengan dan tanpa foto, termasuk mengganti, menghapus, batal, serta retry.

### 4. Terapkan foto di lokasi daftar pegawai

1. Pakai komponen foto/avatar bersama pada sel Daftar Pegawai dan seluruh lokasi relevan dalam inventaris.
2. Lengkapi `select` dan mapper relasi Backend, interface Frontend, serta mapping options yang sebelumnya hanya meneruskan ID/nama. Jangan mengirim password/token demi menghindari penulisan mapper.
3. Tampilkan foto di samping nama, dengan ukuran konsisten dan fallback untuk data lama tanpa foto. Ikuti batas native select di atas.
4. Periksa semua jalur tema/router yang aktif. Identitas pegawai pribadi pada portal harus menggunakan fotonya; logo sekolah pada header sekolah tetap identitas sekolah.
5. Perbarui inventaris dengan hasil tiap lokasi dan alasan bila ada lokasi yang memang bukan daftar visual atau tidak relevan.

Hasil: cakupan foto dapat ditinjau dari inventaris, bukan sekadar klaim “semua daftar”.

### 5. Buat endpoint profil khusus mobile

1. Tambahkan module/controller/service/response type profil di area `Backend/src/mobile/` dan daftarkan pada MobileModule mengikuti pola existing.
2. Gunakan guard/strategy mobile existing, verifikasi path tenant, baca pegawai dari DB pada scope sesi, dan select relasi jabatan/sekolah secara terbatas.
3. Kembalikan data nullable, foto teresolusi, dan tanggal pembaruan tanpa secret. Jangan membuat HTTP internal ke endpoint profil web atau menerima identitas dari body/query.
4. Dokumentasikan kontrak, kode error, kebijakan cache profil, dan resolusi URL. Jangan mengubah login/refresh token hanya supaya profil bisa dimuat.

Hasil: profil database terbaru bisa diambil akun mobile sendiri dengan akses aman.

### 6. Hubungkan Akun mobile

1. Tambahkan model/data API profil sesuai arsitektur Mobile. Gunakan `AuthenticatedClient` dan konfigurasi tenant existing. Jangan membuat HttpClient/token storage/refresh session terpisah.
2. Muat profil saat membuka menu Akun, pada aksi refresh, dan resume saat Akun aktif. Jangan fetch setiap rebuild/tick jam atau membuat polling tanpa kebutuhan.
3. Gunakan profil yang sama untuk header foto/nama/username dan isi card, termasuk NIP, jabatan, dan sekolah. Jangan mencampur nama session lama dengan card profil baru. Null tampil Belum diisi; tidak boleh ada data contoh atau teks tetap “Belum tersedia dari sesi”.
4. Tampilkan loading, error dengan retry, dan refresh tanpa mengklaim error sebagai data kosong. Jika mempertahankan profil terakhir setelah refresh gagal, beri indikasi bahwa pembaruan gagal; jangan menampilkan informasi akun lain.
5. Foto profil memakai widget bersama dengan fallback; kegagalan foto tidak membuat seluruh profil gagal. URL relatif diselesaikan melalui origin API, bukan base path endpoint mobile. Foto pengganti harus muncul tanpa login ulang, termasuk jika URL sebelumnya gagal.
6. Cegah respons lama menimpa akun/tenant terbaru atau melakukan setState setelah dispose. Bersihkan state saat logout/session berubah. Pertahankan logout dan alur unauthorized/refresh token existing.
7. Pertahankan header tetap, card pertama berjarak 22 px, scroll di bawah header, navigasi bawah, reduce motion, dan aksesibilitas. Jangan merusak state draft/absensi hasil Issue 025 saat mengubah dashboard.

Hasil: Akun mobile menampilkan profil dan foto database yang mutakhir dengan pemulihan kegagalan yang jelas.

### 7. Tes, pemeriksaan, dan dokumentasi sebelum build

Backend:

- Tambah dengan/tanpa foto; edit tanpa file mempertahankan foto; ganti/hapus; konflik file + hapus; JSON lama tetap diterima; password tidak berubah bila kosong.
- File asli >5 MiB, piksel berlebihan, MIME/ekstensi palsu, SVG, animasi, rusak, serta file valid yang diproses benar. Batas berlaku sebelum transform.
- Token salah/role tidak berizin/tenant path berbeda/pegawai atau jabatan sekolah lain ditolak tanpa perubahan DB/file.
- File write gagal, DB gagal, cleanup lama gagal, dua penggantian bersamaan, dan cleanup path di luar managed root. Buktikan DB tidak menunjuk file terhapus dan foto lama tetap aman pada kegagalan sebelum commit.
- Endpoint mobile membaca field DB terbaru, nullable benar, tenant/pegawai sesi dipatuhi, dan respons detail/list/options/profil tidak berisi password/hash/refresh token/secret sekolah.
- Tes HTTP terarah untuk routing, guard, DTO multipart, serta service; gunakan infrastruktur tes existing dan DB khusus tes bila diperlukan. Mock berurutan saja bukan bukti concurrency database/file.

Frontend:

- Form tambah/edit, preview/ganti/hapus/batal, reset modal, FormData, field error, retry, dan respons edit lama.
- Foto kosong/rusak/404, avatar inisial/nama kosong, serta perubahan URL setelah foto sebelumnya gagal.
- Inventaris daftar terisi, mapping relasi tidak membuang foto, tidak ada panggilan profil per baris, dan keyboard/label kontrol tetap berfungsi.
- Gunakan fasilitas tes yang memang terpasang atau tes Node/kompilasi SFC terarah dengan dependency existing. Jangan memasang framework besar hanya untuk pekerjaan ini dan jangan menyebut tes string/snapshot saja sebagai bukti perilaku form.

Mobile:

- Parsing profil nyata/nullable, endpoint mobile dan bearer token, URL foto relatif/absolut yang diizinkan, 404/decode foto menuju avatar, dan URL baru pulih dari error lama.
- Data header/card sama, null berbeda dari loading/error, refresh/retry/resume, perubahan web muncul tanpa login ulang, dan respons lama tidak menimpa sesi baru.
- Tes dashboard/absensi/network/auth terkait tetap lulus, termasuk seluruh regresi draft Issue 025 dan logout. Layar 320 px serta teks besar tidak overflow.

Pemeriksaan final sebelum build:

1. Format hanya file yang diubah. Jalankan tes relevan dan perbaiki temuan dalam lingkup. Jangan format/lint fix seluruh repository.
2. Dari `Backend`: `npx.cmd tsc --project tsconfig.build.json --noEmit --incremental false`, lalu Jest terkait sesuai test path aktual.
3. Dari `Frontend`: `npx.cmd vue-tsc --project tsconfig.app.json --noEmit`. Jangan menggunakan script `type-check` yang memakai `--build` atau menjalankan Vite production build. Pisahkan kegagalan existing dari regresi dengan bukti, bukan asumsi.
4. Dari `Mobile`: `dart format` file yang berubah, `flutter analyze --no-pub`, serta tes profil/avatar/dashboard/network yang relevan. Tes format/analyze boleh diulang hanya bila ada perubahan/temuan.
5. Lakukan smoke test development jika server/DB tersedia: buat pegawai uji dengan foto, baca daftar/detail, edit/ganti/hapus foto, baca profil mobile akun yang sama, lalu cek foto hilang menuju avatar. Jangan menggunakan data produksi atau mencetak token/secret. Jika tak tersedia, selesaikan source/tes dan laporkan keterbatasan, jangan menandai smoke test lulus.
6. Dokumentasikan kontrak final, pemetaan field/sumber null, inventaris daftar, storage/cleanup, serta bukti tes. Selesaikan seluruh source sebelum build.
7. Baca `Mobile/config/README.md` dan verifikasi konfigurasi development existing. Jangan mencetak isinya, membuat konfigurasi palsu, mengganti tenant diam-diam, atau membawa kredensial ke aplikasi.

### 8. Jalankan satu build final

Hanya setelah langkah 1–7 selesai dan konfigurasi lokal valid tersedia, dari folder `Mobile` jalankan tepat satu kali:

```powershell
flutter build apk --debug --dart-define-from-file=config/local-device.json
```

- Ini satu percobaan build untuk **Issue 026**, dilakukan setelah perbaikan source final. APK Issue 025 yang lama bukan bukti implementasi Issue 026.
- Jangan build Backend, Frontend, atau varian lain. Produksi bundle web tidak diverifikasi melalui build pada scope ini; laporkan batas tersebut secara jujur, dengan typecheck/tes/preview sebagai bukti web yang benar-benar dilakukan.
- Catat hasil, waktu, lokasi APK, dan kesesuaian source: `Mobile/build/app/outputs/flutter-apk/app-debug.apk` jika sukses. APK yang sama boleh dipakai untuk pemeriksaan perangkat development yang sudah diotorisasi tanpa rebuild.
- Jika konfigurasi/perangkat tidak tersedia, jangan mengarang hasil. Perangkat fisik tidak wajib untuk menyelesaikan source/tes; prasyarat build yang benar tetap diperlukan.
- Jika gagal atau ada edit source setelahnya, ikuti batas satu percobaan; catat APK belum final dan jangan menjalankan percobaan kedua tanpa instruksi baru pengguna.

### 9. Selesaikan pekerjaan tersisa dan perbarui issue

Periksa semua checklist. Kerjakan langsung langkah yang belum selesai dan masih bisa dilakukan. Isi status, daftar file utama, inventaris lokasi daftar, hasil tes/typecheck/analyze, smoke test/visual yang benar-benar dilakukan, satu percobaan build, serta hambatan spesifik. Jangan menandai selesai jika foto hanya preview lokal, profil masih berasal dari token, daftar relasi masih kehilangan foto, atau API masih membuka data lintas tenant.

## Kriteria penerimaan

- [x] Form tambah pegawai bisa menyimpan foto opsional dengan preview dan validasi; tanpa foto tetap berhasil.
- [x] Form edit menampilkan foto existing, mempertahankan foto tanpa perubahan, mengganti, menghapus, dan membatalkan tanpa kehilangan foto/data.
- [x] Validasi file asli, decode/piksel, normalisasi gambar, limit ukuran, izin admin, serta scope pegawai/jabatan/tenant teruji.
- [x] Kegagalan upload/DB/cleanup dan edit bersamaan tidak merusak referensi foto atau menghapus berkas pihak lain; JSON existing tetap kompatibel.
- [x] Kolom `Pegawai.photo` menjadi sumber yang sama untuk web dan mobile tanpa schema/tabel foto duplikat.
- [x] List/detail/options dan relasi yang diperlukan mengirim foto tanpa secret; inventaris semua lokasi daftar telah diisi dan diterapkan.
- [x] Komponen foto/avatar web dan mobile menangani null, berkas hilang, decode/offline error, nama kosong, serta URL pengganti setelah error tanpa loop.
- [x] `GET /mobile/:uuid/profil` tersedia, memakai guard mobile, identitas sesi, tenant yang benar, dan field DB yang di-select eksplisit.
- [x] Header dan isi Akun mobile memakai profil DB yang sama; data sekolah tidak dipakai sebagai kontak pribadi; sumber yang tidak ada ditampilkan jujur sebagai null/Belum diisi.
- [x] Perubahan profil/foto dari web bisa muncul melalui buka Akun/refresh/resume tanpa login ulang; respons lama dan logout tidak membocorkan data akun sebelumnya.
- [x] Loading, empty/null, error/retry, dan foto gagal dibedakan; seluruh regresi absensi/draft Issue 025 serta layout scroll tetap bekerja.
- [x] Tes relevan, Backend/Frontend typecheck tanpa emit, Flutter analyze, dan format dijalankan; keterbatasan DB/perangkat/web bundle dicatat.
- [x] Tepat satu build APK dilakukan di akhir bila prasyarat tersedia; tidak ada build tiga paket atau build terselubung.
- [x] Semua pekerjaan tersisa yang dapat dilakukan sudah diselesaikan; status akhir dan artefak tidak diklaim lebih jauh dari bukti.

## Batas lingkup

Tidak menambahkan login/peran baru, editor profil mobile, upload foto mobile, kolom kontak baru tanpa sumber existing, galeri foto pegawai, cropper lanjutan, storage cloud baru, sinkronisasi realtime/push, atau deployment produksi. Tidak mengubah profil siswa/parent maupun mengganti logo sekolah. Jangan mengubah visibilitas foto pegawai pada halaman publik secara massal tanpa mengikuti halaman dan aturan publik existing. Penguatan mapper/helper/guard bersama yang diperlukan boleh dilakukan dengan tes regresi.

## Catatan pelaksanaan

### Hasil aktual

Issue 026 telah diimplementasikan end-to-end. `Pegawai.photo` tetap menjadi
satu-satunya sumber foto; tidak ada migrasi, tabel foto baru, uploader admin
pusat, atau endpoint edit profil mobile baru.

Perbaikan lanjutan pada transport web menghapus pemaksaan
`Content-Type: application/json` dari default instance Axios. Axios tetap
menetapkan JSON secara otomatis untuk payload object, sedangkan `FormData`
dibiarkan ke transport browser agar menghasilkan `multipart/form-data` beserta
boundary native. Tes client API menggunakan server HTTP lokal nyata dan
memastikan bagian `photo` tiba sebagai file multipart, bukan `photo: {}`.

Backend sekarang menerima JSON lama maupun `multipart/form-data` pada
`POST /sekolah/:uuid/pegawai` dan
`PUT /sekolah/:uuid/pegawai/:id`. File multipart memakai field `photo`.
Semantik finalnya:

- Tanpa file dan tanpa `remove_photo`: foto lama dipertahankan.
- Dengan file baru: foto diganti.
- Dengan `remove_photo=true`: foto dikosongkan.
- File dan `remove_photo=true` bersamaan: `400`.
- Password kosong saat edit: password lama tidak berubah.

File asli dibatasi 5 MiB sebelum pengolahan, hanya JPEG/PNG/WebP berdasarkan
metadata isi, maksimal 20 juta piksel, dan animasi ditolak. Gambar dinormalisasi
dengan orientasi EXIF, metadata dibuang, tidak diperbesar, maksimal 512 x 512,
lalu disimpan sebagai WebP kualitas 80 dengan nama UUID baru di:

```text
uploads/sekolah/{sekolah_id}/pegawai/{uuid}.webp
/public/sekolah/{sekolah_id}/pegawai/{uuid}.webp
```

Penulisan file baru dilakukan sebelum commit DB. Kegagalan DB menghapus file
baru. Penggantian/hapus memakai update kondisional terhadap referensi foto lama,
sehingga dua edit bersamaan tidak menghapus file yang dipakai pemenang. Cleanup
lama hanya berjalan setelah commit dan hanya untuk path yang terbukti berada di
direktori `pegawai` milik sekolah tersebut; kegagalan cleanup dicatat tanpa
membatalkan hasil DB.

Endpoint profil mobile final:

```text
GET /mobile/:uuid/profil
Authorization: Bearer <access token mobile>
Cache-Control: private, no-store, max-age=0
```

Identitas pegawai dan sekolah diambil dari sesi mobile terverifikasi. Respons
memakai allowlist field:

```json
{
  "data": {
    "id": 7,
    "uuid": "uuid-pegawai",
    "name": "Nama dari database",
    "username": "username_database",
    "nip": null,
    "photo_url": "/public/sekolah/10/pegawai/uuid.webp",
    "jabatan": { "id": 3, "name": "Guru" },
    "gender": "perempuan",
    "status_pegawai": "honorer",
    "status_aktif": "aktif",
    "email": null,
    "phone": null,
    "school": { "uuid": "uuid-sekolah", "name": "Nama sekolah" },
    "updated_at": "2026-11-21T00:00:00.000Z"
  }
}
```

`email` dan `phone` bernilai `null` karena schema tidak memiliki sumber data
pegawai untuk kedua field tersebut. Mobile menyelesaikan `photo_url` relatif
terhadap origin API dan menolak URL dari host/port lain.

### Inventaris lokasi foto/avatar

| Area | Endpoint/sumber foto | Hasil |
| --- | --- | --- |
| Form tambah/edit Daftar Pegawai | multipart `photo`, list/detail `photo` | Preview existing/baru, ganti, hapus, batal pilih, validasi, retry |
| Daftar Pegawai | `GET /pegawai` | Foto/avatar di samping nama |
| Ringkasan dashboard | history absensi hari ini | Foto/avatar pada sel pegawai |
| Riwayat Absensi Pegawai | presensi list | Foto/avatar pada info pegawai |
| Riwayat Izin Pegawai | permit list dan options | Foto/avatar pada list dan pegawai terpilih |
| Pengguna | `UserSekolah` relasi pegawai | Foto/avatar pada nama pegawai |
| Jadwal Mata Pelajaran | subject schedule relasi pegawai | Foto/avatar pada guru dan pilihan guru |
| Struktur Organisasi admin | relasi pegawai | Foto/avatar pada list dan pegawai terpilih |
| Absensi Siswa | relasi jadwal ke pegawai | Foto/avatar guru pengampu |
| Laporan Presensi | mapping `pegawai_photo` | Foto/avatar pada nama pegawai |
| Struktur publik default/sma9abdya | data foto publik existing | URL legacy/baru diselesaikan konsisten |
| Portal pegawai web default/sma9abdya | `/pegawai/profil` | Identitas/foto profil terbaru, fallback avatar |
| Akun mobile | `/mobile/:uuid/profil` | Header dan card memakai state profil yang sama |

Struktur organisasi tema SMA9ABDYA juga memakai `PegawaiAvatar` untuk foto
pimpinan dan staf. Foto kosong atau gagal dimuat menampilkan inisial/ikon orang,
bukan ikon `No Photo`.

Native `<option>` tidak diubah menjadi galeri gambar. Untuk pemilih pegawai,
foto ditampilkan pada kartu pegawai terpilih di samping kontrol native agar
keyboard dan pembaca layar tetap bekerja. Pesan konfirmasi teks, CSV, dan log
tidak ditambahi gambar.

Komponen fallback bersama tersedia di:

- `Frontend/src/components/Pegawai/PegawaiAvatar.vue`
- `Mobile/lib/shared/widgets/mobile_avatar.dart`

Keduanya mereset status error saat URL berubah, memakai inisial dua kata, dan
memakai ikon orang bila nama kosong. Foto kosong, gagal decode, 404, offline,
atau URL tidak diizinkan tidak menghasilkan ikon gambar rusak.

### Akun mobile

Akun memuat profil saat menu dibuka, lewat tombol refresh, dan saat aplikasi
resume selama tab Akun aktif. Tidak ada polling. Loading, error awal,
data nullable, dan kegagalan refresh dibedakan. Saat refresh gagal setelah data
pernah tampil, data terakhir tetap terlihat bersama peringatan pembaruan gagal.
Logout membatalkan nomor request aktif dan membersihkan profil dari state.

Field nullable tampil sebagai `Belum diisi`. Header dan card tidak mencampur
nama/username session lama dengan data profil DB. Tombol bantuan tetap jujur
bahwa edit profil dan kata sandi belum tersedia di mobile.

### Verifikasi yang dijalankan

- Backend typecheck tanpa emit:
  `npx.cmd tsc --project tsconfig.build.json --noEmit --incremental false`
  berhasil.
- Backend terarah: **26 suite, 170 tes lulus**. Cakupan mencakup multipart,
  guard admin/tenant, JSON kompatibel, validasi metadata/file, batas 5 MiB,
  piksel, SVG/animasi, semantik simpan/ganti/hapus, password kosong,
  kegagalan DB dan cleanup, konflik edit bersamaan, field sensitif, endpoint
  mobile, serta relasi foto.
- Frontend `vue-tsc --project tsconfig.app.json --noEmit` dijalankan. Suite
  global masih gagal pada error existing di file di luar Issue 026; filter pada
  seluruh file yang diubah Issue 026 tidak menghasilkan error.
- Prettier check untuk seluruh file Backend/Frontend yang diubah berhasil.
- Frontend client API: `npm test` lulus **2 tes**. Tes memakai
  `pegawaiService.create` melalui `createApiService` dan transport HTTP nyata;
  request `FormData` tiba sebagai multipart dengan bagian `photo` berfilename
  dan boundary, sementara payload object biasa tetap dikirim sebagai JSON.
- Mobile: `dart format`, `flutter analyze --no-pub` bersih.
- Tes Mobile terkait profil/avatar/dashboard/network/absensi: **45 tes lulus**,
  termasuk regresi draft dan scroll Issue 025.
- Full Mobile suite: 80 lulus, 1 dilewati, 1 gagal pada
  `test/login_screen_test.dart:497` (teks indikator sesi login yang berasal dari
  perubahan login existing, bukan Issue 026).
- Smoke server lokal: login akun development dan
  `GET /mobile/:uuid/profil` merespons **200**; field `name`, `jabatan`,
  `school`, dan `photo_url` tersedia. Token tidak dicetak.
- Smoke upload web dengan pegawai uji nyata tidak dijalankan karena kredensial
  admin development/fixture pegawai uji tidak tersedia pada sesi ini. Perilaku
  multipart dan guard diverifikasi oleh tes HTTP dengan gambar PNG nyata yang
  diproses melalui Sharp.

### Build final

Tepat satu percobaan build dijalankan setelah source final:

```powershell
flutter build apk --debug --dart-define-from-file=config/local-device.json
```

Hasil: berhasil. Artefak:

```text
D:\PROJECT\Selanga\Mobile\build\app\outputs\flutter-apk\app-debug.apk
```

Ukuran 171.01 MiB, waktu build `2026-11-21 13:36:11 +07:00`, SHA-256
`D4E091F03DB50E8D30ED5116875253E2DF35B3D15821F080969EF557AB2C8803`.
APK tidak dibangun ulang setelah koreksi transport web karena perubahan tersebut
hanya berada pada Frontend dan tidak mengubah artefak Mobile. Tidak ada build
Backend atau produksi Frontend, deployment, commit, maupun push.
