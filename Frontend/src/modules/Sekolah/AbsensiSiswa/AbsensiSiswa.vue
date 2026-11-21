<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { formatDate } from '@/libs/dateFormatter';
import { absensiSiswaService } from '@/service/sekolah/absensi_siswa';
import { onMounted, ref } from 'vue';

// Modal Page
import AbsensiSiswaFormModal from './components/AbsensiSiswaFormModal.vue';

// Table
import BaseTable from '@/components/Table/BaseTable.vue';
// Modal
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
// Button
import DangerButton from '@/components/Button/DangerButton.vue';
import PegawaiAvatar from '@/components/Pegawai/PegawaiAvatar.vue';
// Icon
import DeleteIcon from '@/components/Icons/DeleteIcon.vue';

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const { showConfirmDialog, confirmTitle, confirmMessage, displayConfirmation, confirm, cancel } =
  useConfirmation();

const tableColumns = [
  {
    key: 'student_name',
    label: 'Nama Siswa',
    headerClass: 'text-left w-[20%] pl-4',
    cellClass: 'text-left pl-4 font-medium',
  },
  {
    key: 'subject_name',
    label: 'Mata Pelajaran',
    headerClass: 'text-left w-[15%]',
    cellClass: 'text-left',
  },
  {
    key: 'schedule_time',
    label: 'Waktu Pelajaran',
    headerClass: 'text-center w-[15%]',
    cellClass: 'text-center',
  },
  {
    key: 'teacher_name',
    label: 'Nama Guru',
    headerClass: 'text-left w-[15%]',
    cellClass: 'text-left',
  },
  {
    key: 'attendance_time',
    label: 'Waktu Kehadiran',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
  },
  {
    key: 'status',
    label: 'Status',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
  },
  {
    key: 'note',
    label: 'Catatan',
    headerClass: 'text-left w-[10%]',
    cellClass: 'text-left text-xs',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[5%]',
    cellClass: 'text-center',
  },
];

const data = ref<any[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

// Form State
const showFormModal = ref(false);
const isSubmitting = ref(false);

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
    const response = await absensiSiswaService.getAll(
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

const handleAdd = () => {
  showFormModal.value = true;
};

const handleDelete = (row: any) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus data absensi siswa <strong>${row.siswa?.name}</strong>?`,
    async () => {
      try {
        await absensiSiswaService.delete(row.id);
        displayNotification('Absensi siswa berhasil dihapus', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal menghapus absensi siswa', 'error');
        console.error('Error saat menghapus absensi siswa:', error);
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
    <div class="mb-10">
      <h1
        class="text-3xl text-[#0f2155] dark:text-white mb-2 uppercase tracking-tight font-semibold"
      >
        Absensi Siswa
      </h1>
      <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
        Manajemen Kehadiran Siswa
      </p>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="data"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari Siswa..."
      add-label="Tambah Absensi"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
    >
      <template #cell-student_name="{ row }">
        {{ row.siswa?.name || '-' }}
      </template>

      <template #cell-subject_name="{ row }">
        {{ row.subjectSchedule?.subject?.name || '-' }}
      </template>

      <template #cell-schedule_time="{ row }">
        {{ row.subjectSchedule?.start_time }} - {{ row.subjectSchedule?.end_time }}
      </template>

      <template #cell-teacher_name="{ row }">
        <div class="flex items-center gap-2">
          <PegawaiAvatar
            :name="row.subjectSchedule?.pegawai?.name"
            :photo="row.subjectSchedule?.pegawai?.photo"
            :size="32"
          />
          <span>{{ row.subjectSchedule?.pegawai?.name || '-' }}</span>
        </div>
      </template>

      <template #cell-attendance_time="{ row }">
        <span class="text-xs text-gray-500">{{ formatDate(row.presensi_date) }}</span>
      </template>

      <template #cell-status="{ row }">
        <span
          :class="[
            'px-2 py-1 rounded-full text-xs font-medium',
            row.status === 'HADIR'
              ? 'bg-green-100 text-green-800'
              : row.status === 'SAKIT'
                ? 'bg-yellow-100 text-yellow-800'
                : row.status === 'IZIN'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-red-100 text-red-800',
          ]"
        >
          {{ row.status }}
        </span>
      </template>

      <template #cell-note="{ row }">
        {{ row.note || '-' }}
      </template>

      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <DangerButton @click="handleDelete(row)" title="Hapus Absensi">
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
        class="rounded-md bg-rose-600 hover:bg-rose-700 shadow-[0_0_15px_rgba(225,29,72,0.5)] px-4 py-2 text-sm font-medium text-white focus:outline-none"
      >
        Hapus
      </button>
    </Confirmation>

    <!-- Form Modal Add/Edit -->
    <AbsensiSiswaFormModal
      :show="showFormModal"
      :loading="isSubmitting"
      @close="showFormModal = false"
      @success="fetchData"
    />
  </div>
</template>

<style scoped>
.font-black {
  font-weight: 900;
}
</style>
