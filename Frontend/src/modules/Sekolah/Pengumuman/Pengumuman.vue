<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { pengumumanService } from '@/service/sekolah/pengumuman';
import * as Icons from '@tabler/icons-vue';
import { onMounted, ref } from 'vue';

// Modal Page
import PengumumanFormModal from './components/PengumumanFormModal.vue';

// Table
import BaseTable from '@/components/Table/BaseTable.vue';
// Modal
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
// Button
import DangerButton from '@/components/Button/DangerButton.vue';
import LightButton from '@/components/Button/LightButton.vue';
import SuccessButton from '@/components/Button/SuccessButton.vue';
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

const tableColumns = [
  {
    key: 'icon',
    label: 'Icon',
    headerClass: 'text-left w-[8%] pl-4',
    cellClass: 'text-left pl-4',
  },
  {
    key: 'title',
    label: 'Judul Pengumuman',
    headerClass: 'text-left w-[35%]',
    cellClass: 'text-left font-medium',
  },
  {
    key: 'status',
    label: 'Status',
    headerClass: 'text-center w-[12%]',
    cellClass: 'text-center',
  },
  {
    key: 'date_label',
    label: 'Label Tanggal',
    headerClass: 'text-left w-[15%]',
    cellClass: 'text-left text-xs',
  },
  {
    key: 'expiry_at',
    label: 'Berlaku S/D',
    headerClass: 'text-center w-[15%]',
    cellClass: 'text-center text-xs',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[15%]',
    cellClass: 'text-center',
  },
];

const data = ref<any[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');
const selectedStatus = ref('');

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selected = ref<any | null>(null);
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
    const response = await pengumumanService.getAll(
      searchQuery.value,
      selectedStatus.value || undefined,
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

const getIcon = (iconName: string) => {
  return (Icons as any)[iconName] || Icons.IconBell;
};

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

const handleDelete = (row: any) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus pengumuman <strong>${row.title}</strong>?`,
    async () => {
      try {
        await pengumumanService.delete(row.id);
        displayNotification('Pengumuman berhasil dihapus', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal menghapus pengumuman', 'error');
        console.error('Error saat menghapus pengumuman:', error);
      }
    },
  );
};

const handlePublish = async (row: any) => {
  try {
    await pengumumanService.publish(row.id);
    displayNotification('Pengumuman berhasil dipublish', 'success');
    fetchData();
  } catch (error) {
    displayNotification('Gagal mempublish pengumuman', 'error');
  }
};

const handleArchive = async (row: any) => {
  try {
    await pengumumanService.archive(row.id);
    displayNotification('Pengumuman berhasil diarsipkan', 'success');
    fetchData();
  } catch (error) {
    displayNotification('Gagal mengarsipkan pengumuman', 'error');
  }
};

const formatDate = (dateString?: string) => {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

onMounted(() => {
  fetchData();
});
</script>

<template>
  <div class="px-8 py-6 font-poppins">
    <div class="mb-10">
      <h1
        class="text-3xl text-[#0f2155] dark:text-white mb-2 uppercase tracking-tight font-semibold"
      >
        Pengumuman Sekolah
      </h1>
      <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
        Manajemen Pengumuman dan Informasi Penting Sekolah
      </p>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="data"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari Pengumuman..."
      add-label="Tambah Pengumuman"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
    >
      <template #filters>
        <div class="flex items-center gap-3">
          <div class="h-6 w-[1px] bg-gray-200 hidden sm:block mx-1"></div>
          <div class="relative group flex items-center">
            <div
              class="absolute left-3 text-gray-400 group-focus-within:text-seulanga-navy pointer-events-none transition-colors"
            >
              <font-awesome-icon icon="fa-solid fa-filter" class="text-sm" />
            </div>
            <select
              v-model="selectedStatus"
              @change="fetchData"
              class="pl-9 pr-8 py-3.5 text-xs font-semibold uppercase tracking-wider bg-white border border-gray-200 rounded-xl outline-none focus:border-seulanga-navy focus:ring-4 focus:ring-seulanga-navy/5 transition-all min-w-[180px] appearance-none cursor-pointer hover:border-gray-300"
            >
              <option value="">Semua Status</option>
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
              <option value="ARCHIVED">Archived</option>
            </select>
            <div class="absolute right-3 text-gray-400 pointer-events-none">
              <font-awesome-icon icon="fa-solid fa-chevron-down" class="text-[10px]" />
            </div>
          </div>
        </div>
      </template>

      <template #cell-icon="{ row }">
        <div
          class="w-10 h-10 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg flex items-center justify-center text-indigo-600 dark:text-indigo-400"
        >
          <component :is="getIcon(row.icon)" size="20" />
        </div>
      </template>

      <template #cell-status="{ row }">
        <span
          :class="[
            'px-2 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase',
            row.status === 'PUBLISHED'
              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
              : row.status === 'DRAFT'
                ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                : 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
          ]"
        >
          {{ row.status }}
        </span>
      </template>

      <template #cell-date_label="{ row }">
        <span class="text-gray-600 dark:text-gray-400 font-medium">{{
          row.date_label || '-'
        }}</span>
      </template>

      <template #cell-expiry_at="{ row }">
        <span class="text-gray-500">{{ formatDate(row.expiry_at) }}</span>
      </template>

      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <SuccessButton v-if="row.status === 'DRAFT'" @click="handlePublish(row)" title="Publish">
            <font-awesome-icon icon="fa-solid fa-paper-plane" size="xs" />
          </SuccessButton>
          <LightButton
            v-if="row.status === 'PUBLISHED'"
            @click="handleArchive(row)"
            title="Arsipkan"
          >
            <font-awesome-icon icon="fa-solid fa-box-archive" size="xs" />
          </LightButton>

          <LightButton @click="handleEdit(row)" title="Edit">
            <EditIcon size="16"></EditIcon>
          </LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus">
            <DeleteIcon size="16" />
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
    <PengumumanFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selected"
      :loading="isSubmitting"
      @close="showFormModal = false"
      @success="fetchData"
    />
  </div>
</template>
