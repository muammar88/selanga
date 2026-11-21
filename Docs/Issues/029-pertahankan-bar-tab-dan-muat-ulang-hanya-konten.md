# Issue 029 — Pertahankan bar tab saat berpindah tab; muat ulang hanya area konten

## Status dan tujuan

`SELESAI` — diimplementasikan 21 November 2026 berdasarkan keputusan diskusi pengguna.

Perbaiki navigasi tab frontend web Selanga pada area Administrator dan Sekolah. Membuka menu/submenu menampilkan seluruh tab milik kelompok tersebut dan membuka tab default. Berpindah tab dalam kelompok yang sama hanya mengganti dan memuat ulang konten halaman. Bar tab, sidebar, dan header tetap terpasang serta tidak ikut berkedip atau memuat ulang.

Bagian instruksi di bawah dipertahankan sebagai rujukan implementasi dan bukti pekerjaan yang telah dilakukan.

## Hasil implementasi

Perilaku yang sebelumnya bermasalah dan sudah dibuktikan:

- Resolver ikon tab Sekolah membuat `defineAsyncComponent()` baru setiap kali template dirender. Saat path aktif berubah, tipe komponen ikon ikut berubah sehingga ikon diremount meskipun bar tab tetap.
- Watcher navigasi Sekolah selalu membuka ulang kelompok default ketika prop `navigation` menerima array baru. Ini dapat mereset tab aktif saat navigasi hanya diperbarui dengan isi yang masih setara.
- `setActiveTab()` belum memvalidasi keanggotaan path dan kelompok kosong mempertahankan tab lama, sehingga state lama dapat bertahan ketika izin atau pilihan navigasi berubah.
- Tab Sekolah sebelumnya berupa elemen `<div>`, sehingga tidak memiliki perilaku tombol dan atribut tab yang semantik.

Perubahan utama:

- Store sekarang memisahkan penggantian kelompok (`addTab`), rekonsiliasi grup aktif saat navigasi berubah (`syncActiveTabGroup`), dan pemilihan tab (`setActiveTab`). Path aktif divalidasi dan klik pada tab aktif menjadi no-op.
- Sidebar Administrator dan Sekolah hanya merekonsiliasi kelompok ketika data navigasi berubah; perubahan path aktif cukup memperbarui indikator dan panel. Kelompok kosong atau path yang tidak lagi diizinkan menghasilkan fallback/default yang valid atau state kosong.
- Bar tab dan ikon memakai key/referensi stabil. Konten tetap memakai key path di dalam boundary panel; tidak ada `KeepAlive` atau cache data.
- Tab Sekolah memakai tombol nyata dengan `role="tab"`, `aria-selected`, `aria-controls`, label, panel terkait, dan fokus yang dipertahankan.
- State tab dibersihkan saat logout agar tidak terbawa lintas sesi.

## Catatan verifikasi pelaksanaan

- `npm test` dari `Frontend`: 9 file tes dan 23 tes lulus.
- Tes komponen membuktikan bar, panel, tombol tab, dan ikon yang sama tetap terpasang saat hanya konten berganti; klik tab aktif tidak menambah mount; kembali ke tab sebelumnya memasang ulang panel; klik cepat A → B → C berakhir pada C.
- ESLint terarah untuk seluruh file yang diubah lulus tanpa error.
- `npm run type-check` dijalankan, tetapi proyek masih gagal pada error baseline di luar file issue (antara lain `BaseButton.vue`, `InputCKEditor.vue`, `sekolahStore.ts`, dan alias registry). Tidak ada error typecheck yang menunjuk file implementasi 029.
- Smoke test browser terautentikasi belum dapat dilakukan karena sesi/login dan otomasi browser tidak tersedia dalam lingkungan pelaksanaan. Perilaku remount diverifikasi melalui tes komponen jsdom.
- `npm run build` dari `Frontend` dijalankan tepat satu kali dan berhasil: 7.785 modul ditransformasi, selesai dalam 32,80 detik. Build hanya mengeluarkan peringatan aset `/images/pattern1.png` yang diselesaikan saat runtime dan ukuran chunk yang besar.

## Instruksi wajib untuk AI pelaksana

