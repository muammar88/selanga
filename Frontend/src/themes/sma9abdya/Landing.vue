<script setup lang="ts">
import TopBar from './components/TopBar.vue';
import Header from './components/Header.vue';
import Hero from './components/Hero.vue';
import StatsBar from './components/StatsBar.vue';
import BeritaSection from './components/BeritaSection.vue';
import AgendaSection from './components/AgendaSection.vue';
import GallerySection from './components/GallerySection.vue';
import PengumumanSection from './components/PengumumanSection.vue';
import PrestasiSection from './components/PrestasiSection.vue';
import Footer from './components/Footer.vue';
/* styles imported in main.css */
</script>

<template>
  <TopBar />
  <Header />
  <Hero />
  <StatsBar />
  <BeritaSection />
  <AgendaSection />
  <GallerySection />
  <PengumumanSection />
  <PrestasiSection />
  <Footer />
</template>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body {
  font-family: 'Poppins', sans-serif;
}
</style>
