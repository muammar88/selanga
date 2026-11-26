<script setup lang="ts">
import { IconChevronRight } from '@tabler/icons-vue';
import { useSekolahStore } from '@/stores/sekolahStore';
import { useSidebarStore } from '@/stores/sidebarStore';
import type {
  Navigation,
  NavigationMenu,
  NavigationSubmenu,
  NavigationTab,
} from '@/types/navigation';
import type { Sekolah } from '@/types/sekolah';
import { findInitialTabGroup, findNavigationLocation } from '@/utils/tabNavigation';
import { getSchoolLogoUrl } from '@/utils/schoolBranding';
import { resolveTablerIcon } from '@/utils/tablerIcon';
import { computed, ref, watch } from 'vue';
import { useTabStore } from '../../../../../stores/useTabStore';
import selangaLogo from '@/assets/images/brand/selanga-logo.png';
import { resolveApiMediaUrl } from '@/config/config';

const props = defineProps<{
  navigation: Navigation;
  sekolah?: Sekolah;
}>();

const tabStore = useTabStore();
const sidebarStore = useSidebarStore();
const expandedMenus = ref<Record<number, boolean>>({});
const sekolahStore = useSekolahStore();
const activeLocation = computed(() =>
  findNavigationLocation(props.navigation, tabStore.activeTabPath),
);
const activeMenuId = computed(() => activeLocation.value?.menu.id ?? null);
const activeSubmenuId = computed(() => activeLocation.value?.submenu?.id ?? null);
const schoolLogoUrl = computed(() => getSchoolLogoUrl(sekolahStore.pageMeta?.logo, selangaLogo));
const sidebarBuildingImageUrl = computed(() =>
  resolveApiMediaUrl(sekolahStore.pageMeta?.meta?.sidebar_building_image),
);
const sidebarBuildingImageLoaded = ref(false);
const sidebarBuildingImageFailed = ref(false);

watch(
  sidebarBuildingImageUrl,
  () => {
    sidebarBuildingImageLoaded.value = false;
    sidebarBuildingImageFailed.value = false;
  },
  { immediate: true },
);

const handleSidebarBuildingImageLoad = () => {
  sidebarBuildingImageLoaded.value = true;
};

const handleSidebarBuildingImageError = () => {
  sidebarBuildingImageFailed.value = true;
  sidebarBuildingImageLoaded.value = false;
};

const toggleMenu = (menuId: number) => {
  const isCurrentlyOpen = expandedMenus.value[menuId];

  // Collapse all menus first
  Object.keys(expandedMenus.value).forEach((key) => {
    expandedMenus.value[Number(key)] = false;
  });

  // Open selected menu
  if (!isCurrentlyOpen) {
    expandedMenus.value[menuId] = true;
  }
};

const handleMenuClick = (menu: NavigationMenu) => {
  if (menu.submenus && menu.submenus.length > 0) {
    toggleMenu(menu.id);
  } else {
    Object.keys(expandedMenus.value).forEach((key) => {
      expandedMenus.value[Number(key)] = false;
    });

    openTabGroup(menu.tabs);

    if (window.innerWidth < 1024) {
      sidebarStore.closeSidebar();
    }
  }
};

const handleSubMenuClick = (submenu: NavigationSubmenu) => {
  openTabGroup(submenu.tabs);

  if (window.innerWidth < 1024) {
    sidebarStore.closeSidebar();
  }
};

const openTabGroup = (tabs: NavigationTab[] | undefined) => {
  tabStore.requestTabGroup(tabs ?? []);
};

watch(
  () => props.navigation,
  (navigation) => {
    if (!navigation?.length) {
      tabStore.clearTab();
      expandedMenus.value = {};
      return;
    }

    const location = findNavigationLocation(navigation, tabStore.activeTabPath);

    if (location) {
      tabStore.syncActiveTabGroup(location.tabs);
    } else {
      const initialTabs = findInitialTabGroup(navigation);

      if (initialTabs) {
        openTabGroup(initialTabs);
      } else {
        tabStore.clearTab();
      }
    }
  },
  { immediate: true },
);

