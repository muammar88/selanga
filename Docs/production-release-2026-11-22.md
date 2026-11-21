# Rilis production 22 November 2026

## Hasil

Source aplikasi pada commit `3af912a28ec116aeb43ab9173f7b31b891c83bff` telah
dipush ke `origin/master` dan diterapkan pada frontend serta backend production.
Rilis membawa pekerjaan navigasi/tab, jenis dan jadwal absensi umum, foto/profil
pegawai, form Akun Mobile, dan header Absensi Pegawai/Siswa dari issue 029–032,
termasuk perubahan source sebelumnya yang belum masuk image production lama.

- Frontend: `sha256:f99db0329163567bbd41532d37eefb2f14725fae35da309f1b5059f9b85f519b`.
- Backend: `sha256:debc071c52b6be8b28ad16785bd1c67ff51068d0e9cf63cd03e99cd3f5bdbdc4`.
- Label revisi kedua container cocok dengan commit aplikasi di atas.
- Workflow frontend: <https://github.com/muammar88/selanga/actions/runs/44931527919>,
  berhasil dalam 8 menit 13 detik.
- Build baru untuk deployment ini: satu frontend melalui CI dan satu image
  backend di server. Tidak ada pengulangan build atau build APK baru.

Perubahan lanjutan pada skrip operasional/dokumentasi dicommit terpisah dengan
`[skip ci]`; tidak mengubah source aplikasi yang telah dibangun atau memicu build
frontend tambahan.

## Verifikasi sebelum rilis

- Backend: 11 suite, **193 tes lulus**; typecheck tanpa emit lulus.
- Frontend: dua kelompok tes terarah, total **44 tes lulus**.
- Mobile: hasil pekerjaan issue 032 sebelumnya **71 tes lulus**, analyze bersih,
  dan APK debug tersedia; source Mobile tidak diubah oleh deployment ini.
- Parser workflow YAML dan pemeriksaan sintaks shell lulus.
- Typecheck frontend belum bersih: error terdapat antara lain pada BaseButton,
  CKEditor, logo service, form metadata sekolah, service API lama, dan sidebar
  backup. Error tersebut bukan klaim telah diselesaikan oleh rilis ini. Build Vite
  dan tes terarah tetap berhasil.
- Audit dependency masih melaporkan kerentanan paket existing. Tidak menjalankan
  upgrade massal atau `npm audit fix --force` sebagai bagian deployment.

## Database, file, dan metadata

Backup awal berada di direktori server yang hanya dapat dibaca root:

```text
/home/outletpulsa/selanga/.selanga-releases/backend-3af912a28ec116aeb43ab9173f7b31b891c83bff/
```

Direktori tersebut menyimpan dump PostgreSQL sebelum migrasi, manifest backup
yang berhasil dibaca `pg_restore -l`, arsip upload, konfigurasi Compose sebelumnya,
dan image ID backend lama. Backup tidak disalin ke Git karena mengandung data
production.

Empat migrasi tambahan berhasil diterapkan:

1. `20261119190000_add_presensi_evaluation`
2. `20261119200000_add_tahun_ajaran_date_range_check`
3. `20261121120000_add_jenis_absensi_umum`
4. `20261121130000_add_jadwal_absensi_umum`

Total delapan migrasi tercatat selesai, tanpa migrasi pending/gagal. Tidak ada
reset database atau penghapusan data bisnis. Container PostgreSQL tetap
`434fad8e3841472ec5c505d96636ba511a2127ea0937205d932209bd4eb918de`.

Upload publik tetap memakai bind mount existing `/app/uploads`. Berkas privat
PPDB memakai bind mount persisten `/app/private-uploads`, di luar folder publik.
Dry-run menemukan satu pendaftar tanpa referensi berkas legacy; laporan tidak
memiliki masalah. Proses copy tervalidasi berjalan tanpa mengubah referensi DB.

Navigasi disinkronkan berdasarkan path/nama melalui seed metadata terarah dan
transaksi. Seed penuh yang membuat akun/data contoh tidak dijalankan. Production
belum mempunyai tab `riwayat_absensi_mata_pelajaran`; metadata itu ditambahkan
secara idempoten sebelum sinkronisasi akhir. Tab jenis dan jadwal absensi umum
serta submenu Akademik kemudian tersinkron dengan source terbaru.

Kunci enkripsi pengaturan dibuat pada server dan disimpan privat. Satu token
legacy berhasil dienkripsi setelah backend baru lolos health check. Dry-run
ulang menunjukkan **0 field legacy**, 1 field sudah terenkripsi, dan 0 konflik/
kegagalan. Nilai token/kunci tidak dicatat dalam dokumen atau Git.

## Kendala yang ditangani

- Dua CI lama gagal karena direktori metadata rilis dimiliki root. Workflow kini
  menjalankan bagian deployment melalui `sudo -n sh`; rilis terbaru berhasil.
- Skrip shell sempat berhenti sebelum perubahan backend karena akhir baris
  Windows. Skrip dinormalkan dan `.gitattributes` menetapkan `*.sh text eol=lf`.
- Production menyimpan environment langsung dalam Compose dan awalnya tidak
  memiliki `.env`. Skrip diperbaiki agar tidak mengasumsikan file itu ada.
- Percobaan sinkronisasi menu pertama gagal karena satu tab belum tersedia;
  transaksi dibatalkan dan backend lama otomatis diaktifkan kembali. Empat
  migrasi additive tetap dipertahankan. Setelah metadata dilengkapi, aktivasi
  dilanjutkan dengan image dan backup awal yang sama, tanpa build ulang.

## Verifikasi online

`scripts/verify-production.sh` memeriksa revisi kedua container, HTTP publik,
asset frontend, serta status migrasi tanpa mengubah data pengguna.

- HTML `https://selanga.com/dashboard` sama dengan HTML container frontend baru.
- Modul JavaScript JadwalAbsensiUmum ada pada image frontend.
- Public tenant API di `https://api.selanga.com` merespons **200**.
- GET profil Mobile, absensi pegawai, kelas absensi siswa, jenis absensi umum,
  dan jadwal absensi umum merespons **401** tanpa token, sesuai guard autentikasi.
- PATCH profil Mobile juga merespons **401** tanpa token; route baru terdaftar.
- Pengujian CRUD dengan akun production dan interaksi browser setelah login
  tidak dilakukan. Tes perilaku/otorisasi terarah dijalankan sebelum rilis.

## Batas Mobile dan pemulihan

Perubahan UI Flutter sudah dipush, tetapi deploy server tidak otomatis
memperbarui aplikasi pada HP. APK terakhir dari issue 032 masih konfigurasi
development/LAN. Distribusi APK untuk origin/tenant production merupakan
pekerjaan tersendiri; tidak menyebut APK LAN sebagai APK production.

Image backend lama dipertahankan dengan tag rollback. Untuk pemulihan setelah
migrasi token terenkripsi, **pertahankan kunci enkripsi** dan gunakan backend
yang memahami format terenkripsi. Jangan mengembalikan backend lama yang hanya
membaca plaintext tanpa rencana pemulihan field token dari backup. Jangan
me-restore seluruh database secara otomatis karena dapat menimpa transaksi baru.
