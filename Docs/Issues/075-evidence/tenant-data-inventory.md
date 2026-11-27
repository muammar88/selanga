# Issue 075 — Tenant Data and File Inventory

Tanggal: 27 November 2026
Database uji: PostgreSQL 14.5 native, database terisolasi
Implementasi utama: `Backend/src/administrator/sekolah/school-deletion.service.ts`

## Model database

Semua model current schema diperiksa. Urutan di bawah adalah urutan implementasi, dari anak terdalam menuju induk.

| Urutan | Model | Kepemilikan / predikat delete | File terkait | Keputusan |
| --- | --- | --- | --- | --- |
| 1 | `PresensiSiswaUmum` | `sekolah_id` langsung | Tidak | Hapus |
| 2 | `PresensiSiswa` | `sekolah_id` langsung | Tidak | Hapus |
| 3 | `SppPayment` | `sekolah_id` scalar | Tidak | Hapus |
| 4 | `SppSiswa` | `sekolah_id` langsung | Tidak | Hapus |
| 5 | `SppIntallmentInfo` | `sekolah_id` scalar tanpa relation langsung | Tidak | Hapus |
| 6 | `PendaftarPpdb` | `sekolah_id`; referensi siswa/jalur | `files` JSON berisi nama file PPDB privat | Hapus row; nama file masuk manifest |
| 7 | `Siswa` | `sekolah_id`; parent/kelas/tahun/SPP | `photo` di root tenant | Hapus; root upload tenant dibersihkan |
| 8 | `Parent` | `sekolah_id`; child melalui siswa | Tidak | Hapus setelah siswa |
| 9 | `UserSekolah` | `sekolah_id`; child grup/pegawai | Tidak | Hapus |
| 10 | `MobileSession` | `sekolah_id`/pegawai; token mobile | Tidak | Hapus; token lama menjadi tidak valid |
| 11 | `Permit` | `sekolah_id`/pegawai | Tidak | Hapus |
| 12 | `Presensi` | `sekolah_id`/pegawai | Tidak | Hapus |
| 13 | `StrukturOrganisasi` | `sekolah_id`; self-parent | Tidak | Hapus seluruh row sekolah dalam satu statement |
| 14 | `SubjectSchedule` | `sekolah_id`; kelas/mapel/pegawai/ruang/tahun | Tidak | Hapus sebelum semua induk |
| 15 | `SppPayment` | Sudah dihapus pada urutan 3 | Tidak | Selesai |
| 16 | `SppSiswa` | Sudah dihapus pada urutan 4 | Tidak | Selesai |
| 17 | `Pegawai` | `sekolah_id`; sesi/absensi/permit/schedule/payment | `photo` di root tenant | Hapus setelah seluruh child |
| 18 | `JabatanSekolah` | `sekolah_id`; child pegawai | Tidak | Hapus setelah pegawai |
| 19 | `GroupSekolah` | `sekolah_id`; child UserSekolah | Tidak | Hapus setelah user |
| 20 | `JadwalAbsensiUmum` | Composite tenant `sekolah_id`; child presensi umum | Tidak | Hapus |
| 21 | `JadwalAbsensiUmumGroup` | `sekolah_id`; child jadwal | Tidak | Hapus |
| 22 | `JenisAbsensiUmum` | `sekolah_id`; child jadwal/presensi | Tidak | Hapus |
| 23 | `PpdbJadwal` | Child `Ppdb`/jalur | Tidak | Hapus |
| 24 | `PpdbSyarat` | Child `Ppdb`/jalur | Tidak | Hapus |
| 25 | `PpdbSyaratUmum` | Child `Ppdb` | Tidak | Hapus |
| 26 | `PpdbAlur` | Child `Ppdb` | Tidak | Hapus |
| 27 | `PpdbJalur` | Child `Ppdb`; child pendaftar/jadwal/syarat | Tidak | Hapus |
| 28 | `Ppdb` | `sekolah_id`; child jalur/alur/jadwal/syarat | `syarat_pdf` di root upload tenant | Hapus row; root upload dibersihkan |
| 29 | `PpdbFaq` | `sekolah_id` | Tidak | Hapus |
| 30 | `BeritaTag` | Child `Berita`/`Tag`; tidak punya `sekolah_id` | Tidak | Hapus berdasarkan relasi berita sekolah |
| 31 | `AgendaTag` | Child `Agenda`/`Tag`; tidak punya `sekolah_id` | Tidak | Hapus berdasarkan relasi agenda sekolah |
| 32 | `ImagePhoto` | Child `Gallery`; tidak punya `sekolah_id` | `file_path` di root upload tenant | Hapus row; root upload dibersihkan |
| 33 | `Gallery` | `sekolah_id`; child gambar | Tidak | Hapus |
| 34 | `Berita` | `sekolah_id`; child join tag | `thumbnail` di root tenant | Hapus |
| 35 | `Agenda` | `sekolah_id`; child join tag | Tidak | Hapus |
| 36 | `Tag` | `sekolah_id`; join sudah dihapus | Tidak | Hapus |
| 37 | `Pengumuman` | `sekolah_id` | `icon` lokal di root tenant | Hapus |
| 38 | `Ekstrakurikuler` | `sekolah_id` | `image` lokal di root tenant | Hapus |
| 39 | `AnnualHolliday` | `sekolah_id` | Tidak | Hapus |
| 40 | `OneTimeHolliday` | `sekolah_id` | Tidak | Hapus |
| 41 | `WorkTime` | `sekolah_id`; master WorkDay dipertahankan | Tidak | Hapus |
| 42 | `PengaturanKartuSiswa` | `sekolah_id`; aset template | `private-uploads/pengaturan-kartu-siswa/<id>` | Hapus row dan root aset |
| 43 | `Spp` | `sekolah_id`; child siswa/SPP siswa | Tidak | Hapus setelah child |
| 44 | `Kelas` | `sekolah_id`; child siswa/schedule | Tidak | Hapus |
| 45 | `Stream` | `sekolah_id`; child kelas | Tidak | Hapus |
| 46 | `Subject` | `sekolah_id`; child schedule | Tidak | Hapus |
| 47 | `Room` | `sekolah_id`; child schedule | Tidak | Hapus |
| 48 | `TahunAjaran` | `sekolah_id`; child PPDB/siswa/schedule/absensi | Tidak | Hapus terakhir di kelompok akademik |
| 49 | `SchoolSubscriptionChange` | `sekolah_id`; child payment | Tidak | Hapus sebelum payment |
| 50 | `SchoolSubscriptionPayment` | `sekolah_id`; actor Admin dipertahankan | `subscription-payment-proofs/<storage>` | Hapus row; file masuk manifest |
| 51 | `SchoolAppBuild` | `sekolah_id`; actor Admin dipertahankan | Source snapshot, workspace, log, APK | Hapus row; path job masuk manifest |
| 52 | `SchoolAppConfig` | `sekolah_id` | Root aset config per sekolah | Hapus row dan root aset |
| 53 | `Logs` | `sekolah_id` untuk SCHOOL dan platform terkait tenant | Tidak | Hapus; satu audit `SCHOOL_DELETED` baru dibuat setelahnya |
| 54 | `Sekolah` | Root tenant | Logo/icon lokal, tenant upload root | Hapus terakhir |
| 55 | `SchoolDeletionJob` | Job persistent berdasarkan UUID sekolah | `file_manifest` minimum | **Pertahankan**; tidak memiliki FK ke Sekolah |
| 56 | `Admin` | Platform | Tidak | Pertahankan |
| 57 | `AdminLoginChallenge` | Platform/MFA Admin | Tidak | Pertahankan |
| 58 | `AdminRecoveryCode` | Platform/MFA Admin | Tidak | Pertahankan |
| 59 | `MenuAdmin` | Master menu platform | Tidak | Pertahankan |
| 60 | `SubMenuAdmin` | Master submenu platform | Tidak | Pertahankan |
| 61 | `TabAdmin` | Master tab platform | Tidak | Pertahankan |
| 62 | `Menu` | Master menu sekolah | Tidak | Pertahankan |
| 63 | `Submenu` | Master submenu sekolah | Tidak | Pertahankan |
| 64 | `Tab` | Master tab sekolah | Tidak | Pertahankan |
| 65 | `JabatanDefault` | Master jabatan | Tidak | Pertahankan |
| 66 | `WorkDay` | Master hari kerja | Tidak | Pertahankan |
| 67 | `Site` | Master site bersama | Tidak | Pertahankan |

