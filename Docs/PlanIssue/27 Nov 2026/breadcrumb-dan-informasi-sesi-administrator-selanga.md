# Planning issue — Breadcrumb dan informasi sesi administrator Selanga

Tanggal: 27 November 2026.
Status: PLANNED — dokumen rencana; kode aplikasi belum diubah untuk issue ini.
Target: dashboard administrator platform Selanga, bukan dashboard administrator sekolah.

## 1. Permintaan pengguna dan hasil yang dituju

Pengguna meminta area breadcrumb administrator Selanga dibuat mirip administrator sekolah: ada informasi masuk sebagai apa, tanggal/jam, dan breadcrumb. Permintaan saat penyusunan dokumen ini adalah membuat planning terlebih dahulu.

Hasil implementasi yang dituju adalah satu baris informasi di atas tab halaman:

| Posisi desktop | Isi |
| --- | --- |
| Kiri | Ikon dan teks `Masuk sebagai Administrator Platform.` setelah profil administrator berhasil dimuat. |
| Tengah | Tanggal Indonesia dan jam berjalan sampai detik, mengikuti perilaku komponen sekolah. |
| Kanan | Hierarki menu / submenu / tab yang sedang aktif. |

Di layar sempit, ketiganya tersusun vertikal seperti komponen sekolah. Background menyatu dengan konten. Warna mengikuti area administrator dan tetap terbaca pada mode gelap.

Keputusan default untuk implementasi: tampilkan identitas jenis akun saja, tanpa nama pengguna. Opsi nama pengguna pernah ditanyakan tetapi belum dipilih pengguna. Jangan memperlakukan contoh `Super Admin` pada diskusi sebagai role nyata atau requirement. Gunakan `Administrator Platform` sesuai konteks akun platform yang sudah digunakan dropdown akun.

## 2. Temuan kode yang menjadi dasar rencana

Path berikut relatif terhadap root repository `D:\PROJECT\Selanga`. Baca ulang sebelum implementasi karena kode dapat berubah.

| File | Perilaku saat penyusunan rencana |
| --- | --- |
| `Frontend/src/views/administrator/components/widgets/Content/ContentViews.vue` | Breadcrumb masih berupa strip abu-abu di kiri. Pembentukan label hanya mencakup menu/submenu, belum nama tab aktif. Memiliki watcher untuk animasi perubahan breadcrumb. |
| `Frontend/src/views/sekolah/components/widgets/Content/ContentViews.vue` | Memakai `SessionInfoBar` dan `buildSchoolBreadcrumb` dengan tab aktual. Ini referensi integrasi. |
| `Frontend/src/components/Session/SessionInfoBar.vue` | Sudah menyediakan ikon, pesan sesi, jam per detik, breadcrumb aksesibel, grid desktop, mode gelap, dan susunan vertikal pada lebar <=900px. Timer dibersihkan saat unmount. |
| `Frontend/src/utils/sessionInfo.ts` | `getSessionMessage` hanya mengenali role `admin` dan `pegawai`. `buildSchoolBreadcrumb` membentuk menu/submenu/tab, menghapus label kosong dan duplikasi berurutan, serta fallback ke nama tab. |
| `Frontend/src/utils/tabNavigation.ts` | `findNavigationLocation` sudah mencari lokasi tab pada menu langsung maupun submenu. |
| `Frontend/src/stores/authStore.ts` | `fetchUser(true)` mengambil `/update-profile/admin/me`; `clearUser()` membatalkan hasil request lama melalui `requestGeneration`. Tidak perlu membuat store sesi baru. |
| `Frontend/src/views/administrator/DashboardView.vue` | Memuat navigasi lalu profil di `onMounted`. Belum membersihkan profil store secara sinkron saat setup dashboard seperti area sekolah. |
| `Frontend/src/components/AccountDropdown.vue` | Label fallback area platform adalah `Administrator Platform`. |
| `Backend/src/update_profile/update-profile.service.ts` dan `Backend/src/update_profile/entities/update-profile-admin.entity.ts` | Profil admin platform saat ini berisi identitas administrator tanpa field role. Jangan menganggap role sekolah tersedia pada respons platform. |

