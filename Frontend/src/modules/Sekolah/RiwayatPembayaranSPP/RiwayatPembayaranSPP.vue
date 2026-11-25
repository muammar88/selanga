<script setup lang="ts">
import { IconEye } from '@tabler/icons-vue';

import { riwayatPembayaranSppService } from '@/service/sekolah/riwayat_pembayaran_spp';
import { onMounted, ref } from 'vue';

// Table
import LightButton from '@/components/Button/LightButton.vue';
import BaseTable from '@/components/Table/BaseTable.vue';
import DetailTransaksiFormModal from './components/DetailTransaksiFormModal.vue';

// Definisi Kolom Tabel
const tableColumns = [
  {
    key: 'invoice',
    label: 'No. Transaksi',
    headerClass: 'text-left pl-6',
    cellClass: 'text-left pl-6',
  },
  {
    key: 'siswa',
    label: 'Nama Siswa',
    headerClass: 'text-left pl-6',
    cellClass: 'text-left pl-6',
  },
  {
    key: 'pembayar',
    label: 'Penyetor',
    headerClass: 'text-left pl-6',
    cellClass: 'text-left pl-6',
  },
  {
    key: 'amount_paid',
    label: 'Uang Fisik',
    headerClass: 'text-right pr-6',
    cellClass: 'text-right pr-6 font-bold text-indigo-700',
  },
  {
    key: 'waktu',
    label: 'Waktu Pembayaran',
    headerClass: 'text-center',
    cellClass: 'text-center text-sm',
  },
  {
    key: 'penerima',
    label: 'Penerima',
    headerClass: 'text-center',
    cellClass: 'text-center text-sm',
  },
];

const dataRiwayat = ref<any[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');
const nextCursor = ref<number | null>(null);

const isDetailModalOpen = ref(false);
const selectedRowId = ref<number | null>(null);

const openDetailModal = (row: any) => {
  selectedRowId.value = row.id;
  isDetailModalOpen.value = true;
};

const fetchData = async (keyword?: string | Event, isLoadMore = false) => {
  if (typeof keyword === 'string') {
    searchQuery.value = keyword;
    if (!isLoadMore) {
      nextCursor.value = null;
      dataRiwayat.value = [];
    }
  }

  isLoading.value = true;
  try {
    const response = await riwayatPembayaranSppService.getAll(
      searchQuery.value,
      nextCursor.value,
      10,
    );

    if (isLoadMore) {
      dataRiwayat.value = [...dataRiwayat.value, ...response.data.list];
    } else {
      dataRiwayat.value = response.data.list;
    }

    nextCursor.value = response.data.last_id;
  } catch (error) {
    console.error('Gagal mengambil data riwayat SPP:', error);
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

onMounted(() => {
  fetchData();
});
</script>

<template>
  <div class="px-8 py-6">
    <div class="mb-10 flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-black school-theme-accent dark:text-white mb-2 uppercase tracking-tight font-semibold">
        Riwayat Pembayaran SPP
      </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
        Pantau semua status tagihan dan riwayat pembayaran seluruh siswa
      </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataRiwayat"
      :loading="isLoading && !dataRiwayat.length"
      :show-add="false"
      :show-search="true"
      :show-numbering="false"
      search-placeholder="Cari nama siswa..."
      @search="fetchData($event, false)"
    >
      <!-- Kolom Transaksi -->
      <template #cell-invoice="{ row }">
        <div class="flex flex-col py-2">
          <span class="text-sm font-bold text-gray-900">{{ row.invoice_number || '-' }}</span>
          <span class="text-xs text-gray-500 mt-0.5 mb-1" :title="row.description">{{
            row.description || '-'
          }}</span>
          <div class="flex flex-wrap gap-1 mt-1">
            <span
              v-for="(m, idx) in row.months"
              :key="idx"
              class="inline-block px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[10px] font-medium rounded border border-indigo-100"
            >
              {{ m.billing_month }} {{ m.billing_year }}
            </span>
          </div>
        </div>
      </template>

      <!-- Kolom Siswa -->
      <template #cell-siswa="{ row }">
        <div class="flex items-center gap-3 py-2">
          <div class="flex flex-col">
            <span class="text-sm font-bold text-gray-900">{{ row.siswa?.name || '-' }}</span>
            <span class="text-xs text-gray-500 mt-0.5">NIS: {{ row.siswa?.nis || '-' }}</span>
          </div>
        </div>
      </template>

      <!-- Kolom Penyetor -->
      <template #cell-pembayar="{ row }">
        <span class="text-sm font-medium text-gray-700">{{ row.payer_name || '-' }}</span>
      </template>

      <!-- Kolom Amount -->
      <template #cell-amount_paid="{ row }">
        <div class="flex flex-col py-2">
          <span class="text-sm font-bold text-indigo-700">{{ formatRupiah(row.amount_paid) }}</span>
          <span class="text-xs text-gray-500 mt-0.5"
            >Total Tagihan: {{ formatRupiah(row.total_billed) }}</span
          >
          <span v-if="row.change_amount > 0" class="text-xs text-green-600 font-bold mt-0.5"
            >Kembalian: {{ formatRupiah(row.change_amount) }}</span
          >
        </div>
      </template>

      <!-- Kolom Waktu -->
      <template #cell-waktu="{ row }">
        <div class="flex flex-col py-2">
          <span class="text-sm font-medium text-gray-700">{{ row.paid_at }}</span>
        </div>
      </template>

      <!-- Kolom penerima -->
      <template #cell-penerima="{ row }">
        <span class="text-sm font-medium text-gray-700">{{ row.received_by?.name || '-' }}</span>
      </template>

      <!-- Kolom Aksi -->
      <template #row-actions="{ row }">
        <LightButton @click="openDetailModal(row)" title="Detail Transaksi">
          <IconEye class="text-xs" />
        </LightButton>
      </template>
    </BaseTable>

    <!-- Load More Button -->
    <div v-if="nextCursor || (isLoading && dataRiwayat.length > 0)" class="relative mt-6">
      <div class="absolute inset-0 flex items-center" aria-hidden="true">
        <div class="w-full border-t border-gray-200"></div>
      </div>
      <div class="relative flex justify-center">
        <button
          @click="handleLoadMore"
          :disabled="isLoading"
          class="inline-flex items-center gap-2 px-5 py-2 bg-white border border-gray-300 rounded-full text-sm font-semibold text-gray-600 shadow-sm hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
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
            class="w-4 h-4 text-gray-400"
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

    <!-- Detail Transaksi Modal -->
    <DetailTransaksiFormModal
      :show="isDetailModalOpen"
      :id="selectedRowId"
      @close="isDetailModalOpen = false"
    />
  </div>
</template>
