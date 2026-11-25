<script setup lang="ts">
import BaseTable from '@/components/Table/BaseTable.vue';
import PegawaiAvatar from '@/components/Pegawai/PegawaiAvatar.vue';
import { usePagination } from '@/composables/usePaginations';
import { ringkasanService } from '@/service/sekolah/ringkasan';
import { onMounted, ref, markRaw } from 'vue';
import EmployeeAttendancePrintModal from './components/EmployeeAttendancePrintModal.vue';
import type { EmployeeReportType } from './employeeAttendanceReport';
const printReportType = ref<EmployeeReportType | null>(null);
import {
  IconUsers,
  IconUserCheck,
  IconMail,
  IconSchool,
  IconCash,
  IconPencil,
  IconMars,
  IconVenus,
  IconPrinter,
  IconBriefcase,
  IconHeart,
  IconMedicalCross,
  IconInfoCircle,
} from '@tabler/icons-vue';

// --- Dashboard Statistics ---
const stats = ref([
  { label: 'Total Pegawai', value: 0, key: 'total_pegawai', icon: markRaw(IconUsers) },
  {
    label: 'Total Pegawai Belum Absensi',
    value: 0,
    key: 'total_pegawai_belum_absensi',
    icon: markRaw(IconUserCheck),
  },
  {
    label: 'Total Pegawai Izin',
    value: 0,
    key: 'total_pegawai_izin',
    icon: markRaw(IconMail),
  },
  {
    label: 'Pegawai Terlambat Hari Ini',
    value: 0,
    key: 'total_pegawai_terlambat',
    icon: markRaw(IconInfoCircle),
  },
  { label: 'Total Siswa', value: 0, key: 'total_siswa', icon: markRaw(IconSchool) },
  {
    label: 'Total Siswa Tunggak Spp',
    value: 0,
    key: 'total_siswa_nunggak_spp',
    icon: markRaw(IconCash),
  },
  {
    label: 'Total Pendaftar PPDB',
    value: 0,
    key: 'total_pendaftar_ppdb',
    icon: markRaw(IconPencil),
  },
]);

const loadingStats = ref(true);

const fetchStats = async () => {
  try {
    const response = await ringkasanService.getStats();
    if (response && response.data) {
      stats.value = stats.value.map((s) => ({
        ...s,
        value: response.data[s.key] || 0,
      }));
    }
  } catch (error) {
    console.error('Error fetching stats:', error);
  } finally {
    loadingStats.value = false;
  }
};

// Table Riwayat Absensi Pegawai Hari Ini
const attendanceColumns = [
  {
    key: 'pegawai_info',
    label: 'Informasi Pegawai',
    headerClass: 'text-left pl-4',
    cellClass: 'text-left pl-4',
  },
  {
    key: 'status_pegawai',
    label: 'Status',
    headerClass: 'text-center w-[15%]',
    cellClass: 'text-center',
  },
  {
    key: 'status_presensi',
    label: 'Presensi',
    headerClass: 'text-center w-[20%]',
    cellClass: 'text-center',
  },
];

const dataAttendance = ref([]);
const isLoadingAttendance = ref(false);
const searchQueryAttendance = ref('');

const fetchAttendance = async (keyword?: string) => {
  if (typeof keyword === 'string') {
    searchQueryAttendance.value = keyword;
    currentPageAttendance.value = 1;
  }
  isLoadingAttendance.value = true;
  try {
    const response = await ringkasanService.getHistoryPegawaiAbsensiToday(
      searchQueryAttendance.value,
      currentPageAttendance.value,
      perPageAttendance.value,
    );
    dataAttendance.value = response.data.list;
    totalRowAttendance.value = response.data.total;
  } catch (error) {
    console.error('Error fetching attendance:', error);
  } finally {
    isLoadingAttendance.value = false;
  }
};

const {
  currentPage: currentPageAttendance,
  totalPages: totalPagesAttendance,
  pages: pagesAttendance,
  totalRow: totalRowAttendance,
  pageNow: pageNowAttendance,
  perPage: perPageAttendance,
} = usePagination(() => fetchAttendance(), { perPage: 5 });

