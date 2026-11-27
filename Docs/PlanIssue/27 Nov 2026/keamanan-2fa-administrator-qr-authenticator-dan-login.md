# Planning issue — 2FA administrator melalui QR authenticator dan verifikasi login

Tanggal: 27 November 2026.
Status: PLANNED — dokumen rencana; kode, database, dan akun belum diubah.
Workspace: `D:\PROJECT\Selanga`.
Target: administrator platform Selanga, pada dropdown akun sesuai screenshot pengguna.

## 1. Permintaan dan hasil akhir

Pengguna ingin menambahkan menu pada dropdown akun administrator untuk mengaktifkan 2FA. Saat pengaturan dibuka, pengguna dapat memulai aktivasi dengan QR code. Setelah 2FA aktif, login harus meminta kode authenticator sebelum dashboard dapat diakses.

Rancangan menggunakan TOTP yang kompatibel dengan Google Authenticator/Microsoft Authenticator, bukan SMS/email OTP.

Susunan menu:

```text
Dropdown akun administrator
├── Edit Profil
├── Keamanan 2FA                 [menu baru]
└── Logout
```

Tidak membuat seed menu/sidebar/tab baru untuk fitur ini. Menu akun membuka modal pengaturan pada layout administrator. Komponen akun juga dipakai sekolah, sehingga menu 2FA harus hanya muncul pada konteks administrator platform.

Hasil wajib:

1. QR code dan kunci manual ditampilkan setelah administrator memverifikasi password saat ini.
2. Memindai QR saja belum mengaktifkan 2FA. Administrator harus mengirim kode TOTP pertama yang valid.
3. Setelah aktif, diberikan kode pemulihan sekali pakai untuk disimpan pengguna.
4. Login akun 2FA terdiri dari tahap password dan tahap verifikasi kode; sesi penuh baru terbit setelah tahap kedua berhasil.
5. Kode pemulihan dapat digunakan menggantikan kode authenticator ketika perangkat hilang.
6. Menu yang sama menampilkan status aktif, regenerasi kode pemulihan, serta nonaktifkan 2FA dengan verifikasi ulang.
7. Semua jalur token, termasuk refresh dan update profil, mengikuti aturan 2FA yang sama.

Permintaan saat penyusunan dokumen hanya membuat planning. Tidak mengaktifkan 2FA akun nyata, mengubah secret produksi, menjalankan migrasi/seed, commit, push, atau deploy pada sesi ini.

Di luar cakupan: 2FA sekolah/pegawai/mobile, SMS/email OTP, passkey, remember-device, kewajiban 2FA semua akun, device management, atau pemulihan otomatis lewat email. Pengguna mengaktifkan secara opsional untuk akunnya sendiri.

## 2. Temuan source yang harus dibaca ulang

Semua path relatif terhadap root. Temuan berikut merupakan kondisi saat perencanaan, bukan klaim file baru sudah tersedia.

| File | Kondisi dan implikasi |
| --- | --- |
| `Frontend/src/components/AccountDropdown.vue` | Komponen bersama, prop school membedakan konteks; emit openProfile/logout; memiliki close/focus handling. Tambahkan menu/emit 2FA hanya untuk administrator. |
| `Frontend/src/views/administrator/components/widgets/Header/DropdownUser.vue` | Wrapper AccountDropdown yang meneruskan event. Perlu meneruskan event modal keamanan. |
| `Frontend/src/views/administrator/components/widgets/Header/HeaderArea.vue` | Meneruskan event profil/logout ke layout. Tambahkan event keamanan tanpa merusak existing. |
| `Frontend/src/views/administrator/components/AdministratorArea.vue` | Pemilik modal profil/logout. Pemilik yang sesuai untuk modal Keamanan 2FA. |
| `Frontend/src/views/administrator/LoginView.vue` | Saat ini menganggap setiap login HTTP sukses langsung terautentikasi; menulis user-role dan redirect /dashboard. Harus membedakan challenge dari login selesai. |
| `Frontend/src/service/api_administrator.ts` | Auto-refresh untuk 401/403; antrean retry; redirect kegagalan saat ini menuju /login-pegawai. Jalur challenge/re-auth tidak boleh diperlakukan sebagai access token expired. |
| `Frontend/src/utils/qr-code.ts` | renderQrDataUrl memakai dependency qrcode terpasang. Reuse untuk merender URI lokal, jangan kirim secret ke layanan QR eksternal. |
| `Backend/src/administrator/auth/auth.service.ts` | Login langsung menerbitkan access/refresh JWT; refresh memverifikasi JWT tanpa state 2FA/version akun. |
| `Backend/src/administrator/auth/auth.controller.ts` | Memasang cookie login/refresh; opsi domain/secure login, refresh, dan clear logout belum seragam. Perlu satu pemilik kebijakan cookie. |
| `Backend/src/administrator/auth/auth.module.ts` | Registrasi JwtModule/strategy. Tempat wiring service 2FA/session administrator yang sesuai. |
| `Backend/src/administrator/auth/dto/auth.dto.ts` | Username/password saja; login tahap kedua perlu DTO terpisah. |
| `Backend/src/administrator/common/strategies/jwt.strategy.ts` | Identitas diambil melalui username. Belum memeriksa token type/security version/2FA; beralih ke stable admin ID dengan pemeriksaan yang tepat. |
| `Backend/prisma/schema.prisma`, model Admin | Belum memiliki state TOTP, kode pemulihan, challenge, atau versi keamanan pada pemeriksaan awal. |
| `Backend/src/administrator/user/user.service.ts` | findOneByUsername mengambil record Admin lengkap. Jangan menyebarkan secret baru lewat spread object. |
| `Backend/src/update_profile/update-profile.service.ts`, method updateAdmin | Menerbitkan token sendiri; refresh token memakai secret akses pada pemeriksaan awal. Harus memakai penerbit sesi terpusat. |
| `Backend/src/update_profile/update-profile.controller.ts` | Memasang cookie profil sendiri; integrasikan kebijakan cookie dan sesi yang sama. |
| `Backend/src/update_profile/entities/update-profile-admin.entity.ts` dan getMeAdmin | Serialisasi profil harus diaudit agar field secret baru tidak bocor. Jangan mengandalkan exclusion password saja. |
| `Backend/src/common/security/settings-secret-encryption.ts` | Implementasi AES-256-GCM existing, key/env dan envelope version. Reuse primitive/pola yang cocok, tanpa membuat crypto TOTP sendiri. Konteks enkripsi existing perlu diperiksa sebelum reuse. |
| `Backend/src/common/interceptors/logging.interceptor.ts` | Mencatat body mutasi yang dimasking; field kode/URI/secret/recovery baru harus dilindungi atau body auth tidak dicatat. |
| `Backend/src/sekolah/common/interceptors/activity-logger.interceptor.ts` | Jika audit dipakai pada route baru, jangan menyimpan body OTP/secret atau menduplikasi event. |
| `Backend/src/app.module.ts` | ThrottlerModule tersedia, tetapi guard terlihat dipasang pada controller publik. Kehadiran module saja tidak membuktikan endpoint auth dibatasi. |
| `Backend/src/administrator/auth/auth.service.spec.ts`, `Backend/src/update_profile/*.spec.ts` | Tes existing yang terdampak perubahan token/profile. |

