<script setup lang="ts">
import SessionInfoBar from '@/components/Session/SessionInfoBar.vue';
import { useAuthStore } from '@/stores/authStore';
import { buildNavigationBreadcrumb } from '@/utils/sessionInfo';
import { resolveTablerIcon } from '@/utils/tablerIcon';
import { computed } from 'vue';
import { useTabStore } from '../../../../../stores/useTabStore';
import { tabComponents } from '../../registry/tabComponents';
import type { Navigation } from '@/types/navigation';

const props = defineProps<{
  navigation: Navigation;
}>();

const tabStore = useTabStore();
const authStore = useAuthStore();

const setActiveTab = (tabPath: string) => {
  tabStore.setActiveTab(tabPath);
};

const activeTab = computed(() => {
  return tabStore.getTab.find((tab) => tab.path === tabStore.activeTabPath);
});

const activeComponent = computed(() => tabComponents[tabStore.activeTabPath]);
const hasNoGroupAccess = computed(
  () =>
    authStore.user?.systemRole === 'GROUP_USER' &&
    tabStore.getTab.length === 0,
);
const activeTabButtonId = computed(() =>
  activeTab.value ? `administrator-tab-${activeTab.value.id}` : undefined,
);

const fallbackProps = computed(() => {
  if (activeComponent.value) return {};

  return {
    featureName: activeTab.value?.name ?? 'Modul Administrator',
    requestedPath: tabStore.activeTabPath,
  };
});

const breadcrumb = computed(() =>
  buildNavigationBreadcrumb(
    props.navigation,
    tabStore.activeTabPath,
    activeTab.value?.name,
  ),
);
const sessionMessage = computed(() =>
  authStore.user
    ? {
        opening: 'Masuk sebagai Administrator Platform.',
        detail: '',
      }
    : undefined,
);
</script>

<template>
  <div class="flex-1 flex flex-col min-h-0 bg-gray dark:bg-gray-900">
    <SessionInfoBar
      :breadcrumb="breadcrumb"
      :session-message="sessionMessage"
    />
    <!-- Main Tab Bar -->
    <div
      class="flex items-center bg-gray gap-1 dark:bg-gray-900 dark:border-gray-800 px-4 pt-2 overflow-x-auto no-scrollbar scroll-smooth shadow-sm z-10"
      role="tablist"
      aria-label="Tab administrator"
    >
      <!-- Breadcrumb -->
      <button
        v-for="tab in tabStore.getTab"
        :key="tab.id"
        :id="`administrator-tab-${tab.id}`"
        type="button"
        @click="setActiveTab(tab.path)"
        role="tab"
        :aria-selected="tabStore.activeTabPath === tab.path"
        aria-controls="administrator-tabpanel"
        class="group relative flex items-center gap-2 px-5 py-2.5 text-[11px] font-black uppercase tracking-wider rounded-t-xl transition-all duration-300 cursor-pointer border-x border-t -mb-[1px]"
        :class="
          tabStore.activeTabPath === tab.path
            ? 'bg-seulanga-navy dark:bg-gray-950 border-gray-100 dark:border-gray-800 text-white shadow-[0_-4px_10px_rgba(37,99,235,0.05)]'
            : 'bg-white dark:bg-gray-800 border-transparent text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
        "
      >
        <component
          :is="resolveTablerIcon(tab.icon)"
          v-if="tab.icon"
          size="14"
          class="shrink-0"
          aria-hidden="true"
        />
        <span class="whitespace-nowrap">{{ tab.name }}</span>
        <!-- Active Indicator -->
        <div
          v-if="tabStore.activeTabPath === tab.path"
          class="absolute bottom-0 left-3 right-3 h-0.5 bg-gray-600 rounded-full shadow-[0_0_10px_rgba(37,99,235,0.5)]"
        ></div>
      </button>
    </div>
    <!-- Content Area -->
    <div
      id="administrator-tabpanel"
      role="tabpanel"
      :aria-labelledby="activeTabButtonId"
      class="flex-1 overflow-y-auto relative no-scrollbar bg-white"
    >
      <transition name="fade" mode="out-in">
        <section
          v-if="hasNoGroupAccess"
          class="flex min-h-64 flex-col items-center justify-center p-8 text-center"
        >
          <h2 class="text-2xl font-black text-seulanga-navy dark:text-white">
            Belum ada akses
          </h2>
          <p class="mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
            Akun Anda aktif, tetapi grup belum memiliki tab fitur yang diizinkan.
            Hubungi ADMINISTRATOR Platform untuk mengatur akses grup.
          </p>
        </section>
        <component
          v-else
          :is="activeComponent ?? tabComponents['notFound']"
          :key="tabStore.activeTabPath || 'administrator-fallback'"
          :navigation="navigation"
          v-bind="fallbackProps"
        />
      </transition>
    </div>
  </div>
</template>
<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.fade-enter-active,
.fade-leave-active {
  transition: all 0.2s ease;
}
.fade-enter-from {
  opacity: 0;
  transform: translateY(4px);
}
.fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@keyframes fadeUpIn {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fade-up-in {
  animation: fadeUpIn 0.4s ease-out;
}

</style>
