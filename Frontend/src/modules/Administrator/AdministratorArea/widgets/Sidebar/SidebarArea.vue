<script setup lang="ts">
import { ref } from 'vue';
import { useTabStore } from '../../../../../stores/useTabStore';

const props = defineProps<{
  navigation: any[];
}>();

const tabStore = useTabStore();
const expandedMenus = ref<Record<number, boolean>>({});

const toggleMenu = (menuId: number) => {
  const isCurrentlyOpen = expandedMenus.value[menuId];
  // Collapse ALL menus first (accordion)
  Object.keys(expandedMenus.value).forEach((key) => {
    expandedMenus.value[Number(key)] = false;
  });
  // Then toggle the clicked one
  if (!isCurrentlyOpen) {
    expandedMenus.value[menuId] = true;
  }
};

const handleMenuClick = (menu: any) => {
  if (menu.submenus && menu.submenus.length > 0) {
    toggleMenu(menu.id);
  } else {
    // Standalone menu (like Dashboard)
    Object.keys(expandedMenus.value).forEach((key) => {
      expandedMenus.value[Number(key)] = false;
    });
    openTab(menu);
  }
};

const openTab = (item: any) => {
  tabStore.openTab({
    id: item.path,
    title: item.name,
    icon: item.icon,
    component: item.path,
    tabs: item.tabs,
    closable: item.path !== 'dashboard',
  });
};
</script>

<template>
  <aside
    class="sidebar-container bg-seulanga-navy w-[260px] h-screen flex flex-col fixed left-0 top-0 z-50 border-r border-white/5"
  >
    <!-- Sidebar Header -->
    <div class="p-6">
      <div class="flex items-center gap-3">
        <img src="/logo-blue.png" alt="Logo" class="w-8 h-8 object-contain brightness-200" />
        <span class="text-white font-black text-lg tracking-tight">Seulanga</span>
      </div>
    </div>

    <!-- Navigation -->
    <nav class="flex-1 overflow-y-auto py-4 px-4 space-y-2 no-scrollbar">
      <div v-for="menu in navigation" :key="menu.id" class="space-y-1">
        <!-- Main Menu Item -->
        <button
          @click="handleMenuClick(menu)"
          class="sidebar-link w-full text-left flex items-center justify-between px-3 py-2.5 rounded-xl transition-all duration-200"
          :class="tabStore.activeTabId === menu.path ? 'active' : 'inactive'"
        >
          <div class="flex items-center gap-3">
            <font-awesome-icon :icon="['fas', menu.icon]" class="text-sm w-5" />
            <span class="text-[13px] font-bold">{{ menu.name }}</span>
          </div>
          <font-awesome-icon
            v-if="menu.submenus && menu.submenus.length > 0"
            :icon="['fas', 'angle-right']"
            class="text-[10px] transition-transform duration-200"
            :class="expandedMenus[menu.id] ? 'rotate-90' : ''"
          />
        </button>

        <!-- Submenus (Accordion) -->
        <div
          v-if="menu.submenus && menu.submenus.length > 0"
          v-show="expandedMenus[menu.id]"
          class="pl-9 space-y-1 overflow-hidden transition-all duration-300"
        >
          <button
            v-for="sub in menu.submenus"
            :key="sub.id"
            @click="openTab(sub)"
            class="w-full text-left px-3 py-2 rounded-lg text-[12px] font-semibold transition-colors"
            :class="
              tabStore.activeTabId === sub.path
                ? 'text-white bg-white/10'
                : 'text-blue-200/50 hover:text-white hover:bg-white/5'
            "
          >
            {{ sub.name }}
          </button>
        </div>
      </div>
    </nav>

    <!-- Footer -->
    <div class="p-4 border-t border-white/5">
      <div class="bg-white/5 rounded-xl p-3 flex items-center gap-3">
        <div
          class="w-8 h-8 rounded-lg bg-seulanga-blue flex items-center justify-center text-xs font-bold text-white shadow-lg shadow-blue-500/20"
        >
          AD
        </div>
        <div class="flex-1 min-w-0">
          <p class="text-[11px] font-bold text-white truncate">Administrator</p>
          <p class="text-[9px] text-blue-200/40 truncate uppercase tracking-widest font-black">
            Main Server
          </p>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.sidebar-link.inactive {
  color: rgba(191, 219, 254, 0.6); /* blue-soft with opacity */
}
.sidebar-link.inactive:hover {
  background: rgba(255, 255, 255, 0.05);
  color: #ffffff;
}
.sidebar-link.active {
  background: #2563eb; /* seulanga-blue */
  color: #ffffff;
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
}

.rotate-90 {
  transform: rotate(90deg);
}
</style>
