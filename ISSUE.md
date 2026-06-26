# 📋 ISSUE.md — Dokumentasi Perbaikan Aplikasi Selanga

> **Tanggal Dibuat:** 20 Juni 2026  
> **Berdasarkan:** Hasil Code Review Menyeluruh  
> **Target Pembaca:** Junior Developer / AI dengan kemampuan standar  
> **Cara Baca:** Kerjakan dari atas ke bawah. Setiap issue berdiri sendiri dan sudah berurutan dari yang paling penting.

---

## 📌 Daftar Issue

| No | Kode | Judul | Prioritas | Area |
|----|------|-------|-----------|------|
| 1 | SEK-02 | JWT Secret Lemah di File Konfigurasi | 🔴 KRITIS | Keamanan |
| 2 | SEK-04 | Cookie Token Tidak Aman (secure: false) | 🔴 KRITIS | Keamanan |
| 3 | SEK-05 | CORS Gagal Tapi Tetap Mengizinkan Semua Origin | 🔴 KRITIS | Keamanan |
| 4 | SEK-01 | JWT Secret Bisa Bernilai Null Saat Runtime | 🔴 KRITIS | Keamanan |
| 5 | SEK-03 | Token Didekode Sebelum Diverifikasi | 🔴 KRITIS | Keamanan |
| 6 | PERF-07 | Upload File Memblokir Server (Blocking I/O) | 🔴 KRITIS | Performa |
| 7 | PERF-01 | Query Database di Setiap Validasi Token | 🔴 KRITIS | Performa |
| 8 | DB-01 | Penghapusan File Galeri Dilakukan Satu per Satu | 🔴 KRITIS | Database |
| 9 | DB-03 | Kolom sekolah_id Tidak Punya Index | 🔴 KRITIS | Database |
| 10 | FE-01 | State UUID Hilang Saat Halaman Di-refresh | 🔴 KRITIS | Frontend |
| 11 | PERF-02 | Ratusan Icon Dimuat Sekaligus di main.ts | 🟡 SEDANG | Performa |
| 12 | SEK-07 | Debug console.log Mencetak Data Sensitif | 🟡 SEDANG | Keamanan |
| 13 | PERF-05 | Vue DevTools Plugin Aktif di Production Build | 🟡 SEDANG | Performa |
| 14 | PERF-06 | moment.js Berat Digunakan di Semua Tempat | 🟡 SEDANG | Performa |
| 15 | ARS-02 | Kode API Service Duplikat di Frontend | 🟡 SEDANG | Arsitektur |
| 16 | BE-01 | Error Filter Tidak Menangkap Semua Jenis Error | 🟡 SEDANG | Backend |
| 17 | BE-05 | Library Vue Ada di Package.json Backend | 🟢 RENDAH | Backend |
| 18 | ARS-06 | Dependency Tidak Perlu di Frontend | 🟢 RENDAH | Arsitektur |
| 19 | FE-04 | Judul Halaman Di-set Dua Kali di Router | 🟢 RENDAH | Frontend |

---

---

# 🔴 ISSUE SEK-02 — JWT Secret Lemah di File Konfigurasi

## Deskripsi Singkat
File `.env` dan `docker-compose.yml` menggunakan password/secret yang sangat mudah ditebak seperti `localenv`, `refresh_secret_key`, dan `selanga123`.

## Dampak Masalah
- Siapapun yang tahu secret ini bisa membuat token JWT palsu
- Penyerang bisa masuk ke semua akun tanpa perlu username/password
- Data seluruh sekolah bisa bocor atau dimanipulasi
- Ini adalah celah keamanan **paling berbahaya** di seluruh aplikasi

## Root Cause (Penyebab)
File `.env` dibuat untuk development tapi tidak pernah diganti dengan nilai yang kuat sebelum naik ke production. File `docker-compose.yml` juga hardcode nilai yang sama.

## Solusi Step-by-Step

### Langkah 1 — Buat secret yang kuat

Buka terminal (Command Prompt atau PowerShell) di komputer mana saja yang ada Node.js, lalu jalankan perintah ini:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Jalankan perintah ini **6 kali** karena kita butuh 6 secret berbeda. Simpan hasilnya di notepad sementara.

Contoh hasil yang bagus (ini hanya contoh, jangan gunakan ini!):
```
a3f8b2c1d4e5f609123456789abcdef0123456789abcdef0123456789abcdef01
```

### Langkah 2 — Edit file Backend/.env

Buka file `D:\PROJECT\Selanga\Backend\.env` dengan teks editor.

**Sebelum (BERBAHAYA):**
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/selanga_db"
JWT_SECRET=localenv
JWT_EXPIRES=60

JWT_REFRESH_SECRET=refresh_secret_key
JWT_REFRESH_EXPIRES=7d

JWT_SECRET_SEKOLAH=localenv
JWT_EXPIRES_SEKOLAH=1d

JWT_REFRESH_SECRET_SEKOLAH=refresh_secret_key
JWT_REFRESH_EXPIRES_SEKOLAH=7d

JWT_SECRET_MOBILE=localenvmobile
JWT_EXPIRES_MOBILE=6000

JWT_REFRESH_SECRET_MOBILE=refresh_secret_key_mobile
JWT_REFRESH_EXPIRES_MOBILE=7d

SUMBER_URL="http://selanga.local:5173,http://sman9abdya.local:5173"

SWAGGER_USER=admin
SWAGGER_PASSWORD=selanga123

NODE_ENV=development
PORT=3000
```

**Sesudah (AMAN — ganti nilai `SECRET_xxx` dengan hasil dari Langkah 1):**
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/selanga_db"
JWT_SECRET=SECRET_01_HASIL_DARI_LANGKAH_1
JWT_EXPIRES=60

JWT_REFRESH_SECRET=SECRET_02_HASIL_DARI_LANGKAH_1
JWT_REFRESH_EXPIRES=7d

JWT_SECRET_SEKOLAH=SECRET_03_HASIL_DARI_LANGKAH_1
JWT_EXPIRES_SEKOLAH=1d

JWT_REFRESH_SECRET_SEKOLAH=SECRET_04_HASIL_DARI_LANGKAH_1
JWT_REFRESH_EXPIRES_SEKOLAH=7d

JWT_SECRET_MOBILE=SECRET_05_HASIL_DARI_LANGKAH_1
JWT_EXPIRES_MOBILE=6000

JWT_REFRESH_SECRET_MOBILE=SECRET_06_HASIL_DARI_LANGKAH_1
JWT_REFRESH_EXPIRES_MOBILE=7d

SUMBER_URL="http://selanga.local:5173,http://sman9abdya.local:5173"

SWAGGER_USER=admin
SWAGGER_PASSWORD=BUAT_PASSWORD_KUAT_MINIMAL_16_KARAKTER

NODE_ENV=development
PORT=3000
```

### Langkah 3 — Edit file docker-compose.yml

Buka file `D:\PROJECT\Selanga\docker-compose.yml`.

**Sebelum (BERBAHAYA):**
```yaml
environment:
  JWT_SECRET: localenv
  JWT_EXPIRES: 60
  JWT_REFRESH_SECRET: refresh_secret_key
  JWT_REFRESH_EXPIRES: 7d
  JWT_SECRET_SEKOLAH: localenv
  JWT_EXPIRES_SEKOLAH: 1d
  JWT_REFRESH_SECRET_SEKOLAH: refresh_secret_key
  JWT_REFRESH_EXPIRES_SEKOLAH: 7d
  JWT_SECRET_MOBILE: localenvmobile
  JWT_EXPIRES_MOBILE: 6000
  JWT_REFRESH_SECRET_MOBILE: refresh_secret_key_mobile
  JWT_REFRESH_EXPIRES_MOBILE: 7d
  SWAGGER_USER: admin
  SWAGGER_PASSWORD: selanga123
```

**Sesudah (AMAN — ambil nilai dari .env file yang sudah diedit):**
```yaml
environment:
  JWT_SECRET: ${JWT_SECRET}
  JWT_EXPIRES: ${JWT_EXPIRES}
  JWT_REFRESH_SECRET: ${JWT_REFRESH_SECRET}
  JWT_REFRESH_EXPIRES: ${JWT_REFRESH_EXPIRES}
  JWT_SECRET_SEKOLAH: ${JWT_SECRET_SEKOLAH}
  JWT_EXPIRES_SEKOLAH: ${JWT_EXPIRES_SEKOLAH}
  JWT_REFRESH_SECRET_SEKOLAH: ${JWT_REFRESH_SECRET_SEKOLAH}
  JWT_REFRESH_EXPIRES_SEKOLAH: ${JWT_REFRESH_EXPIRES_SEKOLAH}
  JWT_SECRET_MOBILE: ${JWT_SECRET_MOBILE}
  JWT_EXPIRES_MOBILE: ${JWT_EXPIRES_MOBILE}
  JWT_REFRESH_SECRET_MOBILE: ${JWT_REFRESH_SECRET_MOBILE}
  JWT_REFRESH_EXPIRES_MOBILE: ${JWT_REFRESH_EXPIRES_MOBILE}
  SWAGGER_USER: ${SWAGGER_USER}
  SWAGGER_PASSWORD: ${SWAGGER_PASSWORD}
```

