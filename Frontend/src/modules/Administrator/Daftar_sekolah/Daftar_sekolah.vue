<script setup lang="ts">
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
import BaseTable from '@/components/Table/BaseTable.vue';
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { sekolahService } from '@/service/administrator/sekolah';
import { onMounted, ref } from 'vue';
import SekolahFormModal from './components/SekolahFormModal.vue';

const BASE_URL = import.meta.env.VITE_API_URL;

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
  { key: 'logo', label: 'Logo', headerClass: 'text-center', cellClass: 'text-center' },
  { key: 'username', label: 'Username' },
  { key: 'name', label: 'Nama Sekolah' },
  { key: 'alamat', label: 'Alamat' },
  { key: 'subscription_start_at', label: 'Tanggal Berlangganan', cellClass: 'text-center' },
  { key: 'subscription_end_at', label: 'Tanggal Berakhir', cellClass: 'text-center' },
];

interface Sekolah {
  id: number;
  uuid: string;
  logo?: string | null;
  username: string;
  name: string;
  alamat?: string | null;
  subscription_start_at?: string | null;
  subscription_end_at?: string | null;
}

const dataSekolah = ref<Sekolah[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedSekolah = ref<Sekolah | null>(null);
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
    const response = await sekolahService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
    );
    dataSekolah.value = response.data;
    totalRow.value = response.total;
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
  selectedSekolah.value = null;
  showFormModal.value = true;
};

const handleEdit = (row: any) => {
  formMode.value = 'edit';
  selectedSekolah.value = { ...row };
  showFormModal.value = true;
};

const handleFormSubmit = async (formData: FormData) => {
  isSubmitting.value = true;
  try {
    if (formMode.value === 'add') {
      await sekolahService.create(formData);
      displayNotification('Sekolah baru berhasil ditambahkan', 'success');
    } else {
      await sekolahService.update(selectedSekolah.value!.id.toString(), formData);
      displayNotification('Data sekolah berhasil diperbarui', 'success');
    }
    showFormModal.value = false;
    fetchData(); // Reload data
  } catch (error) {
    console.error('Submit error:', error);
    displayNotification('Gagal menyimpan data sekolah', 'error');
  } finally {
    isSubmitting.value = false;
  }
};

const handleDelete = (row: any) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus sekolah <strong>${row.name}</strong>?`,
    async () => {
      try {
        await sekolahService.delete(row.id);
        displayNotification('Sekolah berhasil dihapus', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal menghapus sekolah', 'error');
        console.error('Error saat menghapus sekolah:', error);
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
    <div class="mb-6 flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-display font-black text-[#0f2155]">Daftar Sekolah</h1>
        <p class="text-xs text-gray-400 font-bold uppercase tracking-[0.2em] mt-1">
          Manajemen Data Sekolahan
        </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataSekolah"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari data sekolah..."
      add-label="Tambah Sekolah"
      @search="fetchData"
      @add="handleAdd"
      @edit="handleEdit"
      @delete="handleDelete"
      @page-change="pageNow"
    >
      <!-- Custom Rendering untuk Cell Logo -->
      <template #cell-logo="{ value }">
        <div class="flex justify-center">
          <img
            v-if="value"
            :src="`${BASE_URL}/public/sekolah/${value}`"
            alt="Logo"
            class="h-10 w-10 min-w-[2.5rem] rounded-full object-cover border border-gray-200 shadow-sm"
          />
          <div
            v-else
            class="h-10 w-10 bg-gray-100 rounded-full flex items-center justify-center border border-gray-200"
          >
            <font-awesome-icon icon="fa-solid fa-image" class="text-gray-400" />
          </div>
        </div>
      </template>

      <!-- Custom Rendering untuk Cell Subscription Start -->
      <template #cell-subscription_start_at="{ value }">
        {{ $formatDate(value, 'DD MMMM YYYY') }}
      </template>

      <!-- Custom Rendering untuk Cell Subscription End -->
      <template #cell-subscription_end_at="{ value }">
        {{ $formatDate(value, 'DD MMMM YYYY') }}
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
    <SekolahFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedSekolah"
      :loading="isSubmitting"
      @close="showFormModal = false"
      @submit="handleFormSubmit"
    />
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Playfair Display', serif;
}
</style>
