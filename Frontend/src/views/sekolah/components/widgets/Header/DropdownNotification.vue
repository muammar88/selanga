<script setup lang="ts">
import { ref, useTemplateRef } from 'vue';
import { onClickOutside } from '@vueuse/core';
import { IconBell, IconCircleCheck, IconTriangleExclamation } from '@tabler/icons-vue';

const isOpen = ref(false);
const dropdownRef = useTemplateRef<HTMLElement>('dropdownRef');

onClickOutside(dropdownRef, () => {
  isOpen.value = false;
});

const notifications = [
  { id: 1, title: 'Sekolah Baru', text: 'SMAN 1 Modal Bangsa terhubung.', type: 'success' },
  { id: 2, title: 'Server Alert', text: 'Memory usage di atas 80%.', type: 'warning' },
];
</script>

<template>
  <div class="relative" ref="dropdownRef">
    <button
      @click="isOpen = !isOpen"
      class="w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 flex items-center justify-center text-gray-400 hover:text-blue-600 transition-all relative"
    >
      <IconBell size="20" />
      <span class="absolute top-2.5 right-2.5 w-2 h-2 bg-blue-600 rounded-full border-2 border-white dark:border-gray-800"></span>
    </button>

    <div
      v-if="isOpen"
      class="absolute right-0 mt-3 w-80 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700 z-50 p-4"
    >
      <div class="flex items-center justify-between mb-4 px-2">
        <h3 class="font-bold text-gray-800 dark:text-white">Notifications</h3>
      </div>
      <div class="space-y-2">
        <div v-for="notif in notifications" :key="notif.id" class="flex gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer border border-transparent">
          <div :class="notif.type === 'success' ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'" class="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0">
            <IconCircleCheck v-if="notif.type === 'success'" size="16" />
            <IconTriangleExclamation v-else size="16" />
          </div>
          <div class="min-w-0">
            <p class="text-[11px] font-bold text-gray-800 dark:text-white">{{ notif.title }}</p>
            <p class="text-[10px] text-gray-500 dark:text-gray-400 truncate leading-relaxed">{{ notif.text }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