1. Baca seluruh issue, instruksi repository yang berlaku, dan `git status --short` sebelum mengedit. Pertahankan perubahan pengguna yang sudah ada.
2. **Langsung kerjakan seluruh pekerjaan dalam issue yang belum selesai.** Jika sebagian perilaku sudah benar, gunakan kembali dan perbaiki bagian yang masih bermasalah. Jangan berhenti pada analisis, rencana, atau tawaran untuk melanjutkan.
3. **Jangan terlalu banyak bertanya.** Keputusan perilaku sudah ditetapkan di bawah. Tentukan pilihan implementasi rutin dari kode dan pola repository. Bertanya hanya untuk keputusan material tentang keamanan, data, biaya, kontrak publik, atau tindakan sulit dibatalkan yang belum terjawab.
4. Telusuri alur navigasi dan buktikan bagian mana yang dibuat ulang sebelum mengedit. Jangan menganggap semua reload berasal dari request API atau langsung menambahkan cache.
5. **Build hanya SATU KALI TOTAL, di AKHIR pekerjaan**, dengan `npm run build` dari direktori `Frontend`, setelah implementasi, tes terarah, typecheck, dan pemeriksaan non-build selesai.
6. Jangan build di tengah pekerjaan. Jangan menjalankan `build-only`, build Backend/Mobile, rebuild Docker, watch build, atau push yang memicu CI sebagai build tambahan. Jangan menjalankan build tiga kali untuk tiga area/perubahan.
7. Jika build final gagal, baca log dan perbaiki penyebab dalam lingkup. Verifikasi perbaikan dengan tes/typecheck tanpa build ulang. Jangan menjalankan build kedua tanpa instruksi baru pengguna; laporkan kegagalan build serta bahwa source terakhir belum dibuktikan oleh build sukses.
8. Jangan commit, push, deploy, mengubah database, atau menjalankan seed untuk issue frontend ini tanpa permintaan pengguna.
9. Sebelum selesai, periksa checklist dan langsung tuntaskan sisa pekerjaan dalam lingkup yang masih bisa dilakukan. Jika pengujian browser terhambat lingkungan/login, selesaikan pekerjaan lain dan laporkan bukti yang belum tersedia secara jujur.

## Keputusan perilaku yang sudah disepakati

**Yang dipertahankan adalah wadah dan deretan tab, bukan instance konten setiap tab.** Pengguna mengizinkan konten dimuat ulang ketika berpindah tab. Jangan membalik kebutuhan menjadi mempertahankan seluruh isi tab dengan `<KeepAlive>`.

Istilah:

- **Kelompok tab**: daftar tab milik satu menu langsung atau satu submenu yang dipilih.
- **Bar tab**: deretan tombol tab beserta ikon dan indikator aktif.
- **Area konten**: komponen halaman di bawah bar tab, misalnya daftar siswa atau daftar pegawai.
- **Tab default**: tab pertama dalam urutan kelompok yang diberikan navigasi existing. Jika saat audit ditemukan aturan default eksplisit yang sudah berlaku, gunakan aturan tersebut dan catat. Jangan membuat field/config/backend baru untuk default.
- **Reload konten**: komponen konten tab tujuan dipasang dan menjalankan pemuatan datanya sesuai lifecycle existing. Ini bukan reload dokumen browser.

### Contoh konkret

Submenu A mempunyai tab Siswa, Pegawai, dan Kelas, dengan default Siswa.

1. Buka submenu A: ketiga tab langsung tersedia di bar tab; hanya konten Siswa dibuka.
2. Pilih Pegawai: ketiga tombol tetap terpasang dengan urutan yang sama; indikator aktif berpindah; hanya konten Pegawai dimuat.
3. Pilih Kelas: bar tab tetap; hanya konten Kelas dimuat.
4. Kembali ke Siswa: bar tab tetap; konten Siswa boleh dibuat ulang dan mengambil data lagi. Filter/pagination lokal tidak diwajibkan tersimpan.
5. Pilih tab yang sudah aktif: tidak membuat ulang konten atau memicu pemuatan baru hanya akibat klik itu.
6. Buka submenu B: kelompok tab A diganti dengan semua tab B, kemudian default B dibuka. Tab A tidak diakumulasi bersama B.
7. Kembali dari B ke A: buka default A. Tidak perlu menambahkan fitur mengingat tab terakhir per kelompok.
8. Membuka/menutup menu induk yang hanya menjadi wadah submenu cukup mengubah expanded state sidebar; jangan otomatis mengganti konten aktif. Pilihan submenu yang membuka kelompok tabnya.

