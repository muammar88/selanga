<script setup lang="ts">
import {
  administratorSummaryService,
  type AdministratorSummary,
} from '@/service/administrator/ringkasan';
import { useTabStore } from '@/stores/useTabStore';
import type { Navigation } from '@/types/navigation';
import { findNavigationLocation } from '@/utils/tabNavigation';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

const props = defineProps<{ navigation?: Navigation }>();
const tabStore = useTabStore();
const data = ref<AdministratorSummary | null>(null);
const isLoading = ref(true);
const isRefreshing = ref(false);
const error = ref('');
const staleError = ref('');
const mode = ref<'due_this_month' | 'expired'>('due_this_month');
const page = ref(1);
let requestSequence = 0;

const cards = computed(() => {
  if (!data.value) return [];
  return [
    {
      label: 'Total Sekolah',
      value: data.value.metrics.totalSchools,
      icon: 'building',
      tone: 'navy',
    },
    {
      label: 'Langganan Aktif',
      value: data.value.metrics.activeSubscriptions,
      icon: 'circle-check',
      tone: 'emerald',
    },
    {
      label: 'Akan Jatuh Tempo Bulan Ini',
      value: data.value.metrics.dueThisMonth,
      icon: 'clock',
      tone: 'amber',
    },
    {
      label: 'Kedaluwarsa',
      value: data.value.metrics.expiredSubscriptions,
      icon: 'calendar-xmark',
      tone: 'rose',
    },
  ];
});

const totalPages = computed(() =>
  Math.max(1, Math.ceil((data.value?.attention.total ?? 0) / (data.value?.attention.limit ?? 10))),
);

const chartOptions = computed(() => ({
  chart: { type: 'bar', toolbar: { show: false }, fontFamily: 'Satoshi, sans-serif' },
  colors: ['#2563eb'],
  plotOptions: { bar: { borderRadius: 6, columnWidth: '48%' } },
  dataLabels: { enabled: false },
  grid: { borderColor: '#e5e7eb', strokeDashArray: 4 },
  xaxis: {
    categories: data.value?.registrationsByMonth.map((item) =>
      new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric' }).format(
        new Date(`${item.month}-01T00:00:00Z`),
      ),
    ) ?? [],
    labels: { style: { colors: '#6b7280' } },
  },
  yaxis: {
    min: 0,
    forceNiceScale: true,
    labels: { formatter: (value: number) => String(Math.round(value)) },
  },
  tooltip: { y: { formatter: (value: number) => `${value} sekolah` } },
}));

const chartSeries = computed(() => [
  {
    name: 'Pendaftaran sekolah',
    data: data.value?.registrationsByMonth.map((item) => item.count) ?? [],
  },
]);

const load = async (refresh = false) => {
  const sequence = ++requestSequence;
  if (refresh && data.value) isRefreshing.value = true;
  else isLoading.value = true;
  error.value = '';
  staleError.value = '';
  try {
    const result = await administratorSummaryService.get(
      mode.value,
      page.value,
      10,
    );
    if (sequence !== requestSequence) return;
    data.value = result;
  } catch (loadError) {
    if (sequence !== requestSequence) return;
    const message = messageOf(loadError, 'Ringkasan gagal dimuat.');
    if (data.value) staleError.value = `${message} Data lama tetap ditampilkan.`;
    else error.value = message;
  } finally {
    if (sequence === requestSequence) {
      isLoading.value = false;
      isRefreshing.value = false;
    }
  }
};

const changeMode = (next: 'due_this_month' | 'expired') => {
  mode.value = next;
  page.value = 1;
  void load();
};

const changePage = (next: number) => {
  if (next < 1 || next > totalPages.value) return;
  page.value = next;
  void load();
};

const openSchoolList = () => {
  const location = findNavigationLocation(
    props.navigation,
    'daftar_sekolah',
  );
  if (!location) return;
  if (!tabStore.requestTabGroup(location.tabs)) return;
  tabStore.setActiveTab('daftar_sekolah');
};

