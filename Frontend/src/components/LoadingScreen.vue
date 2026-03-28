<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';

const sekolahStore = useSekolahStore();

const props = defineProps<{
  minDuration?: number; // Minimal waktu tunggu sebelum memungkinkan dismiss (default 2000 untuk nuansa 'premium')
  appName?: string; // Nama aplikasi untuk ditampilkan
  subLabel?: string; // Label sub untuk ditampilkan
  logo?: string;
  alt_logo?: string;
}>();

const isVisible = ref(true);
const isFadingOut = ref(false);
const percentage = ref(0);

onMounted(() => {
  const min = props.minDuration ?? 2000;

  const interval = setInterval(() => {
    if (percentage.value < 100) {
      const increment = percentage.value > 80 ? 1 : Math.floor(Math.random() * 5) + 2;
      percentage.value = Math.min(percentage.value + increment, 100);
    } else {
      clearInterval(interval);
    }
  }, 30);

  setTimeout(() => {
    isFadingOut.value = true;
    setTimeout(() => {
      isVisible.value = false;
    }, 800); // Longer fade-out duration
  }, min);
});
</script>

<template>
  <Teleport to="body">
    <transition name="loading">
      <div
        v-if="isVisible"
        class="loading-screen fixed inset-0 z-[9999] bg-white flex flex-col items-center justify-center overflow-hidden"
        :class="{ 'fade-out': isFadingOut }"
      >
        <div class="relative w-28 h-28 mb-6 flex items-center justify-center">
          <div
            class="absolute inset-2 bg-white rounded-2xl border border-gray-100 shadow-xl shadow-blue-100/30 flex items-center justify-center z-10"
          >
            <img
              :src="API_URL + `/public/sekolah/logo/${sekolahStore.pageMeta.logo}`"
              :alt="`${sekolahStore.pageMeta.alt_logo}`"
              class="w-12 h-12 object-contain animate-pulse"
            />
          </div>
        </div>

        <div class="flex flex-col items-center gap-2">
          <h2 class="text-seulanga-navy font-black text-lg tracking-tight animate-pulse">
            {{ appName || 'Sedang Memuat' }}
          </h2>
          <p class="text-seulanga-blue font-bold text-[10px] uppercase tracking-[0.3em] opacity-80">
            {{ subLabel || 'Harap Tunggu Sebentar' }}
          </p>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<style scoped>
.loading-screen {
  transition:
    opacity 0.6s cubic-bezier(0.4, 0, 0.2, 1),
    transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
}

.loading-screen.fade-out {
  opacity: 0;
  transform: scale(1.02);
  pointer-events: none;
}
</style>
