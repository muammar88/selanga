<script setup lang="ts">
import { ref, watch } from 'vue';
import selangaLogo from '@/assets/images/brand/selanga-logo.png';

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
  activeMenuId?: number | null;
  activeSubmenuId?: number | null;
}>();

const emit = defineEmits<{
  (e: 'select-submenu', submenu: Submenu): void;
  (e: 'select-menu-without-submenu', menu: MenuItem): void;
}>();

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

const handleMenuClick = (menu: MenuItem) => {
  if (menu.submenus.length > 0) {
    toggleMenu(menu.id);
  } else {
    // Collapse all when clicking a standalone menu
    Object.keys(expandedMenus.value).forEach((key) => {
      expandedMenus.value[Number(key)] = false;
    });
    emit('select-menu-without-submenu', menu);
  }
};

const handleSubmenuClick = (submenu: Submenu) => {
  emit('select-submenu', submenu);
};

// Auto-expand menus that contain the active submenu
watch(
  () => props.activeSubmenuId,
  (newId) => {
    if (newId) {
      for (const menu of props.navigation) {
        if (menu.submenus.some((s) => s.id === newId)) {
          expandedMenus.value[menu.id] = true;
        }
      }
    }
  },
  { immediate: true },
);

const isMenuActive = (menu: MenuItem) => {
  if (menu.submenus.length === 0) return menu.id === props.activeMenuId;
  return menu.submenus.some((s) => s.id === props.activeSubmenuId);
};
</script>

<template>
  <aside class="sidebar-container">
    <!-- Logo Header -->
    <div class="sidebar-header">
      <router-link to="/" class="flex items-center gap-3 group">
        <div class="w-10 h-10 flex-shrink-0 rounded-xl overflow-hidden">
          <img
            :src="selangaLogo"
            alt="Logo Selanga"
            class="w-full h-full object-contain group-hover:scale-110 transition-transform duration-300"
          />
        </div>
        <div class="min-w-0">
          <span
            class="font-display font-black text-lg tracking-tight text-[#0f2155] block leading-none"
            >Selanga</span
          >
          <span class="text-[9px] font-black uppercase tracking-[0.2em] text-blue-400/60"
            >Administrator</span
          >
        </div>
      </router-link>
    </div>

    <!-- Navigation -->
    <nav class="sidebar-nav">
      <div class="px-5 mb-4">
        <p class="text-[9px] font-black uppercase tracking-[0.25em] text-gray-300 ml-1">
          Navigation
        </p>
      </div>

      <div class="px-3 space-y-1">
        <div v-for="menu in navigation" :key="menu.id">
          <!-- Menu Item -->
          <button
            @click="handleMenuClick(menu)"
            class="menu-item"
            :class="[
              expandedMenus[menu.id] || isMenuActive(menu)
                ? 'menu-item--active'
                : 'menu-item--default',
            ]"
          >
            <div class="flex items-center gap-3">
              <div
                class="menu-icon"
                :class="
                  expandedMenus[menu.id] || isMenuActive(menu)
                    ? 'menu-icon--active'
                    : 'menu-icon--default'
                "
              >
                <font-awesome-icon :icon="['fas', menu.icon]" class="text-xs" />
              </div>
              <span class="text-[13px] font-bold">{{ menu.name }}</span>
            </div>
            <font-awesome-icon
              v-if="menu.submenus.length > 0"
              :icon="['fas', 'angle-right']"
              class="text-[10px] transition-transform duration-300 text-gray-300"
              :class="{ 'rotate-90 !text-blue-500': expandedMenus[menu.id] }"
            />
          </button>

          <!-- Submenu Items -->
          <transition name="expand">
            <div v-if="menu.submenus.length > 0 && expandedMenus[menu.id]" class="submenu-list">
              <button
                v-for="sub in menu.submenus"
                :key="sub.id"
                @click="handleSubmenuClick(sub)"
                class="submenu-item"
                :class="[
                  activeSubmenuId === sub.id ? 'submenu-item--active' : 'submenu-item--default',
                ]"
              >
                <div
                  class="submenu-dot"
                  :class="
                    activeSubmenuId === sub.id ? 'submenu-dot--active' : 'submenu-dot--default'
                  "
                ></div>
                <span>{{ sub.name }}</span>
              </button>
            </div>
          </transition>
        </div>
      </div>
    </nav>

    <!-- Sidebar Footer -->
    <div class="sidebar-footer">
      <div class="flex items-center gap-3">
        <div
          class="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center text-white text-xs font-black shadow-md shadow-blue-200/50"
        >
          AD
        </div>
        <div class="flex-1 min-w-0">
          <p class="text-xs font-bold text-[#0f2155] truncate">Administrator</p>
          <p class="text-[10px] text-gray-400 truncate">admin@selanga.id</p>
        </div>
        <button
          class="w-8 h-8 rounded-lg hover:bg-red-50 flex items-center justify-center text-gray-300 hover:text-red-500 transition-all"
        >
          <font-awesome-icon :icon="['fas', 'right-from-bracket']" class="text-xs" />
        </button>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}

