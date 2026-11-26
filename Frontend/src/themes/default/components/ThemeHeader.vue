<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import type { DefaultThemeSekolah } from '../themeData';
import { getSchoolLogoUrl } from '../themeData';

const props = defineProps<{
  sekolah?: DefaultThemeSekolah | null;
  ppdbActive?: boolean;
}>();

const route = useRoute();
const isMenuOpen = ref(false);
const logoFailed = ref(false);
const logoUrl = computed(() => getSchoolLogoUrl(props.sekolah));

const navItems = computed(() => [
  { label: 'Berita', to: '/berita' },
  { label: 'Agenda', to: '/agenda' },
  { label: 'Galeri', to: '/gallery' },
  { label: 'Profil', to: '/profil-sekolah' },
  { label: 'Kontak', to: '/kontak' },
  ...(props.ppdbActive ? [{ label: 'PPDB', to: '/ppdb' }] : []),
]);

watch(
  () => [props.sekolah?.logo, props.sekolah?.icon],
  () => {
    logoFailed.value = false;
  },
);

watch(
  () => route.fullPath,
  () => {
    isMenuOpen.value = false;
  },
);

function closeOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape' && isMenuOpen.value) {
    isMenuOpen.value = false;
  }
}

onMounted(() => document.addEventListener('keydown', closeOnEscape));
onUnmounted(() => document.removeEventListener('keydown', closeOnEscape));
</script>

<template>
  <header class="default-header">
    <div class="default-shell default-header__inner">
      <router-link to="/" class="default-brand" aria-label="Kembali ke beranda">
        <span class="default-brand__mark">
          <img
            v-if="logoUrl && !logoFailed"
            :src="logoUrl"
            :alt="`Logo ${sekolah?.name || 'sekolah'}`"
            @error="logoFailed = true"
          />
          <span v-else aria-hidden="true">{{ sekolah?.name?.charAt(0) || 'S' }}</span>
        </span>
        <span class="default-brand__copy">
          <strong>{{ sekolah?.name || 'Sekolah' }}</strong>
          <small>{{ sekolah?.tagline || 'Ruang belajar, cerita, dan karya' }}</small>
        </span>
      </router-link>

      <nav class="default-nav" aria-label="Navigasi utama">
        <router-link v-for="item in navItems" :key="item.to" :to="item.to">
          {{ item.label }}
        </router-link>
      </nav>

      <div class="default-header__actions">
        <router-link
          to="/login-pegawai"
          class="default-button default-button--small default-button--secondary default-header__employee"
        >
          Absensi pegawai
        </router-link>
        <router-link to="/login" class="default-button default-button--small default-header__admin"
          >Masuk portal</router-link
        >
        <button
          type="button"
          class="default-menu-toggle"
          :aria-expanded="isMenuOpen"
          aria-controls="default-mobile-navigation"
          :aria-label="isMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'"
          @click="isMenuOpen = !isMenuOpen"
        >
          <span aria-hidden="true">{{ isMenuOpen ? '×' : '☰' }}</span>
        </button>
      </div>
    </div>

    <div
      v-if="isMenuOpen"
      id="default-mobile-navigation"
      class="default-mobile-nav default-shell"
      aria-label="Menu seluler"
    >
      <div class="default-mobile-nav__heading">
        <span>Jelajahi sekolah</span>
        <button type="button" class="default-icon-button" @click="isMenuOpen = false">Tutup</button>
      </div>
      <router-link v-for="item in navItems" :key="item.to" :to="item.to">
        {{ item.label }}
      </router-link>
      <div class="default-mobile-nav__actions">
        <router-link to="/login" class="default-button">Portal sekolah</router-link>
        <router-link to="/login-pegawai" class="default-button default-button--secondary">
          Absensi pegawai
        </router-link>
      </div>
    </div>
  </header>
</template>
