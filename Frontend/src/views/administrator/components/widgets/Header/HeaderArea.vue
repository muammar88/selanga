<script setup lang="ts">
import DropdownUser from './DropdownUser.vue';
import { useSidebarStore } from '@/stores/sidebarStore';
const sidebarStore = useSidebarStore();

const emit = defineEmits<{
  (e: 'open-profile'): void;
  (e: 'open-two-factor'): void;
  (e: 'open-logout'): void;
}>();
</script>

<template>
  <header
    class="min-h-16 shrink-0 py-3 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-4 lg:px-8 flex items-center justify-between gap-3 sticky top-0 z-40"
  >
    <div class="flex min-w-0 items-center gap-3">
      <!-- Sidebar Toggle Button -->
      <button
        type="button"
        @click="sidebarStore.toggleSidebar"
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-600 transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-seulanga-blue focus-visible:ring-offset-2 dark:text-gray-300 dark:hover:bg-gray-800 dark:focus-visible:ring-offset-gray-900"
        aria-controls="administrator-sidebar"
        :aria-expanded="Boolean(sidebarStore.isSidebarOpen)"
        :aria-label="
          sidebarStore.isSidebarOpen
            ? 'Tutup navigasi administrator'
            : 'Buka navigasi administrator'
        "
      >
        <font-awesome-icon :icon="['fas', sidebarStore.isSidebarOpen ? 'xmark' : 'bars']" />
      </button>

      <p class="hidden sm:block min-w-0 truncate text-sm font-semibold text-gray-800 dark:text-gray-100">
        Administrator Selanga
      </p>
    </div>

    <!-- Right: Widgets -->
    <div class="flex shrink-0 items-center gap-2 lg:gap-4">
      <DropdownUser
        @open-profile="emit('open-profile')"
        @open-two-factor="emit('open-two-factor')"
        @logout="emit('open-logout')"
      />
    </div>
  </header>
</template>
