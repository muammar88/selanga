<script setup lang="ts">
import {
  schoolAppBuildsService,
  type SchoolAppBuild,
  type SchoolAppConfig,
} from '@/service/administrator/schoolAppBuilds';
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';

const props = defineProps<{
  open: boolean;
  school: { id: number; uuid: string; name: string };
}>();
const emit = defineEmits<{ (event: 'close'): void }>();

const config = ref<SchoolAppConfig | null>(null);
const form = ref({
  appName: '',
  versionName: '',
  primaryColor: '#075BCB',
  secondaryColor: '#0F2155',
});
const logoFile = ref<File | null>(null);
const iconFile = ref<File | null>(null);
const history = ref<SchoolAppBuild[]>([]);
const activeJob = ref<SchoolAppBuild | null>(null);
const lastSuccessful = ref<SchoolAppBuild | null>(null);
const logLines = ref<string[]>([]);
const logCursor = ref(0);
const isLoading = ref(false);
const isSaving = ref(false);
const downloadingJobId = ref<string | null>(null);
const error = ref('');
const info = ref('');
const requestKey = ref(newRequestKey());
const pendingEnqueueRevision = ref<number | null>(null);
const pollTimer = ref<ReturnType<typeof setTimeout> | null>(null);
let requestSequence = 0;

const isTerminal = computed(() =>
  activeJob.value
    ? ['COMPLETED', 'FAILED', 'INTERRUPTED'].includes(activeJob.value.status)
    : false,
);

const load = async () => {
  const sequence = ++requestSequence;
  isLoading.value = true;
  error.value = '';
  try {
    const [configResult, historyResult] = await Promise.all([
      schoolAppBuildsService.config(props.school.id),
      schoolAppBuildsService.history(props.school.id),
    ]);
    if (sequence !== requestSequence) return;
    applyConfig(configResult);
    history.value = historyResult.list;
    lastSuccessful.value = historyResult.lastSuccessful;
    activeJob.value = historyResult.active;
    if (activeJob.value) void startPolling(activeJob.value.id);
  } catch (loadError) {
    if (sequence !== requestSequence) return;
    error.value = messageOf(
      loadError,
      'Konfigurasi build gagal dimuat. Tutup lalu coba lagi.',
    );
  } finally {
    if (sequence === requestSequence) isLoading.value = false;
  }
};

const saveAndBuild = async () => {
  if (!config.value || isSaving.value) return;
  if (!/^\d+\.\d+\.\d+$/.test(form.value.versionName)) {
    error.value = 'Versi aplikasi harus berformat major.minor.patch.';
    return;
  }
  isSaving.value = true;
  error.value = '';
  info.value = '';
  try {
    if (pendingEnqueueRevision.value !== null) {
      const replayJob = await schoolAppBuildsService.enqueue(
        props.school.id,
        pendingEnqueueRevision.value,
        requestKey.value,
      );
      pendingEnqueueRevision.value = null;
      requestKey.value = newRequestKey();
      activeJob.value = replayJob;
      info.value =
        'Request build sebelumnya tersambung kembali tanpa membuat job kedua.';
      void startPolling(replayJob.id);
      return;
    }
    let latest = await schoolAppBuildsService.saveConfig(props.school.id, {
      ...form.value,
      revision: config.value.revision,
    });
    if (logoFile.value) {
      latest = await schoolAppBuildsService.uploadAsset(
        props.school.id,
        'logo',
        logoFile.value,
        latest.revision,
      );
    }
    if (iconFile.value) {
      latest = await schoolAppBuildsService.uploadAsset(
        props.school.id,
        'icon',
        iconFile.value,
        latest.revision,
      );
    }
    applyConfig(latest);
    logoFile.value = null;
    iconFile.value = null;
    if (!(latest.signingMetadataReady ?? latest.signingReady)) {
      info.value =
        'Konfigurasi tersimpan. Build belum dapat dimulai karena metadata identity/fingerprint signer belum siap.';
      return;
    }
    pendingEnqueueRevision.value = latest.revision;
    const job = await schoolAppBuildsService.enqueue(
      props.school.id,
      latest.revision,
      requestKey.value,
    );
    pendingEnqueueRevision.value = null;
    requestKey.value = newRequestKey();
    activeJob.value = job;
    logLines.value = [];
    logCursor.value = 0;
    info.value = 'Build masuk antrean. Modal dapat ditutup tanpa membatalkan job.';
    void startPolling(job.id);
  } catch (saveError) {
    error.value = messageOf(saveError, 'Konfigurasi atau build gagal dimulai.');
    const status = (saveError as { response?: { status?: number } }).response
      ?.status;
    if (status && status >= 400 && status < 500) {
      pendingEnqueueRevision.value = null;
    }
  } finally {
    isSaving.value = false;
  }
};