## Temuan awal dan file rujukan

Semua path berikut relatif terhadap `D:\PROJECT\Selanga`. Periksa ulang source aktual sebelum mengedit.

- `Frontend/src/stores/useTabStore.ts`: state `tabs`, `activeTabPath`; `addTab()` mengganti kelompok, menghapus path duplikat, lalu memilih path pertama; `setActiveTab()` mengubah path aktif. Pertahankan pemisahan operasi memilih kelompok dengan memilih tab.
- `Frontend/src/views/administrator/components/widgets/Sidebar/SidebarArea.vue`: `openTabGroup()`, handler menu/submenu, dan pemilihan awal navigasi.
- `Frontend/src/views/sekolah/components/widgets/Sidebar/SidebarArea.vue`: `openTab()`, handler menu/submenu, dan watcher navigasi awal.
- `Frontend/src/views/administrator/components/widgets/Content/ContentViews.vue`: bar tab dan dynamic component; transition sudah membungkus konten; konten mempunyai key path aktif.
- `Frontend/src/views/sekolah/components/widgets/Content/ContentViews.vue`: struktur serupa; `getIcon()` saat ini membuat `defineAsyncComponent()` baru ketika dipanggil dari template. Periksa apakah perubahan identitas komponen ikon membuat ikon terpasang ulang saat tab aktif berubah; jika terbukti, gunakan resolver/referensi komponen yang stabil.
- `Frontend/src/views/administrator/components/widgets/Sidebar/navigationIcons.ts`: resolver ikon existing; evaluasi kecocokannya sebelum menambah implementasi lain.
- `Frontend/src/views/administrator/components/AdministratorArea.vue` dan `Frontend/src/views/sekolah/components/DashboardArea.vue`: pemilik layout yang perlu tetap terpasang.
- `Frontend/src/views/administrator/components/registry/tabComponents.ts` dan `Frontend/src/views/sekolah/components/registry/tabComponents.ts`: registry komponen halaman.
- `Frontend/src/modules/Sekolah/DaftarSiswa/DaftarSiswa.vue`: contoh konten dengan `onMounted(() => fetchData())`. Pemuatan ini memang boleh berjalan kembali ketika kembali ke tab Siswa.
- `Frontend/src/types/navigation.ts`, `Frontend/src/types/tab.ts`, `Frontend/package.json`, dan konfigurasi Vitest: gunakan kontrak dan alat existing.

Kode awal menunjukkan transition konten sudah terpisah dari bar tab. Karena itu, **jangan mengklaim layout pasti remount tanpa bukti**. Re-render Vue biasa bukan remount dan bukan reload dokumen. Telusuri apakah gejala berasal dari parent/key, watcher yang mereset kelompok, identitas ikon yang berubah, atau loading/animasi yang terlalu luas. Perbaiki penyebab yang benar-benar ditemukan.

Santrensmart hanya referensi diskusi; tidak perlu mengubah repository tersebut atau menganggapnya memakai cache tab. Kebutuhan final di issue ini adalah acuan perilaku.

## Invariant dan batas pekerjaan

1. Pada setiap kelompok valid yang tidak kosong, path aktif harus termasuk dalam daftar tab kelompok tersebut.
2. Memilih tab hanya mengubah path aktif; tidak memanggil ulang pemilihan kelompok, mengganti array tab, mengambil ulang navigasi, atau mereset default.
3. Seluruh tab kelompok ditampilkan sejak kelompok dibuka, tetapi konten tab lain tidak perlu dipasang atau mengambil data sebelum dipilih.
4. Bar tab boleh re-render untuk mengubah kelas/atribut aktif. Node tombol dan instance ikon yang sama harus dipertahankan; tidak ada animasi masuk ulang seluruh bar.
5. Key tombol memakai identitas tab yang stabil dan unik sesuai data existing. Key konten mengikuti path agar pergantian halaman terisolasi pada area konten.
6. Loading, skeleton, error, fallback halaman, dan transition pergantian konten tidak boleh membungkus ulang atau mengganti seluruh layout/bar tab.
7. Watcher inisialisasi navigasi tidak boleh mengembalikan tab aktif yang masih valid ke default hanya karena navigasi menerima array baru dengan kelompok yang sama. Jika izin/navigasi benar-benar berubah dan tab aktif tidak lagi tersedia, pilih fallback valid sesuai navigasi terbaru.
8. Menangani kelompok kosong, path tidak terdaftar, serta izin yang berubah harus aman: tidak crash atau menampilkan konten kelompok lama sebagai kelompok baru. Gunakan empty state/fallback existing dan kosongkan state yang sudah tidak valid bila perlu. Jangan membuat API baru.
9. Pertahankan autentikasi, pembatasan tenant/role, perilaku sidebar mobile, dark mode, dan layout existing. Jangan menyimpan tab lintas logout atau perpindahan tenant.
10. Pertahankan aksesibilitas tombol tab: tombol nyata, label, penanda aktif/`aria-selected`, hubungan panel bila relevan, dan fokus yang tidak hilang saat klik. Jangan memasang `key` path aktif pada parent layout atau bar tab.
11. Tidak perlu `<KeepAlive>`, cache data global, preload semua konten, pengingat filter/pagination, dependency baru, redesign visual, atau refactor Backend/Mobile.

