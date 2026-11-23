<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

import DangerButton from '@/components/Button/DangerButton.vue';
import DeleteIcon from '@/components/Icons/DeleteIcon.vue';
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
import PegawaiAvatar from '@/components/Pegawai/PegawaiAvatar.vue';
import BaseTable from '@/components/Table/BaseTable.vue';
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { formatDate } from '@/libs/dateFormatter';
import AbsensiMataPelajaranFormModal from './components/AbsensiMataPelajaranFormModal.vue';
import {
  absensiSiswaService,
  type AbsensiSiswaHistorySummary,
} from '@/service/sekolah/absensi_siswa';
import { tahunAjaranService } from '@/service/sekolah/tahun_ajaran';

type HistoryRow = Record<string, any>;

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const { showConfirmDialog, confirmTitle, confirmMessage, displayConfirmation, confirm, cancel } =
  useConfirmation();

const currentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const data = ref<HistoryRow[]>([]);
const summary = ref<AbsensiSiswaHistorySummary | null>(null);
const selectedMonth = ref(currentMonth());
const selectedYearId = ref<number | null>(null);
const yearOptions = ref<
  Array<{ id: number; name: string | null; start_date: string; end_date: string }>
>([]);
const isLoading = ref(false);
const isLoadingYears = ref(false);
const historyError = ref('');
const yearError = ref('');
const searchQuery = ref('');
const showFormModal = ref(false);
const isSubmitting = ref(false);
let requestGeneration = 0;
let yearRequestGeneration = 0;

const { currentPage, totalPages, pages, totalRow, pageNow, perPage } = usePagination(
  () => fetchData(),
  { perPage: 10, totalRow: 0 },
);

const tableColumns = [
  {
    key: 'student_name',
    label: 'Nama Siswa',
    headerClass: 'text-left w-[16%] pl-4',
    cellClass: 'text-left pl-4 font-medium',
  },
  {
    key: 'subject_name',
    label: 'Mata Pelajaran',
    headerClass: 'text-left w-[12%]',
    cellClass: 'text-left',
  },
  {
    key: 'academic_year',
    label: 'Tahun Ajaran',
    headerClass: 'text-left w-[12%]',
    cellClass: 'text-left text-xs',
  },
  {
    key: 'attendance_date',
    label: 'Tanggal Absensi',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center text-xs',
  },
  {
    key: 'schedule_time',
    label: 'Waktu Pelajaran',
    headerClass: 'text-center w-[10%]',
    cellClass: 'text-center text-xs',
  },
  {
    key: 'teacher_name',
    label: 'Guru Jadwal',
    headerClass: 'text-left w-[12%]',
    cellClass: 'text-left',
  },
  {
    key: 'scan_time',
    label: 'Waktu Scan',
    headerClass: 'text-center w-[9%]',
    cellClass: 'text-center text-xs',
  },
  {
    key: 'recorded_by',
    label: 'Pencatat',
    headerClass: 'text-left w-[10%]',
    cellClass: 'text-left text-xs',
  },
  {
    key: 'status',
    label: 'Status',
    headerClass: 'text-center w-[7%]',
    cellClass: 'text-center',
  },
  {
    key: 'note',
    label: 'Catatan',
    headerClass: 'text-left w-[9%]',
    cellClass: 'text-left text-xs',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[5%]',
    cellClass: 'text-center',
  },
];

const paginationProps = computed(() => ({
  currentPage: currentPage.value,
  totalPages: totalPages.value,
  pages: pages.value,
  totalRow: totalRow.value,
  perPage: perPage.value,
}));

const yearLabel = (row: HistoryRow) => {
  const year = row.subjectSchedule?.tahunAjaran;
  if (!year) return 'Tahun ajaran tidak tersedia';
  return year.name?.trim() || `${year.start_date ?? '?'} - ${year.end_date ?? '?'}`;
};

const scanTime = (row: HistoryRow) =>
  row.scanned_time_available === false || !row.scanned_time
    ? 'Waktu scan tidak tersedia'
    : row.scanned_time;

const recorder = (row: HistoryRow) => row.recorded_by?.name?.trim() || 'Pencatat tidak tersedia';

const yearSelectLabel = (year: { name: string | null; start_date: string; end_date: string }) =>
  year.name?.trim() || `${year.start_date} - ${year.end_date}`;

