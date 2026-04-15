import { defineAsyncComponent } from 'vue';

export const tabComponents: Record<string, any> = {
  dashboard: defineAsyncComponent(() => import('@modules/Administrator/Dashboard/Dashboard.vue')),
  daftar_sekolah: defineAsyncComponent(
    () => import('@modules/Administrator/Daftar_sekolahs/Daftar_sekolah.vue'),
  ),
  notFound: defineAsyncComponent(() => import('@modules/Administrator/NotFound.vue')),
};