## 3. Invariant keamanan yang wajib dijaga

1. TOTP secret, otpauth URI, QR, kode pemulihan plaintext, password, OTP, dan challenge credential tidak masuk log/audit/analytics atau respons profil.
2. Secret TOTP harus bisa dibaca server untuk verifikasi, sehingga disimpan terenkripsi; bukan hash, plaintext DB, atau JWT claim.
3. Kode pemulihan disimpan sebagai hash dan dapat dikonsumsi sekali secara atomic.
4. Setup pending dan 2FA aktif adalah state berbeda. Belum verifikasi kode pertama berarti login masih mengikuti state aktif yang lama.
5. Setup tidak boleh mengganti secret 2FA yang sudah aktif. Membuka ulang modal aktif tidak menampilkan ulang QR/secret.
6. Setelah password benar pada akun 2FA, jangan menerbitkan access/refresh token, cookie sesi penuh, atau menganggap akun sudah login.
7. Challenge login bersifat sementara, sekali pakai, terbatas percobaan, terikat admin dan security version, dan tidak dapat dipakai mengakses resource administrator atau refresh.
8. Akses/refresh JWT dibedakan type/audience yang diverifikasi. Token challenge bukan JWT akses dengan claim kecil yang kebetulan lolos guard.
9. Refresh melanjutkan sesi yang sudah lolos 2FA, bukan meminta OTP setiap kali access token diperbarui. Refresh tanpa bukti sesi/versi yang sah tidak dapat menaikkan autentikasi password-only menjadi MFA.
10. Update profil, pergantian username/password, dan penerbitan token lain tidak boleh membuat sesi yang melewati state 2FA.
11. Perubahan keamanan menaikkan security version sehingga token/challenge lama tidak berlaku. Pengecekan harus dilakukan pada akses dan refresh, bukan frontend saja.
12. Kode TOTP yang sudah dipakai pada suatu time-step tidak dapat digunakan lagi untuk operasi sensitif lain/login paralel. Konsumsi kode harus atomic bersama aksi yang diproteksi.
13. Semua verifikasi, batas percobaan, dan lifecycle challenge ditegakkan server. Restart/replika backend tidak boleh mereset seluruh batas account-level.
14. Error enkripsi/key hilang tidak boleh membuat sistem menganggap 2FA nonaktif. Fail closed dengan pesan aman dan runbook operator.
15. Akun tanpa 2FA tetap dapat login dengan password setelah rilis; migrasi tidak otomatis mengaktifkan 2FA atau membuat secret rekaan.

## 4. Desain data minimum

Gunakan PostgreSQL/Prisma existing, tanpa Redis atau service autentikasi baru untuk tahap ini.

### State Admin / relasi keamanan satu-ke-satu

Field berikut dapat berada pada model Admin atau satu relasi khusus jika itu membuat pemilihan field rahasia lebih jelas. Pilih satu pemilik, jangan menduplikasi state di keduanya:

- two_factor_enabled_at nullable.
- encrypted_totp_secret nullable untuk secret aktif.
- pending_secret terenkripsi, pending_setup_id/hash, pending_expires_at, dan pending credential/security version yang sesuai.
- last_accepted_totp_step nullable untuk anti-replay global per secret aktif; secret pending menyimpan konsumsi langkah sendiri sampai diaktifkan.
- security_version integer default 0, berubah pada aktivasi/nonaktif/password change/recovery regeneration sesuai kebijakan bagian 8.
- rate-limit state account-level yang diperlukan untuk percobaan autentikasi, dengan expiry/locked_until; jangan memakai flag lock permanen akibat salah OTP beberapa kali.

