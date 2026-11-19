<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { presensiService } from '@/service/sekolah/presensi';
import { onMounted, ref } from 'vue';

// Modal Page
import RiwayatAbsensiPegawaiFormModal from './components/RiwayatAbsensiPegawaiFormModal.vue';

// Table
import BaseTable from '@/components/Table/BaseTable.vue';

// Modal
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';

// Button
import DangerButton from '@/components/Button/DangerButton.vue';

// Icon
import DeleteIcon from '@/components/Icons/DeleteIcon.vue';

/* ======================
   Notification
====================== */
const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

/* ======================
   Confirmation
====================== */
const { showConfirmDialog, confirmTitle, confirmMessage, displayConfirmation, confirm, cancel } =
  useConfirmation();

/* ======================
   Filter State
====================== */
const filterDateStart = ref('');
const filterDateEnd = ref('');

/* ======================
   Search
====================== */
const searchQuery = ref('');

/* ======================
   Data
====================== */
const data = ref<any[]>([]);
const isLoading = ref(false);

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
// const selectedRiwayatAbsensiPegawai = ref<RiwayatAbsensiPegawai | null>(null);
const isSubmitting = ref(false);

/* ======================
   Pagination
====================== */
const { currentPage, totalPages, pages, totalRow, perPage } = usePagination(() => fetchData(), {
  perPage: 10,
  totalRow: 0,
});

/* ======================
   Fetch Data
====================== */
const fetchData = async (keyword?: string) => {
  if (typeof keyword === 'string') {
    searchQuery.value = keyword;
    currentPage.value = 1;
  }

  isLoading.value = true;

  try {
    const response = await presensiService.getAll(
      filterDateStart.value,
      filterDateEnd.value,
      perPage.value,
      currentPage.value,
    );

    data.value = response.data.list;
    totalRow.value = response.data.total;
  } catch (error) {
    console.error(error);
  } finally {
    isLoading.value = false;
  }
};

/* ======================
   Filter Handler
====================== */
const onFilter = () => {
  currentPage.value = 1;
  fetchData();
};

/* ======================
   Helper: Durasi Kerja
====================== */
const calculateDuration = (start: string, end: string) => {
  if (!start || !end) return '-';

  const startDate = new Date(start);
  const endDate = new Date(end);

  const diffMs = endDate.getTime() - startDate.getTime();
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  return `${hours}j ${minutes}m`;
};

/* ======================
   Table Columns
====================== */
const tableColumns = [
  { key: 'info_pegawai', label: 'Info Pegawai', headerClass: 'text-center w-[20%]' },
  { key: 'waktu_masuk', label: 'Waktu Masuk', headerClass: 'text-center w-[15%]' },
  { key: 'waktu_keluar', label: 'Waktu Keluar', headerClass: 'text-center w-[15%]' },
  { key: 'tanggal_absensi', label: 'Tanggal Absensi', headerClass: 'text-center w-[15%]' },
  { key: 'ketepatan_waktu', label: 'Ketepatan Waktu', headerClass: 'text-center w-[15%]' },
  { key: 'durasi_kerja', label: 'Durasi Kerja', headerClass: 'text-center w-[15%]' },
  { key: 'ip', label: 'IP Address', headerClass: 'text-center w-[10%]' },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
  },
];

/* ======================
   Pagination Props
====================== */
const paginationProps = {
  currentPage,
  totalPages,
  pages,
  totalRow,
  perPage,
};

