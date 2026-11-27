<script setup lang="ts">
import { usePagination } from '@/composables/usePaginations';
import { sistemLogsService } from '@/service/sekolah/sistem_logs';
import { onMounted, ref } from 'vue';
import { getSistemLogActorLabel } from './sistemLogs.utils';

// Table
import BaseTable from '@/components/Table/BaseTable.vue';

// Definisi Kolom Tabel
const tableColumns = [
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-left w-[15%] pl-4',
    cellClass: 'text-left pl-4 font-semibold',
  },
  {
    key: 'module',
    label: 'Modul',
    headerClass: 'text-left w-[15%]',
    cellClass: 'text-left',
  },
  {
    key: 'description',
    label: 'Deskripsi',
    headerClass: 'text-left w-[30%]',
    cellClass: 'text-left',
  },
  {
    key: 'user_info',
    label: 'User & IP',
    headerClass: 'text-left w-[20%]',
    cellClass: 'text-left',
  },
  {
    key: 'created_at_formatted',
    label: 'Waktu Kejadian',
    headerClass: 'text-center w-[16%]',
    cellClass: 'text-center',
  },
  {
    key: 'outcome',
    label: 'Hasil',
    headerClass: 'text-center w-[9%]',
    cellClass: 'text-center',
  },
  {
    key: 'detail',
    label: 'Detail',
    headerClass: 'text-center w-[7%]',
    cellClass: 'text-center',
  },
];

interface SistemLog {
  id: number;
  action: string;
  module: string;
  description: string;
  user_id: number | null;
  ip_address: string;
  meta: unknown;
  created_at_formatted: string;
  outcome?: string;
}

const dataLogs = ref<SistemLog[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');
const filters = ref({
  action: '',
  module: '',
  actor: '',
  outcome: '',
  from: '',
  until: '',
});
const loadError = ref('');
const selectedLog = ref<SistemLog | null>(null);
const showDetail = ref(false);
let requestSequence = 0;

// Inisialisasi Composable Pagination
const { currentPage, totalPages, pages, totalRow, pageNow, perPage } = usePagination(
  () => fetchData(),
  { perPage: 10, totalRow: 0 },
);

const fetchData = async (keyword?: string | Event) => {
  if (typeof keyword === 'string') {
    searchQuery.value = keyword;
    currentPage.value = 1;
  }

  const sequence = ++requestSequence;
  isLoading.value = true;
  loadError.value = '';

  try {
    const response = await sistemLogsService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
      Object.fromEntries(
        Object.entries(filters.value).filter(([, value]) => value !== ''),
      ),
    );

    if (sequence === requestSequence) {
      dataLogs.value = response.data.list;
      totalRow.value = response.data.total;
    }
  } catch (error) {
    if (sequence === requestSequence) {
      console.error('Gagal mengambil data logs:', error);
      dataLogs.value = [];
      totalRow.value = 0;
      loadError.value = 'Riwayat log gagal dimuat. Periksa koneksi lalu coba lagi.';
    }
  } finally {
    if (sequence === requestSequence) {
      isLoading.value = false;
    }
  }
};

const paginationProps = ref({
  currentPage,
  totalPages,
  pages,
  totalRow,
  perPage,
});

const getActionClass = (action: string) => {
  const a = action.toUpperCase();
  if (a.includes('CREATE')) return 'bg-green-100 text-green-700 border-green-200';
  if (a.includes('UPDATE')) return 'bg-blue-100 text-blue-700 border-blue-200';
  if (a.includes('DELETE')) return 'bg-rose-100 text-rose-700 border-rose-200';
  if (a.includes('LOGIN')) return 'bg-amber-100 text-amber-700 border-amber-200';
  return 'bg-gray-100 text-gray-700 border-gray-200';
};

const openDetail = async (row: SistemLog) => {
  try {
    selectedLog.value = await sistemLogsService.getById(row.id);
    showDetail.value = true;
  } catch {
    loadError.value = 'Detail log gagal dimuat.';
  }
};

const applyFilters = () => {
  currentPage.value = 1;
  void fetchData();
};

const resetFilters = () => {
  filters.value = {
    action: '',
    module: '',
    actor: '',
    outcome: '',
    from: '',
    until: '',
  };
  void fetchData();
};

onMounted(() => {
  fetchData();
});
</script>

