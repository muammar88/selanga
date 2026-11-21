<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { jadwalMataPelajaranService } from '@/service/sekolah/jadwal_mata_pelajaran';
import { onMounted, ref } from 'vue';

// Modal Page
import JadwalMataPelajaranFormModal from './components/JadwalMataPelajaranFormModal.vue';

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
    key: 'subject_name',
    label: 'Nama Mata Pelajaran',
    headerClass: 'text-center w-[25%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'guru',
    label: 'Guru Pengampu',
    headerClass: 'text-center w-[20%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'kelas',
    label: 'Kelas',
    headerClass: 'text-center w-[10%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'jumlah_siswa',
    label: 'Jumlah Siswa',
    headerClass: 'text-center w-[10%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'hari',
    label: 'Hari',
    headerClass: 'text-center w-[10%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'ruangan',
    label: 'Ruangan',
    headerClass: 'text-center w-[10%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'waktu',
    label: 'Waktu',
    headerClass: 'text-center w-[15%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
  },
];

interface JadwalMataPelajaran {
  id: number;
  subject_id: number;
  pegawai_id: number;
  kelas_id: number;
  room_id: number;
  day: string;
  start_time: string;
  end_time: string;
  subject?: { name: string };
  pegawai?: { name: string; photo?: string | null };
  kelas?: { name: string };
  room?: { name: string };
}

const dataJadwal = ref<JadwalMataPelajaran[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedJadwal = ref<JadwalMataPelajaran | null>(null);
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
    const response = await jadwalMataPelajaranService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
    );

    dataJadwal.value = response.data.list;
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
  selectedJadwal.value = null;
  showFormModal.value = true;
};

const handleEdit = (row: JadwalMataPelajaran) => {
  formMode.value = 'edit';
  selectedJadwal.value = { ...row };
  showFormModal.value = true;
};

const handleDelete = (row: JadwalMataPelajaran) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus jadwal mata pelajaran <strong>${row.subject?.name || ''}</strong>?`,
    async () => {
      try {
        await jadwalMataPelajaranService.delete(row.id.toString());
        displayNotification('Jadwal mata pelajaran berhasil dihapus', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal menghapus jadwal mata pelajaran', 'error');
        console.error('Error saat menghapus jadwal mata pelajaran:', error);
      }
    },
  );
};

const formatTime = (time?: string) => {
  if (!time) return '-';

  const [hour, minute] = time.split(':');
  return `${hour}.${minute}`;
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
          Jadwal Mata Pelajaran
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Manajemen Jadwal Mata Pelajaran
        </p>
      </div>
    </div>
    <BaseTable
      :columns="tableColumns"
      :data="dataJadwal"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari jadwal mata pelajaran..."
      add-label="Tambah Jadwal Mata Pelajaran"
      @search="fetchData"
      @add="handleAdd"
      :showActions="false"
      @page-change="pageNow"
      :showNumbering="false"
    >
      <!-- Subject -->
      <template #cell-subject_name="{ row }">
        <div class="flex justify-center">
          <span class="font-mono text-xs">
            {{ row.subject?.name ?? '-' }}
          </span>
        </div>
      </template>

      <!-- Guru -->
      <template #cell-guru="{ row }">
        <div class="flex items-center justify-center gap-2">
          <PegawaiAvatar :name="row.pegawai?.name" :photo="row.pegawai?.photo" :size="32" />
          <span class="font-mono text-xs">
            {{ row.pegawai?.name ?? '-' }}
          </span>
        </div>
      </template>

      <!-- Kelas -->
      <template #cell-kelas="{ row }">
        <div class="flex justify-center">
          <span class="font-mono text-xs">
            {{ row.kelas?.name ?? '-' }}
          </span>
        </div>
      </template>

      <!-- Jumlah Siswa -->
      <template #cell-jumlah_siswa="{ row }">
        <div class="flex justify-center">
          <span class="font-mono text-xs">
            {{ row.jumlah_siswa != null ? row.jumlah_siswa + ' Siswa' : '-' }}
          </span>
        </div>
      </template>

      <!-- Hari -->
      <template #cell-hari="{ row }">
        <div class="flex justify-center">
          <span class="font-mono text-xs capitalize">
            {{ row.day ?? '-' }}
          </span>
        </div>
      </template>

      <!-- Ruangan -->
      <template #cell-ruangan="{ row }">
        <div class="flex justify-center">
          <span class="font-mono text-xs">
            {{ row.room?.name ?? '-' }}
          </span>
        </div>
      </template>

      <!-- Waktu -->
      <template #cell-waktu="{ row }">
        <div class="flex flex-col items-center justify-center text-xs leading-tight">
          <div class="flex items-center gap-1 text-gray-500">
            <span class="font-mono text-gray-800">
              {{ formatTime(row.start_time) }} - {{ formatTime(row.end_time) }}
            </span>
          </div>
        </div>
      </template>

      <!-- Action -->
      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleEdit(row)" title="Edit Jadwal Mata Pelajaran">
            <EditIcon />
          </LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus Jadwal Mata Pelajaran">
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
    <JadwalMataPelajaranFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedJadwal"
      :loading="isSubmitting"
      @close="
        showFormModal = false;
        fetchData();
        selectedJadwal = null;
      "
    />
  </div>
</template>
