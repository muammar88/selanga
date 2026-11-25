<script setup lang="ts">
import DangerButton from '@/components/Button/DangerButton.vue';
import LightButton from '@/components/Button/LightButton.vue';
import DeleteIcon from '@/components/Icons/DeleteIcon.vue';
import EditIcon from '@/components/Icons/EditIcon.vue';
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
import BaseTable from '@/components/Table/BaseTable.vue';
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import {
  jenisAbsensiUmumService,
  type JenisAbsensiUmum,
} from '@/service/sekolah/jenis_absensi_umum';
import {
  jadwalAbsensiUmumService,
  type JadwalAbsensiUmum,
  type JadwalAbsensiUmumQuery,
  type JadwalAbsensiUmumSummary,
} from '@/service/sekolah/jadwal_absensi_umum';
import { onMounted, ref } from 'vue';
import JadwalAbsensiUmumFormModal from './components/JadwalAbsensiUmumFormModal.vue';
import {
  DAY_OPTIONS,
  escapeHtml,
  formatJadwalDays,
  formatTolerance,
  getApiErrorMessage,
} from './jadwal-absensi-umum.utils';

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
    key: 'jenis',
    label: 'Jenis Absensi',
    headerClass: 'w-[14%] text-left',
    cellClass: 'text-left font-semibold text-gray-800',
  },
  {
    key: 'day',
    label: 'Hari',
    headerClass: 'w-[16%] text-left',
    cellClass: 'text-left leading-5',
  },
  {
    key: 'name',
    label: 'Nama Sesi',
    headerClass: 'w-[19%] text-left',
    cellClass: 'text-left font-semibold text-gray-800 min-w-[160px]',
  },
  {
    key: 'start_time',
    label: 'Jam Mulai',
    headerClass: 'w-[8%] text-center',
    cellClass: 'text-center whitespace-nowrap font-mono text-xs',
  },
  {
    key: 'tolerance_minutes',
    label: 'Toleransi',
    headerClass: 'w-[10%] text-center',
    cellClass: 'text-center whitespace-nowrap',
  },
  {
    key: 'end_time',
    label: 'Jam Selesai',
    headerClass: 'w-[8%] text-center',
    cellClass: 'text-center whitespace-nowrap font-mono text-xs',
  },
  {
    key: 'status',
    label: 'Status',
    headerClass: 'w-[11%] text-center',
    cellClass: 'text-center',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'w-[14%] text-center',
    cellClass: 'text-center',
  },
];

const items = ref<JadwalAbsensiUmum[]>([]);
const searchQuery = ref('');
const selectedDay = ref<number | ''>('');
const selectedType = ref<number | ''>('');
const selectedStatus = ref<'' | 'true' | 'false'>('');
const isLoading = ref(false);
const loadError = ref('');
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedItem = ref<JadwalAbsensiUmum | null>(null);
const isDeleting = ref(false);

const activeTypes = ref<JadwalAbsensiUmumSummary[]>([]);
const filterTypes = ref<JadwalAbsensiUmumSummary[]>([]);
const typesLoading = ref(false);
const typesError = ref('');
let requestSequence = 0;
let typesRequestSequence = 0;

const { currentPage, totalPages, pages, totalRow, pageNow, perPage } = usePagination(
  () => fetchData(),
  { perPage: 10, totalRow: 0 },
);

const paginationProps = {
  currentPage,
  totalPages,
  pages,
  totalRow,
  perPage,
};

async function loadTypeOptions() {
  const sequence = ++typesRequestSequence;
  const loaded: JenisAbsensiUmum[] = [];
  typesLoading.value = true;
  typesError.value = '';

  try {
    let page = 1;
    let total = 0;

    do {
      const response = await jenisAbsensiUmumService.getAll(undefined, 100, page);
      total = response.data.total;
      loaded.push(...response.data.list);

      if (response.data.list.length === 0) {
        break;
      }

      page += 1;
    } while (loaded.length < total);

    if (sequence === typesRequestSequence) {
      const options = loaded.map((item) => ({
        id: item.id,
        name: item.name,
        is_active: item.is_active,
      }));
      filterTypes.value = options;
      activeTypes.value = options.filter((item) => item.is_active);
    }
  } catch (error) {
    if (sequence === typesRequestSequence) {
      typesError.value = getApiErrorMessage(
        error,
        'Pilihan jenis absensi gagal dimuat. Periksa koneksi lalu coba lagi.',
      );
    }
  } finally {
    if (sequence === typesRequestSequence) {
      typesLoading.value = false;
    }
  }
}

