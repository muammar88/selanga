<script setup lang="ts">
import AdministratorArea from './components/AdministratorArea.vue';
import type { Navigation } from '@/types/navigation';

const navigation: Navigation = [
  {
    id: 1,
    name: 'Dashboard',
    icon: 'table-cells-large',
    path: 'dashboard',
    tabs: [
      { id: 1, name: 'Dashboard', path: 'dashboard', icon: 'table-cells-large' },
      // { id: 2, name: 'Daftar Sekolah', path: 'daftar_sekolah', icon: 'building' },
    ],
    submenus: [],
  },
  {
    id: 2,
    name: 'Manajemen Sekolah',
    icon: 'building-columns',
    path: '#',
    tabs: [],
    submenus: [
      {
        id: 10,
        name: 'Daftar Sekolah',
        icon: 'building',
        path: 'daftar_sekolah',
        tabs: [{ id: 100, name: 'Daftar Sekolah', path: 'daftar_sekolah', icon: 'building' }],
      },
      {
        id: 11,
        name: 'Daftar Guru',
        icon: 'user-tie',
        path: 'daftar_guru',
        tabs: [{ id: 110, name: 'Daftar Guru', path: 'daftar_guru', icon: 'user-tie' }],
      },
      {
        id: 12,
        name: 'Daftar Siswa',
        icon: 'users',
        path: 'daftar_siswa',
        tabs: [{ id: 120, name: 'Daftar Siswa', path: 'daftar_siswa', icon: 'users' }],
      },
    ],
  },
];
</script>

<template>
  <AdministratorArea :navigation="navigation" />
</template>
