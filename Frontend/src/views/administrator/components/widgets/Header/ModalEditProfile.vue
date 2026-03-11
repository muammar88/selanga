<script setup lang="ts">
const props = defineProps<{
  isOpen: boolean;
}>();
const emit = defineEmits(['close']);
</script>

<template>
  <div v-if="isOpen" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
    <!-- Backdrop -->
    <div
      @click="emit('close')"
      class="absolute inset-0 bg-[#0f2155]/20 backdrop-blur-sm transition-opacity duration-300"
    ></div>

    <!-- Modal -->
    <div
      class="relative w-full max-w-md bg-white dark:bg-gray-800 rounded-[2.5rem] shadow-2xl p-10 border border-gray-100 dark:border-gray-700 transform transition-all duration-300"
    >
      <!-- Close Button -->
      <button
        @click="emit('close')"
        class="absolute top-6 right-6 w-8 h-8 flex items-center justify-center rounded-full bg-gray-50 dark:bg-gray-700 text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors"
      >
        <font-awesome-icon :icon="['fas', 'xmark']" />
      </button>

      <div class="mb-8">
        <h3 class="font-display font-black text-3xl text-[#0f2155] dark:text-white">Edit Profil</h3>
        <p class="text-[11px] text-gray-400 font-bold uppercase tracking-[0.2em] mt-2">
          Administrator Account Settings
        </p>
      </div>

      <form class="space-y-5">
        <div class="space-y-2">
          <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest ml-1"
            >Nama Lengkap</label
          >
          <input
            type="text"
            value="Super Admin"
            class="w-full bg-gray-50 dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-700 rounded-2xl px-5 py-4 text-[13px] focus:outline-none focus:border-blue-600 transition-all font-bold dark:text-white"
          />
        </div>
        <div class="space-y-2">
          <label class="block text-[11px] font-black text-gray-500 uppercase tracking-widest ml-1"
            >Alamat Email</label
          >
          <input
            type="email"
            value="admin@selanga.id"
            class="w-full bg-gray-50 dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-700 rounded-2xl px-5 py-4 text-[13px] focus:outline-none focus:border-blue-600 transition-all font-bold dark:text-white"
          />
        </div>

        <div class="pt-6 flex gap-3">
          <button
            @click.prevent="emit('close')"
            class="flex-1 px-6 py-4 rounded-2xl text-[13px] font-black text-gray-500 border-2 border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
          >
            Batal
          </button>
          <button
            @click.prevent="emit('close')"
            class="flex-1 px-6 py-4 rounded-2xl text-[13px] font-black text-white bg-blue-600 shadow-lg shadow-blue-200/50 hover:bg-blue-700 transition-all active:scale-95"
          >
            Simpan
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&display=swap');
.font-display {
  font-family: 'Playfair Display', serif;
}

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

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&display=swap');
.font-display {
  font-family: 'Playfair Display', serif;
}
</style>
