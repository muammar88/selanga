<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { hariLiburService } from '@/service/sekolah/hari_libur';
import { onMounted, ref } from 'vue';

import dayjs from 'dayjs';
import 'dayjs/locale/id';

dayjs.locale('id');

// Modal Page
import HariLiburFormModal from './components/HariLiburFormModal.vue';

// Table
import BaseTable from '@/components/Table/BaseTable.vue';
// Modal
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
// Button
import DangerButton from '@/components/Button/DangerButton.vue';
import LightButton from '@/components/Button/LightButton.vue';
import DeleteIcon from '@/components/Icons/DeleteIcon.vue';
import EditIcon from '@/components/Icons/EditIcon.vue';

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const { showConfirmDialog, confirmTitle, confirmMessage, displayConfirmation, confirm, cancel } =
  useConfirmation();

// Definisi Kolom Tabel & Interface
const tableColumns = [
  {
    key: 'holiday',
    label: 'Tanggal Hari Libur',
    headerClass: 'text-left w-[25%] pl-6',
    cellClass: 'text-left pl-6',
  },
  {
    key: 'desc',
    label: 'Deskripsi / Keterangan',
    headerClass: 'text-left w-[35%]',
    cellClass: 'text-left',
  },
  {
    key: 'updated_at',
    label: 'Terakhir Diperbarui',
    headerClass: 'text-left w-[25%]',
    cellClass: 'text-left',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[15%]',
    cellClass: 'text-center',
  },
];

const dataHariLibur = ref([]);
const isLoading = ref(false);

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedData = ref(null);
const isSubmitting = ref(false);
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
    const response = await hariLiburService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
    );
    dataHariLibur.value = response.data.list;
    totalRow.value = response.data.total;
  } catch (error) {
    console.error('Gagal mengambil data:', error);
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

const handleAdd = () => {
  formMode.value = 'add';
  selectedData.value = null;
  showFormModal.value = true;
};

const handleEdit = (row: any) => {
  formMode.value = 'edit';
  selectedData.value = { ...row };
  showFormModal.value = true;
};

const handleDelete = (row: any) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus data libur: <strong>${row.desc}</strong>?`,
    async () => {
      try {
        await hariLiburService.delete(row.id);
        displayNotification('Hari Libur berhasil dihapus', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal menghapus data', 'error');
      }
    },
  );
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
          class="text-3xl font-black text-[#0f2155] dark:text-white mb-2 uppercase tracking-tight font-semibold"
        >
          Daftar Hari Libur
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Manajemen Tanggal Libur Non-Reguler / Tahunan
        </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataHariLibur"
      :loading="isLoading"
      :pagination="paginationProps"
      :show-add="true"
      add-label="Tambah Hari Libur"
      :show-search="true"
      :show-numbering="true"
      :show-actions="false"
      search-placeholder="Cari deskripsi libur..."
      @add="handleAdd"
      @search="fetchData"
      @page-change="pageNow"
    >
      <!-- Kolom Tanggal -->
      <template #cell-holiday="{ row }">
        <div class="flex items-center gap-3 py-1 text-center">
          <div class="flex-shrink-0">
            <div
              class="agenda-tgl text-center min-w-full md:min-w-[52px] bg-seulanga-navy text-white rounded-lg md:rounded-[10px] p-[8px_12px] md:p-[10px_8px] shrink-0 h-fit flex md:flex-col items-center md:justify-start gap-2 md:gap-0"
            >
              <div class="angka font-satoshi text-lg md:text-[26px] font-bold leading-none">
                {{ row.holiday ? row.holiday.split('-')[2] : '?' }}
              </div>
              <div class="bln text-[11px] uppercase tracking-[.5px] opacity-80">
                {{ row.holiday ? dayjs(row.holiday).format('MMM') : '-' }}
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- Kolom Deskripsi -->
      <template #cell-desc="{ row }">
        <div class="flex flex-col py-2">
          <span
            class="text-sm text-gray-700 font-medium whitespace-normal line-clamp-2 leading-relaxed"
          >
            {{ row.desc || '-' }}
          </span>
        </div>
      </template>

      <!-- Kolom Update at -->
      <template #cell-updated_at="{ row }">
        <span class="text-xs" :class="row.id ? 'text-gray-500' : 'text-gray-300 font-mono'">{{
          row.updated_at || '-'
        }}</span>
      </template>

      <!-- Kolom Aksi -->
      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleEdit(row)" title="Edit Hari Libur">
            <EditIcon></EditIcon>
          </LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus Hari Libur">
            <DeleteIcon />
          </DangerButton>
        </div>
      </template>
    </BaseTable>

    <!-- Notification Modal -->
    <Notification
      :show-notification="showNotification"
      :notification-type="notificationType"
      :notification-message-html="notificationMessage"
      @close="hideNotification"
    />

    <!-- Confirmation Modal -->
    <Confirmation
      :show-confirm-dialog="showConfirmDialog"
      :confirm-title="confirmTitle"
      :confirm-message="confirmMessage"
    >
      <button
        @click="cancel"
        class="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none font-bold"
      >
        BATAL
      </button>
      <button
        @click="confirm"
        class="rounded-md bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 focus:outline-none shadow-[0_0_15px_rgba(225,29,72,0.5)] font-bold"
      >
        HAPUS
      </button>
    </Confirmation>

    <!-- Form Modal Add/Edit -->
    <HariLiburFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedData"
      :loading="isSubmitting"
      @close="
        showFormModal = false;
        fetchData();
        selectedData = null;
      "
    />
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}
</style>
