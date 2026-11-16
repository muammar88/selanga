<script setup lang="ts">
import { IconFileText } from '@tabler/icons-vue';

defineProps<{ subTab?: string | number }>();
</script>
<template>
  <div class="p-8">
    <h1 class="text-3xl font-display font-black text-[#0f2155] dark:text-white">Surat Cuti</h1>
    <p class="text-blue-500 font-bold uppercase tracking-widest text-[10px] mt-1" v-if="subTab">
      Status: {{ subTab }}
    </p>
    <div class="mt-8 grid grid-cols-1 gap-4">
      <div
        v-for="i in 3"
        :key="i"
        class="p-6 bg-white dark:bg-gray-900 rounded-[1.5rem] border border-gray-100 dark:border-gray-800 flex items-center justify-between"
      >
        <div class="flex items-center gap-4">
          <div
            class="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center text-purple-600"
          >
            <IconFileText />
          </div>
          <div>
            <p class="text-[11px] font-bold text-[#0f2155] dark:text-white capitalize">
              Leave Request {{ i }}
            </p>
          </div>
        </div>
        <span
          class="px-3 py-1 bg-yellow-50 text-yellow-600 text-[9px] font-black uppercase rounded-full"
          >Pending</span
        >
      </div>
    </div>
  </div>
</template>
<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}
</style>
