<script setup lang="ts">
import { IconEye } from '@tabler/icons-vue';

import { useNotification } from '@/composables/useNotification';
import { pembayaranSppService } from '@/service/sekolah/pembayaran_spp';
import { onMounted, ref } from 'vue';

// Table
import LightButton from '@/components/Button/LightButton.vue';
import BaseTable from '@/components/Table/BaseTable.vue';
import DetailTransaksiFormModal from './components/DetailTransaksiFormModal.vue';
import PembayaranSppFormModal from './components/PembayaranSppFormModal.vue';

const { displayNotification } = useNotification();

// Definisi Kolom Tabel Transaksi Hari Ini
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

const isPaymentModalOpen = ref(false);
const isDetailModalOpen = ref(false);
const selectedRowId = ref<number | null>(null);

const openDetailModal = (row: any) => {
  selectedRowId.value = row.id;
  isDetailModalOpen.value = true;
};

const fetchData = async (keyword?: string | Event) => {
  if (typeof keyword === 'string') {
    searchQuery.value = keyword;
  }

  isLoading.value = true;
  try {
    const response = await pembayaranSppService.getTodayTransactions(searchQuery.value);
    dataRiwayat.value = response.data;
  } catch (error) {
    console.error('Gagal mengambil data transaksi hari ini:', error);
    displayNotification('Gagal memuat data transaksi', 'error');
  } finally {
    isLoading.value = false;
  }
};

const handlePaymentSuccess = () => {
  fetchData(searchQuery.value);
};

const handleAddPayment = () => {
  isPaymentModalOpen.value = true;
};

const formatRupiah = (angka: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(angka || 0);
};

const formatTime = (dateStr: string) => {
  return new Date(dateStr).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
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
        Pembayaran SPP (Transaksi Hari Ini)
      </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
        Kelola pembayaran masuk dan pantau transaksi SPP yang dilakukan hari ini.
      </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataRiwayat"
      :loading="isLoading"
      :show-add="true"
      add-label="Buat Transaksi SPP"
      :show-search="true"
      :show-numbering="false"
      :handle-add="isPaymentModalOpen ? false : true"
      search-placeholder="Cari nama penyetor..."
      @search="fetchData($event)"
      @add="handleAddPayment"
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

    <!-- Payment Modal -->
    <PembayaranSppFormModal
      :show="isPaymentModalOpen"
      @close="isPaymentModalOpen = false"
      @success="handlePaymentSuccess"
    />

    <!-- Detail Transaksi Modal -->
    <DetailTransaksiFormModal
      :show="isDetailModalOpen"
      :id="selectedRowId"
      @close="isDetailModalOpen = false"
    />
  </div>
</template>
