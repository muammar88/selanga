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
import { onMounted, ref } from 'vue';
import JenisAbsensiUmumFormModal from './components/JenisAbsensiUmumFormModal.vue';
import { escapeHtml, getApiErrorMessage } from './jenis-absensi-umum.utils';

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
    key: 'name',
    label: 'Nama',
    headerClass: 'w-[24%] text-left',
    cellClass: 'text-left font-semibold text-gray-800',
  },
  {
    key: 'description',
    label: 'Deskripsi',
    headerClass: 'w-[32%] text-left',
    cellClass: 'text-left max-w-xs',
  },
  {
    key: 'status',
    label: 'Status',
    headerClass: 'w-[12%] text-center',
    cellClass: 'text-center',
  },
  {
    key: 'updated_at',
    label: 'Tanggal Diperbarui',
    headerClass: 'w-[20%] text-center',
    cellClass: 'text-center text-xs text-gray-500',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'w-[12%] text-center',
    cellClass: 'text-center',
  },
];

const items = ref<JenisAbsensiUmum[]>([]);
const searchQuery = ref('');
const isLoading = ref(false);
const loadError = ref('');
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedItem = ref<JenisAbsensiUmum | null>(null);
const isDeleting = ref(false);
let requestSequence = 0;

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

async function fetchData(keyword?: string | Event): Promise<boolean> {
  if (typeof keyword === 'string') {
    searchQuery.value = keyword;
    currentPage.value = 1;
  }

  const sequence = ++requestSequence;
  isLoading.value = true;
  loadError.value = '';

  try {
    const response = await jenisAbsensiUmumService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
    );

    if (sequence === requestSequence) {
      items.value = response.data.list;
      totalRow.value = response.data.total;
    }
    return true;
  } catch (error) {
    if (sequence === requestSequence) {
      loadError.value = getApiErrorMessage(error, 'Daftar jenis absensi umum gagal dimuat.');
    }
    return false;
  } finally {
    if (sequence === requestSequence) {
      isLoading.value = false;
    }
  }
}

function handleAdd() {
  formMode.value = 'add';
  selectedItem.value = null;
  showFormModal.value = true;
}

function handleEdit(row: JenisAbsensiUmum) {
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

function handleDelete(row: JenisAbsensiUmum) {
  if (isDeleting.value) {
    return;
  }

  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus jenis absensi umum <strong>${escapeHtml(row.name)}</strong>?`,
    async () => {
      if (isDeleting.value) {
        return;
      }

      isDeleting.value = true;
      try {
        await jenisAbsensiUmumService.delete(row.id);

        if (items.value.length === 1 && currentPage.value > 1) {
          currentPage.value -= 1;
        }

        const refreshed = await fetchData();
        displayNotification(
          refreshed
            ? 'Jenis absensi umum berhasil dihapus.'
            : 'Jenis absensi umum berhasil dihapus, tetapi daftar gagal dimuat ulang.',
          refreshed ? 'success' : 'warning',
          refreshed ? 2000 : 5000,
        );
      } catch (error) {
        displayNotification(
          getApiErrorMessage(error, 'Gagal menghapus jenis absensi umum.'),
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
  fetchData();
});
</script>

<template>
  <div class="px-4 py-6 sm:px-8">
    <div class="mb-8 sm:mb-10">
      <h1
        class="mb-2 text-2xl font-semibold uppercase tracking-tight school-theme-accent sm:text-3xl dark:text-white"
      >
        Jenis Absensi Umum
      </h1>
      <p class="text-xs font-medium uppercase tracking-[0.2em] text-gray-400">
        Pengelolaan Kategori Kegiatan Absensi Sekolah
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

    <BaseTable
      :columns="tableColumns"
      :data="items"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari jenis absensi..."
      add-label="Tambah Jenis Absensi"
      :show-numbering="false"
      :show-actions="false"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
    >
      <template #cell-description="{ row }">
        <span v-if="row.description" class="line-clamp-2 break-words">
          {{ row.description }}
        </span>
        <span v-else class="text-gray-300" aria-label="Tidak ada deskripsi"> &mdash; </span>
      </template>

      <template #cell-status="{ row }">
        <span
          class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
          :class="row.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'"
        >
          {{ row.is_active ? 'Aktif' : 'Nonaktif' }}
        </span>
      </template>

      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton
            :aria-label="`Edit ${row.name}`"
            :title="`Edit ${row.name}`"
            @click="handleEdit(row)"
          >
            <EditIcon />
          </LightButton>
          <DangerButton
            :disabled="isDeleting"
            :aria-label="`Hapus ${row.name}`"
            :title="`Hapus ${row.name}`"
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

    <JenisAbsensiUmumFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedItem"
      @close="closeFormModal"
      @saved="handleSaved"
    />
  </div>
</template>
