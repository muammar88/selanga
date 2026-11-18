<template>
  <section v-if="latestPrestasi.length" id="prestasi" class="theme-section bg-white">
    <div class="theme-container">
      <div class="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10">
        <div>
          <span class="section-kicker">
            <i class="ti ti-trophy" aria-hidden="true"></i>
            Kebanggaan Kami
          </span>
          <h2 class="section-title">Prestasi <span class="text-sma-biru">Unggulan</span></h2>
        </div>
        <router-link to="/prestasi" class="theme-button-secondary !min-h-10 !px-4 !py-2">
          Lihat Semua
          <i class="ti ti-arrow-right" aria-hidden="true"></i>
        </router-link>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article
          v-for="(prestasi, index) in latestPrestasi"
          :key="`${prestasi.title}-${prestasi.year}-${index}`"
          class="prestasi-card theme-card theme-card-interactive group relative overflow-hidden p-5 text-center md:p-6"
        >
          <span
            class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sma-biru to-sma-biru-muda opacity-40"
          ></span>
          <div
            class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sma-abu-terang text-sma-biru transition-colors group-hover:bg-sma-biru group-hover:text-white"
          >
            <span v-if="prestasi.icon" class="text-3xl" aria-hidden="true">{{
              prestasi.icon
            }}</span>
            <i v-else class="ti ti-trophy text-3xl" aria-hidden="true"></i>
          </div>
          <h3 class="line-clamp-2 text-sm font-bold leading-snug text-sma-biru-tua md:text-base">
            {{ prestasi.title }}
          </h3>
          <p class="mt-2 line-clamp-3 text-xs leading-6 text-sma-teks-abu">{{ prestasi.desc }}</p>
          <div
            v-if="prestasi.year"
            class="mt-4 inline-flex items-center gap-1.5 rounded-full bg-sma-aksen/10 px-3 py-1 text-[11px] font-bold text-sma-aksen"
          >
            <i class="ti ti-calendar" aria-hidden="true"></i>{{ prestasi.year }}
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  data: {
    type: Array,
    default: () => [],
  },
});

const latestPrestasi = computed(() =>
  [...(props.data || [])]
    .sort((a, b) => (parseInt(b.year) || 0) - (parseInt(a.year) || 0))
    .slice(0, 4),
);
</script>
