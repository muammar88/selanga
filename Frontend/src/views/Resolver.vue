<script setup lang="ts">
import { shallowRef, watchEffect, defineAsyncComponent } from 'vue';
import { useSekolahStore } from '@/stores/sekolahStore';
import { useRoute } from 'vue-router';

const Admin = defineAsyncComponent(() =>
  import('@/views/administrator/LandingView.vue')
);

const AdminLogin = defineAsyncComponent(() =>
  import('@/views/administrator/LoginView.vue')
);

const AdminDashboard = defineAsyncComponent(() =>
  import('@/views/administrator/DashboardView.vue')
);

const Sekolah = defineAsyncComponent(() =>
  import('@/views/sekolah/LandingView.vue')
);

const SekolahLogin = defineAsyncComponent(() =>
  import('@/views/sekolah/LoginView.vue')
);

const SekolahLoginPegawai = defineAsyncComponent(() =>
  import('@/views/sekolah/LoginPegawaiView.vue')
);

const SekolahDashboard = defineAsyncComponent(() =>
  import('@/views/sekolah/DashboardView.vue')
);

const SekolahPegawai = defineAsyncComponent(() =>
  import('@/views/sekolah/PegawaiView.vue')
);

const SekolahPPDB = defineAsyncComponent(() =>
  import('@/views/sekolah/PPDBView.vue')
);

const SekolahBerita = defineAsyncComponent(() =>
  import('@/views/sekolah/BeritaView.vue')
);

const SekolahPengumuman = defineAsyncComponent(() =>
  import('@/views/sekolah/PengumumanView.vue')
);

const SekolahDetailPengumuman = defineAsyncComponent(() =>
  import('@/views/sekolah/DetailPengumumanView.vue')
);

const SekolahPrestasi = defineAsyncComponent(() =>
  import('@/views/sekolah/PrestasiView.vue')
);

const SekolahAgenda = defineAsyncComponent(() =>
  import('@/views/sekolah/AgendaView.vue')
);

const SekolahEkstrakurikuler = defineAsyncComponent(() =>
  import('@/views/sekolah/EkstrakurikulerView.vue')
);

const SekolahGallery = defineAsyncComponent(() =>
  import('@/views/sekolah/GalleryView.vue')
);

const SekolahDetailGallery = defineAsyncComponent(() =>
  import('@/views/sekolah/DetailGalleryView.vue')
);

const SekolahVisiMisiTujuan = defineAsyncComponent(() =>
  import('@/views/sekolah/VisiMisiTujuanView.vue')
);

const SekolahProfil = defineAsyncComponent(() =>
  import('@/views/sekolah/ProfilView.vue')
);

const SekolahStrukturOrganisasi = defineAsyncComponent(() =>
  import('@/views/sekolah/StrukturOrganisasiView.vue')
);

const SekolahKontak = defineAsyncComponent(() =>
  import('@/views/sekolah/KontakView.vue')
);

const NotFound = defineAsyncComponent(() =>
  import('@/views/errors/NotFoundView.vue')
);

const currentComponent = shallowRef<any>(null);
const sekolahStore = useSekolahStore();
const route = useRoute();

watchEffect(() => {
  const uuid = sekolahStore.uuid;
  const layout = route.meta.layout;

  if (uuid) {
    if (layout === 'landing-page') {
      currentComponent.value = Sekolah;
    } else if (layout === 'login-page') {
      currentComponent.value = SekolahLogin;
    } else if (layout === 'dashboard-page') {
      currentComponent.value = SekolahDashboard;
    } else if (layout === 'login-pegawai-page') {
      currentComponent.value = SekolahLoginPegawai;
    } else if (layout === 'pegawai-page') {
      currentComponent.value = SekolahPegawai;
    } else if (layout === 'ppdb-page') {
      currentComponent.value = SekolahPPDB;
    } else if (layout === 'berita-page') {
      currentComponent.value = SekolahBerita;
    }  else if (layout === 'pengumuman-page') {
      currentComponent.value = SekolahPengumuman;
    } else if (layout === 'detail-pengumuman-page') {
      currentComponent.value = SekolahDetailPengumuman;
    } else if (layout === 'prestasi-page') {
      currentComponent.value = SekolahPrestasi;
    } else if (layout === 'agenda-page') {
      currentComponent.value = SekolahAgenda;
    } else if (layout === 'ekstrakurikuler-page') {
      currentComponent.value = SekolahEkstrakurikuler;
    } else if (layout === 'gallery-page') {
      currentComponent.value = SekolahGallery;
    } else if (layout === 'detail-gallery-page') {
      currentComponent.value = SekolahDetailGallery;
    } else if (layout === 'visi-misi-tujuan-page') {
      currentComponent.value = SekolahVisiMisiTujuan;
    } else if (layout === 'profil-sekolah-page') {
      currentComponent.value = SekolahProfil;
    } else if (layout === 'struktur-organisasi-page') {
      currentComponent.value = SekolahStrukturOrganisasi;
    } else if (layout === 'kontak-page') {
      currentComponent.value = SekolahKontak;
    } else {
      currentComponent.value = NotFound;
    }
  } else {
    if (layout === 'landing-page') {
      currentComponent.value = Admin;
    } else if (layout === 'login-page') {
      currentComponent.value = AdminLogin;
    } else if (layout === 'dashboard-page') {
      currentComponent.value = AdminDashboard;
    } else {
      currentComponent.value = NotFound;
    }
  }
});
</script>

<template>
  <component :is="currentComponent" v-if="currentComponent" />
</template>
