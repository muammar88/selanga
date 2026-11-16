<script setup lang="ts">
import { IconChevronRight, IconCircle, IconX } from '@tabler/icons-vue';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useTabStore } from '../../../../../stores/useTabStore';
import type {
  Navigation,
  NavigationMenu,
  NavigationSubmenu,
  NavigationTab,
} from '@/types/navigation';
import { useSidebarStore } from '@/stores/sidebarStore';
import selangaLogo from '@/assets/images/brand/selanga-logo.png';
import { resolveNavigationIcon } from './navigationIcons';

const props = defineProps<{
  navigation: Navigation;
}>();

const tabStore = useTabStore();
const sidebarStore = useSidebarStore();
const expandedMenus = ref<Record<number, boolean>>({});
const browserRuntime = globalThis as unknown as {
  innerWidth?: number;
  addEventListener: (type: string, listener: (event: { key?: string }) => void) => void;
  removeEventListener: (type: string, listener: (event: { key?: string }) => void) => void;
};

const isMobileViewport = () => (browserRuntime.innerWidth ?? 1024) < 1024;

function findActiveLocation(navigation: Navigation, path: string) {
  if (!path) return null;

  for (const menu of navigation) {
    if (menu.tabs?.some((tab) => tab.path === path)) {
      return { menuId: menu.id, submenuId: null };
    }

    for (const submenu of menu.submenus ?? []) {
      if (submenu.tabs?.some((tab) => tab.path === path)) {
        return { menuId: menu.id, submenuId: submenu.id };
      }
    }
  }

  return null;
}

function navigationContainsPath(navigation: Navigation, path: string) {
  return Boolean(findActiveLocation(navigation, path));
}

const activeLocation = computed(() => findActiveLocation(props.navigation, tabStore.activeTabPath));
const activeMenuId = computed(() => activeLocation.value?.menuId ?? null);
const activeSubmenuId = computed(() => activeLocation.value?.submenuId ?? null);

const toggleMenu = (menuId: number) => {
  const isCurrentlyOpen = expandedMenus.value[menuId];

  Object.keys(expandedMenus.value).forEach((key) => {
    expandedMenus.value[Number(key)] = false;
  });

  if (!isCurrentlyOpen) {
    expandedMenus.value[menuId] = true;
  }
};

const openTabGroup = (tabs: NavigationTab[] | undefined) => {
  if (!tabs?.length) return;
  tabStore.addTab(tabs);
};

const handleMenuClick = (menu: NavigationMenu) => {
  if (menu.submenus && menu.submenus.length > 0) {
    toggleMenu(menu.id);
  } else {
    Object.keys(expandedMenus.value).forEach((key) => {
      expandedMenus.value[Number(key)] = false;
    });
    openTabGroup(menu.tabs);

    if (isMobileViewport()) {
      sidebarStore.closeSidebar();
    }
  }
};

const handleSubMenuClick = (submenu: NavigationSubmenu) => {
  openTabGroup(submenu.tabs);

  if (isMobileViewport()) {
    sidebarStore.closeSidebar();
  }
};

const openInitialTab = (navigation: Navigation) => {
  for (const menu of navigation) {
    if (menu.tabs?.length) {
      openTabGroup(menu.tabs);
      return;
    }

    for (const submenu of menu.submenus ?? []) {
      if (submenu.tabs?.length) {
        openTabGroup(submenu.tabs);
        return;
      }
    }
  }
};

watch(
  [() => props.navigation, () => tabStore.activeTabPath],
  ([navigation, activePath]) => {
    if (!navigation?.length) return;

    if (!activePath || !navigationContainsPath(navigation, activePath)) {
      openInitialTab(navigation);
    }

    const location = findActiveLocation(navigation, tabStore.activeTabPath);

    if (location) {
      Object.keys(expandedMenus.value).forEach((key) => {
        expandedMenus.value[Number(key)] = false;
      });
      expandedMenus.value[location.menuId] = true;
    }
  },
  { immediate: true },
);

const handleKeydown = (event: { key?: string }) => {
  if (event.key === 'Escape' && isMobileViewport()) {
    sidebarStore.closeSidebar();
  }
};

const handleResize = () => {
  if (isMobileViewport() && sidebarStore.isSidebarOpen) {
    sidebarStore.closeSidebar();
  }
};

onMounted(() => {
  browserRuntime.addEventListener('keydown', handleKeydown);
  browserRuntime.addEventListener('resize', handleResize);
});

onBeforeUnmount(() => {
  browserRuntime.removeEventListener('keydown', handleKeydown);
  browserRuntime.removeEventListener('resize', handleResize);
});
</script>

