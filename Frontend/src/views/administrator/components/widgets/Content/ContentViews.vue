<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useTabStore } from '../../../../../stores/useTabStore';
import { tabComponents } from '../../registry/tabComponents';
import type { Navigation } from '@/types/navigation';

const props = defineProps<{
  navigation: Navigation;
}>();

const tabStore = useTabStore();

const setActiveTab = (tabPath: string) => {
  tabStore.setActiveTab(tabPath);
};

const activeTab = computed(() => {
  return tabStore.getTab.find((tab) => tab.path === tabStore.activeTabPath);
});

const activeComponent = computed(() => tabComponents[tabStore.activeTabPath]);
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
        <font-awesome-icon v-if="tab.icon" :icon="['fas', tab.icon]" class="text-[10px]" />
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
        <component
          :is="activeComponent ?? tabComponents['notFound']"
          :key="tabStore.activeTabPath || 'administrator-fallback'"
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
