<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { mataPelajaranService } from '@/service/sekolah/mata_pelajaran';
import { onMounted, ref } from 'vue';

// Modal Page
// import MataPelajaranFormModal from './components/MataPelajaranFormModal.vue';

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
    key: 'info_pegawai',
    label: 'Info Pegawai',
    headerClass: 'text-center w-[30%] pl-4',
    cellClass: 'text-center',
  },

  {
    key: 'waktu_masuk',
    label: 'Waktu Masuk',
    headerClass: 'text-center w-[10%] pl-4',
    cellClass: 'text-center pl-4',
  },
  {
    key: 'waktu_keluar',
    label: 'Waktu Keluar',
    headerClass: 'text-center w-[10%] pl-4',
    cellClass: 'text-center pl-4',
  },
  {
    key: 'tanggal_absensi',
    label: 'Tanggal Absensi',
    headerClass: 'text-center w-[15%] pl-4',
    cellClass: 'text-center pl-4',
  },
  {
    key: 'durasi_kerja',
    label: 'Durasi Kerja',
    headerClass: 'text-center w-[15%] pl-4',
    cellClass: 'text-center pl-4',
  },
  {
    key: 'ip',
    label: 'IP Address',
    headerClass: 'text-center w-[10%] pl-4',
    cellClass: 'text-center pl-4',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
  },
];

interface MataPelajaran {
  id: number;
  name: string;
}

const dataMataPelajaran = ref<MataPelajaran[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedMataPelajaran = ref<MataPelajaran | null>(null);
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
    const response = await mataPelajaranService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
    );

    dataMataPelajaran.value = response.data.list;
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
  selectedMataPelajaran.value = null;
  showFormModal.value = true;
};

const handleEdit = (row: any) => {
  formMode.value = 'edit';
  selectedMataPelajaran.value = { ...row };
  showFormModal.value = true;
};

const handleDelete = (row: any) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus mata pelajaran <strong>${row.name}</strong>?`,
    async () => {
      try {
        await mataPelajaranService.delete(row.id.toString());
        displayNotification('Mata pelajaran berhasil dihapus', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal menghapus mata pelajaran', 'error');
        console.error('Error saat menghapus mata pelajaran:', error);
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
    <div class="mb-6 flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold font-black text-[#0f2155]">Riwayat Absensi Pegawai</h1>
        <p class="text-xs text-gray-400 font-bold uppercase tracking-[0.2em] mt-1">
          Manajemen Data Riwayat Absensi Pegawai
        </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataMataPelajaran"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari pegawai by nama, nip..."
      :show-search="false"
      add-label="Input Absensi Pegawai"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
    >
      <template #filters>
        <div class="base-table-search group">
          <input
            type="date"
            v-model="FilterDate"
            @change="onFilter"
            placeholder="Tanggal"
            class="base-table-search-input"
          />
        </div>
      </template>
      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleEdit(row)" title="Edit Mata Pelajaran"
            ><EditIcon></EditIcon
          ></LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus Mata Pelajaran"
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
    <MataPelajaranFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedMataPelajaran"
      :loading="isSubmitting"
      @close="
        showFormModal = false;
        fetchData();
        selectedMataPelajaran = null;
      "
    />
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Playfair Display', serif;
}

.base-table-search {
  position: relative;
  width: 100%;
  max-width: 320px;
}

.base-table-search-input {
  width: 100%;
  padding: 0.6rem 0.875rem 0.6rem 2.5rem;
  font-size: 0.875rem;
  color: #1f2937;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  outline: none;
  transition: all 0.2s;
}

.base-table-search-input::placeholder {
  color: #9ca3af;
}

.base-table-search-input:hover {
  border-color: #d1d5db;
}

.base-table-search-input:focus {
  border-color: #0f2155; /* seulanga-navy */
  box-shadow: 0 0 0 3px rgba(15, 33, 85, 0.08); /* rgba of seulanga.navy */
}
</style>
