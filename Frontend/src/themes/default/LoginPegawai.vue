<script setup lang="ts">
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

const sekolahStore = useSekolahStore();

const route = useRoute();
const username = ref('');
const password = ref('');
const isPasswordVisible = ref(false);
const isProcessing = ref(false);
const currentTime = ref('');
const currentDate = ref('');
const showSuccess = ref(false);
const confirmedID = ref('');

const updateTime = () => {
  const now = new Date();
  currentTime.value = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  currentDate.value = now.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

onMounted(() => {
  updateTime();
  setInterval(updateTime, 1000);
});

const handleAttendance = () => {
  if (!username.value || !password.value || isProcessing.value) return;
  isProcessing.value = true;
  confirmedID.value = username.value;

  // Simulating API call
  setTimeout(() => {
    isProcessing.value = false;
    showSuccess.value = true;
    username.value = '';
    password.value = '';

    // Auto hide success after 4 seconds
    setTimeout(() => {
      showSuccess.value = false;
    }, 4000);
  }, 1200);
};

const togglePassword = () => {
  isPasswordVisible.value = !isPasswordVisible.value;
};
</script>

<template>
  <div
    class="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 font-satoshi overflow-hidden relative"
  >
    <!-- Success Notification Overlay -->
    <transition name="toast">
      <div
        v-if="showSuccess"
        class="fixed top-10 left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-2rem)] max-w-sm"
      >
        <div
          class="bg-success text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-4 border border-green-500/20"
        >
          <div class="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center shrink-0">
            <font-awesome-icon :icon="['fas', 'circle-check']" class="text-xl" />
          </div>
          <div>
            <p class="text-[10px] font-black uppercase tracking-widest opacity-80">
              Login Berhasil
            </p>
            <p class="text-xs font-bold">{{ confirmedID }} berhasil masuk ke sistem</p>
          </div>
        </div>
      </div>
    </transition>

    <!-- Removed Background Animations -->

    <!-- Live Clock & Date -->
    <div class="text-center mb-8 z-10 animate-fade-in">
      <h2 class="text-4xl md:text-5xl font-black text-seulanga-navy tracking-tight mb-2">
        {{ currentTime }}
      </h2>
      <p class="text-seulanga-blue font-bold uppercase tracking-[0.3em] text-[10px] opacity-90">
        {{ currentDate }}
      </p>
    </div>

    <!-- Main Card -->
    <div class="w-full max-w-[440px] z-10 animate-slide-up">
      <div
        class="bg-white rounded-2xl border border-gray-100 shadow-xl shadow-blue-100/10 p-8 md:p-10 transition-all hover:shadow-2xl hover:shadow-blue-100/20"
      >
        <!-- Branding -->
        <div class="flex flex-col items-center mb-8">
          <div
            class="w-16 h-16 bg-seulanga-bg-light rounded-xl shadow-sm flex items-center justify-center mb-5 p-3 border border-seulanga-blue-soft/30 transition-transform hover:scale-105"
          >
            <img
              :src="API_URL + `/public/sekolah/icon/${sekolahStore.pageMeta?.icon}`"
              :alt="sekolahStore.pageMeta?.title"
              class="w-full h-full object-contain"
            />
          </div>
          <h1 class="text-2xl font-black text-seulanga-navy tracking-tight mb-2">Portal Staff</h1>
          <p class="text-gray-500 text-xs md:text-sm font-medium text-center leading-relaxed">
            Silakan login untuk mencatat presensi harian Anda.
          </p>
        </div>

        <!-- Form -->
        <form @submit.prevent="handleAttendance" class="space-y-6">
          <!-- Username -->
          <div class="relative group/input">
            <label
              class="absolute -top-2 left-3 bg-white px-2 text-[10px] font-black text-seulanga-blue uppercase tracking-wider z-10 transition-all group-focus-within/input:text-seulanga-navy"
              >Username</label
            >
            <div class="relative">
              <span
                class="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within/input:text-seulanga-blue transition-colors"
              >
                <font-awesome-icon :icon="['fas', 'user']" />
              </span>
              <input
                v-model="username"
                type="text"
                placeholder="Masukkan username Anda"
                class="w-full bg-white border border-gray-200 rounded-lg pl-11 pr-4 py-3.5 text-sm font-bold text-seulanga-navy placeholder:text-gray-400 focus:outline-none focus:border-seulanga-blue focus:ring-2 focus:ring-seulanga-blue-soft transition-all"
                required
              />
            </div>
          </div>

          <!-- Password -->
          <div class="relative group/input">
            <label
              class="absolute -top-2 left-3 bg-white px-2 text-[10px] font-black text-seulanga-blue uppercase tracking-wider z-10 transition-all group-focus-within/input:text-seulanga-navy"
              >Password</label
            >
            <div class="relative">
              <span
                class="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within/input:text-seulanga-blue transition-colors"
              >
                <font-awesome-icon :icon="['fas', 'lock']" />
              </span>
              <input
                v-model="password"
                :type="isPasswordVisible ? 'text' : 'password'"
                placeholder="Masukkan password Anda"
                class="w-full bg-white border border-gray-200 rounded-lg pl-11 pr-12 py-3.5 text-sm font-bold text-seulanga-navy placeholder:text-gray-400 focus:outline-none focus:border-seulanga-blue focus:ring-2 focus:ring-seulanga-blue-soft transition-all"
                required
              />
              <button
                @click="togglePassword"
                type="button"
                class="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-seulanga-blue transition-colors outline-none cursor-pointer"
              >
                <font-awesome-icon :icon="['fas', isPasswordVisible ? 'eye-slash' : 'eye']" />
              </button>
            </div>
          </div>

          <!-- Button -->
          <button
            v-if="!isProcessing"
            type="submit"
            :disabled="!username || !password"
            class="w-full bg-seulanga-navy hover:bg-[#0a173d] disabled:bg-gray-100 disabled:text-gray-400 text-white rounded-lg py-3.5 font-black text-sm tracking-wider shadow-md shadow-seulanga-navy/10 transition-all active:scale-95 flex items-center justify-center gap-2 group/btn mt-4"
          >
            <font-awesome-icon
              :icon="['fas', 'right-to-bracket']"
              class="text-lg group-hover/btn:translate-x-1 transition-transform"
            />
            <span>Login Sekarang</span>
          </button>

          <button
            v-else
            type="button"
            disabled
            class="w-full bg-white text-seulanga-navy border border-gray-200 rounded-lg py-3.5 font-black text-sm tracking-wider flex items-center justify-center gap-2 mt-4"
          >
            <font-awesome-icon :icon="['fas', 'spinner']" spin class="text-seulanga-blue text-lg" />
            <span>Memproses...</span>
          </button>
        </form>
      </div>

      <!-- Footer Branding -->
      <div class="mt-10 text-center">
        <p class="text-[11px] font-black text-seulanga-navy/40 uppercase tracking-[0.4em]">
          Integrated Attendance System &bull; {{ sekolahStore.pageMeta.title }}
        </p>
      </div>
    </div>

    <!-- Back Navigation -->
    <router-link
      :to="`/sekolah/${route.params.uuid}`"
      class="mt-8 text-sm font-bold text-seulanga-blue/70 hover:text-seulanga-navy transition-all flex items-center gap-2 group z-10 bg-white border border-gray-100 px-5 py-2.5 rounded-lg shadow-sm hover:bg-gray-50"
    >
      <div
        class="w-5 h-5 rounded-md bg-seulanga-blue-soft/50 flex items-center justify-center group-hover:bg-seulanga-blue group-hover:text-white transition-all text-seulanga-blue"
      >
        <font-awesome-icon :icon="['fas', 'arrow-left']" class="text-[10px]" />
      </div>
      <span class="text-xs md:text-sm">Kembali</span>
    </router-link>
  </div>
</template>

<style scoped>
.font-body {
  font-family: 'DM Sans', sans-serif;
}

.animate-fade-in {
  animation: fadeIn 1.2s ease-out both;
}

.animate-slide-up {
  animation: slideUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) both;
}

.animate-pulse-slow {
  animation: pulse 8s ease-in-out infinite;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(40px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes pulse {
  0%,
  100% {
    opacity: 0.3;
    transform: scale(1) translate(0, 0);
  }
  50% {
    opacity: 0.6;
    transform: scale(1.1) translate(20px, 20px);
  }
}

/* Toast Transitions */
.toast-enter-active {
  animation: toast-in 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.toast-leave-active {
  animation: toast-in 0.4s reverse cubic-bezier(0.6, -0.28, 0.735, 0.045);
}
@keyframes toast-in {
  0% {
    transform: translate(-50%, -50px) scale(0.8);
    opacity: 0;
  }
  100% {
    transform: translate(-50%, 0) scale(1);
    opacity: 1;
  }
}
</style>
