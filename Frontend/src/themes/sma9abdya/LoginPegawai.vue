<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';
import { useNotification } from '@/composables/useNotification';
import Notification from '@/components/Modal/Notification.vue';
import FullScreenLoader from '@/components/Loader/FullScreenLoader.vue';
import {
  IconUser,
  IconLock,
  IconEye,
  IconEyeOff,
  IconArrowRight,
  IconSchool,
  IconShieldLock,
} from '@tabler/icons-vue';

const router = useRouter();
const sekolahStore = useSekolahStore();
const { showNotification, notificationType, notificationMessage, displayNotification } =
  useNotification();

const username = ref('');
const password = ref('');
const isPasswordVisible = ref(false);
const isSubmitting = ref(false);
const isPageLoading = ref(true);

onMounted(() => {
  setTimeout(() => {
    isPageLoading.value = false;
  }, 600);
});

const togglePassword = () => {
  isPasswordVisible.value = !isPasswordVisible.value;
};

const handleLogin = async () => {
  if (!username.value || !password.value) {
    displayNotification('Username dan password wajib diisi', 'error');
    return;
  }

  isSubmitting.value = true;
  try {
    const response = await axios.post(
      `${API_URL}/sekolah/${sekolahStore.uuid}/login_pegawai`,
      {
        username: username.value,
        password: password.value,
      },
      {
        withCredentials: true,
      },
    );

    if (response.status === 201) {
      localStorage.setItem('pegawai_data', JSON.stringify(response.data.data));

      displayNotification('Login berhasil! Mengalihkan...', 'success');

      setTimeout(() => {
        router.push(`/pegawai`);
      }, 1000);
    }
  } catch (error: any) {
    const message =
      error.response?.data?.message || 'Login gagal. Periksa kembali kredensial Anda.';
    displayNotification(message, 'error');
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <FullScreenLoader :show="isPageLoading" />

  <div
    class="sma-theme min-h-screen bg-[#f8faff] flex items-center justify-center p-6 font-poppins"
  >
    <!-- Background Decor -->
    <div class="fixed inset-0 overflow-hidden pointer-events-none">
      <div
        class="absolute -top-[10%] -right-[5%] w-[400px] h-[400px] bg-sma-biru/5 rounded-full blur-3xl"
      ></div>
      <div
        class="absolute -bottom-[10%] -left-[5%] w-[500px] h-[500px] bg-sma-aksen/5 rounded-full blur-3xl"
      ></div>
    </div>

    <div
      class="w-full max-w-[1000px] bg-white rounded-3xl shadow-[0_20px_70px_rgba(26,122,191,0.15)] overflow-hidden flex flex-col md:flex-row relative z-10"
    >
      <!-- Panel Kiri: Info/Branding -->
      <div
        class="md:w-[420px] bg-gradient-to-br from-sma-biru-tua via-sma-biru to-sma-biru-muda p-10 text-white flex flex-col justify-between relative overflow-hidden"
      >
        <!-- Abstract patterns -->
        <div class="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32"></div>
        <div class="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full -ml-24 -mb-24"></div>

        <div class="relative z-10">
          <router-link
            to="/"
            class="flex items-center gap-3 mb-12 no-underline text-white group cursor-pointer"
          >
            <div
              class="w-12 h-12 backdrop-blur-md flex items-center justify-center overflow-hidden transition-all"
            >
              <img
                v-if="sekolahStore.pageMeta.logo"
                :src="API_URL + '/public/sekolah/logo/' + sekolahStore.pageMeta.logo"
                :alt="sekolahStore.pageMeta.title"
                class="w-full h-full object-contain"
              />
              <IconSchool v-else class="w-7 h-7 text-white" />
            </div>
            <div>
              <h2 class="font-bold text-lg leading-tight uppercase tracking-wider">
                {{ sekolahStore.pageMeta.title || 'Selanga' }}
              </h2>
              <p class="text-white/60 text-[10px]">
                {{ sekolahStore.pageMeta.tagline || 'Sistem Informasi Manajemen Sekolah' }}
              </p>
            </div>
          </router-link>

          <h1 class="text-3xl font-bold leading-tight mb-6">
            Area Khusus <br />
            <span class="text-sma-aksen-muda">Pegawai & Guru</span>
          </h1>
          <p class="text-white/70 text-sm leading-relaxed mb-8">
            Selamat datang di portal layanan mandiri pegawai. Masuk untuk mengelola presensi,
            jadwal, dan administrasi akademik Anda.
          </p>

          <div class="space-y-4">
            <div
              class="flex items-center gap-4 p-4 bg-white/10 backdrop-blur-sm rounded-2xl border border-white/10 transition-all hover:bg-white/15"
            >
              <div
                class="w-10 h-10 bg-sma-aksen rounded-xl flex items-center justify-center shadow-lg"
              >
                <IconShieldLock class="w-5 h-5" />
              </div>
              <div>
                <h4 class="font-semibold text-sm">Akses Aman</h4>
                <p class="text-white/50 text-[11px]">Terintegrasi dengan sistem keamanan sekolah</p>
              </div>
            </div>
          </div>
        </div>

        <div
          class="relative z-10 pt-10 text-white/40 text-[11px] flex justify-between items-center border-t border-white/10"
        >
          <span>&copy; {{ new Date().getFullYear() }} {{ sekolahStore.pageMeta.title }}</span>
          <span class="flex items-center gap-1">Selanga.com</span>
        </div>
      </div>

      <!-- Panel Kanan: Form -->
      <div class="flex-1 p-10 md:p-16 flex flex-col justify-center bg-white">
        <div class="max-w-[360px] mx-auto w-full">
          <div class="mb-10 text-center md:text-left">
            <h2 class="text-2xl font-bold text-sma-teks mb-2">Masuk Sekarang</h2>
            <p class="text-sma-teks-abu text-sm">
              Gunakan kredensial pegawai Anda untuk melanjutkan.
            </p>
          </div>

          <form @submit.prevent="handleLogin" class="space-y-6">
            <!-- Username -->
            <div class="group">
              <label
                for="employee-login-username"
                class="block text-xs font-bold text-sma-teks uppercase tracking-widest mb-2 ml-1 opacity-60"
                >Username / NIP</label
              >
              <div class="relative transition-all group-focus-within:-translate-y-1">
                <div
                  class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-sma-teks-abu opacity-40 group-focus-within:opacity-100 group-focus-within:text-sma-biru transition-all"
                >
                  <IconUser class="w-5 h-5" />
                </div>
                <input
                  id="employee-login-username"
                  v-model="username"
                  type="text"
                  autocomplete="username"
                  placeholder="Masukkan username"
                  class="w-full bg-[#f2f6fb] border-2 border-transparent py-3.5 pl-12 pr-4 rounded-2xl text-sm font-medium outline-none transition-all focus:bg-white focus:border-sma-biru/30 focus:ring-8 focus:ring-sma-biru/5"
                  required
                />
              </div>
            </div>

            <!-- Password -->
            <div class="group">
              <label
                for="employee-login-password"
                class="block text-xs font-bold text-sma-teks uppercase tracking-widest mb-2 ml-1 opacity-60"
                >Password</label
              >
              <div class="relative transition-all group-focus-within:-translate-y-1">
                <div
                  class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-sma-teks-abu opacity-40 group-focus-within:opacity-100 group-focus-within:text-sma-biru transition-all"
                >
                  <IconLock class="w-5 h-5" />
                </div>
                <input
                  id="employee-login-password"
                  v-model="password"
                  :type="isPasswordVisible ? 'text' : 'password'"
                  autocomplete="current-password"
                  placeholder="••••••••"
                  class="w-full bg-[#f2f6fb] border-2 border-transparent py-3.5 pl-12 pr-12 rounded-2xl text-sm font-medium outline-none transition-all focus:bg-white focus:border-sma-biru/30 focus:ring-8 focus:ring-sma-biru/5"
                  required
                />
                <button
                  type="button"
                  @click="togglePassword"
                  :aria-label="isPasswordVisible ? 'Sembunyikan password' : 'Tampilkan password'"
                  :aria-pressed="isPasswordVisible"
                  class="absolute inset-y-0 right-0 pr-4 flex items-center text-sma-teks-abu hover:text-sma-biru transition-colors"
                >
                  <IconEye v-if="!isPasswordVisible" class="w-5 h-5" />
                  <IconEyeOff v-else class="w-5 h-5" />
                </button>
              </div>
            </div>

            <div class="flex items-center justify-between py-2">
              <label class="flex items-center gap-2 cursor-pointer group/check">
                <input
                  type="checkbox"
                  class="w-4 h-4 rounded border-gray-300 text-sma-biru focus:ring-sma-biru/20"
                />
                <span class="text-xs text-sma-teks-abu font-medium">Ingat saya</span>
              </label>
              <router-link
                to="/kontak"
                class="text-xs font-bold text-sma-biru hover:text-sma-biru-tua transition-colors"
                >Lupa Password?</router-link
              >
            </div>

            <button
              type="submit"
              :disabled="isSubmitting"
              class="w-full bg-gradient-to-r from-sma-biru to-sma-biru-muda py-4 rounded-2xl text-white font-bold text-sm shadow-xl shadow-sma-biru/20 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 disabled:grayscale disabled:scale-100"
            >
              <template v-if="isSubmitting">
                <svg
                  class="animate-spin h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    class="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    stroke-width="4"
                  ></circle>
                  <path
                    class="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                <span>Memproses...</span>
              </template>
              <template v-else>
                <span>Masuk Akun</span>
                <IconArrowRight class="w-5 h-5" />
              </template>
            </button>
          </form>

          <!-- <div class="mt-12 pt-8 border-t border-gray-100 text-center">
            <p class="text-xs text-sma-teks-abu font-medium mb-4">Butuh bantuan akses?</p>
            <div class="flex gap-4 justify-center">
              <a href="#" class="px-4 py-2 bg-gray-50 rounded-xl text-[10px] font-bold text-sma-teks-abu hover:bg-sma-biru/5 hover:text-sma-biru transition-all">Pusat Bantuan</a>
              <a href="#" class="px-4 py-2 bg-gray-50 rounded-xl text-[10px] font-bold text-sma-teks-abu hover:bg-sma-biru/5 hover:text-sma-biru transition-all">Hubungi IT Sekolah</a>
            </div>
          </div> -->
        </div>
      </div>
    </div>
  </div>

  <Notification
    :showNotification="showNotification"
    :notificationType="notificationType"
    :notificationMessage="notificationMessage"
    @close="showNotification = false"
  />
</template>

<style scoped>
.font-poppins {
  font-family: 'Satoshi', sans-serif;
}
</style>
