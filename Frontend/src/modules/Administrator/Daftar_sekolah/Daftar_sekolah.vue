<script setup lang="ts">
import { IconPhoto } from '@tabler/icons-vue';
import { IconTool } from '@tabler/icons-vue';

import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { sekolahService } from '@/service/administrator/sekolah';
import { onBeforeUnmount, onMounted, ref } from 'vue';

// Modal Page
import SekolahFormModal from './components/SekolahFormModal.vue';
import SekolahMetaModal from './components/SekolahMetaModal.vue';
import SchoolAppBuildModal from './components/SchoolAppBuildModal.vue';
import SchoolSiteCell from './components/SchoolSiteCell.vue';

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
import { useTabStore } from '@/stores/useTabStore';
import { findNavigationLocation } from '@/utils/tabNavigation';
import type { Navigation } from '@/types/navigation';
import { getSchoolLogoUrl } from '@/utils/schoolBranding';
import type { SchoolSite } from '@/utils/schoolSite';

const tabStore = useTabStore();
const props = defineProps<{ navigation?: Navigation }>();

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
  { key: 'logo', label: 'Logo', headerClass: 'text-center w-[6%] min-w-[72px]', cellClass: 'text-center' },
  {
    key: 'name',
    label: 'Nama Sekolah',
    headerClass: 'text-center w-[15%] min-w-[130px]',
    cellClass: 'text-center',
  },
  {
    key: 'site',
    label: 'Site',
    headerClass: 'text-center w-[18%] min-w-[150px]',
    cellClass: 'text-center',
  },
  {
    key: 'alamat',
    label: 'Alamat',
    headerClass: 'text-center w-[20%] min-w-[150px]',
    cellClass: 'text-center break-words',
  },
  {
    key: 'subscription',
    label: 'Berlangganan',
    headerClass: 'text-center w-[26%] min-w-[250px]',
    cellClass: 'text-center',
  },
  {
    key: 'theme_path',
    label: 'Theme Path',
    headerClass: 'text-center w-[8%] min-w-[90px]',
    cellClass: 'text-center',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[7%] min-w-[210px]',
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
  site?: SchoolSite | null;
  deletionPending?: boolean;
  deletion?: {
    jobId: string;
    status: string;
    phase: string;
  } | null;
}

