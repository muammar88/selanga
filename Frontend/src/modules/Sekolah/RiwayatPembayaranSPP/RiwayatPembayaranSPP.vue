<script setup lang="ts">
import { riwayatPembayaranSppService } from '@/service/sekolah/riwayat_pembayaran_spp';
import { onMounted, ref } from 'vue';

// Table
import BaseTable from '@/components/Table/BaseTable.vue';

// Definisi Kolom Tabel
const tableColumns = [
  {
    key: 'siswa',
    label: 'Nama Siswa',
    headerClass: 'text-left pl-6',
    cellClass: 'text-left pl-6',
  },
  {
    key: 'billing',
    label: 'Bulan & Tahun Tagihan',
    headerClass: 'text-left',
    cellClass: 'text-left',
  },
  {
    key: 'amount',
    label: 'Nominal Tagihan',
    headerClass: 'text-left',
    cellClass: 'text-left',
  },
  {
    key: 'status',
    label: 'Status Pembayaran',
    headerClass: 'text-center',
    cellClass: 'text-center',
  },
  {
    key: 'paid_at',
    label: 'Tanggal Dibayar',
    headerClass: 'text-left',
    cellClass: 'text-left',
  },
];

const dataRiwayat = ref<any[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');
const nextCursor = ref<number | null>(null);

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

const getBulanNama = (bulanStr: string | null) => {
  if (!bulanStr) return '-';
  const bulanArr = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const num = parseInt(bulanStr);
  if (!isNaN(num) && num >= 1 && num <= 12) return bulanArr[num - 1];
  return bulanStr;
};

onMounted(() => {
  fetchData();
});
</script>

<template>
  <div class="px-8 py-6">
    <div class="mb-6 flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold font-black text-[#0f2155]">Riwayat Pembayaran SPP</h1>
        <p class="text-xs text-gray-400 font-bold uppercase tracking-[0.2em] mt-1">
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
      :show-actions="false"
      search-placeholder="Cari nama siswa..."
      @search="fetchData($event, false)"
    >
      <!-- Kolom Siswa -->
      <template #cell-siswa="{ row }">
        <div class="flex items-center gap-3 py-2">
          <div class="flex flex-col">
            <span class="text-sm font-bold text-gray-900">{{ row.siswa?.name || '-' }}</span>
            <span class="text-xs text-gray-500 mt-0.5">NIS: {{ row.siswa?.nis || '-' }}</span>
          </div>
        </div>
      </template>

      <!-- Kolom Bulan & Tahun -->
      <template #cell-billing="{ row }">
        <div class="flex flex-col py-2">
          <span class="text-sm font-semibold text-gray-800">
            {{ getBulanNama(row.billing_month) }} {{ row.billing_year }}
          </span>
          <div
            v-if="row.installment_info"
            class="flex flex-col mt-1 bg-gray-50 p-1.5 rounded border border-gray-100"
          >
            <span class="text-xs text-gray-700 font-medium">
              INV: {{ row.installment_info.installment_number }}
            </span>
            <span
              v-if="row.installment_info.description"
              class="text-[10px] text-gray-500 mt-0.5 leading-tight"
            >
              {{ row.installment_info.description }}
            </span>
          </div>
        </div>
      </template>

      <!-- Kolom Nominal -->
      <template #cell-amount="{ row }">
        <div class="flex flex-col py-2">
          <span class="text-sm font-bold text-gray-900">{{ formatRupiah(row.amount_billed) }}</span>
          <span v-if="row.is_paid" class="text-xs text-green-600 mt-0.5">
            Dibayar: {{ formatRupiah(row.amount_paid) }}
          </span>
        </div>
      </template>

      <!-- Kolom Status -->
      <template #cell-status="{ row }">
        <div class="flex justify-center py-2">
          <span
            v-if="row.is_paid"
            class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-800 uppercase tracking-wider"
          >
            Lunas
          </span>
          <span
            v-else
            class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 uppercase tracking-wider"
          >
            Belum Lunas
          </span>
        </div>
      </template>

      <!-- Kolom Waktu Bayar -->
      <template #cell-paid_at="{ row }">
        <div class="py-2">
          <span v-if="row.is_paid && row.paid_at" class="text-sm text-gray-600">
            {{
              new Date(row.paid_at).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })
            }}
          </span>
          <span v-else class="text-sm text-gray-400 italic">-</span>
        </div>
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
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Playfair Display', serif;
}
</style>
