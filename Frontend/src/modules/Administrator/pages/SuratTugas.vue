<script setup lang="ts">
import { IconSignature } from '@tabler/icons-vue';

defineProps<{ subTab?: string | number }>();
</script>
<template>
  <div class="p-8">
    <h1 class="text-3xl font-display font-black text-[#0f2155] dark:text-white">Surat Tugas</h1>
    <p class="text-blue-500 font-bold uppercase tracking-widest text-[10px] mt-1" v-if="subTab">
      Filter: {{ subTab }}
    </p>
    <div
      class="mt-8 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-[2rem] p-6 shadow-sm overflow-hidden"
    >
      <div
        class="flex items-center gap-4 p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 cursor-pointer rounded-2xl transition-colors border-b border-gray-50 last:border-0"
        v-for="i in 5"
        :key="i"
      >
        <div class="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600">
          <IconSignature />
        </div>
        <div>
          <p class="text-xs font-bold text-[#0f2155] dark:text-white">
            Document #ST-2024-00{{ i }}
          </p>
          <p class="text-[10px] text-gray-400">Assignment letter for external duty</p>
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}
</style>