### AdminLoginChallenge

- ID internal; admin_id; hash credential random kriptografis 32 byte; created_at/expires_at; attempts; consumed_at; security_version snapshot.
- Credential mentah hanya berada pada cookie sementara HttpOnly atau mekanisme setara yang dipilih; database menyimpan hash.
- TTL rekomendasi 5 menit dan maksimal 5 percobaan per challenge. Membuat challenge baru tidak boleh melewati limit account/IP.
- Pending challenge lama dibatalkan ketika password/security version berubah. Bersihkan record expired secara terarah; tidak perlu sistem antrean/job baru untuk cleanup kecil ini.

### AdminRecoveryCode

- admin_id, hash, generation/version, created_at, consumed_at.
- Rekomendasi 10 kode random independen dengan entropi minimal 128 bit/kode, dikelompokkan agar mudah disalin. Normalisasi separator/case secara eksplisit sebelum hashing.
- Hash SHA-256 dari kode acak berentropi tinggi cocok untuk penyimpanan; tidak memakai hash pendek/truncated atau kode enam digit sebagai recovery code.
- Regenerasi mengganti satu set atomically, bukan menambah kode baru sambil membiarkan set lama berlaku.

Tidak mengirim secret/hash/recovery state internal melalui list user/profil. DTO status hanya mengembalikan enabled, enabledAt, recoveryCodesRemaining, dan readiness/error aman bila diperlukan.

## 5. TOTP, QR, dan enkripsi

1. Gunakan library TOTP terawat yang cocok dengan Node/TypeScript proyek; backend belum terlihat memiliki dependency TOTP. Pin versi/lockfile dan jelaskan dependency karena menghindari implementasi algoritma sendiri.
2. Parameter interoperabilitas awal: TOTP SHA-1, 6 digit, period 30 detik, secret random Base32 yang memenuhi rekomendasi library. Jangan menggunakan username/password sebagai seed.
3. Window verifikasi maksimum satu langkah sebelum/sesudah untuk toleransi jam. Gunakan waktu server; operator menjaga sinkronisasi NTP.
4. Verifier harus memberikan matched time-step atau dukungan setara agar anti-replay bisa ditegakkan. Jangan hanya memanggil verify boolean lalu mengira replay sudah dicegah.
5. URI memakai issuer Selanga dan label akun yang di-encode, misalnya Selanga:<username>. Username berubah tidak mengganti secret; label aplikasi authenticator lama dapat tetap memakai nama lama.
6. QR dibuat lokal dengan helper qrcode existing; warna kontras dan ukuran yang dapat dipindai. Jangan memakai endpoint QR pihak ketiga atau URL yang berisi secret di browser history.
7. Reuse AES-GCM existing dengan key MFA yang dikelola server atau helper shared yang mendukung purpose/context. Pilihan paling kecil dapat memakai instance encryption existing dengan key khusus MFA dan plaintext envelope terstruktur berisi adminId, purpose, secret, lalu memvalidasi binding setelah dekripsi. Jangan memakai ciphertext yang dapat dipindah antarakun tanpa deteksi.
8. Jika memperluas helper dengan associated data/context, pertahankan kompatibilitas ciphertext pengaturan existing dan tes migrasinya. Jangan mengganti key pengaturan produksi diam-diam.
9. Key MFA tidak berasal dari JWT secret atau password admin. Simpan lewat secret/env operator, bukan repo/database yang sama dengan ciphertext. Dokumentasikan versi key, backup, dan rotasi; key hilang dapat mengunci akun.
10. Endpoint setup/recovery memakai Cache-Control: no-store; jangan cache secret pada service worker, localStorage/sessionStorage, URL query, atau state global persisten.

## 6. Alur pengaturan dari dropdown akun

### Belum aktif

1. Klik Keamanan 2FA membuka modal dengan status Belum Aktif dan penjelasan singkat aplikasi authenticator.
2. Klik Aktifkan 2FA meminta password saat ini. Menu tetap mudah diakses; QR baru dibuat setelah password valid.
3. Server membuat pending setup TTL rekomendasi 10 menit. Pending baru menggantikan pending lama hanya setelah re-auth valid; pembukaan ulang modal tidak merotasi secret aktif.
4. Modal menampilkan QR dan opsi kunci manual serta satu input kode enam digit.
5. Administrator scan, memasukkan kode, lalu menekan Verifikasi dan Aktifkan.
6. Server memverifikasi pending setup, expiry, password/security version, rate limit, dan TOTP. Dalam transaksi, pindahkan secret ke aktif, simpan matched step, naikkan security version, hapus pending setup, buat hash recovery set, dan terbitkan state sesi baru yang sah setelah commit.
7. Tampilkan 10 kode pemulihan sekali, dengan salin/unduh lokal dan pengingat menyimpan di tempat aman. Jangan mengirim ulang kode lama lewat endpoint GET.
8. Setelah selesai, modal menampilkan Aktif. Token lama dari perangkat lain sudah tidak berlaku; sesi aktivasi dapat diterbitkan ulang karena kode TOTP baru saja terbukti valid.

