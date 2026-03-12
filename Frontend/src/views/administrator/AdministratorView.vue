<script setup lang="ts">
import AdministratorArea from './components/AdministratorArea.vue';
import type { Navigation } from '@/types/navigation';

const navigation: Navigation = [
  {
    id: 1,
    name: 'Dashboard',
    icon: 'chart-bar',
    path: 'dashboard',
    tabs: [
      { id: 1, name: 'Ringkasan', path: 'dashboard', icon: 'chart-bar' },
      { id: 2, name: 'Statistik Sekolah', path: 'statistik_sekolah', icon: 'chart-pie' },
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
        name: 'Data Sekolah',
        icon: 'building',
        path: 'sekolah',
        tabs: [
          { id: 100, name: 'Daftar Sekolah', path: 'daftar_sekolah', icon: 'building' },
          { id: 101, name: 'Profil Sekolah', path: 'profil_sekolah', icon: 'information-circle' },
        ],
      },
      {
        id: 11,
        name: 'Tenaga Pendidik',
        icon: 'user-group',
        path: 'guru',
        tabs: [
          { id: 110, name: 'Daftar Guru', path: 'daftar_guru', icon: 'user-tie' },
          { id: 111, name: 'Daftar Staff', path: 'daftar_staff', icon: 'users' },
        ],
      },
      {
        id: 12,
        name: 'Peserta Didik',
        icon: 'academic-cap',
        path: 'siswa',
        tabs: [
          { id: 120, name: 'Daftar Siswa', path: 'daftar_siswa', icon: 'users' },
          {
            id: 121,
            name: 'Kelas & Jurusan',
            path: 'kelas_jurusan',
            icon: 'clipboard-document-list',
          },
        ],
      },
    ],
  },
  {
    id: 3,
    name: 'Akademik',
    icon: 'book-open',
    path: '#',
    tabs: [],
    submenus: [
      {
        id: 13,
        name: 'Kurikulum',
        icon: 'document-text',
        path: 'kurikulum',
        tabs: [
          { id: 130, name: 'Mata Pelajaran', path: 'mata_pelajaran', icon: 'document-text' },
          { id: 131, name: 'Jadwal Pelajaran', path: 'jadwal_pelajaran', icon: 'calendar-days' },
        ],
      },
      {
        id: 14,
        name: 'Penilaian',
        icon: 'clipboard-document-check',
        path: 'penilaian',
        tabs: [
          { id: 140, name: 'Nilai Siswa', path: 'nilai_siswa', icon: 'clipboard-document-check' },
          { id: 141, name: 'Raport', path: 'raport', icon: 'document-chart-bar' },
        ],
      },
    ],
  },
  {
    id: 4,
    name: 'Keuangan',
    icon: 'banknotes',
    path: '#',
    tabs: [],
    submenus: [
      {
        id: 15,
        name: 'Pembayaran',
        icon: 'credit-card',
        path: 'pembayaran',
        tabs: [
          { id: 150, name: 'SPP Siswa', path: 'spp_siswa', icon: 'banknotes' },
          { id: 151, name: 'Pembayaran Lain', path: 'pembayaran_lain', icon: 'receipt-refund' },
        ],
      },
      {
        id: 16,
        name: 'Keuangan Sekolah',
        icon: 'calculator',
        path: 'keuangan_sekolah',
        tabs: [
          { id: 160, name: 'Anggaran', path: 'anggaran', icon: 'calculator' },
          { id: 161, name: 'Laporan Keuangan', path: 'laporan_keuangan', icon: 'chart-bar' },
        ],
      },
    ],
  },
  {
    id: 5,
    name: 'Laporan',
    icon: 'document-chart-bar',
    path: '#',
    tabs: [],
    submenus: [
      {
        id: 17,
        name: 'Laporan Akademik',
        icon: 'academic-cap',
        path: 'laporan_akademik',
        tabs: [
          {
            id: 170,
            name: 'Laporan Nilai',
            path: 'laporan_nilai',
            icon: 'clipboard-document-check',
          },
          { id: 171, name: 'Laporan Absensi', path: 'laporan_absensi', icon: 'user-minus' },
        ],
      },
      {
        id: 18,
        name: 'Laporan Operasional',
        icon: 'building',
        path: 'laporan_operasional',
        tabs: [
          { id: 180, name: 'Laporan Sekolah', path: 'laporan_sekolah', icon: 'building' },
          { id: 181, name: 'Laporan Keuangan', path: 'laporan_keuangan', icon: 'banknotes' },
        ],
      },
    ],
  },
  {
    id: 6,
    name: 'Pengaturan',
    icon: 'cogs',
    path: '#',
    tabs: [],
    submenus: [
      {
        id: 19,
        name: 'Sistem',
        icon: 'computer-desktop',
        path: 'pengaturan_sistem',
        tabs: [
          { id: 190, name: 'Pengguna', path: 'pengguna', icon: 'users' },
          { id: 191, name: 'Role & Permission', path: 'role_permission', icon: 'shield-check' },
        ],
      },
      {
        id: 20,
        name: 'Konfigurasi',
        icon: 'wrench-screwdriver',
        path: 'konfigurasi',
        tabs: [
          { id: 200, name: 'Tahun Ajaran', path: 'tahun_ajaran', icon: 'calendar' },
          { id: 201, name: 'Backup & Restore', path: 'backup_restore', icon: 'cloud-arrow-up' },
        ],
      },
    ],
  },
];
</script>

<template>
  <AdministratorArea :navigation="navigation" />
</template>
