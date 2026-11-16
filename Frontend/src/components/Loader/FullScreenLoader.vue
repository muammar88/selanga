<script setup lang="ts">
import { useSekolahStore } from '@/stores/sekolahStore';
import { API_URL } from '@/config/config';

defineProps<{
  show?: boolean;
}>();

const sekolahStore = useSekolahStore();
</script>

<template>
  <Transition name="fade-loader">
    <div
      v-if="show"
      class="fixed inset-0 z-[9999] bg-white flex flex-col items-center justify-center overflow-hidden"
    >
      <div class="relative flex items-center justify-center">
        <!-- Animated Rings -->
        <div class="w-24 h-24 border-4 border-[#1a7abf]/5 rounded-full"></div>
        <div
          class="absolute w-24 h-24 border-4 border-transparent border-t-[#1a7abf] rounded-full animate-spin"
        ></div>

        <!-- Center Logo -->
        <div class="absolute w-16 h-16 flex items-center justify-center">
          <img
            v-if="sekolahStore.pageMeta.logo"
            :src="API_URL + '/public/sekolah/logo/' + sekolahStore.pageMeta.logo"
            class="w-full h-full object-contain drop-shadow-md"
            alt="Logo"
          />
          <div
            v-else
            class="w-12 h-12 bg-gradient-to-br from-[#1a7abf] to-[#0d4f82] rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg"
          >
            {{ sekolahStore.pageMeta.title?.charAt(0) || 'S' }}
          </div>
        </div>
      </div>

      <!-- Text & Dots -->
      <div class="mt-12 flex flex-col items-center gap-3">
        <h2 class="text-[#0d4f82] font-semibold text-xl tracking-tight">MEMUAT HALAMAN</h2>
        <div class="flex gap-1.5">
          <div
            class="w-2 h-2 bg-[#1a7abf] rounded-full animate-bounce [animation-delay:-0.3s]"
          ></div>
          <div
            class="w-2 h-2 bg-[#1a7abf] rounded-full animate-bounce [animation-delay:-0.15s]"
          ></div>
          <div class="w-2 h-2 bg-[#1a7abf] rounded-full animate-bounce"></div>
        </div>
      </div>

      <!-- Bottom Branding -->
      <div
        class="absolute bottom-10 text-[#0d4f82]/30 text-[10px] font-bold uppercase tracking-[0.2em]"
      >
        {{ sekolahStore.pageMeta.title }}
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.fixed {
  font-family: 'Satoshi', sans-serif;
}

.fade-loader-enter-active,
.fade-loader-leave-active {
  transition:
    opacity 0.5s ease,
    transform 0.5s ease;
}

.fade-loader-enter-from,
.fade-loader-leave-to {
  opacity: 0;
  transform: scale(1.05);
}
</style>
