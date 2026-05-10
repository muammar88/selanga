<script setup lang="ts">
import { usePagination } from '@/composables/usePaginations';
import { sistemLogsService } from '@/service/sekolah/sistem_logs';
import { onMounted, ref } from 'vue';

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
    headerClass: 'text-center w-[20%]',
    cellClass: 'text-center',
  },
];

interface SistemLog {
  id: number;
  action: string;
  module: string;
  description: string;
  user_id: number;
  ip_address: string;
  created_at_formatted: string;
}

const dataLogs = ref<SistemLog[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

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

  isLoading.value = true;
  try {
    const response = await sistemLogsService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
    );
    dataLogs.value = response.data.list;
    totalRow.value = response.data.total;
  } catch (error) {
    console.error('Gagal mengambil data logs:', error);
  } finally {
    isLoading.value = false;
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

onMounted(() => {
  fetchData();
});
</script>

<template>
  <div class="px-8 py-6">
    <div class="mb-10 flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-black text-[#0f2155] dark:text-white mb-2 uppercase tracking-tight font-semibold">
        Log Sistem
      </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
        Riwayat Aktivitas Sistem
      </p>
      </div>
    </div>

    <BaseTable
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
            <span class="text-xs font-bold text-gray-700"
              >User ID: {{ row.user_id || 'System' }}</span
            >
          </div>
          <span class="text-[10px] text-gray-400 font-mono">{{ row.ip_address || '-' }}</span>
        </div>
      </template>

      <!-- Kolom Waktu -->
      <template #cell-created_at_formatted="{ row }">
        <span class="text-sm text-gray-500">{{ row.created_at_formatted }}</span>
      </template>
    </BaseTable>
  </div>
</template>

<style scoped>
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
