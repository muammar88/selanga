<script setup lang="ts">
import { IconChecks, IconBan, IconFileDownload, IconMessageQuestion } from '@tabler/icons-vue';

import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { ppdbService } from '@/service/sekolah/ppdb';
import { onMounted, ref } from 'vue';
import { API_URL } from '@/config/config';

// Modal Page
import DaftarPpdbFormModal from './components/DaftarPpdbFormModal.vue';
import DaftarPpdbAlurStatusModal from './components/DaftarPpdbAlurStatusModal.vue';
import DaftarPpdbSyaratUmumModal from './components/DaftarPpdbSyaratUmumModal.vue';
import DaftarPpdbSyaratPdfModal from './components/DaftarPpdbSyaratPdfModal.vue';
import DaftarPpdbPdfPreviewModal from './components/DaftarPpdbPdfPreviewModal.vue';
import DaftarPpdbFaqModal from './components/DaftarPpdbFaqModal.vue';

// Table
import BaseTable from '@/components/Table/BaseTable.vue';
// Modal
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
// Button
import BaseButton from '@/components/Button/BaseButton.vue';
import DangerButton from '@/components/Button/DangerButton.vue';
import LightButton from '@/components/Button/LightButton.vue';
// Icon
import DeleteIcon from '@/components/Icons/DeleteIcon.vue';
import EditIcon from '@/components/Icons/EditIcon.vue';
import IconDetail from '@/components/Icons/IconDetail.vue';
import ForwardIcon from '@/components/Icons/ForwardIcon.vue';
import IconUpload from '@/components/Icons/IconUpload.vue';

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

const confirmButtonsType = ref('delete');

