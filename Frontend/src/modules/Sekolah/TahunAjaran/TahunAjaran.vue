<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { tahunAjaranService } from '@/service/sekolah/tahun_ajaran';
import { onMounted, ref } from 'vue';

// Modal Page
import TahunAjaranFormModal from './components/TahunAjaranFormModal.vue';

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

const getUuid = () => localStorage.getItem('uuid') || '';

// Definisi Kolom Tabel & Interface
const tableColumns = [
  {
    key: 'name',
    label: 'Tahun Ajaran',
    headerClass: 'text-left w-[40%] pl-4',
    cellClass: 'text-left pl-4',
  },
  {
    key: 'start_date',
    label: 'Tanggal Mulai',
    headerClass: 'text-center w-[25%]',
    cellClass: 'text-center',
  },
  {
    key: 'end_date',
    label: 'Tanggal Akhir',
    headerClass: 'text-center w-[25%]',
    cellClass: 'text-center',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
  },
];

interface TahunAjaran {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
}

const dataTahunAjaran = ref<TahunAjaran[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedTahunAjaran = ref<TahunAjaran | null>(null);
const isSubmitting = ref(false);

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
    const response = await tahunAjaranService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
    );

    dataTahunAjaran.value = response.data.list;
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

// Aksi tabel
const handleAdd = () => {
  formMode.value = 'add';
  selectedTahunAjaran.value = null;
  showFormModal.value = true;
};

const handleEdit = (row: any) => {
  formMode.value = 'edit';
  selectedTahunAjaran.value = { ...row };
  showFormModal.value = true;
};

const handleDelete = (row: any) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus tahun ajaran <strong>${row.name}</strong>?`,
    async () => {
      try {
        await tahunAjaranService.delete(row.id.toString());
        displayNotification('Tahun ajaran berhasil dihapus', 'success');
        fetchData();
      } catch (error: any) {
        let errorMessage = 'Gagal menghapus tahun ajaran';
        if (error.response?.data?.message) {
          errorMessage = error.response.data.message;
        }
        displayNotification(errorMessage, 'error');
        console.error('Error saat menghapus tahun ajaran:', error);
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
          Daftar Tahun Ajaran
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Manajemen Data Tahun Ajaran
        </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataTahunAjaran"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari tahun ajaran..."
      add-label="Tambah Tahun Ajaran"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
    >
      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleEdit(row)" title="Edit Tahun Ajaran"
            ><EditIcon></EditIcon
          ></LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus Tahun Ajaran"
            ><DeleteIcon
          /></DangerButton>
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
        class="rounded-md bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 focus:outline-none shadow-[0_0_15px_rgba(225,29,72,0.5)]"
      >
        Hapus
      </button>
    </Confirmation>

    <!-- Form Modal Add/Edit -->
    <TahunAjaranFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedTahunAjaran"
      :loading="isSubmitting"
      @close="
        showFormModal = false;
        fetchData();
        selectedTahunAjaran = null;
      "
    />
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}
</style>
