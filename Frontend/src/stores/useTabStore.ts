import { defineStore } from 'pinia';
import type { Tab } from '@/types/tab';

export const useTabStore = defineStore('tabs', {
  state: () => ({ tabs: [] as Tab[], activeTabPath: '' as string }),
  actions: {
    addTab(value: Tab[]) {
      if (!value.length) return;

      const nextTabs: Tab[] = [];

      for (const tab of value) {
        const existingIndex = nextTabs.findIndex((item) => item.path === tab.path);

        if (existingIndex >= 0) {
          nextTabs[existingIndex] = { ...nextTabs[existingIndex], ...tab };
        } else {
          nextTabs.push(tab);
        }
      }

      this.tabs = nextTabs;
      this.activeTabPath = value[0].path ?? this.activeTabPath;
    },
    clearTab() {
      this.tabs = [];
      this.activeTabPath = '';
    },
    setActiveTab(tabPath: string) {
      this.activeTabPath = tabPath;
    },
  },
  getters: {
    getTab: (state) => state.tabs,
  },
});
