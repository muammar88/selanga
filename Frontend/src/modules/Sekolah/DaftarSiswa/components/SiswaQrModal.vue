<script setup lang="ts">
import { siswaService } from '@/service/sekolah/siswa';
import { renderQrDataUrl } from '@/utils/qr-code';
import { computed, ref, watch } from 'vue';

interface SiswaQrTarget {
  id: number;
  name: string;
  nis?: string | null;
}

interface SiswaQrResponse {
  siswa_id: number;
  name: string;
  nis: string | null;
  format: string;
  qr_payload: string;
}

const props = defineProps<{
  show: boolean;
  siswa: SiswaQrTarget | null;
}>();

const emit = defineEmits<{
  close: [];
}>();

const loading = ref(false);
const error = ref('');
const qr = ref<SiswaQrResponse | null>(null);
const qrDataUrl = ref('');
const requestId = ref(0);

const fileName = computed(() => {
  const safeName = (qr.value?.name ?? 'siswa')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `qr-siswa-${safeName || qr.value?.siswa_id || 'siswa'}.png`;
});

async function loadQr() {
  if (!props.show || !props.siswa) return;
  const currentRequest = ++requestId.value;
  loading.value = true;
  error.value = '';
  qr.value = null;
  qrDataUrl.value = '';
  try {
    const response = await siswaService.getQr(props.siswa.id);
    const payload = response.data as SiswaQrResponse;
    const image = await renderQrDataUrl(payload.qr_payload);
    if (currentRequest !== requestId.value) return;
    qr.value = payload;
    qrDataUrl.value = image;
  } catch (caught: any) {
    if (currentRequest !== requestId.value) return;
    const message = caught.response?.data?.message;
    error.value = Array.isArray(message) ? message[0] : message || 'QR siswa belum dapat dimuat.';
  } finally {
    if (currentRequest === requestId.value) loading.value = false;
  }
}

function downloadQr() {
  if (!qrDataUrl.value) return;
  const anchor = document.createElement('a');
  anchor.href = qrDataUrl.value;
  anchor.download = fileName.value;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

function close() {
  requestId.value++;
  loading.value = false;
  emit('close');
}

watch(
  () => [props.show, props.siswa?.id] as const,
  () => {
    if (props.show) void loadQr();
  },
  { immediate: true },
);
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="show"
        class="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="siswa-qr-title"
        @click.self="close"
      >
        <div
          class="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl dark:bg-gray-900"
        >
          <div class="flex items-start justify-between gap-4">
            <div>
              <p
                class="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-300"
              >
                Kartu QR Siswa
              </p>
              <h2
                id="siswa-qr-title"
                class="mt-1 text-xl font-black school-theme-accent dark:text-white"
              >
                {{ siswa?.name }}
              </h2>
              <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
                NIS {{ siswa?.nis || '-' }}
              </p>
            </div>
            <button
              type="button"
              class="rounded-full p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200"
              aria-label="Tutup QR siswa"
              @click="close"
            >
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path stroke-linecap="round" stroke-width="2" d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <div
            class="mt-5 flex min-h-[260px] items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-950"
          >
            <div v-if="loading" class="flex flex-col items-center gap-3 text-sm text-gray-500">
              <span
                class="h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-emerald-700"
              />
              Menyiapkan QR siswa...
            </div>
            <div v-else-if="error" class="text-center">
              <p class="text-sm font-semibold text-rose-600">{{ error }}</p>
              <button
                type="button"
                class="mt-3 rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-white dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-800"
                @click="loadQr"
              >
                Coba lagi
              </button>
            </div>
            <img
              v-else-if="qrDataUrl"
              :src="qrDataUrl"
              :alt="`QR absensi ${siswa?.name}`"
              class="aspect-square w-full max-w-[280px] rounded-xl bg-white p-2"
            />
          </div>

          <p class="mt-4 text-center text-xs leading-5 text-gray-500 dark:text-gray-400">
            QR hanya mengenali siswa. Pencatatan tetap memakai sesi pegawai dan konteks absensi yang
            dipilih.
          </p>

          <button
            type="button"
            class="mt-5 w-full rounded-2xl bg-emerald-800 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:bg-gray-300"
            :disabled="!qrDataUrl || loading"
            @click="downloadQr"
          >
            Unduh QR
          </button>
          <p v-if="qr" class="mt-2 text-center text-[10px] uppercase tracking-wider text-gray-400">
            {{ qr.format }}
          </p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
