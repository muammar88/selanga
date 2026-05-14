# Implementasi Fitur Login Pegawai dan Dashboard Pegawai

Dokumen ini berisi panduan implementasi end-to-end terstruktur untuk mengembangkan fitur Login Pegawai dan Dashboard Pegawai. Dokumen dirancang berurutan agar mudah diikuti oleh developer atau AI Assistant.

---

## 1. Konsep Authentication (Perbedaan Alur Lama & Baru)

Sistem saat ini memiliki module `auth` yang ditujukan untuk admin dan pengguna aplikasi manajemen (memerlukan relasi ke `UserSekolah` dan `GroupSekolah`). Untuk fitur baru ini, kita membuat pintu masuk khusus (`auth_pegawai`) yang berlaku untuk **semua pegawai** di suatu sekolah.

| Komponen | Auth Lama (`src/sekolah/auth`) | Auth Baru (`src/sekolah/auth_pegawai`) |
| :--- | :--- | :--- |
| **Target Pengguna** | Admin, Staf Manajemen Sekolah | Semua Guru & Tenaga Kependidikan |
| **Tabel Utama** | `Pegawai` -> `UserSekolah` -> `Group` | `Pegawai` saja |
| **Syarat Login** | Harus terdaftar di `UserSekolah` | Terdaftar di `Pegawai` dengan `status_aktif` = Aktif |
| **Endpoint** | `/sekolah/:uuid/auth/login` | `/sekolah/:uuid/login_pegawai` |
| **Role di Token** | Berdasarkan `GroupSekolah.name` | Secara default di-set `'pegawai'` |

---

## 2. Spesifikasi Endpoint Login

*   **URL:** `POST http://localhost/sekolah/:uuid/login_pegawai`
*   **Request Body:**
    ```json
    {
      "username": "nip_atau_username",
      "password": "password123"
    }
    ```
*   **Response Success (200 OK):**
    ```json
    {
      "message": "Login berhasil",
      "data": {
        "access_token": "eyJhbG...",
        "pegawai": {
          "id": 1,
          "name": "Budi Santoso",
          "nip": "19800101...",
          "jabatan": "Guru"
        }
      }
    }
    ```
*   **Response Error (401/404):**
    *   `404 Not Found`: "Sekolah tidak ditemukan"
    *   `401 Unauthorized`: "Username atau password salah" atau "Akun tidak aktif"

---

## 3. Langkah Implementasi Backend (Tahap 1)

Buat module baru di `D:\PROJECT\Selanga\Backend\src\sekolah\auth_pegawai`.

### Langkah 3.1: Buat DTO
Buat file `dto/login-pegawai.dto.ts`:
*   Berisi class `LoginPegawaiDto` dengan property `username` (String, IsNotEmpty) dan `password` (String, IsNotEmpty).

### Langkah 3.2: Buat Service
Buat file `auth_pegawai.service.ts`:
1.  **Validasi Sekolah:** Cari `Sekolah` berdasarkan `uuid` (parameter dari URL). Jika tidak ada, lempar `NotFoundException`.
2.  **Cari Pegawai:** Cari di tabel `Pegawai` di mana `username` sama dengan input, dan `sekolah_id` sesuai dengan sekolah yang ditemukan.
3.  **Validasi Aktif:** Pastikan `status_aktif` pegawai adalah aktif.
4.  **Verifikasi Password:** Bandingkan password (menggunakan bcrypt/argon2 yang disesuaikan dengan skema enkripsi yang ada di sistem).
5.  **Generate JWT:** Buat payload `{ sub: pegawai.id, uuid: pegawai.uuid, sekolah_id: sekolah.id, role: 'pegawai' }` lalu generate `access_token` menggunakan `JwtService`.

### Langkah 3.3: Buat Controller
Buat file `auth_pegawai.controller.ts`:
*   Route `@Post(':uuid/login_pegawai')`.
*   Panggil metode login dari service.

### Langkah 3.4: Registrasi Module
Buat file `auth_pegawai.module.ts`:
*   Import `JwtModule` (sama seperti module auth utama).
*   Masukkan Controller dan Service.
*   Daftarkan `AuthPegawaiModule` ke `AppModule` atau `SekolahModule`.

---

## 4. Langkah Implementasi Frontend (Tahap 2)

### Langkah 4.1: Pembuatan Login Pegawai
*   **Target File:** `D:\PROJECT\Selanga\Frontend\src\themes\sma9abdya\LoginPegawai.vue`
*   **Aksi:**
    1. Ambil struktur HTML dari `D:\PROJECT\DESIGN\SELANGA\login-pegawai.html` lalu konversi menjadi struktur Vue `<template>`.
    2. Ganti aset statis CSS Tailwind menjadi syntax bawaan proyek (atau pastikan Tailwind utility class dapat berjalan).
    3. Hubungkan form input ke `v-model` (`form.username` dan `form.password`).
