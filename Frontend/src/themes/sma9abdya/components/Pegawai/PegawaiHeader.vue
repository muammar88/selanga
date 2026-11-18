<script setup lang="ts">
import { ref } from 'vue';
import { IconBell, IconMenu2 } from '@tabler/icons-vue';
import PegawaiModalEditProfile from './PegawaiModalEditProfile.vue';

defineProps<{
  pegawaiName: string;
  avatar?: string;
}>();

const emit = defineEmits(['toggle-sidebar']);
const showEditProfileModal = ref(false);
const getInitials = (name: string) =>
  (name || 'Pegawai')
    .split(' ')
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();
</script>

<template>
  <header
    class="h-20 bg-white border-b border-gray-100 flex items-center justify-between px-4 sm:px-8 sticky top-0 z-40"
  >
    <!-- Left: Mobile menu toggle and Search/Info -->
    <div class="flex items-center gap-4">
      <button
        @click="emit('toggle-sidebar')"
        class="lg:hidden p-2 hover:bg-gray-50 rounded-xl text-gray-500 hover:text-sma-teks transition-all focus:outline-none"
      >
        <IconMenu2 class="w-6 h-6" />
      </button>
    </div>

    <!-- Right: Profile/Notif -->
    <div class="flex items-center gap-6">
      <div
        class="relative w-10 h-10 flex items-center justify-center rounded-xl bg-gray-50 text-gray-500"
        aria-hidden="true"
      >
        <IconBell class="w-5 h-5" />
        <span
          class="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"
        ></span>
      </div>

      <button
        type="button"
        class="flex items-center gap-4 cursor-pointer group"
        aria-label="Buka pengaturan profil"
        @click="showEditProfileModal = true"
      >
        <div class="text-right hidden sm:block">
          <p class="text-xs font-bold text-sma-teks">{{ pegawaiName }}</p>
          <p class="text-[10px] text-sma-teks-abu">Tenaga Pendidik</p>
        </div>
        <div class="relative">
          <img
            v-if="avatar"
            :src="avatar"
            class="w-10 h-10 rounded-xl object-cover ring-2 ring-gray-100 group-hover:ring-sma-biru/20 transition-all"
          />
          <span
            v-else
            class="flex h-10 w-10 items-center justify-center rounded-xl bg-sma-biru text-xs font-extrabold text-white ring-2 ring-sma-abu"
            aria-hidden="true"
          >
            {{ getInitials(pegawaiName) }}
          </span>
          <div
            class="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"
          ></div>
        </div>
      </button>
    </div>
    <PegawaiModalEditProfile
      :is-open="showEditProfileModal"
      @close="showEditProfileModal = false"
    />
  </header>
</template>
