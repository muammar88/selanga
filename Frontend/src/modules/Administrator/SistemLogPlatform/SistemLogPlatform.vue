<script setup lang="ts">
import {
  platformLogsService,
  type PlatformLog,
  type PlatformLogFilters,
  type PlatformLogScope,
} from '@/service/administrator/platformLogs';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

const props = withDefaults(
  defineProps<{ scope?: PlatformLogScope }>(),
  { scope: 'school' },
);

const logs = ref<PlatformLog[]>([]);
const schools = ref<
  Array<{ id: number; uuid: string; name: string | null; kabupaten_kota: string | null }>
>([]);
const total = ref(0);
const isLoading = ref(true);
const error = ref('');
const selected = ref<PlatformLog | null>(null);
const showDetail = ref(false);
const filters = ref<PlatformLogFilters>({
  search: '',
  sekolahId: '',
  from: '',
  until: '',
  action: '',
  module: '',
  actor: '',
  outcome: '',
  page: 1,
  limit: 20,
});
let requestSequence = 0;

const title = computed(() =>
  props.scope === 'administrator'
    ? 'System Log Administrator'
    : 'System Log Sekolah',
);
const totalPages = computed(() =>
  Math.max(1, Math.ceil(total.value / filters.value.limit)),
);

const fetchData = async () => {
  const sequence = ++requestSequence;
  isLoading.value = true;
  error.value = '';
  try {
    const [result, schoolOptions] = await Promise.all([
      platformLogsService.list(props.scope, filters.value),
      props.scope === 'school' && schools.value.length
        ? Promise.resolve(schools.value)
        : props.scope === 'school'
          ? platformLogsService.schools()
          : Promise.resolve([]),
    ]);
    if (sequence !== requestSequence) return;
    logs.value = result.list;
    total.value = result.total;
    schools.value = schoolOptions;
  } catch (loadError) {
    if (sequence !== requestSequence) return;
    logs.value = [];
    total.value = 0;
    error.value = messageOf(
      loadError,
      'System Log gagal dimuat. Periksa akses dan koneksi lalu coba lagi.',
    );
  } finally {
    if (sequence === requestSequence) isLoading.value = false;
  }
};

const applyFilters = () => {
  filters.value.page = 1;
  void fetchData();
};
const resetFilters = () => {
  filters.value = {
    search: '',
    sekolahId: '',
    from: '',
    until: '',
    action: '',
    module: '',
    actor: '',
    outcome: '',
    page: 1,
    limit: 20,
  };
  void fetchData();
};
const goPage = (page: number) => {
  if (page < 1 || page > totalPages.value) return;
  filters.value.page = page;
  void fetchData();
};
const openDetail = (log: PlatformLog) => {
  selected.value = log;
  showDetail.value = true;
};

onMounted(() => void fetchData());
onBeforeUnmount(() => {
  requestSequence += 1;
});

function dateTime(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(new Date(value));
}
function statusClass(value: string) {
  return value === 'SUCCESS'
    ? 'success'
    : value === 'FAILED'
      ? 'failed'
      : 'unknown';
}
function messageOf(errorValue: unknown, fallback: string) {
  const candidate = errorValue as {
    response?: { data?: { message?: string | string[] } };
  };
  const message = candidate.response?.data?.message;
  return Array.isArray(message) ? message.join(' ') : message || fallback;
}
</script>