Dengan cara ini, docker-compose akan membaca nilai dari file `.env` yang ada di folder yang sama.

### Langkah 4 — Pastikan .env tidak masuk ke Git

Buka file `D:\PROJECT\Selanga\Backend\.gitignore` dan pastikan ada baris ini:
```
.env
.env.*
!.env.example
```

Jika belum ada, tambahkan. Ini mencegah secret bocor ke repository GitHub.

### Langkah 5 — Restart server

```bash
# Hentikan server yang sedang berjalan (Ctrl+C di terminal server)
# Lalu jalankan ulang:
cd D:\PROJECT\Selanga\Backend
npm run start:dev
```

## Verifikasi Hasil

Cek apakah server bisa berjalan tanpa error. Buka browser dan coba login ke aplikasi. Jika bisa login, maka konfigurasi sudah benar.

## Best Practice / Pencegahan

1. Jangan pernah commit file `.env` ke Git
2. Buat file `.env.example` yang berisi nama variabel tapi tanpa nilai asli, sebagai panduan untuk developer baru
3. Di production server, set environment variable langsung di server, bukan via file `.env`

---

---

# 🔴 ISSUE SEK-04 — Cookie Token Tidak Aman (secure: false)

## Deskripsi Singkat
Cookie yang menyimpan token login di-set dengan `secure: false`, artinya token bisa dikirim melalui koneksi HTTP biasa (tidak terenkripsi).

## Dampak Masalah
- Di production dengan HTTPS, jika ada request yang tidak sengaja lewat HTTP, token bisa dibaca oleh penyerang
- Man-in-the-Middle attack: penyerang di jaringan yang sama (misal WiFi café) bisa mencuri token

## Root Cause (Penyebab)
Developer hardcode `secure: false` di controller auth agar mudah di-test di local (yang memang HTTP), tapi lupa mengubahnya berdasarkan environment.

## Solusi Step-by-Step

### Langkah 1 — Buka file auth controller

Buka file: `D:\PROJECT\Selanga\Backend\src\sekolah\auth\auth.controller.ts`

### Langkah 2 — Temukan dan edit kode cookie

**Sebelum (di baris 37-51):**
```typescript
res.cookie('token-sekolah', result.access_token, {
  httpOnly: true,
  secure: false,      // ← INI YANG BERMASALAH
  sameSite: 'lax',
  domain: uri,
  path: '/',
});

res.cookie('token-sekolah-refresh', result.refresh_token, {
  httpOnly: true,
  secure: false,      // ← INI JUGA BERMASALAH
  sameSite: 'lax',
  domain: uri,
  path: '/',
});
```

**Sesudah:**
```typescript
// Tambahkan baris ini di atas fungsi login, sebelum res.cookie
const isProduction = process.env.NODE_ENV === 'production';

res.cookie('token-sekolah', result.access_token, {
  httpOnly: true,
  secure: isProduction,           // ← true di production, false di development
  sameSite: isProduction ? 'strict' : 'lax',
  domain: uri,
  path: '/',
  maxAge: 24 * 60 * 60 * 1000,  // ← Tambahan: cookie kedaluwarsa dalam 24 jam
});

res.cookie('token-sekolah-refresh', result.refresh_token, {
  httpOnly: true,
  secure: isProduction,           // ← true di production, false di development
  sameSite: isProduction ? 'strict' : 'lax',
  domain: uri,
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000, // ← Tambahan: refresh token 7 hari
});
```

### Langkah 3 — Lakukan hal yang sama untuk endpoint refresh

Di fungsi `refresh()` (sekitar baris 78-92 di file yang sama), lakukan perubahan yang identik:

**Sebelum:**
```typescript
res.cookie('token-sekolah', result.access_token, {
  httpOnly: true,
  secure: false,
  sameSite: 'lax',
  domain: result.url ? `.${result.url}` : undefined,
  path: '/',
});

res.cookie('token-sekolah-refresh', result.refresh_token, {
  httpOnly: true,
  secure: false,
  sameSite: 'lax',
  domain: result.url ? `.${result.url}` : undefined,
  path: '/',
});
```

**Sesudah:**
```typescript
const isProduction = process.env.NODE_ENV === 'production';

res.cookie('token-sekolah', result.access_token, {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? 'strict' : 'lax',
  domain: result.url ? `.${result.url}` : undefined,
  path: '/',
  maxAge: 24 * 60 * 60 * 1000,
});

res.cookie('token-sekolah-refresh', result.refresh_token, {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? 'strict' : 'lax',
  domain: result.url ? `.${result.url}` : undefined,
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
});
```

### Langkah 4 — Pastikan NODE_ENV sudah benar di .env

Di file `Backend/.env`, pastikan:
```env
NODE_ENV=development   # saat development lokal
```

Di server production, pastikan:
```env
NODE_ENV=production
```

## Verifikasi Hasil

1. Restart backend server
2. Buka DevTools browser (F12) → tab Application → Cookies
3. Setelah login, lihat cookie `token-sekolah`
4. Di development: kolom "Secure" akan kosong (normal)
5. Di production: kolom "Secure" akan tercentang ✓

## Best Practice / Pencegahan

- Selalu gunakan environment variable untuk kondisi yang berbeda antara development dan production
- Pastikan URL production selalu menggunakan HTTPS

---

---

# 🔴 ISSUE SEK-05 — CORS Gagal Tapi Tetap Mengizinkan Semua Origin

## Deskripsi Singkat
Ketika terjadi error saat pengecekan CORS (misalnya database tidak bisa diakses), sistem memilih "amankan" dengan cara mengizinkan semua request masuk, padahal seharusnya menolak.

## Dampak Masalah
- Jika database sedang down atau error, semua website bisa mengakses API tanpa batasan
- Ini disebut "fail-open" — bahaya karena ketika sistem bermasalah, keamanan justru mati

## Root Cause (Penyebab)
Block `catch` di `main.ts` mengembalikan `callback(null, true)` yang artinya "izinkan" ketika terjadi error.

## Solusi Step-by-Step

### Langkah 1 — Buka file main.ts

Buka file: `D:\PROJECT\Selanga\Backend\src\main.ts`

### Langkah 2 — Temukan blok CORS (sekitar baris 58-78)

**Sebelum:**
```typescript
app.enableCors({
  origin: (origin, callback) => {
    try {
      if (!origin) return callback(null, true);
      const normalizedOrigin = origin.replace(/^https?:\/\//, '');
      if (corsService.isAllowed(normalizedOrigin)) {
        return callback(null, true);
      }

      return callback(new Error('Not allowed by CORS'), false);
    } catch {
      return callback(null, true);   // ← BERBAHAYA! Error = izinkan semua
    }
  },
  credentials: true,
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'Access-Control-Allow-Private-Network'
  ],
});
```

**Sesudah:**
```typescript
app.enableCors({
  origin: (origin, callback) => {
    try {
      if (!origin) return callback(null, true);
      const normalizedOrigin = origin.replace(/^https?:\/\//, '');
      if (corsService.isAllowed(normalizedOrigin)) {
        return callback(null, true);
      }

      return callback(new Error('Not allowed by CORS'), false);
    } catch (err) {
      // PERBAIKAN: Saat error, TOLAK request (fail-closed, bukan fail-open)
      console.error('[CORS] Error saat pengecekan origin, request ditolak:', err);
      return callback(new Error('CORS validation failed'), false);
    }
  },
  credentials: true,
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'Access-Control-Allow-Private-Network'
  ],
});
```

### Langkah 3 — Perpanjang interval refresh CORS

Masih di file `main.ts`, temukan bagian interval refresh CORS (sekitar baris 53-55):

**Sebelum:**
```typescript
// 🔁 auto refresh tiap 30 detik
setInterval(() => {
  corsService.loadOrigins();
}, 30000);
```

**Sesudah:**
```typescript
// Refresh setiap 5 menit — konfigurasi origin jarang berubah
setInterval(() => {
  corsService.loadOrigins();
}, 5 * 60 * 1000);
```

## Verifikasi Hasil

1. Restart backend
2. Matikan sementara koneksi database (atau hentikan service postgres)
3. Coba akses API dari browser di origin yang tidak terdaftar
4. Seharusnya mendapat error 403 atau "CORS error" di browser
5. Hidupkan kembali database

## Best Practice / Pencegahan

- Prinsip "fail-closed": ketika ada keraguan atau error, **tolak** request. Lebih baik request gagal daripada keamanan bobol.

---

---

# 🔴 ISSUE SEK-01 — JWT Secret Bisa Bernilai Null Saat Runtime

## Deskripsi Singkat
Kode menggunakan `as string` untuk memaksa TypeScript percaya bahwa JWT secret tidak null, padahal di database nilai itu bisa saja kosong. Akibatnya, token bisa di-sign dengan nilai yang tidak valid.

