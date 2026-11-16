<script setup lang="ts">
defineProps<{ subTab?: string | number }>();
</script>
<template>
  <div class="p-8">
    <h1 class="text-3xl font-display font-black text-[#0f2155] dark:text-white">Data Guru</h1>
    <p class="text-blue-500 font-bold uppercase tracking-widest text-[10px] mt-1" v-if="subTab">
      Filter: {{ subTab }}
    </p>
    <div class="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
      <div
        v-for="i in 3"
        :key="i"
        class="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-100 dark:border-gray-800 animate-pulse"
      >
        <div class="h-4 bg-gray-100 dark:bg-gray-800 rounded w-1/2 mb-4"></div>
        <div class="h-3 bg-gray-50 dark:bg-gray-800/50 rounded w-full"></div>
      </div>
    </div>
  </div>
</template>
<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}
</style>