onMounted(() => void load());
onBeforeUnmount(() => {
  requestSequence += 1;
});

function formatNumber(value: number) {
  return new Intl.NumberFormat('id-ID').format(value);
}
function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}
function remainingLabel(item: AdministratorSummary['attention']['items'][number]) {
  if (item.status === 'due_today') return 'Hari ini';
  if (item.status === 'expired') return 'Kedaluwarsa';
  return `${item.remainingCalendarDays} hari lagi`;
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
  <div class="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 class="text-3xl font-black tracking-tight text-seulanga-navy dark:text-white">
          Ringkasan
        </h1>
        <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Kondisi sekolah dan masa berlangganan Selanga.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-3 text-xs text-gray-500">
        <span v-if="data">Diperbarui {{ formatDateTime(data.asOf) }}</span>
        <button
          type="button"
          class="secondary-action"
          :disabled="isLoading || isRefreshing"
          @click="load(true)"
        >
          {{ isRefreshing ? 'Memuat...' : 'Muat Ulang' }}
        </button>
      </div>
    </header>

    <p v-if="error" role="alert" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
      {{ error }}
      <button type="button" class="ml-2 font-bold underline" @click="load()">Coba Lagi</button>
    </p>
    <p v-if="staleError" class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      {{ staleError }}
    </p>

    <div v-if="isLoading && !data" class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div v-for="index in 4" :key="index" class="h-32 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-800"></div>
    </div>

    <template v-else-if="data">
      <section class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Statistik sekolah">
        <article v-for="card in cards" :key="card.label" class="metric-card" :class="`metric-${card.tone}`">
          <div class="flex items-start justify-between gap-3">
            <p>{{ card.label }}</p>
            <font-awesome-icon :icon="['fas', card.icon]" aria-hidden="true" />
          </div>
          <strong>{{ formatNumber(card.value) }}</strong>
        </article>
      </section>
      <p class="-mt-3 text-xs leading-5 text-gray-500">
        Periode jatuh tempo {{ formatDateTime(data.duePeriod.from) }} sampai sebelum
        {{ formatDateTime(data.duePeriod.untilExclusive) }} · zona {{ data.timezone }}.
        Berdasarkan tanggal akhir langganan.
        <template v-if="data.metrics.unsetSubscriptions">
          Tanggal akhir belum diatur: {{ formatNumber(data.metrics.unsetSubscriptions) }} sekolah.
        </template>
      </p>

      <section class="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <header class="flex flex-col gap-3 border-b border-gray-100 p-4 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 class="font-black text-gray-900 dark:text-white">Sekolah yang Perlu Perhatian</h2>
            <p class="mt-1 text-xs text-gray-500">Urutan berdasarkan tanggal akhir yang tercatat.</p>
          </div>
          <div class="flex gap-2" role="tablist" aria-label="Mode daftar perhatian">
            <button type="button" role="tab" :aria-selected="mode === 'due_this_month'" class="mode-button" :class="{ active: mode === 'due_this_month' }" @click="changeMode('due_this_month')">Akan jatuh tempo</button>
            <button type="button" role="tab" :aria-selected="mode === 'expired'" class="mode-button" :class="{ active: mode === 'expired' }" @click="changeMode('expired')">Kedaluwarsa</button>
          </div>
        </header>
        <div v-if="data.attention.items.length === 0" class="p-8 text-center text-sm text-gray-500">
          {{ mode === 'expired' ? 'Tidak ada sekolah kedaluwarsa.' : 'Tidak ada sekolah yang akan jatuh tempo pada sisa bulan ini.' }}
        </div>
        <div v-else class="overflow-x-auto">
          <table class="min-w-[760px] w-full text-left text-sm">
            <thead class="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800">
              <tr><th class="p-3">Nama sekolah</th><th class="p-3">Kabupaten/kota</th><th class="p-3">Berakhir</th><th class="p-3">Sisa waktu</th><th class="p-3">Aksi</th></tr>
            </thead>
            <tbody class="divide-y divide-gray-100 dark:divide-gray-800">
              <tr v-for="school in data.attention.items" :key="school.id">
                <td class="p-3 font-semibold">{{ school.name || '—' }}</td>
                <td class="p-3">{{ school.region || '—' }}</td>
                <td class="p-3">{{ formatDateTime(school.subscriptionEndAt) }}</td>
                <td class="p-3"><span class="remaining" :class="school.status">{{ remainingLabel(school) }}</span></td>
                <td class="p-3"><button type="button" class="font-bold text-seulanga-blue underline" @click="openSchoolList">Buka Daftar Sekolah</button></td>
              </tr>
            </tbody>
          </table>
        </div>
        <footer class="flex items-center justify-between border-t border-gray-100 p-3 text-sm dark:border-gray-800">
          <span>{{ data.attention.total }} sekolah</span>
          <div class="flex gap-2">
            <button type="button" class="secondary-action" :disabled="page <= 1" @click="changePage(page - 1)">Sebelumnya</button>
            <span class="py-2">{{ page }} / {{ totalPages }}</span>
            <button type="button" class="secondary-action" :disabled="page >= totalPages" @click="changePage(page + 1)">Berikutnya</button>
          </div>
        </footer>
      </section>

      <div class="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)]">
        <section class="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <h2 class="font-black text-gray-900 dark:text-white">Pendaftaran Sekolah — 6 Bulan</h2>
          <p class="mt-1 text-xs text-gray-500">Jumlah record sekolah baru per bulan. Bulan berjalan belum selesai.</p>
          <apexchart type="bar" height="280" :options="chartOptions" :series="chartSeries" />
          <dl class="sr-only">
            <template v-for="item in data.registrationsByMonth" :key="item.month">
              <dt>{{ item.month }}</dt><dd>{{ item.count }} sekolah</dd>
            </template>
          </dl>
        </section>

        <section class="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <h2 class="font-black text-gray-900 dark:text-white">5 Sekolah Terbaru</h2>
          <div v-if="data.recentSchools.length === 0" class="py-10 text-center text-sm text-gray-500">Belum ada sekolah terdaftar.</div>
          <ul v-else class="mt-3 divide-y divide-gray-100 dark:divide-gray-800">
            <li v-for="school in data.recentSchools" :key="school.id" class="py-3">
              <p class="font-bold text-gray-800 dark:text-gray-100">{{ school.name || '—' }}</p>
              <p class="mt-0.5 text-xs text-gray-500">{{ school.region || '—' }} · {{ formatDateTime(school.createdAt) }}</p>
            </li>
          </ul>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.metric-card { @apply rounded-2xl border p-4 shadow-sm; }
.metric-card p { @apply text-xs font-bold uppercase tracking-wide; }
.metric-card strong { @apply mt-4 block text-3xl font-black tabular-nums; }
.metric-card svg { @apply text-lg opacity-70; }
.metric-navy { @apply border-blue-200 bg-blue-50 text-blue-950 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-100; }
.metric-emerald { @apply border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100; }
.metric-amber { @apply border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100; }
.metric-rose { @apply border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-100; }
.secondary-action { @apply min-h-10 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-gray-700 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200; }
.mode-button { @apply min-h-10 rounded-xl border border-gray-300 px-3 py-2 text-xs font-bold text-gray-600 dark:border-gray-700 dark:text-gray-300; }
.mode-button.active { @apply border-seulanga-navy bg-seulanga-navy text-white; }
.remaining { @apply rounded-full px-2 py-1 text-xs font-bold; }
.remaining.due_today, .remaining.due_soon { @apply bg-amber-100 text-amber-800; }
.remaining.expired { @apply bg-rose-100 text-rose-800; }
</style>
