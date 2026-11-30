# Issue 080 — Build paralel Flutter builder, backend, dan frontend sebelum satu deployment

Tanggal: 29 November 2026.
Status: **VERIFIED — implementasi, tes lokal, build paralel, dan deployment production sukses pada run 46334974856 attempt 3; lihat 080-evidence.md**.
Repository: `D:\PROJECT\Selanga`.
File utama: `.github/workflows/main.yml`.

## 1. Tujuan dan keputusan yang sudah disepakati

Setelah deteksi perubahan berhasil, GitHub Actions harus dapat menjalankan build
Flutter builder, backend, dan frontend secara paralel pada runner terpisah.
Deployment baru boleh dimulai setelah seluruh image yang diperlukan selesai
dibuild dan dipush. Flutter builder tetap conditional seperti sekarang.

Arti “deploy bersamaan” pada issue ini adalah **satu proses rilis yang menunggu semua
image siap**, bukan tiga proses SSH yang mengubah Compose/database secara bersamaan.
Aktivasi production tetap mengikuti dependency: backup → migrasi dan sinkronisasi
navigasi → backend → builder → health check → frontend → verifikasi rilis.
Pertahankan urutan aman yang benar-benar dimiliki script existing; jangan menulis
ulang mekanisme backup/rollback untuk mengejar aktivasi container serentak.

## 2. Instruksi untuk AI pelaksana

1. Baca seluruh issue dan aturan repository yang berlaku sebelum mengedit.
2. Jangan terlalu banyak bertanya. Nama job, pemindahan langkah, fixture tes,
   dan pilihan teknis rutin dapat diselesaikan dari instruksi dan source existing.
3. Langsung kerjakan kekurangan yang ditemukan dalam cakupan. Jangan hanya
   melaporkan checklist yang belum selesai lalu berhenti bila bisa diperbaiki.
4. Bertanya hanya jika membutuhkan keputusan material atau akses yang belum
   diotorisasi, misalnya perubahan credential/production/data/biaya akun.
   Gabungkan pertanyaan penting; teruskan pekerjaan independen.
5. Jangan menimpa perubahan pengguna. Workspace memiliki pekerjaan audit endpoint
   Issue 079 yang terpisah; jangan ikut mengubah, stage, atau commit pekerjaan itu.
6. **Lakukan tiga putaran pengecekan pada bagian 10.** Jika ada kekurangan,
   langsung perbaiki dan periksa area terdampak pada putaran yang sama.
7. **Build hanya pada satu tahap akhir sesuai bagian 11.** Jangan menjalankan
   build produksi, Docker build, push pemicu CI, atau workflow_dispatch pada tiap audit.
8. Tidak ada Docker lokal, Testcontainers, APK/AAB build, reset database, rotasi
   secret, atau pembersihan image/volume server sebagai bagian refactor workflow ini.
9. Pembuatan issue ini hanya menyusun rencana. Implementasi, commit/push,
   workflow_dispatch, dan deployment mengikuti otorisasi sesi pelaksanaan;
   jangan menganggap membaca issue otomatis mengotorisasi semua operasi tersebut.

## 3. Kondisi awal yang sudah diperiksa

Workflow saat penyusunan issue memiliki tiga job:

| Job | Dependency | Pekerjaan |
| --- | --- | --- |
| `detect-changes` | Tidak ada | Checkout dan paths-filter; menghasilkan `builder_changed` |
| `build-flutter-builder` | `detect-changes` | Build/push builder bila berubah atau force aktif |
| `deploy` | `detect-changes`, `build-flutter-builder` | Build/push backend, lalu frontend, baru deploy |

Akibatnya backend menunggu builder selesai, dan frontend menunggu backend selesai.
Memindahkan langkah backend/frontend ke posisi lain di job yang sama tetap serial.

Kontrak existing yang harus dipertahankan:

- Trigger push branch `master` dan workflow_dispatch dengan boolean `force_builder`.
- Workflow concurrency `selanga-frontend-production`, `cancel-in-progress: false`.
- Paths-filter builder, termasuk source/dependency backend yang disalin ke image worker.
- Semua job memakai source commit release yang sama, tag `$GITHUB_SHA`, serta
  `BUILD_REVISION` dan verifikasi revision existing.
