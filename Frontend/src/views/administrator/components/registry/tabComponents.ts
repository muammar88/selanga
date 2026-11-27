import type { Component } from 'vue';
import { defineAsyncComponent } from 'vue';

export const tabComponents: Record<string, Component> = {
  dashboard: defineAsyncComponent(() => import('@modules/Administrator/Dashboard/Dashboard.vue')),
  ringkasan: defineAsyncComponent(() => import('@modules/Administrator/Dashboard/Dashboard.vue')),
  daftar_sekolah: defineAsyncComponent(
    () => import('@modules/Administrator/Daftar_sekolah/Daftar_sekolah.vue'),
  ),
  riwayat_pembayaran_langganan: defineAsyncComponent(
    () =>
      import(
        '@modules/Administrator/RiwayatPembayaranLangganan/RiwayatPembayaranLangganan.vue'
      ),
  ),
  system_log_sekolah: defineAsyncComponent(
    () =>
      import(
        '@modules/Administrator/SistemLogPlatform/SystemLogSekolah.vue'
      ),
  ),
  system_log_administrator: defineAsyncComponent(
    () =>
      import(
        '@modules/Administrator/SistemLogPlatform/SystemLogAdministrator.vue'
      ),
  ),
  pengguna: defineAsyncComponent(() => import('@modules/Administrator/pages/DaftarPengguna.vue')),
  laporan_umum: defineAsyncComponent(() => import('@modules/Administrator/pages/LaporanUmum.vue')),
  notFound: defineAsyncComponent(() => import('@modules/Administrator/NotFound.vue')),
};
