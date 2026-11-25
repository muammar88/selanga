<script setup lang="ts">
import type { Navigation } from '@/types/navigation';
import { resolveTablerIcon } from '@/utils/tablerIcon';
import { computed, ref, watch } from 'vue';
import { useTabStore } from '../../../../../stores/useTabStore';
import { tabComponents } from '../../registry/tabComponents';

const props = defineProps<{
  navigation: Navigation;
}>();

const tabStore = useTabStore();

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

const breadcrumb = computed(() => {
  const path = tabStore.activeTabPath;

  for (const menu of props.navigation) {
    const menuTab = menu.tabs?.find((tab) => tab.path === path);

    if (menuTab) {
      return [menu.name];
    }

    for (const sub of menu.submenus ?? []) {
      const tab = sub.tabs?.find((item) => item.path === path);

      if (tab) {
        return [menu.name, sub.name];
      }
    }
  }

  return [];
});

const prevBreadcrumb = ref<string[]>([]);
const changedIndex = ref(-1);

watch(
  breadcrumb,
  (newVal) => {
    changedIndex.value = -1;

    const max = Math.max(prevBreadcrumb.value.length, newVal.length);

    for (let i = 0; i < max; i++) {
      if (prevBreadcrumb.value[i] !== newVal[i]) {
        changedIndex.value = i;
        break;
      }
    }

    prevBreadcrumb.value = [...newVal];
  },
  { immediate: true },
);
</script>

<template>
  <div class="flex-1 flex flex-col min-h-0 bg-[#F9FAFB] dark:bg-gray-950">
    <div
      class="flex bg-gray-200 justify-start gap-2 px-6 py-2 text-xs text-gray-500 dark:bg-gray-900 dark:border-gray-800"
    >
      <template v-for="(item, index) in breadcrumb" :key="`${item}-${index}`">
        <span
          :class="[
            index === breadcrumb.length - 1 ? 'text-gray-900 dark:text-white font-semibold' : '',
            index >= changedIndex && changedIndex !== -1 ? 'animate-fade-in' : '',
          ]"
        >
          {{ item }}
        </span>

        <span
          v-if="index < breadcrumb.length - 1"
          class="text-gray-400"
          :class="index >= changedIndex ? 'animate-fade-in' : ''"
        >
          /
        </span>
      </template>
    </div>
    <!-- Main Tab Bar -->
    <div
      class="flex items-center bg-gray-50 gap-1 dark:bg-gray-900 dark:border-gray-800 px-4 pt-2 overflow-x-auto no-scrollbar scroll-smooth shadow-sm z-10"
      role="tablist"
      aria-label="Tab sekolah"
    >
      <button
        v-for="tab in tabStore.getTab"
        :key="tab.id"
        :id="`sekolah-tab-${tab.id}`"
        type="button"
        @click="setActiveTab(tab.path)"
        role="tab"
        :aria-selected="tabStore.activeTabPath === tab.path"
        aria-controls="sekolah-tabpanel"
        :aria-label="tab.name"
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

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.animate-fade-in {
  animation: fadeIn 0.5s ease;
}
</style>
