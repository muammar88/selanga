<script setup lang="ts">
import { IconBrandWhatsapp } from '@tabler/icons-vue';

import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { pegawaiService } from '@/service/sekolah/pegawai';
import { onMounted, ref } from 'vue';

// Modal Page
import PegawaiFormModal from './components/PegawaiFormModal.vue';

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
// import EditIcon from '@/components/Icons/EditIcon.vue';

const BASE_URL = import.meta.env.VITE_API_URL;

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
    key: 'pegawai_info',
    label: 'Nama Pegawai & NIP',
    headerClass: 'text-left w-[25%] pl-4',
    cellClass: 'text-left pl-4',
  },
  {
    key: 'jabatan_info',
    label: 'Jabatan & Status',
    headerClass: 'text-left w-[25%]',
    cellClass: 'text-left',
  },
  {
    key: 'akun_info',
    label: 'Informasi Akun',
    headerClass: 'text-left w-[20%]',
    cellClass: 'text-left',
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

interface JabatanSekolah {
  id: number;
  name: string;
}

interface Pegawai {
  id: number;
  uuid: string;
  name: string;
  username: string;
  nip?: string | null;
  gender: 'laki_laki' | 'perempuan';
  status_pegawai: 'pns' | 'pppk' | 'honorer' | 'kontrak';
  status_aktif: 'aktif' | 'nonaktif' | 'pensiun';
  jabatan: JabatanSekolah;
}

const dataPegawai = ref<Pegawai[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedPegawai = ref<Pegawai | null>(null);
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
    const response = await pegawaiService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
    );
    dataPegawai.value = response.data.list;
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

// Helper untuk Badge Status
const getStatusPegawaiClass = (status: string) => {
  switch (status) {
    case 'pns':
      return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'pppk':
      return 'bg-teal-100 text-teal-700 border-teal-200';
    case 'honorer':
      return 'bg-orange-100 text-orange-700 border-orange-200';
    case 'kontrak':
      return 'bg-purple-100 text-purple-700 border-purple-200';
    default:
      return 'bg-gray-100 text-gray-700 border-gray-200';
  }
};

const getStatusAktifClass = (status: string) => {
  switch (status) {
    case 'aktif':
      return 'bg-green-100 text-green-700 border-green-200';
    case 'nonaktif':
      return 'bg-rose-100 text-rose-700 border-rose-200';
    case 'pensiun':
      return 'bg-gray-100 text-gray-700 border-gray-200';
    default:
      return 'bg-gray-100 text-gray-700 border-gray-200';
  }
};

// Aksi tabel
const handleAdd = () => {
  formMode.value = 'add';
  selectedPegawai.value = null;
  showFormModal.value = true;
};

const handleEdit = (row: any) => {
  formMode.value = 'edit';
  selectedPegawai.value = { ...row };
  showFormModal.value = true;
};

const handleDelete = (row: any) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus pegawai <strong>${row.name}</strong>?`,
    async () => {
      try {
        await pegawaiService.delete(row.id);
        displayNotification('Pegawai berhasil dihapus', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal menghapus pegawai', 'error');
        console.error('Error saat menghapus pegawai:', error);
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
          Daftar Pegawai
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Manajemen Data Pegawai
        </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataPegawai"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari data pegawai..."
      add-label="Tambah Pegawai"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
    >
      <!-- Kolom Nama & NIP -->
      <template #cell-pegawai_info="{ row }">
        <div class="flex items-center gap-3">
          <!-- Avatar -->
          <div class="flex-shrink-0">
            <div
              class="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-900 flex items-center justify-center text-white font-semibold text-sm shadow-sm"
            >
              {{ row.name ? row.name.charAt(0).toUpperCase() : '?' }}
            </div>
          </div>

          <!-- Info -->
          <div class="flex items-center gap-4 py-2">
            <div class="flex flex-col flex-1 truncate">
              <span class="text-sm font-bold text-gray-800">{{ row.name }}</span>
              <span class="text-xs text-gray-500 mt-0.5 whitespace-nowrap"
                >NIP: {{ row.nip || '-' }} <span class="text-gray-300 mx-1">•</span>
                <span class="capitalize">{{ row.gender.replace('_', ' ') }}</span></span
              >
            </div>
          </div>
        </div>
      </template>

      <!-- Kolom Jabatan & Status -->
      <template #cell-jabatan_info="{ row }">
        <div class="flex flex-col py-2 justify-center gap-1.5">
          <span class="text-sm font-semibold text-gray-700">{{ row.jabatan?.name || '-' }}</span>
          <div class="flex items-center gap-1.5 flex-wrap">
            <span
              :class="[
                'text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border leading-none',
                getStatusPegawaiClass(row.status_pegawai),
              ]"
              >{{ row.status_pegawai }}</span
            >
            <span
              :class="[
                'text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border leading-none',
                getStatusAktifClass(row.status_aktif),
              ]"
              >{{ row.status_aktif }}</span
            >
          </div>
        </div>
      </template>

      <!-- Kolom Akun -->
      <template #cell-akun_info="{ row }">
        <div class="flex items-center">
          <div
            class="flex items-center px-2 py-1 bg-gray-50 border border-gray-200 rounded text-xs gap-1.5"
          >
            <span class="text-gray-400">@</span>
            <span class="font-medium text-gray-700">{{ row.username }}</span>
          </div>
        </div>
      </template>

      <!-- Kolom Update at -->
      <template #cell-updated_at="{ row }">
        <div class="flex items-center gap-4 py-2">
          <div class="flex flex-col flex-1 truncate">
            <span class="text-sm text-gray-800">{{ row.updated_at }}</span>
          </div>
        </div>
      </template>

      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleEdit(row)" title="Kirim Pesan Telegram">
            <IconBrandWhatsapp title="Kirim pesan ke pegawai" />
          </LightButton>
          <LightButton @click="handleEdit(row)" title="Edit Pegawai"
            ><EditIcon></EditIcon
          ></LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus Pegawai"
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
    <PegawaiFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedPegawai"
      :loading="isSubmitting"
      @close="
        showFormModal = false;
        fetchData();
        selectedPegawai = null;
      "
    />
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}
</style>
