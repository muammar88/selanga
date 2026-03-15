<script setup lang="ts">
import { onMounted, ref } from 'vue';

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
    class="min-h-screen bg-[#020617] flex flex-col items-center justify-center p-4 font-satoshi overflow-hidden relative"
  >
    <!-- Success Notification Overlay -->
    <transition name="toast">
      <div
        v-if="showSuccess"
        class="fixed top-10 left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-2rem)] max-w-sm"
      >
        <div
          class="bg-success text-white px-6 py-4 rounded-3xl shadow-2xl flex items-center gap-4 border-4 border-[#020617]"
        >
          <div class="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center shrink-0">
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

    <!-- Animated Background Elements -->
    <div
      class="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_20%_30%,rgba(29,78,216,0.15),transparent_50%),radial-gradient(circle_at_80%_70%,rgba(15,33,85,0.2),transparent_50%)]"
    ></div>
    <div
      class="orb-1 absolute w-[600px] h-[600px] bg-seulanga-blue/10 rounded-full blur-[120px] -top-48 -left-48 animate-pulse-slow"
    ></div>
    <div
      class="orb-2 absolute w-[500px] h-[500px] bg-seulanga-navy/20 rounded-full blur-[100px] -bottom-32 -right-32 animate-pulse-slow"
      style="animation-delay: 2s"
    ></div>

    <!-- Live Clock & Date -->
    <div class="text-center mb-10 z-10 animate-fade-in">
      <h2 class="text-4xl md:text-6xl font-black text-white tracking-tighter mb-3 drop-shadow-lg">
        {{ currentTime }}
      </h2>
      <p
        class="text-seulanga-blue-light font-bold uppercase tracking-[0.5em] text-[11px] opacity-90"
      >
        {{ currentDate }}
      </p>
    </div>

    <!-- Main Card (Glassmorphism) -->
    <div class="w-full max-w-[480px] group z-10 animate-slide-up">
      <div
        class="relative bg-white/5 backdrop-blur-2xl rounded-[3rem] border border-white/10 p-2 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] transition-all hover:shadow-[0_48px_80px_-20px_rgba(0,0,0,0.6)]"
      >
        <div class="bg-gradient-to-br from-white/95 to-white/90 rounded-[2.5rem] p-8 md:p-14 border border-white/20">
          <!-- Branding -->
          <div class="flex flex-col items-center mb-10">
            <div
              class="w-20 h-20 bg-white rounded-3xl shadow-xl flex items-center justify-center mb-6 p-4 border border-seulanga-blue-soft/20 transition-transform group-hover:scale-110"
            >
              <img src="/logo-blue.png" alt="Seulanga Logo" class="w-full h-full object-contain" />
            </div>
            <h1 class="text-3xl font-black text-seulanga-navy tracking-tight mb-2">Portal Staff</h1>
            <p class="text-gray-400 text-[12px] md:text-[13px] font-medium text-center leading-relaxed">
              Selamat datang kembali.<br />Silakan login untuk mencatat presensi.
            </p>
          </div>

          <!-- Form -->
          <form @submit.prevent="handleAttendance" class="space-y-6">
            <!-- Username -->
            <div class="relative group/input">
              <label
                class="absolute -top-2.5 left-6 bg-white rounded-t-md rounded-b-none px-2 text-[10px] font-black text-seulanga-blue uppercase tracking-widest z-10 transition-all group-focus-within/input:text-seulanga-navy"
                >Username</label
              >
              <div class="relative">
                <span
                  class="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within/input:text-seulanga-blue transition-colors"
                >
                  <font-awesome-icon :icon="['fas', 'user']" />
                </span>
                <input
                  v-model="username"
                  type="text"
                  placeholder="Masukkan username Anda"
                  class="w-full bg-white border-2 border-gray-100 rounded-2xl pl-14 pr-6 py-5 text-sm font-bold text-seulanga-navy placeholder:text-gray-300 focus:outline-none focus:border-seulanga-blue-light focus:ring-8 focus:ring-seulanga-blue/5 transition-all"
                  required
                />
              </div>
            </div>

            <!-- Password -->
            <div class="relative group/input">
              <label
                class="absolute -top-2.5 left-6 bg-white rounded-t-md rounded-b-none px-2 text-[10px] font-black text-seulanga-blue uppercase tracking-widest z-10 transition-all group-focus-within/input:text-seulanga-navy"
                >Password</label
              >
              <div class="relative">
                <span
                  class="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within/input:text-seulanga-blue transition-colors"
                >
                  <font-awesome-icon :icon="['fas', 'lock']" />
                </span>
                <input
                  v-model="password"
                  :type="isPasswordVisible ? 'text' : 'password'"
                  placeholder="Masukkan password Anda"
                  class="w-full bg-white border-2 border-gray-100 rounded-2xl pl-14 pr-16 py-5 text-sm font-bold text-seulanga-navy placeholder:text-gray-300 focus:outline-none focus:border-seulanga-blue-light focus:ring-8 focus:ring-seulanga-blue/5 transition-all"
                  required
                />
                <button
                  @click="togglePassword"
                  type="button"
                  class="absolute right-6 top-1/2 -translate-y-1/2 text-gray-300 hover:text-seulanga-blue transition-colors outline-none cursor-pointer"
                >
                  <font-awesome-icon :icon="['fas', isPasswordVisible ? 'eye-slash' : 'eye']" />
                </button>
              </div>
            </div>

            <!-- Button -->
            <button
              type="submit"
              :disabled="isProcessing || !username || !password"
              class="w-full bg-seulanga-navy hover:bg-blue-900 disabled:bg-gray-100 disabled:text-gray-300 text-white rounded-2xl py-5 font-black text-sm tracking-wider shadow-xl shadow-seulanga-navy/20 transition-all active:scale-95 flex items-center justify-center gap-3 overflow-hidden group/btn mt-4"
            >
              <font-awesome-icon :icon="['fas', 'spinner']" spin v-if="isProcessing" />
              <font-awesome-icon
                :icon="['fas', 'right-to-bracket']"
                class="text-xl group-hover/btn:translate-x-1 transition-transform"
                v-else
              />
              <span class="relative z-10">{{
                isProcessing ? 'Memproses...' : 'Login Sekarang'
              }}</span>
            </button>
          </form>
        </div>
      </div>

      <!-- Footer Branding -->
      <div class="mt-10 text-center">
        <p class="text-[11px] font-black text-white/30 uppercase tracking-[0.4em]">
          Integrated Attendance System &bull; SMKN 1 Karang Baru
        </p>
      </div>
    </div>

    <!-- Back Navigation -->
    <router-link
      to="/login-sekolah"
      class="mt-12 text-sm font-bold text-blue-200/50 hover:text-white transition-all flex items-center gap-3 group z-10"
    >
      <div
        class="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center group-hover:bg-white group-hover:text-seulanga-navy transition-all"
      >
        <font-awesome-icon :icon="['fas', 'arrow-left']" class="text-xs" />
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