async function fetchData(keyword?: string | Event): Promise<boolean> {
  if (typeof keyword === 'string') {
    searchQuery.value = keyword;
    currentPage.value = 1;
  }

  const sequence = ++requestSequence;
  const query: JadwalAbsensiUmumQuery = {
    search: searchQuery.value.trim() || undefined,
    page: currentPage.value,
    limit: perPage.value,
    day_of_week: selectedDay.value === '' ? undefined : selectedDay.value,
    jenis_absensi_umum_id: selectedType.value === '' ? undefined : selectedType.value,
    is_active: selectedStatus.value === '' ? undefined : selectedStatus.value === 'true',
  };

  isLoading.value = true;
  loadError.value = '';

  try {
    const response = await jadwalAbsensiUmumService.getAll(query);

    if (sequence === requestSequence) {
      items.value = response.data.list;
      totalRow.value = response.data.total;
    }
    return true;
  } catch (error) {
    if (sequence === requestSequence) {
      loadError.value = getApiErrorMessage(error, 'Daftar jadwal absensi umum gagal dimuat.');
    }
    return false;
  } finally {
    if (sequence === requestSequence) {
      isLoading.value = false;
    }
  }
}

async function handleFilterChange() {
  currentPage.value = 1;
  await fetchData();
}

function handleAdd() {
  formMode.value = 'add';
  selectedItem.value = null;
  showFormModal.value = true;
}

function handleEdit(row: JadwalAbsensiUmum) {
  formMode.value = 'edit';
  selectedItem.value = { ...row };
  showFormModal.value = true;
}

function closeFormModal() {
  showFormModal.value = false;
  selectedItem.value = null;
}

async function handleSaved(message: string) {
  closeFormModal();
  displayNotification(message, 'success');
  const refreshed = await fetchData();

  if (!refreshed) {
    displayNotification(
      `${message} Daftar gagal dimuat ulang; jangan ulangi penyimpanan, gunakan tombol coba lagi pada daftar.`,
      'warning',
      5000,
    );
  }
}

