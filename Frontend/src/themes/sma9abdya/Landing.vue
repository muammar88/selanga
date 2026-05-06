<template>
  <div class="landing-page font-poppins text-sma-teks bg-white overflow-x-hidden">
    <Topbar />
    <HeaderNav />
    <main>
      <HeroSlider />
      <StatsBar />
      <BeritaSection />
      <AgendaSection />
      <GallerySection />
      <PengumumanSection />
      <PrestasiSection />
    </main>
    <FooterSection />
  </div>
</template>

<script setup>
import { onMounted } from 'vue';
import Topbar from './components/Topbar.vue';
import HeaderNav from './components/HeaderNav.vue';
import HeroSlider from './components/HeroSlider.vue';
import StatsBar from './components/StatsBar.vue';
import BeritaSection from './components/BeritaSection.vue';
import AgendaSection from './components/AgendaSection.vue';
import GallerySection from './components/GallerySection.vue';
import PengumumanSection from './components/PengumumanSection.vue';
import PrestasiSection from './components/PrestasiSection.vue';
import FooterSection from './components/FooterSection.vue';

onMounted(() => {
  // FADE UP ON SCROLL logic
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('fade-in-visible');
      }
    });
  }, { threshold: 0.08 });

  // Select elements to animate
  const animElements = document.querySelectorAll(
    '.berita-utama, .berita-kecil, .agenda-item, .gallery-item, .prestasi-card, .peng-item'
  );

  animElements.forEach(el => {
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
  transition: opacity 0.6s ease, transform 0.6s ease;
}

.fade-in-visible {
  opacity: 1 !important;
  transform: translateY(0) !important;
}

/* Custom transitions for items */
.berita-utama, .berita-kecil, .agenda-item, .gallery-item, .prestasi-card, .peng-item {
  will-change: transform, opacity;
}
</style>
