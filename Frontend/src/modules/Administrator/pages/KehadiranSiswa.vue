<script setup lang="ts">
defineProps<{ subTab?: string | number }>();
</script>
<template>
  <div class="p-8">
    <h1 class="text-3xl font-display font-black text-[#0f2155] dark:text-white">Kehadiran Siswa</h1>
    <p class="text-blue-500 font-bold uppercase tracking-widest text-[10px] mt-1" v-if="subTab">
      Period: {{ subTab }}
    </p>
    <div class="mt-8 grid grid-cols-2 gap-4">
      <div
        v-for="i in 2"
        :key="i"
        class="h-32 bg-gray-50 dark:bg-gray-800/50 rounded-3xl border border-gray-100 dark:border-gray-800"
      ></div>
    </div>
  </div>
</template>
<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}
</style>
