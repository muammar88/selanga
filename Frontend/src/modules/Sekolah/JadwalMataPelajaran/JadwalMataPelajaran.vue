<script setup lang="ts">
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { usePagination } from '@/composables/usePaginations';
import { daftarKelasService } from '@/service/sekolah/daftar_kelas';
import {
  jadwalMataPelajaranService,
  type JadwalDaySummary,
  type JadwalHari,
  type JadwalMataPelajaranFilters,
} from '@/service/sekolah/jadwal_mata_pelajaran';
import { tahunAjaranService } from '@/service/sekolah/tahun_ajaran';
import { computed, nextTick, onMounted, ref, watch } from 'vue';

import BaseTable from '@/components/Table/BaseTable.vue';
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
import SelectFieldCustom from '@/components/Form/SelectFieldCustom.vue';
import DangerButton from '@/components/Button/DangerButton.vue';
import LightButton from '@/components/Button/LightButton.vue';
import PegawaiAvatar from '@/components/Pegawai/PegawaiAvatar.vue';
import DeleteIcon from '@/components/Icons/DeleteIcon.vue';
import EditIcon from '@/components/Icons/EditIcon.vue';
import JadwalMataPelajaranFormModal from './components/JadwalMataPelajaranFormModal.vue';
import LegacyScheduleYearModal from './components/LegacyScheduleYearModal.vue';
import {
  buildDayCoverageRows,
  escapeHtml,
  findUniqueCurrentAcademicYear,
  getApiErrorMessage,
  JADWAL_HARI_LABELS,
  JADWAL_HARI_OPTIONS,
  toTahunAjaranSelectOptions,
  type TahunAjaranOption,
} from './utils';

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const {
  showConfirmDialog,
  confirmTitle,
  confirmMessage,
  displayConfirmation,
  confirm,
  cancel,
} = useConfirmation();

interface JadwalMataPelajaran {
  id: number;
  subject_id: number;
  pegawai_id: number;
  tahun_ajaran_id: number | null;
  kelas_id: number;
  room_id: number;
  day: string;
  start_time: string;
  end_time: string;
  subject?: { name: string };
  pegawai?: { name: string; photo?: string | null };
  kelas?: { name: string };
  room?: { name: string };
  tahunAjaran?: { id: number; name: string | null } | null;
  level?: number | null;
}

type KelasOption = {
  id: number;
  name: string | null;
  level: number | null;
};
type PageMode = 'normal' | 'legacy' | 'summary';

const ALL_LEVELS = 'all';
const ALL_DAYS = 'all';
const dayOptions = [
  { id: ALL_DAYS, name: 'Semua Hari' },
  ...JADWAL_HARI_OPTIONS,
];

const baseColumns = [
  {
    key: 'waktu',
    label: 'Waktu',
    headerClass: 'text-center w-[16%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'subject_name',
    label: 'Nama Mata Pelajaran',
    headerClass: 'text-center w-[25%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'guru',
    label: 'Guru Pengampu',
    headerClass: 'text-center w-[22%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'hari',
    label: 'Hari',
    headerClass: 'text-center w-[12%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'ruangan',
    label: 'Ruangan',
    headerClass: 'text-center w-[14%] pl-4',
    cellClass: 'text-center',
  },
  {
    key: 'action',
    label: 'Aksi',
    headerClass: 'text-center w-[11%]',
    cellClass: 'text-center',
  },
];

const tableColumns = computed(() => {
  if (mode.value !== 'legacy') return baseColumns;
  return [
    baseColumns[0],
    baseColumns[1],
    baseColumns[2],
    {
      key: 'kelas',
      label: 'Kelas',
      headerClass: 'text-center w-[12%] pl-4',
      cellClass: 'text-center',
    },
    ...baseColumns.slice(3),
  ];
});