Referensi riwayat: `Docs/Issues/066-pesan-sesi-sesuai-role-dan-breadcrumb-di-kanan.md` dan `Docs/Issues/069-datetime-tengah-bar-informasi-sesi.md`. Gunakan sebagai konteks perilaku, bukan menyalin status selesai atau bukti pengujian issue lama.

## 3. Batas cakupan dan invariant

- Pakai komponen `SessionInfoBar` yang sudah ada; satu implementasi jam dan satu implementasi markup breadcrumb.
- Integrasikan pada layout konten administrator, sehingga berlaku pada semua tab tanpa perubahan setiap halaman modul.
- Informasi akun harus mengikuti profil yang berhasil dimuat untuk konteks administrator platform. Jangan mengambil role dari localStorage, menebak dari URL saja, atau menampilkan identitas akun sebelumnya.
- Saat profil belum tersedia/gagal, gunakan pesan netral existing `Informasi sesi belum tersedia.` Jam dan breadcrumb tetap berfungsi.
- Label `Administrator Platform` adalah keterangan konteks akun platform yang sudah terautentikasi; bukan role baru dan bukan dasar pemberian izin.
- Jangan memberi pesan klaim audit log pada platform hanya karena pesan admin sekolah memilikinya. Teks platform cukup menyebut jenis akun.
- Jam memakai locale `id-ID` dan zona waktu perangkat seperti komponen sekolah sekarang. Jangan menambah label WIB atau memaksa zona waktu tanpa kebutuhan baru.
- Breadcrumb mengikuti `activeTabPath` dan nama tab aktif, bukan URL browser atau riwayat klik sidebar. Tidak membuat link palsu atau aksi navigasi baru.
- Tab aktif, pergantian komponen, fallback modul, fokus, dan perilaku sidebar existing harus tetap bekerja.
- Tampilan/pesan admin sekolah dan pegawai harus tetap sama seperti sebelum perubahan ini.
- Tidak termasuk perubahan hak akses, login, skema database, backend, sidebar, dropdown akun, commit, push, atau deploy.

## 4. Langkah implementasi berurutan

### Langkah 1 — Periksa instruksi dan kondisi awal

1. Baca instruksi repository yang berlaku (`AGENTS.md` bila ada pada root/ancestor/folder terkait).
2. Jalankan `git status --short`; catat perubahan pengguna yang sudah ada. Jangan reset, stash, atau menimpa perubahan tersebut.
3. Baca file pada tabel bagian 2 dan tes terkait di bagian 5. Pastikan nama API/helper/props masih sama.
4. Konfirmasi kontrak profil platform pada service/entity, serta alur mount/unmount dashboard dan logout. Telusuri kapan profil lama dibersihkan.
5. Bila perilaku sudah diperbaiki oleh perubahan lain, pakai implementasi tersebut dan kerjakan hanya kekurangan yang tersisa.

Output langkah ini: daftar file yang benar-benar perlu diubah dan penjelasan singkat sumber identitas sesi. Jangan menjalankan build baseline.

### Langkah 2 — Beri komponen bersama dukungan pesan platform

1. Perluas `SessionInfoBar.vue` dengan prop opsional bertipe `SessionMessage`, misalnya `sessionMessage?: SessionMessage`. Gunakan tipe existing dari `sessionInfo.ts`.
2. Computed pesan memakai `props.sessionMessage ?? getSessionMessage(props.role)`. Pemanggil sekolah/pegawai yang tidak mengirim prop baru harus tetap memperoleh pesan existing.
3. Jangan menambah role `Super Admin`, jangan memetakan semua role asing ke administrator, dan jangan mengubah arti role `admin` milik sekolah.
4. Pesan platform dibentuk di pemanggil administrator: saat profil platform siap, kirim `{ opening: 'Masuk sebagai Administrator Platform.', detail: '' }`. Saat profil belum siap, jangan kirim override agar fallback netral berlaku.
5. Tidak perlu timer, formatter tanggal, wrapper bar, atau CSS grid kedua. Tetap pakai milik komponen bersama.

