# Issue 080 evidence — build paralel sebelum deployment

Tanggal: 29 November 2026.

Status implementasi: source dan tes lokal selesai. Push commit `0fef469` ke
`master` memicu run `46334974856`. Ketiga build/push sukses dan paralelisme
runtime terbukti. Attempt 3 sukses; ketiga container production terverifikasi
pada commit rilis yang sama. Riwayat kegagalan serta pemulihan dicatat di bawah.

## Ruang lingkup perubahan

- `.github/workflows/main.yml`
- `Backend/test/seeds/navigation-deploy-workflow.spec.ts`
- `Docs/Issues/080-evidence.md`

Script production, Dockerfile, source backend/frontend, dan pekerjaan Issue 079
tidak diubah.

## Graph final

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

- Ketiga build hanya memakai `needs: detect-changes`.
- Builder tetap conditional berdasarkan `builder_changed` atau
  `force_builder`.
- Backend dan frontend tetap wajib build pada setiap release.
- `deploy` memerlukan keempat hasil dan memakai gate aktual dari YAML: deteksi,
  backend, serta frontend harus `success`; builder boleh `skipped` hanya bila
  deteksi menghasilkan `'false'` dan force tidak aktif.
- Setiap build job memiliki checkout, DockerHub login, build/push sendiri,
  `set -euo pipefail`, `BUILD_REVISION`, dan tag `$GITHUB_SHA`.
- Deploy hanya berisi checkout, pembuatan/upload package navigasi, dan SSH
  release. Docker build/push dan login runner deploy sudah dihapus.

## Tes

Baseline sebelum perubahan:

```text
npx.cmd jest --config test/jest-seeds.json --runInBand --runTestsByPath test/seeds/navigation-deploy-workflow.spec.ts
PASS — 34/34

npx.cmd jest --runInBand --runTestsByPath src/mobile-build/deployment-config.spec.ts
PASS — 9/9
```

Hasil source final:

```text
npx.cmd jest --config test/jest-seeds.json --runInBand --runTestsByPath test/seeds/navigation-deploy-workflow.spec.ts
Exit 0 — PASS 50/50

npx.cmd jest --runInBand --runTestsByPath src/mobile-build/deployment-config.spec.ts
Exit 0 — PASS 9/9

npx.cmd prettier --check test/seeds/navigation-deploy-workflow.spec.ts
Exit 0 — All matched files use Prettier code style

git diff --check -- .github/workflows/main.yml Backend/test/seeds/navigation-deploy-workflow.spec.ts
Exit 0
```

`actionlint` tidak tersedia. Prettier untuk YAML hanya menghasilkan perbedaan
format, termasuk pada baseline; tidak dipakai sebagai pengganti validator
semantik GitHub Actions.

Satu run tes antara gagal karena assertion graph awal ikut memindai job
`detect-changes`; assertion dibatasi ke job selain deteksi dan run berikutnya
lulus. Tidak ada kegagalan build yang disamarkan.

## Audit 1/3 — struktur dan kontrak

Temuan: context image dan jumlah push belum diassert secara eksplisit.

Perbaikan: tes sekarang memeriksa context root builder/backend, context
`./Frontend`, tag `$GITHUB_SHA`, `BUILD_REVISION`, checkout/login, serta tepat
satu `docker push` untuk setiap build job.

Hasil: graph lima job benar, semua build independen setelah deteksi, dan tes
terkait lulus.

## Audit 2/3 — failure, skip, dan cancellation

Evaluator tes membaca `deploy.if` dan `build-flutter-builder.if` langsung dari
YAML. Matriks 15 skenario deploy mencakup:

- semua required image sukses;
- builder opsional sah dilewati;
- force builder sukses;
- builder wajib/forced gagal atau skipped;
- backend atau frontend gagal/skipped;
- deteksi gagal atau output builder kosong;
- builder atau seluruh run cancelled.

Kondisi builder juga diuji untuk output kosong/invalid, force true/false, dan
input force yang tidak tersedia pada event push. Seluruh matriks lulus.

Setiap runner build memperoleh checkout dan login sendiri. Deploy tidak
mengandalkan file, credential, atau image lokal dari runner lain.

## Audit 3/3 — keselamatan deployment dan bukti

Temuan: tidak ada perubahan script remote; dependency serial backend ke frontend
di dalam satu release tetap dipertahankan.

Bukti:

