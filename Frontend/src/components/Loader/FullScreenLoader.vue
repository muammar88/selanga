<script setup lang="ts">
/**
 * FullScreenLoader.vue
 * Komponen loading layar penuh untuk transisi halaman yang premium.
 */
defineProps<{
  show?: boolean;
}>();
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
        <div class="absolute w-24 h-24 border-4 border-transparent border-t-[#1a7abf] rounded-full animate-spin"></div>
        
        <!-- Center Logo / Pulse -->
        <div class="absolute w-14 h-14 bg-gradient-to-br from-[#1a7abf] to-[#0d4f82] rounded-2xl rotate-45 shadow-lg shadow-blue-200 flex items-center justify-center animate-pulse">
          <div class="w-6 h-6 border-2 border-white/50 rounded-full -rotate-45"></div>
        </div>
      </div>
      
      <!-- Text & Dots -->
      <div class="mt-12 flex flex-col items-center gap-3">
        <h2 class="text-[#0d4f82] font-extrabold text-xl tracking-tight uppercase">Memuat Halaman</h2>
        <div class="flex gap-1.5">
          <div class="w-2 h-2 bg-[#1a7abf] rounded-full animate-bounce [animation-delay:-0.3s]"></div>
          <div class="w-2 h-2 bg-[#1a7abf] rounded-full animate-bounce [animation-delay:-0.15s]"></div>
          <div class="w-2 h-2 bg-[#1a7abf] rounded-full animate-bounce"></div>
        </div>
      </div>
      
      <!-- Bottom Branding -->
      <div class="absolute bottom-10 text-[#0d4f82]/30 text-[10px] font-bold uppercase tracking-[0.2em]">
        Selanga Digital System
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.fade-loader-enter-active,
.fade-loader-leave-active {
  transition: opacity 0.5s ease, transform 0.5s ease;
}

.fade-loader-enter-from,
.fade-loader-leave-to {
  opacity: 0;
  transform: scale(1.05);
}
</style>