const fetchData = async (keyword?: string | Event) => {
  if (typeof keyword === 'string') {
    searchQuery.value = keyword;
    currentPage.value = 1;
  }

  const generation = ++requestGeneration;
  isLoading.value = true;
  historyError.value = '';
  data.value = [];
  summary.value = null;
  try {
    const response = await absensiSiswaService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
      {
        category: 'mata_pelajaran',
        month: selectedMonth.value || undefined,
        tahunAjaranId: selectedYearId.value,
      },
    );
    if (generation !== requestGeneration) return;
    data.value = response.data.list.map((row) => ({
      ...row,
      record_key: row.record_key ?? `mata_pelajaran:${row.id}`,
    }));
    totalRow.value = response.data.total;
    summary.value = response.data.summary;
  } catch (error) {
    if (generation !== requestGeneration) return;
    historyError.value =
      'Riwayat absensi mata pelajaran gagal dimuat. Periksa koneksi lalu coba lagi.';
    console.error('Gagal mengambil riwayat absensi mata pelajaran:', error);
  } finally {
    if (generation === requestGeneration) isLoading.value = false;
  }
};

const loadAcademicYears = async () => {
  const generation = ++yearRequestGeneration;
  isLoadingYears.value = true;
  yearError.value = '';
  try {
    const response = await tahunAjaranService.getAllOption();
    if (generation !== yearRequestGeneration) return;
    yearOptions.value = response.data.list;
  } catch (error) {
    if (generation !== yearRequestGeneration) return;
    yearError.value = 'Opsi tahun ajaran gagal dimuat.';
    console.error('Gagal mengambil tahun ajaran:', error);
  } finally {
    if (generation === yearRequestGeneration) isLoadingYears.value = false;
  }
};

const resetAndFetch = () => {
  currentPage.value = 1;
  void fetchData();
};

const handleYearChange = (event: Event) => {
  const value = (event.target as HTMLSelectElement).value;
  selectedYearId.value = value ? Number(value) : null;
  resetAndFetch();
};

