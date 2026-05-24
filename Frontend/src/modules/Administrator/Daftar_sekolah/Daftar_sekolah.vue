<script setup lang="ts">
import { IconPhoto } from '@tabler/icons-vue';

import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { sekolahService } from '@/service/administrator/sekolah';
import { onMounted, ref } from 'vue';

// Modal Page
import SekolahFormModal from './components/SekolahFormModal.vue';
import SekolahMetaModal from './components/SekolahMetaModal.vue';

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
import MoneyIcon from '@/components/Icons/IconMoney.vue';
import MetaIcon from '@/components/Icons/MetaIcon.vue';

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
  { key: 'logo', label: 'Logo', headerClass: 'text-center w-[5%]', cellClass: 'text-center' },
  {
    key: 'name',
    label: 'Nama Sekolah',
    headerClass: 'text-center w-[20%]',
    cellClass: 'text-center',
  },
  { key: 'alamat', label: 'Alamat', headerClass: 'text-center w-[25%]', cellClass: 'text-center' },
  {
    key: 'subscription',
    label: 'Berlangganan',
    headerClass: 'text-center w-[35%]',
    cellClass: 'text-center',
  },
  {
    key: 'theme_path',
    label: 'Theme Path',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[5%]',
    cellClass: 'text-center',
  },
];

interface Subscription {
  subscription_start_at: string;
  subscription_end_at: string;
}

interface Sekolah {
  id: number;
  uuid: string;
  logo?: string | null;
  username: string;
  name: string;
  alamat?: string | null;
  subscription: Subscription;
  theme_path: string;
}

const dataSekolah = ref<Sekolah[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedSekolah = ref<Sekolah | null>(null);
const isSubmitting = ref(false);

// Meta Modal State
const showMetaModal = ref(false);
const selectedMetaSekolah = ref<Sekolah | null>(null);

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
    dataSekolah.value = response.data.list;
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
  selectedSekolah.value = null;
  showFormModal.value = true;
};

const handleEdit = (row: any) => {
  formMode.value = 'edit';
  selectedSekolah.value = { ...row };
  showFormModal.value = true;
};

const handleRenewSubscription = (row: number) => {};

const handleEditMeta = (row: Sekolah) => {
  selectedMetaSekolah.value = { ...row };
  showMetaModal.value = true;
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
        <h1 class="text-3xl font-bold font-black text-[#0f2155]">Daftar Sekolah</h1>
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
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
    >
      <!-- Custom Rendering untuk Cell Logo -->
      <template #cell-logo="{ value }">
        <div class="flex justify-center">
          <img
            v-if="value"
            :src="`${BASE_URL}/public/sekolah/${value}`"
            alt="Logo"
            class="h-10 w-10 min-w-[2.5rem] object-cover"
          />

          <div
            v-else
            class="h-10 w-10 bg-gray-100 rounded-full flex items-center justify-center border border-gray-200"
          >
            <IconPhoto class="text-gray-400" />
          </div>
        </div>
      </template>

      <!-- Custom Rendering untuk Cell Subscription Start -->
      <template #cell-subscription="{ value }">
        <table class="w-full border-collapse bg-white bg-transparent text-sm">
          <body>
            <tr>
              <td class="px-1 text-sm py-1 w-[35%] bg-white bg-transparent text-left">
                Mulai Berlangganan
              </td>
              <td class="px-1 text-sm py-1 w-[1%] bg-white bg-transparent">:</td>
              <td class="px-1 text-sm py-1 bg-white bg-transparent text-left">
                {{ value.subscription_start_at }}
              </td>
            </tr>
            <tr>
              <td class="px-1 text-sm py-1 w-[35%] bg-white bg-transparent text-left">
                Akhir Berlangganan
              </td>
              <td class="px-1 text-sm py-1 w-[1%] bg-white bg-transparent">:</td>
              <td
                class="px-1 text-sm py-1 bg-white bg-transparent text-left group-hover:text-seulanga-navy transition-colors"
              >
                {{ value.subscription_end_at }}
              </td>
            </tr>
          </body>
        </table>
      </template>
      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleRenewSubscription(row.id)" title="Perpanjang langganan sekolah"
            ><MoneyIcon></MoneyIcon
          ></LightButton>
          <LightButton @click="handleEditMeta(row)" title="Edit Meta Konten"
            ><MetaIcon
          /></LightButton>
          <LightButton @click="handleEdit(row)" title="Edit Sekolah"
            ><EditIcon></EditIcon
          ></LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus Sekolah"
            ><DeleteIcon
          /></DangerButton>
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
    <SekolahFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedSekolah"
      :loading="isSubmitting"
      @close="
        showFormModal = false;
        fetchData();
        selectedSekolah = null;
      "
    />

    <!-- Meta Modal -->
    <SekolahMetaModal
      :show="showMetaModal"
      :sekolah="selectedMetaSekolah"
      @close="
        showMetaModal = false;
        selectedMetaSekolah = null;
      "
      @saved="fetchData"
    />
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Playfair Display', serif;
}
</style>