## Langkah pengerjaan berurutan

### Langkah 1 — Audit dan reproduksi

1. Baca file rujukan serta perubahan lokal. Catat perilaku yang sudah benar agar tidak dibangun ulang tanpa alasan.
2. Pilih kelompok dengan minimal dua tab di Sekolah dan, jika tersedia, Administrator. Gunakan data navigasi existing; jangan membuat data produksi hanya untuk pengujian.
3. Telusuri klik sidebar → pemilihan kelompok → store → bar tab → registry → mount konten.
4. Amati pergantian tab melalui browser/devtools atau tes komponen terarah. Bedakan request dokumen, request navigasi, request data konten, remount layout/bar/ikon, dan re-render kelas aktif.
5. Catat akar masalah yang terbukti beserta file/fungsinya. Instrumentasi sementara harus dibuang sebelum selesai.

### Langkah 2 — Benahi pemilihan kelompok dan path aktif

1. Gunakan store existing sebagai pemilik daftar tab dan path aktif. Jangan menambah store paralel atau salinan state aktif di komponen konten.
2. Saat memilih menu langsung/submenu baru, ganti kelompok secara utuh dan pilih default dalam satu alur sinkron agar konten tidak sempat memilih path dari kelompok lama.
3. Saat memilih tab dalam kelompok sama, validasi keanggotaan path lalu ubah hanya path aktif. Klik path yang sudah aktif tidak melakukan pekerjaan tambahan.
4. Periksa watcher sidebar kedua area. Inisialisasi default dilakukan saat diperlukan, bukan pada setiap render/pemilihan tab atau pembaruan navigasi yang setara.
5. Pertahankan expanded state menu induk terpisah dari state tab. Tangani navigasi kosong/izin berubah sesuai invariant.

### Langkah 3 — Stabilkan bar tab dan layout

1. Pastikan layout, header, sidebar, dan bar tab berada di luar boundary penggantian konten, loading konten, dan transition konten.
2. Pertahankan identitas node tombol melalui key stabil; jangan mengikat key bar/layout ke path aktif.
3. Jika resolver ikon menghasilkan tipe komponen baru setiap render, ubah ke pola resolver stabil yang cocok dengan fasilitas existing. Jangan menambah wrapper async baru pada setiap panggilan template.
4. Pertahankan seluruh tab kelompok; hanya kelas/atribut aktif yang berubah saat tab dipilih.
5. Periksa pada layar kecil: posisi scroll horizontal bar tidak kembali ke awal akibat node dibuat ulang. Pergerakan yang diperlukan agar tab aktif terlihat tetap diperbolehkan.

### Langkah 4 — Isolasi pemuatan konten

1. Render satu komponen konten aktif melalui registry existing dan gunakan fallback existing untuk path yang belum memiliki implementasi.
2. Batasi transition dan loading pada panel konten di bawah tab.
3. Pastikan kembali ke tab sebelumnya memasang ulang kontennya sesuai lifecycle existing; jangan menonaktifkan fetch halaman demi menyembunyikan gejala reload bar.
4. Jangan menambah fetch manual pada handler tab jika mount halaman sudah menjalankannya; hindari fetch ganda yang baru disebabkan perbaikan ini.
5. Saat A → B → C dipilih cepat, pastikan konten terakhir sesuai C, indikator aktif tidak kembali ke A, dan error/request tab lama tidak menimpa panel baru.