## Dampak Masalah
- Sekolah yang belum dikonfigurasi secret-nya bisa menyebabkan crash atau token tidak valid
- Casting `as string` membodohi TypeScript — bug ini tidak terdeteksi saat compile

## Root Cause (Penyebab)
Kolom `jwt_secret_sekolah` di database bersifat optional (nullable). Kode di `auth.service.ts` mengasumsikan nilainya selalu ada tanpa pengecekan.

## Solusi Step-by-Step

### Langkah 1 — Buka file auth service

Buka file: `D:\PROJECT\Selanga\Backend\src\sekolah\auth\auth.service.ts`

### Langkah 2 — Tambahkan validasi di fungsi login untuk role 'pegawai'

Temukan blok `if (dto.role == 'pegawai')` (sekitar baris 77-136).

**Sebelum (sekitar baris 90-124):**
```typescript
if (r && (await bcrypt.compare(dto.password, r.password))) {
  // ... destructuring ...
  
  const access_token = await this.jwtService.signAsync(payload, {
    secret: r.sekolah.jwt_secret_sekolah as string,           // ← BAHAYA: bisa null!
    expiresIn: r.sekolah.jwt_secret_expires_sekolah as any,   // ← BAHAYA: bisa null!
  });
  const refresh_token = await this.jwtService.signAsync(payload, {
    secret: r.sekolah.jwt_refresh_secret_sekolah as string,   // ← BAHAYA: bisa null!
    expiresIn: r.sekolah.jwt_refresh_secret_expires_sekolah as any,
  });
```

**Sesudah — tambahkan validasi sebelum signAsync:**
```typescript
if (r && (await bcrypt.compare(dto.password, r.password))) {
  // TAMBAHAN: Validasi secret JWT tidak boleh null atau kosong
  const jwtSecret = r.sekolah.jwt_secret_sekolah;
  const jwtRefreshSecret = r.sekolah.jwt_refresh_secret_sekolah;
  
  if (!jwtSecret || jwtSecret.trim().length < 16) {
    throw new InternalServerErrorException(
      'Konfigurasi JWT sekolah belum diatur. Hubungi administrator.'
    );
  }
  if (!jwtRefreshSecret || jwtRefreshSecret.trim().length < 16) {
    throw new InternalServerErrorException(
      'Konfigurasi JWT refresh sekolah belum diatur. Hubungi administrator.'
    );
  }

  // ... destructuring yang sudah ada ...

  const access_token = await this.jwtService.signAsync(payload, {
    secret: jwtSecret,                                          // ← Sudah aman
    expiresIn: r.sekolah.jwt_secret_expires_sekolah ?? '1d',  // ← Default '1d' jika null
  });
  const refresh_token = await this.jwtService.signAsync(payload, {
    secret: jwtRefreshSecret,                                                // ← Sudah aman
    expiresIn: r.sekolah.jwt_refresh_secret_expires_sekolah ?? '7d',        // ← Default '7d'
  });
```

### Langkah 3 — Lakukan hal yang sama untuk role 'admin'

Temukan blok `else if (dto.role == 'admin')` (sekitar baris 137-176) dan tambahkan validasi yang sama:

```typescript
// TAMBAHAN sebelum signAsync di blok admin
const adminJwtSecret = q.jwt_secret_sekolah;
const adminJwtRefreshSecret = q.jwt_refresh_secret_sekolah;

if (!adminJwtSecret || adminJwtSecret.trim().length < 16) {
  throw new InternalServerErrorException(
    'Konfigurasi JWT admin sekolah belum diatur.'
  );
}
if (!adminJwtRefreshSecret || adminJwtRefreshSecret.trim().length < 16) {
  throw new InternalServerErrorException(
    'Konfigurasi JWT refresh admin sekolah belum diatur.'
  );
}

const access_token = await this.jwtService.signAsync(payload, {
  secret: adminJwtSecret,
  expiresIn: q.jwt_secret_expires_sekolah ?? '1d',
});
const refresh_token = await this.jwtService.signAsync(payload, {
  secret: adminJwtRefreshSecret,
  expiresIn: q.jwt_refresh_secret_expires_sekolah ?? '7d',
});
```

### Langkah 4 — Tambahkan import yang diperlukan di bagian atas file

Pastikan ada import `InternalServerErrorException`:

```typescript
import {
  Injectable,
  InternalServerErrorException,  // ← Tambahkan ini jika belum ada
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
```

## Verifikasi Hasil

1. Restart backend
2. Coba login dengan akun sekolah yang `jwt_secret_sekolah`-nya null di database
3. Seharusnya mendapat error 500 dengan pesan yang jelas, bukan error aneh tanpa penjelasan
4. Coba login dengan akun yang sudah benar → harus berhasil

## Best Practice / Pencegahan

- Jangan pernah gunakan `as string` untuk meyakinkan TypeScript bahwa nilai nullable pasti ada
- Selalu validasi nilai dari database sebelum digunakan

---

---

# 🔴 ISSUE SEK-03 — Token Didekode Sebelum Diverifikasi

## Deskripsi Singkat
Sistem membaca isi token JWT tanpa memeriksa apakah token tersebut asli dan valid. Ini seperti membaca isi surat tanpa mengecek apakah stempelnya asli.

## Dampak Masalah
- Token palsu atau yang sudah kedaluwarsa bisa digunakan untuk mendapatkan data sekolah
- Instance `JwtService` dibuat ulang di setiap request — boros memori

## Root Cause (Penyebab)
`jwtService.decode()` di `jwt.strategy.ts` hanya membaca payload tanpa verifikasi signature. Langkah ini diperlukan untuk mendapatkan `uuid` sekolah (yang dibutuhkan untuk mencari secret), tapi harus ditangani dengan hati-hati.

## Solusi Step-by-Step

### Langkah 1 — Buka file JWT strategy

Buka file: `D:\PROJECT\Selanga\Backend\src\sekolah\common\strategies\jwt.strategy.ts`

### Langkah 2 — Tambahkan JwtService sebagai dependency injection

**Sebelum (di constructor):**
```typescript
constructor(
  private configService: ConfigService,
  private authService: AuthService,
  private prisma: PrismaService,
) {
  super({
    jwtFromRequest: ...
    secretOrKeyProvider: async (request, rawJwtToken, done) => {
      try {
        const jwtService = new JwtService();           // ← BURUK: dibuat ulang setiap request!
        const payload: any = jwtService.decode(rawJwtToken);
        
        if (!payload || !payload.uuid) {
          return done(new UnauthorizedException('Invalid token payload'), null);
        }
        
        const sekolah = await this.prisma.sekolah.findUnique({
          where: { uuid: payload.uuid },
        });
        
        if (!sekolah || !sekolah.jwt_secret_sekolah) {
          return done(
            new UnauthorizedException('Sekolah not found or secret is missing'),
            null,
          );
        }
        
        done(null, sekolah.jwt_secret_sekolah);
      } catch (err) {
        done(err, null);
      }
    },
  });
}
```

**Sesudah:**
```typescript
constructor(
  private configService: ConfigService,
  private authService: AuthService,
  private prisma: PrismaService,
  private jwtService: JwtService,   // ← TAMBAHKAN: inject JwtService dengan benar
) {
  super({
    jwtFromRequest: ...   // bagian ini tidak berubah
    secretOrKeyProvider: async (request, rawJwtToken, done) => {
      try {
        // PERBAIKAN: Gunakan jwtService yang di-inject, bukan instance baru
        const payload: any = this.jwtService.decode(rawJwtToken);

        // Validasi payload lebih ketat
        if (
          !payload ||
          typeof payload !== 'object' ||
          !payload.uuid ||
          typeof payload.uuid !== 'string'
        ) {
          return done(new UnauthorizedException('Token tidak valid'), null);
        }

        // PERBAIKAN: Select hanya field yang dibutuhkan (lebih efisien)
        const sekolah = await this.prisma.sekolah.findUnique({
          where: { uuid: payload.uuid },
          select: { jwt_secret_sekolah: true },   // ← Hanya ambil secret
        });

        if (!sekolah?.jwt_secret_sekolah) {
          return done(
            new UnauthorizedException('Sekolah tidak ditemukan atau secret belum dikonfigurasi'),
            null,
          );
        }

        done(null, sekolah.jwt_secret_sekolah);
      } catch (err) {
        // PERBAIKAN: Jangan expose error detail ke luar
        done(new UnauthorizedException('Autentikasi gagal'), null);
      }
    },
  });
}
```

### Langkah 3 — Tambahkan JwtService ke imports di module auth

Buka file: `D:\PROJECT\Selanga\Backend\src\sekolah\auth\auth.module.ts`

Pastikan `JwtService` tersedia:
```typescript
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [
    JwtModule.register({}),   // ← Pastikan ini ada
    // ... imports lain
  ],
  providers: [AuthService, JwtSekolahStrategy, ...],
})
export class AuthModule {}
```

## Verifikasi Hasil

