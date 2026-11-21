<script setup lang="ts">
import { computed, ref } from 'vue';
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import axios from 'axios';
import { apiErrorMessage, getSchoolLogoUrl } from './themeData';

const sekolahStore = useSekolahStore();
const { showNotification, notificationType, notificationMessage, displayNotification } =
  useNotification();
const role = ref<'pegawai' | 'admin'>('pegawai');
const username = ref('');
const password = ref('');
const isPasswordVisible = ref(false);
const isSubmitting = ref(false);
const formError = ref('');
const fieldErrors = ref<Record<'username' | 'password', string>>({
  username: '',
  password: '',
});
const logoFailed = ref(false);
const logoUrl = computed(() =>
  getSchoolLogoUrl({
    name: sekolahStore.pageMeta.title,
    logo: sekolahStore.pageMeta.logo,
    icon: sekolahStore.pageMeta.icon,
  }),
);

function validateForm() {
  fieldErrors.value = { username: '', password: '' };
  let valid = true;
  if (!username.value.trim()) {
    fieldErrors.value.username = 'Username wajib diisi.';
    valid = false;
  }
  if (!password.value) {
    fieldErrors.value.password = 'Kata sandi wajib diisi.';
    valid = false;
  }
  return valid;
}

function setRole(nextRole: 'pegawai' | 'admin') {
  role.value = nextRole;
  formError.value = '';
  fieldErrors.value = { username: '', password: '' };
}

