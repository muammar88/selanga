<script setup lang="ts">
import { ref, computed } from 'vue';
import Sidebar from './Sidebar.vue';
import Tabs from './Tabs.vue';

interface Tab {
  id: number;
  name: string;
}

interface Submenu {
  id: number;
  name: string;
  icon?: string;
  tabs?: Tab[];
}

interface MenuItem {
  id: number;
  name: string;
  icon: string;
  submenus: Submenu[];
}

const props = defineProps<{
  navigation: MenuItem[];
}>();

const activeMenu = ref<MenuItem | null>(null);
const activeSubmenu = ref<Submenu | null>(null);
const activeTabId = ref<number | null>(null);

const handleSubmenuSelect = (submenu: Submenu) => {
  // Find the parent menu item for this submenu
  const parentMenu = props.navigation.find((m) => m.submenus.some((s) => s.id === submenu.id));

  if (parentMenu) {
    activeMenu.value = parentMenu;
  }

  activeSubmenu.value = submenu;
  if (submenu.tabs && submenu.tabs.length > 0) {
    activeTabId.value = submenu.tabs[0].id;
  } else {
    activeTabId.value = null;
  }
};

const handleMenuWithoutSubmenuSelect = (menu: MenuItem) => {
  activeMenu.value = menu;
  activeSubmenu.value = null;
  activeTabId.value = null;
};

const handleTabSelect = (tabId: number) => {
  activeTabId.value = tabId;
};

const currentTabs = computed(() => activeSubmenu.value?.tabs || []);

const activeTitle = computed(() => {
  if (activeSubmenu.value) return activeSubmenu.value.name;
  if (activeMenu.value) return activeMenu.value.name;
  return 'Dashboard';
});
</script>

<template>
  <div class="dashboard-wrapper">
    <!-- Sidebar -->
    <Sidebar
      :navigation="navigation"
      :active-menu-id="activeMenu?.id"
      :active-submenu-id="activeSubmenu?.id"
      @select-submenu="handleSubmenuSelect"
      @select-menu-without-submenu="handleMenuWithoutSubmenuSelect"
    />

    <!-- Main Content -->
    <main class="dashboard-main">
      <!-- Top Header -->
      <header class="dashboard-header">
        <div class="flex items-center gap-4">
          <div>
            <h2 class="font-display font-black text-xl text-[#0f2155] leading-none">
              {{ activeTitle }}
            </h2>
            <p
              v-if="activeSubmenu"
              class="text-[10px] font-black text-gray-300 uppercase tracking-[0.2em] mt-1.5"
            >
              Active Module
            </p>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <!-- Search -->
          <div
            class="hidden lg:flex items-center gap-2 bg-gray-50 rounded-xl px-4 py-2.5 border border-gray-100 w-64"
          >
            <font-awesome-icon :icon="['fas', 'magnifying-glass']" class="text-gray-300 text-xs" />
            <input
              type="text"
              placeholder="Search..."
              class="bg-transparent text-sm text-gray-600 outline-none w-full font-medium placeholder:text-gray-300"
            />
          </div>
          <!-- Notifications -->
          <button class="header-action-btn">
            <font-awesome-icon :icon="['fas', 'bell']" />
          </button>
          <!-- Calendar -->
          <button class="header-action-btn">
            <font-awesome-icon :icon="['fas', 'calendar']" />
          </button>
        </div>
      </header>

      <!-- Dynamic Tabs -->
      <Tabs :tabs="currentTabs" :active-tab-id="activeTabId" @select-tab="handleTabSelect" />

      <!-- Content Area -->
      <div class="dashboard-content">
        <slot
          :active-submenu="activeSubmenu"
          :active-tab-id="activeTabId"
          :active-menu="activeMenu"
        >
          <!-- Default Placeholder -->
          <div class="content-placeholder">
            <div
              class="w-24 h-24 rounded-[2rem] bg-blue-50 flex items-center justify-center text-blue-400 text-3xl mb-6"
            >
              <font-awesome-icon :icon="['fas', activeSubmenu?.icon || 'layer-group']" />
            </div>
            <h3 class="font-display font-black text-2xl text-[#0f2155] mb-2">
              {{ activeSubmenu ? activeSubmenu.name : 'Welcome, Admin!' }}
            </h3>
            <p class="text-gray-400 text-sm max-w-sm font-medium leading-relaxed">
              {{
                activeSubmenu
                  ? `You are viewing the ${activeSubmenu.name} module.`
                  : 'Select a module from the sidebar to start managing.'
              }}
            </p>
          </div>
        </slot>
      </div>
    </main>
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}

.dashboard-wrapper {
  min-height: 100vh;
  background: #f8faff;
  display: flex;
  font-family: 'Satoshi', sans-serif;
}

.dashboard-main {
  flex: 1;
  margin-left: 18rem;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.dashboard-header {
  height: 4.5rem;
  border-bottom: 1px solid #f1f5f9;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  padding: 0 2rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: sticky;
  top: 0;
  z-index: 30;
}

.header-action-btn {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 0.75rem;
  background: #f8faff;
  border: 1px solid #f1f5f9;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #9ca3af;
  font-size: 0.8125rem;
  transition: all 0.2s ease;
  cursor: pointer;
}
.header-action-btn:hover {
  background: #eff6ff;
  color: #2563eb;
  border-color: #dbeafe;
}

.dashboard-content {
  flex: 1;
  padding: 1.75rem 2rem;
}

.content-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 12rem);
  text-align: center;
}
</style>
