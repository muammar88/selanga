# Issue 076 — Requirement Matrix

Tanggal: 27 November 2026

| Requirement | Implementasi | Bukti | Status |
| --- | --- | --- | --- |
| API membawa Site per sekolah | Prisma include + select Site minimum | backend service test | PASS |
| Field Site minimum | `id`, `name`, `url`, `ssl` | service assertion | PASS |
| Site null aman | mapper `site: null`, UI fallback | backend/render test | PASS |
| Kolom Site setelah Nama Sekolah | kolom dan slot `SchoolSiteCell` | diff/render review | PASS |
| Pilih ssl lalu url | helper kandidat terurut | utility test | PASS |
| Tolak URL tidak aman/relatif/kredensial | parser allowlist `http/https` | utility test | PASS |
| Port/path/query/hash dipertahankan | native `URL` | utility test | PASS |
| Nama/domain/fallback | komponen cell | DOM test | PASS |
| Tab baru dan rel aman | anchor attributes | DOM test | PASS |
| Akses keyboard/fokus | anchor native + focus ring | DOM/review | PASS |
| Nama Site tidak XSS | interpolasi Vue | DOM test | PASS |
| Tanpa N+1/endpoint/schema | satu include query | backend test/diff | PASS |
| Search/pagination/deletion/aksi tetap | contract lama dipertahankan | regression review/BaseTable test | PASS |
| Tiga audit | audit-1/2/3 | evidence | PASS |
| Build final | Backend/Frontend satu invocation | build-final | PASS |
