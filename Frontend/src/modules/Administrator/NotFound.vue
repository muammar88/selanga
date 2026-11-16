<script setup lang="ts">
import { IconLayoutGrid } from '@tabler/icons-vue';

defineProps<{
  featureName?: string;
  requestedPath?: string;
}>();
</script>

<template>
  <div class="p-4 sm:p-8">
    <div
      class="bg-white dark:bg-gray-900 rounded-[2rem] border border-gray-100 dark:border-gray-800 p-6 sm:p-8 min-h-[320px] flex items-center justify-center text-center"
      role="status"
      aria-labelledby="administrator-module-title"
    >
      <div class="max-w-md flex flex-col items-center">
        <div
          class="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-seulanga-blue dark:bg-blue-950/40 dark:text-blue-300"
          aria-hidden="true"
        >
          <IconLayoutGrid size="26" />
        </div>
        <p class="text-[10px] font-black uppercase tracking-[0.24em] text-blue-500">
          Modul Administrator
        </p>
        <h3
          id="administrator-module-title"
          class="mt-2 text-xl font-bold text-seulanga-navy dark:text-white"
        >
          {{ featureName || 'Fitur Administrator' }}
        </h3>
        <p class="mt-3 text-sm leading-relaxed text-gray-500 dark:text-gray-400">
          Modul ini belum tersedia pada versi saat ini.
        </p>
        <p
          v-if="requestedPath"
          class="mt-3 break-all rounded-lg bg-gray-50 px-3 py-1.5 font-mono text-[10px] text-gray-400 dark:bg-gray-800 dark:text-gray-500"
        >
          {{ requestedPath }}
        </p>
      </div>
    </div>
  </div>
</template>