Jika respons berisi recovery plaintext hilang setelah commit, jangan mengulang aktivasi atau mengirim ulang secret aktif. Fetch status dan jelaskan regenerasi recovery setelah re-auth, dengan kode TOTP langkah berikutnya bila langkah sebelumnya sudah terpakai. Ini mencegah penyimpanan recovery plaintext untuk retry.

### Sudah aktif

- Status Aktif dan sisa kode pemulihan, tanpa menampilkan QR/kunci yang lama.
- Regenerasi kode pemulihan: password saat ini + kode TOTP atau recovery valid; set lama dicabut atomically, set baru ditampilkan sekali.
- Nonaktifkan 2FA: password saat ini + kode TOTP atau recovery valid; hapus secret/pending/recovery, naikkan security version, batalkan challenge lama, dan terbitkan ulang sesi saat ini sesuai state non-MFA setelah tindakan terverifikasi.
- Tidak ada bypass memakai password saja untuk menonaktifkan 2FA.
- Jika semua perangkat/recovery hilang, pengguna menghubungi operator melalui prosedur recovery manual terverifikasi. Tidak ada tombol reset bebas atau secret master dalam UI.

Anti-replay dapat mengharuskan menunggu kode 30 detik berikutnya setelah satu tindakan sukses. Tampilkan penjelasan yang mudah dipahami; jangan mengurangi proteksi replay supaya dua tombol sensitif dapat memakai kode yang sama.

## 7. Alur login dua tahap

### Password benar, 2FA nonaktif

Tetap login selesai seperti existing, dengan token/cookie versi baru yang tervalidasi. Backend mengirim respons eksplisit authenticated, bukan redirect berdasarkan localStorage role.

### Password benar, 2FA aktif

1. Backend tidak memasang cookie akses/refresh baru. Buat challenge scoped login dan kirim cookie sementara HttpOnly/Secure produksi/SameSite yang sesuai, serta response `two_factor_required` + expiresAt.
2. Jika request login dimulai dari browser yang masih memiliki sesi akun lain, alur harus membatalkan/membersihkan sesi lama dengan jelas agar challenge tidak terlihat bisa mengakses dashboard melalui cookie lama. Jangan mengklaim challenge sendiri mendapat akses.
3. Frontend menampilkan Verifikasi 2FA. Password dibersihkan dari state setelah tahap pertama; tidak disimpan untuk dikirim ulang setiap OTP.
4. Input TOTP adalah string enam digit, mempertahankan nol awal; pakai inputmode numeric dan autocomplete one-time-code, bukan type number yang membuang nol.
5. Pilihan Gunakan Kode Pemulihan mengganti mode input. Client/server menerima tepat salah satu jenis kode, bukan dua field ambigu.
6. Server memvalidasi challenge/hash/expiry/attempt/security version lalu memverifikasi kode. Transaksi mengonsumsi challenge dan matched TOTP step atau recovery code sekali.
7. Setelah commit sukses, terbitkan access/refresh penuh dengan bukti MFA, hapus cookie challenge, kirim authenticated. Baru pada tahap ini frontend boleh menulis penanda UI user-role dan redirect dashboard.
8. Salah kode mengurangi attempt; expired/limit mengharuskan mulai ulang password. Tombol Kembali menghapus challenge server/cookie sesuai kontrak, tidak memberikan sesi.
9. Dua verify serentak tidak menerbitkan dua sesi sukses dari challenge yang sama. Jika hasil sukses hilang di jaringan, sesi cookie yang sudah diterima dapat diperiksa melalui endpoint profil; jika belum ada, mulai login ulang. Jangan membuat challenge reusable demi retry.

Challenge hanya dapat diverifikasi pada endpoint tahap dua. Tidak diterima oleh guard administrator, endpoint refresh, update profil, atau pengaturan keamanan.

## 8. Penerbitan sesi, refresh, profil, dan cookie

Perbaikan bagian ini wajib karena state 2FA dapat dilewati jika hanya LoginView yang berubah.

### Satu pemilik penerbitan token

- Satukan pembuatan payload/JWT akses-refresh admin pada service/session helper yang sesuai modul auth. Login, verify tahap dua, refresh, aktivasi/nonaktif/recovery, dan update profil memakai pemilik yang sama.
- Payload mencakup stable admin ID, token type, audience/issuer yang konsisten, security version, dan metode autentikasi yang berasal dari hasil verifikasi server.
- Token refresh ditandatangani secret refresh dan diverifikasi sebagai refresh; akses memakai secret akses dan diverifikasi sebagai akses. Update profil tidak boleh membuat refresh token memakai secret akses seperti source saat perencanaan.
- Jangan menyalin arbitrary claim dari request JWT ke token baru tanpa verifikasi state akun.

### Validasi guard dan refresh

