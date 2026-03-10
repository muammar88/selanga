<script setup lang="ts">
import { ref } from 'vue';
import axios from 'axios';
import Notification from '@/components/Modal/Notification.vue';
import LoadingScreen from '@/components/LoadingScreen.vue';
import { useNotification } from '@/composables/useNotification';
import { API_URL } from '@/config/config';

// Composable: notification
const { showNotification, notificationType, notificationMessage, displayNotification } =
  useNotification();

const form = ref<{ username: string; password: string }>({ username: '', password: '' });
const errors = ref<Record<string, string>>({});
const isPasswordVisible = ref(false);

const togglePassword = () => {
  isPasswordVisible.value = !isPasswordVisible.value;
};

// Validasi
const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (!form.value.username) {
    errors.value.username = 'Username tidak boleh kosong.';
    isValid = false;
  }

  if (!form.value.password) {
    errors.value.password = 'Password tidak boleh kosong.';
    isValid = false;
  }

  return isValid;
};

const handleLogin = async () => {
  if (!validateForm()) return;

  const baseUrl = API_URL;

  try {
    const response = await axios.post(baseUrl + '/auth/login', {
      username: form.value.username,
      password: form.value.password,
    });

    console.log('-----');
    console.log(response);
    console.log('-----');

    if (response.status === 201) {
      localStorage.setItem('token-administrator', response.data.access_token);
      localStorage.setItem('token-administrator-refresh', response.data.refresh_token);
      displayNotification('Proses login berhasil dilakukan.', 'success');
      setTimeout(() => {
        window.location.href = '/administrator';
      }, 1200);
    } else {
      displayNotification(error.response.data.message, 'error');
    }
  } catch (error) {
    console.log('-----111');
    console.log(error);
    console.log('-----111');

    displayNotification('Proses login gagal dilakukan.', 'error');
  } finally {
    // isTableLoading.value = false;
  }
  // alert('Mencoba masuk ke Panel Konfigurasi Utama...');
};
</script>

