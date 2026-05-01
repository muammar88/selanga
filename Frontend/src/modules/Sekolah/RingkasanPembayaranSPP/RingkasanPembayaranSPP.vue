<script setup lang="ts">
import { ringkasanPembayaranSppService } from '@/service/sekolah/ringkasan_pembayaran_spp';
import { onMounted, ref, watch } from 'vue';
import BaseTable from '@/components/Table/BaseTable.vue';

// Stats
const stats = ref({
  total_billed: 0,
  total_paid: 0,
  total_outstanding: 0,
});

// Table Data
const dataRecap = ref<any[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');
const nextCursor = ref<number | null>(null);
const limit = ref(10);

const tableColumns = [
  {
    key: 'siswa',
    label: 'Nama Siswa',
    headerClass: 'text-left pl-6',
    cellClass: 'text-left pl-6',
  },
  {
    key: 'kelas',
    label: 'Kelas',
    headerClass: 'text-left',
    cellClass: 'text-left',
  },
  {
    key: 'billing',
    label: 'Total Tagihan',
    headerClass: 'text-right',
    cellClass: 'text-right',
  },
  {
    key: 'paid',
    label: 'Total Terbayar',
    headerClass: 'text-right',
    cellClass: 'text-right',
  },
  {
    key: 'outstanding',
    label: 'Sisa Tunggakan',
    headerClass: 'text-right',
    cellClass: 'text-right font-bold',
  },
  {
    key: 'status',
    label: 'Status',
    headerClass: 'text-center',
    cellClass: 'text-center',
  },
];

const fetchStats = async () => {
  try {
    const response = await ringkasanPembayaranSppService.getStats();
    stats.value = response.data;
  } catch (error) {
    console.error('Gagal mengambil statistik:', error);
  }
};

const fetchData = async (keyword?: string | Event, isLoadMore = false) => {
  if (typeof keyword === 'string') {
    searchQuery.value = keyword;
    if (!isLoadMore) {
      nextCursor.value = null;
      dataRecap.value = [];
    }
  }

  isLoading.value = true;
  try {
    const response = await ringkasanPembayaranSppService.getStudentRecap(
      searchQuery.value,
      nextCursor.value,
      limit.value,
    );
    
    if (isLoadMore) {
      dataRecap.value = [...dataRecap.value, ...response.data.list];
    } else {
      dataRecap.value = response.data.list;
    }
    
    nextCursor.value = response.data.last_id;
  } catch (error) {
    console.error('Gagal mengambil data rekap SPP:', error);
  } finally {
    isLoading.value = false;
  }
};

const handleLoadMore = () => {
  if (nextCursor.value) {
    fetchData(searchQuery.value, true);
  }
};

const formatRupiah = (angka: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(angka || 0);
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'PAID':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'INSTALLMENT':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'UNPAID':
      return 'bg-rose-100 text-rose-800 border-rose-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

const getStatusLabel = (status: string) => {
  switch (status) {
    case 'PAID':
      return 'Lunas';
    case 'INSTALLMENT':
      return 'Mencicil';
    case 'UNPAID':
      return 'Belum Bayar';
    default:
      return status;
  }
};

onMounted(() => {
  fetchStats();
  fetchData();
});
</script>

<template>
  <div class="px-8 py-6 space-y-8">
    <!-- Header Section -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-black text-[#0f2155]">Ringkasan Pembayaran SPP</h1>
        <p class="text-xs text-gray-400 font-bold uppercase tracking-[0.2em] mt-1">
          Rekapitulasi keuangan dan status pembayaran SPP siswa
        </p>
      </div>
      <div class="flex gap-3">
        <!-- Optional: Export Button or Income Report Link -->
      </div>
    </div>

    <!-- Stats Cards -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-5 hover:shadow-md transition-shadow duration-300">
        <div class="w-14 h-14 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <div>
          <p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Total Tagihan</p>
          <h3 class="text-2xl font-black text-gray-800">{{ formatRupiah(stats.total_billed) }}</h3>
        </div>
      </div>

      <div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-5 hover:shadow-md transition-shadow duration-300">
        <div class="w-14 h-14 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div>
          <p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Total Terbayar</p>
          <h3 class="text-2xl font-black text-gray-800">{{ formatRupiah(stats.total_paid) }}</h3>
        </div>
      </div>

      <div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-5 hover:shadow-md transition-shadow duration-300">
        <div class="w-14 h-14 bg-rose-50 rounded-xl flex items-center justify-center text-rose-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <div>
          <p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Total Tunggakan</p>
          <h3 class="text-2xl font-black text-rose-600">{{ formatRupiah(stats.total_outstanding) }}</h3>
        </div>
      </div>
    </div>

    <!-- Main Content (Table) -->
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <BaseTable
        :columns="tableColumns"
        :data="dataRecap"
        :loading="isLoading && !dataRecap.length"
        :show-add="false"
        :show-search="true"
        :show-numbering="true"
        :show-actions="false"
        search-placeholder="Cari nama atau NIS siswa..."
        @search="fetchData($event)"
      >
        <!-- Custom Cell: Siswa -->
        <template #cell-siswa="{ row }">
          <div class="flex flex-col py-2">
            <span class="text-sm font-bold text-gray-900">{{ row.name }}</span>
            <span class="text-xs text-gray-500 font-medium">NIS: {{ row.nis || '-' }}</span>
          </div>
        </template>

        <!-- Custom Cell: Billing -->
        <template #cell-billing="{ row }">
          <span class="text-sm font-medium text-gray-700">{{ formatRupiah(row.total_billed) }}</span>
        </template>

        <!-- Custom Cell: Paid -->
        <template #cell-paid="{ row }">
          <span class="text-sm font-medium text-emerald-600">{{ formatRupiah(row.total_paid) }}</span>
        </template>

        <!-- Custom Cell: Outstanding -->
        <template #cell-outstanding="{ row }">
          <span :class="['text-sm font-bold', row.total_outstanding > 0 ? 'text-rose-600' : 'text-emerald-600']">
            {{ formatRupiah(row.total_outstanding) }}
          </span>
        </template>

        <!-- Custom Cell: Status -->
        <template #cell-status="{ row }">
          <span
            :class="[
              'inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border',
              getStatusBadge(row.status)
            ]"
          >
            {{ getStatusLabel(row.status) }}
          </span>
        </template>
      </BaseTable>

      <!-- Load More Button -->
      <div v-if="nextCursor || (isLoading && dataRecap.length > 0)" class="relative my-8">
        <div class="absolute inset-0 flex items-center" aria-hidden="true">
          <div class="w-full border-t border-gray-100"></div>
        </div>
        <div class="relative flex justify-center">
          <button
            @click="handleLoadMore"
            :disabled="isLoading"
            class="inline-flex items-center gap-2 px-5 py-2 bg-white border border-gray-200 rounded-full text-xs font-bold text-gray-500 shadow-sm hover:bg-gray-50 hover:border-gray-300 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed uppercase tracking-wider"
          >
            <!-- Spinner saat loading -->
            <svg
              v-if="isLoading"
              class="w-4 h-4 animate-spin text-indigo-500"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                class="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                stroke-width="4"
              />
              <path
                class="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            <!-- Ikon panah saat idle -->
            <svg
              v-else
              class="w-4 h-4 text-gray-300"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M19 9l-7 7-7-7"
              />
            </svg>
            <span>{{ isLoading ? 'Memuat data...' : 'Muat data lebih lama' }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.font-black {
  font-weight: 900;
}
</style>
