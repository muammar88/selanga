# Issue 017 — Perbaiki Ikon, Submenu, dan Ringkasan Administrator di Production Outletpulsa

## Status

`DEPLOYED_PENDING_UI_VERIFICATION` — frontend production di server Outletpulsa
sudah diperbarui pada 20 November 2026. HTML dan aset publik `selanga.com`
terverifikasi sesuai image perbaikan. Pengujian interaksi setelah login
administrator masih belum dilakukan; issue belum dinyatakan `DONE`.

## Masalah dan tujuan

Screenshot production Outletpulsa menunjukkan ikon beberapa menu administrator berupa tanda tanya dan tab Ringkasan menampilkan `Fitur Dalam Pengembangan... : )`. Pengguna juga melaporkan submenu tidak muncul. Pada screenshot, parent menu masih tertutup; hilangnya label submenu harus direproduksi dengan membuka parent, bukan disimpulkan hanya dari screenshot.

Tujuan issue ini adalah memastikan production menyajikan frontend yang benar: ikon menu tampil, submenu dari API dapat dibuka dan dibaca, serta Ringkasan merender Dashboard yang sudah tersedia. Cari dan perbaiki akar masalah pada jalur source → build → artefak → server → browser. Jangan mengulang implementasi yang sudah benar hanya karena production masih bermasalah.

## Instruksi wajib untuk AI pelaksana

1. Baca issue ini, instruksi repository yang berlaku, dan Issue 006 sebelum bekerja. Periksa `git status --short`; pertahankan perubahan pengguna yang tidak terkait.
2. Kerjakan mandiri dan jangan terlalu banyak bertanya. Gunakan source, konfigurasi, dan bukti runtime untuk keputusan rutin. Jangan meminta konfirmasi untuk setiap file atau langkah pemeriksaan.
3. Jika masih ada pekerjaan dalam cakupan yang dapat dikerjakan, langsung lanjutkan sampai selesai. Jangan berhenti pada rencana, diagnosis, atau perbaikan lokal jika verifikasi yang tersedia belum dilakukan.
4. Bedakan fakta, dugaan, dan hal yang belum diverifikasi. Status `DONE` pada Issue 006 bukan bukti bahwa production sudah menerima perbaikannya.
5. Jangan mengakses atau menulis secret ke laporan, log, screenshot, atau issue. Redaksi token, cookie, kredensial, dan data pengguna pada bukti.
6. Issue ini mengizinkan diagnosis dan perbaikan lokal, bukan otomatis mengizinkan deployment, push, perubahan database, atau restart production. Gunakan otorisasi yang sudah ada bila memang diberikan dalam sesi. Jika belum ada, siapkan perubahan, artefak, pemeriksaan, dan rollback terlebih dahulu; minta persetujuan hanya pada langkah production yang konkret. Jangan meminta ulang persetujuan yang sudah diberikan.
7. Jika akses production atau akun uji belum tersedia, selesaikan pekerjaan independen terlebih dahulu dan catat kebutuhan akses yang spesifik. Jangan mengarang URL, hasil inspeksi server, atau hasil login.
8. **Production build frontend hanya satu kali di fase paling akhir.** Jangan build saat audit, jangan build setiap selesai edit, dan jangan menjalankan tiga build untuk mencoba-coba. Semua koreksi, format, pemeriksaan statis, serta verifikasi dev harus selesai sebelum build final.
9. Hitung build yang dijalankan tidak langsung: Dockerfile, CI, dan skrip deploy dapat menjalankan `npm run build` juga. Pilih satu tempat build, lalu gunakan kembali artefak/image yang sama untuk preview dan deployment. Jangan build lokal lalu build ulang dalam Docker/CI untuk perubahan yang sama.
10. Jika build final gagal, jangan mengklaim berhasil atau memakai artefak parsial. Baca kegagalannya, perbaiki penyebabnya, dan dokumentasikan bahwa pengulangan diperlukan karena kegagalan nyata. Jangan melakukan pengulangan build yang sukses tanpa perubahan atau alasan material.

## Bukti awal dari repository

Issue terkait:

`Docs/Issues/006-perbaiki-sidebar-submenu-dan-navigasi-administrator.md`

Issue 006 mencatat tiga masalah frontend lama:

- Label `sub.name` dikomentari sehingga tombol submenu terbentuk tanpa teks.
- Nama ikon backend seperti `building-columns`, `money-bill-wave`, dan `cogs` tidak cocok dengan konversi nama komponen Tabler, lalu jatuh ke ikon tanda tanya.
- Path `ringkasan` belum terdaftar pada registry sehingga konten jatuh ke halaman fallback.

Saat pemeriksaan awal issue ini dibuat, source lokal sudah memiliki:

- Rendering `<span class="min-w-0 truncate">{{ sub.name }}</span>` pada sidebar administrator.
- `navigationIcons.ts` dengan alias ikon legacy dan fallback netral `IconLayoutGrid`.
- Key `ringkasan` pada registry yang mengarah ke `Administrator/Dashboard/Dashboard.vue`.
- Fallback administrator yang terpisah dari fallback sekolah.

Artinya, source lama di production, artefak yang salah, jalur hosting yang keliru, atau cache masih merupakan hipotesis. Jangan menetapkannya sebagai akar masalah sebelum dibandingkan dengan berkas yang benar-benar disajikan.

Temuan konfigurasi yang perlu diperhatikan:

- `.github/workflows/main.yml` terpicu pada branch `master` dan memakai tag image tetap `1.0.0`. Pastikan apakah workflow ini benar-benar jalur deploy Outletpulsa yang aktif; jangan menganggapnya otomatis demikian.
- Workflow tersebut memuat `docker compose down -v` dan `prisma migrate reset --force`. **Jangan jalankan workflow tersebut apa adanya untuk issue frontend ini**, karena berisiko menghapus volume/data. Bila workflow itu jalur yang dipakai, siapkan jalur update frontend yang aman tanpa menjalankan operasi tersebut dan jelaskan perubahan yang diperlukan.

## File awal untuk ditelusuri

```text
Frontend/src/views/administrator/DashboardView.vue
Frontend/src/views/administrator/components/AdministratorArea.vue
Frontend/src/views/administrator/components/widgets/Sidebar/SidebarArea.vue
Frontend/src/views/administrator/components/widgets/Sidebar/navigationIcons.ts
Frontend/src/views/administrator/components/widgets/Content/ContentViews.vue
Frontend/src/views/administrator/components/registry/tabComponents.ts
Frontend/src/stores/useTabStore.ts
Frontend/src/types/navigation.ts
Frontend/src/modules/Administrator/Dashboard/Dashboard.vue
Frontend/src/modules/Administrator/NotFound.vue
Frontend/src/modules/Sekolah/NotFound.vue
Frontend/package.json
Frontend/vite.config.ts
Frontend/Dockerfile
docker-compose.yml
.github/workflows/main.yml
```

Cari lokasi service `get_main_data` dan endpoint navigasi aktual dengan `rg`. Baca konfigurasi proxy/hosting yang benar-benar digunakan bila tersedia. Daftar di atas adalah titik awal, bukan alasan mengubah seluruh file.

## Langkah 1 — Audit tanpa build

1. Catat branch, commit HEAD, dan perubahan working tree yang relevan. Pastikan perbaikan Issue 006 berada pada source yang akan dirilis, bukan hanya pada branch atau working tree lain.
2. Telusuri aliran navigasi: respons API → menu/submenu → kelompok tab → active path → registry → komponen.
3. Periksa kembali label submenu, resolver ikon, alias `ringkasan`, dan fallback. Pastikan kapitalisasi import cocok untuk filesystem Linux.
4. Periksa Dashboard yang dituju dan kebutuhan API-nya. Bedakan registry gagal menemukan komponen, import chunk gagal, API dashboard gagal, serta komponen yang memang belum dibuat.
5. Identifikasi cara deploy sebenarnya: static folder, container, CI, reverse proxy, atau CDN. Catat domain dan route administrator yang terkonfirmasi tanpa menebak hostname dari sebutan Outletpulsa.
6. Hasil langkah ini harus berupa tabel singkat: area, kondisi source lokal, bukti production jika tersedia, dan pemeriksaan berikutnya. Belum menjalankan build.

## Langkah 2 — Reproduksi dan bandingkan production

Lakukan read-only dengan akses yang tersedia dan diizinkan:

1. Buka route administrator production dan catat waktu pemeriksaan, URL yang sudah disanitasi, serta perilaku Ringkasan.
2. Buka setiap parent menu. Periksa apakah submenu tidak diterima API, tidak dirender, tersembunyi CSS, atau hanya labelnya kosong. Jangan menyamakan keempat kondisi tersebut.
3. Periksa Console dan Network: request navigasi, path tab Ringkasan, error import module, request JS/CSS yang gagal, MIME type, serta respons API gagal.
4. Catat nama/hash JS dan CSS dari HTML production. Bila ada akses server, bandingkan dengan artefak yang dilayani dan image/container yang sedang aktif. Gunakan digest/image ID atau hash berkas sebagai bukti, bukan hanya tag image tetap.
5. Periksa URL aset dan nilai base Vite agar berkas tidak mengarah ke folder/domain yang salah. Periksa apakah domain administrator dilayani frontend lain atau rilis lama.
6. Bandingkan sesi normal dengan cache browser dinonaktifkan atau sesi privat. Periksa header cache HTML dan aset; periksa CDN/proxy/service worker hanya jika memang ada. Jangan menghapus cache atau storage pengguna secara massal.
7. Jika request chunk mendapatkan HTML fallback atau 404, telusuri konfigurasi hosting dan keberadaan chunk sebelum menyimpulkan bug Vue.
8. Jangan meminta atau menyimpan dump database production. Cukup bukti navigasi yang disanitasi bila diperlukan.

Hasil yang wajib dicatat: sumber mismatch yang terbukti, atau batas diagnosis yang masih bergantung pada akses production.

## Langkah 3 — Perbaiki sesuai penyebab yang terbukti

Pilih tindakan yang cocok, tidak perlu menjalankan semua cabang:

| Temuan                                               | Tindakan                                                                                                                                                             |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source sudah benar, server menyajikan rilis lama     | Perbaiki pemilihan artefak/image dan jalur rilis; jangan duplikasi perbaikan UI.                                                                                     |
| Domain/proxy menunjuk direktori atau container salah | Koreksi konfigurasi pada lapisan pemiliknya dan siapkan rollback konfigurasi lama.                                                                                   |
| HTML lama tersimpan di cache                         | Atur revalidasi HTML dan strategi cache sesuai hosting; invalidasi terarah saat rilis jika diperlukan. Aset berhash boleh memakai cache panjang.                     |
| HTML baru menunjuk chunk yang tidak tersedia         | Pastikan publikasi HTML dan aset konsisten; gunakan mekanisme rilis yang sudah tersedia dan hindari menghapus aset yang masih dibutuhkan sesi aktif secara prematur. |
| Perbaikan Issue 006 belum ada pada source rilis      | Bawa perbaikan relevan melalui alur repository yang benar dengan menjaga perubahan lain.                                                                             |
| Label, resolver ikon, atau registry masih rusak      | Perbaiki pada sidebar/helper/registry yang sudah ada; jangan membuat renderer atau registry tandingan.                                                               |
| API tidak mengirim submenu karena permission         | Telusuri kontrak dan permission yang memang dimiliki akun; jangan menambah menu statis atau melewati otorisasi.                                                      |
| Dashboard gagal mengambil data                       | Tangani penyebab endpoint/error yang terbukti dan state error secara jelas; jangan memakai data bisnis palsu agar tampak berhasil.                                   |

Invarian yang harus dijaga:

- Backend tetap sumber menu dan permission; frontend hanya merender menu yang diberikan.
- Registry tetap allowlist komponen. Jangan melakukan import bebas dari path API.
- `ringkasan` membuka Dashboard nyata yang tersedia.
- Ikon legacy yang ditemukan tetap kompatibel; ikon asing memakai fallback netral.
- Klik submenu menjaga kelompok tab dan tidak menambah tab duplikat.
- Parent submenu aktif terbuka dan navigasi keyboard tetap berfungsi.
- Jangan membuat halaman bisnis palsu untuk `statistik_sekolah`, `role_permission`, atau modul lain yang belum diimplementasikan. Catat kondisi modul tersebut secara terpisah dari bug Ringkasan.
- Jangan mengubah database, seed, autentikasi, branding, atau backend tanpa bukti kebutuhan dalam issue ini.
- Jangan memasang dependency baru atau sistem deployment baru bila mekanisme yang ada cukup.

## Langkah 4 — Verifikasi sebelum build final