1. Strategy lookup berdasarkan ID stabil, bukan username sebagai identitas utama; cek akun ada, token type/version benar, dan jika 2FA aktif token harus berasal dari sesi yang sudah lolos MFA.
2. Refresh lookup akun sekarang, cek security version/type/claim MFA, baru menerbitkan token baru. Tidak meminta TOTP setiap refresh sesi yang sah.
3. Token tanpa claim versi/type (legacy) ditolak setelah cutover, sehingga rilis ini dapat meminta administrator login ulang sekali. Dokumentasikan dampak rilis; jangan default legacy version ke nilai yang lolos pada akun 2FA.
4. Aktivasi/nonaktif, password change, dan regenerasi recovery menaikkan version. Semua token/challenge lama batal; sesi saat ini hanya diterbitkan ulang berdasarkan tindakan terverifikasi yang baru dilakukan atau auth context MFA yang sah.
5. Profile fullname/username update tidak membuat secret/state 2FA berubah. Password change meminta password saat ini dan memakai auth context penuh; jangan menambahkan jalur reset 2FA melalui DTO profil.
6. Regenerasi recovery membutuhkan re-auth, bukan hanya browser cookie yang masih aktif. Jangan menandai session MFA hanya karena enabled=true pada akun.

### Cookie

Gunakan satu helper kebijakan cookie untuk login, refresh, update profil, perubahan keamanan, dan logout: domain/path/sameSite/secure/HttpOnly serta TTL yang konsisten. Hapus varian legacy domain/host-only yang memang dibuat versi sebelumnya secara terarah; jangan menyentuh cookie sekolah/pegawai.

Logout membersihkan cookie administrator dan challenge sesuai domain/path yang benar. Jangan menganggap clearCookie tanpa domain selalu menghapus cookie domain yang dipasang login. Perubahan revocation global logout di luar yang diperlukan security version harus mengikuti kontrak sesi existing; tidak perlu menambah dashboard manajemen perangkat.

### Interceptor frontend

- Request login/tahap dua/re-auth keamanan tidak boleh memicu refresh otomatis ketika kode/password salah. Pakai client auth non-auto-refresh atau flag skipAuthRefresh yang jelas, bukan interceptor rekursif.
- Refresh hanya untuk error sesi expired yang sesuai, bukan setiap 403 bisnis. Jika response membutuhkan login ulang/MFA, hentikan retry dan arahkan ke login administrator yang benar.
- Settle seluruh antrean request saat refresh gagal; jangan meninggalkan promise menggantung. Jangan redirect administrator ke login-pegawai.
- localStorage user-role hanya penanda UI, bukan bukti authentication/2FA.

## 9. Endpoint usulan

Nama mengikuti router aktual. Prefix auth admin saat ini `/auth`; periksa routing sebelum implementasi. Endpoint pengaturan selalu memakai guard admin penuh; challenge endpoint memiliki mekanisme challenge khusus.

| Endpoint usulan | Akses/perilaku |
| --- | --- |
| POST /auth/login | Password; hasil authenticated atau two_factor_required; dibatasi percobaan. |
| POST /auth/2fa/verify | Challenge cookie + TOTP/recovery; baru terbit sesi setelah berhasil. |
| POST /auth/2fa/challenge/cancel | Hapus/batalkan challenge; tidak membutuhkan akses penuh tetapi hanya credential challenge yang sah. |
| POST /auth/refresh | Hanya refresh session admin yang valid/version/MFA sesuai state. |
| GET /auth/2fa/status | Guard penuh; DTO enabled/remaining, tanpa secret. |
| POST /auth/2fa/setup | Guard penuh + password saat ini; hasil pending QR URI/manual key/no-store. |
| POST /auth/2fa/enable | Guard penuh + pending setup + kode valid; aktifkan dan recovery plaintext sekali. |
| POST /auth/2fa/recovery/regenerate | Guard penuh + password + TOTP/recovery; revoke set lama/version lama. |
| POST /auth/2fa/disable | Guard penuh + password + TOTP/recovery; hapus state dan revoke versi lama. |

DTO tidak menerima admin_id/secret aktif/flag enabled dari browser sebagai sumber otoritas. Setup ID/request generation menghindari konfirmasi QR lama setelah setup lain dibuat. Status konflik active/pending/expired mengembalikan error aman, bukan membocorkan secret.

## 10. Rate limiting, log, dan operasi

- Terapkan ThrottlerGuard yang nyata untuk endpoint terkait, bukan hanya import module. Untuk replika, account/challenge counters harus durable/shared di PostgreSQL; in-memory IP limiter saja tidak cukup.
- Default rekomendasi: challenge 5 menit/5 percobaan; account-level 10 kegagalan OTP per 15 menit dengan cooldown terbatas; IP-level login/setup/verify memakai batas yang sesuai beban nyata. Tidak menyediakan konfigurasi puluhan limit untuk tahap awal.
- Password login juga dibatasi agar attacker tidak membuat challenge tanpa batas. User enumeration tidak boleh meningkat: respons salah username/password tetap generik.
- Jangan membuat akun terkunci permanen akibat request attacker. Error menunjukkan kapan boleh mencoba lagi tanpa mengungkap ada/tidaknya akun kepada pengguna yang belum lolos password.
- Jangan mencatat body request auth/2FA; field OTP/recovery/otpauth URI tidak selalu tertangkap masker password/token existing. Audit hanya jenis event, actor yang terbukti, hasil/kode alasan aman, waktu/IP/request ID.
- Jika System Log sudah tersedia, catat setup started, enabled, disabled, recovery regenerated/used, login failure/success dengan pemilik yang sama. Jika belum tersedia, jangan mengarang audit tabel baru hanya untuk mengisi halaman placeholder.
- Jangan mengirim QR/recovery ke analytics/error reporting. Bersihkan state modal saat tutup/unmount/logout; revoke object URL bila membuat file unduhan lokal.
- Pastikan HTTPS produksi dan sinkronisasi waktu server. Backup database dan key enkripsi bersama prosedur recovery yang terpisah aksesnya.
- Runbook kehilangan semua faktor harus memverifikasi identitas administrator di luar UI dan mencatat tindakan operator. Tidak menyediakan reset melalui username saja atau bypass environment flag yang membiarkan login tanpa kode.

