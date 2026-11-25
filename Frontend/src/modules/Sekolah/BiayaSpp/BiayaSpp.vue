<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { biayaSppService } from '@/service/sekolah/biaya_sekolah';
import { onMounted, ref } from 'vue';

// Modal Page
import SppFeeFormModal from './components/BiayaSppFormModal.vue';

// Table
import BaseTable from '@/components/Table/BaseTable.vue';
// Modal
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
// Button
import DangerButton from '@/components/Button/DangerButton.vue';
import LightButton from '@/components/Button/LightButton.vue';
// Icon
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
    key: 'level_info',
    label: 'Tingkat Kelas',
    headerClass: 'text-center w-[30%] pl-4',
    cellClass: 'text-center pl-4 font-bold text-gray-800 text-lg',
  },
  {
    key: 'amount_info',
    label: 'Nominal Biaya',
    headerClass: 'text-center w-[40%]',
    cellClass: 'text-center',
  },

  {
    key: 'updated_at',
    label: 'Terakhir Diperbarui',
    headerClass: 'text-center w-[20%]',
    cellClass: 'text-center',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
  },
];

interface SppFee {
  id: number;
  level: number;
  amount: number;
  active: boolean;
  updated_at: string;
}

const dataSpp = ref<SppFee[]>([]);
const isLoading = ref(false);

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedSpp = ref<SppFee | null>(null);
const isSubmitting = ref(false);

// Inisialisasi Composable Pagination
const { currentPage, totalPages, pages, totalRow, pageNow, perPage } = usePagination(
  () => fetchData(),
  { perPage: 10, totalRow: 0 },
);

const fetchData = async () => {
  isLoading.value = true;
  try {
    const response = await biayaSppService.getAll(perPage.value, currentPage.value);
    dataSpp.value = response.data.list;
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

// Helper Function
const formatRupiah = (angka: number) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(angka);
};

// Aksi tabel
const handleAdd = () => {
  formMode.value = 'add';
  selectedSpp.value = null;
  showFormModal.value = true;
};

const handleEdit = (row: any) => {
  formMode.value = 'edit';
  selectedSpp.value = { ...row };
  showFormModal.value = true;
};

const handleDelete = (row: any) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus Tagihan SPP untuk Level <strong>${row.level}</strong> sejumlah <strong>${formatRupiah(row.amount)}</strong>?`,
    async () => {
      try {
        await biayaSppService.delete(row.id);
        displayNotification('SPP Fee berhasil dihapus', 'success');
        fetchData();
      } catch (error: any) {
        let msg = 'Gagal menghapus SPP Fee';
        if (error.response?.data?.message) {
          msg = error.response.data.message;
        }
        displayNotification(typeof msg === 'string' ? msg : msg[0] || 'Error', 'error');
        console.error('Error saat menghapus spp fee:', error);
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
          class="text-3xl font-black school-theme-accent dark:text-white mb-2 uppercase tracking-tight font-semibold"
        >
          Biaya SPP
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Manajemen Data Nominal Biaya SPP per Kelas
        </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataSpp"
      :loading="isLoading"
      :pagination="paginationProps"
      add-label="Tambah SPP Baru"
      @add="handleAdd"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
      :showSearch="false"
    >
      <!-- Kolom Level -->
      <template #cell-level_info="{ row }">
        <div class="py-2 font-medium text-sm">Tingkat {{ row.level }}</div>
      </template>

      <!-- Kolom Nominal -->
      <template #cell-amount_info="{ row }">
        <div class="flex items-center justify-center gap-2 py-2 font-medium text-sm">
          {{ formatRupiah(row.amount) }}
        </div>
      </template>

      <!-- Kolom Update at -->
      <template #cell-updated_at="{ row }">
        <div class="flex flex-col text-center justify-center py-2">
          <span class="font-medium text-sm text-gray-600">{{ row.updated_at }}</span>
        </div>
      </template>

      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleEdit(row)" title="Edit SPP"><EditIcon></EditIcon></LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus SPP"><DeleteIcon /></DangerButton>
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
        class="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none"
      >
        Batal
      </button>
      <button
        @click="confirm"
        class="rounded-md bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 focus:outline-none shadow-[0_0_15px_rgba(225,29,72,0.5)] transition-all"
      >
        Hapus
      </button>
    </Confirmation>

    <!-- Form Modal Add/Edit -->
    <SppFeeFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedSpp"
      :loading="isSubmitting"
      @close="
        showFormModal = false;
        fetchData();
        selectedSpp = null;
      "
    />
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}
</style>