.sidebar-container {
  width: 18rem;
  height: 100vh;
  position: fixed;
  left: 0;
  top: 0;
  z-index: 50;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  border-right: 1px solid #f1f5f9;
  font-family: 'Satoshi', sans-serif;
}

.sidebar-header {
  padding: 1.5rem 1.5rem 1.25rem;
  border-bottom: 1px solid #f1f5f9;
}

.sidebar-nav {
  flex: 1;
  overflow-y: auto;
  padding-top: 1.5rem;
  padding-bottom: 1rem;
}

.sidebar-footer {
  padding: 1.25rem 1.5rem;
  border-top: 1px solid #f1f5f9;
}

/* Menu Items */
.menu-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.625rem 0.875rem;
  border-radius: 0.875rem;
  transition: all 0.2s ease;
  cursor: pointer;
  border: none;
  background: transparent;
}

.menu-item--default {
  color: #6b7280;
}
.menu-item--default:hover {
  background: #f8faff;
  color: #0f2155;
}

.menu-item--active {
  background: #eff6ff;
  color: #0f2155;
}

/* Menu Icons */
.menu-icon {
  width: 2rem;
  height: 2rem;
  border-radius: 0.625rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.menu-icon--default {
  background: #f1f5f9;
  color: #94a3b8;
}

.menu-icon--active {
  background: linear-gradient(135deg, #2563eb, #1d4ed8);
  color: #ffffff;
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.25);
}

/* Submenus */
.submenu-list {
  padding: 0.25rem 0 0.25rem 2.25rem;
  margin-left: 0.875rem;
  border-left: 2px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
}

.submenu-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.625rem;
  font-size: 0.8125rem;
  transition: all 0.2s ease;
  cursor: pointer;
  border: none;
  background: transparent;
}

.submenu-item--default {
  color: #9ca3af;
}
.submenu-item--default:hover {
  background: #f8faff;
  color: #4b5563;
}

.submenu-item--active {
  color: #2563eb;
  font-weight: 700;
  background: #eff6ff;
}

.submenu-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
  transition: all 0.2s ease;
}

.submenu-dot--default {
  background: transparent;
  border: 1.5px solid #d1d5db;
}

.submenu-dot--active {
  background: #2563eb;
  border: none;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

/* Expand Transition */
.expand-enter-active,
.expand-leave-active {
  transition: all 0.3s ease;
  overflow: hidden;
}
.expand-enter-from,
.expand-leave-to {
  opacity: 0;
  max-height: 0;
}
.expand-enter-to,
.expand-leave-from {
  opacity: 1;
  max-height: 500px;
}

/* Custom scrollbar */
.sidebar-nav::-webkit-scrollbar {
  width: 4px;
}
.sidebar-nav::-webkit-scrollbar-track {
  background: transparent;
}
.sidebar-nav::-webkit-scrollbar-thumb {
  background: #e2e8f0;
  border-radius: 100px;
}
</style>
