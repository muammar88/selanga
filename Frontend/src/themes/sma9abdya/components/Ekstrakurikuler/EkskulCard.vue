<script setup lang="ts">
defineProps<{
  ekskul: {
    id: number;
    name: string;
    description: string;
    image?: string;
    coach?: string;
    schedule?: string;
  };
}>();
</script>

<template>
  <div
    class="ekskul-card bg-white rounded-3xl p-6 md:p-8 transition-all duration-300 border border-sma-abu shadow-card hover:-translate-y-2 hover:border-sma-biru-muda group"
  >
    <div
      class="w-16 h-16 bg-sma-abu-terang rounded-2xl flex items-center justify-center text-3xl mb-6 group-hover:scale-110 transition-transform duration-300 overflow-hidden"
    >
      <img v-if="ekskul.image" :src="ekskul.image" :alt="ekskul.name" class="w-full h-full object-cover" />
      <i v-else class="ti ti-activity text-sma-biru"></i>
    </div>
    
    <div class="mb-4">
      <h3 class="text-lg md:text-xl font-bold text-sma-teks leading-tight group-hover:text-sma-biru transition-colors">
        {{ ekskul.name }}
      </h3>
      <div v-if="ekskul.coach" class="flex items-center gap-1.5 text-[12px] font-medium text-sma-teks-abu mt-2">
        <i class="ti ti-user text-sma-biru-muda"></i>
        <span>Pembina: {{ ekskul.coach }}</span>
      </div>
    </div>
    
    <p class="text-[13.5px] text-sma-teks-abu leading-relaxed line-clamp-3">
      {{ ekskul.description }}
    </p>
    
    <div v-if="ekskul.schedule" class="mt-4 flex items-center gap-1.5 text-[12px] font-bold text-sma-aksen">
      <i class="ti ti-calendar-time"></i>
      <span>Jadwal: {{ ekskul.schedule }}</span>
    </div>
    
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
.ekskul-card:hover {
  box-shadow: 0 12px 32px rgba(13, 79, 130, 0.12);
}
</style>
