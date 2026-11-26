# Selanga

Aplikasi **SAAS Manajemen Sekolah**

Selanga adalah aplikasi **Software as a Service (SAAS)** yang dirancang untuk membantu pengelolaan administrasi sekolah secara digital, terpusat, dan efisien.
Aplikasi ini memungkinkan pengelolaan data sekolah, guru, siswa, serta berbagai aktivitas administrasi lainnya dalam satu sistem terpadu.

---

## 🚀 Fitur Utama

- Dashboard administrasi
- Manajemen data sekolah
- Manajemen guru
- Manajemen siswa
- Sistem kehadiran guru dan siswa
- Rekap absensi
- Manajemen surat (surat tugas, surat cuti)
- Statistik sekolah
- Sistem tab dinamis pada dashboard
- Antarmuka modern dan responsif

---

## 🛠 Teknologi yang Digunakan

Aplikasi **Selanga** dibangun menggunakan teknologi berikut:

### Frontend

- Vue 3
- TypeScript
- Tailwind CSS
- Vite

### Backend

- NestJS
- TypeScript

### Database

- PostgreSQL

---

## 📂 Struktur Project

Contoh struktur project secara umum:

```
selanga/
│
├── frontend/
│   ├── src/
│   │   ├── modules
│   │   ├── components
│   │   ├── stores
│   │   └── views
│   │
│   └── vite.config.ts
│
├── backend/
│   ├── src/
│   │   ├── modules
│   │   ├── controllers
│   │   ├── services
│   │   └── entities
│   │
│   └── main.ts
│
└── README.md
```

---

## ⚙️ Instalasi

### 1. Clone Repository

```bash
git clone https://github.com/username/selanga.git
cd selanga
```

---

### 2. Install Dependencies

#### Frontend

```bash
cd frontend
npm install
```

#### Backend

```bash
cd backend
npm install
```

---

### 3. Konfigurasi Environment

Buat file `.env` pada backend untuk konfigurasi database.

Contoh:

```
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=password
DATABASE_NAME=selanga
```

---

### 4. Menjalankan Aplikasi

#### Jalankan Backend

```bash
npm run start:dev
```

#### Jalankan Frontend

```bash
npm run dev
```

---

## 🌐 Akses Aplikasi

Frontend

```
http://localhost:5173
```

Backend API

```
http://localhost:3000
```

---

## 🎯 Tujuan Pengembangan

Selanga dikembangkan untuk:

- Mendukung digitalisasi administrasi sekolah
- Mempermudah pengelolaan data akademik
- Menyediakan sistem manajemen sekolah berbasis web
- Mendukung pengelolaan multi sekolah dengan konsep SAAS

---

## 👨‍💻 Pengembang

Dikembangkan oleh tim **Selanga**.

## Deployment production

Push ke `master` membangun image backend dan frontend dengan tag SHA commit yang
sama. Backend diaktifkan sebelum frontend. Server harus menyediakan Docker Compose,
Python 3 dengan PyYAML, `flock`, dan mount writable existing untuk `/app/uploads`
serta `/app/private-uploads`. Deployment berhenti jika mount, koneksi database, atau
secret existing tidak cocok; jangan menghapus volume untuk mengatasi penolakan ini.

Sebelum migrasi, backend dihentikan sementara dan database serta kedua direktori
unggahan dicadangkan ke `.selanga-releases/backend-<SHA>/attempt.*` pada server
(akses root). Backup PostgreSQL diperiksa dengan `pg_restore -l`, arsip unggahan
diperiksa dengan `tar -t`. Pemeriksaan ini belum merupakan uji restore lengkap.
Setiap percobaan memakai direktori backup baru. Migrasi menggunakan `prisma migrate
deploy`; deployment tidak menjalankan reset database, seed data contoh, atau
penghapusan volume. Data unggahan lokal tidak dipakai menggantikan data server.
Seeder production hanya menyinkronkan menu, submenu, dan tab untuk sekolah serta
administrator melalui transaksi navigasi; tidak membuat data contoh atau akun.
Hak akses akun/grup existing tidak diubah; izin tab baru diberikan lewat pengaturan
role oleh administrator sesuai kebutuhan.
Migrasi file PPDB dan secret lama tidak dijalankan otomatis pada deployment ini.

Jika aktivasi backend gagal, image dan konfigurasi aplikasi sebelumnya dipulihkan.
Migrasi yang sudah berhasil tetap dipertahankan; rollback aplikasi tidak melakukan
restore database otomatis karena dapat menimpa data baru. Jangan menjalankan
restore ke database production tanpa pemeriksaan dan rencana pemulihan tersendiri.
Rollback frontend tersedia melalui `.selanga-releases/rollback-frontend.sh`.

Rilis ini mewajibkan koordinat lokasi pada absensi mobile. Distribusikan aplikasi
mobile terbaru kepada pegawai; versi lama yang belum mengirim lokasi akan ditolak.
Push Git tidak mendistribusikan aplikasi Android/iOS ke perangkat pengguna.