- Backend memakai context repository root dengan `-f Backend/Dockerfile`.
- Builder memakai context root dengan `-f Flutter_builder/Dockerfile`.
- Frontend memakai context `./Frontend` dan API per hostname dengan `/api`;
  jangan mengembalikan VITE_API_URL atau api.selanga.com sebagai konfigurasi global.
- Package navigasi dibuat dari checkout rilis dan diverifikasi SHA/checksum di server.
- Builder yang dilewati memakai state image existing yang telah diverifikasi di server.
- Dockerfile builder sudah memperbaiki deteksi OpenSSL Prisma; health check
  memerlukan koneksi Prisma, bukan hanya keberadaan proses.

Titik mulai penelusuran:

1. `.github/workflows/main.yml`.
2. `Backend/test/seeds/navigation-deploy-workflow.spec.ts`.
3. `Backend/test/jest-seeds.json`.
4. `Backend/src/mobile-build/deployment-config.spec.ts`.
5. `scripts/deploy-backend-production.sh`, `scripts/production-preflight.sh`.
6. `Docs/Deployment/2026-11-29-builder-first-deployment-recovery.md`.

## 4. Graph job target

```text
                         detect-changes
                         /      |      \
                        /       |       \
       build-flutter-builder  build-backend  build-frontend
            conditional       wajib sukses  wajib sukses
                        \       |       /
                         \      |      /
                              deploy
```

| Job | `needs` | Kondisi |
| --- | --- | --- |
| `detect-changes` | Tidak ada | Seperti existing |
| `build-flutter-builder` | `detect-changes` saja | builder_changed true atau force_builder true |
| `build-backend` | `detect-changes` saja | Deteksi berhasil; build setiap release seperti existing |
| `build-frontend` | `detect-changes` saja | Deteksi berhasil; build setiap release seperti existing |
| `deploy` | Keempat job di atas | Semua hasil yang diwajibkan valid, lihat bagian 6 |

Jangan menambah dependency antarketiga job build. Jangan memakai tiga proses background
dalam satu runner untuk mensimulasikan paralelisme. Runner terpisah memberi log/status
sendiri dan mencegah builder Android berebut disk dengan build frontend/backend.

## 5. Langkah implementasi berurutan

### Langkah A — Baseline dan batas perubahan

1. Jalankan git status dan baca workflow serta tes yang disebut bagian 3.
2. Catat step mana yang akan dipindah. Jangan mengubah isi script SSH production
   atau image repositories sambil memindahkan job, kecuali referensi `needs` memang berubah.
3. Gunakan nama ID job target bagian 4 supaya dependency dan tes konsisten.
4. Bukti tidak perlu file log besar: buat `Docs/Issues/080-evidence.md` berisi
   checklist, hasil tes, tiga audit, final build/CI bila tersedia, dan keterbatasan.

### Langkah B — Buat job build backend dan frontend

1. Tambahkan `build-backend` dengan `runs-on: ubuntu-latest` dan
   `needs: detect-changes`.
2. Pindahkan step `Build and push backend image` dari deploy ke job backend.
3. Tambahkan checkout dan login DockerHub di job backend. Runner baru tidak
   mewarisi checkout, login, file, atau image lokal dari job lain.
4. Pertahankan context, Dockerfile, repository, tag SHA, build argument,
   urutan build → push, dan penghentian job bila salah satu command gagal.
5. Tambahkan `build-frontend` dengan dependency yang sama; pindahkan step frontend
   dengan checkout/login sendiri dan pertahankan context `./Frontend`.
6. Gunakan `set -euo pipefail` pada shell build/push kedua job, agar build gagal
   tidak tertutupi oleh command berikutnya. Jangan memakai continue-on-error.
7. Jangan mengubah frontend/backend menjadi conditional baru. Pada issue ini hanya
   Flutter builder yang boleh dilewati; cakupan deteksi fitur lain tidak ditambah.

### Langkah C — Pertahankan job builder conditional

1. Builder tetap `needs: detect-changes`, tanpa menunggu backend atau frontend.
2. Pertahankan paths-filter dan force_builder boolean existing.
3. Pertahankan pembersihan SDK pada runner builder saja sebelum build image Android.
   Jangan memindahkannya ke server production atau menyalin perintah prune ke semua job.