<template>
  <aside
    id="administrator-sidebar"
    class="sidebar-container bg-seulanga-navy w-[260px] max-w-[calc(100vw-1rem)] h-screen flex flex-col fixed left-0 top-0 z-50 overflow-hidden border-r border-white/5 shadow-2xl lg:shadow-none transition-transform duration-300 ease-in-out"
    :class="[sidebarStore.isSidebarOpen ? 'translate-x-0' : '-translate-x-full']"
  >
    <!-- Sidebar Header -->
    <div class="p-6 overflow-hidden border-b bg-white border-white/5">
      <div
        class="absolute -top-24 right-0 h-[220px] w-[220px] rounded-full bg-blue-400/20 blur-[100px] pointer-events-none"
      ></div>
      <div class="relative flex items-center gap-3 min-w-0">
        <img :src="selangaLogo" alt="Logo Selanga" class="w-11 h-11 object-contain" />
        <span class="text-seulanga-navy font-black text-base tracking-tight truncate"
          >Selanga-Panel</span
        >
        <button
          type="button"
          class="sidebar-close ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-seulanga-navy text-white transition-colors hover:bg-seulanga-blue lg:hidden"
          aria-label="Tutup navigasi administrator"
          @click="sidebarStore.closeSidebar"
        >
          <IconX size="18" aria-hidden="true" />
        </button>
      </div>
    </div>

    <!-- Navigation -->
    <nav
      class="flex-1 overflow-y-auto overflow-x-hidden py-4 px-4 space-y-2 no-scrollbar"
      aria-label="Navigasi administrator"
    >
      <div v-for="menu in navigation" :key="menu.id" class="space-y-1">
        <!-- Main Menu Item -->
        <button
          type="button"
          @click="handleMenuClick(menu)"
          class="sidebar-link w-full min-h-11 text-left flex items-center justify-between gap-2 px-3 py-2.5 rounded-md transition-all duration-200"
          :class="activeMenuId === menu.id ? 'active' : 'inactive'"
          :aria-expanded="menu.submenus?.length ? Boolean(expandedMenus[menu.id]) : undefined"
          :aria-controls="menu.submenus?.length ? `administrator-submenu-${menu.id}` : undefined"
          :aria-current="!menu.submenus?.length && activeMenuId === menu.id ? 'page' : undefined"
        >
          <div class="flex min-w-0 items-center gap-3">
            <component
              :is="resolveNavigationIcon(menu.icon)"
              class="shrink-0 text-sm w-5"
              size="18"
              aria-hidden="true"
            />
            <span class="min-w-0 truncate text-[13px] font-bold">{{ menu.name }}</span>
          </div>
          <IconChevronRight
            v-if="menu.submenus?.length"
            size="14"
            class="shrink-0 transition-transform duration-200"
            :class="expandedMenus[menu.id] ? 'rotate-90' : ''"
            aria-hidden="true"
          />
        </button>
        <transition name="submenu">
          <div
            v-if="menu.submenus?.length"
            v-show="expandedMenus[menu.id]"
            :id="`administrator-submenu-${menu.id}`"
            class="pl-7 space-y-1 overflow-hidden"
          >
            <button
              v-for="sub in menu.submenus"
              :key="sub.id"
              type="button"
              @click="handleSubMenuClick(sub)"
              class="sidebar-submenu-link w-full min-h-10 text-left px-3 py-2 rounded-md text-[12px] font-semibold transition-colors flex items-center gap-2"
              :class="
                activeSubmenuId === sub.id
                  ? 'active text-white bg-white/10'
                  : 'text-blue-100/80 hover:text-white hover:bg-white/5'
              "
              :aria-current="activeSubmenuId === sub.id ? 'page' : undefined"
            >
              <IconCircle size="8" stroke-width="3" class="shrink-0" aria-hidden="true" />
              <span class="min-w-0 truncate">{{ sub.name }}</span>
            </button>
          </div>
        </transition>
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

.sidebar-link.active:hover {
  background: #1d4ed8;
}

.sidebar-submenu-link.active {
  border-left: 2px solid #67e8f9;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
}

.sidebar-submenu-link.active:hover {
  background: rgba(255, 255, 255, 0.14);
}

.sidebar-link:focus-visible,
.sidebar-submenu-link:focus-visible,
.sidebar-close:focus-visible {
  outline: 2px solid #67e8f9;
  outline-offset: 2px;
}

.rotate-90 {
  transform: rotate(90deg);
}

.submenu-enter-active,
.submenu-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.submenu-enter-from,
.submenu-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