const startPolling = async (jobId: string) => {
  stopPolling();
  const sequence = requestSequence;
  const tick = async () => {
    if (!props.open || sequence !== requestSequence) return;
    try {
      const [job, logs] = await Promise.all([
        schoolAppBuildsService.status(props.school.id, jobId),
        schoolAppBuildsService.logs(props.school.id, jobId, logCursor.value),
      ]);
      if (!props.open || sequence !== requestSequence) return;
      activeJob.value = job;
      if (logs.lines.length) {
        logLines.value = [...logLines.value, ...logs.lines].slice(-1000);
        logCursor.value = logs.nextCursor;
        await nextTick();
        document.getElementById('app-build-log')?.scrollTo({
          top: 999999,
        });
      }
      if (!['COMPLETED', 'FAILED', 'INTERRUPTED'].includes(job.status)) {
        pollTimer.value = setTimeout(() => void tick(), 4_000);
      } else {
        activeJob.value = job;
        const latestHistory = await schoolAppBuildsService.history(props.school.id);
        if (sequence === requestSequence) {
          history.value = latestHistory.list;
          lastSuccessful.value = latestHistory.lastSuccessful;
        }
      }
    } catch {
      if (props.open && sequence === requestSequence) {
        pollTimer.value = setTimeout(() => void tick(), 4_000);
      }
    }
  };
  await tick();
};

const stopPolling = () => {
  if (pollTimer.value) clearTimeout(pollTimer.value);
  pollTimer.value = null;
};

const openPrevious = (job: SchoolAppBuild) => {
  activeJob.value = job;
  logLines.value = [];
  logCursor.value = 0;
  if (!['COMPLETED', 'FAILED', 'INTERRUPTED'].includes(job.status)) {
    void startPolling(job.id);
  } else {
    void schoolAppBuildsService
      .logs(props.school.id, job.id, 0)
      .then((logs) => {
        logLines.value = logs.lines;
        logCursor.value = logs.nextCursor;
      })
      .catch(() => undefined);
  }
};

