<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { formatDate } from '@/libs/dateFormatter';
import { galeriService } from '@/service/sekolah/galeri';
import { onMounted, ref } from 'vue';
import { IconPhoto } from '@tabler/icons-vue';

const API_URL = import.meta.env.VITE_API_URL;

// Modal Page
import GaleriFormModal from './components/GaleriFormModal.vue';
import GaleriPreviewModal from './components/GaleriPreviewModal.vue';

// Table
import BaseTable from '@/components/Table/BaseTable.vue';
// Modal
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
import SecureDeleteModal from '@/components/Modal/SecureDeleteModal.vue';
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

// Definisi Kolom Tabel
const tableColumns = [
  {
    key: 'title',
    label: 'Galeri',
    headerClass: 'text-left w-[30%] pl-6',
    cellClass: 'text-left pl-6',
  },
  {
    key: 'photos',
    label: 'Pratinjau Foto',
    headerClass: 'text-left w-[40%]',
    cellClass: 'text-left py-3',
  },
  {
    key: 'created_at',
    label: 'Tanggal Dibuat',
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

const dataGaleri = ref([]);
const isLoading = ref(false);

const showFormModal = ref(false);
const showPreviewModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedData = ref(null);
const selectedPreviewData = ref(null);
const isSubmitting = ref(false);
const searchQuery = ref('');

// Delete Safeguard State
const showDeleteModal = ref(false);
const galeriToDelete = ref<any>(null);
const isDeleting = ref(false);

const imageErrors = ref<Record<number, boolean>>({});

const handleImageError = (id: number) => {
  imageErrors.value[id] = true;
};

// Pagination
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
    const response = await galeriService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
    );
    dataGaleri.value = response.data.list;
    totalRow.value = response.data.total;
  } catch (error) {
    console.error('Gagal mengambil data galeri:', error);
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
  selectedData.value = null;
  showFormModal.value = true;
};

const handlePreview = (row: any) => {
  selectedPreviewData.value = row;
  showPreviewModal.value = true;
};

const handleEdit = (row: any) => {
  formMode.value = 'edit';
  selectedData.value = { ...row };
  showFormModal.value = true;
};

const handleDelete = (row: any) => {
  galeriToDelete.value = row;
  showDeleteModal.value = true;
};

const confirmDeleteSafe = async () => {
  try {
    isDeleting.value = true;
    await galeriService.delete(galeriToDelete.value.id);
    displayNotification('Galeri berhasil dihapus secara permanen', 'success');
    showDeleteModal.value = false;
    galeriToDelete.value = null;
    fetchData();
  } catch (error) {
    displayNotification('Gagal menghapus galeri', 'error');
  } finally {
    isDeleting.value = false;
  }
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
          Galeri Sekolah
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Manajemen Foto dan Dokumentasi Kegiatan
        </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataGaleri"
      :loading="isLoading"
      :pagination="paginationProps"
      :show-add="true"
      add-label="Tambah Galeri"
      :show-search="true"
      :show-numbering="true"
      :show-actions="false"
      search-placeholder="Cari judul galeri..."
      @add="handleAdd"
      @search="fetchData"
      @page-change="pageNow"
    >
      <!-- Kolom Judul & Deskripsi -->
      <template #cell-title="{ row }">
        <div class="flex flex-col py-2">
          <span class="text-sm font-bold text-indigo-900 mb-1">
            {{ row.title }}
          </span>
          <span class="text-xs text-gray-500 line-clamp-2 leading-relaxed">
            {{ row.description || '-' }}
          </span>
        </div>
      </template>

      <!-- Kolom Foto (Thumbnail) -->
      <template #cell-photos="{ row }">
        <div
          class="flex flex-wrap gap-2 items-center cursor-pointer hover:bg-gray-50 p-2 -ml-2 rounded-lg transition-colors group"
          @click="handlePreview(row)"
          title="Klik untuk melihat foto"
        >
          <div
            v-for="(photo, index) in row.imagePhoto?.slice(0, 4) || []"
            :key="photo.id"
            class="w-12 h-12 rounded-lg overflow-hidden border border-gray-200 shadow-sm relative group-hover:shadow-md transition-all bg-gray-100 flex items-center justify-center"
          >
            <img
              v-if="!imageErrors[photo.id]"
              :src="API_URL + photo.file_path"
              :alt="photo.name"
              class="w-full h-full object-cover"
              loading="lazy"
              @error="handleImageError(photo.id)"
            />
            <div
              v-else
              class="w-full h-full flex items-center justify-center bg-blue-50 text-blue-500"
              title="Image Not Found"
            >
              <IconPhoto class="w-6 h-6 opacity-60" />
            </div>
          </div>

          <div
            v-if="(row.imagePhoto?.length || 0) > 4"
            class="w-12 h-12 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-600 shadow-sm group-hover:bg-indigo-100 transition-colors"
          >
            +{{ row.imagePhoto.length - 4 }}
          </div>

          <div
            v-if="!row.imagePhoto || row.imagePhoto.length === 0"
            class="text-xs text-gray-400 italic py-2"
          >
            Belum ada foto yang diupload
          </div>
        </div>
      </template>

      <!-- Kolom Tanggal -->
      <template #cell-created_at="{ row }">
        <span
          class="text-xs font-medium text-gray-500 bg-gray-50 px-2 py-1 rounded-md border border-gray-100"
        >
          {{ formatDate(row.created_at) }}
        </span>
      </template>

      <!-- Kolom Aksi -->
      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleEdit(row)" title="Edit Galeri">
            <EditIcon></EditIcon>
          </LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus Galeri">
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
    <GaleriFormModal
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

    <!-- Preview Modal -->
    <GaleriPreviewModal
      :show="showPreviewModal"
      :data="selectedPreviewData"
      @close="
        showPreviewModal = false;
        selectedPreviewData = null;
      "
    />

    <!-- Secure Delete Modal -->
    <SecureDeleteModal
      :show="showDeleteModal"
      title="Hapus Galeri Permanen"
      :expected-text="galeriToDelete?.title || ''"
      :warning-message-html="`Anda akan menghapus galeri <strong>&quot;${galeriToDelete?.title}&quot;</strong> beserta seluruh foto di dalamnya secara permanen. Tindakan ini tidak dapat dibatalkan.`"
      :loading="isDeleting"
      @close="showDeleteModal = false"
      @submit="confirmDeleteSafe"
    />
  </div>
</template>