const tableColumns = [
  {
    key: 'name',
    label: 'Nama PPDB',
    headerClass: 'text-center w-[20%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'tahun_ajaran',
    label: 'Tahun Ajaran',
    headerClass: 'text-center w-[20%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'status',
    label: 'Status',
    headerClass: 'text-center w-[10%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'start_date',
    label: 'Tanggal Mulai PPDB',
    headerClass: 'text-center w-[15%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'end_date',
    label: 'Tanggal Selesai PPDB',
    headerClass: 'text-center w-[15%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'updated_at',
    label: 'Tanggal Diperbarui',
    headerClass: 'text-center w-[15%] pl-4',
    cellClass: 'text-center pl-4',
  },
  {
    key: 'syarat_pdf',
    label: 'File Syarat',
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
  syarat_pdf?: string;
}

const data = ref<Ppdb[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selected = ref<Ppdb | null>(null);
const isSubmitting = ref(false);

const showAlurModal = ref(false);
const selectedPpdbId = ref<number | null>(null);

const showSyaratUmumModal = ref(false);
const selectedSyaratPpdbId = ref<number | null>(null);

const showPdfModal = ref(false);
const selectedPdfUrl = ref<string | null>(null);

const showPdfPreviewModal = ref(false);
const selectedPdfPreviewUrl = ref<string | null>(null);

const showFaqModal = ref(false);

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
    const response = await ppdbService.getAll(searchQuery.value, perPage.value, currentPage.value);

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

const handleStatusAlur = (row: any) => {
  selectedPpdbId.value = row.id;
  showAlurModal.value = true;
};

const handleSyaratUmum = (row: any) => {
  selectedSyaratPpdbId.value = row.id;
  showSyaratUmumModal.value = true;
};

const handleSyaratPdf = (row: any) => {
  selectedSyaratPpdbId.value = row.id;
  selectedPdfUrl.value = row.syarat_pdf || null;
  showPdfModal.value = true;
};

const openPdf = (url: string) => {
  selectedPdfPreviewUrl.value = url;
  showPdfPreviewModal.value = true;
};

const handleDelete = (row: any) => {
  confirmButtonsType.value = 'delete';
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus data ppdb <strong>${row.name}</strong>?`,
    async () => {
      try {
        await ppdbService.delete(row.id.toString());
        displayNotification('Data ppdb berhasil dihapus', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal menghapus data ppdb', 'error');
        console.error('Error saat menghapus data ppdb:', error);
      }
    },
  );
};

const handleActivation = async (row: any) => {
  confirmButtonsType.value = 'activate';
  displayConfirmation(
    'Konfirmasi Aktivasi',
    `Apakah Anda yakin ingin mengaktifkan data ppdb <strong>${row.name}</strong> ini?`,
    async () => {
      try {
        await ppdbService.activate(row.id.toString());
        displayNotification('Data ppdb berhasil diaktifkan', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal mengaktifkan data ppdb', 'error');
        console.error('Error saat mengaktifkan data ppdb:', error);
      }
    },
  );
};

const handleDeactivation = async (row: any) => {
  confirmButtonsType.value = 'deactivate';
  displayConfirmation(
    'Konfirmasi Nonaktifkan',
    `Apakah Anda yakin ingin menonaktifkan PPDB <strong>${row.name}</strong>? PPDB tidak akan dapat menerima pendaftar baru.`,
    async () => {
      try {
        await ppdbService.deactivate(row.id.toString());
        displayNotification('PPDB berhasil dinonaktifkan', 'success');
        fetchData();
      } catch (error: any) {
        const msg = error.response?.data?.message || 'Gagal menonaktifkan PPDB';
        displayNotification(msg, 'error');
        console.error('Error saat menonaktifkan PPDB:', error);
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
        <h1 class="text-3xl font-black text-[#0f2155] dark:text-white mb-2 uppercase tracking-tight font-semibold">
        Daftar PPDB
      </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
        Manajemen Data PPDB
      </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="data"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari PPDB by Nama..."
      add-label="Tambah PPDB Baru"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
    >
      <template #custom-actions>
        <BaseButton
          @click="showFaqModal = true"
          variant="primary"
          size="md"
          class="bg-[#1a7abf] hover:bg-[#156096] border-none flex items-center justify-center h-full rounded-xl"
        >
          <template #icon-left>
            <IconMessageQuestion class="w-4 h-4" />
          </template>
          Kelola FAQ
        </BaseButton>
      </template>

      <template #cell-syarat_pdf="{ row }">
        <div class="flex justify-center">
          <LightButton 
            v-if="row.syarat_pdf" 
            @click="openPdf(row.syarat_pdf)" 
            title="Lihat Dokumen PDF"
          >
            <IconFileDownload class="w-4 h-4 text-green-600" />
          </LightButton>
          <LightButton 
            v-else 
            disabled 
            title="Belum Diunggah" 
            class="opacity-50 cursor-not-allowed"
          >
            <IconBan class="w-4 h-4 text-red-400" />
          </LightButton>
        </div>
      </template>

      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleSyaratPdf(row)" title="Upload File Persyaratan PDF">
            <IconUpload class="w-4 h-4" />
          </LightButton>
          <LightButton @click="handleActivation(row)" title="Aktifkan PPDB" v-if="!row.active">
            <IconChecks class="w-4 h-4" />
          </LightButton>
          <LightButton
            @click="handleDeactivation(row)"
            title="Nonaktifkan PPDB"
            v-if="row.active"
          >
            <IconBan class="w-4 h-4" />
          </LightButton>
          <LightButton @click="handleStatusAlur(row)" title="Update Status Alur"
            ><ForwardIcon></ForwardIcon
          ></LightButton>
          <LightButton @click="handleSyaratUmum(row)" title="Add / Update Syarat Umum"
            ><IconDetail></IconDetail
          ></LightButton>
          
          <LightButton @click="handleEdit(row)" title="Edit Data PPDB"
            ><EditIcon></EditIcon
          ></LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus Data PPDB"
            ><DeleteIcon
          /></DangerButton>
        </div>
      </template>

      <!-- Tahun Ajaran -->
      <template #cell-tahun_ajaran="{ row }">
        <span>{{ row.tahunAjaran?.name || '-' }}</span>
      </template>

      <!-- Status -->
      <template #cell-status="{ row }">
        <span
          :class="[
            'px-2 py-1 rounded-full text-xs font-medium',
            row.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800',
          ]"
        >
          {{ row.active ? 'Aktif' : 'Tidak Aktif' }}
        </span>
      </template>

      <!-- Start Date -->
      <template #cell-start_date="{ row }">
        <span>{{ row.start_date }}</span>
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
        :class="{
          'bg-rose-600 hover:bg-rose-700 shadow-[0_0_15px_rgba(225,29,72,0.5)]':
            confirmButtonsType === 'delete',
          'bg-green-600 hover:bg-green-700': confirmButtonsType === 'activate',
          'bg-amber-500 hover:bg-amber-600': confirmButtonsType === 'deactivate',
        }"
        class="rounded-md px-4 py-2 text-sm font-medium text-white focus:outline-none"
      >
        {{ confirmButtonsType === 'delete' ? 'Hapus' : confirmButtonsType === 'deactivate' ? 'Nonaktifkan' : 'Aktifkan' }}
      </button>
    </Confirmation>

    <!-- Form Modal Add/Edit -->
    <DaftarPpdbFormModal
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

    <DaftarPpdbAlurStatusModal
      :show="showAlurModal"
      :ppdbId="selectedPpdbId"
      @close="showAlurModal = false"
    />

    <DaftarPpdbSyaratUmumModal
      :show="showSyaratUmumModal"
      :ppdbId="selectedSyaratPpdbId"
      @close="showSyaratUmumModal = false"
      @success="fetchData"
    />

    <DaftarPpdbSyaratPdfModal
      :show="showPdfModal"
      :ppdbId="selectedSyaratPpdbId!"
      :existingPdfUrl="selectedPdfUrl"
      @close="showPdfModal = false"
      @refresh="fetchData"
    />

    <DaftarPpdbPdfPreviewModal
      :show="showPdfPreviewModal"
      :pdfUrl="selectedPdfPreviewUrl"
      @close="showPdfPreviewModal = false"
    />

    <DaftarPpdbFaqModal
      :show="showFaqModal"
      @close="showFaqModal = false"
    />

    <!-- Notification -->
    <Notification
      :show="showNotification"
      :type="notificationType"
      :message="notificationMessage"
      @close="hideNotification"
    />
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Playfair Display', serif;
}
</style>
