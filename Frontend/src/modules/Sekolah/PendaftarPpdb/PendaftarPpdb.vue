<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { pendaftarPpdbService } from '@/service/sekolah/pendaftar_ppdb';
import { onMounted, ref } from 'vue';

// Modal Page
import PendaftarPpdbFormModal from './components/PendaftarPpdbFormModal.vue';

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

const tableColumns = [
  {
    key: 'name',
    label: 'Nama Pendaftar',
    headerClass: 'text-center w-[25%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'info_ppdb',
    label: 'Info PPDB',
    headerClass: 'text-center w-[25%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'tahun_ajaran',
    label: 'Tahun Ajaran',
    headerClass: 'text-center w-[20%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'status_lulus',
    label: 'Status Lulus',
    headerClass: 'text-center w-[5%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'updated_at',
    label: 'Tanggal Diperbarui',
    headerClass: 'text-center w-[15%] pl-4',
    cellClass: 'text-center pl-4',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
  },
];

interface Sekolah {
  id: number;
  name: string;
}

interface TahunAjaran {
  id: number;
  name: string;
}

interface Ppdb {
  id: number;
  name: string;
  tahun_ajaran: string;
  active: boolean;
  description?: string;
  start_date: string;
  end_date: string;
  updated_at: string;
  sekolah: Sekolah;
  tahunAjaran: TahunAjaran;
}

const data = ref<Ppdb[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selected = ref<Ppdb | null>(null);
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
    const response = await pendaftarPpdbService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
    );

    data.value = response.data.list;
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
  selected.value = null;
  showFormModal.value = true;
};

const handleEdit = (row: any) => {
  formMode.value = 'edit';
  selected.value = { ...row };
  showFormModal.value = true;
};

const handleDelete = (row: any) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus data ppdb <strong>${row.name}</strong>?`,
    async () => {
      try {
        await pendaftarPpdbService.delete(row.id.toString());
        displayNotification('Data ppdb berhasil dihapus', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal menghapus data ppdb', 'error');
        console.error('Error saat menghapus data ppdb:', error);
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
        <h1 class="text-3xl font-bold font-black text-[#0f2155]">Daftar Pendaftar PPDB</h1>
        <p class="text-xs text-gray-400 font-bold uppercase tracking-[0.2em] mt-1">
          Manajemen Data Pendaftar PPDB
        </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="data"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari Pendaftar PPDB by Nama..."
      add-label="Tambah Pendaftar PPDB Baru"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
    >
      <!-- Nama pendaftar -->
      <template #cell-name="{ row }">
        <div class="text-center">
          <div class="font-semibold">
            {{ row.name || '-' }}
          </div>
          <div class="text-xs text-gray-500 mt-1">NEM: {{ row.nem || '-' }}</div>
        </div>
      </template>

      <!-- Info PPDB -->
      <template #cell-info_ppdb="{ row }">
        <div v-if="row.ppdb" class="text-center">
          <div class="font-semibold">
            {{ row.ppdb.name }}
          </div>
          <div class="text-xs text-gray-500 mb-2">
            {{ row.ppdb.start_date }} - {{ row.ppdb.end_date }}
          </div>
          <span
            :class="[
              'px-2 py-1 rounded-full text-xs font-medium',
              row.ppdb.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800',
            ]"
          >
            {{ row.ppdb.active ? 'Aktif' : 'Tidak Aktif' }}
          </span>
        </div>
        <span v-else>-</span>
      </template>

      <!-- Tahun Ajaran -->
      <template #cell-tahun_ajaran="{ row }">
        <span>
          {{ row.ppdb?.tahunAjaran?.name || '-' }}
        </span>
      </template>

      <!-- Action -->
      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleEdit(row)" title="Edit Data Pendaftar PPDB"
            ><EditIcon></EditIcon
          ></LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus Data Pendaftar PPDB"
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
    <PendaftarPpdbFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selected"
      :loading="isSubmitting"
      @close="
        showFormModal = false;
        fetchData();
        selected = null;
      "
    />
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Playfair Display', serif;
}
</style>