1. Restart backend
2. Coba akses endpoint yang membutuhkan auth dengan token yang sudah kedaluwarsa
3. Seharusnya mendapat error 401, bukan sukses
4. Coba dengan token yang valid → harus berhasil

---

---

# 🔴 ISSUE PERF-07 — Upload File Memblokir Server (Blocking I/O)

## Deskripsi Singkat
Saat user mengupload foto, server Node.js berhenti total untuk menulis file ke disk. Selama itu, request dari user lain tidak bisa diproses.

## Dampak Masalah
- Saat upload berlangsung, semua user lain mengalami delay atau timeout
- Semakin besar file yang diupload, semakin lama server "beku"

## Root Cause (Penyebab)
Penggunaan `fs.writeFileSync()` yang bersifat synchronous (blocking) di `galeri.service.ts` dan `siswa.service.ts`.

## Solusi Step-by-Step

### Langkah 1 — Edit galeri.service.ts

Buka file: `D:\PROJECT\Selanga\Backend\src\sekolah\galeri\galeri.service.ts`

Temukan fungsi `processAndSaveImage` (sekitar baris 41-54):

**Sebelum:**
```typescript
private async processAndSaveImage(
  file: Express.Multer.File,
  sekolah_id: number,
): Promise<{ filename: string; size: number }> {
  const dirPath = this.getSekolahGalleryPath(sekolah_id);
  const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
  const ext = path.extname(file.originalname);
  const filename = `${uniqueSuffix}${ext}`;
  const filePath = path.join(dirPath, filename);

  fs.writeFileSync(filePath, file.buffer);   // ← INI YANG MEMBLOKIR!

  return { filename, size: file.size };
}
```

**Sesudah:**
```typescript
private async processAndSaveImage(
  file: Express.Multer.File,
  sekolah_id: number,
): Promise<{ filename: string; size: number }> {
  const dirPath = this.getSekolahGalleryPath(sekolah_id);
  const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
  
  // PERBAIKAN: Validasi ekstensi file untuk keamanan
  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
  const rawExt = path.extname(file.originalname).toLowerCase();
  const ext = allowedExtensions.includes(rawExt) ? rawExt : '.jpg';
  
  const filename = `${uniqueSuffix}${ext}`;
  const filePath = path.join(dirPath, filename);

  // PERBAIKAN: Ganti writeFileSync dengan writeFile (async, tidak blocking)
  await fs.promises.writeFile(filePath, file.buffer);

  return { filename, size: file.size };
}
```

### Langkah 2 — Edit siswa.service.ts

Buka file: `D:\PROJECT\Selanga\Backend\src\sekolah\siswa\siswa.service.ts`

Temukan fungsi `processAndSaveImage` (sekitar baris 45-58):

**Sebelum:**
```typescript
private async processAndSaveImage(
  file: Express.Multer.File,
  sekolah_id: number,
): Promise<{ filename: string }> {
  const dirPath = this.getSekolahSiswaPath(sekolah_id);
  const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
  const ext = path.extname(file.originalname);
  const filename = `${uniqueSuffix}${ext}`;
  const filePath = path.join(dirPath, filename);

  fs.writeFileSync(filePath, file.buffer);   // ← INI YANG MEMBLOKIR!

  return { filename };
}
```

**Sesudah:**
```typescript
private async processAndSaveImage(
  file: Express.Multer.File,
  sekolah_id: number,
): Promise<{ filename: string }> {
  const dirPath = this.getSekolahSiswaPath(sekolah_id);
  const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
  
  // PERBAIKAN: Validasi ekstensi
  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
  const rawExt = path.extname(file.originalname).toLowerCase();
  const ext = allowedExtensions.includes(rawExt) ? rawExt : '.jpg';
  
  const filename = `${uniqueSuffix}${ext}`;
  const filePath = path.join(dirPath, filename);

  // PERBAIKAN: Async, tidak blocking
  await fs.promises.writeFile(filePath, file.buffer);

  return { filename };
}
```

## Verifikasi Hasil

1. Restart backend
2. Upload foto siswa atau foto galeri
3. Selama upload berlangsung, buka tab browser baru dan coba akses halaman lain di aplikasi
4. Halaman lain harus tetap bisa diakses tanpa delay

---

---

# 🔴 ISSUE PERF-01 — Query Database di Setiap Validasi Token

## Deskripsi Singkat
Setiap kali user membuat request (klik tombol, buka halaman), backend melakukan 1-2 query ke database hanya untuk memvalidasi token login. Ini sangat tidak efisien.

## Dampak Masalah
- Setiap request terautentikasi membutuhkan extra 2 database roundtrip
- Dengan 100 user aktif, ini berarti ratusan query ekstra per menit hanya untuk auth

## Root Cause (Penyebab)
`secretOrKeyProvider` di `jwt.strategy.ts` selalu query ke database untuk mendapatkan JWT secret sekolah, padahal data ini jarang berubah.

## Solusi Step-by-Step

### Langkah 1 — Buat CacheService sederhana

Buat file baru: `D:\PROJECT\Selanga\Backend\src\common\service\memory-cache.service.ts`

```typescript
import { Injectable } from '@nestjs/common';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

/**
 * Cache in-memory sederhana dengan TTL (Time To Live).
 * Data disimpan di memori server dan otomatis expired.
 */
@Injectable()
export class MemoryCacheService {
  private cache = new Map<string, CacheEntry<any>>();

  /**
   * Simpan data ke cache
   * @param key - Kunci unik untuk data
   * @param value - Data yang ingin disimpan
   * @param ttlMs - Berapa lama data tersimpan dalam milidetik (default: 5 menit)
   */
  set<T>(key: string, value: T, ttlMs: number = 5 * 60 * 1000): void {
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  /**
   * Ambil data dari cache
   * @returns Data jika masih valid, atau undefined jika sudah expired/tidak ada
   */
  get<T>(key: string): T | undefined {
    const entry = this.cache.get(key);
    if (!entry) return undefined;

    // Cek apakah data sudah kedaluwarsa
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key); // Bersihkan data lama
      return undefined;
    }

    return entry.value as T;
  }

  /**
   * Hapus data dari cache (misalnya saat sekolah update config)
   */
  delete(key: string): void {
    this.cache.delete(key);
  }
}
```

### Langkah 2 — Daftarkan MemoryCacheService ke AppModule

Buka file: `D:\PROJECT\Selanga\Backend\src\app.module.ts`

**Sebelum:**
```typescript
providers: [
  CorsService,
  { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
  AppService,
],
```

**Sesudah:**
```typescript
import { MemoryCacheService } from './common/service/memory-cache.service';

providers: [
  CorsService,
  MemoryCacheService,   // ← TAMBAHKAN INI
  { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
  AppService,
],
exports: [CorsService, MemoryCacheService],  // ← TAMBAHKAN exports jika belum ada
```

### Langkah 3 — Gunakan cache di JWT strategy

Buka file: `D:\PROJECT\Selanga\Backend\src\sekolah\common\strategies\jwt.strategy.ts`

**Tambahkan import:**
```typescript
import { MemoryCacheService } from 'src/common/service/memory-cache.service';
```

**Edit constructor:**
```typescript
constructor(
  private configService: ConfigService,
  private authService: AuthService,
  private prisma: PrismaService,
  private jwtService: JwtService,
  private cacheService: MemoryCacheService,   // ← TAMBAHKAN
) {
  super({
    // ...
    secretOrKeyProvider: async (request, rawJwtToken, done) => {
      try {
        const payload: any = this.jwtService.decode(rawJwtToken);

        if (!payload?.uuid || typeof payload.uuid !== 'string') {
          return done(new UnauthorizedException('Token tidak valid'), null);
        }

        // TAMBAHAN: Cek cache terlebih dahulu
        const cacheKey = `jwt_secret_${payload.uuid}`;
        const cachedSecret = this.cacheService.get<string>(cacheKey);
        
        if (cachedSecret) {
          // Data ada di cache, tidak perlu query DB
          return done(null, cachedSecret);
        }

        // Tidak ada di cache, query ke database
        const sekolah = await this.prisma.sekolah.findUnique({
          where: { uuid: payload.uuid },
          select: { jwt_secret_sekolah: true },
        });

        if (!sekolah?.jwt_secret_sekolah) {
          return done(new UnauthorizedException('Sekolah tidak ditemukan'), null);
        }

        // TAMBAHAN: Simpan ke cache selama 5 menit
        this.cacheService.set(cacheKey, sekolah.jwt_secret_sekolah, 5 * 60 * 1000);

        done(null, sekolah.jwt_secret_sekolah);
      } catch (err) {
        done(new UnauthorizedException('Autentikasi gagal'), null);
      }
    },
  });
}
```

## Verifikasi Hasil

1. Restart backend
2. Aktifkan logging query Prisma sementara (di `prisma.service.ts`, tambahkan `log: ['query']`)
3. Buka halaman dashboard dan amati log — seharusnya tidak ada query `SELECT jwt_secret_sekolah` berulang
4. Nonaktifkan kembali logging Prisma setelah selesai testing