1. Gunakan dev server untuk verifikasi UI dan perbaikan berulang; belum menjalankan production build.
2. Periksa ikon sesuai nilai API yang ditemukan, label submenu, buka/tutup parent, klik submenu berulang, pergantian tab, dan Ringkasan.
3. Periksa desktop dan mobile: label terbaca, tidak overflow horizontal, focus terlihat, Enter/Space bekerja, dan sidebar mobile menutup setelah pemilihan sesuai perilaku aplikasi.
4. Pastikan Dashboard benar-benar dirender, bukan hanya hilangnya teks fallback. Periksa data/API atau state kosong/error yang semestinya.
5. Format dan lint hanya file yang relevan. Jalankan pemeriksaan statis dan tes terarah yang cukup untuk perubahan; jika ada baseline error proyek, catat terpisah dan jangan menyebut semua pemeriksaan lulus.
6. Tambahkan tes regresi hanya bila dibutuhkan untuk logika yang berubah. Jangan membuat rangkaian tes besar untuk perubahan konfigurasi atau dokumentasi sederhana.
7. Tinjau diff dan selesaikan seluruh koreksi sebelum build. Siapkan langkah rilis, pemeriksaan pascarilis, dan rollback agar tidak perlu build ulang setelahnya.

## Langkah 5 — Satu production build di akhir

1. Pilih lokasi satu build final berdasarkan alur rilis yang sebenarnya.
2. Untuk alur artefak statis, jalankan `npm run build` sekali dari `Frontend`. Untuk alur Docker/CI, gunakan satu proses build image/CI yang menjalankan build frontend; jangan mendahuluinya dengan build lokal lain.
3. Catat perintah, lokasi eksekusi, waktu, durasi, exit code, jumlah build, commit sumber, dan lokasi artefak atau digest image. Identitas artefak harus mencerminkan source yang dibangun; jangan menyebut commit saja bila working tree masih mengandung perubahan yang ikut dibangun.
4. Periksa hasil build melalui preview/serving artefak yang sama. Jangan menjalankan build ulang untuk preview.
5. Bila deployment sudah diotorisasi, deploy artefak/image yang sama tanpa reset database, penghapusan volume, atau build ulang. Jika belum, sajikan hasil siap tinjau dan langkah production konkret untuk persetujuan akhir.
6. Simpan referensi rilis sebelumnya untuk rollback. Rollback menggunakan artefak/image sebelumnya, bukan build baru.

## Langkah 6 — Verifikasi pascarilis dan laporan

Jika akses dan otorisasi production tersedia:

1. Cocokkan HTML/aset atau digest image production dengan artefak final.
2. Uji sesi normal dan sesi baru: ikon, submenu, Ringkasan, dan pergantian tab.
3. Pastikan tidak ada chunk 404, respons HTML untuk file JS, atau error console yang terkait perubahan.
4. Pastikan menu tetap sesuai permission dan tidak ada regresi navigasi sekolah pada pemeriksaan singkat yang relevan.
5. Jika gagal, gunakan rollback yang disiapkan bila diotorisasi; catat gejala dan hasilnya. Jangan menyatakan selesai hanya karena deployment command berhasil.

Simpan bukti yang disanitasi di `Docs/Issues/017-evidence/` bila memang ada bukti runtime. Jangan membuat screenshot atau log palsu untuk memenuhi checklist.

## Acceptance criteria

- [ ] Penyebab production dibuktikan; hipotesis cache/deploy dibedakan dari fakta.
- [ ] Source dan artefak yang benar-benar dilayani production dapat dibandingkan dengan identitas yang jelas.
- [ ] Ikon menu yang dikenal tampil sesuai pemetaan; fallback tidak didominasi tanda tanya.
- [ ] Submenu yang diberikan API terbuka dan labelnya terbaca.
- [ ] Ringkasan merender Dashboard nyata, bukan fallback pengembangan.
- [ ] Kelompok tab, deduplikasi, active state, keyboard, dan tampilan mobile tetap benar.
- [ ] Modul yang memang belum tersedia ditangani jujur tanpa implementasi bisnis palsu.
- [x] Tidak ada perubahan permission atau operasi destruktif database/volume.
- [x] Pemeriksaan sebelum build selesai dan hasil/baseline error dicatat.
- [ ] Build final dilakukan sekali pada alur yang dipilih; tidak ada build ganda lokal–Docker–CI. Jika gagal dan harus diulang, alasannya serta jumlah aktual dicatat secara jujur.
- [ ] Artefak yang sama dipakai untuk preview dan rilis; rollback tersedia sesuai mekanisme hosting.
- [ ] Verifikasi production selesai jika akses dan otorisasinya tersedia.
- [x] Laporan aktual menyatakan pekerjaan tersisa secara spesifik; tidak mencentang hasil yang belum diverifikasi.

