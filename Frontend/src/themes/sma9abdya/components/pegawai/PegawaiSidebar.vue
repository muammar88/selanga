<script setup lang="ts">
import { 
  IconLayoutDashboard, 
  IconCalendarEvent, 
  IconClockCheck, 
  IconUserCircle, 
  IconLogout,
  IconSchool,
  IconX
} from '@tabler/icons-vue';
import { useRoute } from 'vue-router';
import { useSekolahStore } from '@/stores/sekolahStore';
import { API_URL } from '@/config/config';

defineProps<{
  isOpen: boolean;
}>();

const route = useRoute();
const emit = defineEmits(['logout', 'close']);
const sekolahStore = useSekolahStore();

const menuItems = [
  { name: 'Dashboard', icon: IconLayoutDashboard, path: `/pegawai` },
  { name: 'Presensi Saya', icon: IconClockCheck, path: `/pegawai/presensi` },
  { name: 'Jadwal Mengajar', icon: IconCalendarEvent, path: `/pegawai/jadwal` },
  { name: 'Profil', icon: IconUserCircle, path: `/pegawai/profil` },
];

const isActive = (path: string) => {
  return route.path === path;
};
</script>

<template>
  <aside 
    class="w-64 bg-sma-biru-tua min-h-screen fixed left-0 top-0 text-white z-50 flex flex-col transition-transform duration-300 lg:translate-x-0"
    :class="isOpen ? 'translate-x-0' : '-translate-x-full'"
  >
    <!-- Brand -->
    <div class="p-5 flex items-center justify-between gap-3 border-b border-white/5 bg-black/10 backdrop-blur-sm">
      <div class="flex items-center gap-2 min-w-0">
        <!-- Logo Container with elegant design -->
        <div class="w-15 h-15 min-w-[44px]  flex items-center justify-center p-1.5 transition-transform duration-300 hover:scale-105 shrink-0 overflow-hidden">
          <img 
            v-if="sekolahStore.pageMeta.logo"
            :src="`${API_URL}/public/sekolah/logo/${sekolahStore.pageMeta.logo}`"
            :alt="sekolahStore.pageMeta.title"
            class="w-full h-full object-contain"
          />
          <IconSchool v-else class="w-6 h-6 text-sma-biru" />
        </div>
        <!-- School Name & Tagline -->
        <div class="min-w-0 flex flex-col justify-center">
          <h2 class="font-extrabold text-[13px] text-white leading-tight uppercase tracking-wider truncate mb-0" :title="sekolahStore.pageMeta.title">
            {{ sekolahStore.pageMeta.title || 'Selanga' }}
          </h2>
          <p class="text-white/40 text-[10px] font-medium tracking-wide truncate mt-0.5 block" :title="sekolahStore.pageMeta.tagline || sekolahStore.pageMeta.meta?.footer?.tagline || 'Pegawai Portal'">
            {{ sekolahStore.pageMeta.tagline || sekolahStore.pageMeta.meta?.footer?.tagline || 'Portal Resmi Pegawai' }}
          </p>
        </div>
      </div>
      <!-- Close button on mobile -->
      <button 
        @click="emit('close')" 
        class="lg:hidden p-1.5 hover:bg-white/10 rounded-xl text-white/50 hover:text-white transition-all focus:outline-none shrink-0"
      >
        <IconX class="w-5 h-5" />
      </button>
    </div>

    <!-- Navigation -->
    <nav class="flex-1 mt-6 px-4 space-y-2">
      <router-link 
        v-for="item in menuItems" 
        :key="item.name"
        :to="item.path"
        @click="emit('close')"
        class="flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group"
        :class="isActive(item.path) ? 'bg-sma-biru text-white shadow-lg shadow-sma-biru/20' : 'text-white/60 hover:bg-white/5 hover:text-white'"
      >
        <component :is="item.icon" class="w-5 h-5 transition-transform group-hover:scale-110" />
        <span class="text-sm font-medium">{{ item.name }}</span>
      </router-link>
    </nav>

    <!-- Bottom Action -->
    <div class="p-4 mt-auto mb-6">
      <button 
        @click="emit('logout')"
        class="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-red-500/10 text-red-400 font-bold text-sm hover:bg-red-500 hover:text-white transition-all shadow-lg shadow-red-500/5 group"
      >
        <IconLogout class="w-5 h-5 transition-transform group-hover:-translate-x-1" />
        Keluar Sistem
      </button>
    </div>
  </aside>
</template>