---

---

# 🔴 ISSUE DB-01 — Penghapusan File Galeri Dilakukan Satu per Satu

## Deskripsi Singkat
Saat menghapus galeri dengan banyak foto, setiap foto dihapus dari disk secara berurutan (satu per satu). Jika galeri punya 20 foto, server harus selesai menghapus foto ke-1 dulu sebelum mulai menghapus foto ke-2.

## Dampak Masalah
- Menghapus galeri besar menjadi sangat lambat
- Penghapusan 20 foto yang masing-masing butuh 50ms = 1000ms = 1 detik hanya untuk hapus file

## Root Cause (Penyebab)
Penggunaan `for...of` loop dengan `await` di dalam loop menyebabkan operasi berjalan serial.

## Solusi Step-by-Step

### Langkah 1 — Buka galeri.service.ts

Buka file: `D:\PROJECT\Selanga\Backend\src\sekolah\galeri\galeri.service.ts`

### Langkah 2 — Edit fungsi remove (sekitar baris 294-315)

**Sebelum:**
```typescript
async remove(sekolah_id: number, rec: GaleriEntity): Promise<void> {
  try {
    const photos = await this.prisma.imagePhoto.findMany({
      where: { gallery_id: rec.id },
    });

    for (const photo of photos) {
      await this.deleteFile(photo.file_name, sekolah_id);  // ← Serial! Satu per satu
    }

    await this.prisma.imagePhoto.deleteMany({
      where: { gallery_id: rec.id },
    });

    await this.prisma.gallery.delete({
      where: { id: rec.id },
    });
  } catch (error) {
    console.error(error);
    throw new InternalServerErrorException('Gagal menghapus data galeri');
  }
}
```

**Sesudah:**
```typescript
async remove(sekolah_id: number, rec: GaleriEntity): Promise<void> {
  try {
    const photos = await this.prisma.imagePhoto.findMany({
      where: { gallery_id: rec.id },
    });

    // PERBAIKAN: Hapus semua file bersamaan (parallel), jauh lebih cepat
    await Promise.all(
      photos.map((photo) => this.deleteFile(photo.file_name, sekolah_id))
    );

    await this.prisma.imagePhoto.deleteMany({
      where: { gallery_id: rec.id },
    });

    await this.prisma.gallery.delete({
      where: { id: rec.id },
    });
  } catch (error) {
    // PERBAIKAN: Ganti console.error dengan logger yang proper
    console.error('[GaleriService] Gagal menghapus galeri:', error);
    throw new InternalServerErrorException('Gagal menghapus data galeri');
  }
}
```

### Langkah 3 — Lakukan hal yang sama di fungsi update (penghapusan foto yang diedit)

Temukan bagian di fungsi `update` yang menghapus foto (sekitar baris 237-245):

**Sebelum:**
```typescript
for (const photo of photosToDelete) {
  await this.deleteFile(photo.file_name, sekolah_id);  // ← Serial
}
```

**Sesudah:**
```typescript
// PERBAIKAN: Parallel
await Promise.all(
  photosToDelete.map((photo) => this.deleteFile(photo.file_name, sekolah_id))
);
```

## Verifikasi Hasil

1. Restart backend
2. Buat galeri dengan 10+ foto
3. Hapus galeri tersebut dan perhatikan waktu loading di browser DevTools (Network tab)
4. Waktu penghapusan seharusnya jauh lebih singkat dibanding sebelumnya

---

---

# 🔴 ISSUE DB-03 — Kolom sekolah_id Tidak Punya Index

## Deskripsi Singkat
Hampir semua query di aplikasi menyaring data berdasarkan `sekolah_id`, tapi kolom ini tidak memiliki index di banyak tabel penting. Tanpa index, database harus memeriksa setiap baris untuk menemukan data yang tepat.

## Dampak Masalah
- Query semakin lambat seiring bertambahnya data
- Dengan 10 sekolah dan 10.000 siswa, query `WHERE sekolah_id = 5` harus memeriksa 10.000 baris

## Root Cause (Penyebab)
Schema Prisma tidak mendefinisikan `@@index` pada kolom `sekolah_id` di model-model utama.

## Solusi Step-by-Step

### Langkah 1 — Buka schema Prisma

Buka file: `D:\PROJECT\Selanga\Backend\prisma\schema.prisma`

### Langkah 2 — Tambahkan index ke tabel yang belum punya

Cari setiap model berikut dan tambahkan `@@index([sekolah_id])` di bagian bawah model (sebelum tanda `}`):

**Model Siswa — tambahkan index:**
```prisma
model Siswa {
  id              Int             @id @default(autoincrement())
  sekolah_id      Int
  // ... field lain tidak berubah ...
  
  // TAMBAHKAN INI DI BAWAH RELASI:
  @@index([sekolah_id])
  @@index([sekolah_id, status])   // Index gabungan untuk query "siswa aktif per sekolah"
}
```

**Model Pegawai — tambahkan index:**
```prisma
model Pegawai {
  id         Int    @id @default(autoincrement())
  sekolah_id Int
  // ... field lain tidak berubah ...
  
  // TAMBAHKAN:
  @@index([sekolah_id])
  @@index([sekolah_id, status_aktif])   // Untuk query pegawai aktif
}
```

**Model Kelas — tambahkan index:**
```prisma
model Kelas {
  // ... field tidak berubah ...
  
  // TAMBAHKAN:
  @@index([sekolah_id])
}
```

**Model Subject — tambahkan index:**
```prisma
model Subject {
  // ... field tidak berubah ...
  
  // TAMBAHKAN:
  @@index([sekolah_id])
}
```

**Model Room — tambahkan index:**
```prisma
model Room {
  // ... field tidak berubah ...
  
  // TAMBAHKAN:
  @@index([sekolah_id])
}
```

**Model Parent — tambahkan index:**
```prisma
model Parent {
  // ... field tidak berubah ...
  
  // TAMBAHKAN:
  @@index([sekolah_id])
}
```

**Model JabatanSekolah — tambahkan index:**
```prisma
model JabatanSekolah {
  // ... field tidak berubah ...
  
  // TAMBAHKAN:
  @@index([sekolah_id])
}
```

**Model GroupSekolah — tambahkan index:**
```prisma
model GroupSekolah {
  // ... field tidak berubah ...
  
  // TAMBAHKAN:
  @@index([sekolah_id])
}
```

**Model UserSekolah — tambahkan index:**
```prisma
model UserSekolah {
  // ... field tidak berubah ...
  
  // TAMBAHKAN:
  @@index([sekolah_id])
  @@index([sekolah_id, pegawai_id])
}
```

**Model WorkTime — tambahkan index:**
```prisma
model WorkTime {
  // ... field tidak berubah ...
  
  // TAMBAHKAN (selain yang sudah ada):
  // @@unique sudah ada, tambahkan ini:
  @@index([sekolah_id])
}
```

### Langkah 3 — Generate dan jalankan migrasi

Buka terminal di folder Backend:

```bash
cd D:\PROJECT\Selanga\Backend

# Buat migration baru dengan nama yang deskriptif
npx prisma migrate dev --name add_sekolah_id_indexes

# Jika berhasil, akan ada file baru di prisma/migrations/
```

### Langkah 4 — Verifikasi migration berhasil

```bash
# Cek status migration
npx prisma migrate status
```

Output yang diharapkan:
```
All migrations have been applied.
```

## Verifikasi Hasil

1. Buka Prisma Studio untuk melihat database: `npx prisma studio`
2. Atau gunakan query langsung ke PostgreSQL untuk cek index:
```sql
SELECT indexname, tablename 
FROM pg_indexes 
WHERE tablename IN ('Siswa', 'Pegawai', 'Kelas')
ORDER BY tablename;
```

## Best Practice / Pencegahan

- Setiap model yang punya `sekolah_id` sebaiknya punya index untuk kolom tersebut
- Pertimbangkan index gabungan (`@@index([sekolah_id, field_lain])`) untuk query yang sering memfilter dua kolom sekaligus

---

---

# 🔴 ISSUE FE-01 — State UUID Hilang Saat Halaman Di-refresh

## Deskripsi Singkat
Saat user menekan F5 atau refresh halaman, semua data di Pinia store hilang. Akibatnya, router harus melakukan API call ulang untuk mengecek domain setiap kali halaman dimuat — inilah penyebab utama loading yang terasa lambat.

## Dampak Masalah
- Setiap refresh halaman membutuhkan extra API call ke backend
- Jika backend lambat merespons, halaman terasa loading lama

## Root Cause (Penyebab)
Pinia store tidak dikonfigurasi untuk menyimpan state ke `localStorage` atau `sessionStorage`. Begitu halaman di-refresh, state kembali ke nilai awal (uuid kosong), dan router guard mendeteksi "belum ada UUID" → trigger domain check ulang.

## Solusi Step-by-Step

### Langkah 1 — Install plugin persistedstate

Buka terminal di folder Frontend:

```bash
cd D:\PROJECT\Selanga\Frontend
npm install pinia-plugin-persistedstate
```