## Laporan penyelesaian yang wajib diisi

Tambahkan laporan pada akhir issue berisi:

1. Akar masalah yang terbukti dan bukti pembeda dari dugaan awal.
2. File/config yang berubah beserta alasan; sebutkan jika source UI tidak perlu diubah.
3. Hasil verifikasi ikon, submenu, Ringkasan, tab, keyboard, dan mobile.
4. Hasil pemeriksaan statis/tes terarah dan baseline error yang tersisa.
5. Jumlah build aktual, perintah, waktu, exit code, dan identitas artefak/image.
6. Status deployment dan bukti kesesuaian artefak production, tanpa secret.
7. Lokasi bukti dan mekanisme rollback.
8. Pekerjaan tersisa beserta kendala akses/otorisasi yang benar-benar diperlukan.

Jangan menandai `DONE` bila production masih belum diverifikasi. Jika pekerjaan lokal selesai tetapi menunggu akses atau otorisasi production, tulis status tersebut dengan jelas dan selesaikan semua pekerjaan independen yang masih dapat dilakukan terlebih dahulu.

## Laporan Penyelesaian Aktual Issue 017

Catatan: bagian audit awal di bawah menggambarkan sesi sebelum akses server
tersedia. Hasil terbaru deployment langsung tercatat pada bagian
`Deployment production langsung — 20 November 2026` di akhir dokumen ini.

### 1. Audit source, artefak, dan deployment

| Area               | Kondisi source/build lokal                                                             | Bukti production                                                                     | Pemeriksaan berikutnya                               |
| ------------------ | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| Label submenu      | `<span class=\"min-w-0 truncate\">{{ sub.name }}</span>` tersedia di `master`          | Image DockerHub terbaru memuat `Xe={class:\"min-w-0 truncate\"}` untuk label submenu | Verifikasi container production setelah rilis        |
| Ikon legacy        | Alias `building-columns`, `chart-pie`, `money-bill-wave`, `cogs`, dan lainnya tersedia | Chunk administrator image DockerHub memuat map alias yang sama                       | Uji semua parent menu pada sesi login production     |
| Registry Ringkasan | `ringkasan` mengarah ke `Administrator/Dashboard/Dashboard.vue`                        | Chunk image DockerHub memuat map `ringkasan` yang mengarah ke Dashboard              | Pilih tab Ringkasan dan pastikan Dashboard tampil    |
| Deployment CI      | Workflow sebelumnya tidak fail-fast dan memakai direktori hard-coded yang tidak ada    | Run `44533777340` berstatus sukses, tetapi `docker compose` gagal dua kali           | Rilis dengan workflow baru dan cocokkan OCI revision |
| Container aktif    | Tidak dapat diperiksa dari workstation                                                 | Tidak ada akses SSH/DB production dalam sesi ini                                     | Inspeksi `Config.Image` dan label revision container |
| Cache/CDN          | Tidak ada service worker di source                                                     | Header/CDN production tidak tersedia untuk diperiksa                                 | Baru relevan bila container baru tetap tidak tampil  |

Archive lokal `deploy-4a085eb9.tar` juga diperiksa tanpa mengekstrak secret.
Archive tersebut berasal dari source sekitar commit `4a085eb9` (16 November
2026, 17.20 WIB), tidak memiliki `navigationIcons.ts`, dan registry-nya belum
memuat `ringkasan`. Archive ini menjelaskan bentuk source lama, tetapi tidak
dapat dibuktikan sebagai artefak yang sedang dilayani URL Outletpulsa.

### 2. Fakta yang terbukti dan batas diagnosis

Fakta yang terbukti adalah false-success pada langkah deployment CI:

```text
bash: line 1: cd: /home/dbmachine/selanga: No such file or directory
no configuration file provided: not found
no configuration file provided: not found
```

Script SSH tidak memakai fail-fast, sehingga setelah direktori Compose tidak
ditemukan workflow tetap menjalankan Prisma terhadap container lama. Perintah
terakhir berhasil, seluruh step dan workflow ditandai `success`, tetapi container
`selanga_frontend` tidak pernah dibuat ulang. Image baru hanya berhasil di-pull
ke cache Docker.

Bukti CI tersanitasi disimpan di
`Docs/Issues/017-evidence/ci-deploy-root-cause.txt`.

