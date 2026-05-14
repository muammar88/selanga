<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { onMounted, ref } from 'vue';

// Modal Page
import GrupFormModal from '@/modules/Sekolah/Grup/components/GrupFormModal.vue';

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
import { grupService } from '@/service/sekolah/grup';
import { get_main_data } from '@/service/sekolah';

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
    key: 'grup_info',
    label: 'Nama Grup',
    headerClass: 'text-left w-[30%] pl-4',
    cellClass: 'text-left pl-4',
  },
  {
    key: 'grup_access',
    label: 'Akses Menu Utama',
    headerClass: 'text-left w-[40%] pl-4',
    cellClass: 'text-left pl-4',
  },
  {
    key: 'updated_at',
    label: 'Tanggal Diperbarui',
    headerClass: 'text-center w-[20%] pl-4',
    cellClass: 'text-center pl-4',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
  },
];

interface Grup {
  id: number;
  name: string;
  access?: any;
}

const dataGrup = ref<Grup[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedGrup = ref<Grup | null>(null);
const isSubmitting = ref(false);

const menusMap = ref<Record<number, string>>({});

// Inisialisasi Composable Pagination
const { currentPage, totalPages, pages, totalRow, pageNow, perPage } = usePagination(
  () => fetchData(),
  { perPage: 10, totalRow: 0 },
);

const loadMenuMap = async () => {
  try {
    const res = await get_main_data();
    const menus = res.data.menus || [];
    const map: Record<number, string> = {};
    menus.forEach((m: any) => {
      map[m.id] = m.name;
    });
    menusMap.value = map;
  } catch (error) {
    console.error('Gagal mengambil referensi menu untuk tabel');
  }
};

const fetchData = async (keyword?: string | Event) => {
  if (typeof keyword === 'string') {
    searchQuery.value = keyword;
    currentPage.value = 1;
  }

  isLoading.value = true;
  try {
    const response = await grupService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
    );
    dataGrup.value = response.data.list;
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
  selectedGrup.value = null;
  showFormModal.value = true;
};

const handleEdit = (row: any) => {
  formMode.value = 'edit';
  selectedGrup.value = { ...row };
  showFormModal.value = true;
};

const handleDelete = (row: any) => {
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus grup <strong>${row.name}</strong>?`,
    async () => {
      try {
        await grupService.delete(row.id);
        displayNotification('Grup berhasil dihapus', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal menghapus grup', 'error');
        console.error('Error saat menghapus grup:', error);
      }
    },
  );
};

onMounted(async () => {
  await loadMenuMap();
  await fetchData();
});
</script>

<template>
  <div class="px-8 py-6">
    <div class="mb-10 flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-black text-[#0f2155] dark:text-white mb-2 uppercase tracking-tight font-semibold">
        Daftar Grup
      </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
        Manajemen Data Grup Akses
      </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataGrup"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari data grup..."
      add-label="Tambah Grup"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
    >
      <!-- Kolom Nama -->
      <template #cell-grup_info="{ row }">
        <div class="flex items-center gap-4 py-2">
          <div class="flex flex-col flex-1 truncate">
            <span class="text-sm font-semibold text-gray-800">{{ row.name }}</span>
          </div>
        </div>
      </template>

      <!-- Kolom Akses Menu -->
      <template #cell-grup_access="{ row }">
        <div class="flex items-center gap-1.5 py-2 flex-wrap">
          <template v-if="row.access?.menus && row.access.menus.length > 0">
            <span 
              v-for="menuId in row.access.menus" 
              :key="menuId" 
              class="px-2 py-0.5 bg-seulanga-blue/10 text-seulanga-blue text-[10px] font-bold rounded shadow-sm border border-seulanga-blue/20"
            >
              {{ menusMap[menuId] || 'Menu ' + menuId }}
            </span>
          </template>
          <span v-else class="text-xs text-gray-400 italic">Tidak ada akses dikonfigurasi</span>
        </div>
      </template>

      <!-- Kolom Update at -->
      <template #cell-updated_at="{ row }">
        <div class="flex items-center justify-center gap-4 py-2">
          <div class="flex flex-col flex-1 truncate text-center">
            <span class="text-sm text-gray-800">{{ row.updated_at }}</span>
          </div>
        </div>
      </template>

      <!-- Kolom Action -->
      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton @click="handleEdit(row)" title="Edit Grup"
            ><EditIcon></EditIcon
          ></LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus Grup"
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
    <GrupFormModal
      v-if="showFormModal"
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedGrup"
      :loading="isSubmitting"
      @close="
        showFormModal = false;
        fetchData();
        selectedGrup = null;
      "
    />
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Playfair Display', serif;
}
</style>
