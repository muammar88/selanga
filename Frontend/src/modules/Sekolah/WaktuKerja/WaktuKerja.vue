<script setup lang="ts">
import { IconPlus } from '@tabler/icons-vue';

import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { waktuKerjaService } from '@/service/sekolah/waktu_kerja';
import { onMounted, ref } from 'vue';

// Modal Page
import WaktuKerjaFormModal from './components/WaktuKerjaFormModal.vue';

// Table
import BaseTable from '@/components/Table/BaseTable.vue';
// Modal
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
// Button
import DangerButton from '@/components/Button/DangerButton.vue';
import LightButton from '@/components/Button/LightButton.vue';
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
    key: 'hari',
    label: 'Hari Kerja',
    headerClass: 'text-left w-[20%] pl-4',
    cellClass: 'text-left pl-4',
  },
  {
    key: 'jadwal_masuk',
    label: 'Jam Wajib & Toleransi',
    headerClass: 'text-center w-[20%]',
    cellClass: 'text-center',
  },
  {
    key: 'jam_masuk',
    label: 'Jendela Check-in',
    headerClass: 'text-center w-[20%]',
    cellClass: 'text-center',
  },
  {
    key: 'jam_pulang',
    label: 'Jendela Check-out',
    headerClass: 'text-center w-[20%]',
    cellClass: 'text-center',
  },
  {
    key: 'updated_at',
    label: 'Terakhir Diperbarui',
    headerClass: 'text-center w-[15%]',
    cellClass: 'text-center',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[15%]',
    cellClass: 'text-center',
  },
];

const dataWaktuKerja = ref([]);
const isLoading = ref(false);

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedData = ref(null);
const isSubmitting = ref(false);

const paginationProps = ref({
  currentPage: 1,
  totalPages: 1,
  pages: [1],
  totalRow: 0,
  perPage: 7,
});

const fetchData = async () => {
  isLoading.value = true;
  try {
    const response = await waktuKerjaService.getAll();
    dataWaktuKerja.value = response.data.list;
    paginationProps.value.totalRow = response.data.total;
  } catch (error) {
    console.error('Gagal mengambil data:', error);
  } finally {
    isLoading.value = false;
  }
};

const handleAdd = (row?: any) => {
  formMode.value = 'add';
  selectedData.value = row ? { ...row } : null;
  showFormModal.value = true;
};

const handleEdit = (row: any) => {
  formMode.value = 'edit';
  selectedData.value = { ...row };
  showFormModal.value = true;
};

const handleDelete = (row: any) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Nonaktifkan pengaturan waktu kerja hari <strong>${row.waktuHari?.name}</strong>?`,
    async () => {
      try {
        await waktuKerjaService.delete(row.id);
        displayNotification('Waktu kerja berhasil dinonaktifkan', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal menghapus data', 'error');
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
          Pengaturan Waktu Kerja
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Manajemen Jam Masuk & Pulang Sekolah
        </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataWaktuKerja"
      :loading="isLoading"
      :pagination="paginationProps"
      :show-add="false"
      :show-search="false"
      :show-numbering="false"
      :show-actions="false"
    >
      <!-- Kolom Hari -->
      <template #cell-hari="{ row }">
        <span
          class="text-sm font-medium"
          :class="row.id ? 'text-gray-800' : 'text-gray-300 italic'"
          >{{ row.waktuHari?.name || '-' }}</span
        >
      </template>

      <!-- Kolom Jam Masuk -->
      <template #cell-jadwal_masuk="{ row }">
        <div v-if="row.id && row.is_complete" class="flex flex-col items-center gap-1">
          <span class="font-mono text-sm font-bold text-emerald-700">
            {{ row.scheduled_start_time }}
          </span>
          <span class="text-[10px] text-gray-500">
            Toleransi {{ row.late_tolerance_minutes }} menit
          </span>
        </div>
        <span
          v-else-if="row.id"
          class="inline-flex flex-col items-center px-2 py-1 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold"
          :title="
            row.schedule_invalid_reason ||
            'Lengkapi jadwal masuk dan pulang agar absensi dapat digunakan'
          "
        >
          {{
            row.schedule_invalid_reason_code === 'work_time_overlap' ||
            row.schedule_invalid_reason_code === 'work_time_invalid'
              ? 'Jadwal tidak valid'
              : 'Belum lengkap'
          }}
          <span
            v-if="row.schedule_invalid_reason"
            class="mt-1 block max-w-[180px] whitespace-normal text-[9px] font-normal leading-4"
          >
            {{ row.schedule_invalid_reason }}
          </span>
        </span>
        <span v-else class="text-xs text-gray-300 italic">Tidak aktif</span>
      </template>

      <template #cell-jam_masuk="{ row }">
        <div v-if="row.id" class="flex items-center justify-center gap-2 text-center">
          <div
            class="px-2 py-1 bg-blue-50 text-blue-700 rounded border border-blue-100 text-xs font-mono font-medium"
          >
            {{ row.start_check_in }} - {{ row.end_check_in }}
          </div>
        </div>
        <span v-else class="text-xs text-gray-300 font-medium italic">Tidak Aktif / Libur</span>
      </template>

      <!-- Kolom Jam Pulang -->
      <template #cell-jam_pulang="{ row }">
        <div v-if="row.id" class="flex items-center justify-center gap-2 text-center">
          <div
            class="px-2 py-1 bg-orange-50 text-orange-700 rounded border border-orange-100 text-xs font-mono font-medium"
          >
            {{ row.start_check_out }} - {{ row.end_check_out }}
          </div>
        </div>
        <span v-else class="text-xs text-gray-300 font-medium italic">Tidak Aktif / Libur</span>
      </template>

      <!-- Kolom Update at -->
      <template #cell-updated_at="{ row }">
        <span class="text-xs" :class="row.id ? 'text-gray-500' : 'text-gray-300 font-mono'">{{
          row.updated_at || '-'
        }}</span>
      </template>

      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <template v-if="row.id">
            <LightButton @click="handleEdit(row)" title="Edit Waktu Kerja"
              ><EditIcon></EditIcon
            ></LightButton>
            <DangerButton @click="handleDelete(row)" title="Nonaktifkan Waktu Kerja"
              ><DeleteIcon
            /></DangerButton>
          </template>
          <template v-else>
            <button
              @click="handleAdd(row)"
              title="Aktifkan Waktu Kerja"
              class="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-lg hover:bg-emerald-100 hover:border-emerald-200 transition-all duration-300 group"
            >
              <IconPlus class="text-[10px] group-hover:scale-110 transition-transform" />
              <span class="text-[10px] font-black font-semibold uppercase tracking-wider"
                >Aktifkan</span
              >
            </button>
          </template>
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
        class="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none font-bold"
      >
        BATAL
      </button>
      <button
        @click="confirm"
        class="rounded-md bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 focus:outline-none shadow-[0_0_15px_rgba(225,29,72,0.5)] font-bold"
      >
        HAPUS
      </button>
    </Confirmation>

    <!-- Form Modal Add/Edit -->
    <WaktuKerjaFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedData"
      :loading="isSubmitting"
      @close="
        showFormModal = false;
        fetchData();
        selectedData = null;
      "
    />
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}
</style>
