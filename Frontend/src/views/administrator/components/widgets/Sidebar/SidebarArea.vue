<script setup lang="ts">
import { onMounted, watch, ref } from 'vue';
import { useTabStore } from '../../../../../stores/useTabStore';
import type { Navigation } from '@/types/navigation';

const props = defineProps<{
  navigation: Navigation;
}>();

const tabStore = useTabStore();
const expandedMenus = ref<Record<number, boolean>>({});
const activeMenu = ref('');
const activeSubMenu = ref('');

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
    Object.keys(expandedMenus.value).forEach((key) => {
      expandedMenus.value[Number(key)] = false;
    });
    openTab(menu);
    activeMenu.value = menu.name;
    activeSubMenu.value = '';
  }
};

const handleSubMenuClick = (item: any, menu: any) => {
  openTab(item);
  activeMenu.value = menu.name;
  activeSubMenu.value = item.name;
};

const openTab = (item: any) => {
  tabStore.addTab(item.tabs);
};

// watch(
//   () => props.navigation,
//   (navigate) => {
//     console.log('------');
//     console.log(navigate);
//     console.log('------');
//     if (navigate[0].submenus.length > 0) {
//       openTab(navigate[0].submenus[0]);
//       activeMenu.value = navigate[0].name;
//       activeSubMenu.value = navigate[0].submenus[0].name;
//     } else {
//       openTab(navigate[0]);
//       activeMenu.value = navigate[0].name;
//     }
//     // if (newVal) {
//     //   dataRef.value = newVal;
//     // }
//   },
//   { immediate: true },
// );

watch(
  () => props.navigation,
  (navigate) => {
    if (!navigate || navigate.length === 0) return;

    if (navigate[0].submenus && navigate[0].submenus.length > 0) {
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

// onMounted(async () => {
//   console.log('Side Bar');
//   console.log(props.navigation[0]);
//   console.log('Side Bar');
//   if (props.navigation[0].submenus.length > 0) {
//     openTab(props.navigation[0].submenus[0]);
//     activeMenu.value = props.navigation[0].name;
//     activeSubMenu.value = props.navigation[0].submenus[0].name;
//   } else {
//     openTab(props.navigation[0]);
//     activeMenu.value = props.navigation[0].name;
//   }
// });
</script>

<template>
  <aside
    class="sidebar-container bg-seulanga-navy w-[260px] h-screen flex flex-col fixed left-0 top-0 z-50 border-r border-white/5"
  >
    <!-- Sidebar Header -->
    <div class="p-6 border-b bg-white border-white/5">
      <div
        class="absolute -top-40 -right-40 w-[700px] h-[700px] bg-blue-400/20 rounded-full blur-[120px] pointer-events-none"
      ></div>
      <div class="flex items-center gap-3">
        <img src="/logo-blue.png" alt="Logo" class="w-8 h-8 object-contain brightness-200" />
        <span class="text-seulanga-navy font-black text-lg tracking-tight">Selanga-Panel</span>
      </div>
    </div>

    <!-- Navigation -->
    <nav class="flex-1 overflow-y-auto py-4 px-4 space-y-2 no-scrollbar">
      <div v-for="menu in navigation" :key="menu.id" class="space-y-1">
        <!-- Main Menu Item -->
        <button
          @click="handleMenuClick(menu)"
          class="sidebar-link w-full text-left flex items-center justify-between px-3 py-2.5 rounded-md transition-all duration-200"
          :class="activeMenu === menu.name ? 'active' : 'inactive'"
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
        <div
          v-if="menu.submenus && menu.submenus.length > 0"
          v-show="expandedMenus[menu.id]"
          class="pl-8 space-y-1 overflow-hidden transition-all duration-300"
        >
          <button
            v-for="sub in menu.submenus"
            :key="sub.id"
            @click="handleSubMenuClick(sub, menu)"
            class="w-full text-left px-3 py-2 rounded-md text-[12px] font-semibold transition-colors"
            :class="
              activeSubMenu === sub.name
                ? 'text-white bg-white/10'
                : 'text-blue-200/50 hover:text-white hover:bg-white/5'
            "
          >
            <font-awesome-icon icon="fa-regular fa-circle" />
            <span class="pl-3">{{ sub.name }}</span>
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
