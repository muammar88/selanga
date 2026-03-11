<script setup lang="ts">
import AdministratorArea from '@/modules/Administrator/AdministratorArea/AdministratorArea.vue';

const navigation = [
  {
    id: 1,
    name: 'Dashboard',
    icon: 'table-cells-large',
    path: 'dashboard',
    submenus: [],
  },
  {
    id: 2,
    name: 'Manajemen Sekolah',
    icon: 'building-columns',
    path: 'manajemen_sekolah',
    submenus: [
      {
        id: 10,
        name: 'Data Sekolah',
        icon: 'building',
        path: 'data_sekolah',
        tabs: [
          { id: 100, name: 'Semua', path: 'semua' },
          { id: 101, name: 'Aktif', path: 'aktif' },
          { id: 102, name: 'Nonaktif', path: 'nonaktif' },
        ],
      },
      {
        id: 11,
        name: 'Data Guru',
        icon: 'user-tie',
        path: 'data_guru',
        tabs: [
          { id: 110, name: 'Semua', path: 'semua' },
          { id: 111, name: 'PNS', path: 'pns' },
          { id: 112, name: 'Honorer', path: 'honorer' },
        ],
      },
      {
        id: 12,
        name: 'Data Siswa',
        icon: 'users',
        path: 'data_siswa',
        tabs: [
          { id: 120, name: 'Semua', path: 'semua' },
          { id: 121, name: 'Aktif', path: 'aktif' },
          { id: 122, name: 'Alumni', path: 'alumni' },
        ],
      },
    ],
  },
  {
    id: 3,
    name: 'Absensi',
    icon: 'clipboard-check',
    path: 'absensi',
    submenus: [
      {
        id: 20,
        name: 'Kehadiran Guru',
        icon: 'user-check',
        path: 'kehadiran_guru',
        tabs: [
          { id: 200, name: 'Hari Ini', path: 'hari_ini' },
          { id: 201, name: 'Mingguan', path: 'mingguan' },
          { id: 202, name: 'Bulanan', path: 'bulanan' },
        ],
      },
      {
        id: 21,
        name: 'Kehadiran Siswa',
        icon: 'clipboard-user',
        path: 'kehadiran_siswa',
        tabs: [
          { id: 210, name: 'Hari Ini', path: 'hari_ini' },
          { id: 211, name: 'Mingguan', path: 'mingguan' },
          { id: 212, name: 'Bulanan', path: 'bulanan' },
        ],
      },
    ],
  },
  {
    id: 4,
    name: 'Surat Menyurat',
    icon: 'envelope',
    path: 'surat_menyurat',
    submenus: [
      {
        id: 30,
        name: 'Surat Tugas',
        icon: 'file-signature',
        path: 'surat_tugas',
        tabs: [
          { id: 300, name: 'Semua', path: 'semua' },
          { id: 301, name: 'Aktif', path: 'aktif' },
          { id: 302, name: 'Arsip', path: 'arsip' },
        ],
      },
      {
        id: 31,
        name: 'Surat Cuti',
        icon: 'file-lines',
        path: 'surat_cuti',
        tabs: [
          { id: 310, name: 'Menunggu', path: 'menunggu' },
          { id: 311, name: 'Disetujui', path: 'disetujui' },
          { id: 312, name: 'Ditolak', path: 'ditolak' },
        ],
      },
    ],
  },
  {
    id: 5,
    name: 'Laporan',
    icon: 'chart-line',
    path: 'laporan',
    submenus: [
      { id: 40, name: 'Rekap Absensi', icon: 'clipboard-list', path: 'rekap_absensi' },
      { id: 41, name: 'Statistik Sekolah', icon: 'chart-area', path: 'statistik_sekolah' },
    ],
  },
  {
    id: 6,
    name: 'Pengaturan',
    icon: 'gear',
    path: 'pengaturan',
    submenus: [
      { id: 50, name: 'Profil', icon: 'user', path: 'profil' },
      { id: 51, name: 'Keamanan', icon: 'shield-halved', path: 'keamanan' },
      {
        id: 52,
        name: 'Domain & Server',
        icon: 'globe',
        path: 'domain_server',
        tabs: [
          { id: 520, name: 'Domain', path: 'domain' },
          { id: 521, name: 'Server', path: 'server' },
          { id: 522, name: 'Database', path: 'database' },
        ],
      },
    ],
  },
];
</script>

<template>
  <AdministratorArea :navigation="navigation" />
</template>
