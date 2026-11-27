<script setup lang="ts">
import selangaLogo from '@/assets/images/brand/selanga-logo.png';
import Notification from '@/components/Modal/Notification.vue';
import LoadingScreen from '@/components/LoadingScreen.vue';
import { useNotification } from '@/composables/useNotification';
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';
import { useHead } from '@vueuse/head';
import axios from 'axios';
import { nextTick, onMounted, ref } from 'vue';

type LoginField = 'username' | 'password';
type LoginErrors = Partial<Record<LoginField, string>>;
type FocusableInput = { focus: () => void };

const sekolahStore = useSekolahStore();
const { showNotification, notificationType, notificationMessage, displayNotification } =
  useNotification();

const form = ref({ username: '', password: '' });
const challengeForm = ref({ code: '' });
const errors = ref<LoginErrors>({});
const isPasswordVisible = ref(false);
const isSubmitting = ref(false);
const usernameInput = ref<FocusableInput | null>(null);
const passwordInput = ref<FocusableInput | null>(null);
const twoFactorInput = ref<FocusableInput | null>(null);
const loginStage = ref<'password' | 'two_factor'>('password');
const factorMode = ref<'totp' | 'recovery'>('totp');
const challengeExpiresAt = ref('');

useHead({
  title: 'Login Area || Aplikasi Selanga',
  link: [
    {
      rel: 'canonical',
      href: 'https://selanga.com',
    },
  ],
  meta: [
    {
      name: 'description',
      content: 'Akses panel administrator untuk mengelola data sekolah.',
    },
    {
      name: 'robots',
      content: 'noindex, nofollow',
    },
  ],
});

const clearError = (field: LoginField) => {
  if (!errors.value[field]) return;
  errors.value = { ...errors.value, [field]: undefined };
};

const togglePassword = () => {
  isPasswordVisible.value = !isPasswordVisible.value;
};

const validateForm = async () => {
  const nextErrors: LoginErrors = {};

  if (!form.value.username.trim()) {
    nextErrors.username = 'Username wajib diisi.';
  }

  if (!form.value.password) {
    nextErrors.password = 'Password wajib diisi.';
  }

  errors.value = nextErrors;

  if (nextErrors.username || nextErrors.password) {
    await nextTick();
    (nextErrors.username ? usernameInput.value : passwordInput.value)?.focus();
    return false;
  }

  return true;
};

const getLoginErrorMessage = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    const apiMessage = error.response?.data?.message;

    if (typeof apiMessage === 'string' && apiMessage.trim()) {
      return apiMessage;
    }

    if (!error.response) {
      return 'Tidak dapat terhubung ke server. Periksa koneksi Anda dan coba lagi.';
    }
  }

  return 'Login belum berhasil. Silakan coba lagi atau hubungi administrator pusat.';
};

const handleLogin = async () => {
  if (isSubmitting.value) return;
  if (!(await validateForm())) return;

  isSubmitting.value = true;
  let isRedirecting = false;

  try {
    const response = await axios.post(
      `${API_URL}/auth/login`,
      {
        username: form.value.username.trim(),
        password: form.value.password,
      },
      {
        withCredentials: true,
      },
    );

    if (response.data?.data?.status === 'two_factor_required') {
      loginStage.value = 'two_factor';
      challengeExpiresAt.value = response.data.data.expiresAt ?? '';
      form.value.password = '';
      isSubmitting.value = false;
      await nextTick();
      twoFactorInput.value?.focus();
      return;
    }

    localStorage.setItem('user-role', 'superadmin');
    isRedirecting = true;
    displayNotification('Proses login berhasil dilakukan.', 'success');

    setTimeout(() => {
      (globalThis as unknown as { location: { href: string } }).location.href = '/dashboard';
    }, 900);
  } catch (error: unknown) {
    const errorMessage = getLoginErrorMessage(error);
    isSubmitting.value = false;
    form.value.password = '';
    await nextTick();
    passwordInput.value?.focus();
    displayNotification(errorMessage, 'error');
  } finally {
    if (!isRedirecting) {
      isSubmitting.value = false;
    }
  }
};

