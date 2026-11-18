<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import FullScreenLoader from '@/components/Loader/FullScreenLoader.vue';
import axios from 'axios';
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';
import { useNotification } from '@/composables/useNotification';
import Notification from '@/components/Modal/Notification.vue';
import {
  IconPolaroid,
  IconSpeakerphone,
  IconCalendarWeek,
  IconUser,
  IconChartHistogram,
  IconLock,
  IconFileInfo,
  IconUserKey,
  IconUserCheck,
  IconEyeOff,
  IconEye,
} from '@tabler/icons-vue';
// Composable & Store
const { showNotification, notificationType, notificationMessage, displayNotification } =
  useNotification();
const sekolahStore = useSekolahStore();

// Form State
const role = ref('admin'); // 'admin' atau 'pegawai'
const username = ref('');
const password = ref('');
const isPasswordVisible = ref(false);
const isSubmitting = ref(false);
const chked = ref(false);
const errors = ref<Record<string, string>>({});
const isPageLoading = ref(true);

onMounted(() => {
  setTimeout(() => {
    isPageLoading.value = false;
  }, 800);
});

// Computed Info
const roleInfoText = computed(() => {
  return role.value === 'admin'
    ? 'Masuk sebagai Administrator — akses penuh ke semua fitur sistem.'
    : 'Masuk sebagai Pegawai — akses untuk input data dan pengelolaan konten.';
});

// Methods
const togglePassword = () => {
  isPasswordVisible.value = !isPasswordVisible.value;
};

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (!username.value.trim()) {
    errors.value.username = 'Username tidak boleh kosong.';
    isValid = false;
  }

  if (!password.value) {
    errors.value.password = 'Password tidak boleh kosong.';
    isValid = false;
  } else if (password.value.length < 6) {
    errors.value.password = 'Password minimal 6 karakter.';
    isValid = false;
  }

  return isValid;
};