const dataJadwal = ref<JadwalMataPelajaran[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');
const mode = ref<PageMode>('normal');
const isAdmin = localStorage.getItem('user-role') === 'admin';
const legacyTotal = ref(0);

const years = ref<TahunAjaranOption[]>([]);
const classes = ref<KelasOption[]>([]);
const yearSelectOptions = computed(() =>
  toTahunAjaranSelectOptions(years.value),
);
const selectedTahunAjaranId = ref<number | string>('');
const selectedLevel = ref('');
const selectedKelasId = ref<number | string>('');
const selectedDay = ref(ALL_DAYS);
const masterLoading = ref(false);
const masterError = ref('');

const showFormModal = ref(false);
const formMode = ref<'add' | 'edit'>('add');
const selectedJadwal = ref<JadwalMataPelajaran | null>(null);
const showLegacyModal = ref(false);
const selectedLegacyJadwal = ref<JadwalMataPelajaran | null>(null);
let latestRequest = 0;

const summaryDays = ref<JadwalHari[]>([
  'senin',
  'selasa',
  'rabu',
  'kamis',
  'jumat',
]);
const summarySearch = ref('');
const summaryOnlyEmpty = ref(true);
const summaryPage = ref(1);
const summaryPerPage = 10;
const summaryData = ref<JadwalDaySummary | null>(null);
const summaryLoading = ref(false);
const summaryError = ref('');
let summaryRequest = 0;
let navigatingFromSummary = false;

const { currentPage, totalPages, pages, totalRow, pageNow, perPage } =
  usePagination(() => fetchData(), { perPage: 10, totalRow: 0 });

const selectedYear = computed(
  () =>
    years.value.find(
      (year) => String(year.id) === String(selectedTahunAjaranId.value),
    ) ?? null,
);
const levelOptions = computed(() => {
  const levels = Array.from(
    new Set(
      classes.value
        .map((kelas) => kelas.level)
        .filter(
          (level): level is number =>
            typeof level === 'number' && Number.isInteger(level),
        ),
    ),
  ).sort((left, right) => left - right);
  return [
    { id: ALL_LEVELS, name: 'Semua Level' },
    ...levels.map((level) => ({
      id: String(level),
      name: `Level ${level}`,
    })),
  ];
});
const filteredClasses = computed(() => {
  if (!selectedLevel.value) return [];
  if (selectedLevel.value === ALL_LEVELS) return classes.value;
  const level = Number(selectedLevel.value);
  return classes.value.filter((kelas) => kelas.level === level);
});
const selectedClass = computed(
  () =>
    filteredClasses.value.find(
      (kelas) => String(kelas.id) === String(selectedKelasId.value),
    ) ?? null,
);
const hasCompleteContext = computed(
  () => Boolean(selectedYear.value && selectedClass.value),
);
const hasSpecificDay = computed(
  () =>
    selectedDay.value !== ALL_DAYS &&
    JADWAL_HARI_OPTIONS.some(
      (option) => option.id === selectedDay.value,
    ),
);
const canLoadSchedule = computed(
  () =>
    mode.value === 'legacy' ||
    (mode.value === 'normal' &&
      hasCompleteContext.value &&
      hasSpecificDay.value),
);
const canCreateSchedule = computed(
  () =>
    mode.value === 'normal' &&
    hasCompleteContext.value &&
    hasSpecificDay.value,
);
const contextLabel = computed(() => {
  if (!selectedYear.value || !selectedClass.value) return '';
  const level =
    selectedLevel.value === ALL_LEVELS
      ? 'Semua Level'
      : `Level ${selectedLevel.value}`;
  const day =
    dayOptions.find((option) => option.id === selectedDay.value)?.name ??
    'Semua Hari';
  return `${selectedYear.value.name ?? 'Tahun tanpa nama'} • ${level} • ${
    selectedClass.value.name ?? 'Kelas tanpa nama'
  } • ${day}`;
});
const selectedClassName = computed(
  () => selectedClass.value?.name ?? 'Kelas tanpa nama',
);
const hasActiveScheduleFilter = computed(
  () =>
    selectedLevel.value !== ALL_LEVELS ||
    selectedDay.value !== ALL_DAYS ||
    searchQuery.value.trim().length > 0,
);
const filteredEmptyDescription = computed(() => {
  if (selectedDay.value !== ALL_DAYS) {
    return 'Coba pilih Semua Hari atau ubah kata pencarian.';
  }
  if (searchQuery.value.trim()) {
    return 'Coba gunakan kata pencarian lain.';
  }
  return 'Coba pilih Semua Level atau kelas lain.';
});
const scheduleContext = computed(() =>
  canCreateSchedule.value && selectedYear.value && selectedClass.value
    ? {
        tahun_ajaran_id: selectedYear.value.id,
        tahun_ajaran_name:
          selectedYear.value.name ?? 'Tahun tanpa nama',
        kelas_id: selectedClass.value.id,
        kelas_name: selectedClassName.value,
        level: selectedClass.value.level,
        day: selectedDay.value as JadwalHari,
      }
    : null,
);
const orderedSummaryDays = computed(() =>
  JADWAL_HARI_OPTIONS.map((option) => option.id).filter((day) =>
    summaryDays.value.includes(day),
  ),
);
const summaryCoverage = computed(() => {
  if (!summaryData.value || orderedSummaryDays.value.length === 0) {
    return null;
  }
  return buildDayCoverageRows(
    summaryData.value,
    orderedSummaryDays.value,
    selectedLevel.value || ALL_LEVELS,
    summarySearch.value,
  );
});
const summaryVisibleRows = computed(() => {
  const rows = summaryCoverage.value?.rows ?? [];
  return summaryOnlyEmpty.value
    ? rows.filter((row) => row.emptyDayCount > 0)
    : rows;
});
const summaryTotalPages = computed(() =>
  Math.max(1, Math.ceil(summaryVisibleRows.value.length / summaryPerPage)),
);
const summaryPageRows = computed(() =>
  summaryVisibleRows.value.slice(
    (summaryPage.value - 1) * summaryPerPage,
    summaryPage.value * summaryPerPage,
  ),
);
const summaryEmptyMessage = computed(() => {
  const rowsBeforeToggle = summaryCoverage.value?.rows ?? [];
  if (rowsBeforeToggle.length > 0) {
    return 'Semua kelas yang cocok dengan filter sudah memiliki jadwal pada hari yang diperiksa.';
  }
  if (summarySearch.value.trim()) {
    return 'Tidak ada kelas yang cocok dengan pencarian.';
  }
  return 'Tidak ada kelas yang cocok dengan filter level.';
});

const paginationProps = {
  currentPage,
  totalPages,
  pages,
  totalRow,
  perPage,
};

const resetTable = () => {
  latestRequest += 1;
  dataJadwal.value = [];
  totalRow.value = 0;
  currentPage.value = 1;
  isLoading.value = false;
};

const fetchData = async (keyword?: string | Event) => {
  if (typeof keyword === 'string') {
    searchQuery.value = keyword;
    currentPage.value = 1;
  }
  if (!canLoadSchedule.value) {
    resetTable();
    return;
  }

  const requestId = ++latestRequest;
  isLoading.value = true;
  try {
    const filters: JadwalMataPelajaranFilters =
      mode.value === 'legacy'
        ? { belum_tahun_ajaran: true }
        : {
            tahun_ajaran_id: Number(selectedTahunAjaranId.value),
            kelas_id: Number(selectedKelasId.value),
            ...(selectedDay.value !== ALL_DAYS
              ? { day: selectedDay.value as JadwalHari }
              : {}),
          };
    const response = await jadwalMataPelajaranService.getAll(
      searchQuery.value,
      perPage.value,
      currentPage.value,
      filters,
    );
    if (requestId !== latestRequest) return;

    dataJadwal.value = response.data.list;
    totalRow.value = response.data.total;
    if (mode.value === 'legacy') {
      legacyTotal.value = response.data.total;
    }
  } catch (error) {
    if (requestId !== latestRequest) return;
    dataJadwal.value = [];
    totalRow.value = 0;
    console.error('Gagal mengambil data jadwal mata pelajaran:', error);
  } finally {
    if (requestId === latestRequest) {
      isLoading.value = false;
    }
  }
};

const fetchLegacyCount = async () => {
  try {
    const response = await jadwalMataPelajaranService.getAll('', 1, 1, {
      belum_tahun_ajaran: true,
    });
    legacyTotal.value = response.data.total;
  } catch (error) {
    console.error('Gagal menghitung jadwal legacy:', error);
  }
};

const fetchSummary = async () => {
  const yearId = Number(selectedTahunAjaranId.value);
  if (
    !isAdmin ||
    mode.value !== 'summary' ||
    !Number.isInteger(yearId) ||
    yearId < 1
  ) {
    summaryData.value = null;
    summaryLoading.value = false;
    return;
  }
  const requestId = ++summaryRequest;
  summaryLoading.value = true;
  summaryError.value = '';
  try {
    const response = await jadwalMataPelajaranService.getDaySummary(yearId);
    if (requestId !== summaryRequest || mode.value !== 'summary') return;
    summaryData.value = response.data;
    summaryPage.value = 1;
  } catch (error) {
    if (requestId !== summaryRequest) return;
    summaryData.value = null;
    summaryError.value = getApiErrorMessage(
      error,
      'Gagal mengambil rekap hari jadwal.',
    );
  } finally {
    if (requestId === summaryRequest) summaryLoading.value = false;
  }
};

const loadMasters = async () => {
  masterLoading.value = true;
  masterError.value = '';
  try {
    const [yearResponse, classResponse] = await Promise.all([
      tahunAjaranService.getAllOption(),
      daftarKelasService.getOptions(),
    ]);
    years.value = yearResponse.data.list ?? [];
    classes.value = classResponse.data ?? [];
    if (
      selectedLevel.value !== ALL_LEVELS &&
      !levelOptions.value.some(
        (option) => option.id === selectedLevel.value,
      )
    ) {
      selectedLevel.value = '';
    }
    if (
      selectedKelasId.value &&
      !filteredClasses.value.some(
        (kelas) =>
          String(kelas.id) === String(selectedKelasId.value),
      )
    ) {
      selectedKelasId.value = '';
    }
    if (!selectedTahunAjaranId.value) {
      const activeYear = findUniqueCurrentAcademicYear(years.value);
      if (activeYear) {
        selectedTahunAjaranId.value = activeYear.id;
      }
    }
    await fetchLegacyCount();
  } catch (error) {
    masterError.value = getApiErrorMessage(
      error,
      'Gagal memuat pilihan tahun ajaran dan kelas.',
    );
    years.value = [];
    classes.value = [];
    selectedTahunAjaranId.value = '';
    selectedKelasId.value = '';
    resetTable();
  } finally {
    masterLoading.value = false;
  }
};

watch(selectedTahunAjaranId, (value, previous) => {
  if (String(value) === String(previous)) return;
  if (navigatingFromSummary) return;
  selectedLevel.value = '';
  selectedKelasId.value = '';
  selectedDay.value = ALL_DAYS;
});

watch(selectedLevel, (value, previous) => {
  if (value === previous || navigatingFromSummary) return;
  selectedKelasId.value = '';
  selectedDay.value = ALL_DAYS;
});

watch(selectedKelasId, (value, previous) => {
  if (String(value) === String(previous) || navigatingFromSummary) return;
  selectedDay.value = ALL_DAYS;
});

watch(
  [selectedTahunAjaranId, selectedLevel, selectedKelasId, selectedDay, mode],
  () => {
    if (navigatingFromSummary) return;
    resetTable();
    if (canLoadSchedule.value) fetchData();
  },
);

watch(
  () => [mode.value, selectedTahunAjaranId.value],
  () => {
    summaryPage.value = 1;
    if (mode.value === 'summary') {
      fetchSummary();
    } else {
      summaryRequest += 1;
    }
  },
);

watch(
  [summaryDays, selectedLevel, summarySearch, summaryOnlyEmpty],
  () => {
    summaryPage.value = 1;
  },
);

const changeMode = (nextMode: PageMode) => {
  if (nextMode === 'summary' && !isAdmin) return;
  if (mode.value === nextMode) return;
  mode.value = nextMode;
};

const toggleSummaryDay = (day: JadwalHari) => {
  summaryDays.value = summaryDays.value.includes(day)
    ? summaryDays.value.filter((value) => value !== day)
    : [...summaryDays.value, day];
};

const openSummaryCell = async (
  row: ReturnType<typeof buildDayCoverageRows>['rows'][number],
  day: JadwalHari,
) => {
  navigatingFromSummary = true;
  mode.value = 'normal';
  selectedTahunAjaranId.value = summaryData.value?.tahun_ajaran_id ?? '';
  selectedLevel.value =
    row.kelas.level === null ? ALL_LEVELS : String(row.kelas.level);
  selectedKelasId.value = row.kelas.id;
  selectedDay.value = day;
  searchQuery.value = '';
  resetTable();
  await nextTick();
  navigatingFromSummary = false;
  fetchData();
};

const invalidateSummary = () => {
  summaryRequest += 1;
  summaryData.value = null;
};

const handleAdd = () => {
  if (!canCreateSchedule.value) return;
  formMode.value = 'add';
  selectedJadwal.value = null;
  showFormModal.value = true;
};

const handleEdit = (row: JadwalMataPelajaran) => {
  formMode.value = 'edit';
  selectedJadwal.value = {
    ...row,
    level: selectedClass.value?.level ?? null,
  };
  showFormModal.value = true;
};

const handleAssignLegacy = (row: JadwalMataPelajaran) => {
  selectedLegacyJadwal.value = { ...row };
  showLegacyModal.value = true;
};

const handleDelete = (row: JadwalMataPelajaran) => {
  const subjectName = escapeHtml(row.subject?.name || 'mata pelajaran ini');
  displayConfirmation(
    'Konfirmasi Hapus',
    `Apakah Anda yakin ingin menghapus jadwal <strong>${subjectName}</strong>?`,
    async () => {
      try {
        await jadwalMataPelajaranService.delete(row.id.toString());
        invalidateSummary();
        displayNotification('Jadwal mata pelajaran berhasil dihapus.', 'success');
        await fetchData();
        await fetchLegacyCount();
      } catch (error) {
        displayNotification(
          getApiErrorMessage(error, 'Gagal menghapus jadwal mata pelajaran.'),
          'error',
        );
      }
    },
  );
};

const handleFormSaved = async (message: string) => {
  showFormModal.value = false;
  selectedJadwal.value = null;
  invalidateSummary();
  displayNotification(message, 'success');
  await Promise.all([fetchData(), fetchLegacyCount()]);
};

const handleLegacySaved = async (message: string) => {
  showLegacyModal.value = false;
  selectedLegacyJadwal.value = null;
  invalidateSummary();
  displayNotification(message, 'success');
  await Promise.all([fetchData(), fetchLegacyCount()]);
};

const formatTime = (time?: string) => {
  if (!time) return '-';
  const [hour, minute] = time.split(':');
  return `${hour}.${minute}`;
};

onMounted(loadMasters);
</script>

<template>
  <div class="px-4 py-6 sm:px-8">
    <div class="mb-8">
      <h1
        class="mb-2 text-3xl font-black uppercase tracking-tight text-[#0f2155] dark:text-white"
      >
        Jadwal Mata Pelajaran
      </h1>
      <p class="text-xs font-medium uppercase tracking-[0.2em] text-gray-400">
        Tahun Ajaran → Level → Kelas → Hari → Jadwal
      </p>
    </div>

    <section class="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div class="mb-4 flex flex-wrap items-center gap-2" role="tablist" aria-label="Mode jadwal">
        <button
          type="button"
          role="tab"
          :aria-selected="mode === 'normal'"
          class="rounded-lg px-4 py-2 text-sm font-semibold transition"
          :class="
            mode === 'normal'
              ? 'bg-[#0f2155] text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          "
          @click="changeMode('normal')"
        >
          Jadwal Tahun Ajaran
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="mode === 'legacy'"
          class="rounded-lg px-4 py-2 text-sm font-semibold transition"
          :class="
            mode === 'legacy'
              ? 'bg-amber-600 text-white'
              : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
          "
          @click="changeMode('legacy')"
        >
          Belum ditetapkan tahun ajaran ({{ legacyTotal }})
        </button>
        <button
          v-if="isAdmin"
          type="button"
          role="tab"
          :aria-selected="mode === 'summary'"
          class="rounded-lg px-4 py-2 text-sm font-semibold transition"
          :class="
            mode === 'summary'
              ? 'bg-cyan-700 text-white'
              : 'bg-cyan-50 text-cyan-800 hover:bg-cyan-100'
          "
          @click="changeMode('summary')"
        >
          Rekap Hari Kosong
        </button>
      </div>

      <div v-if="masterLoading" class="py-4 text-sm text-slate-500">
        Memuat pilihan tahun ajaran dan kelas...
      </div>
      <div
        v-else-if="masterError"
        class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4"
        role="alert"
      >
        <span class="text-sm text-rose-700">{{ masterError }}</span>
        <button
          type="button"
          class="rounded-lg border border-rose-300 bg-white px-3 py-2 text-sm font-semibold text-rose-700"
          @click="loadMasters"
        >
          Coba lagi
        </button>
      </div>
      <div
        v-else-if="mode === 'normal'"
        class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"
      >
        <SelectFieldCustom
          v-model="selectedTahunAjaranId"
          id="jadwal-filter-tahun-ajaran"
          label="Tahun Ajaran"
          :options="yearSelectOptions"
          placeholder="Pilih tahun ajaran"
          required
          :note="
            years.length && !selectedTahunAjaranId
              ? 'Belum ada satu tahun ajaran aktif/default. Pilih tahun ajaran secara manual.'
              : undefined
          "
        />
        <SelectFieldCustom
          v-if="selectedYear"
          v-model="selectedLevel"
          id="jadwal-filter-level"
          label="Level"
          :options="levelOptions"
          placeholder="Pilih level"
        />
        <SelectFieldCustom
          v-if="selectedYear && selectedLevel"
          v-model="selectedKelasId"
          id="jadwal-filter-kelas"
          label="Kelas"
          :options="filteredClasses"
          placeholder="Pilih kelas"
          required
          :disabled="!selectedTahunAjaranId"
        />
        <SelectFieldCustom
          v-if="hasCompleteContext"
          v-model="selectedDay"
          id="jadwal-filter-hari"
          label="Hari"
          :options="dayOptions"
          placeholder="Semua Hari"
          :disabled="!selectedTahunAjaranId"
        />
      </div>
      <div
        v-else-if="mode === 'summary'"
        class="space-y-4"
      >
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SelectFieldCustom
            v-model="selectedTahunAjaranId"
            id="rekap-tahun-ajaran"
            label="Tahun Ajaran"
            :options="yearSelectOptions"
            placeholder="Pilih tahun ajaran"
            required
          />
          <SelectFieldCustom
            v-model="selectedLevel"
            id="rekap-level"
            label="Level"
            :options="levelOptions"
            placeholder="Pilih level"
          />
        </div>
        <fieldset>
          <legend class="mb-2 text-sm font-medium text-gray-700">
            Hari yang diperiksa
          </legend>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="day in JADWAL_HARI_OPTIONS"
              :key="day.id"
              type="button"
              class="rounded-lg border px-3 py-2 text-sm font-semibold"
              :class="
                summaryDays.includes(day.id)
                  ? 'border-cyan-700 bg-cyan-700 text-white'
                  : 'border-slate-300 bg-white text-slate-700'
              "
              :aria-pressed="summaryDays.includes(day.id)"
              @click="toggleSummaryDay(day.id)"
            >
              {{ day.name }}
            </button>
          </div>
        </fieldset>
        <div class="flex flex-col gap-3 md:flex-row md:items-center">
          <label class="flex-1 text-sm font-medium text-gray-700">
            Cari nama kelas
            <input
              v-model="summarySearch"
              type="search"
              class="mt-2 w-full rounded-lg border border-gray-300 px-4 py-2"
              placeholder="Cari kelas..."
            />
          </label>
          <label class="flex items-center gap-2 text-sm text-gray-700">
            <input
              v-model="summaryOnlyEmpty"
              type="checkbox"
              class="h-4 w-4 rounded border-gray-300"
            />
            Hanya kelas dengan hari kosong
          </label>
        </div>
      </div>
      <p
        v-if="
          !masterLoading &&
          !masterError &&
          mode === 'normal' &&
          hasCompleteContext &&
          !hasSpecificDay
        "
        class="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800"
        role="note"
      >
        Pilih hari terlebih dahulu untuk melihat daftar dan menambah jadwal.
      </p>
    </section>

    <div
      v-if="!masterLoading && !masterError && mode === 'normal' && !years.length"
      class="mb-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600"
    >
      Belum ada tahun ajaran. Tambahkan tahun ajaran terlebih dahulu.
    </div>
    <div
      v-else-if="
        !masterLoading &&
        !masterError &&
        mode === 'normal' &&
        !classes.length
      "
      class="mb-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600"
    >
      Belum ada kelas. Tambahkan kelas terlebih dahulu.
    </div>
    <div
      v-else-if="
        !masterLoading &&
        !masterError &&
        mode === 'normal' &&
        !hasCompleteContext
      "
      class="mb-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600"
    >
      Pilih tahun ajaran dan kelas untuk mulai melihat jadwal.
    </div>

    <div
      v-if="mode === 'legacy' && !masterLoading && !masterError"
      class="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
    >
      Jadwal lama tidak ditebak tahunnya oleh sistem. Tetapkan tahun hanya setelah
      memeriksa ringkasan dan tanggal absensinya. Penetapan mempertahankan ID jadwal
      dan seluruh riwayat presensi.
    </div>

    <div
      v-if="contextLabel && mode === 'normal'"
      class="mb-4 flex flex-wrap items-center justify-between gap-2"
    >
      <p class="text-sm font-semibold text-slate-700">
        Konteks: <span class="text-[#0f2155]">{{ contextLabel }}</span>
      </p>
      <p class="text-xs text-slate-500">
        Jumlah siswa kelas saat ini tidak ditampilkan sebagai data historis.
      </p>
    </div>

    <section v-if="mode === 'summary'" class="space-y-4">
      <div
        v-if="!selectedTahunAjaranId"
        class="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600"
      >
        Pilih tahun ajaran untuk memuat rekap hari kosong.
      </div>
      <div
        v-else-if="!summaryDays.length"
        class="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800"
        role="status"
      >
        Pilih minimal satu hari yang akan diperiksa.
      </div>
      <div
        v-else-if="summaryLoading"
        class="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500"
      >
        Memuat rekap hari jadwal...
      </div>
      <div
        v-else-if="summaryError"
        class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4"
        role="alert"
      >
        <span class="text-sm text-rose-700">{{ summaryError }}</span>
        <button
          type="button"
          class="rounded-lg border border-rose-300 bg-white px-3 py-2 text-sm font-semibold text-rose-700"
          @click="fetchSummary"
        >
          Coba lagi
        </button>
      </div>
      <div
        v-else-if="summaryData && !summaryData.classes.length"
        class="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600"
      >
        Belum ada kelas pada sekolah ini.
      </div>
      <template v-else-if="summaryCoverage">
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div class="rounded-xl border border-slate-200 bg-white p-4">
            <p class="text-xs uppercase text-slate-500">Kelas diperiksa</p>
            <p class="mt-1 text-2xl font-bold text-slate-800">
              {{ summaryCoverage.summary.classCount }}
            </p>
          </div>
          <div class="rounded-xl border border-slate-200 bg-white p-4">
            <p class="text-xs uppercase text-slate-500">
              Kelas dengan hari kosong
            </p>
            <p class="mt-1 text-2xl font-bold text-amber-700">
              {{ summaryCoverage.summary.classesWithEmptyDay }}
            </p>
          </div>
          <div class="rounded-xl border border-slate-200 bg-white p-4">
            <p class="text-xs uppercase text-slate-500">
              Pasangan kelas-hari kosong
            </p>
            <p class="mt-1 text-2xl font-bold text-rose-700">
              {{ summaryCoverage.summary.emptyPairCount }}
            </p>
          </div>
        </div>
        <p class="text-xs text-slate-500">
          Angka menunjukkan jumlah entri jadwal. Kosong berarti belum ada jadwal
          pada hari yang diperiksa.
        </p>
        <div
          v-if="!summaryVisibleRows.length"
          class="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600"
        >
          {{ summaryEmptyMessage }}
        </div>
        <div v-else class="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table class="min-w-full text-sm">
            <thead class="bg-slate-50">
              <tr>
                <th class="px-4 py-3 text-left font-semibold text-slate-600">
                  Kelas
                </th>
                <th
                  v-for="day in orderedSummaryDays"
                  :key="day"
                  class="px-3 py-3 text-center font-semibold text-slate-600"
                >
                  {{ JADWAL_HARI_LABELS[day] }}
                </th>
                <th class="px-3 py-3 text-center font-semibold text-slate-600">
                  Hari kosong
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="row in summaryPageRows"
                :key="row.kelas.id"
                class="border-t border-slate-100"
              >
                <td class="px-4 py-3 font-semibold text-slate-800">
                  {{ row.kelas.name ?? `Kelas ${row.kelas.id}` }}
                  <span class="ml-1 text-xs font-normal text-slate-400">
                    Level {{ row.kelas.level ?? '-' }}
                  </span>
                </td>
                <td
                  v-for="cell in row.days"
                  :key="cell.day"
                  class="px-3 py-3 text-center"
                >
                  <button
                    type="button"
                    class="rounded-lg px-2 py-1 text-xs font-bold"
                    :class="
                      cell.empty
                        ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    "
                    :aria-label="`${row.kelas.name ?? `Kelas ${row.kelas.id}`}, ${JADWAL_HARI_LABELS[cell.day]}, ${cell.empty ? 'Kosong' : `${cell.count} entri jadwal`}`"
                    @click="openSummaryCell(row, cell.day)"
                  >
                    {{ cell.empty ? 'Kosong' : cell.count }}
                  </button>
                </td>
                <td class="px-3 py-3 text-center font-bold text-slate-700">
                  {{ row.emptyDayCount }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div
          v-if="summaryVisibleRows.length"
          class="flex items-center justify-between text-sm text-slate-600"
        >
          <span>Total kelas: {{ summaryVisibleRows.length }}</span>
          <div class="flex items-center gap-2">
            <button
              type="button"
              class="rounded border px-3 py-1 disabled:opacity-40"
              :disabled="summaryPage <= 1"
              @click="summaryPage -= 1"
            >
              Previous
            </button>
            <span>Halaman {{ summaryPage }} / {{ summaryTotalPages }}</span>
            <button
              type="button"
              class="rounded border px-3 py-1 disabled:opacity-40"
              :disabled="summaryPage >= summaryTotalPages"
              @click="summaryPage += 1"
            >
              Next
            </button>
          </div>
        </div>
      </template>
    </section>

    <BaseTable
      v-if="mode !== 'summary'"
      :columns="tableColumns"
      :data="dataJadwal"
      :loading="isLoading"
      :pagination="paginationProps"
      search-placeholder="Cari mata pelajaran atau kelas..."
      add-label="Tambah Jadwal Mata Pelajaran"
      :show-add="mode === 'normal'"
      :add-disabled="!canCreateSchedule"
      :show-actions="false"
      :show-numbering="false"
      @search="fetchData"
      @add="handleAdd"
      @page-change="pageNow"
    >
      <template #empty>
        <p class="empty-state-title">
          {{
            mode === 'legacy'
              ? 'Tidak ada jadwal legacy'
              : hasCompleteContext
                ? !hasSpecificDay
                  ? 'Pilih hari terlebih dahulu'
                  : hasActiveScheduleFilter
                    ? 'Tidak ada jadwal yang cocok dengan filter'
                    : 'Belum ada jadwal'
                : 'Pilih konteks jadwal'
          }}
        </p>
        <p class="empty-state-desc">
          {{
            mode === 'legacy'
              ? 'Semua jadwal lama sudah memiliki tahun ajaran.'
              : hasCompleteContext
                ? !hasSpecificDay
                  ? 'Daftar jadwal akan dimuat setelah hari dipilih.'
                  : hasActiveScheduleFilter
                    ? filteredEmptyDescription
                    : 'Tambahkan jadwal untuk tahun ajaran dan kelas ini.'
                : 'Tahun ajaran dan kelas wajib dipilih terlebih dahulu.'
          }}
        </p>
      </template>

      <template #cell-subject_name="{ row }">
        <span class="font-mono text-xs">{{ row.subject?.name ?? '-' }}</span>
      </template>

      <template #cell-guru="{ row }">
        <div class="flex items-center justify-center gap-2">
          <PegawaiAvatar
            :name="row.pegawai?.name"
            :photo="row.pegawai?.photo"
            :size="32"
          />
          <span class="font-mono text-xs">{{ row.pegawai?.name ?? '-' }}</span>
        </div>
      </template>

      <template #cell-kelas="{ row }">
        <span class="font-mono text-xs">{{ row.kelas?.name ?? '-' }}</span>
      </template>

      <template #cell-hari="{ row }">
        <span class="font-mono text-xs capitalize">{{ row.day ?? '-' }}</span>
      </template>

      <template #cell-ruangan="{ row }">
        <span class="font-mono text-xs">{{ row.room?.name ?? '-' }}</span>
      </template>

      <template #cell-waktu="{ row }">
        <span class="font-mono text-xs text-gray-800">
          {{ formatTime(row.start_time) }} - {{ formatTime(row.end_time) }}
        </span>
      </template>

      <template #cell-action="{ row }">
        <div class="flex justify-center gap-2">
          <template v-if="mode === 'legacy'">
            <button
              type="button"
              class="rounded-lg bg-amber-100 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-200"
              @click="handleAssignLegacy(row)"
            >
              Tetapkan Tahun
            </button>
          </template>
          <template v-else>
            <LightButton @click="handleEdit(row)" title="Edit Jadwal Mata Pelajaran">
              <EditIcon />
            </LightButton>
          </template>
          <DangerButton @click="handleDelete(row)" title="Hapus Jadwal Mata Pelajaran">
            <DeleteIcon />
          </DangerButton>
        </div>
      </template>
    </BaseTable>

    <Notification
      :show-notification="showNotification"
      :notification-type="notificationType"
      :notification-message="notificationMessage"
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

    <JadwalMataPelajaranFormModal
      :show="showFormModal"
      :mode="formMode"
      :initial-data="selectedJadwal"
      :context="scheduleContext"
      @close="
        showFormModal = false;
        selectedJadwal = null;
      "
      @saved="handleFormSaved"
    />

    <LegacyScheduleYearModal
      :show="showLegacyModal"
      :schedule="selectedLegacyJadwal"
      :years="yearSelectOptions"
      @close="
        showLegacyModal = false;
        selectedLegacyJadwal = null;
      "
      @saved="handleLegacySaved"
    />
  </div>
</template>