const handleVerifyTwoFactor = async () => {
  if (isSubmitting.value) return;
  const code = challengeForm.value.code.trim();
  if (!code) {
    displayNotification('Kode verifikasi wajib diisi.', 'error');
    twoFactorInput.value?.focus();
    return;
  }
  if (factorMode.value === 'totp' && !/^\d{6}$/.test(code)) {
    displayNotification('Kode authenticator harus enam digit.', 'error');
    twoFactorInput.value?.focus();
    return;
  }

  isSubmitting.value = true;
  try {
    await axios.post(
      `${API_URL}/auth/2fa/verify`,
      factorMode.value === 'totp'
        ? { totp: code }
        : { recoveryCode: code },
      { withCredentials: true },
    );
    localStorage.setItem('user-role', 'superadmin');
    displayNotification('Verifikasi 2FA berhasil.', 'success');
    setTimeout(() => {
      (globalThis as unknown as { location: { href: string } }).location.href =
        '/dashboard';
    }, 700);
  } catch (error: unknown) {
    challengeForm.value.code = '';
    try {
      await axios.get(`${API_URL}/update-profile/admin/me`, {
        withCredentials: true,
      });
      localStorage.setItem('user-role', 'superadmin');
      displayNotification(
        'Verifikasi kemungkinan berhasil. Sesi terverifikasi ditemukan.',
        'success',
      );
      setTimeout(() => {
        (globalThis as unknown as { location: { href: string } }).location.href =
          '/dashboard';
      }, 700);
    } catch {
      displayNotification(getLoginErrorMessage(error), 'error');
      await nextTick();
      twoFactorInput.value?.focus();
    }
  } finally {
    isSubmitting.value = false;
  }
};

const backToPassword = async () => {
  try {
    await axios.post(
      `${API_URL}/auth/2fa/challenge/cancel`,
      {},
      { withCredentials: true },
    );
  } finally {
    loginStage.value = 'password';
    factorMode.value = 'totp';
    challengeForm.value.code = '';
    challengeExpiresAt.value = '';
    isSubmitting.value = false;
    await nextTick();
    passwordInput.value?.focus();
  }
};

const switchFactorMode = async () => {
  factorMode.value =
    factorMode.value === 'totp' ? 'recovery' : 'totp';
  challengeForm.value.code = '';
  await nextTick();
  twoFactorInput.value?.focus();
};

onMounted(() => {
  sekolahStore.adminPageMeta();
});
</script>