## Root file

| Root | Cakupan | Aturan |
| --- | --- | --- |
| `uploads/sekolah/<id>` | Logo, icon, siswa, pegawai, berita, galeri, media, PPDB syarat | Hapus recursive untuk tenant |
| `uploads/sekolah/*` shared | Legacy/shared logo atau icon | Hapus hanya bila referensi lokal eksklusif; default/seed dan file yang masih dipakai sekolah lain dipertahankan |
| `private-uploads/pengaturan-kartu-siswa/<id>` | Aset kartu siswa | Hapus recursive |
| `private-uploads/ppdb/<filename>` | Berkas pendaftar PPDB global | Hapus filename yang tercatat di `PendaftarPpdb.files` |
| `private-storage/school-app-config-assets/<id>` | Logo/icon konfigurasi APK | Hapus recursive |
| `private-storage/subscription-payment-proofs/<storage>` | Bukti pembayaran langganan | Hapus storage name payment tenant |
| `private-storage/app-build-sources/<job>` | Snapshot source | Hapus recursive |
| `private-storage/app-build-workspaces/<job>` | Workspace Flutter | Hapus recursive |
| `private-storage/school-app-build-logs/<job>.log` | Log build | Hapus file |
| `private-storage/school-app-build-artifacts/<job>.apk` | APK | Hapus file |
| URL `http/https` | Aset eksternal | Tidak menjadi target filesystem |
