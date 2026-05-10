<script setup lang="ts">
import { ref, useTemplateRef } from 'vue';
import { onClickOutside } from '@vueuse/core';
import { IconMail } from '@tabler/icons-vue';

const isOpen = ref(false);
const dropdownRef = useTemplateRef<HTMLElement>('dropdownRef');

onClickOutside(dropdownRef, () => {
  isOpen.value = false;
});

const messages = [
  { id: 1, from: 'Admin SMKN 1', text: 'Permintaan reset password guru...', time: '5m' },
  { id: 2, from: 'Darma', text: 'Laporan bulanan sudah siap.', time: '1h' },
];
</script>

<template>
  <div class="relative" ref="dropdownRef">
    <button
      @click="isOpen = !isOpen"
      class="w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 flex items-center justify-center text-gray-400 hover:text-blue-600 transition-all relative"
    >
      <IconMail size="20" />
      <span class="absolute top-2.5 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-gray-800"></span>
    </button>

    <div
      v-if="isOpen"
      v-click-outside="() => isOpen = false"
      class="absolute right-0 mt-3 w-80 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700 z-50 p-4"
    >
      <div class="flex items-center justify-between mb-4 px-2">
        <h3 class="font-bold text-gray-800 dark:text-white">Messages</h3>
        <span class="text-[10px] font-black text-blue-600 uppercase tracking-widest">Mark all as read</span>
      </div>
      <div class="space-y-1">
        <div v-for="msg in messages" :key="msg.id" class="p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-colors border border-transparent hover:border-gray-100 dark:hover:border-gray-600">
          <p class="text-[11px] font-bold text-gray-800 dark:text-white">{{ msg.from }}</p>
          <p class="text-[10px] text-gray-500 dark:text-gray-400 truncate">{{ msg.text }}</p>
          <p class="text-[9px] text-gray-400 mt-1">{{ msg.time }} ago</p>
        </div>
      </div>
    </div>
  </div>
</template>
