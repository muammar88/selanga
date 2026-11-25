<script setup lang="ts">
import { IconPhoto, IconStarFilled } from '@tabler/icons-vue';

import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { API_URL } from '@/config/config';
import { formatDate } from '@/libs/dateFormatter';
import { daftarBeritaService } from '@/service/sekolah/daftar_berita';
import { onMounted, ref } from 'vue';

const imageErrors = ref<Record<number, boolean>>({});

const handleImageError = (id: number) => {
  imageErrors.value[id] = true;
};

// Modal Page
import DaftarBeritaFormModal from './components/DaftarBeritaFormModal.vue';

// Table
import BaseTable from '@/components/Table/BaseTable.vue';
// Modal
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
// Button
import DangerButton from '@/components/Button/DangerButton.vue';
import LightButton from '@/components/Button/LightButton.vue';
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
    key: 'thumbnail',
    label: 'Thumbnail',
    headerClass: 'text-left w-[10%] pl-4',
    cellClass: 'text-left pl-4',
  },
  {
    key: 'title',
    label: 'Judul Berita',
    headerClass: 'text-left w-[35%] pl-2',
    cellClass: 'text-left font-medium pl-2',
  },
  {
    key: 'status',
    label: 'Status',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
  },
  {
    key: 'tags',
    label: 'Tags',
    headerClass: 'text-left w-[20%]',
    cellClass: 'text-left',
  },
  {
    key: 'published_at',
    label: 'Tanggal Tayang',
    headerClass: 'text-center w-[15%]',
    cellClass: 'text-center',
  },
  {
    key: 'created_at',
    label: 'Tanggal Dibuat',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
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
    const response = await daftarBeritaService.getAll(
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
    `Apakah Anda yakin ingin menghapus berita <strong>${row.title}</strong>?`,
    async () => {
      try {
        await daftarBeritaService.delete(row.id);
        displayNotification('Berita berhasil dihapus', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal menghapus berita', 'error');
        console.error('Error saat menghapus berita:', error);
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
        class="text-3xl school-theme-accent dark:text-white mb-2 uppercase tracking-tight font-semibold"
      >
        Daftar Berita
      </h1>
      <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
        Manajemen Berita dan Informasi Sekolah
      </p>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="data"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari Berita..."
      add-label="Tambah Berita Baru"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
    >
      <template #cell-thumbnail="{ row }">
        <div class="w-16 h-10 bg-gray-200 rounded overflow-hidden flex items-center justify-center relative">
          <img
            v-if="row.thumbnail_url && !imageErrors[row.id]"
            :src="`${API_URL}${row.thumbnail_url}`"
            alt="thumbnail"
            class="w-full h-full object-cover"
            @error="handleImageError(row.id)"
          />
          <div v-else-if="row.thumbnail_url && imageErrors[row.id]" class="w-full h-full flex items-center justify-center bg-blue-50 text-blue-500" title="Image Not Found">
            <IconPhoto class="w-4 h-4 opacity-60" />
          </div>
          <IconPhoto v-else class="text-gray-400 w-4 h-4" />
        </div>
      </template>
      <template #cell-title="{ row }">
        <div class="flex flex-col gap-1 py-1">
          <div class="flex items-center gap-2">
            <span class="text-sm text-indigo-950 font-bold leading-tight line-clamp-2">
              {{ row.title }}
            </span>
          </div>
          <div v-if="row.is_unggulan" class="flex">
            <span
              class="px-1.5 py-0.5 rounded text-[9px] font-black bg-amber-50 text-amber-600 border border-amber-200 flex items-center gap-1 leading-none"
            >
              <IconStarFilled class="text-[8px]" />
              UNGGULAN
            </span>
          </div>
        </div>
      </template>

      <template #cell-status="{ row }">
        <span
          :class="[
            'px-2 py-1 rounded-full text-xs font-medium',
            row.status === 'PUBLISHED'
              ? 'bg-green-100 text-green-800'
              : row.status === 'DRAFT'
                ? 'bg-yellow-100 text-yellow-800'
                : 'bg-gray-100 text-gray-800',
          ]"
        >
          {{ row.status }}
        </span>
      </template>

      <template #cell-tags="{ row }">
        <div class="flex flex-wrap gap-1">
          <span
            v-for="bt in row.berita_tags"
            :key="bt.tag.id"
            class="px-2 py-0.5 bg-blue-50 text-blue-600 rounded text-[10px] font-bold whitespace-nowrap"
          >
            #{{ bt.tag.name }}
          </span>
          <span v-if="!row.berita_tags?.length" class="text-gray-400 text-xs">-</span>
        </div>
      </template>

      <template #cell-published_at="{ row }">
        <span class="text-xs font-medium text-blue-600">{{ formatDate(row.published_at) }}</span>
      </template>

      <template #cell-created_at="{ row }">
        <span class="text-xs text-gray-600">{{ formatDate(row.created_at) }}</span>
      </template>

      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleEdit(row)" title="Edit Berita">
            <EditIcon></EditIcon>
          </LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus Berita">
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
    <DaftarBeritaFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selected"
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
