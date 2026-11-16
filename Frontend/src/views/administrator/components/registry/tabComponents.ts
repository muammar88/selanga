import type { Component } from 'vue';
import { defineAsyncComponent } from 'vue';

export const tabComponents: Record<string, Component> = {
  dashboard: defineAsyncComponent(() => import('@modules/Administrator/Dashboard/Dashboard.vue')),
  ringkasan: defineAsyncComponent(() => import('@modules/Administrator/Dashboard/Dashboard.vue')),
  daftar_sekolah: defineAsyncComponent(
    () => import('@modules/Administrator/Daftar_sekolah/Daftar_sekolah.vue'),
  ),
  pengguna: defineAsyncComponent(() => import('@modules/Administrator/pages/DaftarPengguna.vue')),
  laporan_umum: defineAsyncComponent(() => import('@modules/Administrator/pages/LaporanUmum.vue')),
  notFound: defineAsyncComponent(() => import('@modules/Administrator/NotFound.vue')),
};