## 11. Langkah implementasi berurutan

### Langkah 1 — Audit dan inventaris jalur autentikasi

1. Baca AGENTS.md/instruksi ancestor/folder terkait dan git status --short. Jangan reset/menimpa pekerjaan lain.
2. Baca file bagian 2. Cari semua signAsync/verifyAsync/cookie token-admin serta serialisasi Admin di seluruh backend.
3. Catat jalur login, refresh, profile me/update, password change, logout, frontend interceptor, route guard, dan wrapper event dropdown.
4. Periksa helper encryption dan pola private secret; pastikan key produksi/version/readiness dapat dikelola tanpa mencetak nilainya.
5. Pilih library TOTP serta parameter bagian 5, dengan API matched-step yang dapat diuji.

Output: inventaris penerbit sesi dan data sensitif, daftar file, serta dependency minimal yang diperlukan.

### Langkah 2 — Schema, migration, dan DTO aman

1. Tambahkan state keamanan, challenge, recovery sesuai bagian 4; nullable/default untuk akun lama.
2. Tambahkan unique/index dan constraints yang menjamin konsumsi/status yang diperlukan; timestamps UTC.
3. Migration additive tidak membuat secret atau mengaktifkan akun lama. Jangan reset DB atau seed secret.
4. Uji migration pada DB uji dengan akun existing; generate Prisma client.
5. Ubah response profil/login/user menjadi select/DTO allowlist eksplisit sebelum menambahkan field rahasia ke record yang selama ini di-spread.

Output: data keamanan dapat disimpan tanpa bocor ke respons lama.

### Langkah 3 — Layanan TOTP/enkripsi/recovery

1. Implementasikan service kecil untuk pending secret, URI, encrypt/decrypt dengan binding admin/purpose, verify matched step, dan hash recovery random.
2. Gunakan node:crypto untuk random/hash/encryption existing; jangan implementasikan TOTP algoritma sendiri.
3. Verifikasi code string enam digit dan matched step; consume dengan conditional update/lock yang sama dengan perubahan aksi.
4. Recovery code consume memakai transaksi/conditional update consumed_at null. Dua request paralel hanya satu berhasil.
5. Uji secret context/ciphertext tampered/key salah; error fail closed tanpa plaintext.

Output: primitive keamanan teruji dan dapat dipakai setup/login/sensitive action tanpa duplikasi verifier.

### Langkah 4 — Satukan sesi admin dan cookie sebelum UI

1. Buat pemilik sesi/tokens/cookies yang dipakai auth dan update profile.
2. Tambahkan token type/audience/security version/MFA proof; strategy dan refresh memeriksa state akun terkini.
3. Perbaiki refresh secret pada update profil serta cookie domain/secure/clear yang tidak konsisten.
4. Tetapkan transisi legacy token: minta login ulang, tanpa membolehkan token lama melewati 2FA.
5. Tambahkan password saat ini pada perubahan password admin yang sensitif, dengan kontrak UI/profile yang sesuai. Jangan merombak auth sekolah.

Output: satu aturan sesi berlaku pada semua jalur penerbit token, termasuk profile update.

### Langkah 5 — Endpoint setup dan pengelolaan

1. Implementasikan status/setup/enable sesuai bagian 6/9 dengan guard penuh dan re-auth password.
2. Pending setup timeout, setup ID/version, dan aktivasi atomic; recovery hash tersimpan, plaintext hanya respons sekali.
3. Implementasikan regenerate/disable dengan password+faktor, version bump, pencabutan challenge/old recovery, dan sesi saat ini yang sesuai.
4. Tambahkan rate limit/log redaction/no-store sebelum endpoint dihubungkan ke UI.
5. Pastikan akun lain tidak dapat ditarget lewat body/path admin_id.

Output: lifecycle 2FA selesai di backend tanpa jalur bypass password-only untuk disable.

### Langkah 6 — Login challenge dan verifikasi tahap dua

1. Login membedakan akun enabled/nonenabled secara server setelah password benar.
2. Generate hash challenge dan cookie sementara; jangan menerbitkan sesi penuh pada hasil two_factor_required.
3. Verifikasi endpoint melakukan expiry/counter/version checks, consume challenge+factor atomic, lalu issue sesi setelah commit.
4. Tangani cancel/expired/attempt exhausted/parallel request/response hilang sesuai bagian 7.
5. Buktikan challenge tidak bisa dipakai pada guard/refresh/profile sebelum mengubah halaman login.

Output: autentikasi dua tahap ditegakkan backend, bukan hanya form tambahan frontend.

### Langkah 7 — Event dropdown dan modal keamanan

