# Selanga Frontend Documentation

Dokumentasi ini berisi panduan untuk menggunakan komponen-komponen *Re-usable* (Bisa Dipakai Ulang) yang telah dibuat dalam sistem, agar mempermudah proses pembuatan antarmuka pengguna tanpa harus membuat komponen dari awal.

## Daftar Komponen
1. [BaseTable](#1-basetable)
2. [BaseButton](#2-basebutton) (Sebentar lagi)
3. [Pagination](#3-pagination) (Terintegrasi)

---

### 1. BaseTable
`BaseTable.vue` adalah komponen tabel mutakhir yang mendukung banyak fitur bawaan layaknya *DataTables*, tetapi sepenuhnya reaktif terhadap Vue 3 dan Tailwind CSS. Komponen ini memiliki elemen **Search Debounce**, **Skeleton Loading**, **Pagination**, dan otomatis mendukung *Custom Slot Rendering*.

**Lokasi File:** `@/components/Table/BaseTable.vue`

**Cara Import & Penggunaan Standar:**
```vue
<script setup lang="ts">
import { ref } from 'vue';
import BaseTable from '@/components/Table/BaseTable.vue';

const dataUser = ref([
  { id: 1, nama: 'Budi', email: 'budi@mail.com' },
  { id: 2, nama: 'Siti', email: 'siti@mail.com' }
]);

const tableColumns = [
  { key: 'nama', label: 'Nama Lengkap' },
  { key: 'email', label: 'Alamat Email' }
];

const isLoading = ref(false);

const hapusData = (barisData) => {
  console.log('Menghapus: ', barisData);
};
</script>

<template>
  <BaseTable
    :columns="tableColumns"
    :data="dataUser"
    :loading="isLoading"
    @delete="hapusData"
  />
</template>
```

**Props yang Tersedia:**
- `columns` (Array, *Wajib*): Definisi Header kolom. Format objek: `{ key: 'key_data', label: 'Label Header', cellClass?: 'text-center' }`.
- `data` (Array): Kumpulan Array Data yang akan dirender (misalnya diambil dari Backend/API).
- `loading` (Boolean): Jika `true`, memunculkan animasi garis beban (Skeleton Loading) bawaan.
- `rowKey` (String): Pengenal ID unik, defaultnya `'id'`.
- `showActions` (Boolean): Jika diisi `false`, seluruh kolom aksi "Aksi" pada tabel akan hilang. Default: `true`.
- `showAdd`, `showEdit`, `showDelete` (Boolean): Menampilkan/menyembunyikan tombol masing-masing bawaan tabel. Default: `true`.
- `addLabel` (String): Teks untuk tombol Tambah. Default `'Tambah Baru'`.
- `showSearch` (Boolean): Menampilkan kolom input *Search* bawaan di header tabel. Default: `true`.
- `showNumbering` (Boolean): Menampilkan kolom otomatis untuk nomor baris berdasar urutan/pagination. Default: `true`.
- `withPagination` (Boolean): Menampilkan footer `Pagination.vue` jika `true`. Default: `true`.
- `pagination` (Object): Objek props turunan dari referensi *Composable* `usePagination`. Terdiri atas: `currentPage`, `totalPages`, `pages`, `totalRow`, `perPage`.

**Events yang Tersedia (Emit):**
- `@search`: Tertrigger 500ms setelah user berhenti mengetik (Debounce search). Nilainya string kata kunci pencarian.
- `@add`: Tertrigger saat tombol "Tambah" (Header List) di-klik.
- `@edit(row)`: Tertrigger saat icon tombol kuning pensil baris tabel diklik, menerima object `row` data dari mana baris tersebut diklik.
- `@delete(row)`: Tertrigger saat icon merah tempat sampah baris diklik.
- `@page-change(page)`: Tertrigger pada saat terjadi klik tombol/nomor navigasi `Pagination`.


**Kustomisasi Ekstrim (Slots):**
Sangat mungkin kamu tidak ingin merender format data seluler biasa berupa teks. Kamu ingin sel dirender dalam bentuk Badge, Logo, Rating, dan lain sebagainya. Untuk melakukannya, panggil format slot `<template #cell-KUNCIKOLOM="{ value, row }">`.

Contoh jika punya struktur data kolom `{ key: 'status', label: 'Status User' }`:
```vue
<BaseTable :columns="tableColumns" :data="dataUser">
  <!-- Customize cell for the 'status' key -->
  <template #cell-status="{ value }">
    <span v-if="value === 'Aktif'" class="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs">Aktif</span>
    <span v-else class="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs">Non-Aktif</span>
  </template>
</BaseTable>
```
