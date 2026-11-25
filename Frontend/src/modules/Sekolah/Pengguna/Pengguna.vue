<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { onMounted, ref } from 'vue';

// Modal Page
import PenggunaFormModal from '@/modules/Sekolah/Pengguna/components/PenggunaFormModal.vue';

// Table
import BaseTable from '@/components/Table/BaseTable.vue';
// Modal
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
// Button
import DangerButton from '@/components/Button/DangerButton.vue';
import LightButton from '@/components/Button/LightButton.vue';
import PegawaiAvatar from '@/components/Pegawai/PegawaiAvatar.vue';
// Icon
import DeleteIcon from '@/components/Icons/DeleteIcon.vue';
import EditIcon from '@/components/Icons/EditIcon.vue';
import { penggunaService } from '@/service/sekolah/pengguna';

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
    key: 'pegawai_name',
    label: 'Nama Pegawai',
    headerClass: 'text-left w-[25%] pl-4',
    cellClass: 'text-left pl-4',
  },
  {
    key: 'pegawai_nip',
    label: 'NIP',
    headerClass: 'text-left w-[15%]',
    cellClass: 'text-left',
  },
  {
    key: 'grup_info',
    label: 'Grup Akses',
    headerClass: 'text-left w-[30%] pl-4',
    cellClass: 'text-left pl-4',
  },
  {
    key: 'updated_at',
    label: 'Tanggal Diperbarui',
    headerClass: 'text-center w-[20%] pl-4',
    cellClass: 'text-center pl-4',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
  },
];

interface Pengguna {
  id: number;
  pegawai_id: number;
  group_id: number;
  pegawai?: {
    id: number;
    name: string;
    nip: string | null;
    photo?: string | null;
  };
  groupSekolah?: { id: number; name: string };
  access?: any;
  updated_at?: string;
}

const dataPengguna = ref<Pengguna[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedPengguna = ref<Pengguna | null>(null);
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
    const response = await penggunaService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
    );
    dataPengguna.value = response.data.list;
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
  selectedPengguna.value = null;
  showFormModal.value = true;
};

const handleEdit = (row: any) => {
  formMode.value = 'edit';
  selectedPengguna.value = { ...row };
  showFormModal.value = true;
};

const handleDelete = (row: any) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus akses pengguna <strong>${row.pegawai?.name || 'ini'}</strong>?`,
    async () => {
      try {
        await penggunaService.delete(row.id);
        displayNotification('Pengguna berhasil dihapus', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal menghapus pengguna', 'error');
        console.error('Error saat menghapus pengguna:', error);
      }
    },
  );
};

onMounted(async () => {
  await fetchData();
});
</script>

<template>
  <div class="px-8 py-6">
    <div class="mb-10 flex items-center justify-between">
      <div>
        <h1
          class="text-3xl font-black school-theme-accent dark:text-white mb-2 uppercase tracking-tight font-semibold"
        >
          Daftar Pengguna
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Manajemen Data Pengguna Sistem Inti
        </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataPengguna"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari pengguna..."
      add-label="Tambah Pengguna"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
    >
      <!-- Kolom Nama Pegawai -->
      <template #cell-pegawai_name="{ row }">
        <div class="flex items-center gap-3 py-2">
          <PegawaiAvatar :name="row.pegawai?.name" :photo="row.pegawai?.photo" :size="40" />
          <div class="flex flex-col flex-1 truncate">
            <span class="text-sm font-semibold text-gray-800">{{ row.pegawai?.name || '-' }}</span>
          </div>
        </div>
      </template>

      <!-- Kolom NIP -->
      <template #cell-pegawai_nip="{ row }">
        <div class="flex items-center py-2">
          <span class="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded">{{
            row.pegawai?.nip || '-'
          }}</span>
        </div>
      </template>

      <!-- Kolom Grup Akses -->
      <template #cell-grup_info="{ row }">
        <div class="flex items-center gap-4 py-2">
          <div class="flex flex-col flex-1 truncate">
            <span class="text-sm font-semibold text-gray-800">{{
              row.groupSekolah?.name || '-'
            }}</span>
          </div>
        </div>
      </template>

      <!-- Kolom Update at -->
      <template #cell-updated_at="{ row }">
        <div class="flex items-center justify-center gap-4 py-2">
          <div class="flex flex-col flex-1 truncate text-center">
            <span class="text-sm text-gray-800">{{ row.updated_at }}</span>
          </div>
        </div>
      </template>

      <!-- Kolom Action -->
      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleEdit(row)" title="Edit Pengguna"
            ><EditIcon></EditIcon
          ></LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus Pengguna"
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
    <PenggunaFormModal
      v-if="showFormModal"
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedPengguna"
      :loading="isSubmitting"
      @close="
        showFormModal = false;
        fetchData();
        selectedPengguna = null;
      "
    />
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}
</style>