watch(
  activeLocation,
  (location) => {
    if (!location) {
      expandedMenus.value = {};
      return;
    }

    expandedMenus.value = { [location.menu.id]: true };
  },
  { immediate: true },
);
</script>

<template>
  <aside
    class="sidebar-container w-[260px] h-screen flex flex-col fixed left-0 top-0 z-50 border-r transition-transform duration-300 ease-in-out"
    :class="[sidebarStore.isSidebarOpen ? 'translate-x-0' : '-translate-x-full']"
  >
    <!-- Header -->
    <div class="px-6 pt-3 pb-3 border-b sidebar-border">
      <div
        class="sidebar-decoration absolute -top-40 -right-40 w-[700px] h-[700px] rounded-full blur-[120px] pointer-events-none"
      ></div>

      <div class="flex items-center gap-2">
        <div class="w-11 h-11 rounded-2xl flex items-center justify-center overflow-hidden">
          <img
            :src="schoolLogoUrl"
            :alt="
              sekolahStore.pageMeta?.logo && sekolahStore.pageMeta?.logo !== 'default.webp'
                ? `Logo ${sekolahStore.pageMeta?.title}`
                : 'Logo Selanga'
            "
            class="w-10 h-10 object-contain"
          />
        </div>
        <div class="flex flex-col min-w-0">
          <h1 class="sidebar-title font-semibold text-sm tracking-tight truncate">
            {{ sekolah?.name ?? '-' }}
          </h1>
          <p class="sidebar-muted text-[10px] uppercase tracking-widest font-medium truncate">
            Sistem Sekolah
          </p>
        </div>
      </div>
    </div>

    <!-- Navigation -->
    <nav class="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-4 px-4 space-y-2 no-scrollbar">
      <div class="px-3 mb-2 mt-2">
        <h3 class="sidebar-muted text-[10px] font-semibold font-black uppercase tracking-[0.2em]">
          Menu Utama
        </h3>
      </div>

      <div v-for="menu in navigation" :key="menu.id" class="space-y-1">
        <!-- Main Menu -->
        <button
          type="button"
          @click="handleMenuClick(menu)"
          class="sidebar-link w-full text-left flex items-center justify-between px-3 py-2.5 rounded-lg transition-all duration-200"
          :class="activeMenuId === menu.id ? 'active' : 'inactive'"
          :aria-expanded="menu.submenus?.length ? Boolean(expandedMenus[menu.id]) : undefined"
          :aria-controls="menu.submenus?.length ? `sekolah-submenu-${menu.id}` : undefined"
          :aria-current="!menu.submenus?.length && activeMenuId === menu.id ? 'page' : undefined"
        >
          <div class="flex items-center gap-3">
            <component
              :is="resolveTablerIcon(menu.icon)"
              class="w-5"
              size="18"
              aria-hidden="true"
            />

            <span class="text-[13px] font-medium">
              {{ menu.name }}
            </span>
          </div>

          <IconChevronRight
            v-if="menu.submenus && menu.submenus.length > 0"
            size="14"
            class="transition-transform duration-300"
            :class="expandedMenus[menu.id] ? 'rotate-90' : ''"
            aria-hidden="true"
          />
        </button>

        <!-- Animated Submenu -->
        <transition name="submenu">
          <div
            v-if="menu.submenus && menu.submenus.length > 0 && expandedMenus[menu.id]"
            :id="`sekolah-submenu-${menu.id}`"
            class="pl-8 space-y-1 overflow-hidden"
          >
            <button
              v-for="sub in menu.submenus"
              :key="sub.id"
              type="button"
              @click="handleSubMenuClick(sub)"
              class="sidebar-sublink w-full text-left px-3 py-2 rounded-md text-[12px] font-medium transition-colors flex items-center gap-2"
              :class="activeSubmenuId === sub.id ? 'active' : 'inactive'"
              :aria-current="activeSubmenuId === sub.id ? 'page' : undefined"
            >
              <component
                :is="resolveTablerIcon(sub.icon)"
                class="shrink-0"
                size="16"
                aria-hidden="true"
              />

              <span class="min-w-0 truncate">{{ sub.name }}</span>
            </button>
          </div>
        </transition>
      </div>
    </nav>

    <!-- Footer -->
    <div class="p-4 border-t sidebar-border shrink-0">
      <div
        v-if="sidebarBuildingImageUrl && !sidebarBuildingImageFailed"
        class="sidebar-building-image"
        :class="{ 'is-loaded': sidebarBuildingImageLoaded }"
        aria-hidden="true"
      >
        <img
          :key="sidebarBuildingImageUrl"
          :src="sidebarBuildingImageUrl"
          alt=""
          draggable="false"
          @load="handleSidebarBuildingImageLoad"
          @error="handleSidebarBuildingImageError"
        />
      </div>
      <div class="sidebar-panel rounded-xl p-3 flex items-center gap-3">
        <div
          class="sidebar-avatar w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shadow-lg"
        >
          AD
        </div>

        <div class="flex-1 min-w-0">
          <p class="sidebar-title text-[11px] font-medium truncate">Administrator</p>

          <p
            class="sidebar-muted text-[9px] truncate uppercase tracking-widest font-medium font-black"
          >
            Main Server
          </p>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.sidebar-container {
  background: linear-gradient(
    to bottom,
    var(--school-secondary-sidebar-start),
    var(--school-secondary-sidebar-end)
  );
  border-color: var(--school-sidebar-border);
  color: var(--school-on-secondary);
}

