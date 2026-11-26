<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { resolveApiMediaUrl } from '@/config/config';
import { siswaService } from '@/service/sekolah/siswa';
import { onMounted, ref } from 'vue';
import { IconChevronsUp, IconQrcode } from '@tabler/icons-vue';

interface SiswaRow {
  id: number;
  name: string;
  nis?: string | null;
  photo?: string | null;
  gender?: string;
  level: number;
  status: string;
  kelas?: string | null;
  parent?: string | null;
}

// Modal Page
import SiswaFormModal from './components/SiswaFormModal.vue';
import SiswaQrModal from './components/SiswaQrModal.vue';

// Table
import BaseTable from '@/components/Table/BaseTable.vue';
// Modal
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
import SecureDeleteModal from '@/components/Modal/SecureDeleteModal.vue';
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
    key: 'siswa_info',
    label: 'Nama Siswa & NIS',
    headerClass: 'text-left w-[40%] pl-4',
    cellClass: 'text-left pl-4',
  },
  {
    key: 'akademik_info',
    label: 'Kelas & Tingkat',
    headerClass: 'text-left w-[15%]',
    cellClass: 'text-left',
  },
  {
    key: 'parent_info',
    label: 'Orang Tua',
    headerClass: 'text-left w-[20%]',
    cellClass: 'text-left',
  },
  {
    key: 'status',
    label: 'Status',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center',
  },
  {
    key: 'updated_at',
    label: 'Tanggal Diperbarui',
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

const dataSiswa = ref<SiswaRow[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedSiswa = ref<SiswaRow | null>(null);
const isSubmitting = ref(false);
const showQrModal = ref(false);
const siswaForQr = ref<SiswaRow | null>(null);

// Delete State
const showDeleteModal = ref(false);
const siswaToDelete = ref<SiswaRow | null>(null);
const isDeleting = ref(false);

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
    const response = await siswaService.getAll(searchQuery.value, perPage.value, currentPage.value);
    dataSiswa.value = response.data.list;
    totalRow.value = response.data.total;
  } catch (error) {
    console.error('Gagal mengambil data siswa:', error);
  } finally {
    isLoading.value = false;
  }
};

const getStatusClass = (status: string) => {
  switch (status) {
    case 'aktif':
      return 'bg-green-100 text-green-700 border-green-200';
    case 'lulus':
      return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'pindah':
      return 'bg-orange-100 text-orange-700 border-orange-200';
    case 'keluar':
      return 'bg-rose-100 text-rose-700 border-rose-200';
    default:
      return 'bg-gray-100 text-gray-700 border-gray-200';
  }
};

const handleAdd = () => {
  formMode.value = 'add';
  selectedSiswa.value = null;
  showFormModal.value = true;
};

const handleEdit = (row: SiswaRow) => {
  formMode.value = 'edit';
  selectedSiswa.value = { ...row };
  showFormModal.value = true;
};

const handleQr = (row: SiswaRow) => {
  siswaForQr.value = { ...row };
  showQrModal.value = true;
};

const handleDelete = (row: SiswaRow) => {
  siswaToDelete.value = row;
  showDeleteModal.value = true;
};

const confirmDeleteSafe = async () => {
  if (!siswaToDelete.value) return;

  isDeleting.value = true;
  try {
    await siswaService.delete(siswaToDelete.value.id);
    displayNotification('Siswa berhasil dihapus secara permanen', 'success');
    showDeleteModal.value = false;
    siswaToDelete.value = null;
    fetchData();
  } catch (error) {
    const errMessage =
      (error as { response?: { data?: { message?: string | string[] } } }).response?.data
        ?.message || 'Gagal menghapus siswa';
    displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
  } finally {
    isDeleting.value = false;
  }
};

const handlePromote = (row: SiswaRow) => {
  if (row.level >= 12) {
    displayNotification('Siswa sudah berada di tingkat maksimal (12)', 'error');
    return;
  }

  displayConfirmation(
    'Promosi Siswa',
    `Naikkan tingkat siswa <strong>${row.name}</strong> dari Tingkat ${row.level} ke ${row.level + 1}?`,
    async () => {
      try {
        await siswaService.promote(row.id, { level: row.level + 1 });
        displayNotification('Siswa berhasil dinaikkan kelas', 'success');
        fetchData();
      } catch {
        displayNotification('Gagal memproses kenaikan kelas', 'error');
      }
    },
  );
};