Image DockerHub pada run tersebut juga diperiksa. Tag `1.0.0` memiliki digest
`sha256:4d3772e9435a44012443ce14e28ea1d6415d4d6e9ac83b585c1d5f9f3cbf1223`.
Layer aplikasi `sha256:36f6353f...f17e` berhasil diunduh, checksum-nya cocok,
dan memuat perbaikan Issue 006. Ini membedakan source/artefak baru yang benar
dari container lama yang tidak diganti.

Yang belum terbukti adalah hubungan antara workflow/container Selanga tersebut
dengan URL Outletpulsa yang dilaporkan. URL production tidak tersedia, container
aktif belum dapat diperiksa, dan belum ada bukti bahwa workflow yang sama
melayani domain tersebut. Karena itu penyebab production tetap belum final.
Detail artefak tersimpan di
`Docs/Issues/017-evidence/artifact-verification.json`, dengan status production
`unverified`.

### 3. File dan konfigurasi yang berubah

- `.github/workflows/main.yml`
  - Dibatasi menjadi deployment frontend; backend dan migrasi tidak lagi
    dijalankan oleh workflow issue ini.
  - Memakai tag image frontend immutable berbasis commit SHA.
  - Menambahkan `set -eu` agar kegagalan remote tidak lagi menjadi success.
  - Menemukan direktori, project, dan seluruh daftar file Compose dari label
    container aktif. File tambahan dibaca melalui `COMPOSE_FILE` tanpa membuat
    override sementara yang dapat tersimpan sebagai konfigurasi generasi
    berikutnya.
  - Tidak menimpa tag image aktif, termasuk tag berbasis SHA. Image rilis aktif
    dipilih melalui override Compose permanen
    `.selanga-frontend-release.yml` yang berisi image ID immutable.
  - Image sebelumnya diberi tag rollback unik berbasis image ID
    (`rollback-<short-id>`), bukan tag commit. Image ID, referensi rollback,
    project, working directory, dan daftar Compose disimpan di
    `.selanga-releases/frontend-previous.env`.
  - Menghasilkan `.selanga-releases/rollback-frontend.sh` yang dapat dipakai
    setelah pengujian browser. Skrip memulihkan override, recreate frontend,
    memverifikasi image ID, dan menjalankan bounded health check yang sama.
  - State rollback tidak lagi bergantung pada `FRONTEND_SHA_TAG`; identitas
    image dan referensi rollback yang tersedia ditulis secara eksplisit ke
    `frontend-current.env` setelah rollback berhasil.
  - Kegagalan rollback tidak lagi diabaikan; workflow berhenti dengan exit code
    `2` dan pesan `ROLLBACK_FAILED` bila pemulihan tidak dapat diverifikasi.
  - Semua inspect setelah container diganti dibungkus melalui `abort_release`.
    Kegagalan inspect, revision mismatch, health, atau penyimpanan state tidak
    lagi keluar langsung dari script sebelum rollback dipanggil.
  - Memverifikasi image ID dan OCI revision container baru sebelum health check.
  - Health check memakai batas waktu `wget -T 3` dan memastikan respons HTML
    berhasil memuat elemen `<div id="app"></div>`, sehingga status 500 atau body
    fallback tidak dianggap sehat.
  - Mengganti `docker compose down -v` dan `prisma migrate reset --force`
    dengan recreate frontend terarah tanpa operasi backend atau database.
  - Menambahkan `workflow_dispatch` dan concurrency agar rilis dapat diulang
    secara terkontrol tanpa tumpang tindih.
- `Frontend/Dockerfile`
  - Menambahkan OCI label `org.opencontainers.image.revision` dari build arg
    `BUILD_REVISION`.
- `docker-compose.yml`
  - Menambahkan override `${FRONTEND_IMAGE:-...}` tanpa menghapus perubahan
    pengguna pada `SETTINGS_ENCRYPTION_KEY`.
- `Docs/Issues/017-evidence/ci-deploy-root-cause.txt`
- `Docs/Issues/017-evidence/artifact-verification.json`
- `Docs/Issues/017-evidence/rollback-simulation.json`
- Dokumen issue ini untuk mencatat hasil aktual.

Tidak ada perubahan pada komponen sidebar, resolver ikon, registry tab,
Dashboard, endpoint API, permission, seed, atau database. Implementasi UI Issue
006 sudah benar dan tidak diduplikasi. Deployment backend dan migrasi sengaja
tidak dijalankan dalam rilis frontend ini.