<template>
  <div class="login-wrapper bg-white min-h-screen flex text-gray-800 font-body overflow-hidden">
    <LoadingScreen appName="Selanga" subLabel="Login Administrator" :minDuration="800" />
    <!-- LEFT PANEL -->
    <div
      class="left-panel hidden lg:flex w-[55%] bg-gradient-to-br from-[#0f2155] via-[#1d4ed8] to-[#2563eb] relative flex-col justify-between p-12 overflow-hidden"
    >
      <div
        class="orb-1 absolute w-[500px] h-[500px] rounded-full bg-[radial-gradient(circle,rgba(59,130,246,0.3),transparent_70%)] -top-[150px] -right-[100px] pointer-events-none"
      ></div>
      <div
        class="orb-2 absolute w-[400px] h-[400px] rounded-full bg-[radial-gradient(circle,rgba(15,33,85,0.5),transparent_70%)] -bottom-[100px] -left-[100px] pointer-events-none"
      ></div>

      <div class="relative z-10">
        <router-link to="/" class="flex items-center gap-4 mb-20 group anim-1">
          <div
            class="w-12 h-12 backdrop-blur-md rounded-2xl flex items-center justify-center transition-all"
          >
            <img
              :src="'/logo.png'"
              alt="Logo Selanga"
              class="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
            />
          </div>
          <div>
            <span
              class="font-display font-black text-xl tracking-tight transition-colors block leading-none"
              :class="'text-white'"
            >
              Selanga
            </span>
            <span
              class="text-[9px] font-black uppercase tracking-[0.2em] transition-colors"
              :class="'text-blue-200'"
            >
              Login Area
            </span>
          </div>
        </router-link>

        <div class="anim-2">
          <div
            class="inline-block bg-white/10 backdrop-blur-sm border border-white/20 text-white text-[11px] font-black uppercase tracking-[0.2em] px-4 py-2 rounded-lg mb-6"
          >
            Official Access
          </div>
          <h1 class="font-display text-5xl lg:text-7xl text-white font-black leading-[1.1] mb-8">
            Portal Kontrol<br /><span class="text-blue-200">Selanga.</span>
          </h1>
          <p class="text-blue-100/70 text-lg leading-relaxed max-w-sm font-medium">
            Masuk untuk mengelola infrastruktur web, konfigurasi multisite, dan memantau seluruh
            sistem sekolah.
          </p>
        </div>
      </div>

      <!-- Footer Info -->
      <div
        class="relative z-10 anim-5 text-blue-200/40 text-[10px] font-bold uppercase tracking-widest"
      >
        System Infrastructure &copy; 2026
      </div>
    </div>

    <!-- RIGHT PANEL -->
    <div
      class="right-panel w-full lg:w-[45%] bg-[#f8faff] flex items-center justify-center p-8 lg:p-14 relative before:absolute before:top-0 before:left-0 before:w-1 before:h-full before:bg-gradient-to-b before:from-blue-600 before:to-[#0f2155]"
    >
      <div class="w-full max-w-[400px]">
        <div class="mb-12 anim-r1">
          <h2 class="font-display text-4xl text-[#0f2155] font-black mb-3">Login Administrator</h2>
          <p class="text-gray-400 font-medium">
            Gunakan kredensial admin Anda untuk mengakses sistem pusat.
          </p>
        </div>

        <!-- Form -->
        <form @submit.prevent="handleLogin" class="space-y-6">
          <div class="input-container relative anim-r3">
            <div class="relative">
              <input
                type="text"
                v-model="form.username"
                placeholder="Username"
                class="input-field w-full"
              />
              <div class="input-icon">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2.5"
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
              </div>
            </div>

            <transition name="fade">
              <p v-if="errors.username" class="text-red-500 text-sm mt-1">{{ errors.username }}</p>
            </transition>
          </div>
          <div class="input-container anim-r3">
            <!-- wrapper input -->
            <div class="relative">
              <input
                :type="isPasswordVisible ? 'text' : 'password'"
                v-model="form.password"
                placeholder="Password"
                class="input-field w-full"
              />

              <div class="input-icon">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2.5"
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
              </div>

              <button
                type="button"
                @click="togglePassword"
                class="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-blue-600 transition-colors"
              >
                <svg
                  v-if="!isPasswordVisible"
                  class="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                  />
                </svg>
                <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.888 9.888L5.122 5.122m7.878 7.878l4.757 4.757M21 21l-4.243-4.243m4.243-4.757A9.95 9.95 0 0012 5c-4.478 0-8.268 2.943-9.542 7 1.274 4.057-5.064 7-9.542 7 .53 0 1.054-.05 1.562-.143"
                  />
                </svg>
              </button>
            </div>

            <!-- error -->
            <transition name="fade">
              <p v-if="errors.password" class="text-red-500 text-sm mt-1">
                {{ errors.password }}
              </p>
            </transition>
          </div>
          <!-- <div class="input-container relative anim-r3">
            <input
              :type="isPasswordVisible ? 'text' : 'password'"
              v-model="form.password"
              placeholder="Password"
              class="input-field w-full"
            />
            <div class="input-icon">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2.5"
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </div>
            <button
              type="button"
              @click="togglePassword"
              class="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-blue-600 transition-colors"
            >
              <svg
                v-if="!isPasswordVisible"
                class="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                />
              </svg>
              <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.888 9.888L5.122 5.122m7.878 7.878l4.757 4.757M21 21l-4.243-4.243m4.243-4.757A9.95 9.95 0 0012 5c-4.478 0-8.268 2.943-9.542 7 1.274 4.057-5.064 7-9.542 7 .53 0 1.054-.05 1.562-.143"
                />
              </svg>
            </button>
            <transition name="fade">
              <p v-if="errors.password" class="text-red-500 text-sm mt-0">{{ errors.password }}</p>
            </transition>
          </div> -->

          <div class="flex items-center justify-between py-2 anim-r4">
            <label class="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                class="w-5 h-5 accent-blue-600 rounded-lg border-2 border-gray-200"
              />
              <span
                class="text-sm font-bold text-gray-500 group-hover:text-[#0f2155] transition-colors"
                >Ingat Saya</span
              >
            </label>
            <a
              href="#"
              class="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors"
              >Lupa Password?</a
            >
          </div>

          <button
            type="submit"
            class="anim-r5 btn-submit w-full bg-gradient-to-r from-blue-700 to-blue-600 text-white font-extrabold py-5 rounded-2xl shadow-xl shadow-blue-200 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            Masuk Sekarang
          </button>
        </form>

        <div
          class="anim-r5 mt-12 pt-8 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-gray-400 uppercase tracking-widest"
        >
          <span>&copy; 2026 Seulanga App</span>
          <div class="flex gap-4">
            <a href="#" class="hover:text-[#0f2155] transition-colors">Bantuan</a>
            <a href="#" class="hover:text-[#0f2155] transition-colors">Privasi</a>
          </div>
        </div>
      </div>
    </div>
  </div>
  <!-- Notification -->
  <Notification
    :showNotification="showNotification"
    :notificationType="notificationType"
    :notificationMessage="notificationMessage"
    @close="showNotification = false"
  />
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=DM+Sans:wght@300;400;500;600&display=swap');

.font-display {
  font-family: 'Playfair Display', serif;
}

.font-body {
  font-family: 'DM Sans', sans-serif;
}

.left-panel::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image: radial-gradient(circle, rgba(191, 219, 254, 0.1) 1.5px, transparent 1.5px);
  background-size: 32px 32px;
}

.input-field {
  padding: 16px 16px 16px 56px;
  border: 2px solid #e2e8f0;
  border-radius: 1.25rem;
  font-size: 15px;
  background: white;
  color: #1e293b;
  outline: none;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.input-field:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 5px rgba(37, 99, 235, 0.08);
}

.input-icon {
  position: absolute;
  left: 22px;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
  pointer-events: none;
  transition: color 0.3s;
}

.input-field:focus ~ .input-icon {
  color: #2563eb;
}

.fade-enter-active,
.fade-leave-active {
  transition: all 0.25s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.fade-enter-to,
.fade-leave-from {
  opacity: 1;
  transform: translateY(0);
}

@keyframes fadeSlideUp {
  from {
    opacity: 0;
    transform: translateY(24px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fadeSlideLeft {
  from {
    opacity: 0;
    transform: translateX(24px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.anim-1 {
  animation: fadeSlideUp 0.6s ease both;
}
.anim-2 {
  animation: fadeSlideUp 0.6s 0.1s ease both;
}
.anim-5 {
  animation: fadeSlideUp 0.6s 0.3s ease both;
}

.anim-r1 {
  animation: fadeSlideLeft 0.6s 0.15s ease both;
}
.anim-r2 {
  animation: fadeSlideLeft 0.6s 0.25s ease both;
}
.anim-r3 {
  animation: fadeSlideLeft 0.6s 0.35s ease both;
}
.anim-r4 {
  animation: fadeSlideLeft 0.6s 0.45s ease both;
}
.anim-r5 {
  animation: fadeSlideLeft 0.6s 0.55s ease both;
}
</style>
