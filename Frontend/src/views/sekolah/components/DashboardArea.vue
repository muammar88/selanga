<script setup lang="ts">
import SidebarArea from './widgets/Sidebar/SidebarArea.vue';
import HeaderArea from './widgets/Header/HeaderArea.vue';
import ContentViews from './widgets/Content/ContentViews.vue';
import ModalEditProfile from './widgets/Header/ModalEditProfile.vue';
import ModalLogout from './widgets/Header/ModalLogout.vue';
import type { Navigation } from '@/types/navigation';
import type { Sekolah } from '@/types/sekolah';
import { ref } from 'vue';

defineProps<{
  navigation: Navigation[];
  sekolah: Sekolah;
}>();

const showEditProfile = ref(false);
const showLogoutModal = ref(false);
</script>
<template>
  <div class="flex h-screen bg-gray-50 dark:bg-gray-950 overflow-hidden font-sans">
    <!-- Sidebar -->
    <SidebarArea :navigation="navigation" :sekolah="sekolah" />

    <!-- Right Content -->
    <div class="flex-1 flex flex-col min-w-0 ml-[260px]">
      <HeaderArea @open-profile="showEditProfile = true" @open-logout="showLogoutModal = true" />
      <ContentViews :navigation="navigation" />
    </div>
    <!-- Global Modals -->
    <ModalEditProfile :is-open="showEditProfile" @close="showEditProfile = false" />
    <ModalLogout :is-open="showLogoutModal" @close="showLogoutModal = false" />
  </div>
</template>
