<script setup lang="ts">
import * as Icons from '@tabler/icons-vue';
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';
import { useSidebarStore } from '@/stores/sidebarStore';
import type { Navigation } from '@/types/navigation';
import type { Sekolah } from '@/types/sekolah';
import { ref, watch } from 'vue';
import { useTabStore } from '../../../../../stores/useTabStore';
import selangaLogo from '@/assets/images/brand/selanga-logo.png';

const props = defineProps<{
  navigation: Navigation[];
  sekolah: Sekolah;
}>();

const tabStore = useTabStore();
const sidebarStore = useSidebarStore();
const expandedMenus = ref<Record<number, boolean>>({});
const activeMenu = ref('');
const activeSubMenu = ref('');
const sekolahStore = useSekolahStore();

const getIcon = (iconName: string) => {
  if (!iconName) return Icons.IconQuestionMark;

  const pascalName =
    'Icon' +
    iconName
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join('');

  return (Icons as any)[pascalName] || Icons.IconQuestionMark;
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

const handleMenuClick = (menu: any) => {
  if (menu.submenus && menu.submenus.length > 0) {
    toggleMenu(menu.id);
  } else {
    Object.keys(expandedMenus.value).forEach((key) => {
      expandedMenus.value[Number(key)] = false;
    });

    openTab(menu);
    activeMenu.value = menu.name;
    activeSubMenu.value = '';

    if (window.innerWidth < 1024) {
      sidebarStore.closeSidebar();
    }
  }
};

const handleSubMenuClick = (item: any, menu: any) => {
  openTab(item);

  activeMenu.value = menu.name;
  activeSubMenu.value = item.name;

  if (window.innerWidth < 1024) {
    sidebarStore.closeSidebar();
  }
};

const openTab = (item: any) => {
  tabStore.addTab(item.tabs);
};

watch(
  () => props.navigation,
  (navigate) => {
    if (!navigate || navigate.length === 0) return;

    if (navigate[0].submenus && navigate[0].submenus.length > 0) {
      expandedMenus.value[navigate[0].id] = true;

      openTab(navigate[0].submenus[0]);
      activeMenu.value = navigate[0].name;
      activeSubMenu.value = navigate[0].submenus[0].name;
    } else {
      openTab(navigate[0]);
      activeMenu.value = navigate[0].name;
    }
  },
  { immediate: true },
);
</script>

<template>
  <aside
    class="sidebar-container bg-gradient-to-b from-seulanga-navy via-[#132238] to-[#1f4bab] w-[260px] h-screen flex flex-col fixed left-0 top-0 z-50 border-r border-white/5 transition-transform duration-300 ease-in-out"
    :class="[sidebarStore.isSidebarOpen ? 'translate-x-0' : '-translate-x-full']"
  >
    <!-- Header -->
    <div class="px-6 pt-3 pb-3 border-b border-white/5">
      <div
        class="absolute -top-40 -right-40 w-[700px] h-[700px] bg-blue-400/20 rounded-full blur-[120px] pointer-events-none"
      ></div>

      <div class="flex items-center gap-2">
        <div class="w-11 h-11 rounded-2xl flex items-center justify-center overflow-hidden">
          <img
            :src="
              sekolahStore.pageMeta?.logo && sekolahStore.pageMeta?.logo !== 'default.webp'
                ? API_URL + `/public/sekolah/logo/${sekolahStore.pageMeta?.logo}`
                : selangaLogo
            "
            :alt="
              sekolahStore.pageMeta?.logo && sekolahStore.pageMeta?.logo !== 'default.webp'
                ? `Logo ${sekolahStore.pageMeta?.title}`
                : 'Logo Selanga'
            "
            class="w-10 h-10 object-contain"
          />
        </div>
        <div class="flex flex-col min-w-0">
          <h1 class="text-white font-semibold text-sm tracking-tight truncate">
            {{ sekolah?.name ?? '-' }}
          </h1>
          <p class="text-blue-200/50 text-[10px] uppercase tracking-widest font-medium truncate">
            Sistem Sekolah
          </p>
        </div>
      </div>
    </div>

    <!-- Navigation -->
    <nav class="flex-1 overflow-y-auto py-4 px-4 space-y-2 no-scrollbar">
      <div class="px-3 mb-2 mt-2">
        <h3
          class="text-[10px] font-semibold font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em]"
        >
          Menu Utama
        </h3>
      </div>

      <div v-for="menu in navigation" :key="menu.id" class="space-y-1">
        <!-- Main Menu -->
        <button
          @click="handleMenuClick(menu)"
          class="sidebar-link w-full text-left flex items-center justify-between px-3 py-2.5 rounded-lg transition-all duration-200"
          :class="activeMenu === menu.name ? 'active' : 'inactive'"
        >
          <div class="flex items-center gap-3">
            <component :is="getIcon(menu.icon)" class="w-5" size="18" />

            <span class="text-[13px] font-medium">
              {{ menu.name }}
            </span>
          </div>

          <Icons.IconChevronRight
            v-if="menu.submenus && menu.submenus.length > 0"
            size="14"
            class="transition-transform duration-300"
            :class="expandedMenus[menu.id] ? 'rotate-90' : ''"
          />
        </button>

        <!-- Animated Submenu -->
        <transition name="submenu">
          <div
            v-if="menu.submenus && menu.submenus.length > 0 && expandedMenus[menu.id]"
            class="pl-8 space-y-1 overflow-hidden"
          >
            <button
              v-for="sub in menu.submenus"
              :key="sub.id"
              @click="handleSubMenuClick(sub, menu)"
              class="w-full text-left px-3 py-2 rounded-md text-[12px] font-medium transition-colors flex items-center gap-2"
              :class="
                activeSubMenu === sub.name
                  ? 'text-white bg-white/10'
                  : 'text-blue-200/50 hover:text-white hover:bg-white/5'
              "
            >
              <Icons.IconCircle size="8" stroke-width="3" />

              <span>{{ sub.name }}</span>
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
          <p class="text-[11px] font-medium text-white truncate">Administrator</p>

          <p
            class="text-[9px] text-blue-200/40 truncate uppercase tracking-widest font-medium font-black"
          >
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
  color: rgba(191, 219, 254, 0.6);
}

.sidebar-link.inactive:hover {
  background: rgba(255, 255, 255, 0.05);
  color: #ffffff;
}

.sidebar-link.active {
  background: #2563eb;
  color: #ffffff;
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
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
</style>
