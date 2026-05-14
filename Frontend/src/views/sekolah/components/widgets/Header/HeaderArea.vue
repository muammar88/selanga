<script setup lang="ts">
import DropdownUser from './DropdownUser.vue';
import { useSekolahStore } from '@/stores/sekolahStore';
import { useSidebarStore } from '@/stores/sidebarStore';
import { IconMenu2, IconX, IconLogout } from '@tabler/icons-vue';
const sidebarStore = useSidebarStore();
const sekolahStore = useSekolahStore();
const emit = defineEmits<{
  (e: 'open-profile'): void;
  (e: 'open-logout'): void;
}>();
</script>

<template>
  <header
    class=" bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-100 dark:border-gray-800 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-40"
    style="height: 4.30rem"
  >
    <div class="absolute inset-0 dot-pattern opacity-10 pointer-events-none"></div>
    <div
      class="absolute -top-40 -right-40 w-[700px] h-[700px] bg-blue-400/20 rounded-full blur-[120px] pointer-events-none"
    ></div>
    <div
      class="absolute bottom-0 -left-40 w-[500px] h-[500px] bg-blue-900/40 rounded-full blur-[100px] pointer-events-none"
    ></div>
    <div
      class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[900px] bg-blue-700/10 rounded-full blur-[150px] pointer-events-none"
    ></div>

    <div class="flex items-center gap-4">
      <!-- Sidebar Toggle Button -->
      <button
        @click="sidebarStore.toggleSidebar"
        class="w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all z-50"
      >
        <IconX v-if="sidebarStore.isSidebarOpen" size="20" />
        <IconMenu2 v-else size="20" />
      </button>

      <!-- Left: Welcome Title -->
      <div class="hidden sm:block">
        <h2 class="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.3em] mb-0">
          Selanga Management Portal
        </h2>

        <div class="flex items-center gap-2">
          <p class="text-sm font-medium text-gray-800 dark:text-white">Berlangganan Sampai:</p>
          <p class="text-sm font-medium text-green-600 dark:text-white">
            {{ sekolahStore.pageMeta.subscription_end_at }}
          </p>
        </div>
      </div>
    </div>

    <!-- Right: Widgets -->
    <div class="flex items-center gap-2 lg:gap-4">
      <DropdownUser @open-profile="emit('open-profile')" />
      <!-- Logout Button (Triggers Modal) -->
      <button
        @click="emit('open-logout')"
        class="w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all font-bold"
        title="Logout"
      >
        <IconLogout size="20" />
      </button>
    </div>
  </header>
</template>
<style>
.dot-pattern {
  background-image: radial-gradient(circle, #000000 1.5px, transparent 1.5px);
  background-size: 28px 28px;
}
</style>
