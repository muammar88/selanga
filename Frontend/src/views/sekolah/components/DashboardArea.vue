<script setup lang="ts">
import { useSidebarStore } from '@/stores/sidebarStore';
import type { Navigation } from '@/types/navigation';
import type { Sekolah } from '@/types/sekolah';
import ContentViews from './widgets/Content/ContentViews.vue';
import HeaderArea from './widgets/Header/HeaderArea.vue';
import ModalEditProfile from './widgets/Header/ModalEditProfile.vue';
import ModalLogout from './widgets/Header/ModalLogout.vue';
import SidebarArea from './widgets/Sidebar/SidebarArea.vue';
const sidebarStore = useSidebarStore();

import { ref } from 'vue';
defineProps<{
  navigation: Navigation[];
  sekolah: Sekolah;
}>();

const showEditProfile = ref(false);
const showLogoutModal = ref(false);
</script>
<template>
  <div class="flex h-screen bg-gray-50 dark:bg-gray-950 overflow-hidden font-satoshi">
    <!-- Sidebar -->
    <SidebarArea :navigation="navigation" :sekolah="sekolah" />

    <!-- Overlay for mobile -->
    <div
      v-if="sidebarStore.isSidebarOpen"
      @click="sidebarStore.closeSidebar"
      class="fixed inset-0 bg-black/50 z-40 lg:hidden transition-opacity duration-300"
    ></div>

    <!-- Right Content -->
    <div
      class="flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out"
      :class="[sidebarStore.isSidebarOpen ? 'lg:ml-[260px]' : 'ml-0']"
    >
      <HeaderArea @open-profile="showEditProfile = true" @open-logout="showLogoutModal = true" />
      <ContentViews :navigation="navigation" />
    </div>
    <!-- Global Modals -->
    <ModalEditProfile :is-open="showEditProfile" @close="showEditProfile = false" />
    <ModalLogout :is-open="showLogoutModal" @close="showLogoutModal = false" />
  </div>
</template>
