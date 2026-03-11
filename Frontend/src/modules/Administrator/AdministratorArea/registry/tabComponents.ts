import { defineAsyncComponent } from 'vue';

export const tabComponents: Record<string, any> = {
  dashboard: defineAsyncComponent(() => import('../pages/Dashboard.vue')),
  data_sekolah: defineAsyncComponent(() => import('../pages/DataSekolah.vue')),
  data_guru: defineAsyncComponent(() => import('../pages/DataGuru.vue')),
  data_siswa: defineAsyncComponent(() => import('../pages/DataSiswa.vue')),
  kehadiran_guru: defineAsyncComponent(() => import('../pages/KehadiranGuru.vue')),
  kehadiran_siswa: defineAsyncComponent(() => import('../pages/KehadiranSiswa.vue')),
  surat_tugas: defineAsyncComponent(() => import('../pages/SuratTugas.vue')),
  surat_cuti: defineAsyncComponent(() => import('../pages/SuratCuti.vue')),
  rekap_absensi: defineAsyncComponent(() => import('../pages/RekapAbsensi.vue')),
  statistik_sekolah: defineAsyncComponent(() => import('../pages/StatistikSekolah.vue')),
  profil: defineAsyncComponent(() => import('../pages/Profil.vue')),
  keamanan: defineAsyncComponent(() => import('../pages/Keamanan.vue')),
  domain_server: defineAsyncComponent(() => import('../pages/DomainServer.vue')),
};
