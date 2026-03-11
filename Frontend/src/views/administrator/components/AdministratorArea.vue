<script setup lang="ts">
import SidebarArea from './widgets/Sidebar/SidebarArea.vue';
import HeaderArea from './widgets/Header/HeaderArea.vue';
import ContentViews from './widgets/Content/ContentViews.vue';

defineProps<{
  navigation: any[];
}>();
</script>

<template>
  <div class="flex h-screen bg-gray-50 dark:bg-gray-950 overflow-hidden font-sans">
    <!-- Sidebar -->
    <SidebarArea :navigation="navigation" />

    <!-- Right Content -->
    <div class="flex-1 flex flex-col min-w-0 ml-[260px]">
      <HeaderArea />
      <ContentViews :navigation="navigation" />
    </div>
  </div>
</template>

<style>
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');

body {
  font-family: 'DM Sans', sans-serif;
}
</style>