const dataSekolah = ref<Sekolah[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');

// Form State
const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedSekolah = ref<Sekolah | null>(null);
const isSubmitting = ref(false);
const deletionRequests = ref(new Set<number>());
const deletionPollers = new Map<number, ReturnType<typeof setInterval>>();
const deletionPollFailures = new Map<number, number>();

// Meta Modal State
const showMetaModal = ref(false);
const selectedMetaSekolah = ref<Sekolah | null>(null);
const showBuildModal = ref(false);
const selectedBuildSekolah = ref<{ id: number; uuid: string; name: string } | null>(
  null,
);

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
    for (const sekolah of dataSekolah.value) {
      if (sekolah.deletion?.jobId) {
        pollDeletion(sekolah.id, sekolah.deletion.jobId);
      }
    }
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

const handleRenewSubscription = (row: Sekolah) => {
  const location = findNavigationLocation(
    props.navigation,
    'riwayat_pembayaran_langganan',
  );
  if (!location) {
    displayNotification(
      'Menu Riwayat Pembayaran Langganan belum tersedia pada navigasi.',
      'error',
    );
    return;
  }
  sessionStorage.setItem('pendingPaymentSchoolId', String(row.id));
  if (!tabStore.requestTabGroup(location.tabs)) return;
  tabStore.setActiveTab('riwayat_pembayaran_langganan');
};

const handleBuildApk = (row: Sekolah) => {
  selectedBuildSekolah.value = {
    id: row.id,
    uuid: row.uuid,
    name: row.name,
  };
  showBuildModal.value = true;
};

const handleEditMeta = (row: Sekolah) => {
  selectedMetaSekolah.value = { ...row };
  showMetaModal.value = true;
};

const handleDelete = (row: any) => {
  if (isDeleting(row) || deletionRequests.value.has(row.id)) return;
  const safeName = escapeHtml(String(row.name ?? 'sekolah ini'));
  displayConfirmation(
    'Hapus sekolah secara permanen?',
    `Penghapusan <strong>${safeName}</strong> akan menghapus seluruh data operasional, akun dan sesi, siswa dan pegawai, pembayaran serta langganan, dokumen, logo/icon, dan seluruh APK serta log build. Tindakan ini tidak dapat dibatalkan.`,
    async () => {
      if (deletionRequests.value.has(row.id)) return;
      deletionRequests.value.add(row.id);
      try {
        const job = await sekolahService.delete(row.id);
        row.deletionPending = true;
        row.deletion = {
          jobId: job.id,
          status: job.status,
          phase: job.phase,
        };
        displayNotification(
          'Penghapusan dimulai. Data sekolah dinonaktifkan sementara proses build dan file dibersihkan.',
          'success',
        );
        pollDeletion(row.id, job.id);
      } catch (error) {
        displayNotification(
          'Gagal memulai penghapusan sekolah. Muat ulang data lalu coba lagi.',
          'error',
        );
        console.error('Error saat menghapus sekolah:', error);
        fetchData();
      } finally {
        deletionRequests.value.delete(row.id);
      }
    },
    'Hapus permanen',
    'danger',
  );
};

const isDeleting = (row: Sekolah) =>
  Boolean(row.deletionPending || row.deletion);

const pollDeletion = (schoolId: number, jobId: string) => {
  const existing = deletionPollers.get(schoolId);
  if (existing) clearInterval(existing);

  const check = async () => {
    try {
      const job = await sekolahService.getDeletionStatus(jobId);
      deletionPollFailures.set(schoolId, 0);
      const row = dataSekolah.value.find((item) => item.id === schoolId);
      if (row) {
        row.deletionPending = job.status !== 'COMPLETED';
        row.deletion = {
          jobId: job.id,
          status: job.status,
          phase: job.phase,
        };
      }
      if (job.status === 'COMPLETED') {
        const timer = deletionPollers.get(schoolId);
        if (timer) clearInterval(timer);
        deletionPollers.delete(schoolId);
        sessionStorage.removeItem('pendingPaymentSchoolId');
        displayNotification(
          'Seluruh data dan file sekolah berhasil dihapus.',
          'success',
        );
        if (dataSekolah.value.length === 1 && currentPage.value > 1) {
          currentPage.value -= 1;
        }
        await fetchData();
      } else if (job.status === 'RETRY' && job.error) {
        displayNotification(
          `Penghapusan masih tertunda: ${escapeHtml(job.error)}`,
          'error',
        );
      }
    } catch (error) {
      console.error('Gagal memeriksa status penghapusan:', error);
      const failures = (deletionPollFailures.get(schoolId) ?? 0) + 1;
      deletionPollFailures.set(schoolId, failures);
      if (failures >= 3) {
        const timer = deletionPollers.get(schoolId);
        if (timer) clearInterval(timer);
        deletionPollers.delete(schoolId);
        displayNotification(
          'Status penghapusan tidak dapat dipantau. Muat ulang daftar untuk mencoba lagi.',
          'error',
        );
      }
    }
  };

  void check();
  const timer = setInterval(() => void check(), 1_500);
  deletionPollers.set(schoolId, timer);
};

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character] ?? character,
  );

onMounted(() => {
  fetchData();
});

onBeforeUnmount(() => {
  for (const timer of deletionPollers.values()) clearInterval(timer);
  deletionPollers.clear();
  deletionPollFailures.clear();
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
            v-if="getSchoolLogoUrl(value)"
            :src="getSchoolLogoUrl(value)"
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

      <template #cell-name="{ row }">
        <div class="flex flex-col items-center gap-1">
          <span>{{ row.name }}</span>
          <span
            v-if="isDeleting(row)"
            class="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800"
          >
            Sedang dihapus
          </span>
        </div>
      </template>

      <template #cell-site="{ row }">
        <SchoolSiteCell :site="row.site" :school-name="row.name" />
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
          <LightButton
            @click="handleRenewSubscription(row)"
            title="Catat atau perpanjang langganan"
            :disabled="isDeleting(row)"
            ><MoneyIcon></MoneyIcon
          ></LightButton>
          <LightButton
            @click="handleBuildApk(row)"
            title="Build APK sekolah"
            :disabled="isDeleting(row)"
            ><IconTool size="18" aria-hidden="true"
          /></LightButton>
          <LightButton
            @click="handleEditMeta(row)"
            title="Edit Meta Konten"
            :disabled="isDeleting(row)"
            ><MetaIcon
          /></LightButton>
          <LightButton
            @click="handleEdit(row)"
            title="Edit Sekolah"
            :disabled="isDeleting(row)"
            ><EditIcon></EditIcon
          ></LightButton>
          <DangerButton
            @click="handleDelete(row)"
            :title="isDeleting(row) ? 'Sekolah sedang dihapus' : 'Hapus Sekolah'"
            :disabled="isDeleting(row)"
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
    <SchoolAppBuildModal
      v-if="selectedBuildSekolah"
      :open="showBuildModal"
      :school="selectedBuildSekolah"
      @close="
        showBuildModal = false;
        selectedBuildSekolah = null;
        fetchData();
      "
    />
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Satoshi', sans-serif;
}
</style>
