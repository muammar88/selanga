<script setup lang="ts">
import { ref, onMounted } from 'vue';

import { IconSun, IconMoon } from '@tabler/icons-vue';

const isDark = ref(false);

const toggleDarkMode = () => {
  isDark.value = !isDark.value;
  document.documentElement.classList.toggle('dark', isDark.value);
  localStorage.setItem('color-theme', isDark.value ? 'dark' : 'light');
};

onMounted(() => {
  if (localStorage.getItem('color-theme') === 'dark' || (!('color-theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    isDark.value = true;
    document.documentElement.classList.add('dark');
  } else {
    isDark.value = false;
    document.documentElement.classList.remove('dark');
  }
});
</script>

<template>
  <button
    @click="toggleDarkMode"
    class="w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 flex items-center justify-center text-gray-500 hover:text-blue-600 transition-all"
  >
    <IconSun v-if="isDark" size="20" />
    <IconMoon v-else size="20" />
  </button>
</template>
