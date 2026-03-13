<script setup lang="ts">
import { ref, onMounted } from 'vue';
import AdministratorArea from './components/AdministratorArea.vue';
import type { Navigation } from '@/types/navigation';

// Service API
import { get_main_data } from '@/service/administrator';

// const navigation: Navigation = [];
const navigation = ref<Navigation>([]);
// const navigation: Navigation = [
//   {
//     id: 1,
//     name: 'Dashboard',
//     icon: 'dashboard',
//     path: 'dashboard',
//     tabs: [
//       { id: 1, name: 'Ringkasan', path: 'dashboard', icon: 'chart-bar' },
//       { id: 2, name: 'Statistik Sekolah', path: 'statistik_sekolah', icon: 'chart-pie' },
//     ],
//     submenus: [],
//   },
//   {
//     id: 2,
//     name: 'Manajemen Sekolah',
//     icon: 'building-columns',
//     path: '#',
//     tabs: [],
//     submenus: [
//       {
//         id: 10,
//         name: 'Sekolah',
//         icon: 'building',
//         path: 'sekolah',
//         tabs: [{ id: 100, name: 'Daftar Sekolah', path: 'daftar_sekolah', icon: 'building' }],
//       },
//     ],
//   },
//   {
//     id: 2,
//     name: 'Manajemen Keuangan',
//     icon: 'money-bill-wave',
//     path: '#',
//     tabs: [],
//     submenus: [
//       {
//         id: 10,
//         name: 'Pembayaran',
//         icon: 'building',
//         path: 'sekolah',
//         tabs: [
//           {
//             id: 100,
//             name: 'Riwayat Pembayaran Langganan',
//             path: 'riwayat_pembayaran_langganan',
//             icon: 'money-bill',
//           },
//         ],
//       },
//     ],
//   },
//   {
//     id: 6,
//     name: 'Pengaturan',
//     icon: 'cogs',
//     path: '#',
//     tabs: [],
//     submenus: [
//       {
//         id: 19,
//         name: 'Sistem',
//         icon: 'computer-desktop',
//         path: 'pengaturan_sistem',
//         tabs: [
//           { id: 190, name: 'Pengguna', path: 'pengguna', icon: 'users' },
//           { id: 191, name: 'Role & Permission', path: 'role_permission', icon: 'shield' },
//         ],
//       },
//       {
//         id: 20,
//         name: 'Konfigurasi',
//         icon: 'wrench-screwdriver',
//         path: 'konfigurasi',
//         tabs: [
//           { id: 200, name: 'Tahun Ajaran', path: 'tahun_ajaran', icon: 'calendar' },
//           { id: 201, name: 'Backup & Restore', path: 'backup_restore', icon: 'cloud-arrow-up' },
//         ],
//       },
//     ],
//   },
// ];

async function fetchData() {
  // isTableLoading.value = true;
  try {
    const response = await get_main_data();
    navigation.value = response.data;
    //
    // .map((menu: any) => ({
    //   ...menu,
    //   submenus: menu.subMenusAdmin, // rename
    // }));

    console.log('response');
    console.log(navigation.value);
    console.log('response');
    // const response = await get_bank({
    //   search: search.value,
    //   perpage: perPage.value,
    //   pageNumber: currentPage.value,
    // })
    // datas.value = response.data;
    // totalRow.value = response.total;
    // console.log(datas.value);
  } catch (error) {
    // displayNotification('Gagal mengambil data bank', 'error');
  } finally {
    // isTableLoading.value = false;
  }
}

onMounted(async () => {
  await fetchData();
});
</script>

<template>
  <AdministratorArea :navigation="navigation" />
</template>
