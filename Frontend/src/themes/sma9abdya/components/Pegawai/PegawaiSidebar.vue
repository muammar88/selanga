<script setup lang="ts">
import {
  IconLayoutDashboard,
  IconCalendarEvent,
  IconClockCheck,
  IconLogout,
  IconX,
  IconSpeakerphone,
} from '@tabler/icons-vue';
import { useRoute } from 'vue-router';
import { useSekolahStore } from '@/stores/sekolahStore';
import { API_URL } from '@/config/config';
import selangaLogo from '@/assets/images/brand/selanga-logo.png';

defineProps<{
  isOpen: boolean;
}>();

const route = useRoute();
const emit = defineEmits(['logout', 'close']);
const sekolahStore = useSekolahStore();

const menuItems = [
  { name: 'Dashboard', icon: IconLayoutDashboard, path: `/pegawai` },
  { name: 'Pengumuman', icon: IconSpeakerphone, path: `/pegawai/pengumuman` },
  { name: 'Presensi Saya', icon: IconClockCheck, path: `/pegawai/presensi` },
  { name: 'Jadwal Mengajar', icon: IconCalendarEvent, path: `/pegawai/jadwal` },
];

const isActive = (path: string) => {
  return route.path === path;
};
</script>

<template>
  <aside
    class="sidebar-container bg-sma-biru-tua w-[260px] h-screen flex flex-col fixed left-0 top-0 z-50 border-r border-white/5 transition-transform duration-300 ease-in-out lg:translate-x-0"
    :class="isOpen ? 'translate-x-0' : '-translate-x-full'"
  >
    <!-- Sidebar Header -->
    <div
      class="px-6 pt-3 pb-3 border-b border-white/5 bg-black/10 backdrop-blur-sm relative overflow-hidden flex justify-between items-center text-white"
    >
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
            {{ sekolahStore.pageMeta.title ?? '-' }}
          </h1>
          <p class="text-blue-200/50 text-[10px] uppercase tracking-widest font-medium truncate">
            Sistem Sekolah
          </p>
        </div>
      </div>
      <!-- Close button on mobile -->
      <button
        @click="emit('close')"
        aria-label="Tutup menu pegawai"
        class="lg:hidden p-1.5 hover:bg-white/10 rounded-xl text-white/50 hover:text-white transition-all focus:outline-none shrink-0 z-10 relative"
      >
        <IconX class="w-5 h-5" />
      </button>
    </div>

    <!-- Navigation -->
    <nav class="flex-1 overflow-y-auto py-4 px-4 space-y-2 no-scrollbar">
      <div class="px-3 pb-1 pt-2">
        <span class="text-[10px] font-bold text-white/40 uppercase tracking-widest"
          >Menu Utama</span
        >
      </div>
      <div v-for="item in menuItems" :key="item.name" class="space-y-1">
        <router-link
          :to="item.path"
          @click="emit('close')"
          class="w-full text-left flex items-center justify-between px-3 py-2.5 rounded-md transition-all duration-200"
          :class="
            isActive(item.path)
              ? 'bg-sma-biru text-white shadow-lg shadow-sma-biru/20'
              : 'text-white/60 hover:bg-white/5 hover:text-white'
          "
        >
          <div class="flex items-center gap-3">
            <component :is="item.icon" class="text-sm w-5" size="18" />
            <span class="text-[13px] font-medium">{{ item.name }}</span>
          </div>
        </router-link>
      </div>
    </nav>

    <!-- Footer -->
    <div class="p-4 border-t border-white/5">
      <button
        type="button"
        class="bg-white/5 rounded-xl p-3 flex items-center justify-between gap-3 group hover:bg-white/10 transition-all cursor-pointer"
        aria-label="Keluar dari portal pegawai"
        @click="emit('logout')"
      >
        <div class="flex items-center gap-3 min-w-0">
          <div
            class="w-8 h-8 rounded-lg bg-sma-biru flex items-center justify-center text-xs font-bold text-white shadow-lg shadow-sma-biru/20"
          >
            PG
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-[11px] font-bold text-white truncate">Portal Pegawai</p>
            <p
              class="text-[9px] text-white/40 truncate uppercase tracking-widest font-black group-hover:text-red-400 transition-colors"
            >
              Keluar Sistem
            </p>
          </div>
        </div>
        <IconLogout class="w-4 h-4 text-white/50 group-hover:text-red-400 transition-colors" />
      </button>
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
</style>
