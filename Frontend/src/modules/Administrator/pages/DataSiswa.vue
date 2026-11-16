<script setup lang="ts">
import { IconUsers } from '@tabler/icons-vue';

defineProps<{ subTab?: string | number }>();
</script>
<template>
  <div class="p-8">
    <h1 class="text-3xl font-display font-black text-[#0f2155] dark:text-white">Data Siswa</h1>
    <p class="text-blue-500 font-bold uppercase tracking-widest text-[10px] mt-1" v-if="subTab">
      Filter: {{ subTab }}
    </p>
    <div
      class="mt-8 bg-white dark:bg-gray-900 rounded-[2.5rem] p-10 border border-gray-100 dark:border-gray-800 shadow-sm text-center"
    >
      <IconUsers class="text-5xl text-blue-600 mb-6 opacity-20" />
      <p class="text-gray-400 font-medium">Siswa Management Module Placeholder</p>
    </div>
  </div>
</template>
<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}
</style>
