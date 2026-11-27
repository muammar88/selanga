<script setup lang="ts">
import { useNotification } from '@/composables/useNotification';
import {
  adminMfaService,
  type TwoFactorSetup,
  type TwoFactorStatus,
} from '@/service/administrator/mfa';
import { renderQrDataUrl } from '@/utils/qr-code';
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';

const props = defineProps<{ isOpen: boolean }>();
const emit = defineEmits<{ (event: 'close'): void }>();

type Stage =
  | 'loading'
  | 'inactive'
  | 'password'
  | 'setup'
  | 'active'
  | 'recovery'
  | 'error';

const { displayNotification } = useNotification();
const stage = ref<Stage>('loading');
const status = ref<TwoFactorStatus | null>(null);
const password = ref('');
const code = ref('');
const setup = ref<TwoFactorSetup | null>(null);
const qrDataUrl = ref('');
const recoveryCodes = ref<string[]>([]);
const factorType = ref<'totp' | 'recovery'>('totp');
const action = ref<'enable' | 'regenerate' | 'disable'>('enable');
const isBusy = ref(false);
const errorMessage = ref('');
const dialog = ref<HTMLElement | null>(null);
let requestSequence = 0;

const title = computed(() => {
  if (stage.value === 'recovery') return 'Simpan kode pemulihan';
  if (stage.value === 'setup') return 'Aktifkan Authenticator';
  return 'Keamanan 2FA';
});

const resetSensitiveState = () => {
  password.value = '';
  code.value = '';
  setup.value = null;
  qrDataUrl.value = '';
  recoveryCodes.value = [];
  errorMessage.value = '';
  factorType.value = 'totp';
};

const close = () => {
  requestSequence += 1;
  resetSensitiveState();
  emit('close');
};

const loadStatus = async () => {
  const sequence = ++requestSequence;
  stage.value = 'loading';
  errorMessage.value = '';
  try {
    const result = await adminMfaService.status();
    if (sequence !== requestSequence) return;
    status.value = result;
    stage.value = result.enabled ? 'active' : 'inactive';
  } catch {
    if (sequence !== requestSequence) return;
    stage.value = 'error';
    errorMessage.value =
      'Status keamanan 2FA gagal dimuat. Periksa koneksi lalu coba lagi.';
  }
};

const startSetup = async () => {
  if (!password.value) {
    errorMessage.value = 'Password saat ini wajib diisi.';
    return;
  }
  isBusy.value = true;
  errorMessage.value = '';
  try {
    action.value = 'enable';
    setup.value = await adminMfaService.setup(password.value);
    password.value = '';
    qrDataUrl.value = await renderQrDataUrl(setup.value.otpauthUri);
    stage.value = 'setup';
    await nextTick();
    document.getElementById('two-factor-setup-code')?.focus();
  } catch (error) {
    errorMessage.value = errorMessageFrom(error);
    try {
      const current = await adminMfaService.status();
      if (current.enabled) {
        status.value = current;
        setup.value = null;
        qrDataUrl.value = '';
        code.value = '';
        stage.value = 'active';
        errorMessage.value =
          '2FA sudah aktif, tetapi kode pemulihan dari respons sebelumnya tidak dapat ditampilkan ulang. Tunggu kode authenticator berikutnya lalu buat ulang kode pemulihan.';
      }
    } catch {
      // Pertahankan pesan aman awal; UI tidak mengaktifkan state secara lokal.
    }
  } finally {
    isBusy.value = false;
  }
};

const enable = async () => {
  if (!setup.value || !/^\d{6}$/.test(code.value)) {
    errorMessage.value = 'Masukkan kode authenticator enam digit.';
    return;
  }
  isBusy.value = true;
  errorMessage.value = '';
  try {
    const result = await adminMfaService.enable(
      setup.value.setupId,
      code.value,
    );
    recoveryCodes.value = result.recoveryCodes;
    setup.value = null;
    qrDataUrl.value = '';
    code.value = '';
    stage.value = 'recovery';
    status.value = {
      enabled: true,
      enabledAt: new Date().toISOString(),
      recoveryCodesRemaining: result.recoveryCodes.length,
      lockedUntil: null,
    };
  } catch (error) {
    errorMessage.value = errorMessageFrom(error);
  } finally {
    isBusy.value = false;
  }
};

const startSensitiveAction = (next: 'regenerate' | 'disable') => {
  action.value = next;
  password.value = '';
  code.value = '';
  errorMessage.value = '';
  stage.value = 'password';
  void nextTick(() => document.getElementById('two-factor-password')?.focus());
};