<template>
  <div class="space-y-5 px-4 py-6 sm:px-6 lg:px-8">
    <header>
      <h1 class="text-3xl font-black tracking-tight text-seulanga-navy dark:text-white">{{ title }}</h1>
      <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
        {{ scope === 'administrator' ? 'Aktivitas administrator platform dan target sekolah terkait.' : 'Aktivitas sekolah lintas tenant. Aktivitas administrator platform tidak dicampurkan.' }}
      </p>
    </header>

    <p v-if="error" role="alert" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
      {{ error }} <button type="button" class="ml-2 font-bold underline" @click="fetchData">Coba lagi</button>
    </p>

    <form class="grid gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:grid-cols-2 lg:grid-cols-4" @submit.prevent="applyFilters">
      <label class="log-field lg:col-span-2"><span>Pencarian</span><input v-model="filters.search" placeholder="Aksi, modul, deskripsi, pelaku" /></label>
      <label v-if="scope === 'school'" class="log-field">
        <span>Sekolah</span>
        <select v-model.number="filters.sekolahId">
          <option value="">Semua sekolah</option>
          <option v-for="school in schools" :key="school.id" :value="school.id">{{ school.name || `#${school.id}` }}</option>
        </select>
      </label>
      <label class="log-field"><span>Pelaku</span><input v-model="filters.actor" placeholder="Nama pelaku" /></label>
      <label class="log-field"><span>Aksi</span><input v-model="filters.action" placeholder="LOGIN_SUCCESS" /></label>
      <label class="log-field"><span>Modul</span><input v-model="filters.module" placeholder="Pembayaran" /></label>
      <label class="log-field">
        <span>Hasil</span>
        <select v-model="filters.outcome">
          <option value="">Semua</option>
          <option value="SUCCESS">Berhasil</option>
          <option value="FAILED">Gagal</option>
          <option value="UNKNOWN">Tidak diketahui</option>
        </select>
      </label>
      <label class="log-field"><span>Dari</span><input v-model="filters.from" type="datetime-local" /></label>
      <label class="log-field"><span>Sampai sebelum</span><input v-model="filters.until" type="datetime-local" /></label>
      <div class="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
        <button type="submit" class="primary-action">Terapkan</button>
        <button type="button" class="secondary-action" @click="resetFilters">Reset</button>
        <button type="button" class="secondary-action" @click="fetchData">Muat Ulang</button>
        <span class="ml-auto self-center text-[11px] font-normal text-gray-500">
          Batas waktu filter mengikuti zona Asia/Jakarta.
        </span>
      </div>
    </form>

    <div class="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <div v-if="isLoading" class="p-10 text-center text-sm text-gray-500">Memuat log...</div>
      <div v-else-if="logs.length === 0" class="p-10 text-center text-sm text-gray-500">
        Tidak ada log yang cocok dengan filter.
      </div>
      <div v-else class="overflow-x-auto">
        <table class="min-w-[1080px] w-full text-left text-sm">
          <thead class="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800">
            <tr><th class="p-3">Waktu</th><th class="p-3">Sekolah tujuan</th><th class="p-3">Pelaku</th><th class="p-3">Aksi</th><th class="p-3">Modul</th><th class="p-3">Deskripsi</th><th class="p-3">Hasil</th><th class="p-3">Detail</th></tr>
          </thead>
          <tbody class="divide-y divide-gray-100 dark:divide-gray-800">
            <tr v-for="log in logs" :key="log.id">
              <td class="p-3 whitespace-nowrap">{{ dateTime(log.createdAt) }}</td>
              <td class="p-3">{{ log.school?.name || '—' }}</td>
              <td class="p-3"><p class="font-semibold">{{ log.actorName || 'Tidak diketahui' }}</p><p class="text-xs text-gray-500">{{ log.actorType }}</p></td>
              <td class="p-3 font-mono text-xs">{{ log.action }}</td>
              <td class="p-3">{{ log.module || '—' }}</td>
              <td class="p-3 max-w-[280px]"><p class="line-clamp-2">{{ log.description || '—' }}</p></td>
              <td class="p-3"><span class="log-status" :class="statusClass(log.outcome)">{{ log.outcome }}</span></td>
              <td class="p-3"><button type="button" class="font-bold text-seulanga-blue underline" @click="openDetail(log)">Lihat</button></td>
            </tr>
          </tbody>
        </table>
      </div>
      <footer class="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 p-3 text-sm dark:border-gray-800">
        <span>{{ total }} log</span>
        <div class="flex gap-2">
          <button type="button" class="secondary-action" :disabled="filters.page <= 1" @click="goPage(filters.page - 1)">Sebelumnya</button>
          <span class="py-2">{{ filters.page }} / {{ totalPages }}</span>
          <button type="button" class="secondary-action" :disabled="filters.page >= totalPages" @click="goPage(filters.page + 1)">Berikutnya</button>
        </div>
      </footer>
    </div>

    <Teleport to="body">
      <div v-if="showDetail && selected" class="fixed inset-0 z-[90] flex items-center justify-center bg-gray-950/60 p-3" @mousedown.self="showDetail = false">
        <section role="dialog" aria-modal="true" aria-labelledby="platform-log-detail-title" class="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 dark:bg-gray-900">
          <header class="mb-4 flex items-start justify-between">
            <div><h2 id="platform-log-detail-title" class="text-xl font-black dark:text-white">Detail Log</h2><p class="mt-1 text-xs text-gray-500">{{ dateTime(selected.createdAt) }} · {{ selected.scope }}</p></div>
            <button type="button" class="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800" aria-label="Tutup detail log" @click="showDetail = false"><font-awesome-icon :icon="['fas', 'xmark']" /></button>
          </header>
          <dl class="grid gap-3 text-sm">
            <div><dt class="detail-label">Pelaku</dt><dd>{{ selected.actorName || 'Tidak diketahui' }} ({{ selected.actorType }})</dd></div>
            <div><dt class="detail-label">Sekolah tujuan</dt><dd>{{ selected.school?.name || '—' }}</dd></div>
            <div><dt class="detail-label">Aksi / modul</dt><dd>{{ selected.action }} · {{ selected.module || '—' }}</dd></div>
            <div><dt class="detail-label">Target</dt><dd>{{ selected.target.type || '—' }} {{ selected.target.id || '' }}</dd></div>
            <div><dt class="detail-label">Hasil</dt><dd>{{ selected.outcome }}</dd></div>
            <div><dt class="detail-label">Deskripsi</dt><dd>{{ selected.description || '—' }}</dd></div>
            <div><dt class="detail-label">IP</dt><dd>{{ selected.ipAddress || '—' }}</dd></div>
            <div><dt class="detail-label">Request ID</dt><dd class="break-all font-mono text-xs">{{ selected.requestId || '—' }}</dd></div>
            <div><dt class="detail-label">Metadata aman</dt><dd><pre class="max-h-64 overflow-auto whitespace-pre-wrap rounded-xl bg-gray-100 p-3 text-xs dark:bg-gray-800">{{ JSON.stringify(selected.metadata, null, 2) }}</pre></dd></div>
          </dl>
        </section>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.log-field { @apply grid gap-1 text-[11px] font-bold text-gray-600 dark:text-gray-300; }
.log-field input, .log-field select { @apply min-h-10 rounded-lg border border-gray-300 bg-white px-2 text-sm font-normal dark:border-gray-700 dark:bg-gray-800 dark:text-white; }
.primary-action { @apply min-h-10 rounded-xl bg-seulanga-navy px-4 py-2 text-sm font-bold text-white; }
.secondary-action { @apply min-h-10 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-gray-700 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200; }
.log-status { @apply rounded-full px-2 py-1 text-xs font-bold; }
.log-status.success { @apply bg-emerald-100 text-emerald-800; }
.log-status.failed { @apply bg-rose-100 text-rose-800; }
.log-status.unknown { @apply bg-gray-100 text-gray-700; }
.detail-label { @apply mb-1 text-[11px] font-bold uppercase tracking-wide text-gray-500; }
.line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
</style>
