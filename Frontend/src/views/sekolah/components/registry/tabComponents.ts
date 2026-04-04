import { defineAsyncComponent } from 'vue';

export const tabComponents: Record<string, any> = {
  dashboard: defineAsyncComponent(() => import('@modules/Sekolah/Dashboard/Dashboard.vue')),
  daftar_mata_pelajaran: defineAsyncComponent(() => import('@modules/Sekolah/MataPelajaran/MataPelajaran.vue')),
  // daftar_sekolah: defineAsyncComponent(
  //   () => import('@modules/Administrator/Daftar_Sekolah/Daftar_sekolah.vue'),
  // ),
  daftar_pegawai: defineAsyncComponent(
    () => import('@modules/Sekolah/Daftar_pegawai/Daftar_pegawai.vue'),
  ),
  daftar_ruangan: defineAsyncComponent(() => import('@modules/Sekolah/DaftarRuangan/DaftarRuangan.vue')),
  notFound: defineAsyncComponent(() => import('@modules/Sekolah/NotFound.vue')),
};