### Langkah 2 — Daftarkan plugin di main.ts

Buka file: `D:\PROJECT\Selanga\Frontend\src\main.ts`

**Sebelum:**
```typescript
import { createPinia } from 'pinia';
// ...
const app = createApp(App);
app.use(createPinia());
```

**Sesudah:**
```typescript
import { createPinia } from 'pinia';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';  // ← TAMBAHKAN

// ...

const pinia = createPinia();
pinia.use(piniaPluginPersistedstate);  // ← TAMBAHKAN

const app = createApp(App);
app.use(pinia);  // ← Gunakan variabel pinia yang sudah ada plugin-nya
```

### Langkah 3 — Aktifkan persistence di sekolahStore

Buka file: `D:\PROJECT\Selanga\Frontend\src\stores\sekolahStore.ts`

**Sebelum:**
```typescript
export const useSekolahStore = defineStore('sekolah', {
  state: () => ({
    uuid: '' as string,
    pageMeta: { ... },
    domainChecked: false,
  }),
  actions: { ... },
  getters: { ... },
});
```

**Sesudah:**
```typescript
export const useSekolahStore = defineStore('sekolah', {
  state: () => ({
    uuid: '' as string,
    pageMeta: { ... },
    domainChecked: false,
  }),
  actions: { ... },
  getters: { ... },
  
  // TAMBAHKAN INI:
  persist: {
    storage: sessionStorage,  // Gunakan sessionStorage (hilang saat tab ditutup)
    paths: ['uuid', 'domainChecked'],  // Hanya simpan field yang penting
  },
});
```

### Langkah 4 — Tambahkan TypeScript type untuk persist

Buka file: `D:\PROJECT\Selanga\Frontend\env.d.ts` atau buat file `d.ts` baru jika TypeScript complain.

Jika TypeScript error tentang `persist`, tambahkan ini di file `stores/sekolahStore.ts` bagian paling atas:

```typescript
/// <reference types="pinia-plugin-persistedstate" />
```

## Verifikasi Hasil

1. Restart frontend development server: `npm run dev`
2. Buka aplikasi di browser
3. Buka DevTools → Application → Session Storage
4. Pastikan ada entry `sekolah` dengan data uuid setelah halaman dimuat
5. Tekan F5 untuk refresh
6. Buka Network tab di DevTools — seharusnya tidak ada request ke `/site/check-domain`

---

---

# 🟡 ISSUE PERF-02 — Ratusan Icon Dimuat Sekaligus di main.ts

## Deskripsi Singkat
File `main.ts` mendaftarkan lebih dari 170 icon FontAwesome ke library global, termasuk ada yang duplikat (didaftarkan dua kali). Seluruh icon ini dimasukkan ke bundle JavaScript utama, memperbesarnya secara tidak perlu.

## Dampak Masalah
- Bundle JavaScript lebih besar = waktu download lebih lama
- Icon yang hanya dipakai di satu halaman ikut dimuat di semua halaman

## Root Cause (Penyebab)
Semua icon diimport di `main.ts` dan didaftarkan sekaligus ke `library.add()`, termasuk ada duplikasi yang tidak disengaja.

## Solusi Step-by-Step

### Langkah 1 — Hapus duplikasi di main.ts

Buka file: `D:\PROJECT\Selanga\Frontend\src\main.ts`

Temukan dan hapus baris-baris duplikat berikut dari pemanggilan `library.add(...)`:

Icon yang **terduplikat** (muncul lebih dari sekali):
```typescript
// Hapus SATU dari setiap duplikat ini:
faCoins,           // ada di baris ~369 (sudah ada di baris ~326)
faClock,           // ada di baris ~376 (sudah ada di baris ~309)
faCircleCheck,     // ada di baris ~397 (sudah ada di baris ~371)
faComments,        // ada di baris ~391 (sudah ada di baris ~374)
faEye,             // ada di baris ~380 (sudah ada di baris ~313)
faFileSignature,   // ada di baris ~401 (sudah ada di baris ~330)
faFileLines,       // ada di baris ~402 (sudah ada di baris ~338)
faClipboardList,   // ada di baris ~403 (sudah ada di baris ~289)
faChartArea,       // ada di baris ~404 (sudah ada di baris ~263)
faGlobe,           // ada di baris ~405 (sudah ada di baris ~257)
faRightFromBracket, // ada di baris ~406 (sudah ada di baris ~322)
faTriangleExclamation, // ada di baris ~407 (sudah ada di baris ~378)
faChevronDown,     // ada di baris ~422 (sudah ada di baris ~258)
faTableCellsLarge, // ada di baris ~389 (sudah ada di baris ~363)
faListCheck,       // ada di baris ~390 (sudah ada di baris ~333)
faUserPlus,        // ada di baris ~442 (sudah ada di baris ~349)
faHandHoldingDollar, // ada di baris ~449 (sudah ada di baris ~282)
faTableList,       // ada di baris ~447 (sudah ada di baris ~360)
faChalkboardUser,  // ada di baris ~437 (sudah ada di baris ~415)
faBuildingColumns, // ada di baris ~399 (sudah ada di baris ~337)
faEnvelope,        // ada di baris ~400 (sudah ada di baris ~299)
faCogs,            // ada di baris ~411 (sudah ada di baris ~263)
faMessage,         // ada di baris ~455 (sudah ada di baris ~347)
faWhatsapp,        // ada di baris ~452 (sudah ada di baris ~312)
faUserCheck,       // ada di baris ~456 (sudah ada di baris ~247)
faPaperPlane,      // ada di baris ~373 (sudah ada di baris ~260)
```

### Langkah 2 — Ganti import `@tabler/icons-vue` dari `import *` ke per-komponen

Buka file: `D:\PROJECT\Selanga\Frontend\src\views\sekolah\components\widgets\Content\ContentViews.vue`

**Sebelum:**
```typescript
import * as Icons from '@tabler/icons-vue';  // ← Impor SELURUH library!
// ...
const getIcon = (iconName: string) => {
  const pascalName = 'Icon' + iconName.split('-').map(...).join('');
  return (Icons as any)[pascalName] || Icons.IconQuestionMark;
};
```

**Sesudah:**
```typescript
// TIDAK perlu impor semua icon di sini.
// Buat fungsi dynamic import menggunakan defineAsyncComponent
// atau batasi icon yang bisa dipakai di tab dengan registry

// Jika tetap ingin dynamic, bisa gunakan:
const getIcon = async (iconName: string) => {
  const pascalName = 'Icon' + iconName
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
  
  try {
    const icons = await import('@tabler/icons-vue');
    return (icons as any)[pascalName] || (icons as any).IconQuestionMark;
  } catch {
    return null;
  }
};
```

> **Catatan:** Perubahan ini sedikit lebih kompleks dan mungkin perlu menyesuaikan template komponen. Minimal, langkah 1 (hapus duplikasi) sudah memberikan improvement yang signifikan.

## Verifikasi Hasil

```bash
cd D:\PROJECT\Selanga\Frontend
npm run build
```

Perhatikan output ukuran chunk. Setelah perbaikan, `vendor-icons` seharusnya lebih kecil dan tidak ada warning duplikasi.

---

---

# 🟡 ISSUE SEK-07 — Debug console.log Mencetak Data Sensitif

## Deskripsi Singkat
Ada banyak `console.log` yang tersebar di kode backend untuk keperluan debugging. Beberapa di antaranya mencetak data sensitif seperti objek sekolah (yang berisi hash password), daftar token, dll.

## Dampak Masalah
- Data sensitif muncul di log server yang mungkin bisa diakses orang lain
- Di production, console output masuk ke file log yang mungkin tidak terproteksi

## Solusi Step-by-Step

### Langkah 1 — Hapus console.log di auth.service.ts

Buka file: `D:\PROJECT\Selanga\Backend\src\sekolah\auth\auth.service.ts`

**Hapus seluruh block ini (sekitar baris 193-195):**
```typescript
// HAPUS SELURUHNYA:
console.log("**********Refresh 1");
console.log(sekolah);
console.log("**********Refresh 1");
```

### Langkah 2 — Hapus console.log di auth.controller.ts

Buka file: `D:\PROJECT\Selanga\Backend\src\sekolah\auth\auth.controller.ts`

**Hapus baris-baris ini:**
```typescript
// HAPUS:
console.log("-----Refresh --1");
console.log("-----Refresh --2");
console.log("-----Refresh --3");
```

### Langkah 3 — Hapus console.log di cors.service.ts

Buka file: `D:\PROJECT\Selanga\Backend\src\common\service\cors.service.ts`

**Hapus block ini (sekitar baris 33-35):**
```typescript
// HAPUS:
console.log(":::::::XXXXXXXXX::::::::");
console.log(origins);
console.log(":::::::XXXXXXXXX::::::::");
```

Ganti dengan logging yang proper jika ingin debug CORS:
```typescript
// Ganti dengan:
this.logger.debug(`CORS loaded origins: ${origins.join(', ')}`);
```

