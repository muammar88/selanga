<template>
  <section id="prestasi" class="bg-white py-11 md:py-[72px]" v-if="data && data.length > 0">
    <div class="container max-w-[1200px] mx-auto px-4 md:px-6">
      <div
        class="section-header flex flex-wrap md:flex-nowrap gap-3 md:gap-0 items-start md:items-end justify-between mb-10"
      >
        <div>
          <span
            class="section-label inline-block text-[11px] font-bold tracking-[2px] uppercase text-sma-biru-muda mb-2"
            >🏅 Kebanggaan Kami</span
          >
          <h2
            class="section-title font-poppins text-2xl md:text-[32px] text-sma-teks leading-tight"
          >
            Prestasi <span class="text-sma-biru">Unggulan</span>
          </h2>
        </div>
        <!-- <a
          href="#"
          class="lihat-semua text-[13px] text-sma-biru no-underline font-semibold border-[1.5px] border-sma-biru py-2 px-[18px] rounded-[20px] transition-all whitespace-nowrap hover:bg-sma-biru hover:text-white"
          >Lihat Semua →</a
        > -->
        <router-link
          to="/prestasi"
          class="lihat-semua text-[13px] text-sma-biru no-underline font-semibold border-[1.5px] border-sma-biru py-2 px-[18px] rounded-[20px] transition-all whitespace-nowrap hover:bg-sma-biru hover:text-white"
          >Lihat Semua</router-link>
      </div>

      <div class="prestasi-grid grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-5">
        <div
          v-for="(prestasi, index) in latestPrestasi"
          :key="index"
          class="prestasi-card bg-sma-abu-terang rounded-2xl p-5 md:p-[28px_20px] text-center transition-all duration-300 border-b-3 border-transparent hover:-translate-y-1.5 hover:border-b-sma-aksen hover:shadow-sma-shadow"
        >
          <div class="prestasi-ikon text-[32px] md:text-[40px] mb-3">
            {{ prestasi.icon || '🏅' }}
          </div>
          <h4 class="font-poppins text-sm md:text-base mb-2 text-sma-biru-tua font-bold">
            {{ prestasi.title }}
          </h4>
          <p class="text-[11.5px] md:text-[12.5px] text-sma-teks-abu leading-relaxed">
            {{ prestasi.desc }}
          </p>
          <div class="tahun text-[11px] text-sma-aksen font-bold mt-2.5">
            🗓 {{ prestasi.year || 'Terbaru' }}
          </div>
        </div>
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

const latestPrestasi = computed(() => {
  if (!props.data) return [];
  // Urutkan berdasarkan tahun descending (asumsi year adalah string/number tahun)
  // Kemudian ambil 4 teratas
  return [...props.data]
    .sort((a, b) => {
      const yearA = parseInt(a.year) || 0;
      const yearB = parseInt(b.year) || 0;
      return yearB - yearA;
    })
    .slice(0, 4);
});
</script>

<style scoped>
.border-b-3 {
  border-bottom-width: 3px;
}
.shadow-sma-shadow {
  box-shadow: 0 4px 24px rgba(26, 122, 191, 0.12);
}
</style>
