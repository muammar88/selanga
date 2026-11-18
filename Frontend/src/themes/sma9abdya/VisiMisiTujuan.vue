<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useSekolahStore } from '@/stores/sekolahStore';
import { LandingService } from '@/service/public/landing';
import Topbar from './components/TopBar.vue';
import HeaderNav from './components/HeaderNav.vue';
import FooterSection from './components/FooterSection.vue';
import FullScreenLoader from '@/components/Loader/FullScreenLoader.vue';
import ContentVisiMisi from './components/VisiMisiTujuan/ContentVisiMisi.vue';
import PageUnavailable from './components/PageUnavailable.vue';

const sekolahStore = useSekolahStore();
const uuid = sekolahStore.uuid;
const landingData = ref<any>(null);
const isPageLoading = ref(true);

onMounted(async () => {
  try {
    const res = await LandingService.getLandingData(uuid);
    landingData.value = res.data;
  } catch (err) {
    console.error('Gagal mengambil data landing page:', err);
  } finally {
    isPageLoading.value = false;
  }
});
</script>

<template>
  <FullScreenLoader :show="isPageLoading" />
  <PageUnavailable v-if="!isPageLoading && !landingData" />
  <div
    v-if="landingData"
    class="sma-theme font-poppins text-sma-teks bg-white overflow-x-hidden min-h-screen flex flex-col"
  >
    <Topbar :sekolah="landingData.sekolah" />
    <HeaderNav :sekolah="landingData.sekolah" :ppdb="landingData.ppdb" />

    <main class="flex-1">
      <ContentVisiMisi :visiMisi="landingData.sekolah?.meta?.visi_misi" />
    </main>

    <FooterSection :sekolah="landingData?.sekolah" :sosmed="landingData?.sekolah?.meta?.sosmed" />
  </div>
</template>
