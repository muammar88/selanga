<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import PegawaiSidebar from './components/Pegawai/PegawaiSidebar.vue';
import PegawaiHeader from './components/Pegawai/PegawaiHeader.vue';
import FullScreenLoader from '@/components/Loader/FullScreenLoader.vue';
import api from '@/service/api_pegawai';

// Import subcomponents from components/pegawai/content
import DashboardContent from './components/Pegawai/content/dashboard.vue';
import PresensiContent from './components/Pegawai/content/presensi.vue';
import JadwalContent from './components/Pegawai/content/jadwal.vue';
import PengumumanContent from './components/Pegawai/content/pengumuman.vue';

const router = useRouter();
const route = useRoute();
const isPageLoading = ref(true);
const pegawai = ref<any>(null);

onMounted(async () => {
  const storedPegawai = localStorage.getItem('pegawai_data');

  if (!storedPegawai) {
    router.push('/login-pegawai');
    return;
  }

  const stored = JSON.parse(storedPegawai);
  pegawai.value = stored;

  try {
    const response = await api.get('/pegawai/profil');
    pegawai.value = {
      ...stored,
      ...(response.data?.data ?? {}),
    };
  } catch (error) {
    console.error('Gagal memuat profil pegawai terbaru:', error);
  }

  setTimeout(() => {
    isPageLoading.value = false;
  }, 800);
});

const handleLogout = () => {
  localStorage.removeItem('pegawai_token');
  localStorage.removeItem('pegawai_data');
  router.push('/login-pegawai');
};

const isSidebarOpen = ref(false);

const toggleSidebar = () => {
  isSidebarOpen.value = !isSidebarOpen.value;
};

// Dynamically select component based on subPage parameter in route
const activeContentComponent = computed(() => {
  const subPage = route.params.subPage;
  if (!subPage) return DashboardContent;

  switch (subPage) {
    case 'presensi':
      return PresensiContent;
    case 'jadwal':
      return JadwalContent;
    case 'pengumuman':
      return PengumumanContent;
    default:
      return DashboardContent;
  }
});
</script>

<template>
  <FullScreenLoader :show="isPageLoading" />

  <div
    v-if="pegawai"
    class="sma-theme min-h-screen bg-[#f8faff] font-poppins relative flex overflow-x-hidden"
  >
    <!-- Sidebar -->
    <PegawaiSidebar :isOpen="isSidebarOpen" @close="isSidebarOpen = false" @logout="handleLogout" />

    <!-- Overlay backdrop for mobile -->
    <div
      v-if="isSidebarOpen"
      @click="isSidebarOpen = false"
      class="fixed inset-0 bg-black/40 z-40 lg:hidden transition-opacity duration-300"
    ></div>

    <!-- Main Content Wrapper -->
    <div class="flex-1 lg:pl-64 min-h-screen w-full transition-all duration-300 flex flex-col">
      <PegawaiHeader
        :pegawaiName="pegawai.name"
        :avatar="pegawai.photo"
        @toggle-sidebar="toggleSidebar"
      />

      <!-- Render the dynamic content component -->
      <main class="flex-1 relative">
        <transition name="page-fade" mode="out-in">
          <component
            :is="activeContentComponent"
            v-if="activeContentComponent"
            :pegawai="pegawai"
          />
        </transition>
      </main>
    </div>
  </div>
</template>

<style scoped>
.font-poppins {
  font-family: 'Satoshi', sans-serif;
}

::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: #e2e8f0;
  border-radius: 10px;
}

::-webkit-scrollbar-thumb:hover {
  background: #cbd5e1;
}

/* Page Transition Animation */
.page-fade-enter-active,
.page-fade-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.page-fade-enter-from {
  opacity: 0;
  transform: translateY(15px) scale(0.99);
}

.page-fade-leave-to {
  opacity: 0;
  transform: translateY(-15px) scale(0.99);
}
</style>
