# Issue 073 — Requirement Matrix

Tanggal implementasi: 27 November 2026
Root: `D:\PROJECT\Selanga`

Status singkat: implementasi kode utama selesai; verifikasi PostgreSQL native, browser terautentikasi, dan proof APK nyata belum dapat dijalankan pada environment ini.

| ID | Requirement | Pemilik implementasi | Bukti / tes | Status |
| --- | --- | --- | --- | --- |
| UI-01 | Header sidebar navy, logo, teks putih, tombol X mobile/fokus | `Frontend/src/views/administrator/components/widgets/Sidebar/SidebarArea.vue` | Sidebar DOM regression test | PASS (DOM), browser pending |
| UI-02 | Top navigation solid, satu judul, toggle/akun/fokus | `HeaderArea.vue`, `DropdownUser.vue` | Header toggle/account tests | PASS (DOM), visual pending |
| UI-03 | Session bar, jam satu timer, breadcrumb menu/submenu/tab, clear profil | `SessionInfoBar.vue`, helper bersama, `ContentViews.vue`, `DashboardView.vue` | 4 SessionInfoBar tests, helper tests, ContentViews/DashboardView tests | PASS |
| LOG-01 | Satu submenu System Log dengan tepat dua tab dan registry nyata | seed admin, navigation icon, registry, dua halaman wrapper | `tab-seeds`, `menu-seeds`, `navigation-sync` unit tests | PASS (unit); native two-run seed pending |
| LOG-02 | Scope/actor/target/outcome/tenant/detail aman | audit service, interceptor, query platform/sekolah | interceptor/audit/log service/HTTP tests | PASS (unit/HTTP fake); PostgreSQL isolation pending |
| PAY-01 | Pencatatan/status/nominal/summary dan UI | subscription payment service/controller/DTO/UI | DTO, period, payment UI tests | PASS (unit/UI); DB precision pending |
| PAY-02 | Confirm atomic/idempotent, preview stale, lock konsisten | payment + subscription period services | code review; no isolated PostgreSQL available | BELUM DIVERIFIKASI (DB native) |
| PAY-03 | Bukti privat, tervalidasi, immutable setelah confirmed | payment service/controller | proof revision regression; file/HTTP integration not run | PASS (unit), HTTP pending |
| SUM-01 | Statistik real time, boundary zona, grafik enam bucket, daftar | administrator ringkasan service/UI | UI + same-day expiry + UTC-to-platform SQL tests; DB aggregation pending | PASS (unit/UI), DB pending |
| APK-01 | Config/snapshot/queue/version/source identity | school app builds, source snapshot service | source snapshot test; DB concurrency not run | PASS (snapshot), DB pending |
| APK-02 | Worker global lock, restart, timeout, logs/private artifact, verification | `src/mobile-build/*` | process tree timeout/lock-loss/shutdown + minute conversion tests; DB/restart integration pending | PASS (process lifecycle), DB pending |
| APK-03 | APK A/B/update nyata | worker/Gradle | signing, API origin, isolated DB, and distribution identities absent | BLOCKED |
| MFA-01 | Setup QR, enable atomic, recovery hash, disable/regenerate | auth/mfa services + modal | RFC TOTP vector, encrypted enable lifecycle, modal tests | PASS (unit/UI); DB parallel lifecycle pending |
| MFA-02 | Login challenge, refresh/profile/version/cookie, anti-bypass | session/MFA/auth/strategy/profile + Login UI | session/auth/strategy/LoginView tests | PASS (unit/UI); HTTP DB lifecycle pending |
| SEC-01 | Tidak ada secret di DTO/log/audit/evidence | safe selects, logger masks, audit sanitizer, private storage | targeted mask/audit/profile tests | PASS (targeted) |
| REL-01 | Tes native dan satu build final | command ledger | Backend build + Frontend build + Mobile analyze; lihat `test-results.md` dan `build-final.md` | PASS untuk Backend/Frontend; APK blocked |

## Keputusan produksi yang belum diotorisasi

- Namespace/package APK permanen dan pemilik signing key produksi.
- Backup/rotasi `MFA_ENCRYPTION_KEY` serta prosedur reset operator.
- Aturan billing final sudah diimplementasikan sesuai default issue: aktif memakai akhir lama, expired dimulai saat konfirmasi, dan bulan kalender dengan clamp akhir bulan.
- Retensi bukti pembayaran dan APK.
- Aktivasi 2FA pada akun nyata dan distribusi APK.