/* ======================
   Delete
====================== */
const handleDelete = (row: any) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus data ini?`,
    async () => {
      try {
        await presensiService.delete(row.id.toString());
        displayNotification('Berhasil dihapus', 'success');
        fetchData();
      } catch (e) {
        displayNotification('Gagal menghapus', 'error');
      }
    },
  );
};

// Aksi tabel
const handleAdd = () => {
  formMode.value = 'add';
  // selectedMataPelajaran.value = null;
  showFormModal.value = true;
};

onMounted(() => {
  fetchData();
});
</script>

<template>
  <div class="px-8 py-6">
    <!-- Header -->
    <div class="mb-10">
      <h1
        class="text-3xl font-black text-[#0f2155] dark:text-white mb-2 uppercase tracking-tight font-semibold"
      >
        Riwayat Absensi Pegawai
      </h1>
      <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
        Manajemen Data Riwayat Absensi Pegawai
      </p>
    </div>

    <!-- Table -->
    <BaseTable
      :columns="tableColumns"
      :data="data"
      :loading="isLoading"
      :pagination="paginationProps"
      add-label="Input Absensi Pegawai"
      @add="handleAdd"
      :show-search="false"
      :showNumbering="false"
      :showActions="false"
      @page-change="(page) => (currentPage = page)"
    >
      <!-- FILTER -->
      <template #filters>
        <div class="grid grid-cols-2 gap-3 w-full max-w-md">
          <div class="flex flex-col">
            <!-- <span class="text-xs text-gray-500 mb-1">Tanggal Mulai</span> -->
            <input
              type="date"
              v-model="filterDateStart"
              @change="onFilter"
              class="base-table-search-input"
            />
          </div>

          <div class="flex flex-col">
            <!-- <span class="text-xs text-gray-500 mb-1">Tanggal Selesai</span> -->
            <input
              type="date"
              v-model="filterDateEnd"
              @change="onFilter"
              class="base-table-search-input"
            />
          </div>
        </div>
      </template>

      <!-- INFO PEGAWAI -->
      <!-- <template #cell-info_pegawai="{ row }">
        <div class="text-left">
          <div class="font-semibold text-gray-800">
            {{ row.pegawai?.name }}
          </div>
          <div class="text-xs text-gray-400">
            {{ row.pegawai?.nip || '-' }} • {{ row.pegawai?.jabatan }}
          </div>
        </div>
      </template> -->
      <template #cell-info_pegawai="{ row }">
        <div class="flex items-center gap-3">
          <!-- Avatar -->
          <div class="flex-shrink-0">
            <div
              class="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-900 flex items-center justify-center text-white font-semibold text-sm shadow-sm"
            >
              {{ row.pegawai?.name ? row.pegawai.name.charAt(0).toUpperCase() : '?' }}
            </div>
          </div>

          <!-- Info -->
          <div class="text-left flex-grow">
            <div class="font-semibold text-gray-900 truncate">
              {{ row.pegawai?.name || '-' }}
            </div>

            <div class="text-xs text-gray-500 mt-0.5">NIP: {{ row.pegawai?.nip || '-' }}</div>

            <div class="text-xs text-indigo-700 font-semibold mt-0.5">
              {{ row.pegawai?.jabatan || '-' }}
            </div>
          </div>
        </div>
      </template>
      <!-- WAKTU MASUK -->
      <template #cell-waktu_masuk="{ row }">
        <div class="flex justify-center">
          <span class="font-mono text-xs">
            {{ row.check_in_time || '-' }}
          </span>
        </div>
      </template>

      <!-- WAKTU KELUAR -->
      <template #cell-waktu_keluar="{ row }">
        <div class="flex justify-center">
          <span class="font-mono text-xs">
            {{ row.check_out_time || '-' }}
          </span>
        </div>
      </template>

      <!-- TANGGAL -->
      <template #cell-tanggal_absensi="{ row }">
        <div class="flex justify-center">
          {{ row.date_presensi || '-' }}
        </div>
      </template>

      <!-- DURASI -->
      <template #cell-ketepatan_waktu="{ row }">
        <div class="flex flex-col items-center gap-1">
          <span
            class="text-[10px] font-bold px-2 py-1 rounded-full border"
            :class="{
              'bg-emerald-50 text-emerald-700 border-emerald-200':
                row.attendance_evaluation === 'ON_TIME',
              'bg-rose-50 text-rose-700 border-rose-200': row.attendance_evaluation === 'LATE',
              'bg-gray-50 text-gray-600 border-gray-200':
                row.attendance_evaluation === 'NOT_EVALUATED',
            }"
          >
            {{ row.evaluation_label || 'Belum dievaluasi' }}
          </span>
          <span
            v-if="row.evaluation_reason"
            class="text-[9px] text-gray-400 max-w-[140px]"
            :title="row.evaluation_reason"
          >
            {{ row.evaluation_reason }}
          </span>
        </div>
      </template>

      <template #cell-durasi_kerja="{ row }">
        <div class="flex justify-center">
          {{ calculateDuration(row.check_in_time, row.check_out_time) }}
        </div>
      </template>

      <!-- IP -->
      <template #cell-ip>
        <div class="flex justify-center">-</div>
      </template>

      <!-- ACTION -->
      <template #cell-action="{ row }">
        <div class="flex justify-center">
          <DangerButton @click="handleDelete(row)">
            <DeleteIcon />
          </DangerButton>
        </div>
      </template>
    </BaseTable>

    <!-- Notification -->
    <Notification
      :show-notification="showNotification"
      :notification-type="notificationType"
      :notification-message-html="notificationMessage"
      @close="hideNotification"
    />

    <!-- Confirmation -->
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

    <!-- Form Modal Add Input Absensi -->
    <RiwayatAbsensiPegawaiFormModal
      :show="showFormModal"
      :mode="formMode"
      :loading="isSubmitting"
      @close="
        showFormModal = false;
        fetchData();
      "
    />
  </div>
</template>
<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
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