### Langkah 4 — Hapus console.log di jwt.strategy.ts

Buka file: `D:\PROJECT\Selanga\Backend\src\sekolah\common\strategies\jwt.strategy.ts`

**Hapus:**
```typescript
console.log('------1');
console.log('------2');
console.log('------3');
```

### Langkah 5 — Hapus console.log di sekolah.service.ts

Buka file: `D:\PROJECT\Selanga\Backend\src\sekolah\sekolah.service.ts`

**Hapus (sekitar baris 142-146):**
```typescript
// HAPUS:
console.log("------");
console.log(result);
console.log("------");
```

### Langkah 6 — Bersihkan console.log di presensi.service.ts

Buka file: `D:\PROJECT\Selanga\Backend\src\sekolah\presensi\presensi.service.ts`

**Hapus (sekitar baris 225-227):**
```typescript
// HAPUS:
console.log('Error deleting presensi:-------');
console.log(error);
console.log('Error deleting presensi:-------');
```

Ganti dengan logger yang sudah ada:
```typescript
// Ganti dengan (tambahkan private logger dulu jika belum ada):
// private readonly logger = new Logger(PresensiService.name);
this.logger.error('Gagal menghapus presensi', error.stack);
```

## Verifikasi Hasil

```bash
# Cari semua console.log yang tersisa di backend
cd D:\PROJECT\Selanga\Backend
grep -r "console.log" src/ --include="*.ts"
```

Idealnya tidak ada output, atau hanya ada di file yang memang tidak sensitif.

---

---

# 🟡 ISSUE PERF-05 — Vue DevTools Plugin Aktif di Production Build

## Deskripsi Singkat
Plugin `vite-plugin-vue-devtools` selalu aktif termasuk saat membuat build production. Plugin ini seharusnya hanya aktif saat development.

## Dampak Masalah
- Ukuran bundle lebih besar dari yang seharusnya
- Overhead tidak perlu saat production

## Solusi Step-by-Step

### Langkah 1 — Edit vite.config.ts

Buka file: `D:\PROJECT\Selanga\Frontend\vite.config.ts`

**Sebelum:**
```typescript
import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vueDevTools from 'vite-plugin-vue-devtools';
import prefetch from 'vite-plugin-prefetch';

export default defineConfig({
  plugins: [
    vue(), 
    vueJsx(), 
    vueDevTools(),                                                          // ← Selalu aktif!
    (typeof prefetch === 'function' ? prefetch : (prefetch as any).default)([])
  ],
  // ... konfigurasi lain tidak berubah
});
```

**Sesudah:**
```typescript
import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vueDevTools from 'vite-plugin-vue-devtools';
import prefetch from 'vite-plugin-prefetch';

export default defineConfig(({ mode }) => ({    // ← Ubah dari object ke function
  plugins: [
    vue(), 
    vueJsx(), 
    mode === 'development' && vueDevTools(),    // ← Hanya aktif saat development
    (typeof prefetch === 'function' ? prefetch : (prefetch as any).default)([])
  ].filter(Boolean),                           // ← filter(Boolean) menghapus nilai false
  
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('apexcharts')) return 'vendor-charts';
            if (id.includes('ckeditor')) return 'vendor-editor';
            if (id.includes('@fortawesome')) return 'vendor-icons';
            if (id.includes('primevue') || id.includes('@primeuix')) return 'vendor-primevue';
            if (id.includes('flowbite')) return 'vendor-flowbite';
            if (id.includes('jspdf') || id.includes('html2canvas') || id.includes('html2pdf')) return 'vendor-pdf';
            if (id.includes('moment') || id.includes('dayjs')) return 'vendor-date';
            if (id.includes('axios') || id.includes('pinia') || id.includes('vue-router')) return 'vendor-core';
          }
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@modules': fileURLToPath(new URL('./src/modules', import.meta.url)),
    },
  },
  optimizeDeps: {
    include: ['moment/locale/id'],
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    watch: {
      usePolling: true,
      interval: 1000,
      ignored: ['**/node_modules/**', '**/.git/**', '**/dist/**'],
    },
    allowedHosts: true,
  },
}));
```

## Verifikasi Hasil

```bash
# Build production dan cek tidak ada devtools di bundle
cd D:\PROJECT\Selanga\Frontend
npm run build
```

Perhatikan ukuran file di folder `dist/`. Tidak boleh ada file dengan nama yang mengandung `vue-devtools`.

---

---

# 🟡 ISSUE PERF-06 — moment.js Berat Digunakan di Semua Tempat

## Deskripsi Singkat
`moment.js` adalah library tanggal yang sudah deprecated (tidak aktif dikembangkan) dan ukurannya besar (~300KB). Ini digunakan di frontend (padahal `dayjs` sudah ada) dan di backend.

## Dampak Masalah
- Frontend bundle lebih besar karena dua library tanggal (`moment` dan `dayjs`)
- `moment.js` tidak mendukung tree-shaking dengan baik

## Solusi Step-by-Step (Frontend — Hapus moment, gunakan dayjs)

### Langkah 1 — Cek apakah ada file yang menggunakan moment di frontend

```bash
cd D:\PROJECT\Selanga\Frontend
grep -r "import moment" src/ --include="*.ts" --include="*.vue"
grep -r "from 'moment'" src/ --include="*.ts" --include="*.vue"
```

### Langkah 2 — Hapus moment dari package.json frontend

Jika ditemukan penggunaan moment di frontend, ganti dengan dayjs terlebih dahulu. Jika tidak ada penggunaan, langsung hapus:

```bash
cd D:\PROJECT\Selanga\Frontend
npm uninstall moment
```

### Solusi Step-by-Step (Backend — Ganti moment dengan date-fns)

### Langkah 3 — Install date-fns di backend

```bash
cd D:\PROJECT\Selanga\Backend
npm install date-fns
```

### Langkah 4 — Contoh penggantian di satu service (sebagai referensi)

Buka `D:\PROJECT\Selanga\Backend\src\sekolah\presensi\presensi.service.ts` sebagai contoh:

**Sebelum:**
```typescript
import moment from 'moment';
import 'moment/locale/id';
moment.locale('id');

// Penggunaan
check_in_time: presensi.check_in_time
  ? moment(presensi.check_in_time).format('DD MMMM YYYY HH:mm')
  : null,
```

**Sesudah:**
```typescript
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';

// Penggunaan
check_in_time: presensi.check_in_time
  ? format(presensi.check_in_time, 'dd MMMM yyyy HH:mm', { locale: localeId })
  : null,
```

> **Catatan:** Penggantian moment ke date-fns di seluruh backend membutuhkan waktu karena ada banyak file. Kerjakan secara bertahap, file per file.

---

---

# 🟡 ISSUE ARS-02 — Kode API Service Duplikat di Frontend

## Deskripsi Singkat
Ada 4 file service API di frontend (`api_sekolah.ts`, `api_pegawai.ts`, `api_administrator.ts`, `api_member.ts`) yang semuanya berisi kode axios interceptor yang hampir identik. Jika ada bug di logika interceptor, harus diperbaiki di 4 tempat sekaligus.

## Dampak Masalah
- Jika ada bug, harus diperbaiki di banyak tempat → risiko lupa satu
- Kode sulit di-maintain

## Solusi Step-by-Step

### Langkah 1 — Buat factory function untuk API service

Buat file baru: `D:\PROJECT\Selanga\Frontend\src\service\createApiService.ts`

```typescript
import axios, { type AxiosInstance } from 'axios';
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';

interface ApiServiceOptions {
  /** Fungsi yang mengembalikan URL endpoint refresh token */
  getRefreshUrl: (uuid: string) => string;
  /** Fungsi yang dipanggil saat refresh token gagal (opsional) */
  onRefreshFailed?: () => void;
  /** Apakah URL harus otomatis ditambah prefix /sekolah/{uuid} */
  autoPrefix?: boolean;
}

/**
 * Factory function untuk membuat instance Axios dengan interceptor standar.
 * 
 * Contoh penggunaan:
 * const api = createApiService({
 *   getRefreshUrl: (uuid) => `/sekolah/${uuid}/auth/refresh`,
 *   onRefreshFailed: () => window.location.href = '/login',
 * });
 */
export function createApiService(options: ApiServiceOptions): AxiosInstance {
  const api = axios.create({
    baseURL: API_URL,
    withCredentials: true,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // Interceptor request: tambah prefix UUID otomatis jika diperlukan
  if (options.autoPrefix !== false) {
    api.interceptors.request.use(
      (config) => {
        const sekolahStore = useSekolahStore();
        const uuid = sekolahStore.uuid;

        if (
          config.url &&
          !config.url.startsWith('/sekolah/') &&
          !config.url.startsWith('http') &&
          uuid
        ) {
          const separator = config.url.startsWith('/') ? '' : '/';
          config.url = `/sekolah/${uuid}${separator}${config.url}`;
        }

        return config;
      },
      (error) => Promise.reject(error),
    );
  }

  // Interceptor response: handle 401/403 dengan refresh token
  let isRefreshing = false;
  let failedQueue: Array<(success: boolean) => void> = [];

  api.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config;

      if (
        (error.response?.status === 401 || error.response?.status === 403) &&
        !originalRequest._retry
      ) {
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            failedQueue.push((success) => {
              if (success) resolve(api(originalRequest));
              else reject(error);
            });
          });
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          const sekolahStore = useSekolahStore();
          const refreshUrl = options.getRefreshUrl(sekolahStore.uuid);

          await axios.post(refreshUrl, {}, { withCredentials: true });

          failedQueue.forEach((cb) => cb(true));
          failedQueue = [];

          return api(originalRequest);
        } catch (refreshError) {
          failedQueue.forEach((cb) => cb(false));
          failedQueue = [];

          if (options.onRefreshFailed) {
            options.onRefreshFailed();
          }

          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      }

      return Promise.reject(error);
    },
  );

  return api;
}
```

