import { defineStore } from 'pinia';
import type { Tab } from '@/types/tab';

type NavigationGuard = (commit: () => void) => boolean;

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
  state: () => ({
    tabs: [] as Tab[],
    activeTabPath: '' as string,
    navigationGuard: null as NavigationGuard | null,
  }),
  actions: {
    addTab(value: Tab[]) {
      const nextTabs = normalizeTabs(value);

      this.tabs = nextTabs;
      this.activeTabPath = nextTabs[0]?.path ?? '';
    },
    requestTabGroup(value: Tab[]) {
      const nextTabs = normalizeTabs(value);
      const commit = () => {
        this.tabs = nextTabs;
        this.activeTabPath = nextTabs[0]?.path ?? '';
      };

      if (this.navigationGuard && !this.navigationGuard(commit)) return false;
      commit();
      return true;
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
      if (tabPath === this.activeTabPath) return false;
      if (!this.tabs.some((tab) => tab.path === tabPath)) return false;

      const commit = () => {
        if (this.tabs.some((tab) => tab.path === tabPath)) {
          this.activeTabPath = tabPath;
        }
      };
      if (this.navigationGuard && !this.navigationGuard(commit)) return false;
      commit();
      return true;
    },
    registerNavigationGuard(guard: NavigationGuard) {
      this.navigationGuard = guard;
      return () => {
        if (this.navigationGuard === guard) this.navigationGuard = null;
      };
    },
  },
  getters: {
    getTab: (state) => state.tabs,
  },
});