- `git diff` untuk
  `scripts/deploy-backend-production.sh`,
  `scripts/production-preflight.sh`, dan Dockerfile target kosong.
- Workflow memiliki tepat tiga `docker build` dan tiga `docker push`, satu per
  target image.
- Job deploy tidak memiliki `docker build`, `docker push`, `npm run build`, atau
  step disk cleanup Android.
- Tes mempertahankan backup, migrasi, navigation lock/checksum/SCP, verifikasi
  revision, health check, aktivasi backend sebelum frontend, builder reuse,
  dan rollback.
- Pesan deploy tetap meneruskan state `builder_changed`, `force_builder`, image
  repository, dan `target_tag` ke script remote.

## CI, build, dan deploy

Pada sesi implementasi awal, tidak ada build produksi, Docker build lokal, push image, `workflow_dispatch`,
retry CI, atau deployment production yang dijalankan pada sesi ini. Akibatnya
paralelisme runtime dan waktu antrean runner belum dapat dibuktikan dari
timestamp GitHub Actions. Implementasi dan semua verifikasi lokal yang
diwajibkan issue sudah selesai.

### Pemeriksaan ulang dan persiapan push — 30 November 2026

- Tes workflow dijalankan ulang: exit 0, 50/50 lulus.
- Tes konfigurasi deployment dijalankan ulang: exit 0, 9/9 lulus.
- `git diff --check` untuk workflow dan tes: exit 0.
- Diff script deployment/preflight dan tiga Dockerfile tetap kosong.
- Push yang diminta hanya mencakup workflow, tes workflow, dokumen issue 080,
  dan evidence ini. Perubahan issue lain tetap di workspace.
- Satu push final direncanakan sebagai pemicu CI; tidak ada Docker build lokal
  atau `workflow_dispatch` tambahan.

### Runtime CI dan pemulihan — 30 November 2026

Run: https://github.com/muammar88/selanga/actions/runs/46334974856
Commit: `0fef4690bcaac052a079ed165d8a50f1fefd5564`.

- Attempt 1: deteksi selesai 01:27:26 UTC. Backend/frontend mulai 01:27:28,
  builder 01:27:29. Backend selesai 01:30:52, frontend 01:34:43, builder
  01:35:58. Seluruh build/push sukses. Deploy mulai 01:36:01 setelah semua
  image siap. Ini membuktikan graph paralel aktual.
- Attempt 1 gagal pada preflight kedua setelah image ditarik: disk Docker
  tersisa kurang dari 8 GiB. Berhenti sebelum migrasi dan aktivasi container.
- Pengguna memperbesar disk; filesystem terverifikasi 96G dengan 45G tersedia.
- Attempt 2 (retry pengguna): gagal pada upload paket, SSH handshake di-reset.
  Journal server 01:50:10 UTC membuktikan koneksi runner GitHub ditolak oleh
  `MaxStartups` ketika percobaan login otomatis memenuhi pool pre-authentication.
- Perbaikan server: `/etc/ssh/sshd_config.d/00-selanga-connection-limits.conf`
  menetapkan `PerSourceMaxStartups 3` dan `LoginGraceTime 30`. Batas global
  `MaxStartups 10:30:100` dipertahankan. Backup konfigurasi sebelumnya berada
  di `/root/selanga-ssh-backup-20261130T015401Z`. Tidak ada perubahan credential,
  metode autentikasi, port, atau firewall.
- `sshd -t` lulus, nilai efektif diperiksa melalui `sshd -T`, reload service
  berhasil, koneksi SSH baru lulus, dan service tetap aktif.
- Attempt 3 dipicu hanya dengan `gh run rerun ... --failed`; ketiga build
  sebelumnya digunakan kembali. Upload paket dan deployment berhasil; job
  `Package and deploy release` selesai sukses dalam 1m42s. Run keseluruhan hijau.
- Verifikasi langsung setelah CI: backend, builder, dan frontend running pada
  revision `0fef4690bcaac052a079ed165d8a50f1fefd5564`, semuanya restart_count 0;
  builder healthy. `selanga.com` dan `demo.selanga.com` masing-masing memberi
  root 200 HTML dan endpoint profil mobile tanpa sesi 401 JSON sesuai kontrak.
- Perbaikan berada pada konfigurasi SSH server; workflow/source aplikasi tidak
  perlu diubah atau dibuild ulang. Catatan pemulihan ini hanya diperbarui lokal,
  tidak dipush ulang agar tidak memicu build/deployment tambahan.
