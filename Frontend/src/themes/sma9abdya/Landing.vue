<template>
  <FullScreenLoader :show="isPageLoading" />
  <div class="landing-page font-poppins text-sma-teks bg-white overflow-x-hidden">
    <Topbar v-if="landingData" :sekolah="landingData.sekolah" />
    <HeaderNav v-if="landingData" :sekolah="landingData.sekolah" :ppdb="landingData.ppdb" />
    <main v-if="landingData">
      <HeroSection :data="landingData" />
      <StatsBar :data="landingData.statistik" />
      <BeritaSection :data="landingData.berita" />
      <AgendaSection :data="landingData.agenda" />
      <GallerySection :data="landingData.gallery" />
      <PengumumanSection
        :data="landingData.pengumuman"
        :sosmed="landingData.sekolah.meta?.sosmed"
      />
      <PrestasiSection :data="landingData.sekolah.meta?.prestasi" />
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
import { nextTick, onMounted, ref } from 'vue';
import FooterSection from './components/FooterSection.vue';
import HeaderNav from './components/HeaderNav.vue';
import AgendaSection from './components/Landing/AgendaSection.vue';
import BeritaSection from './components/Landing/BeritaSection.vue';
import GallerySection from './components/Landing/GallerySection.vue';
import HeroSection from './components/Landing/HeroSection.vue';
import PengumumanSection from './components/Landing/PengumumanSection.vue';
import PrestasiSection from './components/Landing/PrestasiSection.vue';
import StatsBar from './components/Landing/StatsBar.vue';
import Topbar from './components/TopBar.vue';

const isPageLoading = ref(true);
const sekolahStore = useSekolahStore();
const landingData = ref(null);

onMounted(async () => {
  try {
    const res = await LandingService.getLandingData(sekolahStore.uuid);
    landingData.value = res.data;
  } catch (err) {
    console.error('Gagal mengambil data landing page:', err);
  } finally {
    isPageLoading.value = false;
  }

  // FADE UP ON SCROLL logic (wait for DOM update)
  await nextTick();
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('fade-in-visible');
        }
      });
    },
    { threshold: 0.08 },
  );

  // Select elements to animate
  const animElements = document.querySelectorAll(
    '.berita-utama, .berita-kecil, .agenda-item, .gallery-item, .prestasi-card, .peng-item',
  );

  animElements.forEach((el) => {
    el.classList.add('fade-in-hidden');
    observer.observe(el);
  });
});
</script>

<style>
@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap');

.font-poppins {
  font-family: 'Poppins', sans-serif;
}

/* Global Animation Helpers */
.fade-in-hidden {
  opacity: 0;
  transform: translateY(24px);
  transition:
    opacity 0.6s ease,
    transform 0.6s ease;
}

.fade-in-visible {
  opacity: 1 !important;
  transform: translateY(0) !important;
}

/* Custom transitions for items */
.berita-utama,
.berita-kecil,
.agenda-item,
.gallery-item,
.prestasi-card,
.peng-item {
  will-change: transform, opacity;
}
</style>
