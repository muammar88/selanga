<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { onMounted, ref } from 'vue';

// Modal Page
import DaftarKelasFormModal from '@/modules/Sekolah/DaftarKelas/components/DaftarKelasFormModal.vue';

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
import { daftarKelasService } from '@/service/sekolah/daftar_kelas';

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
    key: 'level',
    label: 'Level',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
  },
  {
    key: 'name',
    label: 'Nama Kelas',
    headerClass: 'text-center w-[30%]',
    cellClass: 'text-center',
  },
  {
    key: 'stream_name',
    label: 'Jurusan',
    headerClass: 'text-center w-[30%]',
    cellClass: 'text-center',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[20%]',
    cellClass: 'text-center',
  },
];

interface Kelas {
  id: number;
  stream_id: number;
  level: number;
  name: string;
  stream?: {
    name: string;
  };
}

const dataKelas = ref<Kelas[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedKelas = ref<Kelas | null>(null);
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
    const response = await daftarKelasService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
    );
    dataKelas.value = response.data.list;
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
  selectedKelas.value = null;
  showFormModal.value = true;
};

const handleEdit = (row: any) => {
  formMode.value = 'edit';
  selectedKelas.value = { ...row };
  showFormModal.value = true;
};

const handleDelete = (row: any) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus kelas <strong>${row.name}</strong>?`,
    async () => {
      try {
        await daftarKelasService.delete(row.id);
        displayNotification('Kelas berhasil dihapus', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal menghapus kelas', 'error');
        console.error('Error saat menghapus kelas:', error);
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
          Daftar Kelas
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Manajemen Data Kelas
        </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataKelas"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari data kelas..."
      add-label="Tambah Kelas"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
    >
      <!-- Kolom Level -->
      <template #cell-level="{ row }">
        <span class="text-sm text-gray-800 font-semibold">{{ row.level }}</span>
      </template>

      <!-- Kolom Nama -->
      <template #cell-name="{ row }">
        <span class="text-sm text-gray-800 font-medium">{{ row.name }}</span>
      </template>

      <!-- Kolom Jurusan -->
      <template #cell-stream_name="{ row }">
        <span
          class="text-xs px-2 py-1 bg-blue-50 text-blue-600 rounded-full font-semibold border border-blue-100"
        >
          {{ row.stream?.name || '-' }}
        </span>
      </template>

      <!-- Kolom Action -->
      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleEdit(row)" title="Edit Kelas"
            ><EditIcon></EditIcon
          ></LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus Kelas"><DeleteIcon /></DangerButton>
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
    <DaftarKelasFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedKelas"
      :loading="isSubmitting"
      @close="
        showFormModal = false;
        fetchData();
        selectedKelas = null;
      "
    />
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}
</style>
