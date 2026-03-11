<script setup lang="ts">
defineProps<{ subTab?: string | number }>();
</script>
<template>
  <div class="p-8">
    <div class="mb-8 flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-display font-black text-[#0f2155] dark:text-white capitalize">
          Data Sekolah
        </h1>
        <p class="text-xs text-gray-400 font-bold uppercase tracking-[0.2em] mt-1">
          Main statistics and activity
        </p>
      </div>
    </div>
    <div
      class="bg-white dark:bg-gray-900 rounded-[2rem] border border-gray-100 dark:border-gray-800 p-8 min-h-[400px] flex items-center justify-center text-center"
    >
      <div>
        <div
          class="w-16 h-16 bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex items-center justify-center text-blue-600 mx-auto mb-4"
        >
          <font-awesome-icon :icon="['fas', 'building']" class="text-2xl" />
        </div>
        <h3 class="font-bold text-[#0f2155] dark:text-white">Data Sekolah Content</h3>
        <p class="text-sm text-gray-400 mt-2 max-w-xs">
          Viewing system for {{ subTab || 'Default View' }} in Data Sekolah module.
        </p>
      </div>
    </div>
  </div>
</template>
<style scoped>
.font-display {
  font-family: 'Playfair Display', serif;
}
</style>