4. Pertahankan DockerHub login dan build/push pada runner builder sendiri.
5. Builder yang gagal build atau push harus berstatus failure dan memblokir deploy.

### Langkah D — Jadikan deploy khusus deployment

1. `needs` deploy menjadi
   `[detect-changes, build-flutter-builder, build-backend, build-frontend]`.
2. Terapkan gerbang bagian 6. Default GitHub dapat melewati dependent job bila
   dependency skipped; kondisi harus tetap mengevaluasi kasus builder sah dilewati.
3. Hapus step build/push backend/frontend dari deploy setelah keduanya dipindahkan.
   Pastikan tidak ada salinan tertinggal yang menyebabkan image dibuild dua kali.
4. Pertahankan checkout di deploy karena pembuatan package navigasi membaca source.
5. Login DockerHub pada runner deploy boleh dihapus bila sudah tidak ada command
   Docker di runner itu. Login runner tidak memberikan autentikasi kepada Docker
   daemon server SSH; jangan menghapus atau mengganti konfigurasi autentikasi server.
6. Pertahankan pembuatan package, SCP, verifikasi SHA/checksum, SSH, dan script
   activation/rollback existing. Tidak perlu artifact Actions baru untuk image:
   DockerHub dan tag commit yang sama sudah menjadi penghubung antar-job.
7. Pertahankan `needs.detect-changes.outputs.builder_changed`, force_builder,
   serta fallback builder recorded state pada script remote.
8. Jangan menjalankan tiga job deploy paralel. Hanya satu job mengubah database,
   Compose, image overrides, release state, dan container production.

## 6. Gerbang deploy yang wajib

Gunakan ekspresi job-level setara berikut. Sesuaikan sintaks hanya bila ada bukti
bahwa parser repository memerlukannya; jangan mengurangi persyaratan logikanya.

```yaml
needs: [detect-changes, build-flutter-builder, build-backend, build-frontend]
if: >-
  ${{ !cancelled()
      && needs.detect-changes.result == 'success'
      && needs.build-backend.result == 'success'
      && needs.build-frontend.result == 'success'
      && (needs.build-flutter-builder.result == 'success'
          || (needs.build-flutter-builder.result == 'skipped'
              && needs.detect-changes.outputs.builder_changed == 'false'
              && inputs.force_builder != true)) }}
```

Builder skipped hanya diterima jika deteksi menyatakan tidak diperlukan dan force
tidak aktif. Output kosong/invalid atau builder wajib tetapi skipped harus memblokir
deploy. Jangan memakai `always()` sendirian, `continue-on-error`, atau hanya memeriksa
bahwa ketiga job sudah selesai tanpa memeriksa hasilnya.

## 7. Update tes tanpa mengunci struktur lama

Tes existing mengambil `workflow.jobs.deploy.steps` sebagai satu daftar. Setelah
pemindahan, assertion step backend/frontend di daftar deploy sudah tidak benar.

1. Baca seluruh `navigation-deploy-workflow.spec.ts`, bukan hanya assertion yang gagal.
2. Buat akses step per job yang sederhana, misalnya `stepsFor(jobId)` dan
   `stepIndex(jobId, name)`. Sesuaikan helper existing; jangan membuat framework tes baru.
3. Periksa checkout/login/build/push backend di job backend, frontend di job frontend.
4. Ganti assertion “backend build step mendahului SSH step dalam daftar deploy”
   menjadi bukti dependency graph + gerbang hasil job. Urutan array jobs dalam YAML
   bukan bukti dependency atau paralelisme.
5. Pertahankan tes package navigasi, SHA, checksum, SCP, source checkout, rollback,
   state builder, dan aktivasi backend sebelum frontend pada script remote.
6. Periksa builder/backend/frontend masing-masing hanya bergantung pada detect-changes;
   tidak ada edge backend → frontend atau builder → backend.
7. Periksa deploy tidak mengandung `docker build`, `docker buildx build`,
   `npm run build`, atau step push image yang sudah dipindah.
8. Evaluator expression tes harus membaca kondisi YAML aktual. Jangan menulis
   fungsi gerbang terpisah lalu hanya menguji fungsi buatan itu.
