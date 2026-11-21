<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { apiErrorMessage, getSchoolLogoUrl } from './themeData';

const router = useRouter();
const sekolahStore = useSekolahStore();
const { showNotification, notificationType, notificationMessage, displayNotification } =
  useNotification();
const username = ref('');
const password = ref('');
const isPasswordVisible = ref(false);
const isSubmitting = ref(false);
const formError = ref('');
const currentTime = ref('');
const currentDate = ref('');
const logoFailed = ref(false);
let clockTimer: number | null = null;

const logoUrl = computed(() =>
  getSchoolLogoUrl({
    name: sekolahStore.pageMeta.title,
    logo: sekolahStore.pageMeta.logo,
    icon: sekolahStore.pageMeta.icon,
  }),
);

function updateClock() {
  const now = new Date();
  currentTime.value = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(now);
  currentDate.value = new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(now);
}

async function handleLogin() {
  formError.value = '';
  if (!username.value.trim() || !password.value) {
    formError.value = 'Username dan kata sandi wajib diisi.';
    return;
  }
  if (isSubmitting.value) return;

  isSubmitting.value = true;
  try {
    const response = await axios.post(
      `${API_URL}/sekolah/${sekolahStore.uuid}/login_pegawai`,
      {
        username: username.value.trim(),
        password: password.value,
      },
      { withCredentials: true },
    );
    if (response.status === 201 && response.data?.data) {
      localStorage.setItem('pegawai_data', JSON.stringify(response.data.data));
      localStorage.setItem('user-role', 'pegawai');
      displayNotification('Login pegawai berhasil. Membuka area pegawai...', 'success');
      window.setTimeout(() => router.push('/pegawai'), 500);
    } else {
      throw new Error('Respons login tidak valid.');
    }
  } catch (error) {
    formError.value = apiErrorMessage(
      error,
      'Login pegawai gagal. Periksa username dan kata sandi.',
    );
    displayNotification(formError.value, 'error');
  } finally {
    isSubmitting.value = false;
  }
}

onMounted(() => {
  updateClock();
  clockTimer = window.setInterval(updateClock, 1000);
});

onUnmounted(() => {
  if (clockTimer !== null) window.clearInterval(clockTimer);
});
</script>

<template>
  <div class="default-theme employee-login">
    <main class="employee-login__shell">
      <section class="employee-login__intro">
        <router-link to="/" class="employee-brand">
          <span>
            <img
              v-if="logoUrl && !logoFailed"
              :src="logoUrl"
              :alt="`Logo ${sekolahStore.pageMeta.title}`"
              @error="logoFailed = true"
            />
            <span v-else>{{ sekolahStore.pageMeta.title?.charAt(0) || 'S' }}</span>
          </span>
          <strong>{{ sekolahStore.pageMeta.title || 'Sekolah' }}</strong>
        </router-link>

        <div class="employee-clock" aria-live="off">
          <strong>{{ currentTime }}</strong>
          <span>{{ currentDate }}</span>
        </div>

        <div class="employee-login__copy">
          <p class="default-kicker">Area pegawai</p>
          <h1>Masuk dengan akun pegawai sekolah.</h1>
          <p>
            Portal ini digunakan untuk mengakses data pegawai dan layanan presensi yang tersedia
            setelah autentikasi server berhasil.
          </p>
        </div>
      </section>

      <section class="employee-login__form-panel" aria-labelledby="employee-login-title">
        <div class="employee-login__form-wrap">
          <p class="default-kicker">Portal staff</p>
          <h2 id="employee-login-title">Login pegawai</h2>
          <p>Gunakan username dan kata sandi akun pegawai Anda.</p>

          <form class="employee-form" @submit.prevent="handleLogin">
            <div v-if="formError" class="default-alert default-alert--error" role="alert">
              {{ formError }}
            </div>
            <label class="default-label">
              Username / NIP
              <input
                v-model="username"
                class="default-input"
                type="text"
                autocomplete="username"
                required
              />
            </label>
            <label class="default-label">
              Kata sandi
              <span class="employee-password">
                <input
                  v-model="password"
                  class="default-input"
                  :type="isPasswordVisible ? 'text' : 'password'"
                  autocomplete="current-password"
                  required
                />
                <button
                  type="button"
                  :aria-label="
                    isPasswordVisible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                  "
                  :aria-pressed="isPasswordVisible"
                  @click="isPasswordVisible = !isPasswordVisible"
                >
                  {{ isPasswordVisible ? 'Sembunyikan' : 'Tampilkan' }}
                </button>
              </span>
            </label>
            <button type="submit" class="default-button" :disabled="isSubmitting">
              {{ isSubmitting ? 'Memverifikasi akun...' : 'Masuk ke area pegawai' }}
            </button>
          </form>

          <div class="employee-login__links">
            <router-link to="/login">Login sekolah / administrator</router-link>
            <router-link to="/">Kembali ke beranda</router-link>
          </div>
        </div>
      </section>
    </main>

    <Notification
      :showNotification="showNotification"
      :notificationType="notificationType"
      :notificationMessage="notificationMessage"
      @close="showNotification = false"
    />
  </div>