function handleDelete(row: JadwalAbsensiUmum) {
  if (isDeleting.value) {
    return;
  }

  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus jadwal <strong>${escapeHtml(row.name)}</strong> untuk seluruh hari <strong>${escapeHtml(formatJadwalDays(row.days_of_week))}</strong>?`,
    async () => {
      if (isDeleting.value) {
        return;
      }

      isDeleting.value = true;
      try {
        await jadwalAbsensiUmumService.delete(row.id);

        if (items.value.length === 1 && currentPage.value > 1) {
          currentPage.value -= 1;
        }

        const refreshed = await fetchData();
        displayNotification(
          refreshed
            ? 'Jadwal absensi umum berhasil dihapus.'
            : 'Jadwal absensi umum berhasil dihapus, tetapi daftar gagal dimuat ulang.',
          refreshed ? 'success' : 'warning',
          refreshed ? 2000 : 5000,
        );
      } catch (error) {
        displayNotification(
          getApiErrorMessage(error, 'Gagal menghapus jadwal absensi umum.'),
          'error',
          4000,
        );
      } finally {
        isDeleting.value = false;
      }
    },
  );
}

onMounted(() => {
  loadTypeOptions();
  fetchData();
});
</script>

<template>
  <div class="px-4 py-6 sm:px-8">
    <div class="mb-8 sm:mb-10">
      <h1
        class="mb-2 text-2xl font-semibold uppercase tracking-tight school-theme-accent sm:text-3xl dark:text-white"
      >
        Jadwal Absensi Umum
      </h1>
      <p class="text-xs font-medium uppercase tracking-[0.2em] text-gray-400">
        Jadwal Kegiatan Mingguan per Sekolah
      </p>
    </div>

    <div
      v-if="loadError"
      class="mb-4 flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
      role="alert"
    >
      <span>{{ loadError }}</span>
      <button
        type="button"
        class="rounded-lg border border-rose-300 bg-white px-3 py-1.5 font-semibold hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-400"
        @click="fetchData()"
      >
        Coba lagi
      </button>
    </div>

    <div
      v-if="typesError"
      class="mb-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between"
      role="status"
    >
      <span>{{ typesError }}</span>
      <button
        type="button"
        class="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-semibold hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-400"
        @click="loadTypeOptions"
      >
        Muat ulang jenis
      </button>
    </div>

    <div
      v-else-if="!typesLoading && activeTypes.length === 0"
      class="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
      role="status"
    >
      Belum ada jenis absensi aktif. Buat atau aktifkan Jenis Absensi Umum sebelum menambahkan
      jadwal baru.
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="items"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari sesi atau jenis absensi..."
      add-label="Tambah Jadwal"
      :show-numbering="false"
      :show-actions="false"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
    >
      <template #filters>
        <div class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <label class="sr-only" for="filter-hari-jadwal">Filter hari</label>
          <select
            id="filter-hari-jadwal"
            v-model="selectedDay"
            class="min-h-[38px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-seulanga-primary focus:outline-none focus:ring-2 focus:ring-seulanga-primary"
            @change="handleFilterChange"
          >
            <option value="">Semua hari</option>
            <option v-for="day in DAY_OPTIONS" :key="day.id" :value="day.id">
              {{ day.name }}
            </option>
          </select>

          <label class="sr-only" for="filter-jenis-jadwal">Filter jenis absensi</label>
          <select
            id="filter-jenis-jadwal"
            v-model="selectedType"
            class="min-h-[38px] max-w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-seulanga-primary focus:outline-none focus:ring-2 focus:ring-seulanga-primary sm:max-w-[190px]"
            @change="handleFilterChange"
          >
            <option value="">Semua jenis</option>
            <option v-for="type in filterTypes" :key="type.id" :value="type.id">
              {{ type.name }}{{ type.is_active ? '' : ' (Nonaktif)' }}
            </option>
          </select>

          <label class="sr-only" for="filter-status-jadwal">Filter status</label>
          <select
            id="filter-status-jadwal"
            v-model="selectedStatus"
            class="min-h-[38px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-seulanga-primary focus:outline-none focus:ring-2 focus:ring-seulanga-primary"
            @change="handleFilterChange"
          >
            <option value="">Semua status</option>
            <option value="true">Aktif</option>
            <option value="false">Nonaktif</option>
          </select>
        </div>
      </template>

      <template #cell-jenis="{ row }">
        <div class="space-y-1">
          <div class="break-words">{{ row.jenis_absensi_umum.name }}</div>
          <span
            v-if="!row.jenis_absensi_umum.is_active"
            class="inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700"
          >
            Jenis nonaktif
          </span>
        </div>
      </template>

      <template #cell-day="{ row }">
        <span class="break-words">
          {{ formatJadwalDays(row.days_of_week) }}
        </span>
      </template>

      <template #cell-name="{ row }">
        <span class="break-words">{{ row.name }}</span>
      </template>

      <template #cell-tolerance_minutes="{ row }">
        {{ formatTolerance(row.tolerance_minutes) }}
      </template>

      <template #cell-status="{ row }">
        <span
          class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
          :class="
            !row.is_active
              ? 'bg-gray-100 text-gray-600'
              : row.jenis_absensi_umum.is_active
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
          "
        >
          {{
            !row.is_active
              ? 'Nonaktif'
              : row.jenis_absensi_umum.is_active
                ? 'Aktif'
                : 'Jenis nonaktif'
          }}
        </span>
      </template>

      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton
            :aria-label="`Edit ${row.name} untuk ${formatJadwalDays(row.days_of_week)}`"
            :title="`Edit ${row.name} untuk ${formatJadwalDays(row.days_of_week)}`"
            @click="handleEdit(row)"
          >
            <EditIcon />
          </LightButton>
          <DangerButton
            :disabled="isDeleting"
            :aria-label="`Hapus ${row.name} untuk ${formatJadwalDays(row.days_of_week)}`"
            :title="`Hapus ${row.name} untuk ${formatJadwalDays(row.days_of_week)}`"
            @click="handleDelete(row)"
          >
            <DeleteIcon />
          </DangerButton>
        </div>
      </template>
    </BaseTable>

    <Notification
      :show-notification="showNotification"
      :notification-type="notificationType"
      :notification-message="notificationMessage"
      @close="hideNotification"
    />

    <Confirmation
      :show-confirm-dialog="showConfirmDialog"
      :confirm-title="confirmTitle"
      :confirm-message="confirmMessage"
    >
      <button
        type="button"
        class="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-300"
        :disabled="isDeleting"
        @click="cancel"
      >
        Batal
      </button>
      <button
        type="button"
        class="rounded-md bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-400 disabled:cursor-not-allowed disabled:opacity-70"
        :disabled="isDeleting"
        @click="confirm"
      >
        {{ isDeleting ? 'Menghapus...' : 'Hapus' }}
      </button>
    </Confirmation>

    <JadwalAbsensiUmumFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedItem"
      :active-types="activeTypes"
      :types-loading="typesLoading"
      :types-error="typesError"
      @close="closeFormModal"
      @saved="handleSaved"
      @retry-types="loadTypeOptions"
    />
  </div>
</template>
