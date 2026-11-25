<script setup lang="ts">
import { IconUsers, IconWallet } from '@tabler/icons-vue';

import { useNotification } from '@/composables/useNotification';
import { belumBayarSppService } from '@/service/sekolah/belum_bayar_spp';
import { computed, onMounted, ref } from 'vue';

// Table
import Notification from '@/components/Modal/Notification.vue';
import BaseTable from '@/components/Table/BaseTable.vue';

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const tableColumns = [
  {
    key: 'siswa',
    label: 'Nama Siswa & Detail',
    headerClass: 'text-left pl-6 w-5/12',
    cellClass: 'text-left pl-6 align-top',
  },
  {
    key: 'tunggakan',
    label: 'Rincian Tunggakan',
    headerClass: 'text-left w-4/12',
    cellClass: 'text-left align-top',
  },
  {
    key: 'amount',
    label: 'Total Tagihan',
    headerClass: 'text-right pr-6 w-3/12',
    cellClass: 'text-right pr-6 align-top font-bold text-red-600',
  },
];

const dataRiwayat = ref<any[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');
const nextCursor = ref<number | null>(null);

const totalStudentsWithArrears = computed(() => {
  return dataRiwayat.value.length;
});

const totalOutstandingAmount = computed(() => {
  return dataRiwayat.value.reduce((sum, item) => sum + (item.total_nominal || 0), 0);
});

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
    const response = await belumBayarSppService.getAll(searchQuery.value, nextCursor.value, 10);

    if (isLoadMore) {
      dataRiwayat.value = [...dataRiwayat.value, ...response.data.list];
    } else {
      dataRiwayat.value = response.data.list;
    }

    nextCursor.value = response.data.last_id;
  } catch (error) {
    console.error('Gagal mengambil data tagihan SPP:', error);
    displayNotification('Gagal memuat data tagihan', 'error');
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
        <h1
          class="text-3xl font-black school-theme-accent dark:text-white mb-2 uppercase tracking-tight font-semibold"
        >
          Siswa Belum Bayar SPP
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Kelola tunggakan SPP siswa yang belum bayar spp
        </p>
      </div>
    </div>

    <!-- Summary Widgets / Cards for more info -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
      <div
        class="bg-gradient-to-tr from-rose-50 via-white to-white p-5 rounded-2xl border border-rose-100/80 shadow-sm flex items-center justify-between"
      >
        <div>
          <span class="text-[10px] uppercase font-bold tracking-wider text-rose-500"
            >Total Siswa Menunggak</span
          >
          <h3 class="text-2xl font-black text-slate-800 mt-1">
            {{ totalStudentsWithArrears }} Siswa
          </h3>
          <p class="text-xs text-slate-400 font-medium mt-0.5">
            Memiliki tagihan SPP belum terbayar
          </p>
        </div>
        <div
          class="w-12 h-12 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center border border-rose-100 shadow-sm"
        >
          <IconUsers class="text-lg" />
        </div>
      </div>

      <div
        class="bg-gradient-to-tr from-indigo-50 via-white to-white p-5 rounded-2xl border border-indigo-100/80 shadow-sm flex items-center justify-between"
      >
        <div>
          <span class="text-[10px] uppercase font-bold tracking-wider text-indigo-500"
            >Total Nominal Tunggakan</span
          >
          <h3 class="text-2xl font-black text-indigo-900 mt-1">
            {{ formatRupiah(totalOutstandingAmount) }}
          </h3>
          <p class="text-xs text-slate-400 font-medium mt-0.5">
            Akumulasi tagihan dari semua siswa
          </p>
        </div>
        <div
          class="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center border border-indigo-100 shadow-sm"
        >
          <IconWallet class="text-lg" />
        </div>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataRiwayat"
      :loading="isLoading && !dataRiwayat.length"
      :show-search="true"
      :show-numbering="false"
      :show-actions="false"
      :show-add="false"
      search-placeholder="Cari nama siswa..."
      @search="fetchData($event, false)"
    >
      <!-- Kolom Siswa -->
      <template #cell-siswa="{ row }">
        <div class="flex items-center gap-3 py-4">
          <div class="flex flex-col">
            <span class="text-sm font-bold text-gray-900 leading-snug">{{
              row.siswa?.name || '-'
            }}</span>
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-gray-500">
              <span
                class="flex items-center gap-1 font-medium bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded"
              >
                NIS: {{ row.siswa?.nis || '-' }}
              </span>
              <span
                class="flex items-center gap-1 font-medium bg-indigo-50/60 text-indigo-700 px-1.5 py-0.5 rounded"
              >
                Kelas: {{ row.siswa?.kelas_name || '-' }}
              </span>
            </div>
            <!-- Orang Tua Info -->
            <div
              class="flex items-center gap-2 mt-2 bg-slate-50 border border-slate-100/80 p-2 rounded-xl text-xs"
            >
              <div class="flex flex-col flex-1">
                <span class="text-[10px] text-gray-400 uppercase tracking-wider font-bold"
                  >Wali/Orang Tua</span
                >
                <span class="text-gray-700 font-semibold mt-0.5">{{
                  row.siswa?.parent_name || '-'
                }}</span>
              </div>
              <div v-if="row.siswa?.parent_telegram" class="text-right flex flex-col items-end">
                <span class="text-[10px] text-gray-400 uppercase tracking-wider font-bold"
                  >Telegram</span
                >
                <span class="text-indigo-600 font-semibold mt-0.5">{{
                  row.siswa?.parent_telegram
                }}</span>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- Kolom Tunggakan -->
      <template #cell-tunggakan="{ row }">
        <div class="flex flex-col py-4">
          <span class="text-sm font-semibold text-gray-800 mb-1 leading-snug">
            Menunggak {{ row.total_tunggakan }} Bulan
          </span>
          <div class="flex flex-wrap gap-1 mt-1">
            <span
              v-for="t in row.tagihan"
              :key="t.id"
              class="inline-block px-2 py-0.5 bg-red-50 text-red-600 text-[10px] font-medium rounded border border-red-100"
            >
              {{ t.billing_month }} {{ t.billing_year }}
            </span>
          </div>
        </div>
      </template>

      <!-- Kolom Amount -->
      <template #cell-amount="{ row }">
        <div class="flex flex-col py-4">
          <span class="text-sm font-bold text-red-600 leading-snug">{{
            formatRupiah(row.total_nominal)
          }}</span>
          <span class="text-[10px] text-gray-400 mt-1">Total Tagihan</span>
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

    <!-- Notification Modal -->
    <Notification
      :show-notification="showNotification"
      :notification-type="notificationType"
      :notification-message-html="notificationMessage"
      @close="hideNotification"
    />
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}
</style>
