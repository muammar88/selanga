<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useSekolahStore } from '@/stores/sekolahStore';
import { useRoute } from 'vue-router';

// import semua kemungkinan view
import Admin from '@/views/administrator/LandingView.vue';
import AdminLogin from '@/views/administrator/LoginView.vue';
import AdminDashboard from '@/views/administrator/DashboardView.vue';

import Sekolah from '@/views/sekolah/LandingView.vue';
import SekolahLogin from '@/views/sekolah/LoginView.vue';
import SekolahLoginAbsensi from '@/views/sekolah/LoginAbsensiView.vue';
import SekolahDashboard from '@/views/sekolah/DashboardView.vue';
import SekolahAbsensi from '@/views/sekolah/AbsensiView.vue';
import SekolahPPDB from '@/views/sekolah/PPDBView.vue';

import NotFound from '@/views/errors/NotFoundView.vue';

const currentComponent = ref<any>(null);
const sekolahStore = useSekolahStore();
const route = useRoute();

onMounted(() => {
  const uuid = sekolahStore.uuid;

  const layout = route.meta.layout;

  if (uuid) {
    if (layout === 'landing-page') {
      currentComponent.value = Sekolah;
    } else if (layout === 'login-page') {
      currentComponent.value = SekolahLogin;
    } else if (layout === 'dashboard-page') {
      currentComponent.value = SekolahDashboard;
    } else if (layout === 'login-absensi-page') {
      currentComponent.value = SekolahLoginAbsensi;
    } else if (layout === 'absensi-page') {
      currentComponent.value = SekolahAbsensi;
    } else if (layout === 'ppdb-page') {
      currentComponent.value = SekolahPPDB;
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