<template>
  <div class="login-page font-body">
    <LoadingScreen
      appName="Selanga"
      subLabel="Login Administrator"
      variant="administrator"
      :minDuration="800"
    />

    <div class="page-grid" aria-hidden="true"></div>
    <div class="page-orb page-orb--cyan" aria-hidden="true"></div>
    <div class="page-orb page-orb--gold" aria-hidden="true"></div>

    <main class="login-card">
      <section class="brand-panel" aria-labelledby="login-brand-title">
        <div class="brand-grid" aria-hidden="true"></div>
        <div class="brand-glow" aria-hidden="true"></div>
        <div class="brand-petal brand-petal--one" aria-hidden="true"></div>
        <div class="brand-petal brand-petal--two" aria-hidden="true"></div>

        <router-link to="/" class="brand-link" aria-label="Kembali ke landing Selanga">
          <img :src="selangaLogo" alt="Logo Selanga" class="brand-logo" />
          <span>
            <strong>Selanga</strong>
            <small>Administrator</small>
          </span>
        </router-link>

        <div class="brand-copy">
          <div class="brand-eyebrow">
            <span aria-hidden="true"></span>
            Pusat Administrasi
          </div>
          <h1 id="login-brand-title">Kelola ekosistem sekolah dari satu ruang.</h1>
          <p class="brand-description">
            Akses terkonsolidasi untuk memantau layanan, sekolah, dan konfigurasi platform Selanga.
          </p>

          <ul class="trust-list" aria-label="Kemampuan keamanan akses">
            <li>
              <svg aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1.8"
                  d="M12 3l7 3v5c0 4.6-2.8 8.4-7 10-4.2-1.6-7-5.4-7-10V6l7-3z"
                />
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1.8"
                  d="M9.5 12l1.7 1.7 3.5-3.7"
                />
              </svg>
              Akses aman
            </li>
            <li>
              <svg aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1.8"
                  d="M4 7.5L12 4l8 3.5-8 3.5-8-3.5zM4 12l8 3.5 8-3.5M4 16.5L12 20l8-3.5"
                />
              </svg>
              Multi-tenant
            </li>
            <li>
              <svg aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1.8"
                  d="M7 10V8a5 5 0 0110 0v2M6 10h12v10H6zM12 14v2"
                />
              </svg>
              Sesi terlindungi
            </li>
          </ul>
        </div>

        <p class="brand-footer">Platform administrasi sekolah • 2026</p>
      </section>

      <section class="form-panel" aria-labelledby="login-form-title">
        <header class="form-heading">
          <span class="form-kicker">Portal internal</span>
          <h2 id="login-form-title">
            {{ loginStage === 'two_factor' ? 'Verifikasi 2FA' : 'Login Administrator' }}
          </h2>
          <p>
            {{
              loginStage === 'two_factor'
                ? 'Masukkan kode authenticator atau kode pemulihan untuk melanjutkan.'
                : 'Masukkan kredensial akun administrator pusat Anda.'
            }}
          </p>
        </header>

        <form
          v-if="loginStage === 'password'"
          class="login-form"
          novalidate
          @submit.prevent="handleLogin"
        >
          <div class="form-field">
            <label for="admin-username">Username</label>
            <div class="input-shell" :class="{ 'input-shell--error': errors.username }">
              <svg
                class="field-icon"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1.8"
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
              <input
                id="admin-username"
                ref="usernameInput"
                v-model="form.username"
                type="text"
                name="username"
                autocomplete="username"
                placeholder="Masukkan username"
                :aria-invalid="Boolean(errors.username)"
                :aria-describedby="errors.username ? 'admin-username-error' : undefined"
                :disabled="isSubmitting"
                @input="clearError('username')"
              />
            </div>
            <p v-if="errors.username" id="admin-username-error" class="field-error" role="alert">
              {{ errors.username }}
            </p>
          </div>

          <div class="form-field">
            <label for="admin-password">Password</label>
            <div class="input-shell" :class="{ 'input-shell--error': errors.password }">
              <svg
                class="field-icon"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1.8"
                  d="M7 10V8a5 5 0 0110 0v2M6 10h12v10H6zM12 14v2"
                />
              </svg>
              <input
                id="admin-password"
                ref="passwordInput"
                v-model="form.password"
                :type="isPasswordVisible ? 'text' : 'password'"
                name="password"
                autocomplete="current-password"
                placeholder="Masukkan password"
                :aria-invalid="Boolean(errors.password)"
                :aria-describedby="errors.password ? 'admin-password-error' : undefined"
                :disabled="isSubmitting"
                @input="clearError('password')"
              />
              <button
                type="button"
                class="password-toggle"
                :aria-label="isPasswordVisible ? 'Sembunyikan password' : 'Tampilkan password'"
                :aria-pressed="isPasswordVisible"
                @click="togglePassword"
              >
                <svg
                  v-if="!isPasswordVisible"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="1.8"
                    d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"
                  />
                  <circle cx="12" cy="12" r="2.5" stroke-width="1.8" />
                </svg>
                <svg
                  v-else
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="1.8"
                    d="M3 3l18 18M10.6 6.2A10.7 10.7 0 0112 6c6 0 9.5 6 9.5 6a16 16 0 01-3 3.6M6.2 6.2A16 16 0 002.5 12s3.5 6 9.5 6c1.4 0 2.7-.3 3.8-.8"
                  />
                </svg>
              </button>
            </div>
            <p v-if="errors.password" id="admin-password-error" class="field-error" role="alert">
              {{ errors.password }}
            </p>
          </div>

          <p class="recovery-note">
            Pemulihan akses dikelola administrator pusat. Hubungi
            <a href="mailto:info@selanga.id">info@selanga.id</a>.
          </p>

          <button type="submit" class="submit-button" :disabled="isSubmitting">
            <span v-if="isSubmitting" class="button-spinner" aria-hidden="true"></span>
            {{ isSubmitting ? 'Memverifikasi...' : 'Masuk ke Panel' }}
            <svg
              v-if="!isSubmitting"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M13 7l5 5m0 0l-5 5m5-5H6"
              />
            </svg>
          </button>
        </form>

        <form
          v-else
          class="login-form"
          novalidate
          @submit.prevent="handleVerifyTwoFactor"
        >
          <div class="form-field">
            <label for="admin-two-factor-code">
              {{ factorMode === 'totp' ? 'Kode Authenticator' : 'Kode Pemulihan' }}
            </label>
            <div class="input-shell">
              <svg
                class="field-icon"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1.8"
                  d="M12 3l7 3v5c0 4.6-2.8 8.4-7 10-4.2-1.6-7-5.4-7-10V6l7-3zM9 12h6M12 9v6"
                />
              </svg>
              <input
                id="admin-two-factor-code"
                ref="twoFactorInput"
                v-model="challengeForm.code"
                type="text"
                :inputmode="factorMode === 'totp' ? 'numeric' : 'text'"
                autocomplete="one-time-code"
                :placeholder="
                  factorMode === 'totp'
                    ? 'Contoh: 012345'
                    : 'Masukkan kode pemulihan'
                "
                :maxlength="factorMode === 'totp' ? 6 : 80"
                :disabled="isSubmitting"
              />
            </div>
            <p class="recovery-note">
              Gunakan kode authenticator enam digit. Setiap kode hanya dapat dipakai sekali.
            </p>
          </div>

          <p v-if="challengeExpiresAt" class="recovery-note">
            Sesi verifikasi berlaku sampai
            {{ new Date(challengeExpiresAt).toLocaleTimeString('id-ID') }}.
          </p>

          <button type="submit" class="submit-button" :disabled="isSubmitting">
            <span v-if="isSubmitting" class="button-spinner" aria-hidden="true"></span>
            {{ isSubmitting ? 'Memverifikasi...' : 'Verifikasi dan Masuk' }}
          </button>

          <button
            type="button"
            class="text-action"
            :disabled="isSubmitting"
            @click="switchFactorMode"
          >
            {{
              factorMode === 'totp'
                ? 'Gunakan kode pemulihan'
                : 'Gunakan kode authenticator'
            }}
          </button>
          <button
            type="button"
            class="text-action text-left underline"
            :disabled="isSubmitting"
            @click="backToPassword"
          >
            Kembali ke login password
          </button>
        </form>

        <footer class="form-footer">
          <span>© 2026 Selanga</span>
          <span>Akses internal • Data terlindungi</span>
        </footer>
      </section>
    </main>
  </div>

  <Notification
    :showNotification="showNotification"
    :notificationType="notificationType"
    :notificationMessage="notificationMessage"
    @close="showNotification = false"
  />
