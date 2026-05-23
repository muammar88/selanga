<script setup lang="ts">
defineProps<{
  title: string;
  value: string | number;
  icon: any;
  colorClass: string;
  bgClass: string;
}>();
</script>

<template>
  <div class="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-5 hover:shadow-xl hover:shadow-gray-200/50 hover:-translate-y-1 transition-all duration-300 cursor-default group">
    <div 
      class="w-14 h-14 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 duration-500"
      :class="bgClass"
    >
      <component :is="icon" class="w-7 h-7" :class="colorClass" />
    </div>
    <div>
      <p class="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">{{ title }}</p>
      <h3 class="text-2xl font-bold text-sma-teks">{{ value }}</h3>
    </div>
  </div>
</template>
