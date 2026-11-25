<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { onMounted, ref, watch } from 'vue';

// Table
import BaseTable from '@/components/Table/BaseTable.vue';
// Modal
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
// Button
import LightButton from '@/components/Button/LightButton.vue';
// Icon
import UndoIcon from '@/components/Icons/UndoIcon.vue';
import ForwardIcon from '@/components/Icons/ForwardIcon.vue';
import DeleteIcon from '@/components/Icons/DeleteIcon.vue';
import { pendaftarPpdbLulusService } from '@/service/sekolah/pendaftar_ppdb_lulus';
import { ppdbService } from '@/service/sekolah/ppdb';
import DangerButton from '@/components/Button/DangerButton.vue';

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

const tableColumns = [
  {
    key: 'name',
    label: 'Nama Pendaftar',
    headerClass: 'text-left w-[25%] pl-4',
    cellClass: 'text-left pl-4',
  },
  {
    key: 'ppdb_info',
    label: 'Sesi PPDB',
    headerClass: 'text-left w-[20%]',
    cellClass: 'text-left',
  },
  {
    key: 'nem',
    label: 'NEM',
    headerClass: 'text-left w-[15%]',
    cellClass: 'text-left',
  },
  {
    key: 'status',
    label: 'Status',
    headerClass: 'text-center w-[15%]',
    cellClass: 'text-center',
  },
  {
    key: 'updated_at',
    label: 'Tanggal Diperbarui',
    headerClass: 'text-center w-[15%]',
    cellClass: 'text-center',
  },
];

const data = ref<any[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

const selectedPpdbId = ref<string>('');
const ppdbList = ref<any[]>([]);

const { currentPage, totalPages, pages, totalRow, pageNow, perPage } = usePagination(
  () => fetchData(),
  { perPage: 10, totalRow: 0 },
);

const fetchPpdbList = async () => {
  try {
    const response = await ppdbService.getAll('', 100, 1);
    ppdbList.value = response.data.list;
  } catch (error) {
    console.error('Gagal mengambil data PPDB:', error);
  }
};

const fetchData = async (keyword?: string | Event) => {
  if (typeof keyword === 'string') {
    searchQuery.value = keyword;
    currentPage.value = 1;
  }

  isLoading.value = true;
  try {
    const response = await pendaftarPpdbLulusService.getAll(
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

const paginationProps = ref({
  currentPage,
  totalPages,
  pages,
  totalRow,
  perPage,
});

const handleMigrate = (row: any) => {
  if (row.siswa_id) {
    displayNotification('Pendaftar ini sudah dimigrasi ke Siswa.', 'error');
    return;
  }

  displayConfirmation(
    'Konfirmasi Migrasi',
    `Apakah Anda yakin ingin melakukan migrasi untuk <strong>${row.name}</strong> ke data Siswa?`,
    async () => {
      try {
        await pendaftarPpdbLulusService.migrate(row.id.toString());
        displayNotification('Pendaftar berhasil dimigrasi ke Siswa', 'success');
        fetchData();
      } catch (error: any) {
        displayNotification(error.response?.data?.message || 'Gagal migrasi ke Siswa', 'error');
        console.error('Error:', error);
      }
    },
    'Migrasi',
    'primary',
  );
};

const handleUnpass = (row: any) => {
  displayConfirmation(
    'Batalkan Kelulusan',
    `Apakah Anda yakin ingin membatalkan kelulusan <strong>${row.name}</strong>?`,
    async () => {
      try {
        await pendaftarPpdbLulusService.unpass(row.id.toString());
        displayNotification('Kelulusan berhasil dibatalkan', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal membatalkan kelulusan', 'error');
        console.error('Error:', error);
      }
    },
    'Batalkan',
    'danger',
  );
};

const handleDelete = (row: any) => {
  displayConfirmation(
    'Hapus Pendaftar',
    `Apakah Anda yakin ingin menghapus pendaftar <strong>${row.name}</strong>?`,
    async () => {
      try {
        await pendaftarPpdbLulusService.delete(row.id.toString());
        displayNotification('Pendaftar berhasil dihapus', 'success');
        fetchData();
      } catch (error: any) {
        displayNotification(error.response?.data?.message || 'Gagal menghapus pendaftar', 'error');
        console.error('Error:', error);
      }
    },
    'Hapus',
    'danger',
  );
};

watch(selectedPpdbId, () => {
  currentPage.value = 1;
  fetchData();
});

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
          class="text-3xl font-black school-theme-accent dark:text-white mb-2 uppercase tracking-tight font-semibold"
        >
          Daftar Pendaftar Lulus
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Manajemen Data Pendaftar Lulus & Migrasi
        </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="data"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari Pendaftar..."
      @search="fetchData"
      @page-change="pageNow"
      :showNumbering="false"
      :show-actions="true"
      :show-add="false"
      :show-edit="false"
      :show-delete="false"
    >
      <template #filters>
        <div class="min-w-[180px]">
          <select
            v-model="selectedPpdbId"
            class="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-none transition-all cursor-pointer hover:border-gray-300"
          >
            <option value="">Semua Sesi PPDB</option>
            <option v-for="ppdb in ppdbList" :key="ppdb.id" :value="ppdb.id">
              {{ ppdb.name }}
            </option>
          </select>
        </div>
      </template>

      <!-- Kolom Nama Pendaftar -->
      <template #cell-name="{ row }">
        <div class="flex items-center gap-4 py-2">
          <div class="flex flex-col flex-1 truncate">
            <span class="text-sm font-semibold text-gray-800">{{ row.name || '-' }}</span>
          </div>
        </div>
      </template>

      <!-- Kolom Sesi PPDB -->
      <template #cell-ppdb_info="{ row }">
        <div class="flex items-center gap-4 py-2">
          <div class="flex flex-col flex-1 truncate">
            <span class="text-sm font-semibold text-gray-800">{{ row.ppdb?.name || '-' }}</span>
          </div>
        </div>
      </template>

      <!-- Kolom NEM -->
      <template #cell-nem="{ row }">
        <div class="flex items-center gap-4 py-2">
          <div class="flex flex-col flex-1 truncate">
            <span class="text-sm font-semibold text-gray-800">{{ row.nem || '-' }}</span>
          </div>
        </div>
      </template>

      <!-- Kolom Status -->
      <template #cell-status="{ row }">
        <div class="flex justify-center items-center py-2">
          <span
            class="px-2.5 py-1 rounded-md text-xs font-semibold uppercase tracking-wider bg-emerald-100 text-emerald-700 border border-emerald-200"
          >
            Lulus
          </span>
        </div>
      </template>

      <!-- Kolom Update at -->
      <template #cell-updated_at="{ row }">
        <div class="flex justify-center items-center gap-4 py-2">
          <div class="flex flex-col flex-1 truncate text-center">
            <span class="text-sm text-gray-800">{{ row.updated_at }}</span>
          </div>
        </div>
      </template>

      <!-- Kolom Action -->
      <template #row-actions="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleUnpass(row)" title="Batalkan Kelulusan">
            <UndoIcon class="w-4 h-4 text-orange-500" />
          </LightButton>
          <LightButton @click="handleMigrate(row)" title="Migrasi ke Siswa">
            <ForwardIcon class="w-4 h-4 text-emerald-500" />
          </LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus">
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
          'rounded-md px-4 py-2 text-sm font-medium text-white focus:outline-none transition-colors',
          confirmVariant === 'danger'
            ? 'bg-red-600 hover:bg-red-700'
            : 'school-theme-primary-action',
        ]"
      >
        {{ confirmLabel }}
      </button>
    </Confirmation>
  </div>
</template>
