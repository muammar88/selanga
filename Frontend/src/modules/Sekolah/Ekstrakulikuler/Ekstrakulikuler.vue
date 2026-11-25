<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { onMounted, ref } from 'vue';

// Modal Page
import EkstrakulikulerFormModal from '@/modules/Sekolah/Ekstrakulikuler/components/EkstrakulikulerFormModal.vue';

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
import { ekstrakulikulerService } from '@/service/sekolah/ekstrakulikuler';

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
    key: 'name',
    label: 'Nama Ekstrakurikuler',
    headerClass: 'text-left w-[25%]',
    cellClass: 'text-left font-medium',
  },
  {
    key: 'description',
    label: 'Deskripsi',
    headerClass: 'text-left w-[30%]',
    cellClass: 'text-left text-sm text-gray-500',
  },
  {
    key: 'schedule',
    label: 'Jadwal',
    headerClass: 'text-left w-[15%]',
    cellClass: 'text-left text-sm',
  },
  {
    key: 'coach',
    label: 'Pembina / Pelatih',
    headerClass: 'text-left w-[15%]',
    cellClass: 'text-left text-sm',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[15%]',
    cellClass: 'text-center',
  },
];

interface Ekstrakulikuler {
  id: number;
  name: string;
  description: string | null;
  schedule: string | null;
  coach: string | null;
  image: string | null;
}

const dataEkstrakulikuler = ref<Ekstrakulikuler[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedEkstrakulikuler = ref<Ekstrakulikuler | null>(null);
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
    const response = await ekstrakulikulerService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
    );
    dataEkstrakulikuler.value = response.data.list;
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
  selectedEkstrakulikuler.value = null;
  showFormModal.value = true;
};

const handleEdit = (row: any) => {
  formMode.value = 'edit';
  selectedEkstrakulikuler.value = { ...row };
  showFormModal.value = true;
};

const handleDelete = (row: any) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus ekstrakurikuler <strong>${row.name}</strong>?`,
    async () => {
      try {
        await ekstrakulikulerService.delete(row.id);
        displayNotification('Ekstrakurikuler berhasil dihapus', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal menghapus ekstrakurikuler', 'error');
        console.error('Error saat menghapus ekstrakurikuler:', error);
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
        <h1 class="text-3xl font-black school-theme-accent dark:text-white mb-2 uppercase tracking-tight font-semibold">
          Ekstrakurikuler
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Manajemen Data Ekstrakurikuler
        </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataEkstrakulikuler"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari ekstrakurikuler..."
      add-label="Tambah Ekstrakurikuler"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
    >
      <template #cell-name="{ row }">
        <span class="text-sm text-gray-800 font-medium">{{ row.name }}</span>
      </template>

      <template #cell-description="{ row }">
        <span class="text-sm text-gray-500 line-clamp-2">{{ row.description || '-' }}</span>
      </template>

      <template #cell-schedule="{ row }">
        <span class="text-sm text-gray-800">{{ row.schedule || '-' }}</span>
      </template>

      <template #cell-coach="{ row }">
        <span class="text-sm text-gray-800">{{ row.coach || '-' }}</span>
      </template>

      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleEdit(row)" title="Edit Ekstrakurikuler">
            <EditIcon></EditIcon>
          </LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus Ekstrakurikuler">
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
    <EkstrakulikulerFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedEkstrakulikuler"
      :loading="isSubmitting"
      @close="showFormModal = false; selectedEkstrakulikuler = null;"
      @success="fetchData"
    />
  </div>
</template>