const download = async (job: SchoolAppBuild) => {
  if (downloadingJobId.value) return;
  downloadingJobId.value = job.id;
  error.value = '';
  try {
    const url = await schoolAppBuildsService.apkUrl(props.school.id, job.id);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${job.packageName || 'selanga'}-${job.versionName}-${job.versionCode}.apk`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (downloadError) {
    error.value = messageOf(downloadError, 'APK gagal diunduh.');
  } finally {
    downloadingJobId.value = null;
  }
};

const close = () => {
  stopPolling();
  requestSequence += 1;
  emit('close');
};

const applyConfig = (value: SchoolAppConfig) => {
  config.value = value;
  form.value = {
    appName: value.appName,
    versionName: value.versionName,
    primaryColor: value.primaryColor,
    secondaryColor: value.secondaryColor,
  };
};
function newRequestKey() {
  return globalThis.crypto?.randomUUID?.() ?? `build-${Date.now()}-${Math.random()}`;
}
function dateTime(value: string | null) {
  return value ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—';
}
function bytes(value: number | null) {
  if (!value) return '—';
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}
function messageOf(errorValue: unknown, fallback: string) {
  const candidate = errorValue as {
    response?: { data?: { message?: string | string[]; reason_code?: string } };
  };
  const message = candidate.response?.data?.message;
  return Array.isArray(message) ? message.join(' ') : message || fallback;
}

// The immediate callback needs the initialized loading and polling functions.
watch(
  () => [props.open, props.school.id] as const,
  async ([open]) => {
    stopPolling();
    requestSequence += 1;
    activeJob.value = null;
    logLines.value = [];
    logCursor.value = 0;
    error.value = '';
    info.value = '';
    requestKey.value = newRequestKey();
    pendingEnqueueRevision.value = null;
    if (!open) return;
    await load();
  },
  { immediate: true },
);

onBeforeUnmount(stopPolling);
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-[90] flex items-center justify-center bg-gray-950/60 p-3 sm:p-6" @mousedown.self="close">
      <section role="dialog" aria-modal="true" aria-labelledby="app-build-title" class="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 dark:bg-gray-900 sm:p-6">
        <header class="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="app-build-title" class="text-xl font-black text-seulanga-navy dark:text-white">Build APK Sekolah</h2>
            <p class="mt-1 text-sm text-gray-500">{{ school.name }} · UUID {{ school.uuid }}</p>
          </div>
          <button type="button" class="flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800" aria-label="Tutup build APK" @click="close"><font-awesome-icon :icon="['fas', 'xmark']" /></button>
        </header>

        <p v-if="error" role="alert" class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{{ error }}</p>
        <p v-if="info" class="mb-4 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800">{{ info }}</p>
        <p v-if="isLoading" class="py-10 text-center text-sm text-gray-500">Memuat konfigurasi...</p>

        <form v-else-if="config" class="space-y-5" @submit.prevent="saveAndBuild">
          <div class="grid gap-4 sm:grid-cols-2">
            <label class="build-field"><span>Nama aplikasi</span><input v-model="form.appName" maxlength="80" required :disabled="isSaving" /></label>
            <label class="build-field"><span>Versi aplikasi</span><input v-model="form.versionName" pattern="\d+\.\d+\.\d+" required :disabled="isSaving" /></label>
            <label class="build-field"><span>App ID stabil</span><input :value="config.appId" readonly /></label>
            <label class="build-field"><span>Build number berikutnya</span><input :value="config.nextVersionCode" readonly /></label>
            <label class="build-field"><span>Warna utama</span><div class="color-field"><input v-model="form.primaryColor" type="text" inputmode="text" maxlength="7" pattern="#[0-9A-Fa-f]{6}" placeholder="#075BCB" aria-label="Nilai warna utama" :disabled="isSaving" /><input v-model="form.primaryColor" type="color" aria-label="Pilih warna utama" :disabled="isSaving" /></div></label>
            <label class="build-field"><span>Warna sekunder</span><div class="color-field"><input v-model="form.secondaryColor" type="text" inputmode="text" maxlength="7" pattern="#[0-9A-Fa-f]{6}" placeholder="#0F2155" aria-label="Nilai warna sekunder" :disabled="isSaving" /><input v-model="form.secondaryColor" type="color" aria-label="Pilih warna sekunder" :disabled="isSaving" /></div></label>
            <label class="build-field"><span>Logo tenant (PNG/JPG/WebP)</span><input type="file" accept="image/png,image/jpeg,image/webp" @change="logoFile = ($event.target as HTMLInputElement).files?.[0] ?? null" /></label>
            <label class="build-field"><span>Ikon launcher</span><input type="file" accept="image/png,image/jpeg,image/webp" @change="iconFile = ($event.target as HTMLInputElement).files?.[0] ?? null" /></label>
          </div>
          <div v-if="config.logoAvailable || config.iconAvailable" class="flex flex-wrap items-center gap-4 rounded-xl border border-gray-200 p-3 dark:border-gray-700">
            <figure v-if="config.logoAvailable" class="text-center">
              <img
                :src="schoolAppBuildsService.assetUrl(props.school.id, 'logo', config.revision)"
                alt="Pratinjau logo tenant"
                crossorigin="use-credentials"
                class="h-16 w-16 rounded-xl bg-gray-100 object-contain p-1 dark:bg-gray-800"
              />
              <figcaption class="mt-1 text-[10px] text-gray-500">Logo tenant</figcaption>
            </figure>
            <figure v-if="config.iconAvailable" class="text-center">
              <img
                :src="schoolAppBuildsService.assetUrl(props.school.id, 'icon', config.revision)"
                alt="Pratinjau ikon launcher"
                crossorigin="use-credentials"
                class="h-16 w-16 rounded-full bg-gray-100 object-contain p-1 dark:bg-gray-800"
              />
              <figcaption class="mt-1 text-[10px] text-gray-500">Ikon launcher</figcaption>
            </figure>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gray-50 p-3 text-sm dark:bg-gray-800">
            <span>Metadata signer: <strong>{{ config.signingMetadataReady ?? config.signingReady ? 'Siap' : 'Belum siap' }}</strong></span>
            <span>Revisi konfigurasi: {{ config.revision }}</span>
            <button type="submit" class="primary-action" :disabled="isSaving || Boolean(activeJob && !isTerminal)">{{ isSaving ? 'Menyimpan...' : 'Simpan & Build' }}</button>
          </div>
          <p class="text-xs text-gray-500 dark:text-gray-400">
            Kesiapan toolchain dan secret keystore diverifikasi oleh container builder saat job berjalan; API hanya memeriksa metadata publik.
          </p>
        </form>

        <section v-if="activeJob" class="mt-5 rounded-2xl border border-gray-200 p-4 dark:border-gray-700">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div><h3 class="font-bold dark:text-white">{{ activeJob.versionName }} · build {{ activeJob.versionCode }}</h3><p class="text-xs text-gray-500">{{ activeJob.status }} · {{ activeJob.phase }}</p></div>
            <button v-if="activeJob.artifactAvailable" type="button" class="secondary-action" :disabled="downloadingJobId === activeJob.id" :aria-busy="downloadingJobId === activeJob.id" @click="download(activeJob)">{{ downloadingJobId === activeJob.id ? 'Menyiapkan unduhan...' : 'Unduh APK' }}</button>
          </div>
          <p v-if="activeJob.error" class="mt-2 text-sm text-rose-700">{{ activeJob.error }}</p>
          <pre id="app-build-log" class="mt-3 max-h-56 overflow-auto whitespace-pre-wrap rounded-xl bg-gray-950 p-3 text-xs text-gray-100">{{ logLines.join('\n') || 'Menunggu log build...' }}</pre>
        </section>

        <section v-if="lastSuccessful && lastSuccessful.id !== activeJob?.id" class="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
          APK sukses terakhir: {{ lastSuccessful.versionName }} build {{ lastSuccessful.versionCode }},
          {{ bytes(lastSuccessful.artifactSize) }}, {{ dateTime(lastSuccessful.finishedAt) }}.
          <button type="button" class="ml-2 font-bold underline disabled:cursor-wait disabled:opacity-60" :disabled="Boolean(downloadingJobId)" :aria-busy="downloadingJobId === lastSuccessful.id" @click="download(lastSuccessful)">{{ downloadingJobId === lastSuccessful.id ? 'Menyiapkan unduhan...' : 'Unduh' }}</button>
        </section>

        <section v-if="history.length" class="mt-5">
          <h3 class="mb-2 font-bold text-gray-900 dark:text-white">Riwayat Build</h3>
          <div class="divide-y divide-gray-100 rounded-xl border border-gray-200 dark:divide-gray-800 dark:border-gray-800">
            <button v-for="job in history" :key="job.id" type="button" class="flex w-full flex-wrap items-center justify-between gap-2 p-3 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-800" @click="openPrevious(job)">
              <span>{{ job.versionName }} · build {{ job.versionCode }}</span>
              <span class="font-semibold">{{ job.status }}</span>
              <span class="text-xs text-gray-500">{{ dateTime(job.queuedAt) }}</span>
            </button>
          </div>
        </section>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.build-field { @apply grid gap-1 text-xs font-bold text-gray-700 dark:text-gray-200; }
.build-field input { @apply min-h-10 rounded-xl border border-gray-300 bg-white px-3 text-sm font-normal text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white; }
.color-field { @apply flex items-center gap-2; }
.color-field input[type='text'] { @apply min-w-0 flex-1; }
.color-field input[type='color'] { @apply h-10 w-12 cursor-pointer p-1; }
.primary-action { @apply min-h-10 rounded-xl bg-seulanga-navy px-4 py-2 text-sm font-bold text-white disabled:opacity-50; }
.secondary-action { @apply min-h-10 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-bold text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200; }
</style>