</template>

<style scoped>
.employee-login {
  min-height: 100vh;
  background: var(--default-canvas);
}

.employee-login__shell {
  display: grid;
  min-height: 100vh;
  grid-template-columns: minmax(360px, 0.9fr) minmax(420px, 1.1fr);
}

.employee-login__intro {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 42px;
  padding: clamp(26px, 5vw, 64px);
  background:
    linear-gradient(155deg, rgba(154, 79, 50, 0.28), transparent 45%), var(--default-primary);
  color: rgba(255, 255, 255, 0.72);
}

.employee-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #fff;
  text-decoration: none;
}

.employee-brand > span {
  display: grid;
  width: 50px;
  height: 50px;
  place-items: center;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.34);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.4rem;
}

.employee-brand img {
  width: 100%;
  height: 100%;
  padding: 7px;
  object-fit: contain;
}

.employee-brand strong {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.2rem;
}

.employee-clock {
  display: grid;
  gap: 5px;
}

.employee-clock strong {
  color: #fff;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(2.6rem, 5vw, 4.7rem);
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.employee-clock span {
  color: rgba(255, 255, 255, 0.55);
  font-size: 0.76rem;
  text-transform: capitalize;
}

.employee-login__copy h1 {
  max-width: 680px;
  margin: 0;
  color: #fff;
  font-size: clamp(3rem, 6vw, 5.8rem);
  line-height: 0.95;
}

.employee-login__copy .default-kicker {
  color: #efb99f;
}

.employee-login__copy > p:last-child {
  max-width: 570px;
  margin: 20px 0 0;
  line-height: 1.75;
}

.employee-login__form-panel {
  display: grid;
  place-items: center;
  padding: 30px 20px;
  background: var(--default-surface);
}

.employee-login__form-wrap {
  width: min(100%, 480px);
}

.employee-login__form-wrap h2 {
  margin: 0;
  font-size: clamp(2.7rem, 5vw, 4.4rem);
  line-height: 0.98;
}

.employee-login__form-wrap > p:not(.default-kicker) {
  margin: 12px 0 26px;
  color: var(--default-muted);
  line-height: 1.65;
}

.employee-form {
  display: grid;
  gap: 18px;
}

.employee-password {
  position: relative;
}

.employee-password .default-input {
  padding-right: 104px;
}

.employee-password button {
  position: absolute;
  top: 50%;
  right: 8px;
  min-height: 34px;
  padding: 5px 8px;
  transform: translateY(-50%);
  border: 0;
  background: transparent;
  color: var(--default-accent);
  font-size: 0.72rem;
  font-weight: 800;
  cursor: pointer;
}

.employee-login__links {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-top: 24px;
  color: var(--default-muted);
  font-size: 0.74rem;
}

.employee-login__links a {
  text-decoration: none;
}

.employee-login__links a:hover {
  color: var(--default-accent);
}

@media (max-width: 900px) {
  .employee-login__shell {
    grid-template-columns: 1fr;
  }

  .employee-login__intro {
    min-height: 46vh;
  }
}

@media (max-width: 520px) {
  .employee-login__intro {
    padding: 24px 16px 34px;
  }

  .employee-login__form-panel {
    padding: 28px 16px;
  }

  .employee-login__links {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
