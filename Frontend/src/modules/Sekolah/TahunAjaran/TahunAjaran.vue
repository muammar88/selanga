<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { tahunAjaranService } from '@/service/sekolah/tahun_ajaran';
import { onMounted, ref } from 'vue';

// Modal Page
import TahunAjaranFormModal from './components/TahunAjaranFormModal.vue';

// Table
import BaseTable from '@/components/Table/BaseTable.vue';
// Modal
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
// Button
import DangerButton from '@/components/Button/DangerButton.vue';
import LightButton from '@/components/Button/LightButton.vue';
import ToggleSwitch from '@/components/Button/ToggleSwitch.vue';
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

const getUuid = () => localStorage.getItem('uuid') || '';

// Definisi Kolom Tabel & Interface
const tableColumns = [
  {
    key: 'name',
    label: 'Tahun Ajaran',
    headerClass: 'text-left w-[28%] pl-4',
    cellClass: 'text-left pl-4',
  },
  {
    key: 'start_date',
    label: 'Tanggal Mulai',
    headerClass: 'text-center w-[20%]',
    cellClass: 'text-center',
  },
  {
    key: 'end_date',
    label: 'Tanggal Akhir',
    headerClass: 'text-center w-[20%]',
    cellClass: 'text-center',
  },
  {
    key: 'active',
    label: 'Aktif',
    headerClass: 'text-center w-[18%]',
    cellClass: 'text-center',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[14%]',
    cellClass: 'text-center',
  },
];

interface TahunAjaran {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  active: boolean;
}

