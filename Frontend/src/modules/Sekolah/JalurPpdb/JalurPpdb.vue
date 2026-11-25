<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { onMounted, ref } from 'vue';

import JalurPpdbFormModal from '@/modules/Sekolah/JalurPpdb/components/JalurPpdbFormModal.vue';
import JalurPpdbSyaratModal from '@/modules/Sekolah/JalurPpdb/components/JalurPpdbSyaratModal.vue';
import JalurPpdbJadwalModal from '@/modules/Sekolah/JalurPpdb/components/JalurPpdbJadwalModal.vue';

import BaseTable from '@/components/Table/BaseTable.vue';
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
import DangerButton from '@/components/Button/DangerButton.vue';
import LightButton from '@/components/Button/LightButton.vue';
import DeleteIcon from '@/components/Icons/DeleteIcon.vue';
import EditIcon from '@/components/Icons/EditIcon.vue';
import IconDetail from '@/components/Icons/IconDetail.vue';
import { IconCalendar } from '@tabler/icons-vue';
import { jalurPpdbService } from '@/service/sekolah/jalur_ppdb';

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
    label: 'Nama Jalur',
    headerClass: 'text-left w-[25%]',
    cellClass: 'text-left font-medium',
  },
  {
    key: 'description',
    label: 'Deskripsi',
    headerClass: 'text-left w-[30%]',
    cellClass: 'text-left text-sm text-gray-500',
  },
  {
    key: 'kuota',
    label: 'Kuota',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
  },
  {
    key: 'tag',
    label: 'Tag',
    headerClass: 'text-center w-[15%]',
    cellClass: 'text-center',
  },
  {
    key: 'featured',
    label: 'Unggulan',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
  },
];

interface JalurPpdb {
  id: number;
  ppdb_id: number;
  name: string;
  tag: string | null;
  tag_type: string | null;
  icon: string | null;
  description: string | null;
  kuota: number | null;
  persen: string | null;
  featured: boolean;
}

const dataJalur = ref<JalurPpdb[]>([]);
const activePpdbName = ref<string | null>(null);
const isLoading = ref(false);
const searchQuery = ref('');

const showFormModal = ref(false);
const showSyaratModal = ref(false);
const showJadwalModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedJalur = ref<JalurPpdb | null>(null);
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
    const response = await jalurPpdbService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
    );
    dataJalur.value = response.data.list;
    totalRow.value = response.data.total;
    activePpdbName.value = response.data.ppdb?.name ?? null;
  } catch (error) {
    console.error('Gagal mengambil data jalur PPDB:', error);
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
  formMode.value = 'add';
  selectedJalur.value = null;
  showFormModal.value = true;
};

const handleEdit = (row: any) => {
  formMode.value = 'edit';
  selectedJalur.value = { ...row };
  showFormModal.value = true;
};

const handleSyarat = (row: any) => {
  selectedJalur.value = { ...row };
  showSyaratModal.value = true;
};

const handleJadwal = (row: any) => {
  selectedJalur.value = { ...row };
  showJadwalModal.value = true;
};

const handleDelete = (row: any) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus jalur <strong>${row.name}</strong>?`,
    async () => {
      try {
        await jalurPpdbService.delete(row.id);
        displayNotification('Jalur PPDB berhasil dihapus', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal menghapus jalur PPDB', 'error');
        console.error('Error saat menghapus jalur PPDB:', error);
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
    <div class="mb-8 flex items-center justify-between">
      <div>
        <h1
          class="text-3xl font-black font-semibold school-theme-accent dark:text-white mb-2 uppercase tracking-tight"
        >
          Jalur PPDB
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Manajemen Jalur Penerimaan Peserta Didik Baru
        </p>
      </div>
    </div>

    <!-- Active PPDB badge -->
    <div
      v-if="activePpdbName"
      class="mb-4 inline-flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 text-xs font-semibold px-3 py-1.5 rounded-full"
    >
      <span class="w-2 h-2 bg-green-500 rounded-full inline-block"></span>
      PPDB Aktif: {{ activePpdbName }}
    </div>
    <div
      v-else-if="!isLoading"
      class="mb-4 inline-flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold px-3 py-1.5 rounded-full"
    >
      <span class="w-2 h-2 bg-amber-400 rounded-full inline-block"></span>
      Tidak ada PPDB aktif — aktifkan PPDB terlebih dahulu untuk menambahkan jalur.
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataJalur"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari jalur PPDB..."
      add-label="Tambah Jalur"
      :add-disabled="!activePpdbName"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
      :showNumbering="true"
      :showActions="false"
    >
      <template #cell-name="{ row }">
        <div class="flex items-center gap-2">
          <span v-if="row.icon" class="text-lg">{{ row.icon }}</span>
          <span class="text-sm text-gray-800 font-semibold">{{ row.name }}</span>
        </div>
      </template>

      <template #cell-description="{ row }">
        <span class="text-sm text-gray-500 line-clamp-2">{{ row.description || '-' }}</span>
      </template>

      <template #cell-kuota="{ row }">
        <div class="text-sm text-center">
          <span v-if="row.kuota !== null" class="font-semibold school-theme-accent">{{
            row.kuota
          }}</span>
          <span v-else class="text-gray-400">-</span>
          <span v-if="row.persen" class="ml-1 text-xs text-gray-400">({{ row.persen }})</span>
        </div>
      </template>

      <template #cell-tag="{ row }">
        <span
          v-if="row.tag"
          :class="[
            'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold',
            row.tag_type === 'success'
              ? 'bg-green-100 text-green-700'
              : row.tag_type === 'warning'
                ? 'bg-amber-100 text-amber-700'
                : row.tag_type === 'danger'
                  ? 'bg-red-100 text-red-700'
                  : 'bg-blue-100 text-blue-700',
          ]"
        >
          {{ row.tag }}
        </span>
        <span v-else class="text-gray-400 text-sm">-</span>
      </template>

      <template #cell-featured="{ row }">
        <span
          v-if="row.featured"
          class="school-theme-accent-soft inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold"
        >
          ⭐ Unggulan
        </span>
        <span v-else class="text-gray-300 text-sm">—</span>
      </template>

      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleJadwal(row)" title="Tambah / Edit Jadwal Pelaksanaan">
            <IconCalendar class="w-4 h-4" />
          </LightButton>
          <LightButton @click="handleSyarat(row)" title="Tambah / Edit Syarat Jalur">
            <IconDetail />
          </LightButton>
          <LightButton @click="handleEdit(row)" title="Edit Jalur">
            <EditIcon />
          </LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus Jalur">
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
    <JalurPpdbFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedJalur"
      :loading="isSubmitting"
      @close="
        showFormModal = false;
        selectedJalur = null;
      "
      @success="fetchData"
    />

    <!-- Syarat Modal -->
    <JalurPpdbSyaratModal
      :show="showSyaratModal"
      :jalur="selectedJalur"
      @close="
        showSyaratModal = false;
        selectedJalur = null;
      "
      @success="fetchData"
    />

    <!-- Jadwal Modal -->
    <JalurPpdbJadwalModal
      :show="showJadwalModal"
      :jalur="selectedJalur"
      @close="
        showJadwalModal = false;
        selectedJalur = null;
      "
      @success="fetchData"
    />
  </div>
</template>