onMounted(() => {
  fetchData();
});
</script>

<template>
  <div class="px-4 py-6 sm:px-8">
    <div class="mb-8 flex items-center justify-between sm:mb-10">
      <div>
        <h1
          class="text-3xl font-black school-theme-accent dark:text-white mb-2 uppercase tracking-tight font-semibold"
        >
          Daftar Siswa
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Manajemen Data Siswa & Kenaikan Kelas
        </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="dataSiswa"
      :loading="isLoading"
      :pagination="{ currentPage, totalPages, pages, totalRow, perPage }"
      search-placeholder="Cari siswa (Nama/NIS)..."
      add-label="Tambah Siswa"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
    >
        <template #cell-siswa_info="{ row }">
          <div class="flex items-center gap-3">
            <div
              class="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center overflow-hidden border border-indigo-100"
            >
              <img
                v-if="row.photo"
                :src="resolveApiMediaUrl(row.photo) || undefined"
                :alt="`Foto ${row.name}`"
                class="w-full h-full object-cover"
              />
              <span v-else class="text-indigo-600 font-bold">{{ row.name.charAt(0) }}</span>
            </div>
            <div class="flex flex-col">
              <div class="flex items-center gap-2">
                <span class="text-sm font-semibold text-gray-800">{{ row.name }}</span>
                <span
                  class="text-[10px] font-black px-1.5 py-0.5 rounded-sm border"
                  :class="
                    row.gender === 'laki_laki'
                      ? 'bg-blue-50 text-blue-600 border-blue-100'
                      : 'bg-pink-50 text-pink-600 border-pink-100'
                  "
                >
                  {{ row.gender === 'laki_laki' ? 'L' : 'P' }}
                </span>
              </div>
              <span class="text-xs text-gray-500">NIS: {{ row.nis || '-' }}</span>
            </div>
          </div>
        </template>

        <template #cell-akademik_info="{ row }">
          <div class="flex flex-col">
            <span class="text-sm font-medium text-gray-700">{{
              row.kelas || 'Belum Ada Kelas'
            }}</span>
            <span class="text-xs text-gray-400">Tingkat {{ row.level }}</span>
          </div>
        </template>

        <template #cell-parent_info="{ row }">
          <span class="text-sm text-gray-600">{{ row.parent || '-' }}</span>
        </template>

        <template #cell-status="{ row }">
          <span
            :class="[
              'text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border',
              getStatusClass(row.status),
            ]"
          >
            {{ row.status }}
          </span>
        </template>

        <template #cell-action="{ row }">
          <div class="flex justify-center gap-2">
            <LightButton @click="handleQr(row)" title="Tampilkan QR Siswa">
              <IconQrcode size="16" class="text-emerald-700" />
            </LightButton>
            <LightButton v-if="row.level < 12" @click="handlePromote(row)" title="Naik Kelas">
              <IconChevronsUp size="16" class="text-green-600" />
            </LightButton>
            <LightButton @click="handleEdit(row)" title="Edit Siswa">
              <EditIcon />
            </LightButton>
            <DangerButton @click="handleDelete(row)" title="Hapus Siswa">
              <DeleteIcon />
            </DangerButton>
          </div>
        </template>
    </BaseTable>

    <SiswaFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedSiswa"
      :loading="isSubmitting"
      @close="showFormModal = false"
      @success="fetchData"
    />

    <SiswaQrModal :show="showQrModal" :siswa="siswaForQr" @close="showQrModal = false" />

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
        class="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        Batal
      </button>
      <button
        @click="confirm"
        class="school-theme-primary-action rounded-md px-4 py-2 text-sm font-medium shadow-lg"
      >
        Konfirmasi
      </button>
    </Confirmation>

    <!-- Secure Delete Modal -->
    <SecureDeleteModal
      :show="showDeleteModal"
      title="Hapus Siswa Permanen"
      :expected-text="siswaToDelete?.name || ''"
      :warning-message-html="`Anda akan menghapus data siswa <strong>&quot;${siswaToDelete?.name}&quot;</strong> secara permanen. Tindakan ini tidak dapat dibatalkan.`"
      :loading="isDeleting"
      @close="showDeleteModal = false"
      @submit="confirmDeleteSafe"
    />
  </div>
</template>
