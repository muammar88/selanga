import { defineStore } from 'pinia';
import type { Tab } from '@/types/tab';

function normalizeTabs(value: Tab[]) {
  const nextTabs: Tab[] = [];

  for (const tab of value) {
    const existingIndex = nextTabs.findIndex((item) => item.path === tab.path);

    if (existingIndex >= 0) {
      nextTabs[existingIndex] = { ...nextTabs[existingIndex], ...tab };
    } else {
      nextTabs.push({ ...tab });
    }
  }

  return nextTabs;
}

export const useTabStore = defineStore('tabs', {
  state: () => ({ tabs: [] as Tab[], activeTabPath: '' as string }),
  actions: {
    addTab(value: Tab[]) {
      const nextTabs = normalizeTabs(value);

      this.tabs = nextTabs;
      this.activeTabPath = nextTabs[0]?.path ?? '';
    },
    syncActiveTabGroup(value: Tab[]) {
      const nextTabs = normalizeTabs(value);
      const activePathIsValid = nextTabs.some((tab) => tab.path === this.activeTabPath);

      this.tabs = nextTabs;

      if (!activePathIsValid) {
        this.activeTabPath = nextTabs[0]?.path ?? '';
      }
    },
    clearTab() {
      this.tabs = [];
      this.activeTabPath = '';
    },
    setActiveTab(tabPath: string) {
      if (tabPath === this.activeTabPath) return;
      if (!this.tabs.some((tab) => tab.path === tabPath)) return;

      this.activeTabPath = tabPath;
    },
  },
  getters: {
    getTab: (state) => state.tabs,
  },
});
