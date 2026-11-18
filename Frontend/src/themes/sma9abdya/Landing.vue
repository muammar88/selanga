<template>
  <FullScreenLoader :show="isPageLoading" />
  <div class="sma-theme landing-page text-sma-teks bg-white overflow-x-hidden">
    <Topbar v-if="landingData" :sekolah="landingData.sekolah" />
    <HeaderNav v-if="landingData" :sekolah="landingData.sekolah" :ppdb="landingData.ppdb" />
    <main v-if="landingData" ref="mainContent">
      <HeroSection :data="landingData" />
      <StatsBar :data="landingData.statistik" />
      <BeritaSection :data="landingData.berita" />
      <AgendaSection :data="landingData.agenda" />
      <GallerySection :data="landingData.gallery" />
      <PengumumanSection :data="landingData.pengumuman" :sosmed="landingData.sekolah.sosmed" />
      <PrestasiSection :data="landingData.sekolah.meta?.prestasi" />
    </main>
    <FooterSection
      :sekolah="landingData?.sekolah"
      :sosmed="landingData?.sekolah?.sosmed"
      v-if="landingData"
    />
    <main v-else-if="!isPageLoading" class="min-h-[70vh] px-4 py-16">
      <div class="theme-empty mx-auto max-w-2xl" role="alert">
        <i class="ti ti-cloud-off mb-4 text-5xl text-sma-teks-abu"></i>
        <h2 class="text-xl font-bold">Beranda belum dapat dimuat</h2>
        <p class="mx-auto mb-6 max-w-md text-sm text-sma-teks-abu">
          Data sekolah belum tersedia. Periksa koneksi Anda lalu coba muat kembali.
        </p>
        <button type="button" class="theme-button-primary" @click="loadLandingData">
          Coba Lagi
        </button>
      </div>
    </main>
  </div>
</template>

<script setup>
import FullScreenLoader from '@/components/Loader/FullScreenLoader.vue';
import { LandingService } from '@/service/public/landing';
import { useSekolahStore } from '@/stores/sekolahStore';
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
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
const mainContent = ref(null);
let observer = null;
let revealFallbackTimer = null;

const clearAnimationObserver = () => {
  observer?.disconnect();
  observer = null;
  window.clearTimeout(revealFallbackTimer);
  revealFallbackTimer = null;
};

const setupScrollAnimations = async () => {
  clearAnimationObserver();
  await nextTick();

  if (
    !mainContent.value ||
    !('IntersectionObserver' in window) ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }

  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('fade-in-visible');
          observer?.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 },
  );

  const animatedElements = mainContent.value.querySelectorAll(
    '.berita-utama, .berita-kecil, .agenda-item, .gallery-item, .prestasi-card, .peng-item',
  );

  animatedElements.forEach((element) => {
    element.classList.add('fade-in-hidden');
    observer.observe(element);
  });

  revealFallbackTimer = window.setTimeout(() => {
    animatedElements.forEach((element) => element.classList.add('fade-in-visible'));
  }, 1400);
};

const loadLandingData = async () => {
  clearAnimationObserver();
  isPageLoading.value = true;
  landingData.value = null;
  try {
    const res = await LandingService.getLandingData(sekolahStore.uuid);
    landingData.value = res.data;
    await setupScrollAnimations();
  } catch (err) {
    console.error('Gagal mengambil data landing page:', err);
  } finally {
    isPageLoading.value = false;
  }
};

onMounted(() => {
  loadLandingData();
});

onBeforeUnmount(clearAnimationObserver);
</script>

<style>
.sma-theme .fade-in-hidden {
  opacity: 0;
  transform: translateY(24px);
  transition:
    opacity 0.6s ease,
    transform 0.6s ease;
}

.sma-theme .fade-in-visible {
  opacity: 1 !important;
  transform: translateY(0) !important;
}

.sma-theme
  :is(.berita-utama, .berita-kecil, .agenda-item, .gallery-item, .prestasi-card, .peng-item) {
  will-change: transform, opacity;
}
</style>
