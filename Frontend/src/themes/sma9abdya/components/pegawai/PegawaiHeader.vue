<script setup lang="ts">
import { ref } from 'vue';
import { IconBell, IconSearch, IconChevronDown, IconMenu2 } from '@tabler/icons-vue';
import PegawaiModalEditProfile from './PegawaiModalEditProfile.vue';

defineProps<{
  pegawaiName: string;
  avatar?: string;
}>();

const emit = defineEmits(['toggle-sidebar']);
const showEditProfileModal = ref(false);
</script>

<template>
  <header class="h-20 bg-white border-b border-gray-100 flex items-center justify-between px-4 sm:px-8 sticky top-0 z-40">
    <!-- Left: Mobile menu toggle and Search/Info -->
    <div class="flex items-center gap-4">
      <button 
        @click="emit('toggle-sidebar')" 
        class="lg:hidden p-2 hover:bg-gray-50 rounded-xl text-gray-500 hover:text-sma-teks transition-all focus:outline-none"
      >
        <IconMenu2 class="w-6 h-6" />
      </button>

      <div class="hidden md:flex items-center bg-gray-50 px-4 py-2 rounded-xl border border-gray-100 w-full max-w-xs focus-within:bg-white focus-within:ring-4 focus-within:ring-sma-biru/5 focus-within:border-sma-biru/20 transition-all">
        <IconSearch class="w-4 h-4 text-gray-400" />
        <input type="text" placeholder="Cari fitur atau bantuan..." class="bg-transparent border-none outline-none text-xs ml-3 w-full" />
      </div>
    </div>

    <!-- Right: Profile/Notif -->
    <div class="flex items-center gap-6">
      <button class="relative w-10 h-10 flex items-center justify-center rounded-xl bg-gray-50 text-gray-500 hover:bg-sma-biru/10 hover:text-sma-biru transition-all">
        <IconBell class="w-5 h-5" />
        <span class="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
      </button>

      <div class="flex items-center gap-4 cursor-pointer group" @click="showEditProfileModal = true">
        <div class="text-right hidden sm:block">
          <p class="text-xs font-bold text-sma-teks">{{ pegawaiName }}</p>
          <p class="text-[10px] text-sma-teks-abu">Tenaga Pendidik</p>
        </div>
        <div class="relative">
          <img 
            :src="avatar || 'https://ui-avatars.com/api/?name=' + pegawaiName + '&background=1a7abf&color=fff'" 
            class="w-10 h-10 rounded-xl object-cover ring-2 ring-gray-100 group-hover:ring-sma-biru/20 transition-all"
          />
          <div class="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
        </div>
        <IconChevronDown class="w-4 h-4 text-gray-400 group-hover:text-sma-teks transition-all" />
      </div>
    </div>
    <PegawaiModalEditProfile :is-open="showEditProfileModal" @close="showEditProfileModal = false" />
  </header>
</template>
