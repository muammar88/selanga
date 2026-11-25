<script setup lang="ts">
defineProps<{ subTab?: string | number }>();
</script>
<template>
  <div class="p-8">
    <div class="mb-10">
      <h1
        class="school-dashboard-accent text-3xl font-black mb-2 uppercase tracking-tight font-semibold"
      >
        Dashboard Overview
      </h1>
      <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
        Main statistics and activity
      </p>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div
        v-for="i in 4"
        :key="i"
        class="bg-white dark:bg-gray-900 p-6 rounded-[2rem] border border-gray-100 dark:border-gray-800 shadow-sm"
      >
        <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">
          Metric {{ i }}
        </p>
        <p class="school-dashboard-accent text-2xl font-black">1,234</p>
      </div>
    </div>
  </div>
</template>
<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}

.school-dashboard-accent {
  color: var(--school-secondary-ink);
}

:global(.dark) .school-dashboard-accent {
  color: var(--school-secondary-ink-dark);
}
</style>