const submitSensitiveAction = async () => {
  if (!password.value) {
    errorMessage.value = 'Password saat ini wajib diisi.';
    return;
  }
  if (!code.value.trim()) {
    errorMessage.value = 'Kode faktor kedua wajib diisi.';
    return;
  }
  isBusy.value = true;
  errorMessage.value = '';
  try {
    if (action.value === 'regenerate') {
      const result = await adminMfaService.regenerateRecovery(
        password.value,
        factorType.value,
        code.value.trim(),
      );
      recoveryCodes.value = result.recoveryCodes;
      password.value = '';
      code.value = '';
      stage.value = 'recovery';
    } else {
      await adminMfaService.disable(
        password.value,
        factorType.value,
        code.value.trim(),
      );
      resetSensitiveState();
      status.value = {
        enabled: false,
        enabledAt: null,
        recoveryCodesRemaining: 0,
        lockedUntil: null,
      };
      stage.value = 'inactive';
      displayNotification('2FA berhasil dinonaktifkan.', 'success');
    }
  } catch (error) {
    errorMessage.value = errorMessageFrom(error);
    code.value = '';
  } finally {
    isBusy.value = false;
  }
};

const copyRecoveryCodes = async () => {
  try {
    await navigator.clipboard.writeText(recoveryCodes.value.join('\n'));
    displayNotification('Kode pemulihan disalin.', 'success');
  } catch {
    displayNotification('Kode gagal disalin. Salin secara manual.', 'error');
  }
};

const finishRecovery = () => {
  recoveryCodes.value = [];
  stage.value = status.value?.enabled ? 'active' : 'inactive';
};

const onKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Escape' || isBusy.value) return;
  event.preventDefault();
  close();
};

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      resetSensitiveState();
      void loadStatus();
      void nextTick(() => dialog.value?.focus());
    } else {
      requestSequence += 1;
      resetSensitiveState();
    }
  },
  { immediate: true },
);

window.addEventListener('keydown', onKeydown);
onBeforeUnmount(() => {
  requestSequence += 1;
  window.removeEventListener('keydown', onKeydown);
  resetSensitiveState();
});

