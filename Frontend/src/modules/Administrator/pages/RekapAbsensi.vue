<script setup lang="ts">
defineProps<{ subTab?: string | number }>();
</script>
<template>
  <div class="p-8">
    <h1 class="text-3xl font-display font-black text-[#0f2155] dark:text-white">
      Laporan & Pengaturan
    </h1>
    <div
      class="mt-8 p-12 bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 text-center"
    >
      <p class="text-sm font-bold text-gray-500 uppercase tracking-widest">
        Global Settings Module Placeholder
      </p>
      <p class="text-xs text-gray-400 mt-2">Section: {{ subTab || 'General' }}</p>
    </div>
  </div>
</template>
<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}
</style>
