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
    class="sidebar-container isolate w-[260px] h-screen flex flex-col fixed left-0 top-0 z-50 border-r transition-transform duration-300 ease-in-out"
    :class="[sidebarStore.isSidebarOpen ? 'translate-x-0' : '-translate-x-full']"
  >
    <!-- Header -->
    <div class="relative z-20 px-6 pt-3 pb-3 border-b sidebar-border">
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

    <main class="sidebar-main">
      <!-- Decorative building image behind navigation -->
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

      <!-- Navigation -->
      <nav class="relative z-10 flex-1 min-h-0 overflow-y-auto overflow-x-hidden no-scrollbar">
        <div class="sidebar-menu-surface py-4 px-4 space-y-2">
          <div class="px-3 mb-2 mt-2">
            <h3
              class="sidebar-muted text-[10px] font-semibold font-black uppercase tracking-[0.2em]"
            >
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
              :aria-current="
                !menu.submenus?.length && activeMenuId === menu.id ? 'page' : undefined
              "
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
        </div>
      </nav>
    </main>

    <!-- Footer -->
    <footer class="sidebar-profile-footer relative z-20 shrink-0">
      <div class="sidebar-panel sidebar-profile-row flex min-h-14 items-center gap-3 px-4 py-2">
        <div
          class="sidebar-avatar flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold tracking-wide"
        >
          AD
        </div>

        <div class="flex min-w-0 flex-1 flex-col gap-0.5">
          <p class="sidebar-title truncate text-xs leading-4 font-semibold">Administrator</p>

          <p class="sidebar-muted truncate text-[10px] leading-[14px] font-medium tracking-wide">
            Main Server
          </p>
        </div>
      </div>
    </footer>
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
  isolation: isolate;
}

.sidebar-decoration {
  background: var(--school-sidebar-glow);
}

.sidebar-main {
  position: relative;
  display: flex;
  flex: 1;
  min-height: 0;
}

.sidebar-menu-surface {
  position: relative;
  isolation: isolate;
}

.sidebar-menu-surface::before {
  position: absolute;
  inset: 0;
  z-index: -1;
  content: '';
  background: linear-gradient(
    to bottom,
    color-mix(in srgb, var(--school-secondary-sidebar-start) 94%, transparent) 0%,
    color-mix(in srgb, var(--school-secondary-sidebar-end) 76%, transparent) 68%,
    color-mix(in srgb, var(--school-secondary-sidebar-end) 44%, transparent) 88%,
    transparent 100%
  );
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
  -webkit-mask-image: linear-gradient(
    to bottom,
    #000 0%,
    #000 72%,
    rgb(0 0 0 / 0.65) 88%,
    transparent 100%
  );
  mask-image: linear-gradient(
    to bottom,
    #000 0%,
    #000 72%,
    rgb(0 0 0 / 0.65) 88%,
    transparent 100%
  );
  pointer-events: none;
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

.sidebar-profile-footer {
  background: var(--school-secondary-sidebar-end);
}

.sidebar-panel {
  background: transparent;
}

.sidebar-building-image {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 0;
  width: 100%;
  max-height: 100%;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  opacity: 0;
  pointer-events: none;
  visibility: hidden;
  -webkit-mask-image: linear-gradient(
    to bottom,
    transparent 0%,
    transparent 15%,
    rgb(0 0 0 / 0.1) 30%,
    rgb(0 0 0 / 0.45) 50%,
    #000 75%,
    #000 100%
  );
  mask-image: linear-gradient(
    to bottom,
    transparent 0%,
    transparent 15%,
    rgb(0 0 0 / 0.1) 30%,
    rgb(0 0 0 / 0.45) 50%,
    #000 75%,
    #000 100%
  );
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
}

.sidebar-building-image.is-loaded {
  opacity: 1;
  visibility: visible;
}

.sidebar-building-image::after {
  position: absolute;
  inset: 0;
  z-index: 1;
  content: '';
  background:
    linear-gradient(
      to bottom,
      var(--school-secondary-sidebar-start) 0%,
      color-mix(in srgb, var(--school-secondary-sidebar-start) 84%, transparent) 15%,
      color-mix(in srgb, var(--school-secondary-sidebar-start) 44%, transparent) 34%,
      transparent 55%
    ),
    linear-gradient(
      to top,
      color-mix(in srgb, var(--school-secondary-sidebar-end) 18%, transparent) 0%,
      transparent 32%
    );
  pointer-events: none;
}

.sidebar-building-image img {
  position: absolute;
  inset: 0;
  z-index: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  user-select: none;
  pointer-events: none;
}

.sidebar-link {
  text-shadow: 0 1px 2px rgb(0 0 0 / 0.35);
}

.sidebar-link.active,
.sidebar-link.inactive:hover {
  text-shadow: none;
}

.sidebar-avatar {
  background: transparent;
  border: 1px solid color-mix(in srgb, var(--school-on-secondary) 24%, transparent);
  color: var(--school-on-secondary);
  box-shadow: none;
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

.sidebar-sublink {
  background: color-mix(in srgb, var(--school-secondary-sidebar-end) 88%, transparent);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
  color: var(--school-on-secondary);
  text-shadow: none;
}

.sidebar-sublink.active {
  background: color-mix(in srgb, var(--school-secondary-active) 94%, transparent);
  color: var(--school-on-secondary);
}

.sidebar-sublink.inactive {
  color: var(--school-on-secondary);
}

.sidebar-sublink.inactive:hover {
  background: color-mix(in srgb, var(--school-secondary-sidebar-end) 96%, transparent);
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
