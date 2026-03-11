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