const paginationAttendance = ref({
  currentPage: currentPageAttendance,
  totalPages: totalPagesAttendance,
  pages: pagesAttendance,
  totalRow: totalRowAttendance,
  perPage: perPageAttendance,
});

// --- Riwayat Pembayaran SPP (Dummy Data) ---
const sppColumns = [
  {
    key: 'siswa_info',
    label: 'Siswa & Kelas',
    headerClass: 'text-left pl-4',
    cellClass: 'text-left pl-4',
  },
  {
    key: 'bulan',
    label: 'Bulan',
    headerClass: 'text-center w-[20%]',
    cellClass: 'text-center',
  },
  {
    key: 'status_pembayaran',
    label: 'Status',
    headerClass: 'text-center w-[20%]',
    cellClass: 'text-center',
  },
];

const dummySppData = ref([
  { id: 1, name: 'Ahmad Fauzi', kelas: 'XII IPA 1', bulan: 'April 2026', status: 'Lunas' },
  { id: 2, name: 'Siti Aminah', kelas: 'XII IPA 2', bulan: 'April 2026', status: 'Tunggak' },
  { id: 3, name: 'Budi Santoso', kelas: 'XI IPS 1', bulan: 'Maret 2026', status: 'Lunas' },
  { id: 4, name: 'Dewi Lestari', kelas: 'X Bahasa', bulan: 'April 2026', status: 'Tunggak' },
  { id: 5, name: 'Eko Prasetyo', kelas: 'XII IPA 1', bulan: 'April 2026', status: 'Lunas' },
]);

const getStatusPegawaiClass = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'pns':
      return 'bg-blue-50 text-blue-600 border-blue-100';
    case 'pppk':
      return 'bg-teal-50 text-teal-600 border-teal-100';
    case 'honorer':
      return 'bg-orange-50 text-orange-600 border-orange-100';
    case 'kontrak':
      return 'bg-purple-50 text-purple-600 border-purple-100';
    default:
      return 'bg-gray-50 text-gray-500 border-gray-100';
  }
};

const getStatusPresensiClass = (status: string) => {
  switch (status) {
    case 'Hadir':
      return 'bg-green-100 text-green-700 border-green-200';
    case 'Izin':
      return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    case 'Belum Absensi':
      return 'bg-gray-100 text-gray-700 border-gray-200';
    default:
      return 'bg-gray-50 text-gray-500 border-gray-100';
  }
};

const getPermitLabel = (type: string) => {
  switch (type?.toLowerCase()) {
    case 'dinas_luar':
      return 'Dinas Luar';
    case 'izin':
      return 'Izin';
    case 'cuti_hamil':
      return 'Cuti Hamil';
    case 'sakit':
      return 'Sakit';
    default:
      return type;
  }
};

const getPermitIcon = (type: string) => {
  switch (type?.toLowerCase()) {
    case 'dinas_luar':
      return IconBriefcase;
    case 'izin':
      return IconMail;
    case 'cuti_hamil':
      return IconHeart;
    case 'sakit':
      return IconMedicalCross;
    default:
      return IconInfoCircle;
  }
};

const getStatusSppClass = (status: string) => {
  return status === 'Lunas'
    ? 'bg-blue-100 text-blue-700 border-blue-200'
    : 'bg-rose-100 text-rose-700 border-rose-200';
};

onMounted(() => {
  fetchStats();
  fetchAttendance();
});
</script>