Output langkah ini: komponen mendukung pesan platform tanpa mengubah hasil render pemanggil existing. Prop pesan hanya untuk presentasi, tidak mengatur autentikasi.

### Langkah 3 — Gunakan pembentuk breadcrumb yang sama

1. Karena algoritme `buildSchoolBreadcrumb` memakai tipe navigasi bersama dan tidak bergantung data sekolah, ubah nama ekspornya menjadi `buildNavigationBreadcrumb` agar sesuai pemakaian lintas area.
2. Cari semua referensi `buildSchoolBreadcrumb` dengan `rg`, lalu ubah import dan pemanggilnya, termasuk tes. Hindari meninggalkan dua implementasi algoritme yang sama.
3. Pertahankan seluruh perilaku helper: menu langsung, submenu, nama tab aktual, fallback nama tab, label kosong, dan deduplikasi berurutan.
4. Pada administrator, hitung breadcrumb dari `props.navigation`, `tabStore.activeTabPath`, dan `activeTab.value?.name` sebagaimana integrasi sekolah.
5. Contoh fixture tes: menu `Manajemen`, tab `Pengguna` menghasilkan `Manajemen / Pengguna`. Submenu `Akun` dengan tab `Daftar Pengguna` menghasilkan `Manajemen / Akun / Daftar Pengguna`.

Output langkah ini: satu helper bersama dipakai sekolah dan platform; breadcrumb mencakup tab aktif tanpa separator kosong.

### Langkah 4 — Integrasikan bar pada layout administrator

1. Di `ContentViews.vue` administrator, ambil store sesi existing menggunakan `useAuthStore`.
2. Gunakan informasi loading dan profil dari alur `fetchUser(true)`. Karena store dibagi dengan sekolah, pastikan langkah 5 dikerjakan sebelum mengandalkan keberadaan profil sebagai profil platform.
3. Ganti strip breadcrumb lama dengan `SessionInfoBar`, kirim breadcrumb dan pesan platform yang dijelaskan pada langkah 2.
4. Hapus computed breadcrumb lama, `prevBreadcrumb`, `changedIndex`, watcher, dan import reaktif yang tidak dipakai lagi. Hapus CSS animasi breadcrumb yang benar-benar tidak dipakai; pertahankan transisi konten/tab existing.
5. Pertahankan posisi bar di atas tablist. Jangan mengubah registrasi komponen, key panel, tombol tab, handler tab, atau fallbackProps untuk pekerjaan tampilan ini.
6. Gunakan warna komponen bersama terlebih dahulu. Sesuaikan hanya bila bukti visual menunjukkan warna area administrator tidak terbaca; jangan mengubah tema sekolah secara global.

Output langkah ini: semua halaman administrator menampilkan bar yang sama dengan informasi aktual sesuai tab.

### Langkah 5 — Cegah kilatan profil sesi sebelumnya

1. Di `views/administrator/DashboardView.vue`, ikuti pola pembersihan sesi pada dashboard sekolah: panggil `authStore.clearUser()` secara sinkron saat setup, sebelum render pertama dan sebelum request profil baru.
2. Pertahankan `requestGeneration` existing. Pastikan request profil lama yang selesai terlambat tidak memulihkan user setelah clear/logout/request baru.
3. Setelah mount, tetap gunakan pemuatan profil platform `fetchUser(true)`. Jangan mengganti dengan API sekolah.
4. Tidak perlu merombak store atau urutan request navigasi untuk issue ini. Jika urutan existing membuat pemuatan profil menunggu navigasi, pesan netral tetap harus aman selama waktu tunggu.
5. Periksa alur logout existing. Ubah hanya bila ditemukan celah yang membuat profil lama tampil pada bar baru; dokumentasikan alasannya dan tambah bukti terarah.