9. Evaluator JavaScript existing harus tetap menangani ID job bertanda hubung;
   jangan salah menganggap `needs.build-backend` sebagai pengurangan JavaScript.

## 8. Matriks skenario wajib

`B/F/W` di tabel berarti hasil backend/frontend/worker builder.

| Deteksi | builder_changed | force_builder | B | F | W | Deploy |
| --- | --- | --- | --- | --- | --- | --- |
| success | true | false | success | success | success | Jalan |
| success | false | false/tidak ada | success | success | skipped | Jalan; gunakan builder existing |
| success | false | true | success | success | success | Jalan; builder dibuild karena force |
| success | true | false | success | success | failure | Tidak jalan |
| success | false | true | success | success | failure | Tidak jalan |
| success | true | false | success | success | skipped | Tidak jalan |
| success | false | true | success | success | skipped | Tidak jalan |
| success | true | false | failure | success | success | Tidak jalan |
| success | true | false | success | failure | success | Tidak jalan |
| failure | apa pun | apa pun | skipped | skipped | skipped | Tidak jalan |
| success | kosong/invalid | false | success | success | skipped | Tidak jalan |
| success | false | false | skipped/cancelled | success | skipped | Tidak jalan |
| success | false | false | success | skipped/cancelled | skipped | Tidak jalan |
| success | true | false | success | success | cancelled | Tidak jalan |
| success | apa pun | apa pun | apa pun | apa pun | apa pun | Tidak jalan bila run dibatalkan |

Uji juga force false dan input tidak tersedia pada event push, filter dependencies
existing, setiap image masih ditag commit yang sama, dan build/push gagal tidak
ditutupi kondisi job deploy.

## 9. Verifikasi ringan sebelum build final

Dari `D:\PROJECT\Selanga\Backend`:

```powershell
npx.cmd jest --config test/jest-seeds.json --runInBand --runTestsByPath test/seeds/navigation-deploy-workflow.spec.ts
npx.cmd jest --runInBand --runTestsByPath src/mobile-build/deployment-config.spec.ts
```

Tambahkan lint workflow bila actionlint sudah tersedia. Jangan menginstal dependency
baru hanya untuk menguji lima job. Parsing YAML saja tidak membuktikan semantik needs;
tetap jalankan tes graph dan matriks expression.

Jangan menjalankan npm build Backend/Frontend, Flutter build, atau Docker lokal pada
langkah ini. Perubahan workflow/test tidak membutuhkan rebuild aplikasi native tambahan.
Catat command, exit code, jumlah tes, dan kegagalan baseline yang benar-benar terbukti.

## 10. Tiga putaran pengecekan — tanpa build produksi

### Pengecekan 1/3 — Kelengkapan struktur dan kontrak

1. Cocokkan seluruh langkah A–D dengan YAML dan tests.
2. Pastikan lima job ada, tiga build memakai runner terpisah dan dependency tepat.
3. Pastikan build/push hanya satu lokasi per image, tag/context/secret tetap benar.
4. Jika ada langkah yang belum dikerjakan, langsung kerjakan dan tes area terkait.

### Pengecekan 2/3 — Kegagalan, skip, dan pembatalan

1. Jalankan/cocokkan matriks bagian 8 menggunakan expression YAML aktual.
2. Periksa skipped builder wajib, output kosong, force true, build/push gagal,
   dan cancellation benar-benar memblokir deploy.
3. Periksa tidak ada credential atau file yang diasumsikan diwarisi antar-runner.
4. Langsung perbaiki temuan. Ulang hanya tes terdampak; jangan rebuild image.

### Pengecekan 3/3 — Keselamatan deployment dan bukti

1. Bandingkan script remote sebelum/sesudah: backup, migration, navigation lock,
   verifikasi revision/health, dan rollback tetap utuh.
2. Pastikan satu deployment menunggu seluruh hasil build yang diwajibkan.
3. Periksa perubahan pengguna, dokumentasi, matriks, tes, dan invocation build.
4. Selesaikan kekurangan yang masih bisa dikerjakan, lalu cek kembali area tersebut.
   Tidak perlu memulai ulang tiga putaran dari awal.

