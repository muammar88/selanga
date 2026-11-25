<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { onMounted, ref } from 'vue';

// Modal Page
import StrukturOrganisasiFormModal from '@/modules/Sekolah/StrukturOrganisasi/components/StrukturOrganisasiFormModal.vue';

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
import { strukturOrganisasiService } from '@/service/sekolah/struktur_organisasi';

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
    key: 'sort_order',
    label: 'Urutan',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center font-bold',
  },
  {
    key: 'title',
    label: 'Jabatan',
    headerClass: 'text-left w-[30%]',
    cellClass: 'text-left font-medium',
  },
  {
    key: 'pegawai',
    label: 'Nama Pegawai',
    headerClass: 'text-left w-[25%]',
    cellClass: 'text-left text-sm',
  },
  {
    key: 'parent',
    label: 'Atasan',
    headerClass: 'text-left w-[20%]',
    cellClass: 'text-left text-sm',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[15%]',
    cellClass: 'text-center',
  },
];

interface StrukturOrganisasi {
  id: number;
  title: string;
  pegawai_id: number | null;
  parent_id: number | null;
  sort_order: number;
  pegawai?: {
    id: number;
    name: string;
    photo?: string | null;
  };
  parent?: {
    id: number;
    title: string;
  };
}

const dataStruktur = ref<StrukturOrganisasi[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedStruktur = ref<StrukturOrganisasi | null>(null);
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
    const response = await strukturOrganisasiService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
    );
    dataStruktur.value = response.data.list;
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
  selectedStruktur.value = null;
  showFormModal.value = true;
};

const handleEdit = (row: any) => {
  formMode.value = 'edit';
  selectedStruktur.value = { ...row };
  showFormModal.value = true;
};

const handleDelete = (row: any) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus data struktur organisasi <strong>${row.title}</strong>?`,
    async () => {
      try {
        await strukturOrganisasiService.delete(row.id);
        displayNotification('Data struktur organisasi berhasil dihapus', 'success');
        fetchData();
      } catch (error: any) {
        const errMessage =
          error.response?.data?.message || 'Gagal menghapus data struktur organisasi';
        displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
        console.error('Error saat menghapus struktur organisasi:', error);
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
          Struktur Organisasi
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Manajemen Data Struktur Organisasi Sekolah
        </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataStruktur"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari struktur organisasi..."
      add-label="Tambah Jabatan"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
    >
      <template #cell-sort_order="{ row }">
        <span class="text-sm text-gray-800">{{ row.sort_order }}</span>
      </template>

      <template #cell-title="{ row }">
        <span class="text-sm text-gray-800 font-medium">{{ row.title }}</span>
      </template>

      <template #cell-pegawai="{ row }">
        <div class="flex items-center gap-3">
          <PegawaiAvatar :name="row.pegawai?.name" :photo="row.pegawai?.photo" :size="36" />
          <span class="text-sm text-gray-600">{{ row.pegawai?.name || '-' }}</span>
        </div>
      </template>

      <template #cell-parent="{ row }">
        <span
          class="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded font-medium border border-gray-200 block w-fit"
          v-if="row.parent"
        >
          {{ row.parent.title }}
        </span>
        <span v-else class="text-xs text-gray-400">-</span>
      </template>

      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleEdit(row)" title="Edit Jabatan">
            <EditIcon></EditIcon>
          </LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus Jabatan">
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
    <StrukturOrganisasiFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedStruktur"
      :loading="isSubmitting"
      @close="
        showFormModal = false;
        selectedStruktur = null;
      "
      @success="fetchData"
    />
  </div>
</template>