const handleLogin = async () => {
  if (!validateForm()) return;

  isSubmitting.value = true;

  try {
    const response = await axios.post(
      API_URL + `/sekolah/${sekolahStore.uuid}/auth/login`,
      {
        role: role.value,
        username: username.value,
        password: password.value,
      },
      {
        withCredentials: true,
      },
    );

    if (response.status === 201) {
      localStorage.setItem('uuid', sekolahStore.uuid);
      localStorage.setItem('user-role', role.value);

      displayNotification('Proses login berhasil dilakukan.', 'success');

      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 1200);
    }
  } catch (error: any) {
    console.error('Login error:', error);
    const msg = error.response?.data?.message || 'Username atau password salah.';
    displayNotification(msg, 'error');
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <FullScreenLoader :show="isPageLoading" />
  <div
    class="sma-theme login-page-root min-h-screen bg-[#f2f6fb] flex items-center justify-center p-4 font-poppins text-[#111e2b]"
  >
    <div
      class="login-wrap flex w-full max-w-[860px] min-h-[580px] rounded-[20px] overflow-hidden shadow-[0_12px_48px_rgba(13,79,130,0.18)] flex-col md:flex-row bg-white"
    >
      <!-- Panel Kiri -->
      <div
        class="left-panel relative overflow-hidden p-9 md:w-[320px] md:min-w-[320px] bg-gradient-to-br from-[#0d4f82] via-[#1a7abf] to-[#3aaee0] text-white flex flex-col justify-between"
      >
        <!-- Background Blobs -->
        <div
          class="absolute rounded-full bg-white/10 w-[200px] h-[200px] -top-[70px] -left-[70px]"
        ></div>
        <div
          class="absolute rounded-full bg-white/10 w-[160px] h-[160px] top-[40%] -right-[55px]"
        ></div>
        <div
          class="absolute rounded-full bg-white/10 w-[180px] h-[180px] -bottom-[60px] left-[10px]"
        ></div>

        <div class="relative z-10">
          <router-link
            to="/"
            class="brand flex items-center gap-3 mb-8 no-underline text-white hover:opacity-80 transition-opacity"
          >
            <div
              class="brand-icon w-12 h-12 flex items-center justify-center font-bold text-xl overflow-hidden"
            >
              <img
                v-if="sekolahStore.pageMeta.logo"
                :src="API_URL + '/public/sekolah/logo/' + sekolahStore.pageMeta.logo"
                :alt="sekolahStore.pageMeta.title"
                class="w-full h-full object-contain"
              />
              <span v-else>{{ sekolahStore.pageMeta.title?.charAt(0) || 'S' }}</span>
            </div>
            <div>
              <div class="brand-name font-bold text-[15px] leading-tight">
                {{ sekolahStore.pageMeta.title || 'Sekolah' }}
              </div>
              <div class="brand-sub text-white/50 text-[11px]">
                {{ sekolahStore.pageMeta.tagline || 'Unggul · Berkarakter · Berprestasi' }}
              </div>
            </div>
          </router-link>
          <h1 class="left-title text-2xl font-bold leading-tight mb-2.5">
            Portal<br /><span class="text-[#f5a94a]">Manajemen</span><br />Sekolah
          </h1>
          <p class="left-desc text-white/60 text-xs leading-relaxed hidden md:block">
            Kelola website, data siswa, agenda, dan konten sekolah dari satu dasbor.
          </p>
        </div>

        <div class="relative z-10 hidden md:block mt-8">
          <div class="feat-list flex flex-col gap-3">
            <div class="feat-item flex items-center gap-2.5 text-white/80 text-xs">
              <div
                class="feat-icon w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center text-sm"
              >
                <IconSpeakerphone stroke="2" class="w-6 h-5" />
              </div>
              Kelola Berita & Pengumuman
            </div>
            <div class="feat-item flex items-center gap-2.5 text-white/80 text-xs">
              <div
                class="feat-icon w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center text-sm"
              >
                <IconCalendarWeek stroke="2" class="w-6 h-5" />
              </div>
              Manajemen Agenda & Kalender
            </div>
            <div class="feat-item flex items-center gap-2.5 text-white/80 text-xs">
              <div
                class="feat-icon w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center text-sm"
              >
                <IconPolaroid stroke="2" class="w-6 h-5" />
              </div>
              Upload & Kelola Galeri Foto
            </div>
            <div class="feat-item flex items-center gap-2.5 text-white/80 text-xs">
              <div
                class="feat-icon w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center text-sm"
              >
                <IconUser stroke="2" class="w-6 h-5" />
              </div>
              Data Siswa & Tenaga Pendidik
            </div>
            <div class="feat-item flex items-center gap-2.5 text-white/80 text-xs">
              <div
                class="feat-icon w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center text-sm"
              >
                <IconChartHistogram stroke="2" class="w-6 h-5" />
              </div>
              Laporan & Statistik Sekolah
            </div>
          </div>
        </div>

        <div class="relative z-10 mt-auto pt-6 text-white/30 text-[11px] hidden md:block">
          © {{ new Date().getFullYear() }} {{ sekolahStore.pageMeta.title }}
        </div>
      </div>

      <!-- Panel Kanan -->
      <div
        class="right-panel flex-1 bg-white flex items-center justify-center p-8 md:p-11 relative"
      >
        <div class="form-container w-full max-w-[360px]">
          <h2 class="text-[22px] font-bold mb-1">Selamat datang</h2>
          <p class="text-[13px] text-[#4a6078] mb-6">Pilih peran Anda dan masuk ke sistem</p>

          <!-- Role Selector -->
          <div class="role-grid grid grid-cols-2 gap-2.5 mb-3.5">
            <button
              type="button"
              @click="role = 'admin'"
              class="role-btn border-2 rounded-[13px] p-3.5 text-center transition-all"
              :class="
                role === 'admin'
                  ? 'border-[#1a7abf] bg-[#e6f1fb]'
                  : 'border-[#ddeaf5] bg-[#f2f6fb] hover:border-[#3aaee0] hover:bg-[#eaf4fb]'
              "
            >
              <div
                class="role-icon w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2 transition-all"
                :class="
                  role === 'admin' ? 'bg-[#1a7abf] text-white' : 'bg-[#ddeaf5] text-[#4a6078]'
                "
              >
                <IconUserKey stroke="2" class="w-6 h-5" />
              </div>
              <div
                class="role-name text-[13px] font-semibold transition-all"
                :class="role === 'admin' ? 'text-[#1a7abf]' : 'text-[#4a6078]'"
              >
                Administrator
              </div>
              <div class="role-desc text-[11px] text-[#9ab0c4] mt-0.5">Akses penuh</div>
            </button>

            <button
              type="button"
              @click="role = 'pegawai'"
              class="role-btn border-2 rounded-[13px] p-3.5 text-center transition-all"
              :class="
                role === 'pegawai'
                  ? 'border-[#1a7abf] bg-[#e6f1fb]'
                  : 'border-[#ddeaf5] bg-[#f2f6fb] hover:border-[#3aaee0] hover:bg-[#eaf4fb]'
              "
            >
              <div
                class="role-icon w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2 transition-all"
                :class="
                  role === 'pegawai' ? 'bg-[#1a7abf] text-white' : 'bg-[#ddeaf5] text-[#4a6078]'
                "
              >
                <IconUserCheck stroke="2" class="w-6 h-5" />
              </div>
              <div
                class="role-name text-[13px] font-semibold transition-all"
                :class="role === 'pegawai' ? 'text-[#1a7abf]' : 'text-[#4a6078]'"
              >
                Pegawai
              </div>
              <div class="role-desc text-[11px] text-[#9ab0c4] mt-0.5">Akses terbatas</div>
            </button>
          </div>

          <!-- Role Info -->
          <div
            class="role-info flex items-center gap-2 bg-[#e6f1fb] rounded-lg p-2.5 mb-5 text-xs text-[#0c447c]"
          >
            <span><IconFileInfo stroke="2" class="w-6 h-5" /></span>
            <span>{{ roleInfoText }}</span>
          </div>

          <!-- Form Fields -->
          <div class="space-y-4">
            <div class="field">
              <label for="school-login-username" class="block text-xs font-semibold mb-1.5 ml-1"
                >Username / Email</label
              >
              <div class="input-wrap relative">
                <span
                  class="absolute left-3 top-1/2 -translate-y-1/2 text-lg opacity-40 pointer-events-none"
                >
                  <IconUser stroke="2" class="w-6 h-5" />
                </span>
                <input
                  id="school-login-username"
                  type="text"
                  v-model="username"
                  autocomplete="username"
                  placeholder="contoh: admin"
                  @keyup.enter="handleLogin"
                  class="w-full pl-10 pr-4 py-2.5 rounded-xl border-[1.5px] border-[#ddeaf5] bg-[#f2f6fb] text-[13px] outline-none transition-all focus:border-[#1a7abf] focus:bg-white focus:ring-4 focus:ring-[#1a7abf]/10"
                />
              </div>
              <p v-if="errors.username" class="text-[#ef4444] text-[11px] mt-1 ml-1">
                {{ errors.username }}
              </p>
            </div>

            <div class="field">
              <label for="school-login-password" class="block text-xs font-semibold mb-1.5 ml-1"
                >Password</label
              >
              <div class="input-wrap relative">
                <span
                  class="absolute left-3 top-1/2 -translate-y-1/2 text-lg opacity-40 pointer-events-none"
                  ><IconLock stroke="2" class="w-6 h-5"
                /></span>
                <input
                  id="school-login-password"
                  :type="isPasswordVisible ? 'text' : 'password'"
                  v-model="password"
                  autocomplete="current-password"
                  placeholder="Masukkan password"
                  @keyup.enter="handleLogin"
                  class="w-full pl-10 pr-11 py-2.5 rounded-xl border-[1.5px] border-[#ddeaf5] bg-[#f2f6fb] text-[13px] outline-none transition-all focus:border-[#1a7abf] focus:bg-white focus:ring-4 focus:ring-[#1a7abf]/10"
                />
                <button
                  type="button"
                  @click="togglePassword"
                  :aria-label="isPasswordVisible ? 'Sembunyikan password' : 'Tampilkan password'"
                  :aria-pressed="isPasswordVisible"
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-[#9ab0c4] hover:text-[#1a7abf] transition-all"
                >
                  <IconEyeOff v-if="isPasswordVisible" stroke="2" class="w-6 h-5" />
                  <IconEye v-else stroke="2" class="w-6 h-5" />
                </button>
              </div>
              <p v-if="errors.password" class="text-[#ef4444] text-[11px] mt-1 ml-1">
                {{ errors.password }}
              </p>
            </div>

            <div class="flex items-center justify-between mb-5">
              <label class="flex items-center gap-2 cursor-pointer select-none">
                <input v-model="chked" type="checkbox" class="sr-only" />
                <div
                  aria-hidden="true"
                  class="w-[17px] h-[17px] border-2 rounded-md transition-all flex items-center justify-center"
                  :class="chked ? 'bg-[#1a7abf] border-[#1a7abf]' : 'bg-white border-[#ddeaf5]'"
                >
                  <span v-if="chked" class="text-white text-[10px]">✓</span>
                </div>
                <span class="text-xs text-[#4a6078]">Ingat saya</span>
              </label>
              <router-link
                to="/kontak"
                class="text-xs font-semibold text-[#1a7abf] hover:underline"
              >
                Lupa password?
              </router-link>
            </div>

            <button
              type="button"
              @click="handleLogin"
              :disabled="isSubmitting"
              class="w-full p-3 rounded-xl bg-gradient-to-r from-[#1a7abf] to-[#3aaee0] text-white font-bold text-sm shadow-[0_4px_16px_rgba(26,122,191,0.35)] transition-all hover:-translate-y-px hover:shadow-[0_6px_20px_rgba(26,122,191,0.4)] active:translate-y-0 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <svg v-if="isSubmitting" class="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="rgba(255,255,255,0.3)"
                  stroke-width="3"
                ></circle>
                <path
                  fill="white"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              {{ isSubmitting ? 'Memverifikasi...' : 'Masuk ke Dashboard' }}
              <span v-if="!isSubmitting">→</span>
            </button>
          </div>
          <router-link
            to="/"
            class="flex items-center justify-center gap-1.5 mt-4.5 text-xs text-[#9ab0c4] hover:text-[#1a7abf] transition-all"
          >
            <span>←</span> Kembali ke Website Sekolah
          </router-link>
          <div class="text-center text-[11px] text-[#4a6078]/40 mt-2.5">
            {{ sekolahStore.pageMeta.title }}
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
.font-poppins {
  font-family: 'Satoshi', sans-serif;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-7px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.field-err {
  animation: slideDown 0.22s ease;
}

/* Custom transitions */
.role-btn,
.input-field,
.submit-btn,
.sso-btn {
  will-change: transform, background-color, border-color, box-shadow;
}

@media (max-width: 720px) {
  .login-wrap {
    max-width: 100%;
    min-height: 100vh;
    border-radius: 0;
    box-shadow: none;
    flex-direction: column;
  }
  .left-panel {
    width: 100%;
    min-width: unset;
    padding: 28px 24px;
    flex-direction: row;
    align-items: center;
    gap: 20px;
    justify-content: flex-start;
  }
  .brand {
    margin-bottom: 0;
  }
  .left-title,
  .left-desc,
  .feat-list,
  .pt-6 {
    display: none;
  }
  .right-panel {
    padding: 28px 20px;
    align-items: flex-start;
  }
}
</style>