Output langkah ini: berpindah dari akun sekolah/pegawai ke platform tidak sempat menampilkan jenis akun/nama lama pada bar platform.

## 5. Pembuktian dengan tes terarah

Gunakan pola Vitest/Vue/Pinia existing. Perluas tes di dekat pemilik perilaku; jangan menguji dengan mencocokkan seluruh template atau daftar class CSS.

| Lokasi tes | Skenario wajib |
| --- | --- |
| `Frontend/src/components/Session/__tests__/SessionInfoBar.spec.ts` | Override pesan platform tampil; tanpa override pesan sekolah/pegawai tetap sama; jam berubah setelah satu detik; pergantian breadcrumb tidak membuat timer tambahan; unmount membersihkan timer. Pertahankan tes yang sudah mencakup perilaku ini. |
| `Frontend/src/utils/__tests__/sessionInfo.spec.ts` | Sesuaikan nama helper; menu langsung, submenu, fallback tab tidak dikenal, navigasi kosong, label kosong, dan duplikasi berurutan. |
| `Frontend/src/views/administrator/components/widgets/Content/__tests__/ContentViews.spec.ts` | Profil siap menampilkan pesan platform; null/loading/gagal tetap netral; breadcrumb mencakup tab aktif; klik tab mengubah label aktif dan konten; layout/tombol/panel tidak diganti tanpa perlu. Gunakan fixture profil platform tanpa role untuk mencerminkan kontrak API. |
| `Frontend/src/views/administrator/__tests__/DashboardView.spec.ts` (buat bila belum ada) | Seed store dengan profil sekolah, mount dashboard, buktikan store dibersihkan sebelum request baru selesai; mock navigasi/profil dan child layout agar tes tidak memanggil jaringan nyata. |
| `Frontend/src/stores/__tests__/authStore.spec.ts` | Jalankan regresi existing untuk clear sesi dan penolakan respons lama. Tambah tes hanya bila ada perubahan perilaku store. |
| `Frontend/src/views/sekolah/components/widgets/Content/__tests__/ContentViews.spec.ts` | Regresi integrasi sekolah setelah rename helper dan perluasan props komponen. |

Jalankan dari direktori `Frontend` setelah perubahan selesai:

```powershell
npm.cmd test -- src/components/Session/__tests__/SessionInfoBar.spec.ts src/utils/__tests__/sessionInfo.spec.ts src/views/administrator/components/widgets/Content/__tests__/ContentViews.spec.ts src/views/administrator/__tests__/DashboardView.spec.ts src/stores/__tests__/authStore.spec.ts src/views/sekolah/components/widgets/Content/__tests__/ContentViews.spec.ts
```

Jika lokasi tes dashboard ternyata sudah ada dengan nama berbeda, gunakan lokasi aktual. Jangan menjalankan command dengan path fiktif. Saat tes gagal, perbaiki akar masalah dan ulangi hanya tes yang relevan. Tidak perlu suite seluruh repository atau tes backend untuk rencana frontend ini.

## 6. Pemeriksaan visual dan aksesibilitas

1. Gunakan dev server dan sesi administrator platform yang tersedia. Jangan mencantumkan token, password, atau data sensitif dalam bukti.
2. Periksa pada lebar 360, 768, dan 1440 piksel, sidebar terbuka/tertutup, serta mode terang dan gelap.
3. Desktop: pesan kiri, tanggal/jam tengah, breadcrumb kanan. Pada lebar <=900px: susunan mengikuti komponen sekolah. Label panjang membungkus tanpa menambah scroll horizontal seluruh halaman.
4. Periksa perpindahan tab menu langsung, submenu, dan fallback modul. Jam harus tetap berjalan tanpa remount seluruh layout ketika tab berganti.
5. Pastikan ada `nav[aria-label="Breadcrumb"]`, urutan `ol/li`, `aria-current="page"` pada item terakhir, separator dekoratif tersembunyi dari pembaca layar, dan elemen `time` memiliki atribut datetime valid.
6. Jangan memberi `aria-live` per detik pada jam. Breadcrumb tidak perlu menjadi link jika aplikasi tidak menyediakan tujuan navigasinya.
7. Simpan screenshot dan catatan metode pada subfolder `evidence-breadcrumb-administrator/` di direktori planning ini. Jika hanya preview komponen/mock tersedia, tulis bahwa integrasi sesi nyata belum terbukti. Jika browser tidak tersedia, catat keterbatasannya; tes DOM bukan bukti layout browser.

