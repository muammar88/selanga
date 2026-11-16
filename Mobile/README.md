# Selanga Mobile

Fondasi aplikasi Flutter white-label Selanga untuk pegawai sekolah. Satu
source code menghasilkan satu aplikasi yang terikat pada satu UUID sekolah per
build. Aplikasi saat ini hanya berisi splash, login pegawai, dan dashboard awal;
fitur domain ditambahkan sebagai issue terpisah.

## Prasyarat

- Flutter 3.47.1 atau versi stabil yang kompatibel.
- Dart 3.13.1 atau lebih baru sesuai constraint di `pubspec.yaml`.
- Android SDK untuk target Android.
- Xcode pada macOS untuk target iOS.

## Instalasi

```powershell
Set-Location Mobile
flutter pub get
```

## Konfigurasi build

Semua konfigurasi tenant diberikan saat compile melalui `--dart-define`:

| Nilai | Wajib pada release | Arti |
| --- | --- | --- |
| `APP_NAME` | Disarankan | Nama aplikasi, terpisah dari nama sekolah. |
| `API_URL` | Ya | Origin HTTP/HTTPS backend Selanga tanpa path, query, atau fragment. |
| `SCHOOL_UUID` | Ya | UUID sekolah yang dikunci ke build. |
| `PRIMARY_COLOR` | Tidak | Nilai integer warna Flutter, misalnya `0xFF0F2155`. |
| `SECONDARY_COLOR` | Tidak | Nilai integer warna Flutter, misalnya `0xFFFFFFFF`. |

Release tanpa `API_URL` atau `SCHOOL_UUID` berhenti pada layar konfigurasi dan
tidak memakai tenant default. Build debug dapat memakai
`http://10.0.2.2:3000` dan UUID dummy lokal
`00000000-0000-4000-8000-000000000001`; keduanya bukan konfigurasi produksi.

Contoh menjalankan debug:

```powershell
flutter run `
  --dart-define=APP_NAME="Selanga Sekolah Demo" `
  --dart-define=API_URL="http://10.0.2.2:3000" `
  --dart-define=SCHOOL_UUID="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
```

Contoh satu perintah build Android untuk satu tenant:

```powershell
flutter build apk --debug `
  --dart-define=APP_NAME="Selanga Sekolah Demo" `
  --dart-define=API_URL="https://api.example.test" `
  --dart-define=SCHOOL_UUID="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" `
  --dart-define=PRIMARY_COLOR=0xFF0F2155 `
  --dart-define=SECONDARY_COLOR=0xFFFFFFFF
```

Satu artefak hanya boleh dipakai untuk UUID sekolah yang diberikan saat build.
UUID tidak ditampilkan sebagai input pada login. Respons login atau refresh
dengan `school.uuid` berbeda ditolak dan sesi lokal dibersihkan.

## Kontrak autentikasi aktual

Semua request mobile berada di bawah `/mobile/{schoolUuid}`. Token dan expiry
memakai `snake_case`.

### Login

`POST /mobile/:schoolUuid/auth/login`

```json
{
  "username": "pegawai",
  "password": "password"
}
```

Respons sukses:

```json
{
  "message": "Login berhasil",
  "error": null,
  "data": {
    "user": {
      "id": 1,
      "uuid": "uuid-pegawai",
      "username": "pegawai",
      "name": "Nama Pegawai"
    },
    "school": {
      "id": 1,
      "uuid": "uuid-sekolah",
      "name": "Nama Sekolah",
      "logo": null,
      "primary_color": "#0f2155",
      "secondary_color": "#ffffff"
    },
    "access_token": "...",
    "refresh_token": "...",
    "access_token_expires_at": "2026-01-01T00:00:00.000Z"
  }
}
```

### Refresh

`POST /mobile/:schoolUuid/auth/refresh`

```json
{ "refresh_token": "..." }
```

Respons memberi pasangan access/refresh token baru dan expiry baru. Refresh
token lama langsung tidak berlaku setelah rotasi berhasil.

### Logout

`POST /mobile/:schoolUuid/auth/logout`

```text
Authorization: Bearer <access-token>
Content-Type: application/json
```

```json
{ "refresh_token": "..." }
```

Server mencabut refresh token. Mobile tetap membersihkan sesi dan konteks
tenant secara lokal jika server atau jaringan tidak tersedia.

## Keamanan sesi

- Access token, refresh token, expiry, identitas pengguna, dan metadata tenant
  disimpan sebagai satu record JSON pada secure storage perangkat.
- Setiap login mobile membuat baris `MobileSession` terpisah di backend. Baris
  tersebut menyimpan hash refresh token, `jti`, user, sekolah, expiry, dan
  waktu pencabutan; kolom `Pegawai.refresh_token` tetap hanya untuk sesi web.
- Access dan refresh token dari satu perangkat memakai `jti` sesi yang sama.
  Rotasi atau logout mengganti/mencabut `jti` tersebut sehingga access token
  perangkat itu juga langsung tidak diterima.
- Login pada perangkat lain tidak mengganti sesi yang sudah ada. Logout satu
  perangkat hanya mencabut `MobileSession` perangkat tersebut.
- Tidak ada fallback token ke `SharedPreferences`.
- Hasil refresh mengganti record sesi secara atomik pada level satu key.
- Beberapa request `401` berbagi satu proses refresh dan hanya melakukan satu
  retry. Login, refresh, dan logout tidak memicu refresh rekursif.
- Token, password, dan isi form tidak ditulis ke log aplikasi.
- Logo tenant hanya dimuat dari origin API atau URL HTTPS dengan host yang
  sama dan eksplisit berasal dari konfigurasi API.

## Test dan analisis

```powershell
flutter analyze
flutter test
```

Test backend mobile dijalankan dari folder `Backend`:

```powershell
npx jest src/mobile --runInBand
```

## Menambah tenant

1. Daftarkan sekolah pada backend dan dapatkan UUID aktifnya.
2. Siapkan origin API dan aset logo yang dapat diakses dari origin tersebut.
3. Jalankan satu build baru dengan `SCHOOL_UUID`, `API_URL`, nama, dan warna
   tenant tersebut.
4. Berikan artefak hanya kepada tenant yang sesuai.

Source code tidak perlu digandakan per sekolah.

## File yang tidak boleh masuk Git

- `.env` dan turunannya di backend.
- `key.properties`, `*.jks`, `*.keystore`, sertifikat signing iOS, dan profil
  provisioning.
- Konfigurasi Firebase nyata atau file secret lain.
- `.dart_tool/`, `build/`, artefak APK/AAB, serta file generated lokal.

Konfigurasi backend mobile mewajibkan `JWT_SECRET_MOBILE` dan
`JWT_REFRESH_SECRET_MOBILE` yang berbeda, masing-masing minimal 16 karakter.
Backend gagal startup bila konfigurasi wajib tersebut tidak valid.

Migration `20261116110000_add_mobile_sessions` membuat tabel `MobileSession`.
Migration tersebut harus diterapkan melalui proses deployment normal; issue ini
tidak menerapkannya ke database produksi.
