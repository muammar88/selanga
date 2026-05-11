<template>
  <div class="hero relative h-auto md:h-[520px] overflow-hidden">
    <!-- Background Image -->
    <div
      class="bg absolute inset-0 bg-cover bg-center transition-opacity duration-700"
      :style="{ backgroundImage: `url(${heroImageUrl})` }"
    ></div>

    <!-- Overlay -->
    <div
      class="overlay absolute inset-0 bg-gradient-to-r from-sma-biru-tua/85 via-sma-biru-tua/45 to-transparent md:bg-gradient-to-r md:from-sma-biru-tua/85 md:via-sma-biru-tua/45 md:to-transparent bg-[linear-gradient(160deg,rgba(13,79,130,0.7)_0%,rgba(13,79,130,0.92)_100%)] md:bg-none"
    ></div>

    <!-- Content -->
    <div
      class="hero-content relative z-[2] max-w-[1200px] mx-auto w-full px-5 md:px-12 flex items-center h-full min-h-[calc(100svh-64px)] md:min-h-0 py-10 pb-[60px] md:py-0 fade-up"
    >
      <div>
        <div
          v-if="data.sekolah?.meta?.hero?.badge"
          class="hero-badge inline-block bg-sma-aksen text-sma-biru-tua text-[11px] font-bold tracking-[1.5px] uppercase py-[5px] px-3.5 rounded-[20px] mb-4"
        >
          {{ data.sekolah.meta.hero.badge }}
        </div>

        <h1
          class="font-poppins text-[26px] md:text-[48px] text-white leading-[1.15] max-w-[650px] mb-4 drop-shadow-[0_2px_12px_rgba(0,0,0,0.2)]"
        >
          <span class="block">{{
            data.sekolah?.meta?.hero?.headline_prefix || 'Selamat Datang di'
          }}</span>
          <span class="text-sma-aksen block md:inline">{{
            data.sekolah?.meta?.hero?.headline_accent || data.sekolah?.name
          }}</span>
          <span class="block md:inline">
            {{ data.sekolah?.meta?.hero?.headline_suffix || '' }}</span
          >
        </h1>

        <p class="text-white/85 text-[13.5px] md:text-base max-w-[480px] mb-[28px] leading-[1.7]">
          {{
            data.sekolah?.meta?.hero?.subheadline ||
            data.sekolah?.description ||
            'Mewujudkan generasi berakhlak mulia dan berprestasi tinggi.'
          }}
        </p>

        <div class="hero-btns flex flex-wrap gap-2.5 md:gap-3">
          <a :href="data.sekolah?.meta?.hero?.cta_primary?.url || '/login'" class="btn-hero-utama">
            {{ data.sekolah?.meta?.hero?.cta_primary?.label || 'Daftar Sekarang' }}
          </a>
          <a
            v-if="data.sekolah?.meta?.hero?.cta_secondary?.label"
            :href="data.sekolah?.meta?.hero?.cta_secondary?.url || '#about'"
            class="btn-hero-outline"
          >
            {{ data.sekolah.meta.hero.cta_secondary.label }}
          </a>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  data: {
    type: Object,
    required: true,
  },
});

const apiUrl = import.meta.env.VITE_API_URL;

const heroImageUrl = computed(() => {
  const img = props.data?.sekolah?.meta?.hero?.hero_image;
  if (!img) return 'https://picsum.photos/seed/school1/1400/600';
  if (img.startsWith('/public/')) return `${apiUrl}${img}`;
  return img;
});
</script>

<style scoped>
.btn-hero-utama {
  @apply bg-sma-aksen text-sma-biru-tua py-[11px] md:py-[13px] px-[22px] md:px-[28px] rounded-[30px] font-bold text-[13px] md:text-sm no-underline transition-all shadow-[0_3px_14px_rgba(240,123,26,0.4)] hover:bg-sma-aksen-muda hover:-translate-y-[2px];
}

.btn-hero-outline {
  @apply border-2 border-white/60 text-white py-[11px] md:py-[13px] px-[22px] md:px-[28px] rounded-[30px] font-semibold text-[13px] md:text-sm no-underline transition-all hover:bg-white/15 hover:border-white;
}

@keyframes fadeUp {
  from {
    opacity: 0;
    transform: translateY(24px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.fade-up {
  animation: fadeUp 0.6s ease forwards;
}
</style>