*   **Integrasi API:**
    1. Saat disubmit, lakukan `axios.post('/sekolah/' + route.params.uuid + '/login_pegawai', form)`.
    2. Simpan `access_token` ke dalam LocalStorage (contoh: `localStorage.setItem('pegawai_token', res.data.access_token)`) atau store Pinia.
    3. Tampilkan pesan sukses dengan `alertify` atau toast.
    4. Redirect user menggunakan `$router.push({ name: 'pegawai-dashboard', params: { uuid: route.params.uuid } })`.

### Langkah 4.2: Pemecahan Component Dashboard Pegawai
Berdasarkan `dashboard-pegawai.html`, kita perlu memecah elemen agar reusable. Buat folder baru: `D:\PROJECT\Selanga\Frontend\src\themes\sma9abdya\components\pegawai`.

Buat komponen berikut:
1.  **`PegawaiSidebar.vue`**
    *   **Fungsi:** Menu navigasi samping.
    *   **Komunikasi:** Emit event `logout` jika tombol keluar diklik.
2.  **`PegawaiHeader.vue`**
    *   **Fungsi:** Menampilkan nama pegawai, profil foto, dan tombol menu mobile.
    *   **Props:** `pegawaiName` (String), `avatar` (String).
3.  **`PegawaiStatCard.vue`**
    *   **Fungsi:** Menampilkan statistik rekap presensi.
    *   **Props:** `title` (String), `value` (Number/String), `icon` (String), `colorClass` (String).

### Langkah 4.3: Perakitan Dashboard Pegawai
*   **Target File:** `D:\PROJECT\Selanga\Frontend\src\themes\sma9abdya\Pegawai.vue`
*   **Aksi:**
    1. Import dan gunakan komponen di atas (`PegawaiSidebar`, `PegawaiHeader`, `PegawaiStatCard`).
    2. Salin area *Main Content* (Tabel Presensi / Jadwal Mengajar) dari HTML referensi ke dalam file ini.
    3. Pada lifecycle `onMounted`, periksa token otentikasi. Jika kosong, redirect kembali ke halaman Login Pegawai.
    4. Tambahkan fungsi *Logout* yang menghapus token dan me-redirect pengguna kembali ke login.

---

## 5. Middleware / Guard di Frontend

Di dalam file routing Vue (`router/index.ts` atau middleware terkait):
1.  Buat aturan untuk *route* dashboard pegawai (misal path `/sekolah/:uuid/pegawai`).
2.  Gunakan `beforeEnter` guard: periksa ketersediaan `pegawai_token` di storage. Jika tidak ada, belokkan navigasi ke halaman `LoginPegawai.vue`.

---

## 6. Daftar Kemungkinan Error & Solusi

| Gejala Error | Kemungkinan Penyebab | Solusi |
| :--- | :--- | :--- |
| **404 Not Found saat memanggil endpoint login** | Controller routing tidak terdeteksi atau UUID salah. | Pastikan `AuthPegawaiModule` sudah didaftarkan di module utama. Pastikan format endpoint URL persis sama: `/:uuid/login_pegawai`. |
| **401 Unauthorized terus menerus padahal password benar** | Metode enkripsi / hashing bcrypt pada `auth_pegawai` berbeda dengan waktu seeding data. | Gunakan fungsi pembanding (contoh: `bcrypt.compare`) persis seperti yang digunakan di `auth.service.ts` milik admin. |
| **Desain/CSS komponen hancur di Vue** | Terdapat `class` Tailwind bawaan desain yang bentrok dengan CSS root aplikasi. | Bersihkan tag pembungkus HTML `<body>` dan masukkan isi body langsung ke `<div class="pegawai-layout">`. Hindari konflik import CSS global. |
| **Redirect berulang (Infinite Loop) ke login** | Router Guard gagal mendeteksi key penyimpanan token. | Pastikan nama key `localStorage` (misal `pegawai_token`) sama persis antara aksi penyetoran (set) dan pemanggilan (get) di Router. |

---

## 7. Checklist Implementasi

- [ ] (Backend) Buat `AuthPegawaiModule`, Controller, Service, dan DTO.
- [ ] (Backend) Implementasikan logika verifikasi tabel `Pegawai` (tanpa cek `UserSekolah`).
- [ ] (Backend) Uji coba login melalui Postman.
- [ ] (Frontend) Implementasikan `LoginPegawai.vue` berdasarkan referensi `login-pegawai.html`.
- [ ] (Frontend) Sambungkan form login ke API backend dan atur state JWT.
- [ ] (Frontend) Buat folder komponen `components/pegawai`.
- [ ] (Frontend) Ekstrak `PegawaiSidebar.vue`, `PegawaiHeader.vue`, `PegawaiStatCard.vue`.
- [ ] (Frontend) Rangkai komponen-komponen tersebut ke dalam `Pegawai.vue`.
- [ ] (Frontend) Tambahkan router guard agar rute ini terproteksi.
- [ ] Uji coba End-to-End login dan navigasi dashboard.
