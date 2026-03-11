<script setup lang="ts">
import { computed } from 'vue';
import { useTabStore } from '../../../../../stores/useTabStore';
import { tabComponents } from '../../registry/tabComponents';

const tabStore = useTabStore();

const activeTab = computed(() => {
  return tabStore.openedTabs.find((t) => t.id === tabStore.activeTabId);
});

const closeTab = (tabId: string) => {
  tabStore.closeTab(tabId);
};

const setActiveTab = (tabId: string) => {
  tabStore.setActiveTab(tabId);
};

const setSubTab = (subTabId: string | number) => {
  if (tabStore.activeTabId) {
    tabStore.setSubTab(tabStore.activeTabId, subTabId);
  }
};
</script>

<template>
  <div class="flex-1 flex flex-col min-h-0 bg-[#F9FAFB] dark:bg-gray-950">
    <!-- Main Tab Bar -->
    <div
      class="flex items-center gap-1 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-4 pt-2 overflow-x-auto no-scrollbar scroll-smooth shadow-sm z-10"
    >
      <div
        v-for="tab in tabStore.openedTabs"
        :key="tab.id"
        @click="setActiveTab(tab.id)"
        class="group relative flex items-center gap-2 px-5 py-2.5 text-[11px] font-black uppercase tracking-wider rounded-t-xl transition-all duration-300 cursor-pointer border-x border-t -mb-[1px]"
        :class="
          tabStore.activeTabId === tab.id
            ? 'bg-[#F9FAFB] dark:bg-gray-950 border-gray-100 dark:border-gray-800 text-blue-600 shadow-[0_-4px_10px_rgba(37,99,235,0.05)]'
            : 'bg-gray-50/50 dark:bg-gray-800/50 border-transparent text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
        "
      >
        <font-awesome-icon v-if="tab.icon" :icon="['fas', tab.icon]" class="text-[10px]" />
        <span class="whitespace-nowrap">{{ tab.title }}</span>

        <!-- Close Button -->
        <button
          v-if="tab.closable !== false"
          @click.stop="closeTab(tab.id)"
          class="ml-2 p-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"
          :class="tabStore.activeTabId === tab.id ? 'opacity-100' : ''"
        >
          <font-awesome-icon :icon="['fas', 'xmark']" class="text-[10px]" />
        </button>

        <!-- Active Indicator -->
        <div
          v-if="tabStore.activeTabId === tab.id"
          class="absolute bottom-0 left-3 right-3 h-0.5 bg-blue-600 rounded-full shadow-[0_0_10px_rgba(37,99,235,0.5)]"
        ></div>
      </div>
    </div>

    <!-- Secondary Sub-Tab Bar (if hierarchy tabs exist) -->
    <div
      v-if="activeTab?.tabs && activeTab.tabs.length > 0"
      class="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-6 py-3 flex items-center gap-2 overflow-x-auto no-scrollbar"
    >
      <button
        v-for="sub in activeTab.tabs"
        :key="sub.id"
        @click="setSubTab(sub.path)"
        class="px-5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all duration-200 border"
        :class="
          activeTab.activeSubTabId === sub.path
            ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-500/20'
            : 'bg-transparent border-gray-100 dark:border-gray-800 text-gray-500 hover:border-blue-200 dark:hover:border-blue-800'
        "
      >
        {{ sub.name }}
      </button>
    </div>

    <!-- Content Area -->
    <div class="flex-1 overflow-y-auto relative no-scrollbar">
      <transition name="fade" mode="out-in">
        <div :key="`${tabStore.activeTabId}-${activeTab?.activeSubTabId}`" class="h-full">
          <component
            :is="tabComponents[activeTab?.id || 'dashboard']"
            :sub-tab="activeTab?.activeSubTabId"
          />
        </div>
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
</style>