<template>
  <div class="px-8 py-6 min-h-screen bg-[#f8fafc] dark:bg-gray-950">
    <!-- Header -->
    <div class="mb-10">
      <h1
        class="text-3xl font-black school-theme-accent dark:text-white mb-2 uppercase tracking-tight font-semibold"
      >
        Ringkasan Dashboard
      </h1>
      <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
        Laporan aktivitas harian & statistik sekolah
      </p>
    </div>

    <!-- Main Content Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <!-- Left Column (Tables) -->
      <div class="lg:col-span-8 space-y-10">
        <!-- Riwayat Absensi Table Section -->
        <section>
          <div class="flex items-center justify-between mb-4 px-2">
            <h2 class="text-xl font-black font-medium school-theme-accent dark:text-white">
              Riwayat Absensi Pegawai Hari Ini
            </h2>
            <div
              class="h-1 flex-1 mx-4 bg-gradient-to-r from-green-500/20 to-transparent rounded-full"
            ></div>
          </div>

          <BaseTable
            :columns="attendanceColumns"
            :data="dataAttendance"
            :loading="isLoadingAttendance"
            :pagination="paginationAttendance"
            :show-add="false"
            :show-actions="false"
            :show-numbering="false"
            search-placeholder="Cari pegawai..."
            @search="fetchAttendance"
            @page-change="pageNowAttendance"
          >
            <template #cell-pegawai_info="{ row }">
              <div class="flex items-center gap-3 py-1">
                <!-- Avatar with Gender Indicator -->
                <div class="relative">
                  <PegawaiAvatar :name="row.name" :photo="row.photo" :size="40" />
                  <div
                    class="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white flex items-center justify-center text-[8px]"
                    :class="
                      row.gender === 'laki_laki'
                        ? 'bg-blue-500 text-white'
                        : 'bg-rose-500 text-white'
                    "
                  >
                    <IconMars v-if="row.gender === 'laki_laki'" size="10" />
                    <IconVenus v-else size="10" />
                  </div>
                </div>

                <!-- Main Info -->
                <div class="flex flex-col">
                  <div class="flex items-center gap-2">
                    <span class="font-medium text-gray-800 text-sm leading-none">{{
                      row.name
                    }}</span>
                  </div>
                  <div class="flex items-center gap-2 mt-1">
                    <span class="text-[10px] text-gray-400 font-medium tabular-nums font-mono">
                      {{ row.nip || 'NIP Belum Terdaftar' }}
                    </span>
                    <span class="text-gray-200">|</span>
                    <span
                      class="text-[10px] school-theme-accent font-black font-semibold uppercase tracking-tight"
                    >
                      {{ row.jabatan || 'Staf Sekolah' }}
                    </span>
                  </div>
                </div>
              </div>
            </template>

            <template #cell-status_pegawai="{ row }">
              <span
                :class="[
                  'text-[9px] font-black font-semibold uppercase tracking-widest px-2 py-1 rounded-md border leading-none',
                  getStatusPegawaiClass(row.status_pegawai),
                ]"
              >
                {{ row.status_pegawai }}
              </span>
            </template>

            <template #cell-status_presensi="{ row }">
              <div class="flex flex-col items-center gap-1.5">
                <span
                  :class="[
                    'text-[10px] font-black font-semibold uppercase tracking-widest px-3 py-1 rounded-lg border leading-none shadow-sm',
                    getStatusPresensiClass(row.status_presensi),
                  ]"
                >
                  {{ row.status_presensi }}
                </span>
                <span
                  v-if="row.attendance_evaluation"
                  class="text-[9px] font-bold px-2 py-0.5 rounded-full border"
                  :class="{
                    'bg-emerald-50 text-emerald-700 border-emerald-200':
                      row.attendance_evaluation === 'ON_TIME',
                    'bg-rose-50 text-rose-700 border-rose-200':
                      row.attendance_evaluation === 'LATE',
                    'bg-gray-50 text-gray-600 border-gray-200':
                      row.attendance_evaluation === 'NOT_EVALUATED',
                  }"
                  :title="row.evaluation_reason || ''"
                >
                  {{ row.evaluation_label }}
                </span>
                <div
                  v-if="row.status_izin"
                  class="flex items-center gap-1.5 px-2 py-0.5 bg-yellow-50 border border-yellow-100 rounded-md"
                >
                  <component
                    :is="getPermitIcon(row.status_izin)"
                    size="10"
                    class="text-yellow-600"
                  />
                  <span
                    class="text-[9px] text-yellow-700 font-semibold uppercase tracking-tight italic"
                  >
                    {{ getPermitLabel(row.status_izin) }}
                  </span>
                </div>
              </div>
            </template>
          </BaseTable>
        </section>

        <!-- Riwayat SPP Table Section -->
        <section>
          <div class="flex items-center justify-between mb-4 px-2">
            <h2 class="text-xl font-black font-medium school-theme-accent dark:text-white">
              Riwayat Pembayaran SPP Hari ini
            </h2>
            <div
              class="h-1 flex-1 mx-4 bg-gradient-to-r from-[#828222]/20 to-transparent rounded-full"
            ></div>
          </div>

          <BaseTable
            :columns="sppColumns"
            :data="dummySppData"
            :loading="false"
            :with-pagination="false"
            :show-add="false"
            :show-actions="false"
            :show-numbering="false"
            :show-search="false"
          >
            <template #cell-siswa_info="{ row }">
              <div class="flex items-center gap-3 py-1">
                <div
                  class="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-sm border border-amber-100"
                >
                  {{ row.name?.charAt(0) }}
                </div>
                <div class="flex flex-col">
                  <span class="font-medium text-gray-800 text-sm">{{ row.name }}</span>
                  <span class="text-[11px] text-gray-400 font-medium">{{ row.kelas }}</span>
                </div>
              </div>
            </template>

            <template #cell-status_pembayaran="{ row }">
              <span
                :class="[
                  'text-[10px] font-black font-medium uppercase tracking-widest px-3 py-1 rounded-lg border leading-none',
                  getStatusSppClass(row.status),
                ]"
              >
                {{ row.status }}
              </span>
            </template>
          </BaseTable>
        </section>
      </div>

      <!-- Right Column (Stats & Buttons) -->
      <div class="lg:col-span-4 space-y-6">
        <!-- Stats Sidebar -->
        <div
          class="bg-white dark:bg-gray-900 rounded-[2rem] border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden"
        >
          <div
            class="p-6 border-bottom border-gray-50 bg-gray-50/30 flex items-center justify-between"
          >
            <h3
              class="text-xs font-black font-semibold school-theme-accent dark:text-white uppercase tracking-widest"
            >
              Statistik Hari Ini
            </h3>
            <div class="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
          </div>

          <div class="p-6 space-y-4">
            <div
              v-for="stat in stats"
              :key="stat.key"
              class="flex items-center justify-between p-4 rounded-2xl hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100 group"
            >
              <div class="flex flex-col">
                <span
                  class="school-hover-accent text-[10px] font-black font-semibold text-gray-400 uppercase tracking-widest mb-1 transition-colors"
                >
                  {{ stat.label }}
                </span>
                <span v-if="loadingStats" class="h-4 w-12 bg-gray-100 animate-pulse rounded"></span>
                <span
                  v-else
                  class="text-xl font-medium school-theme-accent dark:text-white tabular-nums"
                >
                  {{ stat.value.toLocaleString('id-ID') }}
                </span>
              </div>
              <div
                class="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-gray-300 group-hover:bg-white group-hover:shadow-sm transition-all"
              >
                <component
                  :is="stat.icon"
                  class="school-hover-accent w-5 h-5 opacity-40 group-hover:opacity-100 transition-all"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="flex flex-col gap-3">
          <button
            type="button"
            @click="printReportType = 'rekap'"
            class="school-theme-primary-action w-full p-5 rounded-2xl flex items-center justify-between transition-all active:scale-95 shadow-lg group"
          >
            <span class="font-black text-sm uppercase tracking-wider font-medium"
              >Rekap Absensi</span
            >
            <div class="flex items-center gap-2">
              <span class="text-[12px] font-medium opacity-50 uppercase">CETAK PDF</span>
              <IconPrinter size="20" class="group-hover:animate-bounce" />
            </div>
          </button>

          <button
            type="button"
            @click="printReportType = 'riwayat'"
            class="school-theme-primary-action w-full p-5 rounded-2xl flex items-center justify-between transition-all active:scale-95 shadow-lg group"
          >
            <span class="font-black text-sm uppercase tracking-wider font-medium"
              >Riwayat Absensi</span
            >
            <div class="flex items-center gap-2">
              <span class="text-[12px] font-medium opacity-50 uppercase">CETAK PDF</span>
              <IconPrinter size="20" class="group-hover:animate-bounce" />
            </div>
          </button>
        </div>
      </div>
    </div>
    <EmployeeAttendancePrintModal
      v-if="printReportType"
      :key="printReportType"
      :jenis="printReportType"
      @close="printReportType = null"
    />
  </div>
</template>

<style scoped>
/* Any additional custom styles if needed */
</style>
