# Panduan Logo Selanga

## Aset kanonis

- Logo sumber: `Frontend/src/assets/images/brand/selanga-logo.png`
- Fallback Mobile: `Mobile/assets/images/selanga_logo.png`
- Generator aset turunan: `Docs/Branding/generate-brand-assets.mjs`

`selanga-logo.png` adalah logo Selanga yang disetujui pengguna. Jangan membuat
ulang atau mengganti geometri logo dengan interpretasi baru. Seluruh favicon,
Android launcher icon, dan iOS AppIcon dihasilkan dari file ini.

Jalankan generator dari root repository:

```powershell
node Docs/Branding/generate-brand-assets.mjs
```

Script memakai `sharp` development yang sudah tersedia di Backend. Tidak ada
dependency runtime frontend atau Mobile yang ditambahkan.

## Bentuk

Logo mempertahankan karakter bunga/pinwheel, kelopak melengkung, warna biru,
cyan, gold, dan detail pixel sebagai bagian dari identitas resmi. Jangan
menghapus detail, melakukan tracing, atau menggambar ulang logo.

## Warna

- Deep navy: `#051E52`
- Royal blue: `#075BCB`
- Cyan: `#04AEEA`
- Gold: `#FFC928`
- Orange: `#F59E0B`

Gunakan file logo apa adanya. Jangan menerapkan invert, brightness, tint, atau
recolor arbitrer.

## Ukuran dan clear space

- Gunakan logo secara proporsional dengan `object-fit: contain` atau
  `BoxFit.contain`.
- Favicon dan launcher icon diberi safe area melalui generator.
- Jangan meregangkan, memotong, memutar, memberi shadow, atau menambahkan glow
  pada file logo.

## Lockup

Wordmark “Selanga” tetap berupa teks HTML/CSS atau widget Flutter, bukan teks
raster di dalam logo. Gunakan Satoshi untuk wordmark dan sublabel.

## Background

Logo transparan dapat digunakan pada background terang dan gelap. Favicon
memakai transparansi. Apple Touch Icon dan launcher icon memakai background
warm white agar seluruh warna terlihat dan AppIcon iOS tidak memiliki alpha.

## Logo platform dan tenant

Logo sekolah dari API atau upload pengguna selalu menjadi prioritas pada area
tenant. Logo Selanga hanya digunakan untuk identitas platform dan fallback saat
logo tenant tidak tersedia atau gagal dimuat.

## Launcher icon white-label

Launcher icon default menggunakan logo Selanga pada background warm white.
Tenant white-label dapat menggantinya pada pipeline build terpisah dengan aset
tenant yang sah. Application ID dan signing tidak berubah.
