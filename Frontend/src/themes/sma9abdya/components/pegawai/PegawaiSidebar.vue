<script setup lang="ts">
import { 
  IconLayoutDashboard, 
  IconCalendarEvent, 
  IconClockCheck, 
  IconUserCircle, 
  IconLogout,
  IconSchool
} from '@tabler/icons-vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const emit = defineEmits(['logout']);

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
  <aside class="w-64 bg-sma-biru-tua min-h-screen fixed left-0 top-0 text-white z-50 flex flex-col">
    <!-- Brand -->
    <div class="p-6 flex items-center gap-3">
      <div class="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center border border-white/20">
        <IconSchool class="w-6 h-6" />
      </div>
      <div>
        <h2 class="font-bold text-sm tracking-widest uppercase">Selanga</h2>
        <p class="text-white/40 text-[9px]">Pegawai Portal</p>
      </div>
    </div>

    <!-- Navigation -->
    <nav class="flex-1 mt-6 px-4 space-y-2">
      <router-link 
        v-for="item in menuItems" 
        :key="item.name"
        :to="item.path"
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
