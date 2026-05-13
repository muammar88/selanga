<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { agendaSekolahService } from '@/service/sekolah/agenda_sekolah';
import { onMounted, ref } from 'vue';

// Modal Page
import AgendaSekolahFormModal from './components/AgendaSekolahFormModal.vue';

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

const confirmButtonsType = ref('delete');

const tableColumns = [
  {
    key: 'title',
    label: 'Judul Agenda',
    headerClass: 'text-left w-[20%] pl-4',
    cellClass: 'text-left pl-4',
  },
  {
    key: 'start_date',
    label: 'Waktu Mulai',
    headerClass: 'text-center w-[15%]',
    cellClass: 'text-center',
  },
  {
    key: 'end_date',
    label: 'Waktu Selesai',
    headerClass: 'text-center w-[15%]',
    cellClass: 'text-center',
  },
  {
    key: 'status',
    label: 'Status',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
  },
  {
    key: 'tags',
    label: 'Tag',
    headerClass: 'text-center w-[15%]',
    cellClass: 'text-center',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[25%]',
    cellClass: 'text-center',
  },
];

interface Agenda {
  id: number;
  title: string;
  description?: string;
  location?: string;
  start_date: string;
  end_date?: string;
  is_all_day: boolean;
  is_active: boolean;
}

const data = ref<Agenda[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selected = ref<Agenda | null>(null);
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
    const response = await agendaSekolahService.getAll(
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
  confirmButtonsType.value = 'delete';
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus agenda <strong>${row.title}</strong>?`,
    async () => {
      try {
        await agendaSekolahService.delete(row.id);
        displayNotification('Agenda berhasil dihapus', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal menghapus agenda', 'error');
        console.error('Error saat menghapus agenda:', error);
      }
    },
  );
};

const handleToggleStatus = (row: Agenda) => {
  const action = row.is_active ? 'nonaktifkan' : 'aktifkan';
  confirmButtonsType.value = row.is_active ? 'disable' : 'activate';
  displayConfirmation(
    `Konfirmasi ${row.is_active ? 'Nonaktifkan' : 'Aktifkan'}`,
    `Apakah Anda yakin ingin ${action} agenda <strong>${row.title}</strong>?`,
    async () => {
      try {
        if (row.is_active) {
          await agendaSekolahService.disable(row.id);
        } else {
          await agendaSekolahService.activate(row.id);
        }
        displayNotification(
          `Agenda berhasil di${row.is_active ? 'nonaktifkan' : 'aktifkan'}`,
          'success',
        );
        fetchData();
      } catch (error) {
        displayNotification(`Gagal ${action} agenda`, 'error');
        console.error(`Error saat ${action} agenda:`, error);
      }
    },
  );
};

const handleEndAgenda = (row: Agenda) => {
  confirmButtonsType.value = 'end';
  displayConfirmation(
    'Konfirmasi Akhiri Agenda',
    `Apakah Anda yakin ingin mengakhiri agenda <strong>${row.title}</strong> sekarang?`,
    async () => {
      try {
        await agendaSekolahService.end(row.id);
        displayNotification('Agenda berhasil diakhiri', 'success');
        fetchData();
      } catch (error) {
        displayNotification('Gagal mengakhiri agenda', 'error');
        console.error('Error saat mengakhiri agenda:', error);
      }
    },
  );
};

const formatDate = (dateString?: string) => {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

onMounted(() => {
  fetchData();
});
</script>

<template>
  <div class="px-8 py-6">
    <div class="mb-10">
      <h1 class="text-3xl text-[#0f2155] dark:text-white mb-2 uppercase tracking-tight font-semibold">
        Agenda Sekolah
      </h1>
      <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
        Manajemen Agenda dan Kegiatan Sekolah
      </p>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="data"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari Agenda..."
      add-label="Tambah Agenda Baru"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
    >
      <template #cell-start_date="{ row }">
        <span>{{ formatDate(row.start_date) }}</span>
      </template>

      <template #cell-end_date="{ row }">
        <span>{{ row.is_all_day ? 'Sepanjang Hari' : formatDate(row.end_date) }}</span>
      </template>

      <template #cell-status="{ row }">
        <span
          :class="[
            'px-2 py-1 rounded-full text-xs font-medium',
            row.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800',
          ]"
        >
          {{ row.is_active ? 'Aktif' : 'Nonaktif' }}
        </span>
      </template>

      <template #cell-tags="{ row }">
        <div class="flex flex-wrap justify-center gap-1">
          <span
            v-for="at in row.agenda_tags"
            :key="at.tag_id"
            class="px-2 py-0.5 bg-blue-50 text-blue-600 rounded text-[10px] font-bold whitespace-nowrap"
          >
            #{{ at.tag?.name }}
          </span>
          <span v-if="!row.agenda_tags?.length" class="text-gray-300 text-[10px] italic">-</span>
        </div>
      </template>

      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <LightButton
            @click="handleToggleStatus(row)"
            :title="row.is_active ? 'Nonaktifkan' : 'Aktifkan'"
          >
            <font-awesome-icon :icon="row.is_active ? 'fa-solid fa-ban' : 'fa-solid fa-check'" />
          </LightButton>
          <LightButton
            @click="handleEndAgenda(row)"
            title="Akhiri Agenda"
            v-if="row.is_active && (!row.end_date || new Date(row.end_date) > new Date())"
          >
            <font-awesome-icon icon="fa-solid fa-hourglass-end" />
          </LightButton>
          <LightButton @click="handleEdit(row)" title="Edit Agenda">
            <EditIcon></EditIcon>
          </LightButton>
          <DangerButton @click="handleDelete(row)" title="Hapus Agenda">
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
        :class="{
          'bg-rose-600 hover:bg-rose-700 shadow-[0_0_15px_rgba(225,29,72,0.5)]':
            confirmButtonsType === 'delete',
          'bg-amber-600 hover:bg-amber-700': confirmButtonsType === 'disable',
          'bg-green-600 hover:bg-green-700': ['activate', 'end'].includes(confirmButtonsType),
        }"
        class="rounded-md px-4 py-2 text-sm font-medium text-white focus:outline-none"
      >
        {{
          confirmButtonsType === 'delete'
            ? 'Hapus'
            : confirmButtonsType === 'disable'
              ? 'Nonaktifkan'
              : confirmButtonsType === 'activate'
                ? 'Aktifkan'
                : 'Akhiri'
        }}
      </button>
    </Confirmation>

    <!-- Form Modal Add/Edit -->
    <AgendaSekolahFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selected"
      :loading="isSubmitting"
      @close="
        showFormModal = false;
        fetchData();
        selected = null;
      "
    />
  </div>
</template>

<style scoped>
.font-black {
  font-weight: 900;
}
</style>
