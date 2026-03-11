<script setup lang="ts">
import { ref } from 'vue';
import DarkModeSwitcher from './DarkModeSwitcher.vue';
import DropdownMessage from './DropdownMessage.vue';
import DropdownNotification from './DropdownNotification.vue';
import DropdownUser from './DropdownUser.vue';
import ModalLogout from './ModalLogout.vue';
import ModalEditProfile from './ModalEditProfile.vue';

const showEditProfile = ref(false);
const showLogoutModal = ref(false);
</script>

<template>
  <header class="h-20 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-100 dark:border-gray-800 px-8 flex items-center justify-between sticky top-0 z-40">
    <!-- Left: Welcome Title -->
    <div class="hidden sm:block">
      <h2 class="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] mb-1">Management Portal</h2>
      <p class="text-sm font-bold text-gray-800 dark:text-white">Professional Admin Dashboard</p>
    </div>

    <!-- Right: Widgets -->
    <div class="flex items-center gap-2 lg:gap-4">
      <DarkModeSwitcher />
      <div class="w-px h-6 bg-gray-100 dark:bg-gray-800 mx-1"></div>
      <DropdownMessage />
      <DropdownNotification />
      <div class="w-px h-6 bg-gray-100 dark:bg-gray-800 mx-1"></div>
      <DropdownUser @open-profile="showEditProfile = true" />
      
      <!-- Logout Button (Triggers Modal) -->
      <button
        @click="showLogoutModal = true"
        class="w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all font-bold"
        title="Logout"
      >
        <font-awesome-icon :icon="['fas', 'right-from-bracket']" />
      </button>
    </div>

    <!-- Modals -->
    <ModalEditProfile :is-open="showEditProfile" @close="showEditProfile = false" />
    <ModalLogout :is-open="showLogoutModal" @close="showLogoutModal = false" />
  </header>
</template>