### 4. Verifikasi ikon, submenu, Ringkasan, tab, keyboard, dan mobile

Source dan artifact verification:

- Image DockerHub terbaru memuat semua alias ikon legacy yang ditemukan.
- Label submenu dirender dari `sub.name`.
- `ringkasan` terdaftar dan mengarah ke komponen Dashboard.
- Fallback administrator memakai pesan profesional; teks fallback lama hanya
  tersisa pada komponen `Sekolah/NotFound.vue`, bukan registry administrator.
- Dev server Vite berhasil mentransformasi route root, Sidebar, registry,
  Dashboard, dan NotFound administrator dengan HTTP `200`.

Verifikasi interaksi, active state, keyboard, dan viewport tidak diulang karena
source UI tidak berubah. Bukti browser aktual yang sudah tersedia dari source
yang sama tetap berada di `Docs/Issues/006-evidence/`. Setelah container baru
dipasang, checklist production di bawah tetap wajib dijalankan ulang.

### 5. Pemeriksaan statis

- Prettier pada workflow dan Compose: lulus.
- Parser YAML: workflow berhasil diparse; trigger push `master`,
  `workflow_dispatch`, dan langkah deploy terbaca.
- `bash -n` pada script deployment hasil parsing YAML: lulus.
- `bash -n` pada script rollback yang dihasilkan di dalam heredoc: lulus.
- `docker compose config --images` pada konfigurasi lokal menghasilkan image
  backend, frontend, dan PostgreSQL yang diharapkan tanpa perubahan backend.
- Compose multi-file yang meng-override frontend dengan image ID immutable
  berhasil dirender sebagai image referensi yang valid.
- Pemeriksaan script memastikan tidak ada build/deploy backend, migrasi,
  override file sementara, atau `docker compose down`.
- Pemeriksaan script memastikan label Compose banyak berkas didukung, tag commit
  tidak ditimpa, dan rollback memakai image ID immutable, `--pull never`, serta
  verifikasi image ID.
- Simulasi rollback dengan mock Docker berhasil pada jalur image ID yang cocok:
  exit `0`, override lama dipulihkan, dan state baru ditulis lengkap.
- Simulasi kegagalan recreate Compose dan mismatch image ID masing-masing
  menghasilkan exit `2` dengan pesan `ROLLBACK_FAILED`.
- Bukti simulasi tersanitasi tersimpan di
  `Docs/Issues/017-evidence/rollback-simulation.json`; ini bukan bukti eksekusi
  production.
- Pencarian script deployment: tidak lagi memuat `docker compose down`,
  `migrate reset`, atau tag image tetap untuk artefak rilis.
- `vue-tsc --build`: gagal karena baseline lintas proyek yang sudah ada
  (termasuk tipe DOM/global, store sekolah, dan modul lain). Tidak ada file
  TypeScript frontend yang diubah pada issue ini.

### 6. Build dan status deployment

Tidak ada production build lokal yang dijalankan dalam sesi ini. Jalur rilis
yang dipilih adalah Docker/CI; menjalankan Vite build lokal lebih dahulu akan
membuat build ganda. Workflow belum dijalankan untuk perubahan ini karena push,
deployment, dan restart production belum diotorisasi.

Image historis yang sudah dibuat oleh CI untuk commit `07c1eea` diverifikasi
sebagai bukti source-to-artifact, tetapi image tersebut tidak pernah dipasang
ke container karena deployment false-pass. Workflow baru hanya akan membuat satu
image frontend dari commit rilis dan menggunakan image yang sama untuk recreate
atau rollback.

### 7. Langkah production yang masih diperlukan

1. Tinjau dan push perubahan issue ini ke `master`, atau jalankan
   `workflow_dispatch` setelah perubahan tersedia di branch default.
2. Pastikan step `Deploy frontend only` benar-benar `success`
   dan log memuat `Release verified`.
3. Catat digest image dan nilai
   `org.opencontainers.image.revision` dari container production.
4. Uji login administrator production, buka setiap parent submenu, pilih
   Ringkasan, ganti tab, uji keyboard, dan cek console/network serta satu
   viewport mobile.
5. Bila pengujian browser gagal sebelum deployment berikutnya, jalankan path
   yang tercetak sebagai `Rollback command`, yaitu
   `<compose-working-dir>/.selanga-releases/rollback-frontend.sh`.