1. Tambahkan item Keamanan 2FA pada AccountDropdown hanya ketika konteks platform, dengan ikon existing yang sesuai dan label teks.
2. Teruskan event melalui DropdownUser → HeaderArea → AdministratorArea, mengikuti pola profil/logout.
3. Tambahkan modal keamanan status/password/QR/manual key/verify/recovery/aktif sesuai state server.
4. Tidak memuat QR otomatis hanya karena dropdown dibuka. Tidak menampilkan ulang secret aktif.
5. Reuse renderQrDataUrl, komponen form/modal/loading existing, fokus keyboard dan Escape; status error/retry tidak menyatakan aktif sebelum server confirm.
6. Bersihkan secret/QR/password/recovery dari state saat modal ditutup. Sebelum recovery ditutup, tampilkan pengingat menyimpan tanpa mengirim ulang plaintext melalui endpoint lain.
7. Recovery copy/download dilakukan lokal; hindari clipboard otomatis tanpa klik pengguna. Tampilkan peringatan simpan aman yang singkat.

Output: fitur dapat diakses dari menu yang diminta, tanpa perubahan menu sekolah/sidebar/seed.

### Langkah 8 — LoginView dan interceptor client

1. Handle hasil discriminated authenticated/two_factor_required, bukan menganggap HTTP 200 selalu selesai login.
2. Tampilkan langkah OTP/recovery dalam halaman login existing; tidak perlu desain ulang halaman keseluruhan.
3. Jangan set user-role/redirect sebelum authenticated. Hapus password/challenge state client sesuai lifecycle.
4. Tambahkan input OTP dengan leading zero, paste, keyboard, autofocus yang wajar; error aman dan expiry/kembali jelas.
5. Request kode/re-auth skip auto-refresh; perbaiki redirect kegagalan refresh ke login administrator dan resolve/reject seluruh request queue.
6. Jika verify sukses tetapi respons ambigu, cek profil sesi sebelum memulai ulang; tidak mengulang OTP diam-diam atau mengaktifkan sesi dari state lokal.

Output: UI mengikuti otorisasi backend dan refresh tidak menyembunyikan kegagalan kode.

### Langkah 9 — Audit serialization dan pengujian integrasi

1. Uji GET me, login response, user list/update profile, logger request/error, audit meta, dan frontend persistence untuk kebocoran secret.
2. Periksa profile change/refresh setelah enabled, disabled, recovery regenerated, serta password change.
3. Periksa akun sekolah/pegawai/mobile tetap memakai alur semula dan menu 2FA tidak muncul.
4. Periksa lifecycle multi-tab, setup paralel, login paralel, dan restart backend dengan DB state yang sama.
5. Pastikan tidak ada token/cookie tambahan yang menyajikan MFA proof palsu dari enabled flag saja.

Output: fitur menyeluruh dan seluruh jalur token terverifikasi.

### Langkah 10 — Persiapan rilis dan recovery

1. Dokumentasikan env key MFA nonrahasia sebagai nama/placeholder, bukan nilainya.
2. Deploy migration additive, key siap, backend yang memvalidasi token baru, dan frontend kompatibel sesuai mekanisme repository.
3. Rilis memerlukan admin login ulang sekali untuk token legacy. Jangan otomatis mengaktifkan 2FA akun mana pun.
4. Operator uji backup/restore key serta recovery code pada akun uji sebelum menawarkan aktivasi produksi.
5. Dokumentasikan kehilangan respons recovery, jam server tidak sinkron, key hilang, kehilangan perangkat, dan logout/cookie legacy cleanup.
6. Menyiapkan deployment bukan izin langsung deploy; ikuti otorisasi sesi/instruksi repository saat implementasi.

Output: rilis dapat ditinjau, tanpa akun terkunci karena secret belum siap atau rollback tidak aman.

## 12. Rencana pengujian wajib

### Unit/domain dengan jam dibekukan

- Vektor TOTP/library, leading zero, step 30 detik, window terbatas, invalid code, dan expired pending setup.
- Encrypt/decrypt benar, ciphertext/key/admin/purpose salah ditolak; tidak ada fallback plaintext.
- Recovery random/hash/normalisasi, satu kali konsumsi, regenerasi mencabut set lama.
- Token type/audience/security version; challenge/refresh tidak diterima sebagai access.
- Akun disabled tetap password-only; pending setup tidak dianggap enabled.

### PostgreSQL/integrasi lifecycle

- Enable hanya setelah kode pending valid; expired/superseded setup tidak bisa mengaktifkan akun.
- Dua enable/verify challenge serentak tidak menghasilkan dua aksi sukses.
- TOTP step yang sudah dipakai tidak dapat dipakai lagi pada login/disable/regenerate; kode recovery dipakai paralel hanya satu berhasil.
- Wrong code meningkatkan counter; membuat challenge baru/restart backend tidak melewati account limit.
- Password/security version berubah saat challenge aktif membuat verify gagal; token lama tidak dapat refresh/access.
- Failure injection pada transaksi consume/enable/recovery rollback dengan konsisten. Aksi tidak selesai setengah dan tidak menerbitkan sesi dari state belum committed.
- Aktivasi/regenerasi/nonaktif di tab lain tidak bisa ditimpa response setup lama.

### HTTP/auth/security boundary