async function handleLogin() {
  if (isSubmitting.value || !validateForm()) return;
  isSubmitting.value = true;
  formError.value = '';
  try {
    const response = await axios.post(
      `${API_URL}/sekolah/${sekolahStore.uuid}/auth/login`,
      {
        role: role.value,
        username: username.value.trim(),
        password: password.value,
      },
      { withCredentials: true },
    );

    if (response.status === 201) {
      localStorage.setItem('uuid', sekolahStore.uuid);
      localStorage.setItem('user-role', role.value);
      displayNotification('Login berhasil. Mengalihkan ke portal...', 'success');
      window.setTimeout(() => {
        window.location.href = '/dashboard';
      }, 700);
    }
  } catch (error) {
    formError.value = apiErrorMessage(
      error,
      'Login gagal. Periksa kembali username dan kata sandi.',
    );
    displayNotification(formError.value, 'error');
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <div class="default-theme login-page">
    <main class="login-grid">
      <section class="login-story" aria-labelledby="login-story-title">
        <router-link to="/" class="login-brand">
          <span class="login-brand__logo">
            <img
              v-if="logoUrl && !logoFailed"
              :src="logoUrl"
              :alt="`Logo ${sekolahStore.pageMeta.title}`"
              @error="logoFailed = true"
            />
            <span v-else>{{ sekolahStore.pageMeta.title?.charAt(0) || 'S' }}</span>
          </span>
          <span>
            <strong>{{ sekolahStore.pageMeta.title || 'Sekolah' }}</strong>
            <small>Portal sekolah</small>
          </span>
        </router-link>

        <div>
          <p class="default-kicker">Akses terpadu</p>
          <h1 id="login-story-title">Kembali ke ruang kerja sekolah.</h1>
          <p>
            Masuk untuk mengelola layanan sekolah melalui akun pegawai atau administrator yang telah
            terdaftar.
          </p>
        </div>

        <p class="login-story__note">
          Sesi autentikasi disimpan sebagai cookie aman oleh server. Jangan membagikan kata sandi
          kepada siapa pun.
        </p>
      </section>

      <section class="login-panel" aria-labelledby="login-title">
        <div class="login-panel__inner">
          <div>
            <p class="default-kicker">Selamat datang kembali</p>
            <h2 id="login-title">Masuk ke portal</h2>
            <p class="login-panel__intro">
              Pilih jenis akun, lalu gunakan kredensial yang diberikan sekolah.
            </p>
          </div>

          <div class="role-switcher" role="group" aria-label="Jenis akun">
            <button type="button" :aria-pressed="role === 'pegawai'" @click="setRole('pegawai')">
              Pegawai
            </button>
            <button type="button" :aria-pressed="role === 'admin'" @click="setRole('admin')">
              Administrator
            </button>
          </div>

          <form class="login-form" novalidate @submit.prevent="handleLogin">
            <div v-if="formError" class="default-alert default-alert--error" role="alert">
              {{ formError }}
            </div>

            <label class="default-label">
              {{ role === 'pegawai' ? 'Username / NIP' : 'Username administrator' }}
              <input
                v-model="username"
                class="default-input"
                type="text"
                autocomplete="username"
                :aria-invalid="Boolean(fieldErrors.username)"
                :aria-describedby="fieldErrors.username ? 'login-username-error' : undefined"
              />
              <span v-if="fieldErrors.username" id="login-username-error" class="field-error">
                {{ fieldErrors.username }}
              </span>
            </label>

            <label class="default-label">
              Kata sandi
              <span class="password-field">
                <input
                  v-model="password"
                  class="default-input"
                  :type="isPasswordVisible ? 'text' : 'password'"
                  autocomplete="current-password"
                  :aria-invalid="Boolean(fieldErrors.password)"
                  :aria-describedby="fieldErrors.password ? 'login-password-error' : undefined"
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
              <span v-if="fieldErrors.password" id="login-password-error" class="field-error">
                {{ fieldErrors.password }}
              </span>
            </label>

            <div class="login-help">
              <span>Lupa kata sandi? Hubungi administrator sekolah.</span>
              <router-link to="/kontak">Bantuan akses</router-link>
            </div>

            <button type="submit" class="default-button login-submit" :disabled="isSubmitting">
              {{ isSubmitting ? 'Memverifikasi akun...' : 'Masuk ke portal' }}
            </button>
          </form>

          <div class="login-footer">
            <router-link to="/">← Kembali ke beranda</router-link>
            <router-link to="/login-pegawai">Portal khusus pegawai</router-link>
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
.login-page {
  background: var(--default-surface);
}

.login-grid {
  display: grid;
  min-height: 100vh;
  grid-template-columns: minmax(360px, 0.95fr) minmax(420px, 1.05fr);
}

.login-story {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 44px;
  padding: clamp(26px, 5vw, 64px);
  background:
    linear-gradient(150deg, rgba(154, 79, 50, 0.25), transparent 42%), var(--default-primary);
  color: rgba(255, 255, 255, 0.72);
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 13px;
  color: #fff;
  text-decoration: none;
}

.login-brand__logo {
  display: grid;
  width: 54px;
  height: 54px;
  place-items: center;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.5rem;
}

.login-brand__logo img {
  width: 100%;
  height: 100%;
  padding: 7px;
  object-fit: contain;
}

.login-brand > span:last-child {
  display: grid;
  gap: 3px;
}

.login-brand strong {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.2rem;
}

.login-brand small {
  color: rgba(255, 255, 255, 0.58);
  font-size: 0.7rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.login-story h1 {
  max-width: 660px;
  margin: 0;
  color: #fff;
  font-size: clamp(3rem, 7vw, 6.4rem);
  line-height: 0.94;
}

.login-story .default-kicker {
  color: #efb99f;
}

.login-story > div > p:last-child {
  max-width: 570px;
  margin: 22px 0 0;
  font-size: 1rem;
  line-height: 1.75;
}

.login-story__note {
  max-width: 560px;
  margin: 0;
  padding-top: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.18);
  color: rgba(255, 255, 255, 0.52);
  font-size: 0.74rem;
  line-height: 1.6;
}

.login-panel {
  display: grid;
  place-items: center;
  padding: 32px 20px;
  background: var(--default-canvas);
}

.login-panel__inner {
  display: grid;
  width: min(100%, 480px);
  gap: 26px;
}

.login-panel h2 {
  margin: 0;
  font-size: clamp(2.6rem, 5vw, 4.4rem);
  line-height: 0.98;
}

.login-panel__intro {
  margin: 12px 0 0;
  color: var(--default-muted);
  line-height: 1.65;
}

.role-switcher {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 4px;
  border: 1px solid var(--default-line);
  border-radius: var(--default-radius);
  background: var(--default-surface);
}

.role-switcher button {
  min-height: 42px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--default-muted);
  font-size: 0.8rem;
  font-weight: 800;
  cursor: pointer;
}

.role-switcher button[aria-pressed='true'] {
  background: var(--default-primary);
  color: #fff;
}

.login-form {
  display: grid;
  gap: 18px;
  padding: 28px;
  border: 1px solid var(--default-line);
  border-radius: var(--default-radius);
  background: var(--default-surface);
}

.password-field {
  position: relative;
  display: block;
}

.password-field .default-input {
  padding-right: 104px;
}

.password-field button {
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

.field-error {
  color: var(--default-danger);
  font-size: 0.72rem;
  font-weight: 600;
}

.login-help {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  color: var(--default-muted);
  font-size: 0.74rem;
  line-height: 1.5;
}

.login-help a {
  color: var(--default-accent);
  font-weight: 800;
  text-decoration: none;
}

.login-submit {
  width: 100%;
  min-height: 48px;
}

.login-footer {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  color: var(--default-muted);
  font-size: 0.74rem;
}

.login-footer a {
  text-decoration: none;
}

.login-footer a:hover {
  color: var(--default-accent);
}

@media (max-width: 900px) {
  .login-grid {
    grid-template-columns: 1fr;
  }

  .login-story {
    min-height: 44vh;
  }
}

@media (max-width: 520px) {
  .login-story {
    padding: 24px 16px 34px;
  }

  .login-story h1 {
    font-size: clamp(2.7rem, 15vw, 4.2rem);
  }

  .login-panel {
    padding: 24px 16px;
  }

  .login-form {
    padding: 20px;
  }

  .login-help,
  .login-footer {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