function errorMessageFrom(error: unknown) {
  const candidate = error as {
    response?: { data?: { message?: string | string[] } };
  };
  const message = candidate.response?.data?.message;
  return Array.isArray(message)
    ? message.join(' ')
    : message || 'Tindakan keamanan belum berhasil. Silakan coba lagi.';
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      class="fixed inset-0 z-[100] flex items-center justify-center bg-gray-950/60 p-3 sm:p-6"
      @mousedown.self="!isBusy && close()"
    >
      <section
        ref="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="two-factor-title"
        tabindex="-1"
        class="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl outline-none dark:bg-gray-900 sm:p-6"
      >
        <header class="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2
              id="two-factor-title"
              class="text-xl font-black text-seulanga-navy dark:text-white"
            >
              {{ title }}
            </h2>
            <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Lindungi akun administrator dengan aplikasi authenticator.
            </p>
          </div>
          <button
            type="button"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 focus-visible:ring-2 focus-visible:ring-seulanga-blue dark:hover:bg-gray-800"
            aria-label="Tutup pengaturan 2FA"
            :disabled="isBusy"
            @click="close"
          >
            <font-awesome-icon :icon="['fas', 'xmark']" />
          </button>
        </header>

        <p
          v-if="errorMessage"
          role="alert"
          class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
        >
          {{ errorMessage }}
        </p>

        <div v-if="stage === 'loading'" class="py-10 text-center text-sm text-gray-500">
          Memuat status 2FA...
        </div>

        <div v-else-if="stage === 'error'" class="space-y-4">
          <p class="text-sm text-gray-600 dark:text-gray-300">
            Data keamanan tidak dapat dimuat.
          </p>
          <button type="button" class="primary-action" @click="loadStatus">
            Coba Lagi
          </button>
        </div>

        <div v-else-if="stage === 'inactive'" class="space-y-4">
          <span class="status-pill bg-amber-50 text-amber-700">Belum aktif</span>
          <p class="text-sm leading-6 text-gray-600 dark:text-gray-300">
            2FA belum aktif. Setelah password diverifikasi, Anda akan memindai QR
            dengan Google Authenticator atau Microsoft Authenticator.
          </p>
          <button
            type="button"
            class="primary-action"
            @click="
              stage = 'password';
              action = 'enable';
            "
          >
            Aktifkan 2FA
          </button>
        </div>

        <div v-else-if="stage === 'password'" class="space-y-4">
          <p class="text-sm text-gray-600 dark:text-gray-300">
            {{
              action === 'enable'
                ? 'Masukkan password saat ini untuk membuat QR baru.'
                : 'Verifikasi ulang password dan faktor kedua sebelum melanjutkan.'
            }}
          </p>
          <label class="field-label" for="two-factor-password">Password saat ini</label>
          <input
            id="two-factor-password"
            v-model="password"
            type="password"
            autocomplete="current-password"
            class="field-input"
            :disabled="isBusy"
          />
          <template v-if="action !== 'enable'">
            <label class="field-label" for="two-factor-factor">Faktor kedua</label>
            <select
              id="two-factor-factor"
              v-model="factorType"
              class="field-input"
            >
              <option value="totp">Kode authenticator</option>
              <option value="recovery">Kode pemulihan</option>
            </select>
            <input
              v-model="code"
              :inputmode="factorType === 'totp' ? 'numeric' : 'text'"
              autocomplete="one-time-code"
              class="field-input"
              :placeholder="
                factorType === 'totp'
                  ? 'Kode authenticator enam digit'
                  : 'Kode pemulihan'
              "
              :maxlength="factorType === 'totp' ? 6 : 80"
              :disabled="isBusy"
            />
          </template>
          <div class="flex flex-wrap gap-3">
            <button
              type="button"
              class="primary-action"
              :disabled="isBusy"
              @click="action === 'enable' ? startSetup() : submitSensitiveAction()"
            >
              {{ isBusy ? 'Memproses...' : 'Lanjutkan' }}
            </button>
            <button type="button" class="secondary-action" :disabled="isBusy" @click="close">
              Batal
            </button>
          </div>
        </div>

        <div v-else-if="stage === 'setup'" class="space-y-4">
          <img
            v-if="qrDataUrl"
            :src="qrDataUrl"
            alt="QR authenticator untuk akun administrator"
            class="mx-auto h-56 w-56 rounded-xl border border-gray-200 bg-white p-2"
          />
          <div>
            <label class="field-label" for="two-factor-manual-key">Kunci manual</label>
            <code
              id="two-factor-manual-key"
              class="block break-all rounded-xl bg-gray-100 px-3 py-2 font-mono text-sm text-gray-800 dark:bg-gray-800 dark:text-gray-100"
            >
              {{ setup?.manualKey }}
            </code>
          </div>
          <div>
            <label class="field-label" for="two-factor-setup-code">
              Kode authenticator pertama
            </label>
            <input
              id="two-factor-setup-code"
              v-model="code"
              inputmode="numeric"
              autocomplete="one-time-code"
              maxlength="6"
              class="field-input tracking-[0.4em]"
              placeholder="012345"
              :disabled="isBusy"
            />
          </div>
          <button
            type="button"
            class="primary-action"
            :disabled="isBusy"
            @click="enable"
          >
            {{ isBusy ? 'Mengaktifkan...' : 'Verifikasi dan Aktifkan' }}
          </button>
        </div>

        <div v-else-if="stage === 'active'" class="space-y-4">
          <span class="status-pill bg-emerald-50 text-emerald-700">Aktif</span>
          <p class="text-sm text-gray-600 dark:text-gray-300">
            Aktif sejak
            {{
              status?.enabledAt
                ? new Date(status.enabledAt).toLocaleString('id-ID')
                : '-'
            }}. Sisa kode pemulihan: {{ status?.recoveryCodesRemaining ?? 0 }}.
          </p>
          <div class="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              class="secondary-action"
              @click="startSensitiveAction('regenerate')"
            >
              Buat Ulang Kode Pemulihan
            </button>
            <button
              type="button"
              class="danger-action"
              @click="startSensitiveAction('disable')"
            >
              Nonaktifkan 2FA
            </button>
          </div>
        </div>

        <div v-else-if="stage === 'recovery'" class="space-y-4">
          <p
            class="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
          >
            Kode ini hanya ditampilkan sekali. Simpan di tempat aman sebelum
            menutup dialog.
          </p>
          <ol class="grid gap-2 rounded-xl bg-gray-50 p-4 font-mono text-sm dark:bg-gray-800">
            <li v-for="recovery in recoveryCodes" :key="recovery">{{ recovery }}</li>
          </ol>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="secondary-action" @click="copyRecoveryCodes">
              Salin Semua
            </button>
            <button type="button" class="primary-action" @click="finishRecovery">
              Saya Sudah Menyimpannya
            </button>
          </div>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.field-label {
  @apply mb-1 block text-xs font-bold text-gray-700 dark:text-gray-200;
}
.field-input {
  @apply min-h-11 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-seulanga-blue focus:ring-2 focus:ring-seulanga-blue/30 dark:border-gray-700 dark:bg-gray-800 dark:text-white;
}
.primary-action {
  @apply min-h-11 rounded-xl bg-seulanga-navy px-4 py-2 text-sm font-bold text-white hover:bg-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-seulanga-blue focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60;
}
.secondary-action {
  @apply min-h-11 rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-seulanga-blue dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700;
}
.danger-action {
  @apply min-h-11 rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2;
}
.status-pill {
  @apply inline-flex rounded-full px-3 py-1 text-xs font-bold;
}
</style>