6. Periksa `.selanga-releases/frontend-previous.env` bila perlu mengetahui
   image ID dan referensi image sebelumnya. Skrip rollback akan recreate,
   memverifikasi image ID, dan menjalankan health check sebelum menyatakan
   rollback berhasil.
7. Jangan menjalankan reset database atau menghapus volume saat rollback
   frontend.

Masih diperlukan akses yang belum tersedia:

- URL administrator Outletpulsa yang benar.
- Akun administrator production atau izin untuk memakai sesi uji.
- Otorisasi push/run workflow dan restart container production.
- Otorisasi inspeksi read-only container aktif bila browser tetap menampilkan
  rilis lama setelah `Release verified`.

## Deployment production langsung — 20 November 2026

Pengguna mengotorisasi perbaikan langsung di production dan memberikan akses
`outletpulsa@103.186.1.114`. Pemeriksaan SSH membuktikan container frontend
masih menjalankan tag `4a085eb9`, sedangkan image yang memuat perbaikan Issue 006
sudah tersedia lokal di server. Nginx mengarahkan domain Selanga ke port 8089
container ini. Dengan demikian mismatch rilis sekarang terbukti pada server
aktual, bukan hanya disimpulkan dari kegagalan CI.

Tindakan aktual:

- Image frontend dipin di Compose server ke image ID
  `sha256:4d3772e9435a44012443ce14e28ea1d6415d4d6e9ac83b585c1d5f9f3cbf1223`.
- Hanya service `frontEnd` direcreate dengan `--no-deps --pull never`.
- Container backend `c87893312dfb` dan PostgreSQL `434fad8e3841` tetap sama.
  Tidak ada migrasi, reset database, penghapusan volume, atau perubahan akun.
- Tidak ada build baru: artefak yang sudah diperiksa digunakan kembali.
  Tidak ada push atau eksekusi workflow CI dalam deployment ini.
- Backup Compose tersimpan di direktori release milik root; isinya tidak
  disalin ke repository karena konfigurasi dapat mengandung secret.
- Rollback terakhir tersedia melalui:
  `sudo /home/outletpulsa/selanga/.selanga-releases/017-20261120T035111Z/rollback.sh`.
  Script ini memulihkan konfigurasi sebelumnya dan memverifikasi image lama.

Percobaan awal berhenti sebelum perubahan karena direktori deployment dimiliki
root. Percobaan dengan sudo sempat berhasil menerapkan image, tetapi karakter CR
Windows tambahan menyebabkan script berhenti setelah pemeriksaan; rollback
otomatis berhasil memulihkan image sebelumnya. Pengiriman script kemudian
dinormalisasi dengan `tr -d '\r'`; penerapan image yang sama berhasil dengan
exit code 0. Ini pengulangan deployment, bukan pengulangan build.

Verifikasi production yang selesai:

- HTML `https://selanga.com/dashboard` identik dengan HTML container baru.
- Entry berubah dari `index-BHSIsFGS.js` menjadi `index-4Efum6w5.js`.
- Seluruh JS/CSS entry dan preload, chunk administrator, dan chunk Dashboard
  mendapat HTTP 200; JavaScript disajikan dengan MIME JavaScript.
- Chunk administrator publik memuat registry `ringkasan`, alias ikon legacy,
  serta markup label submenu yang diperbaiki.
- Konfigurasi Compose persisten dan image container aktif cocok dengan image ID
  yang ditetapkan; sintaks script rollback lolos pemeriksaan.

Bukti: `Docs/Issues/017-evidence/production-deployment.json` dan script operasional
`Docs/Issues/017-evidence/deploy-frontend-production.sh`. Script dibatasi pada
image awal yang teridentifikasi dan tidak dimaksudkan dijalankan ulang sesudah
rilis ini tanpa audit kondisi awal baru.

Yang masih belum diverifikasi adalah interaksi setelah login administrator:
ikon secara visual, buka/tutup submenu, Ringkasan, keyboard, dan mobile. Tidak
ada sesi browser administrator yang tersedia. Dashboard yang dituju adalah
komponen yang sudah ada; deployment ini tidak mengimplementasikan statistik
bisnis baru. Status tetap `DEPLOYED_PENDING_UI_VERIFICATION` sampai pemeriksaan
UI tersebut tersedia. Checklist lama yang belum dicentang tidak boleh dianggap
sebagai klaim bahwa pengujian login sudah dilakukan.
