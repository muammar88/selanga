<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useSekolahStore } from '@/stores/sekolahStore';
import { PengumumanService } from '@/service/public/pengumuman';
import { LandingService } from '@/service/public/landing';
import DetailPengumumanContent from './components/Pengumuman/DetailPengumumanContent.vue';
import Topbar from './components/TopBar.vue';
import HeaderNav from './components/HeaderNav.vue';
import FooterSection from './components/FooterSection.vue';

const route = useRoute();
const sekolahStore = useSekolahStore();
const uuid = sekolahStore.uuid;
const id = route.params.slug; // Dalam router kita, params.slug digunakan untuk ID pengumuman

const pengumuman = ref<any>(null);
const landingData = ref<any>(null);
const isLoading = ref(true);
const isLandingLoading = ref(true);

const fetchDetail = async () => {
  isLoading.value = true;
  try {
    const response = await PengumumanService.getDetail(uuid, id as string);
    pengumuman.value = response.data;
  } catch (error) {
    console.error('Failed to fetch pengumuman detail:', error);
  } finally {
    isLoading.value = false;
  }
};

const fetchLanding = async () => {
  try {
    const response = await LandingService.getLandingData(uuid);
    landingData.value = response.data;
  } catch (error) {
    console.error('Gagal mengambil data landing page:', error);
  } finally {
    isLandingLoading.value = false;
  }
};

onMounted(() => {
  Promise.allSettled([fetchDetail(), fetchLanding()]);
});
</script>

<template>
  <div
    v-if="isLoading || isLandingLoading"
    class="sma-theme min-h-screen flex items-center justify-center"
  >
    <div
      class="h-12 w-12 animate-spin rounded-full border-2 border-sma-abu border-t-sma-biru"
      aria-label="Memuat pengumuman"
    ></div>
  </div>
  <div v-else-if="pengumuman && landingData" class="sma-theme min-h-screen bg-white">
    <Topbar :sekolah="landingData.sekolah" />
    <HeaderNav :sekolah="landingData.sekolah" :ppdb="landingData.ppdb" />
    <main>
      <DetailPengumumanContent :pengumuman="pengumuman" />
    </main>
    <FooterSection :sekolah="landingData.sekolah" :sosmed="landingData.sekolah?.sosmed" />
  </div>
  <div
    v-else
    class="sma-theme min-h-screen flex flex-col items-center justify-center px-4 text-center text-sma-teks-abu"
  >
    <i class="ti ti-search-off text-5xl mb-4 opacity-20"></i>
    <p>Pengumuman tidak ditemukan.</p>
    <router-link to="/pengumuman" class="theme-button-secondary mt-4"
      >Kembali ke Daftar</router-link
    >
  </div>
</template>