### Langkah 5 — Buktikan perilaku tanpa build

Gunakan tes terarah pada invariant state dan batas remount, dengan framework terpasang. Stub halaman/ikon dan hitung mount bila sesuai. Jangan menambah dependency hanya untuk tes atau menulis snapshot besar yang sekadar meniru template.

| Skenario | Hasil wajib |
| --- | --- |
| Buka menu langsung dengan beberapa tab | Semua tab kelompok terlihat; hanya default dimount. |
| Buka submenu dengan beberapa tab | Semua tab submenu terlihat; hanya default dimount. |
| A → B dalam kelompok sama | Daftar/urutan dan node tombol tetap; layout/bar/ikon tidak remount; panel B dimount. |
| B → A | Panel A dimount ulang; bar tetap; fetch lifecycle A boleh berjalan. |
| Klik tab aktif | Tidak remount atau fetch tambahan akibat klik. |
| Pindah kelompok | Tab lama diganti, tidak digabung; default kelompok baru aktif. |
| Buka/tutup induk berisi submenu | Hanya expanded state berubah; kelompok/konten aktif tidak reset. |
| Navigasi diperbarui dengan isi setara | Tab aktif valid tetap aktif. |
| Kelompok kosong/path tidak sah/izin berubah | Empty state/fallback aman; tidak ada konten lama yang salah konteks. |
| Klik cepat A → B → C | Panel akhir C; tidak ada reset default atau error tak tertangani. |
| Layar kecil dan keyboard | Tab dapat digunakan; fokus serta posisi bar tidak hilang karena remount. |

1. Jalankan tes yang relevan saja dan typecheck tanpa emit sesuai konfigurasi proyek. Perbaiki kegagalan dalam lingkup sebelum build final.
2. Lakukan smoke test browser kedua area bila sesi tersedia. Di Network, klik tab tidak boleh menyebabkan request dokumen baru atau fetch ulang navigasi hanya akibat pergantian tab. Request API milik konten tujuan diperbolehkan.
3. Jika hanya satu tab tersedia pada suatu area, buktikan multi-tab melalui fixture pengujian; laporkan keterbatasan smoke test aktual.
4. Periksa diff untuk memastikan tidak ada instrumentasi tersisa, perubahan aplikasi lain, atau perubahan di luar lingkup.

### Langkah 6 — Build final satu kali dan penutupan

1. Setelah langkah 1–5 selesai, jalankan **satu kali** `npm run build` dengan working directory `D:\PROJECT\Selanga\Frontend`.
2. Catat hasil build sebenarnya. Ikuti instruksi kegagalan build di atas; jangan mengulang otomatis.
3. Update status dan checklist issue ini berdasarkan bukti. Jangan centang pengujian yang belum dijalankan.
4. Laporan akhir cukup berisi akar masalah, perubahan utama, hasil tes/typecheck, hasil satu build final, dan hambatan material yang masih ada. Jika ada pekerjaan dalam lingkup yang belum selesai tetapi masih dapat dikerjakan, kerjakan sebelum mengakhiri.

## Checklist selesai

- [x] Akar masalah reload/kedipan bar tab dibuktikan dan dicatat.
- [x] Membuka menu/submenu menampilkan seluruh tab kelompok dan membuka default.
- [x] Perpindahan tab tidak mengganti kelompok atau mereset default.
- [x] Layout, bar, tombol tab, dan ikon stabil saat konten berganti.
- [x] Hanya panel konten yang dimuat ulang; tidak menggunakan KeepAlive untuk menyimpan halaman.
- [x] Klik tab aktif tidak memuat ulang konten.
- [x] Pindah kelompok, watcher navigasi, fallback, dan perubahan izin aman.
- [x] Administrator dan Sekolah diperiksa; tab Sekolah kini aksesibel dan perilaku sidebar mobile dipertahankan lewat inspeksi kode.
- [x] Tes terarah/typecheck dijalankan; tes lulus dan kegagalan typecheck baseline dicatat.
- [x] Smoke test browser tidak tersedia; hambatan serta bukti pengganti melalui tes komponen dicatat.
- [x] Build Frontend dilakukan tepat satu kali di akhir; hasil dicatat tanpa klaim berlebihan.
- [x] Seluruh sisa pekerjaan dalam lingkup yang dapat dikerjakan sudah dituntaskan.