.sidebar-decoration {
  background: var(--school-sidebar-glow);
}

.sidebar-title {
  color: var(--school-on-secondary);
}

.sidebar-muted {
  color: var(--school-sidebar-muted);
}

.sidebar-border {
  border-color: var(--school-sidebar-border);
}

.sidebar-panel {
  background: var(--school-sidebar-subtle);
}

.sidebar-building-image {
  width: min(180px, 100%);
  height: 0;
  margin: 0 auto;
  overflow: hidden;
  border-radius: 7px;
  opacity: 0;
  pointer-events: none;
}

.sidebar-building-image.is-loaded {
  height: auto;
  margin-bottom: 12px;
  opacity: 1;
}

.sidebar-building-image img {
  display: block;
  width: auto;
  max-width: 180px;
  height: auto;
  max-height: 90px;
  margin: 0 auto;
  object-fit: contain;
  filter: blur(3px);
  opacity: 0.35;
  user-select: none;
}

.sidebar-avatar {
  background: var(--school-secondary-active);
  color: var(--school-on-secondary);
  box-shadow: 0 10px 20px -12px var(--school-sidebar-glow);
}

.no-scrollbar::-webkit-scrollbar {
  display: none;
}

.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.sidebar-link.inactive {
  color: var(--school-sidebar-muted);
}

.sidebar-link.inactive:hover {
  background: var(--school-sidebar-hover);
  color: var(--school-on-secondary);
}

.sidebar-link.active {
  background: var(--school-secondary-active);
  color: var(--school-on-secondary);
}

.sidebar-link:focus-visible,
.sidebar-sublink:focus-visible {
  outline: 2px solid var(--school-on-secondary);
  outline-offset: 2px;
}

.sidebar-sublink.active {
  background: var(--school-sidebar-subtle);
  color: var(--school-on-secondary);
}

.sidebar-sublink.inactive {
  color: var(--school-sidebar-muted);
}

.sidebar-sublink.inactive:hover {
  background: var(--school-sidebar-hover);
  color: var(--school-on-secondary);
}

.rotate-90 {
  transform: rotate(90deg);
}

/* Submenu Animation */
.submenu-enter-active,
.submenu-leave-active {
  transition: all 0.25s ease;
}

.submenu-enter-from,
.submenu-leave-to {
  opacity: 0;
  transform: translateY(-8px);
  max-height: 0;
}

.submenu-enter-to,
.submenu-leave-from {
  opacity: 1;
  transform: translateY(0);
  max-height: 500px;
}

@media (max-height: 680px) {
  .sidebar-building-image {
    display: none;
  }
}
</style>
