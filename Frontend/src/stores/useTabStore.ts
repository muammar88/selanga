import { defineStore } from 'pinia';

export interface Tab {
  id: string;
  title: string;
  icon?: string;
  component: string;
  closable?: boolean;
  tabs?: { id: number; name: string; path: string }[];
  activeSubTabId?: string | number | null;
}

export const useTabStore = defineStore('tabs', {
  state: () => ({
    openedTabs: [
      { id: 'dashboard', title: 'Dashboard', icon: 'table-cells-large', component: 'dashboard', closable: false }
    ] as Tab[],
    activeTabId: 'dashboard'
  }),
  
  actions: {
    setActiveTab(tabId: string) {
      this.activeTabId = tabId;
    },
    
    setSubTab(mainTabId: string, subTabId: string | number) {
      const tab = this.openedTabs.find(t => t.id === mainTabId);
      if (tab) {
        tab.activeSubTabId = subTabId;
      }
    },
    
    openTab(tab: Tab) {
      const exists = this.openedTabs.find(t => t.id === tab.id);
      if (!exists) {
        this.openedTabs.push({ 
          ...tab, 
          closable: tab.closable ?? true,
          activeSubTabId: tab.tabs && tab.tabs.length > 0 ? tab.tabs[0].path : null
        });
      }
      this.activeTabId = tab.id;
    },
    
    closeTab(tabId: string) {
      const index = this.openedTabs.findIndex(t => t.id === tabId);
      if (index === -1) return;
      
      const tabToClose = this.openedTabs[index];
      if (tabToClose.closable === false) return;
      
      this.openedTabs.splice(index, 1);
      
      // If we closed the active tab, switch to another one
      if (this.activeTabId === tabId) {
        if (this.openedTabs.length > 0) {
          const nextIndex = Math.min(index, this.openedTabs.length - 1);
          this.activeTabId = this.openedTabs[nextIndex].id;
        }
      }
    }
  }
});