## 7. Pemeriksaan akhir dan build

1. Tinjau diff: hanya perubahan yang diperlukan; tidak ada perubahan hak akses, kontrak backend, atau data. Pastikan semua referensi nama helper lama sudah ditangani.
2. Cocokkan hasil dengan acceptance criteria di bawah. Jangan menyatakan selesai jika tes wajib masih gagal akibat perubahan ini.
3. Sesudah implementasi dan tes terarah selesai, jalankan `npm.cmd run build` dari `Frontend`. Tidak perlu build backend/mobile.
4. Catat command, exit code, dan ringkasan hasil. Jika gagal, bedakan regresi issue dari error existing. Perbaiki regresi; ulang build hanya bila ada perbaikan yang relevan, lalu catat semua percobaan secara jujur.
5. Hindari `npm.cmd run lint`/format seluruh proyek karena script existing melakukan auto-fix luas. Jika perlu format, batasi pada file yang disentuh.
6. Perbarui status dokumen menjadi DONE hanya bila requirement terpenuhi; jika ada batas pembuktian material gunakan PARTIAL dan sebutkan bagian yang belum terverifikasi.
7. Laporan akhir implementasi menyebut perubahan material, tes/build yang benar-benar dijalankan, bukti visual, dan keterbatasan. Tidak melakukan commit/push/deploy tanpa instruksi tambahan.

## 8. Acceptance criteria

- [ ] Satu bar informasi menggantikan strip breadcrumb lama di atas tab administrator Selanga.
- [ ] Profil platform yang siap menampilkan `Masuk sebagai Administrator Platform.` tanpa bergantung field role yang tidak dikirim API.
- [ ] Loading, gagal profil, dan pergantian konteks akun tidak menampilkan identitas lama atau mengklaim sesi platform siap.
- [ ] Tanggal/jam berjalan sampai detik, mengikuti perilaku sekolah, dengan satu timer dan cleanup saat unmount.
- [ ] Breadcrumb memuat menu/submenu/tab aktual, fallback aman, tanpa label kosong atau duplikasi berurutan.
- [ ] Desktop dan layar sempit mengikuti susunan yang ditentukan; tidak overflow dan terbaca pada light/dark.
- [ ] Semantik breadcrumb/time aksesibel; jam tidak diumumkan setiap detik oleh pembaca layar.
- [ ] Tab, panel, fokus existing, fallback modul, dan sidebar tidak mengalami regresi.
- [ ] Sekolah dan pegawai mempertahankan pesan dan perilaku existing.
- [ ] Komponen jam/bar dan helper breadcrumb dipakai bersama, tanpa implementasi duplikat.
- [ ] Tes terarah dan build dicatat; bukti visual atau batas verifikasinya dijelaskan.
- [ ] Tidak ada perubahan database, hak akses, deploy, atau perubahan pengguna yang tertimpa.

## 9. Catatan pelaksanaan (diisi AI pelaksana)

- Status implementasi: belum dimulai.
- File material yang berubah: belum ada.
- Command tes dan hasil: belum dijalankan.
- Command build dan hasil: belum dijalankan.
- Bukti visual: belum dibuat.
- Risiko/keterbatasan yang tersisa: belum dievaluasi saat implementasi.
