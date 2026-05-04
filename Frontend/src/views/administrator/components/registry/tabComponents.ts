import { defineAsyncComponent } from 'vue';

export const tabComponents: Record<string, any> = {
  dashboard: defineAsyncComponent(() => import('@modules/Administrator/Dashboard/Dashboard.vue')),
  daftar_sekolah: defineAsyncComponent(
    () => import('@modules/Administrator/Daftar_sekolah/Daftar_sekolah.vue'),
  ),
  laporan_umum: defineAsyncComponent(
    () => import('@modules/Administrator/pages/LaporanUmum.vue'),
  ),
  notFound: defineAsyncComponent(() => import('@modules/Administrator/NotFound.vue')),
};