const dataTahunAjaran = ref<TahunAjaran[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');
const loadError = ref('');
const refreshAfterMutationFailed = ref(false);
const isTogglingStatus = ref(false);
const pendingStatusId = ref<number | null>(null);
const pendingStatusValue = ref(false);
let latestFetchRequest = 0;

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedTahunAjaran = ref<TahunAjaran | null>(null);
const isSubmitting = ref(false);

// Inisialisasi Composable Pagination
const { currentPage, totalPages, pages, totalRow, pageNow, perPage } = usePagination(
  () => fetchData(),
  { perPage: 10, totalRow: 0 },
);

const fetchData = async (keyword?: string | Event): Promise<boolean> => {
  if (typeof keyword === 'string') {
    searchQuery.value = keyword;
    currentPage.value = 1;
  }

  const requestId = ++latestFetchRequest;
  isLoading.value = true;
  loadError.value = '';
  try {
    const response = await tahunAjaranService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
    );

    if (requestId !== latestFetchRequest) return false;
    dataTahunAjaran.value = response.data.list;
    totalRow.value = response.data.total;
    refreshAfterMutationFailed.value = false;
    return true;
  } catch (error) {
    if (requestId !== latestFetchRequest) return false;
    loadError.value = refreshAfterMutationFailed.value
      ? 'Status tahun ajaran sudah tersimpan, tetapi daftar terbaru gagal dimuat.'
      : 'Daftar tahun ajaran gagal dimuat. Periksa koneksi lalu coba lagi.';
    console.error('Gagal mengambil data:', error);
    return false;
  } finally {
    if (requestId === latestFetchRequest) {
      isLoading.value = false;
    }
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
  selectedTahunAjaran.value = null;
  showFormModal.value = true;
};

const handleEdit = (row: any) => {
  formMode.value = 'edit';
  selectedTahunAjaran.value = { ...row };
  showFormModal.value = true;
};

const displayedActive = (row: TahunAjaran) =>
  pendingStatusId.value === row.id ? pendingStatusValue.value : row.active;

const getStatusErrorMessage = (error: unknown) => {
  const message = (
    error as { response?: { data?: { message?: unknown } } }
  )?.response?.data?.message;
  if (typeof message === 'string' && message.trim()) return message;
  if (Array.isArray(message) && typeof message[0] === 'string') {
    return message[0];
  }
  return 'Gagal mengubah status tahun ajaran';
};

const handleStatusChange = async (row: TahunAjaran, active: boolean) => {
  if (isTogglingStatus.value) return;

  isTogglingStatus.value = true;
  pendingStatusId.value = row.id;
  pendingStatusValue.value = active;
  refreshAfterMutationFailed.value = false;

  try {
    await tahunAjaranService.update(row.id.toString(), { active });
    dataTahunAjaran.value = dataTahunAjaran.value.map((item) =>
      active
        ? { ...item, active: item.id === row.id }
        : item.id === row.id
          ? { ...item, active: false }
          : item,
    );
    displayNotification(
      active
        ? `Tahun ajaran ${row.name} dijadikan aktif/default`
        : `Tahun ajaran ${row.name} dinonaktifkan`,
      'success',
    );

    const refreshed = await fetchData();
    if (!refreshed) {
      refreshAfterMutationFailed.value = true;
      loadError.value = 'Status tahun ajaran sudah tersimpan, tetapi daftar terbaru gagal dimuat.';
      displayNotification(
        'Status tersimpan, tetapi daftar gagal dimuat ulang. Silakan muat ulang.',
        'error',
      );
    }
  } catch (error: unknown) {
    displayNotification(getStatusErrorMessage(error), 'error');

    const refreshed = await fetchData();
    if (!refreshed) {
      loadError.value =
        'Perubahan status gagal dan daftar server tidak dapat dimuat ulang. Data di tabel mungkin sudah tidak terbaru.';
    }
  } finally {
    isTogglingStatus.value = false;
    pendingStatusId.value = null;
  }
};

const handleDelete = (row: any) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus tahun ajaran <strong>${row.name}</strong>?`,
    async () => {
      try {
        await tahunAjaranService.delete(row.id.toString());
        displayNotification('Tahun ajaran berhasil dihapus', 'success');
        fetchData();
      } catch (error: any) {
        let errorMessage = 'Gagal menghapus tahun ajaran';
        if (error.response?.data?.message) {
          errorMessage = error.response.data.message;
        }
        displayNotification(errorMessage, 'error');
        console.error('Error saat menghapus tahun ajaran:', error);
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
          Daftar Tahun Ajaran
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Manajemen Data Tahun Ajaran
        </p>
      </div>
    </div>

    <div
      v-if="loadError"
      class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
      role="alert"
    >
      <span>{{ loadError }}</span>
      <button
        type="button"
        class="rounded-lg border border-rose-300 bg-white px-3 py-1.5 font-semibold hover:bg-rose-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        @click="fetchData()"
      >
        Muat ulang
      </button>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataTahunAjaran"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari tahun ajaran..."
      add-label="Tambah Tahun Ajaran"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
    >
      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton
            @click="handleEdit(row)"
            title="Edit Tahun Ajaran"
            :disabled="isTogglingStatus"
            ><EditIcon></EditIcon
          ></LightButton>
          <DangerButton
            @click="handleDelete(row)"
            title="Hapus Tahun Ajaran"
            :disabled="isTogglingStatus"
            ><DeleteIcon
          /></DangerButton>
        </div>
      </template>
      <template #cell-active="{ row }">
        <div class="flex flex-col items-center gap-1">
          <ToggleSwitch
            :id="`tahun-ajaran-${row.id}`"
            :checked="displayedActive(row)"
            :disabled="isTogglingStatus"
            :aria-label="`${row.name}: ${displayedActive(row) ? 'Aktif' : 'Nonaktif'}. Ubah status tahun ajaran`"
            @change="handleStatusChange(row, $event)"
          />
          <span class="text-[11px] font-semibold text-gray-500">
            {{
              isTogglingStatus && pendingStatusId === row.id
                ? 'Menyimpan...'
                : displayedActive(row)
                  ? 'Aktif'
                  : 'Nonaktif'
            }}
          </span>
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
    <TahunAjaranFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedTahunAjaran"
      :loading="isSubmitting"
      @close="
        showFormModal = false;
        fetchData();
        selectedTahunAjaran = null;
      "
    />
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}
</style>
