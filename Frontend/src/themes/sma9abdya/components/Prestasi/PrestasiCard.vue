<script setup lang="ts">
defineProps<{
  prestasi: {
    icon?: string;
    title: string;
    desc: string;
    year?: string | number;
  };
}>();
</script>

<template>
  <div
    class="prestasi-card bg-white rounded-3xl p-6 md:p-8 transition-all duration-300 border border-sma-abu shadow-card hover:-translate-y-2 hover:border-sma-biru-muda group"
  >
    <div
      class="w-16 h-16 bg-sma-abu-terang rounded-2xl flex items-center justify-center text-4xl mb-6 group-hover:scale-110 transition-transform duration-300"
    >
      {{ prestasi.icon || '🏅' }}
    </div>
    
    <div class="mb-4">
      <span v-if="prestasi.year" class="inline-block text-[11px] font-bold text-sma-aksen bg-sma-aksen/10 px-3 py-1 rounded-full mb-3">
        🗓 {{ prestasi.year }}
      </span>
      <h3 class="text-lg md:text-xl font-bold text-sma-teks leading-tight group-hover:text-sma-biru transition-colors">
        {{ prestasi.title }}
      </h3>
    </div>
    
    <p class="text-[13.5px] text-sma-teks-abu leading-relaxed">
      {{ prestasi.desc }}
    </p>
    
    <div class="mt-6 pt-6 border-t border-sma-abu-terang flex items-center gap-2 text-[12px] font-bold text-sma-biru-muda">
      <span>Selengkapnya</span>
      <i class="ti ti-arrow-narrow-right text-lg"></i>
    </div>
  </div>
</template>

<style scoped>
.shadow-card {
  box-shadow: 0 4px 20px rgba(13, 79, 130, 0.05);
}
.prestasi-card:hover {
  box-shadow: 0 12px 32px rgba(13, 79, 130, 0.12);
}
</style>
