<script setup lang="ts">
import { IconUserCheck } from '@tabler/icons-vue';

defineProps<{ subTab?: string | number }>();
</script>
<template>
  <div class="p-8">
    <h1 class="text-3xl font-display font-black text-[#0f2155] dark:text-white">Kehadiran Guru</h1>
    <p class="text-blue-500 font-bold uppercase tracking-widest text-[10px] mt-1" v-if="subTab">
      Period: {{ subTab }}
    </p>
    <div
      class="mt-8 p-12 bg-white dark:bg-gray-900 rounded-[2rem] border-2 border-dashed border-gray-100 dark:border-gray-800 flex flex-col items-center"
    >
      <div
        class="w-12 h-12 bg-green-50 dark:bg-green-900/20 rounded-full flex items-center justify-center text-green-600 mb-4"
      >
        <IconUserCheck />
      </div>
      <p class="text-sm font-bold text-gray-500">Attendance Tracking Module</p>
    </div>
  </div>
</template>
<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}
</style>
