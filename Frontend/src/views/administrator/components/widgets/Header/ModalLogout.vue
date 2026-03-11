<script setup lang="ts">
import { useRouter } from 'vue-router';

const props = defineProps<{
  isOpen: boolean;
}>();
const emit = defineEmits(['close']);
const router = useRouter();

const handleLogout = () => {
  localStorage.removeItem('token-administrator');
  localStorage.removeItem('token-administrator-refresh');
  router.push('/login-admin');
};
</script>

<template>
  <div v-if="isOpen" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
    <!-- Backdrop with blur -->
    <div
      @click="emit('close')"
      class="absolute inset-0 bg-[#0f2155]/20 backdrop-blur-sm transition-opacity duration-300"
    ></div>

    <!-- Modal Container -->
    <div
      class="relative w-full max-w-sm bg-white dark:bg-gray-800 rounded-[2.5rem] shadow-2xl p-10 border border-gray-100 dark:border-gray-700 text-center transform transition-all duration-300 scale-100"
    >
      <!-- Icon Holder -->
      <div
        class="w-20 h-20 bg-red-50 dark:bg-red-900/20 rounded-full flex items-center justify-center text-red-500 mx-auto mb-6 shadow-lg shadow-red-100/50 dark:shadow-none"
      >
        <font-awesome-icon :icon="['fas', 'right-from-bracket']" class="text-3xl" />
      </div>

      <!-- Title & Text -->
      <div class="mb-8">
        <h3 class="font-display font-black text-2xl text-[#0f2155] dark:text-white mb-2">
          Konfirmasi Logout
        </h3>
        <p class="text-[13px] text-gray-400 font-medium leading-relaxed">
          Apakah Anda yakin ingin keluar dari sistem? Sesi Anda akan berakhir.
        </p>
      </div>

      <!-- Action Buttons -->
      <div class="flex flex-col gap-3">
        <button
          @click="handleLogout"
          class="w-full py-4 rounded-2xl text-[13px] font-black text-white bg-red-500 hover:bg-red-600 shadow-lg shadow-red-200/50 transition-all active:scale-95"
        >
          Ya, Logout Sekarang
        </button>
        <button
          @click="emit('close')"
          class="w-full py-4 rounded-2xl text-[13px] font-black text-gray-500 border-2 border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
        >
          Batal
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&display=swap');
.font-display {
  font-family: 'Playfair Display', serif;
}

/* Simple fade-in animation for the container */
.fixed {
  animation: fadeIn 0.3s ease-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.relative {
  animation: scaleIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes scaleIn {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
</style>