- Login password benar dengan 2FA aktif tidak memasang access/refresh cookie; challenge hanya membuka verify/cancel.
- Setelah faktor valid, cookie full session benar; refresh tidak meminta OTP lagi tetapi menolak legacy/password-only/version lama pada akun aktif.
- Profile me/update/login/user response tidak memiliki secret, recovery hash/plaintext di luar respons khusus sekali, atau challenge hash.
- Update profil/username/password tidak dapat menerbitkan token yang melewati MFA. Refresh memakai secret refresh yang benar setelah update profil.
- Disable/regenerate ditolak dengan password saja, faktor salah, token sekolah, actor ID palsu, atau sesi tidak penuh.
- Cookie path/domain/secure/sameSite/HttpOnly konsisten pada login/refresh/profile/logout, dan cookie legacy dibersihkan secara terarah.
- Logger tidak memuat password/OTP/URI/secret/recovery; rate-limit guard benar-benar aktif; CSRF/origin policy mutation mengikuti aplikasi dan diuji pada cookie auth.
- Key MFA tidak tersedia/decrypt gagal: enabled account tidak dianggap disabled; pesan aman dan fail closed.

### Frontend/browser/perangkat authenticator

- Item hanya muncul pada akun platform, urutan antara profil dan logout, event forwarding sekali, fokus kembali ke trigger.
- Setup password → scan QR nyata dengan authenticator → kode valid → aktif → recovery ditampilkan sekali.
- Tutup setup sebelum verifikasi tidak mengaktifkan 2FA. Buka kembali aktif tidak memunculkan QR secret lama.
- Login password → kode → dashboard; salah kode/expired/recovery/kembali/retry response ambigu mengikuti state yang benar.
- Regenerate dan disable diuji; set recovery lama berhenti bekerja.
- Mobile/desktop/tema terang-gelap/keyboard/screen reader, leading zero/paste, QR dapat dipindai, serta label akun/issuer benar.
- Auth sekolah/pegawai dan profil/logout existing tidak mengalami regresi.

### Perintah pemeriksaan

Gunakan runner existing dan file tes nyata; jangan menjalankan placeholder sebagai path lalu menganggap suite kosong berhasil.

```powershell
# Dari Backend
npx.cmd prisma validate
npm.cmd run test -- --runInBand <pola-tes-auth-2fa-strategy-profile-dan-encryption-yang-benar>
npm.cmd run build

# Dari Frontend
npm.cmd run test -- <path-tes-login-account-dropdown-modal-dan-interceptor-yang-benar>
npm.cmd run build
```

Jalankan integrasi DB pada PostgreSQL uji terpisah. Gunakan akun/kunci uji, bukan secret akun produksi. Screenshot evidence tidak boleh berisi QR aktif, manual key, recovery code, OTP, token, atau credential nyata; redaksi atau pakai dummy fixture.

Jika browser/DB/authenticator/key uji tidak tersedia, tandai skenario BELUM DIVERIFIKASI. Mock/backend build tidak membuktikan pemindaian QR atau perlindungan replay/concurrency.

## 13. Kriteria selesai

- [ ] Menu Keamanan 2FA tersedia pada dropdown akun platform dan tidak tampil pada sekolah.
- [ ] QR/manual key baru dibuat setelah re-auth password; aktif hanya setelah kode pertama valid.
- [ ] Secret terenkripsi dengan binding akun/purpose dan tidak bocor ke response/log/storage browser.
- [ ] Recovery ditampilkan sekali, disimpan sebagai hash, dan dapat dipakai hanya sekali atomically.
- [ ] Login enabled tidak menerbitkan sesi sebelum faktor valid; challenge terbatas dan sekali pakai.
- [ ] Replay TOTP dan request paralel ditolak secara server, bukan frontend saja.
- [ ] Access/refresh/profile memakai penerbit sesi yang sama dan memvalidasi state MFA/security version.
- [ ] Sesi/challenge lama dicabut pada perubahan keamanan; token legacy tidak melewati 2FA.
- [ ] Refresh sesi MFA valid tetap berjalan tanpa meminta OTP setiap refresh.
- [ ] Disable/regenerate memakai password+faktor dan tidak dapat dilakukan dengan password saja.
- [ ] Cookie/interceptor error handling benar; administrator tidak diarahkan ke login pegawai.
- [ ] Rate limiting aktif dan counter account/challenge tidak hilang karena restart/replika.
- [ ] Auth/profil sekolah tetap kompatibel; tidak ada perubahan seed/sidebar yang tidak diperlukan.
- [ ] Tes unit/DB/HTTP/frontend serta scan/login authenticator nyata terbukti; keterbatasan dicatat jujur.
- [ ] Runbook key backup/recovery/rollout/rollback tersedia sebelum aktivasi produksi.

## 14. Laporan dan rollback

Laporan implementasi mencakup file berubah, migration, library/version TOTP, endpoint/DTO final, kebijakan key/cookie/token/rate limit, hasil tes, dan bukti visual yang sudah disanitasi. Jangan melampirkan secret atau QR nyata. Ubah DONE hanya jika hasil wajib terbukti.

Rollback setelah ada akun mengaktifkan 2FA **tidak boleh kembali ke backend password-only**, karena itu menghilangkan faktor keamanan tanpa persetujuan pemilik akun. Pertahankan enforcement pada backend yang kompatibel atau batasi login sementara sampai perbaikan aman tersedia.

Pertahankan schema additive, key enkripsi, dan hash recovery; jangan reset DB atau menonaktifkan semua akun 2FA melalui migration rollback. Jika UI pengaturan perlu ditarik, login/verifikasi dan prosedur recovery harus tetap dapat bekerja. Rollback token/cookie harus mempertahankan invalidasi sesi lama, bukan membuka kembali sesi yang sudah dicabut.
