# Issue: Penambahan Fitur Loading (Splash Screen) pada Halaman Utama

## Deskripsi
Kita perlu menambahkan efek *loading* awal (biasa disebut *splash screen* atau *full-page loader*) saat pengguna pertama kali membuka halaman `Landing.vue`, `LoginSekolah.vue`, dan `PPDB.vue`. Hal ini bertujuan untuk memberikan pengalaman pengguna (UX) yang lebih baik dan transisi yang halus saat aset, font, atau komponen anak sedang dimuat oleh browser.

## Tujuan
- Membuat komponen loading yang dapat digunakan ulang (*reusable*).
- Mengimplementasikan komponen loading tersebut pada 3 file target yang diminta.
- Memastikan loading screen hilang secara otomatis setelah halaman selesai dimuat (menggunakan hook `onMounted` dengan sedikit jeda/delay).

---

## Tahapan Implementasi (Step-by-Step)

Untuk kamu (Junior Programmer / AI), silakan ikuti tahapan berikut secara berurutan:

### Langkah 1: Buat Komponen Reusable `FullScreenLoader.vue`
Agar tidak terjadi duplikasi kode desain loading, buatlah satu komponen khusus untuk loading.
- **Lokasi file**: Buat file baru (contoh: `D:\PROJECT\Selanga\Frontend\src\components\Loader\FullScreenLoader.vue`). *Pastikan folder `Loader` dibuat jika belum ada.*
- **Isi file**:
  - Gunakan tag `<template>` yang berisi div dengan properti CSS posisi `fixed`, `inset-0`, dan `z-[9999]` (atau z-index tertinggi) agar menutupi seluruh layar.
  - Beri *background* yang solid (misalnya putih atau abu-abu terang sesuai tema).
  - Tambahkan animasi spinner CSS sederhana (bisa menggunakan animasi *spin* bawaan Tailwind atau SVG spinner kustom) tepat di tengah layar.
  - Tambahkan transisi *fade* pada komponen ini agar saat hilang (unmount) terlihat halus.

### Langkah 2: Implementasi pada `Landing.vue`
**File Target**: `D:\PROJECT\Selanga\Frontend\src\themes\sma9abdya\Landing.vue`
1. **Import Komponen**: Import `FullScreenLoader` dan `ref` dari `vue`.
2. **State Management**: Buat variabel reaktif, misalnya `const isPageLoading = ref(true);`.
3. **Template**:
   - Letakkan `<FullScreenLoader v-if="isPageLoading" />` (atau menggunakan transisi Vue `<Transition>`) di dalam `<template>`.
4. **Lifecycle Hook**: Di dalam hook `onMounted` yang sudah ada di file tersebut, tambahkan blok `setTimeout` (sekitar 800ms - 1000ms) untuk mengubah `isPageLoading.value = false`.

### Langkah 3: Implementasi pada `LoginSekolah.vue`
**File Target**: `D:\PROJECT\Selanga\Frontend\src\themes\sma9abdya\LoginSekolah.vue`
1. **Import Komponen**: Import komponen `FullScreenLoader` (perhatikan file ini menggunakan `<script setup lang="ts">`).
2. **State Management**: Tambahkan `const isPageLoading = ref(true);`. *(Ingat, jangan tertukar dengan state `isSubmitting` yang sudah dipakai untuk tombol login).*
3. **Template**:
   - Tambahkan `<FullScreenLoader v-if="isPageLoading" />` di dalam `<template>`.
4. **Lifecycle Hook**: Import `onMounted` dari `vue` (jika belum ada), lalu tambahkan `onMounted(() => { ... })` dengan `setTimeout` untuk mengubah `isPageLoading.value = false`.

### Langkah 4: Implementasi pada `PPDB.vue`
**File Target**: `D:\PROJECT\Selanga\Frontend\src\themes\sma9abdya\PPDB.vue`
1. **Import Komponen**: Import `FullScreenLoader`.
2. **State Management**: Tambahkan `const isPageLoading = ref(true);`.
3. **Template**:
   - Tambahkan `<FullScreenLoader v-if="isPageLoading" />`.
4. **Lifecycle Hook**: Modifikasi `onMounted` yang sudah ada (saat ini hanya memuat *event listener* scroll) untuk juga menjalankan `setTimeout` yang mematikan state `isPageLoading`.

---

## Kriteria Penerimaan (Acceptance Criteria)
1. Saat melakukan refresh (*reload*) pada ketiga halaman tersebut, layar *loading* muncul terlebih dahulu menutupi konten halaman.
2. Setelah maksimal sekitar 1 detik (waktu yang cukup untuk merender komponen), layar *loading* menghilang dengan efek transisi yang halus (*fade-out*).
3. Halaman yang aslinya dapat diklik dan berfungsi normal setelah *loading* selesai.
4. Tidak boleh ada *error* baru yang muncul pada *browser console*.
5. Komponen *loader* bersifat *reusable* (terpusat pada 1 file) dan di-import di ketiga file tersebut, tidak di-*hardcode* satu per satu.