const handleDelete = (row: HistoryRow) => {
  if (row.category !== 'mata_pelajaran') return;
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus data absensi siswa <strong>${row.siswa?.name}</strong>?`,
    async () => {
      try {
        await absensiSiswaService.delete(row.id);
        displayNotification('Absensi mata pelajaran berhasil dihapus', 'success');
        void fetchData();
      } catch (error) {
        displayNotification('Gagal menghapus absensi mata pelajaran', 'error');
        console.error('Error saat menghapus absensi mata pelajaran:', error);
      }
    },
  );
};

onMounted(() => {
  void loadAcademicYears();
  void fetchData();
});
</script>

<template>
  <div class="px-8 py-6">
    <div class="mb-8">
      <h1
        class="mb-2 text-3xl font-semibold uppercase tracking-tight text-[#0f2155] dark:text-white"
      >
        Absensi Mata Pelajaran
      </h1>
      <p class="text-xs font-medium uppercase tracking-[0.2em] text-gray-400">
        Riwayat Absensi Mata Pelajaran
      </p>
    </div>

    <div
      class="mb-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700"
    >
      Cakupan: riwayat absensi mata pelajaran sekolah. Data tambah dan hapus hanya berlaku untuk
      area ini.
    </div>

    <div
      v-if="yearError"
      class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
      role="alert"
    >
      <span>{{ yearError }}</span>
      <button type="button" class="font-semibold underline" @click="loadAcademicYears">
        Muat ulang tahun
      </button>
    </div>

    <div
      v-if="historyError"
      class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
      role="alert"
    >
      <span>{{ historyError }}</span>
      <button type="button" class="font-semibold underline" @click="fetchData()">Coba lagi</button>
    </div>

    <div
      v-if="summary"
      class="mb-4 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-[minmax(0,1fr)_auto]"
    >
      <div>
        <p class="text-sm font-semibold text-slate-800">{{ summary.label }}</p>
        <p class="mt-1 text-xs text-slate-500">{{ summary.explanation }}</p>
      </div>
      <div class="text-left sm:text-right">
        <p class="text-2xl font-bold text-emerald-700">
          {{ summary.present_percentage == null ? '—' : `${summary.present_percentage}%` }}
        </p>
        <p class="text-xs text-slate-500">
          {{
            summary.total_records === 0
              ? 'Belum ada catatan tersimpan'
              : `${summary.hadir} Hadir dari ${summary.total_records} catatan`
          }}
        </p>
      </div>
    </div>

    <BaseTable
      :columns="tableColumns"
      :data="data"
      :loading="isLoading"
      :pagination="paginationProps"
      row-key="record_key"
      search-placeholder="Cari Siswa..."
      :show-add="true"
      add-label="Tambah Absensi"
      @search="fetchData"
      @add="showFormModal = true"
      @page-change="pageNow"
      :showNumbering="false"
      :showActions="false"
    >
      <template #filters>
        <div class="flex flex-wrap items-end gap-3">
          <label class="text-xs font-medium text-slate-500">
            Bulan
            <input
              v-model="selectedMonth"
              id="subject-attendance-history-month"
              type="month"
              class="mt-1 block rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
              @change="resetAndFetch"
            />
          </label>
          <label class="text-xs font-medium text-slate-500">
            Tahun ajaran
            <select
              id="subject-attendance-history-year"
              :value="selectedYearId ?? ''"
              class="mt-1 block min-w-[190px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
              :disabled="isLoadingYears"
              @change="handleYearChange"
            >
              <option value="">Semua tahun ajaran</option>
              <option v-for="year in yearOptions" :key="year.id" :value="year.id">
                {{ yearSelectLabel(year) }}
              </option>
            </select>
          </label>
        </div>
      </template>

      <template #cell-student_name="{ row }">
        <div>
          <div>{{ row.siswa?.name || '-' }}</div>
          <div v-if="row.siswa?.nis" class="text-xs text-slate-400">NIS {{ row.siswa.nis }}</div>
        </div>
      </template>

      <template #cell-subject_name="{ row }">
        {{ row.subjectSchedule?.subject?.name || '-' }}
      </template>

      <template #cell-academic_year="{ row }">{{ yearLabel(row) }}</template>

      <template #cell-attendance_date="{ row }">
        {{ formatDate(row.presensi_date) }}
      </template>

      <template #cell-schedule_time="{ row }">
        {{ row.subjectSchedule?.start_time || '-' }} -
        {{ row.subjectSchedule?.end_time || '-' }}
      </template>

      <template #cell-teacher_name="{ row }">
        <div class="flex items-center gap-2">
          <PegawaiAvatar
            :name="row.subjectSchedule?.pegawai?.name"
            :photo="row.subjectSchedule?.pegawai?.photo"
            :size="30"
          />
          <span>{{ row.subjectSchedule?.pegawai?.name || '-' }}</span>
        </div>
      </template>

      <template #cell-scan_time="{ row }">
        <span class="text-xs text-slate-500">{{ scanTime(row) }}</span>
      </template>

      <template #cell-recorded_by="{ row }">
        <span class="text-xs text-slate-600">{{ recorder(row) }}</span>
      </template>

      <template #cell-status="{ row }">
        <span
          :class="[
            'rounded-full px-2 py-1 text-xs font-medium',
            row.status === 'HADIR'
              ? 'bg-green-100 text-green-800'
              : row.status === 'SAKIT'
                ? 'bg-yellow-100 text-yellow-800'
                : row.status === 'IZIN'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-red-100 text-red-800',
          ]"
        >
          {{ row.status }}
        </span>
      </template>

      <template #cell-note="{ row }">{{ row.note || '-' }}</template>

      <template #cell-action="{ row }">
        <DangerButton @click="handleDelete(row)" title="Hapus Absensi Mata Pelajaran">
          <DeleteIcon />
        </DangerButton>
      </template>
    </BaseTable>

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
        class="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none"
        @click="cancel"
      >
        Batal
      </button>
      <button
        class="rounded-md bg-rose-600 px-4 py-2 text-sm font-medium text-white shadow-[0_0_15px_rgba(225,29,72,0.5)] hover:bg-rose-700 focus:outline-none"
        @click="confirm"
      >
        Hapus
      </button>
    </Confirmation>

    <AbsensiMataPelajaranFormModal
      :show="showFormModal"
      :loading="isSubmitting"
      @close="showFormModal = false"
      @success="fetchData"
    />
  </div>
</template>