<template>
  <div class="px-8 py-6">
    <div class="mb-10 flex items-center justify-between">
      <div>
        <h1
          class="text-3xl font-black school-theme-accent dark:text-white mb-2 uppercase tracking-tight font-semibold"
        >
          Log Sistem
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Riwayat Aktivitas Sistem
        </p>
      </div>
    </div>

    <div
      v-if="loadError"
      class="mb-4 flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
      role="alert"
    >
      <span>{{ loadError }}</span>
      <button
        type="button"
        class="rounded-lg border border-rose-300 bg-white px-3 py-1.5 font-semibold hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-400"
        @click="fetchData()"
      >
        Coba lagi
      </button>
    </div>

    <form
      v-if="!loadError"
      class="mb-4 grid gap-2 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900 sm:grid-cols-2 lg:grid-cols-4"
      @submit.prevent="applyFilters"
    >
      <label class="log-filter"><span>Aksi</span><input v-model="filters.action" placeholder="LOGIN_SUCCESS" /></label>
      <label class="log-filter"><span>Modul</span><input v-model="filters.module" placeholder="Pembayaran" /></label>
      <label class="log-filter"><span>Pelaku</span><input v-model="filters.actor" placeholder="Nama pelaku" /></label>
      <label class="log-filter">
        <span>Hasil</span>
        <select v-model="filters.outcome">
          <option value="">Semua</option>
          <option value="SUCCESS">Berhasil</option>
          <option value="FAILED">Gagal</option>
          <option value="UNKNOWN">Tidak diketahui</option>
        </select>
      </label>
      <label class="log-filter"><span>Dari</span><input v-model="filters.from" type="datetime-local" /></label>
      <label class="log-filter"><span>Sampai sebelum</span><input v-model="filters.until" type="datetime-local" /></label>
      <div class="flex items-end gap-2 sm:col-span-2 lg:col-span-2">
        <button type="submit" class="rounded-lg bg-seulanga-navy px-3 py-2 text-xs font-bold text-white">Terapkan</button>
        <button type="button" class="rounded-lg border border-gray-300 px-3 py-2 text-xs font-bold text-gray-700 dark:border-gray-700 dark:text-gray-200" @click="resetFilters">Reset</button>
        <span class="self-center text-[10px] font-normal text-gray-500">Zona platform</span>
      </div>
    </form>

    <BaseTable
      v-if="!loadError"
      :columns="tableColumns"
      :data="dataLogs"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari logs (aksi, modul, deskripsi)..."
      @search="fetchData"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
      :showAdd="false"
    >
      <!-- Kolom Aksi -->
      <template #cell-action="{ row }">
        <span
          :class="[
            'text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border leading-none',
            getActionClass(row.action),
          ]"
        >
          {{ row.action }}
        </span>
      </template>

      <!-- Kolom Modul -->
      <template #cell-module="{ row }">
        <span class="text-sm font-medium text-gray-600 uppercase">{{ row.module || '-' }}</span>
      </template>

      <!-- Kolom Deskripsi -->
      <template #cell-description="{ row }">
        <p class="text-sm text-gray-600 line-clamp-3" :title="row.description">
          {{ row.description || '-' }}
        </p>
      </template>

      <!-- Kolom User & IP -->
      <template #cell-user_info="{ row }">
        <div class="flex flex-col gap-1">
          <div class="flex items-center gap-1.5">
            <span class="text-xs font-bold text-gray-700">{{ getSistemLogActorLabel(row) }}</span>
          </div>
          <span class="text-[10px] text-gray-400 font-mono">{{ row.ip_address || '-' }}</span>
        </div>
      </template>

      <!-- Kolom Waktu -->
      <template #cell-created_at_formatted="{ row }">
        <span class="text-sm text-gray-500">{{ row.created_at_formatted }}</span>
      </template>
      <template #cell-outcome="{ row }">
        <span class="text-[10px] font-bold uppercase">{{ row.outcome || 'TIDAK DIKETAHUI' }}</span>
      </template>
      <template #cell-detail="{ row }">
        <button type="button" class="font-bold underline" @click="openDetail(row)">Lihat</button>
      </template>
    </BaseTable>

    <Teleport to="body">
      <div v-if="showDetail && selectedLog" class="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-3" @mousedown.self="showDetail = false">
        <section role="dialog" aria-modal="true" aria-labelledby="school-log-detail-title" class="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 dark:bg-gray-900">
          <header class="mb-4 flex items-start justify-between">
            <div><h2 id="school-log-detail-title" class="text-xl font-black dark:text-white">Detail Log Sekolah</h2><p class="text-xs text-gray-500">{{ selectedLog.created_at_formatted }}</p></div>
            <button type="button" class="h-10 w-10 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800" aria-label="Tutup detail log" @click="showDetail = false"><font-awesome-icon :icon="['fas', 'xmark']" /></button>
          </header>
          <dl class="space-y-3 text-sm">
            <div><dt class="font-bold text-gray-500">Pelaku</dt><dd>{{ getSistemLogActorLabel(selectedLog) }}</dd></div>
            <div><dt class="font-bold text-gray-500">Aksi / modul</dt><dd>{{ selectedLog.action }} · {{ selectedLog.module || '—' }}</dd></div>
            <div><dt class="font-bold text-gray-500">Deskripsi</dt><dd>{{ selectedLog.description || '—' }}</dd></div>
            <div><dt class="font-bold text-gray-500">Hasil</dt><dd>{{ selectedLog.outcome || 'TIDAK DIKETAHUI' }}</dd></div>
            <div><dt class="font-bold text-gray-500">IP</dt><dd>{{ (selectedLog as any).ip_address || '—' }}</dd></div>
            <div><dt class="font-bold text-gray-500">Metadata aman</dt><dd><pre class="max-h-56 overflow-auto whitespace-pre-wrap rounded-xl bg-gray-100 p-3 text-xs dark:bg-gray-800">{{ JSON.stringify(selectedLog.meta, null, 2) }}</pre></dd></div>
          </dl>
        </section>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.log-filter {
  @apply grid gap-1 text-[11px] font-bold text-gray-600 dark:text-gray-300;
}
.log-filter input,
.log-filter select {
  @apply min-h-10 rounded-lg border border-gray-300 bg-white px-2 text-sm font-normal text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white;
}
</style>
