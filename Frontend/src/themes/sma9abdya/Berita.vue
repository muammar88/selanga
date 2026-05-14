<template>
  <FullScreenLoader :show="isPageLoading" />
  <div class="berita-page font-poppins text-sma-teks bg-white overflow-x-hidden min-h-screen">
    <Topbar v-if="landingData" :sekolah="landingData.sekolah" />
    <HeaderNav v-if="landingData" :sekolah="landingData.sekolah" :ppdb="landingData.ppdb" />

    <main v-if="landingData">
      <!-- Tampilkan Detail jika ada slug, sebaliknya Daftar -->
      <DetailBerita
        v-if="selectedBerita"
        :slug="selectedBerita"
        @kembali="kembaliKeDaftar"
        @buka-detail="bukaDetail"
      />
      <DaftarBerita v-else @buka-detail="bukaDetail" />
    </main>

    <FooterSection
      :sekolah="landingData?.sekolah"
      :sosmed="landingData?.sekolah?.meta?.sosmed"
      v-if="landingData"
    />
  </div>
</template>

<script setup>
import FullScreenLoader from '@/components/Loader/FullScreenLoader.vue';
import { LandingService } from '@/service/public/landing';
import { useSekolahStore } from '@/stores/sekolahStore';
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import FooterSection from './components/FooterSection.vue';
import HeaderNav from './components/HeaderNav.vue';
import Topbar from './components/TopBar.vue';

import DaftarBerita from './components/Berita/DaftarBerita.vue';
import DetailBerita from './components/Berita/DetailBerita.vue';

const isPageLoading = ref(true);
const sekolahStore = useSekolahStore();
const route = useRoute();
const router = useRouter();
const landingData = ref(null);

const selectedBerita = computed(() => route.params.slug || null);

onMounted(async () => {
  try {
    // Fetch landing data untuk kebutuhan header/footer (nama sekolah, sosmed, dll)
    const res = await LandingService.getLandingData(sekolahStore.uuid);
    landingData.value = res.data;
  } catch (err) {
    console.error('Gagal mengambil data landing page:', err);
  } finally {
    isPageLoading.value = false;
  }
});

function bukaDetail(slug) {
  router.push({ name: 'berita', params: { slug } });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function kembaliKeDaftar() {
  router.push('/berita');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
</script>

<style>
@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap');

.font-poppins {
  font-family: 'Poppins', sans-serif;
}
</style>
