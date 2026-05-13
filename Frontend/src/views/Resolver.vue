<!-- <script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useSekolahStore } from '@/stores/sekolahStore';
import { useRoute } from 'vue-router';

// import semua kemungkinan view
import Admin from '@/views/administrator/LandingView.vue';
import AdminLogin from '@/views/administrator/LoginView.vue';
import AdminDashboard from '@/views/administrator/DashboardView.vue';

import Sekolah from '@/views/sekolah/LandingView.vue';
import SekolahLogin from '@/views/sekolah/LoginView.vue';
import SekolahLoginPegawai from '@/views/sekolah/LoginPegawaiView.vue';
import SekolahDashboard from '@/views/sekolah/DashboardView.vue';
import SekolahPegawai from '@/views/sekolah/PegawaiView.vue';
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
    } else if (layout === 'login-pegawai-page') {
      currentComponent.value = SekolahLoginPegawai;
    } else if (layout === 'pegawai-page') {
      currentComponent.value = SekolahPegawai;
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
</script> -->

<script setup lang="ts">
import { ref, onMounted, defineAsyncComponent } from 'vue';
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

const NotFound = defineAsyncComponent(() =>
  import('@/views/errors/NotFoundView.vue')
);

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
    } else if (layout === 'login-pegawai-page') {
      currentComponent.value = SekolahLoginPegawai;
    } else if (layout === 'pegawai-page') {
      currentComponent.value = SekolahPegawai;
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
