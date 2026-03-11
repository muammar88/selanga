<script setup lang="ts">
import { ref, useTemplateRef } from 'vue';
import { onClickOutside } from '@vueuse/core';

const isOpen = ref(false);
const dropdownRef = useTemplateRef<HTMLElement>('dropdownRef');

onClickOutside(dropdownRef, () => {
  isOpen.value = false;
});

const emit = defineEmits(['openProfile']);
</script>

<template>
  <div class="relative" ref="dropdownRef">
    <button
      @click="isOpen = !isOpen"
      class="flex items-center gap-3 p-1 rounded-2xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-all border border-transparent hover:border-gray-100 dark:hover:border-gray-600"
    >
      <div class="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-xs font-black text-white shadow-lg shadow-blue-200/50">
        AD
      </div>
      <div class="hidden lg:block text-left pr-2">
        <p class="text-[11px] font-bold text-gray-800 dark:text-white leading-none">Super Admin</p>
        <p class="text-[9px] text-gray-400 mt-1 uppercase tracking-widest font-black">Main Server</p>
      </div>
      <font-awesome-icon :icon="['fas', 'angle-down']" class="text-[10px] text-gray-400 pr-1" />
    </button>

    <div
      v-if="isOpen"
      class="absolute right-0 mt-3 w-56 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700 z-50 overflow-hidden"
    >
      <div class="p-4 border-b border-gray-100 dark:border-gray-700">
        <p class="text-xs font-bold text-gray-800 dark:text-white">Administrator</p>
        <p class="text-[10px] text-gray-400">admin@selanga.id</p>
      </div>
      <div class="p-2">
        <button
          @click="emit('openProfile'); isOpen = false"
          class="w-full flex items-center gap-3 p-2.5 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
        >
          <font-awesome-icon :icon="['fas', 'user-gear']" class="w-4" />
          Edit Profile
        </button>
        <button
          class="w-full flex items-center gap-3 p-2.5 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
        >
          <font-awesome-icon :icon="['fas', 'shield-halved']" class="w-4" />
          Security Settings
        </button>
      </div>
    </div>
  </div>
</template>
