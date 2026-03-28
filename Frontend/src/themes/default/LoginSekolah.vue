<script setup lang="ts">
import { ref } from 'vue';
import axios from 'axios';
import { useRoute } from 'vue-router';
import LoadingScreen from '@/components/LoadingScreen.vue';
import { useNotification } from '@/composables/useNotification';
import { API_URL } from '@/config/config';

import { useSekolahStore } from '@/stores/sekolahStore';
const sekolahStore = useSekolahStore();

// Composable:
const { showNotification, notificationType, notificationMessage, displayNotification } =
  useNotification();

const role = ref('guru');
const username = ref('');
const password = ref('');
const route = useRoute();
const isPasswordVisible = ref(false);
const errors = ref<Record<string, string>>({});

const setRole = (newRole: string) => {
  role.value = newRole;
};

const togglePassword = () => {
  isPasswordVisible.value = !isPasswordVisible.value;
};

// Validasi
const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (!username.value) {
    errors.value.username = 'Username tidak boleh kosong.';
    isValid = false;
  }

  if (!password.value) {
    errors.value.password = 'Password tidak boleh kosong.';
    isValid = false;
  }

  return isValid;
};

const handleLogin = async () => {
  if (!validateForm()) return;

  const baseUrl = API_URL;

  try {
    const response = await axios.post(baseUrl + `/sekolah/${route.params.uuid}/auth/login`, {
      username: username.value,
      password: password.value,
    });

    if (response.status === 201) {
      localStorage.setItem('token-sekolah', response.data.access_token);
      localStorage.setItem('token-sekolah-refresh', response.data.refresh_token);
      displayNotification('Proses login berhasil dilakukan.', 'success');
      setTimeout(() => {
        window.location.href = `/sekolah/` + route.params.uuid;
      }, 1200);
    } else {
      // displayNotification(error.response.data.message, 'error');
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
    <LoadingScreen
      :appName="`${sekolahStore.pageMeta.title}`"
      subLabel="Portal Sekolah"
      :logo="`${sekolahStore.pageMeta.logo}`"
      :alt_logo="`${sekolahStore.pageMeta.alt_logo}`"
    />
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
        <!-- <router-link to="/" class="flex items-center gap-4 mb-16 group anim-1">
          <div
            class="w-12 h-12 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/20 group-hover:bg-white/20 transition-all"
          >
            <span class="text-white font-display font-bold text-2xl">S</span>
          </div>
          <div>
            <div class="font-display font-bold text-white text-2xl tracking-tight leading-tight">
              SMKN 1 Karang Baru
            </div>
            <div class="text-blue-100/60 text-[11px] font-bold uppercase tracking-widest mt-1">
              Portal Akademik
            </div>
          </div>
        </router-link> -->
        <router-link to="/" class="flex items-center gap-4 mb-16 group anim-1">
          <div
            class="w-12 h-12 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/20 group-hover:bg-white/20 transition-all"
          >
            <img
              :src="API_URL + `/public/sekolah/icon/${sekolahStore.pageMeta?.icon}`"
              :alt="`${sekolahStore.pageMeta?.title}`"
              class="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
            />
          </div>
          <div>
            <div class="font-display font-bold text-white text-2xl tracking-tight leading-tight">
              {{ sekolahStore.pageMeta?.title }}
            </div>
            <div class="text-blue-100/60 text-[11px] font-bold uppercase tracking-widest mt-1">
              Portal Akademik
            </div>
          </div>
          <!-- <span
            class="font-display font-bold text-xl tracking-tight transition-colors"
            :class="isScrolled ? 'text-[#0f2155]' : 'text-white'"
          >
            {{ sekolahStore.pageMeta?.title }}
          </span> -->
        </router-link>

        <div class="anim-2">
          <div
            class="inline-flex items-center gap-2 bg-white/10 border border-white/20 text-white text-[11px] font-black uppercase tracking-[0.2em] px-4 py-2 rounded-lg mb-6 shadow-sm"
          >
            <span
              class="w-2 h-2 bg-green-400 rounded-full animate-pulse shadow-[0_0_8px_rgba(74,222,128,0.5)]"
            ></span>
            Status: Sistem Online
          </div>
        </div>

        <h1
          class="anim-3 font-display text-5xl lg:text-6xl font-black text-white leading-[1.1] mb-8"
        >
          Selamat Datang<br />di Portal<br /><span class="text-blue-200">Akademik.</span>
        </h1>

        <p class="anim-4 text-blue-100/70 text-lg leading-relaxed max-w-sm font-medium">
          Akses informasi akademik, jadwal pelajaran, nilai, dan layanan sekolah dalam satu platform
          terpadu.
        </p>
      </div>

      <!-- Stats -->
      <div class="relative z-10 flex gap-4 anim-5">
        <div class="bg-white/5 backdrop-blur-md border border-white/10 rounded-[1.5rem] p-5 flex-1">
          <div class="font-display text-2xl font-black text-white">1.200+</div>
          <div class="text-blue-200/50 text-[10px] font-bold uppercase tracking-wider mt-1">
            Siswa
          </div>
        </div>
        <div class="bg-white/5 backdrop-blur-md border border-white/10 rounded-[1.5rem] p-5 flex-1">
          <div class="font-display text-2xl font-black text-white">80+</div>
          <div class="text-blue-200/50 text-[10px] font-bold uppercase tracking-wider mt-1">
            Pendidik
          </div>
        </div>
        <div class="bg-white/5 backdrop-blur-md border border-white/10 rounded-[1.5rem] p-5 flex-1">
          <div class="font-display text-2xl font-black text-white">4</div>
          <div class="text-blue-200/50 text-[10px] font-bold uppercase tracking-wider mt-1">
            Jurusan
          </div>
        </div>
      </div>
    </div>

    <!-- RIGHT PANEL -->
    <div
      class="right-panel w-full lg:w-[45%] bg-[#f8faff] flex items-center justify-center p-6 sm:p-10 lg:p-14 relative before:absolute before:top-0 before:left-0 before:w-1 before:h-full before:bg-gradient-to-b before:from-blue-600 before:to-[#0f2155]"
    >
      <div class="w-full max-w-[400px]">
        <!-- Header -->
        <div class="anim-r1 mb-10">
          <h2 class="font-display text-4xl font-black text-[#0f2155] mb-3">Portal Masuk</h2>
          <p class="text-gray-400 font-medium text-sm">
            Masuk untuk mengelola aktivitas akademik Anda.
          </p>
        </div>

        <!-- Role Selector -->
        <div class="anim-r2 mb-8">
          <p class="text-[11px] font-black text-gray-400 tracking-[0.2em] uppercase mb-4">
            Masuk Sebagai
          </p>
          <div class="flex gap-2">
            <button
              @click="setRole('guru')"
              class="role-tab flex-1 py-3 bg-white border-2 rounded-2xl text-[13px] transition-all"
              :class="
                role === 'guru'
                  ? 'border-blue-600 bg-blue-50 text-blue-600 font-bold shadow-lg shadow-blue-100'
                  : 'border-gray-100 text-gray-400 hover:border-gray-200 font-medium'
              "
            >
              Guru
            </button>
            <button
              @click="setRole('admin')"
              class="role-tab flex-1 py-3 bg-white border-2 rounded-2xl text-[13px] transition-all"
              :class="
                role === 'admin'
                  ? 'border-blue-600 bg-blue-50 text-blue-600 font-bold shadow-lg shadow-blue-100'
                  : 'border-gray-100 text-gray-400 hover:border-gray-200 font-medium'
              "
            >
              Administrator
            </button>
          </div>
        </div>

        <!-- Form -->
        <form @submit.prevent="handleLogin" class="space-y-5">
          <div class="anim-r3">
            <label class="block text-[13px] font-bold text-gray-600 mb-2 ml-1">
              {{ role === 'guru' ? 'NIP / User ID' : 'User ID Administrator' }}
            </label>
            <div class="input-group relative">
              <input
                type="text"
                v-model="username"
                :placeholder="role === 'siswa' ? 'Masukkan NIS' : 'Masukkan User ID'"
                class="input-field w-full"
                required
              />
              <span class="input-icon">
                <svg width="22" height="22" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2.5"
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
              </span>
            </div>
          </div>

          <div class="anim-r4">
            <label class="block text-[13px] font-bold text-gray-600 mb-2 ml-1">Kata Sandi</label>
            <div class="input-group relative">
              <input
                :type="isPasswordVisible ? 'text' : 'password'"
                v-model="password"
                placeholder="Masukkan kata sandi"
                class="input-field w-full"
                required
              />
              <span class="input-icon">
                <svg width="22" height="22" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2.5"
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
              </span>
              <button
                type="button"
                @click="togglePassword"
                class="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-blue-600 transition-colors"
                aria-label="Tampilkan kata sandi"
              >
                <svg
                  v-if="!isPasswordVisible"
                  width="20"
                  height="20"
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
                <svg
                  v-else
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.888 9.888L5.122 5.122m7.878 7.878l4.757 4.757M21 21l-4.243-4.243m4.243-4.757A9.95 9.95 0 0012 5c-4.478 0-8.268 2.943-9.542 7 1.274 4.057-5.064 7-9.542 7 .53 0 1.054-.05 1.562-.143"
                  />
                </svg>
              </button>
            </div>
          </div>

          <div class="anim-r5 flex items-center justify-between py-1">
            <label class="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                class="w-5 h-5 accent-blue-600 rounded-lg border-2 border-gray-100"
              />
              <span
                class="text-sm font-bold text-gray-500 group-hover:text-[#0f2155] transition-colors"
                >Ingat Saya</span
              >
            </label>
            <a
              href="#"
              class="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors"
              >Lupa Sandi?</a
            >
          </div>

          <button
            type="submit"
            class="anim-r5 w-full bg-gradient-to-r from-blue-700 to-blue-600 text-white font-black py-4.5 rounded-2xl shadow-xl shadow-blue-200 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            Masuk Sekarang
          </button>
        </form>

        <div
          class="anim-r5 mt-12 pt-8 border-t border-gray-100 text-center text-[11px] font-black text-gray-400 uppercase tracking-widest"
        >
          &copy; 2026 SMK Negeri 1 Karang Baru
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

@keyframes fadeSlideUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fadeSlideLeft {
  from {
    opacity: 0;
    transform: translateX(30px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.anim-1 {
  animation: fadeSlideUp 0.7s ease both;
}
.anim-2 {
  animation: fadeSlideUp 0.7s 0.15s ease both;
}
.anim-3 {
  animation: fadeSlideUp 0.7s 0.3s ease both;
}
.anim-4 {
  animation: fadeSlideUp 0.7s 0.45s ease both;
}
.anim-5 {
  animation: fadeSlideUp 0.7s 0.6s ease both;
}

.anim-r1 {
  animation: fadeSlideLeft 0.7s 0.2s ease both;
}
.anim-r2 {
  animation: fadeSlideLeft 0.7s 0.35s ease both;
}
.anim-r3 {
  animation: fadeSlideLeft 0.7s 0.5s ease both;
}
.anim-r4 {
  animation: fadeSlideLeft 0.7s 0.65s ease both;
}
.anim-r5 {
  animation: fadeSlideLeft 0.7s 0.8s ease both;
}
</style>
