<template>
  <section
    class="hero theme-hero relative flex min-h-[500px] items-center overflow-hidden md:min-h-[560px]"
  >
    <!-- Background Image -->
    <img
      v-if="hasHeroImage && !heroImageFailed"
      :src="heroImageUrl"
      alt=""
      class="hero-image absolute inset-0 h-full w-full object-cover"
      @error="heroImageFailed = true"
    />
    <div v-else class="hero-fallback absolute inset-0" aria-hidden="true">
      <img
        v-if="logoUrl && !logoError"
        :src="logoUrl"
        alt=""
        class="absolute -right-10 top-1/2 h-[360px] w-[360px] -translate-y-1/2 object-contain opacity-[0.08] md:right-[7%]"
        @error="logoError = true"
      />
    </div>

    <!-- Overlay -->
    <div
      class="absolute inset-0 bg-[linear-gradient(105deg,rgba(7,42,70,0.94)_0%,rgba(13,79,130,0.82)_52%,rgba(13,79,130,0.35)_100%)]"
    ></div>
    <div class="absolute inset-x-0 bottom-0 h-px bg-white/20"></div>

    <!-- Content -->
    <div
      class="hero-content relative z-[2] mx-auto flex w-full max-w-[1200px] items-center px-5 py-16 md:px-8 md:py-20 lg:px-10"
    >
      <div class="max-w-[720px]">
        <div
          v-if="data.sekolah?.meta?.hero?.badge"
          class="hero-badge mb-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur-sm"
        >
          <span class="h-2 w-2 rounded-full bg-sma-aksen-muda"></span>
          {{ data.sekolah.meta.hero.badge }}
        </div>

        <h1
          class="mb-5 max-w-[720px] text-[clamp(2rem,5.4vw,3.65rem)] font-extrabold leading-[1.08] tracking-[-0.035em] text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.22)]"
        >
          <span class="block">{{
            data.sekolah?.meta?.hero?.headline_prefix || 'Selamat Datang di'
          }}</span>
          <span class="text-sma-aksen block md:inline">{{
            data.sekolah?.meta?.hero?.headline_accent || data.sekolah?.name
          }}</span>
          <span class="block md:ml-2 md:inline">
            {{ data.sekolah?.meta?.hero?.headline_suffix || '' }}</span
          >
        </h1>

        <p
          v-if="heroDescription"
          class="mb-8 max-w-[560px] text-[0.95rem] leading-7 text-white/80 md:text-base"
        >
          {{ heroDescription }}
        </p>

        <div class="hero-btns flex flex-wrap gap-3">
          <router-link :to="heroPrimaryTarget" class="theme-button-primary">
            <i class="ti ti-pencil" aria-hidden="true"></i>
            {{ heroPrimaryLabel }}
          </router-link>
          <router-link
            to="/profil-sekolah"
            class="theme-button-secondary border-white/40 !bg-white/5 !text-white hover:!border-white hover:!bg-white/10"
          >
            <i class="ti ti-school" aria-hidden="true"></i>
            Lihat Profil Sekolah
          </router-link>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';

const props = defineProps({
  data: {
    type: Object,
    required: true,
  },
});

import { API_URL as apiUrl } from '@/config/config';
const heroImageFailed = ref(false);
const logoError = ref(false);

const heroDescription = computed(
  () =>
    props.data?.sekolah?.meta?.hero?.description ||
    props.data?.sekolah?.description ||
    props.data?.sekolah?.tagline ||
    '',
);

const heroPrimaryTarget = computed(() => (props.data?.ppdb?.active ? '/ppdb' : '/kontak'));

const heroPrimaryLabel = computed(() =>
  props.data?.ppdb?.active ? 'Daftar PPDB' : 'Hubungi Sekolah',
);

const heroImageUrl = computed(() => {
  const img = props.data?.sekolah?.meta?.hero?.hero_image;
  if (!img) return '';
  if (/^https?:\/\//.test(img)) return img;
  if (img.startsWith('/public/')) return `${apiUrl}${img}`;
  return img;
});

const hasHeroImage = computed(() => Boolean(heroImageUrl.value));
const logoUrl = computed(() => {
  const logo = props.data?.sekolah?.logo;
  if (!logo || /^https?:\/\//.test(logo)) return logo || '';
  return `${apiUrl}/public/sekolah/logo/${logo}`;
});
</script>

<style scoped>
.hero-image {
  filter: saturate(0.84) contrast(1.04);
  transform: scale(1.01);
}

.hero-fallback {
  background:
    radial-gradient(circle at 78% 36%, rgba(58, 174, 224, 0.22), transparent 24rem),
    linear-gradient(128deg, #0b456f 0%, #0d4f82 48%, #1a7abf 100%);
}
</style>