### Langkah 2 — Ganti isi api_sekolah.ts menggunakan factory

**Sesudah:**
```typescript
// D:\PROJECT\Selanga\Frontend\src\service\api_sekolah.ts
import { createApiService } from './createApiService';
import { API_URL } from '@/config/config';

const api = createApiService({
  getRefreshUrl: (uuid) =>
    uuid
      ? `${API_URL}/sekolah/${uuid}/auth/refresh`
      : `${API_URL}/auth/refresh`,
  onRefreshFailed: () => {
    // Tidak redirect, biarkan komponen yang handle
    localStorage.removeItem('uuid');
  },
  autoPrefix: true,
});

export default api;
```

### Langkah 3 — Ganti isi api_pegawai.ts

```typescript
// D:\PROJECT\Selanga\Frontend\src\service\api_pegawai.ts
import { createApiService } from './createApiService';
import { API_URL } from '@/config/config';

const api = createApiService({
  getRefreshUrl: (uuid) => `${API_URL}/sekolah/${uuid}/pegawai/refresh`,
  onRefreshFailed: () => {
    window.location.href = '/login-pegawai';
  },
  autoPrefix: true,
});

export default api;
```

---

---

# 🟡 ISSUE BE-01 — Error Filter Tidak Menangkap Semua Jenis Error

## Deskripsi Singkat
`HttpExceptionFilter` hanya menangkap error yang berasal dari NestJS (`HttpException`). Error lain seperti koneksi database gagal, TypeError, dll akan menghasilkan respons yang tidak terformat dengan baik.

## Solusi Step-by-Step

### Langkah 1 — Edit HttpExceptionFilter

Buka file: `D:\PROJECT\Selanga\Backend\src\common\filters\http-exception.filter.ts`

**Sebelum (seluruh file):**
```typescript
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
} from '@nestjs/common';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();

    const status =
      exception instanceof HttpException ? exception.getStatus() : 500;

    const exceptionResponse =
      exception instanceof HttpException
        ? (exception.getResponse() as any)
        : {};

    response.status(status).json({
      message: exceptionResponse.message || 'Error',
      error: exceptionResponse.error || 'Error',
    });
  }
}
```

**Sesudah:**
```typescript
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

// PERBAIKAN: Tangkap SEMUA jenis error, bukan hanya HttpException
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Terjadi kesalahan internal pada server';
    let error = 'Internal Server Error';

    if (exception instanceof HttpException) {
      // Error dari NestJS (validasi, autentikasi, dll)
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse() as any;
      message = exceptionResponse.message || exception.message;
      error = exceptionResponse.error || 'Error';

    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      // Error dari Prisma (constraint violation, record not found, dll)
      status = HttpStatus.BAD_REQUEST;

      if (exception.code === 'P2002') {
        message = 'Data sudah ada. Tidak boleh duplikat.';
        error = 'Conflict';
        status = HttpStatus.CONFLICT;
      } else if (exception.code === 'P2025') {
        message = 'Data yang dimaksud tidak ditemukan.';
        error = 'Not Found';
        status = HttpStatus.NOT_FOUND;
      } else {
        message = 'Terjadi kesalahan pada database.';
        error = 'Database Error';
      }

      this.logger.error(`Prisma error [${exception.code}]: ${exception.message}`);

    } else if (exception instanceof Error) {
      // Error JavaScript biasa
      this.logger.error(`Unhandled error: ${exception.message}`, exception.stack);
      message = 'Terjadi kesalahan yang tidak terduga.';
    } else {
      this.logger.error('Unknown error type:', exception);
    }

    response.status(status).json({
      statusCode: status,
      message,
      error,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
```

## Verifikasi Hasil

1. Restart backend
2. Coba trigger Prisma unique constraint error (misalnya input data yang sudah ada)
3. Seharusnya mendapat respons 409 Conflict dengan pesan yang jelas, bukan 500

---

---

# 🟢 ISSUE BE-05 — Library Vue Ada di Package.json Backend

## Deskripsi Singkat
`@vueuse/head` (library untuk Vue.js) terdaftar sebagai dependency di `package.json` backend. Ini tidak seharusnya ada di backend.

## Solusi Step-by-Step

### Langkah 1 — Hapus dependency yang salah tempat

```bash
cd D:\PROJECT\Selanga\Backend
npm uninstall @vueuse/head
```

### Langkah 2 — Verifikasi

```bash
# Pastikan tidak ada lagi di package.json
grep "@vueuse/head" package.json
```

Jika tidak ada output, berarti berhasil.

---

---

# 🟢 ISSUE ARS-06 — Dependency Tidak Perlu di Frontend

## Deskripsi Singkat
`package.json` frontend memiliki tiga dependency yang tidak diperlukan: `add`, `or`, dan `yarn`.

## Solusi Step-by-Step

```bash
cd D:\PROJECT\Selanga\Frontend
npm uninstall add or yarn
```

## Verifikasi

```bash
# Pastikan sudah tidak ada
grep -E '"add"|"or"|"yarn"' package.json
```

---

---

# 🟢 ISSUE FE-04 — Judul Halaman Di-set Dua Kali di Router

## Deskripsi Singkat
`document.title` di-set di `beforeEach` DAN `afterEach` di router, menyebabkan judul berubah dua kali dengan format berbeda.

## Solusi Step-by-Step

### Langkah 1 — Buka router/index.ts

Buka file: `D:\PROJECT\Selanga\Frontend\src\router\index.ts`

### Langkah 2 — Hapus pengecekan di beforeEach

Temukan bagian `router.beforeEach` (sekitar baris 485-489 di `main.ts` atau di dalam router):

**Hapus atau ubah:**
```typescript
// HAPUS ini karena sudah ditangani di afterEach
router.beforeEach((to, from, next) => {
  const defaultTitle = 'Loading...';
  document.title = to.meta.title || defaultTitle;  // ← HAPUS BARIS INI
  next();
});
```

**Biarkan hanya di afterEach (dengan format yang lebih baik):**
```typescript
router.afterEach((to) => {
  // Set title dengan format konsisten: "Nama Halaman | Selanga"
  const defaultTitle = 'Selanga';
  document.title = to.meta.title
    ? `${to.meta.title as string} | ${defaultTitle}`
    : defaultTitle;
    
  // ... sisa kode afterEach tidak berubah
});
```

---

---

## 🏁 Checklist Akhir

Setelah semua perbaikan selesai, lakukan checklist ini:

### Backend
- [ ] Secret JWT di `.env` sudah diganti dengan nilai yang kuat (min 64 karakter)
- [ ] `docker-compose.yml` menggunakan `${VARIABLE}` bukan nilai hardcode
- [ ] `secure: false` sudah diganti dengan conditional berdasarkan `NODE_ENV`
- [ ] CORS catch block mengembalikan error (bukan `callback(null, true)`)
- [ ] Semua `console.log` sensitif sudah dihapus
- [ ] `fs.writeFileSync` sudah diganti dengan `fs.promises.writeFile`
- [ ] Index `sekolah_id` sudah ditambahkan ke tabel utama
- [ ] Migrasi database sudah dijalankan (`prisma migrate dev`)
- [ ] `@vueuse/head` sudah dihapus dari backend `package.json`

### Frontend
- [ ] `pinia-plugin-persistedstate` sudah diinstall dan dikonfigurasi
- [ ] `sekolahStore.ts` sudah punya `persist` configuration
- [ ] DevTools plugin hanya aktif di mode development (`vite.config.ts`)
- [ ] Duplikasi icon di `main.ts` sudah dihapus
- [ ] Dependency tidak perlu (`add`, `or`, `yarn`) sudah dihapus
- [ ] Judul halaman hanya di-set di `afterEach`

### Testing
- [ ] Login berhasil
- [ ] Refresh halaman tidak trigger domain check ulang
- [ ] Upload foto berhasil
- [ ] Hapus galeri berhasil
- [ ] Error saat login salah menampilkan pesan yang jelas

---

*Dokumentasi ini dibuat berdasarkan hasil code review otomatis oleh Antigravity AI — 20 Juni 2026*
