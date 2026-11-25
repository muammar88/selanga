# Konfigurasi Perangkat Lokal

`local-device.example.json` adalah template untuk HP fisik pada jaringan Wi-Fi
development yang sama dengan komputer server.

`local-device.json` adalah konfigurasi development final untuk pemeriksaan
issue 022:

- Origin: `http://192.168.1.3:3000`
- Sekolah: `SMAN 9 ABDYA`
- UUID: `550e8400-e29b-41d4-a716-446655440000`

Konfigurasi tersebut tidak menyimpan username, password, token, atau secret.

`PRIMARY_COLOR` dan `SECONDARY_COLOR` adalah integer ARGB warna Flutter.
Nilai bawaan jika tidak diberikan adalah `0xFF0D4F82` (biru) dan
`0xFFF07B1A` (oranye). Nilai ini menjadi satu-satunya sumber palet mobile;
warna sekolah dari respons backend atau sesi lama tidak menggantinya.
Perubahan palet memerlukan build APK baru.

Nilai `API_URL` saat template dibuat adalah `http://192.168.1.3:3000`, yaitu
alamat adapter Wi-Fi aktif dengan gateway LAN. IP ini dapat berubah setelah
reconnect atau perubahan DHCP. Periksa kembali dengan:

```powershell
Get-NetIPConfiguration |
  Where-Object { $_.IPv4DefaultGateway -ne $null } |
  Select-Object InterfaceAlias, IPv4Address, IPv4DefaultGateway
```

Jangan membangun aplikasi sebelum `SCHOOL_UUID` diganti dengan UUID sekolah
yang sudah diverifikasi pada database development aktif. UUID dari seed atau
contoh dokumentasi bukan bukti bahwa tenant tersebut ada pada database yang
sedang dipakai.

Salin template hanya setelah backend lokal aktif:

```powershell
Copy-Item config/local-device.example.json config/local-device.json
flutter build apk --debug --dart-define-from-file=config/local-device.json
```

Konfigurasi build berisi origin API tanpa path `/mobile`, query, fragment, atau
endpoint login. Android debug sudah mengizinkan HTTP cleartext; konfigurasi
release tidak dilonggarkan.

Akun development yang sudah diuji melalui endpoint Mobile pada database native
lokal adalah:

```text
username: budi1
password: budi123
```

Kredensial tersebut hanya boleh dipakai pada database development lokal dan
tidak boleh dibawa ke produksi atau dimasukkan ke aplikasi.