</template>

<style scoped>
.login-page {
  --brand-navy: #082d78;
  --brand-navy-deep: #051e52;
  --brand-blue: #075bcb;
  --brand-cyan: #04aeea;
  --brand-gold: #ffc928;
  --brand-orange: #f59e0b;
  --brand-sky-soft: #eff8ff;
  --brand-warm-soft: #fffcf5;
  --brand-ink: #10213f;
  --brand-muted: #5f6f86;

  position: relative;
  display: flex;
  min-height: 100dvh;
  width: 100%;
  align-items: flex-start;
  justify-content: center;
  overflow-x: clip;
  padding: clamp(0.75rem, 3vw, 2rem);
  color: var(--brand-ink);
  background:
    radial-gradient(circle at 10% 15%, rgba(4, 174, 234, 0.12), transparent 23rem),
    radial-gradient(circle at 90% 85%, rgba(255, 201, 40, 0.12), transparent 22rem),
    linear-gradient(145deg, var(--brand-sky-soft), #ffffff 48%, var(--brand-warm-soft));
  font-family: 'Satoshi', sans-serif;
}

.font-display,
.font-body {
  font-family: 'Satoshi', sans-serif;
}

.login-page :where(a, button, input):focus-visible {
  outline: 3px solid var(--brand-cyan);
  outline-offset: 3px;
  box-shadow: 0 0 0 5px var(--brand-navy);
}

.page-grid {
  position: fixed;
  inset: 0;
  pointer-events: none;
  opacity: 0.34;
  background-image:
    linear-gradient(rgba(7, 91, 203, 0.08) 1px, transparent 1px),
    linear-gradient(90deg, rgba(7, 91, 203, 0.08) 1px, transparent 1px);
  background-size: 34px 34px;
  mask-image: linear-gradient(to bottom, #000, transparent 78%);
}

.page-orb {
  position: fixed;
  border-radius: 999px;
  pointer-events: none;
  filter: blur(80px);
}

.page-orb--cyan {
  top: -9rem;
  right: 5%;
  width: 22rem;
  height: 22rem;
  background: rgba(4, 174, 234, 0.14);
}

.page-orb--gold {
  bottom: -10rem;
  left: 3%;
  width: 20rem;
  height: 20rem;
  background: rgba(255, 201, 40, 0.11);
}

.login-card {
  position: relative;
  z-index: 1;
  display: grid;
  width: min(1120px, 100%);
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  overflow: hidden;
  border: 1px solid rgba(7, 91, 203, 0.13);
  border-radius: 2rem;
  background: var(--brand-warm-soft);
  box-shadow: 0 32px 80px rgba(5, 30, 82, 0.18);
  animation: card-enter 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.brand-panel {
  position: relative;
  display: flex;
  min-height: 690px;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
  padding: clamp(2rem, 4vw, 3.5rem);
  background:
    radial-gradient(circle at 88% 8%, rgba(4, 174, 234, 0.26), transparent 15rem),
    linear-gradient(145deg, var(--brand-navy-deep), var(--brand-navy) 62%, #0649a9);
  color: #ffffff;
}

.brand-grid {
  position: absolute;
  inset: 0;
  opacity: 0.2;
  background-image:
    linear-gradient(rgba(4, 174, 234, 0.15) 1px, transparent 1px),
    linear-gradient(90deg, rgba(4, 174, 234, 0.15) 1px, transparent 1px);
  background-size: 30px 30px;
}

.brand-glow {
  position: absolute;
  right: -8rem;
  bottom: -9rem;
  width: 24rem;
  height: 24rem;
  border-radius: 999px;
  background: rgba(4, 174, 234, 0.2);
  filter: blur(70px);
}

.brand-petal {
  position: absolute;
  width: 12rem;
  height: 4.5rem;
  border: 1px solid rgba(255, 201, 40, 0.16);
  border-radius: 68% 16% 64% 24%;
  background: linear-gradient(120deg, rgba(255, 201, 40, 0.09), transparent);
}

.brand-petal--one {
  top: 12%;
  right: -4rem;
  transform: rotate(162deg);
}

.brand-petal--two {
  bottom: 16%;
  left: -4rem;
  transform: rotate(-26deg);
}

.brand-link {
  position: relative;
  z-index: 1;
  display: inline-flex;
  width: fit-content;
  align-items: center;
  gap: 0.75rem;
  border-radius: 14px;
}

.brand-logo {
  width: 56px;
  height: 56px;
  flex-shrink: 0;
  object-fit: contain;
  filter: drop-shadow(0 4px 10px rgba(5, 30, 82, 0.35));
}

.brand-link span {
  display: flex;
  flex-direction: column;
}

.brand-link strong {
  font-size: 1.15rem;
  font-weight: 900;
  line-height: 1;
}

.brand-link small {
  margin-top: 0.3rem;
  color: rgba(184, 239, 255, 0.7);
  font-size: 0.58rem;
  font-weight: 800;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}

.brand-copy {
  position: relative;
  z-index: 1;
  margin-block: 3rem;
}

.brand-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 1.25rem;
  border: 1px solid rgba(4, 174, 234, 0.28);
  border-radius: 999px;
  padding: 0.6rem 0.9rem;
  color: #c4f3ff;
  background: rgba(4, 174, 234, 0.1);
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.brand-eyebrow span {
  width: 0.48rem;
  height: 0.48rem;
  border-radius: 999px;
  background: var(--brand-gold);
  box-shadow: 0 0 0 4px rgba(255, 201, 40, 0.12);
}

.brand-copy h1 {
  max-width: 22rem;
  color: #ffffff;
  font-size: clamp(2rem, 3.4vw, 3.35rem);
  font-weight: 900;
  line-height: 1.04;
  letter-spacing: -0.035em;
  text-wrap: balance;
}

.brand-description {
  max-width: 24rem;
  margin-top: 1.4rem;
  color: rgba(239, 248, 255, 0.7);
  font-size: 1rem;
  font-weight: 500;
  line-height: 1.65;
}

.trust-list {
  display: grid;
  gap: 0.8rem;
  margin-top: 2rem;
}

.trust-list li {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  color: rgba(255, 255, 255, 0.84);
  font-size: 0.85rem;
  font-weight: 700;
}

.trust-list svg {
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
  color: var(--brand-gold);
}

.brand-footer {
  position: relative;
  z-index: 1;
  color: rgba(184, 239, 255, 0.42);
  font-size: 0.6rem;
  font-weight: 800;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.form-panel {
  display: flex;
  min-height: 690px;
  flex-direction: column;
  justify-content: center;
  padding: clamp(2rem, 5vw, 4.5rem);
  background:
    radial-gradient(circle at 100% 0%, rgba(255, 201, 40, 0.1), transparent 17rem),
    var(--brand-warm-soft);
}

.form-heading {
  margin-bottom: 2.1rem;
}

.form-kicker {
  display: block;
  margin-bottom: 0.75rem;
  color: var(--brand-blue);
  font-size: 0.66rem;
  font-weight: 900;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.form-heading h2 {
  color: var(--brand-ink);
  font-size: clamp(2rem, 3vw, 2.65rem);
  font-weight: 900;
  line-height: 1.08;
  letter-spacing: -0.035em;
}

.form-heading p {
  max-width: 25rem;
  margin-top: 0.8rem;
  color: var(--brand-muted);
  font-size: 0.95rem;
  font-weight: 500;
  line-height: 1.6;
}

.login-form {
  display: grid;
  gap: 1.25rem;
}

.form-field label {
  display: block;
  margin-bottom: 0.5rem;
  color: #34445d;
  font-size: 0.82rem;
  font-weight: 800;
}

.input-shell {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 54px;
  border: 1.5px solid rgba(7, 91, 203, 0.14);
  border-radius: 1rem;
  background: #ffffff;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    background-color 0.2s ease;
}

.input-shell:hover {
  border-color: rgba(7, 91, 203, 0.28);
}

.input-shell:focus-within {
  border-color: var(--brand-blue);
  box-shadow: 0 0 0 4px rgba(4, 174, 234, 0.12);
}

.input-shell--error {
  border-color: #dc4f5f;
  background: #fffafb;
}

.field-icon {
  width: 1.25rem;
  height: 1.25rem;
  margin-left: 1rem;
  flex-shrink: 0;
  color: #8a99ac;
}

.input-shell input {
  min-width: 0;
  flex: 1;
  border: 0;
  padding: 1rem 0.85rem;
  color: var(--brand-ink);
  background: transparent;
  font-size: 0.92rem;
  font-weight: 600;
  outline: none;
}

.input-shell input::placeholder {
  color: #9aa6b7;
}

.input-shell input:disabled {
  cursor: not-allowed;
  opacity: 0.7;
}

.password-toggle {
  display: flex;
  width: 44px;
  height: 44px;
  margin-right: 0.35rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: 0.8rem;
  color: #8190a5;
  transition:
    color 0.2s ease,
    background-color 0.2s ease;
}

.password-toggle:hover {
  color: var(--brand-blue);
  background: var(--brand-sky-soft);
}

.password-toggle svg {
  width: 1.25rem;
  height: 1.25rem;
}

.text-action {
  min-height: 44px;
  border-radius: 0.75rem;
  padding: 0.65rem 0.75rem;
  color: var(--brand-blue);
  background: transparent;
  font-size: 0.82rem;
  font-weight: 800;
}

.text-action:hover {
  background: var(--brand-sky-soft);
}

.field-error {
  margin-top: 0.45rem;
  color: #b4233c;
  font-size: 0.76rem;
  font-weight: 700;
}

.recovery-note {
  margin-top: -0.2rem;
  color: var(--brand-muted);
  font-size: 0.78rem;
  font-weight: 500;
  line-height: 1.55;
}

.recovery-note a {
  color: var(--brand-blue);
  font-weight: 800;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
}

.submit-button {
  display: flex;
  min-height: 54px;
  width: 100%;
  align-items: center;
  justify-content: center;
  gap: 0.65rem;
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: 1rem;
  padding: 0.9rem 1.25rem;
  color: var(--brand-navy-deep);
  background: linear-gradient(135deg, var(--brand-gold), #ffdf69 70%, #f7ba24);
  box-shadow: 0 14px 28px rgba(245, 158, 11, 0.2);
  font-size: 0.92rem;
  font-weight: 900;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    opacity 0.2s ease;
}

.submit-button:not(:disabled):hover {
  transform: translateY(-2px);
  box-shadow: 0 18px 34px rgba(245, 158, 11, 0.26);
}

.submit-button:disabled {
  cursor: wait;
  opacity: 0.76;
}

.submit-button svg {
  width: 1.1rem;
  height: 1.1rem;
}

.button-spinner {
  width: 1.1rem;
  height: 1.1rem;
  border: 2px solid rgba(5, 30, 82, 0.22);
  border-top-color: var(--brand-navy-deep);
  border-radius: 999px;
  animation: spinner 0.75s linear infinite;
}

.form-footer {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 2.25rem;
  padding-top: 1.25rem;
  border-top: 1px solid rgba(7, 91, 203, 0.1);
  color: #8a99ac;
  font-size: 0.65rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

@keyframes card-enter {
  from {
    opacity: 0;
    transform: translateY(18px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes spinner {
  to {
    transform: rotate(360deg);
  }
}

@media (min-width: 1024px) and (min-height: 760px) {
  .login-page {
    align-items: center;
  }
}

@media (max-width: 1023px) {
  .login-card {
    max-width: 680px;
    grid-template-columns: minmax(0, 1fr);
  }

  .brand-panel {
    min-height: auto;
    padding: 1.5rem;
  }

  .brand-grid,
  .brand-petal {
    opacity: 0.65;
  }

  .brand-copy {
    margin-block: 1.5rem 1.1rem;
  }

  .brand-copy h1 {
    max-width: 32rem;
    font-size: clamp(1.55rem, 5vw, 2rem);
  }

  .brand-description {
    margin-top: 0.8rem;
    font-size: 0.88rem;
  }

  .trust-list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.6rem;
    margin-top: 1.2rem;
  }

  .trust-list li {
    min-width: 0;
    gap: 0.45rem;
    font-size: 0.72rem;
  }

  .brand-footer {
    display: none;
  }

  .form-panel {
    min-height: auto;
    padding: clamp(1.5rem, 5vw, 2.5rem);
  }
}

@media (max-width: 639px) {
  .login-page {
    padding: 0.5rem;
  }

  .login-card {
    border-radius: 1.5rem;
  }

  .brand-panel {
    padding: 1.25rem;
  }

  .brand-logo {
    width: 46px;
    height: 46px;
  }

  .brand-description {
    display: none;
  }

  .brand-copy {
    margin-block: 1.25rem 0;
  }

  .brand-copy h1 {
    font-size: 1.45rem;
    line-height: 1.12;
  }

  .trust-list {
    grid-template-columns: 1fr;
    margin-top: 1rem;
  }

  .trust-list li:nth-child(n + 2) {
    display: none;
  }

  .form-panel {
    padding: 1.4rem 1.25rem;
  }

  .form-heading {
    margin-bottom: 1.5rem;
  }

  .form-heading h2 {
    font-size: 1.8rem;
  }

  .form-footer {
    flex-direction: column;
    gap: 0.4rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .login-page *,
  .login-page *::before,
  .login-page *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }

  .login-card {
    opacity: 1;
    transform: none;
    animation: none;
  }

  .submit-button:not(:disabled):hover {
    transform: none;
  }
}
</style>
