<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { pendaftarPpdbService } from '@/service/sekolah/pendaftar_ppdb';
import { ppdbService } from '@/service/sekolah/ppdb';
import { onMounted, ref, watch } from 'vue';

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
import ForwardIcon from '@/components/Icons/ForwardIcon.vue';

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const {
  showConfirmDialog,
  confirmTitle,
  confirmMessage,
  confirmLabel,
  confirmVariant,
  displayConfirmation,
  confirm,
  cancel,
} = useConfirmation();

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
const selectedPpdbId = ref<string>('');
const ppdbList = ref<any[]>([]);

const fetchPpdbList = async () => {
  try {
    const response = await ppdbService.getAll('', 100, 1);
    ppdbList.value = response.data.list;
  } catch (error) {
    console.error('Gagal mengambil daftar PPDB:', error);
  }
};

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
      {
        ppdb_id: selectedPpdbId.value ? parseInt(selectedPpdbId.value) : undefined,
      },
    );

    data.value = response.data.list;
    totalRow.value = response.data.total;
  } catch (error) {
    console.error('Gagal mengambil data:', error);
  } finally {
    isLoading.value = false;
  }
};

watch(selectedPpdbId, () => {
  currentPage.value = 1;
  fetchData();
});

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

const handleAccept = (row: any) => {
  displayConfirmation(
    'Konfirmasi Lulus',
    `Apakah Anda yakin ingin meluluskan <strong>${row.name}</strong>?`,
    async () => {
      try {
        await pendaftarPpdbService.accept(row.id.toString());
        displayNotification('Pendaftar berhasil diluluskan', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal meluluskan pendaftar', 'error');
        console.error('Error saat meluluskan pendaftar:', error);
      }
    },
    'Luluskan',
    'primary',
  );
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
    'Hapus',
    'danger',
  );
};

onMounted(() => {
  fetchPpdbList();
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
          Daftar Pendaftar PPDB
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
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
      :show-actions="true"
      :show-add="true"
      :show-edit="false"
      :show-delete="false"
    >
      <template #filters>
        <div class="flex items-center gap-2">
          <select
            v-model="selectedPpdbId"
            class="pl-9 pr-8 py-3.5 text-xs font-semibold uppercase tracking-wider bg-white border border-gray-200 rounded-xl outline-none focus:border-seulanga-navy focus:ring-4 focus:ring-seulanga-navy/5 transition-all min-w-[180px] appearance-none cursor-pointer hover:border-gray-300"
          >
            <option value="">Semua Sesi PPDB</option>
            <option v-for="ppdb in ppdbList" :key="ppdb.id" :value="ppdb.id">
              {{ ppdb.name }}
            </option>
          </select>
        </div>
      </template>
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
      <template #row-actions="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleAccept(row)" title="Luluskan Pendaftar PPDB">
            <ForwardIcon class="w-4 h-4 text-emerald-500"></ForwardIcon>
          </LightButton>
          <LightButton @click="handleEdit(row)" title="Edit Data Pendaftar PPDB">
            <EditIcon class="w-4 h-4 text-amber-500"></EditIcon>
          </LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus Data Pendaftar PPDB">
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
        :class="[
          'rounded-md px-4 py-2 text-sm font-medium text-white focus:outline-none transition-colors shadow-sm',
          confirmVariant === 'danger'
            ? 'bg-red-600 hover:bg-red-700 shadow-red-100'
            : 'bg-blue-600 hover:bg-blue-700 shadow-blue-100',
        ]"
      >
        {{ confirmLabel }}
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
  font-family: 'Satoshi', sans-serif;
}
</style>
