<script setup lang="ts">
import { useSidebarStore } from '@/stores/sidebarStore';
import { useSekolahStore } from '@/stores/sekolahStore';
import { provideSchoolDashboardTheme } from '@/composables/useSchoolDashboardTheme';
import type { Navigation } from '@/types/navigation';
import type { Sekolah } from '@/types/sekolah';
import { createSchoolThemeStyle } from '@/utils/schoolBranding';
import ContentViews from './widgets/Content/ContentViews.vue';
import HeaderArea from './widgets/Header/HeaderArea.vue';
import ModalEditProfile from './widgets/Header/ModalEditProfile.vue';
import ModalLogout from './widgets/Header/ModalLogout.vue';
import SidebarArea from './widgets/Sidebar/SidebarArea.vue';
const sidebarStore = useSidebarStore();
const sekolahStore = useSekolahStore();

import { computed, ref } from 'vue';
defineProps<{
  navigation: Navigation;
  sekolah?: Sekolah;
}>();

const showEditProfile = ref(false);
const showLogoutModal = ref(false);
const themeStyle = computed(() =>
  createSchoolThemeStyle(
    sekolahStore.pageMeta.primary_color,
    sekolahStore.pageMeta.secondary_color,
  ),
);
provideSchoolDashboardTheme(themeStyle);
</script>
<template>
  <div
    data-dashboard-theme
    class="flex h-screen bg-gray-50 dark:bg-gray-950 overflow-hidden font-satoshi"
    :style="themeStyle"
  >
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
      class="school-dashboard-content-panel flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out"
      :class="[sidebarStore.isSidebarOpen ? 'lg:ml-[260px]' : 'ml-0']"
    >
      <HeaderArea @open-profile="showEditProfile = true" @open-logout="showLogoutModal = true" />
      <ContentViews :navigation="navigation" />
    </div>
    <!-- Global Modals -->
    <ModalEditProfile
      :is-open="showEditProfile"
      :theme-style="themeStyle"
      @close="showEditProfile = false"
    />
    <ModalLogout
      :is-open="showLogoutModal"
      :theme-style="themeStyle"
      @close="showLogoutModal = false"
    />
  </div>
</template>

<style>
:is([data-dashboard-theme], .school-dashboard-theme-scope) .school-theme-primary-action {
  border-color: var(--school-secondary);
  background: var(--school-secondary);
  color: var(--school-on-secondary);
}

:is([data-dashboard-theme], .school-dashboard-theme-scope)
  .school-theme-primary-action:hover:not(:disabled) {
  border-color: var(--school-secondary-hover);
  background: var(--school-secondary-hover);
  color: var(--school-on-secondary);
}

:is([data-dashboard-theme], .school-dashboard-theme-scope)
  .school-theme-primary-action:focus-visible {
  outline: 3px solid var(--school-secondary-border);
  outline-offset: 2px;
}

:is([data-dashboard-theme], .school-dashboard-theme-scope) .school-theme-primary-action:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

:is([data-dashboard-theme], .school-dashboard-theme-scope) .school-theme-accent {
  color: var(--school-secondary-ink);
}

:is([data-dashboard-theme], .school-dashboard-theme-scope) .school-theme-accent-bg {
  background: var(--school-secondary);
  color: var(--school-on-secondary);
}

:is([data-dashboard-theme], .school-dashboard-theme-scope) .school-theme-accent-soft {
  background: color-mix(in srgb, var(--school-secondary) 12%, transparent);
  color: var(--school-secondary-ink);
}

.dark :is([data-dashboard-theme], .school-dashboard-theme-scope) .school-theme-accent {
  color: var(--school-secondary-ink-dark);
}

:is([data-dashboard-theme], .school-dashboard-theme-scope) .group:hover .school-hover-accent {
  color: var(--school-secondary-ink);
}

:is([data-dashboard-theme], .school-dashboard-theme-scope)
  .group:focus-within
  .school-focus-accent {
  color: var(--school-secondary-ink);
}

.dark :is([data-dashboard-theme], .school-dashboard-theme-scope) .group:hover .school-hover-accent,
.dark
  :is([data-dashboard-theme], .school-dashboard-theme-scope)
  .group:focus-within
  .school-focus-accent {
  color: var(--school-secondary-ink-dark);
}

.dark :is([data-dashboard-theme], .school-dashboard-theme-scope) .school-theme-accent-soft {
  color: var(--school-secondary-ink-dark);
}
</style>
