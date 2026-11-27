<script setup lang="ts">
import SessionInfoBar from '@/components/Session/SessionInfoBar.vue';
import { useAuthStore } from '@/stores/authStore';
import type { Navigation } from '@/types/navigation';
import { resolveTablerIcon } from '@/utils/tablerIcon';
import { buildNavigationBreadcrumb } from '@/utils/sessionInfo';
import { computed, nextTick } from 'vue';
import { useTabStore } from '../../../../../stores/useTabStore';
import { tabComponents } from '../../registry/tabComponents';

const props = defineProps<{
  navigation: Navigation;
}>();

const tabStore = useTabStore();
const authStore = useAuthStore();

const setActiveTab = (tabPath: string) => {
  tabStore.setActiveTab(tabPath);
};

const activeTab = computed(() =>
  tabStore.getTab.find((tab) => tab.path === tabStore.activeTabPath),
);
const activeComponent = computed(() => tabComponents[tabStore.activeTabPath]);
const activeTabButtonId = computed(() =>
  activeTab.value ? `sekolah-tab-${activeTab.value.id}` : undefined,
);

function handleTabKeydown(event: KeyboardEvent, index: number) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();

  const tabs = tabStore.getTab;
  let nextIndex = index;
  if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
  if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
  if (event.key === 'Home') nextIndex = 0;
  if (event.key === 'End') nextIndex = tabs.length - 1;

  const nextTab = tabs[nextIndex];
  if (!nextTab) return;
  tabStore.setActiveTab(nextTab.path);
  void nextTick(() => {
    if (tabStore.activeTabPath === nextTab.path) {
      document.getElementById(`sekolah-tab-${nextTab.id}`)?.focus();
    }
  });
}

const breadcrumb = computed(() =>
  buildNavigationBreadcrumb(
    props.navigation,
    tabStore.activeTabPath,
    activeTab.value?.name,
  ),
);
</script>

<template>
  <div class="flex-1 flex flex-col min-h-0 bg-[#F9FAFB] dark:bg-gray-950">
    <SessionInfoBar :role="authStore.user?.role" :breadcrumb="breadcrumb" />
    <!-- Main Tab Bar -->
    <div
      class="flex items-center bg-[#F9FAFB] gap-1 dark:bg-gray-950 dark:border-gray-800 px-4 pt-2 overflow-x-auto no-scrollbar scroll-smooth shadow-sm z-10"
      role="tablist"
      aria-label="Tab sekolah"
    >
      <button
        v-for="(tab, index) in tabStore.getTab"
        :key="tab.id"
        :id="`sekolah-tab-${tab.id}`"
        type="button"
        @click="setActiveTab(tab.path)"
        role="tab"
        :aria-selected="tabStore.activeTabPath === tab.path"
        aria-controls="sekolah-tabpanel"
        :tabindex="tabStore.activeTabPath === tab.path ? 0 : -1"
        :aria-label="tab.name"
        @keydown="handleTabKeydown($event, index)"
        class="school-tab-button group relative flex items-center gap-2 px-5 py-2.5 text-[11px] font-medium font-black uppercase tracking-wider rounded-t-xl transition-all duration-300 cursor-pointer border-x border-t -mb-[1px]"
        :class="tabStore.activeTabPath === tab.path ? 'school-tab-active' : 'school-tab-inactive'"
      >
        <component :is="resolveTablerIcon(tab.icon)" v-if="tab.icon" size="14" aria-hidden="true" />
        <span class="hidden sm:inline whitespace-nowrap">{{ tab.name }}</span>
        <!-- Active Indicator -->
        <div
          v-if="tabStore.activeTabPath === tab.path"
          class="school-tab-indicator absolute bottom-0 left-3 right-3 h-0.5 rounded-full"
        ></div>
      </button>
    </div>
    <!-- Content Area -->
    <div
      id="sekolah-tabpanel"
      role="tabpanel"
      :aria-labelledby="activeTabButtonId"
      class="flex-1 overflow-y-auto relative no-scrollbar bg-white"
    >
      <transition name="fade" mode="out-in">
        <component
          :is="activeComponent ?? tabComponents['notFound']"
          :key="tabStore.activeTabPath || 'sekolah-fallback'"
        />
      </transition>
    </div>
  </div>
</template>
<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}

.school-tab-active {
  background: var(--school-secondary);
  border-color: var(--school-secondary-border);
  color: var(--school-on-secondary);
  box-shadow: 0 -4px 12px -8px var(--school-secondary);
}

.school-tab-inactive {
  background: #ffffff;
  border-color: transparent;
  color: #6b7280;
}

.school-tab-inactive:hover {
  background: #f3f4f6;
  color: var(--school-secondary-ink);
}

.school-tab-active:focus-visible,
.school-tab-inactive:focus-visible {
  outline: 2px solid var(--school-secondary-ink);
  outline-offset: -2px;
}

.school-tab-indicator {
  background: var(--school-on-secondary);
  opacity: 0.55;
  box-shadow: 0 0 10px var(--school-secondary-border);
}

:global(.dark) .school-tab-inactive {
  background: #1f2937;
  color: #9ca3af;
}

:global(.dark) .school-tab-inactive:hover {
  background: #374151;
  color: #ffffff;
}

:global(.dark) .school-tab-active:focus-visible,
:global(.dark) .school-tab-inactive:focus-visible {
  outline-color: var(--school-secondary-ink-dark);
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

@keyframes fadeInLeft {
  from {
    opacity: 0;
    transform: translateX(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.animate-fade-in-left {
  animation: fadeInLeft 0.5s ease-out;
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