Ketiga putaran wajib dicatat dalam evidence dengan temuan → perbaikan → hasil.
Jangan mengisi “sudah dicek” tanpa bukti. Tes ringan tidak perlu diulang seluruhnya
tiga kali jika source/test tidak berubah dan tidak ada kekurangan bukti.

## 11. Build satu kali pada tahap akhir

1. Selesaikan implementasi dan pengecekan 1–3 dahulu. Stabilkan source sebelum
   melakukan push atau workflow_dispatch yang akan memicu build.
2. Jika eksekusi CI telah diotorisasi, gunakan **satu run final**: satu push rilis
   atau satu workflow_dispatch, bukan keduanya untuk source yang sama.
3. Pada run itu backend dan frontend masing-masing build/push **sekali** pada job
   masing-masing. Builder build/push **sekali bila diperlukan**, atau skipped bila sah.
   Tiga target image bukan tiga putaran build ulang.
4. Jangan mendahuluinya dengan Docker build lokal atau npm build native yang sama
   tujuannya. Tidak ada APK/AAB build sebagai verifikasi refactor workflow ini.
5. Periksa graph dan timestamp job. Ketiga build harus dapat mulai setelah deteksi,
   tanpa menunggu build lain. Keterbatasan kuota runner dapat menyebabkan antrean;
   bedakan antrean akun dari dependency serial yang salah.
6. Deploy harus mulai setelah build/push seluruh target yang diperlukan selesai.
   Keberhasilan Docker build saja tidak cukup bila push image gagal.
7. Setelah build selesai, jalankan deployment hanya dalam otorisasi yang sudah ada.
   Preflight disk/RAM, backup, health check, dan rollback tidak boleh dilewati demi
   mengubah status CI menjadi hijau. Source workflow yang benar tidak menjamin
   kapasitas server mencukupi untuk image builder baru.
8. Jika CI/build/deploy gagal, telusuri penyebab konkret. Perbaiki dalam cakupan;
   retry hanya bila diperlukan, catat semua percobaan secara jujur. Jangan menyebut
   beberapa invocation sebagai “satu build”. Rerun failed job bisa membuild ulang
   seluruh step dalam job tersebut: periksa dahulu, jangan rerun seluruh workflow otomatis.
9. Jika akses/otorisasi CI tidak tersedia, tuntaskan YAML dan tes lokal, laporkan
   verifikasi runtime CI sebagai belum dilakukan. Jangan memicu production tanpa
   izin atau mengklaim paralelisme aktual sudah diamati.

## 12. Acceptance criteria dan laporan akhir

- [ ] Backend, frontend, dan builder berada pada tiga job build yang terpisah.
- [ ] Ketiganya hanya menunggu detect-changes; tidak menunggu satu sama lain.
- [ ] Backend/frontend selalu build seperti kontrak existing; builder conditional tetap benar.
- [ ] Setiap runner build memiliki checkout/login yang diperlukan.
- [ ] Context, Dockerfile, repository, tag SHA dan BUILD_REVISION dipertahankan.
- [ ] Deploy khusus package/SSH/rilis, tanpa duplikasi build/push image.
- [ ] Deploy menunggu semua hasil sukses; skipped builder hanya diterima bila memang opsional.
- [ ] Failure/cancelled/skipped wajib/output invalid menolak deployment sesuai matriks.
- [ ] Satu job deploy mempertahankan backup, migrasi, navigasi, health check, dan rollback.
- [ ] Tes existing diperbarui ke graph baru tanpa menghapus perlindungan deployment.
- [ ] Tiga putaran pengecekan selesai dan semua kekurangan yang bisa diselesaikan ditangani.
- [ ] Build hanya pada satu tahap akhir; run ID/invocation/retry atau blocker dicatat.
- [ ] Tidak ada secret, data pelanggan, keystore, atau pekerjaan Issue 079 ikut perubahan.

Laporan akhir menyebutkan file yang diubah, graph final, hasil tes, hasil ketiga
pengecekan, build/CI yang benar-benar dijalankan, dan status deploy bila diotorisasi.
Bedakan selesai implementasi/tes dari sukses deployment production. Jangan menjanjikan
pengurangan durasi pasti tanpa membandingkan timestamp; target utama adalah menghapus
dependency serial yang tidak diperlukan.
