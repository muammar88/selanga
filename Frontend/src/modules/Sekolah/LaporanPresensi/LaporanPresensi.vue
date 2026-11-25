<script setup lang="ts">
import {
  IconUserCheck,
  IconFileText,
  IconBuildingHospital,
  IconBriefcase,
  IconUserX,
  IconListCheck,
  IconCalendarX,
  IconClock,
} from '@tabler/icons-vue';

import { ref, onMounted, watch } from 'vue';
import {
  get_laporan_presensi,
  get_laporan_presensi_pegawai,
} from '@/service/sekolah/laporan_presensi';
import BaseTable from '@/components/Table/BaseTable.vue';
import PegawaiAvatar from '@/components/Pegawai/PegawaiAvatar.vue';
import dayjs from 'dayjs';

const summary = ref({
  hadir: 0,
  terlambat: 0,
  izin: 0,
  sakit: 0,
  alpha: 0,
  dinas_luar: 0,
});

const list = ref<any[]>([]);
const employees = ref<any[]>([]);
const isLoading = ref(false);

const filters = ref({
  date_start: dayjs().startOf('month').format('YYYY-MM-DD'),
  date_end: dayjs().endOf('month').format('YYYY-MM-DD'),
  pegawai_id: undefined,
});

const tableColumns = [
  {
    key: 'pegawai_name',
    label: 'Nama Pegawai',
    headerClass: 'text-left pl-4',
    cellClass: 'text-left pl-4 font-semibold',
  },
  {
    key: 'jabatan',
    label: 'Jabatan',
    headerClass: 'text-left',
    cellClass: 'text-left text-gray-500',
  },
  {
    key: 'date',
    label: 'Tanggal',
    headerClass: 'text-center',
    cellClass: 'text-center',
  },
  {
    key: 'check_in_time',
    label: 'Masuk',
    headerClass: 'text-center',
    cellClass: 'text-center font-mono',
  },
  {
    key: 'check_out_time',
    label: 'Pulang',
    headerClass: 'text-center',
    cellClass: 'text-center font-mono',
  },
  {
    key: 'status',
    label: 'Status',
    headerClass: 'text-center',
    cellClass: 'text-center',
  },
  {
    key: 'evaluation_label',
    label: 'Ketepatan Waktu',
    headerClass: 'text-center',
    cellClass: 'text-center',
  },
];

async function loadEmployees() {
  try {
    const response = await get_laporan_presensi_pegawai();
    employees.value = response.data;
  } catch (error) {
    console.error(error);
  }
}

async function loadReport() {
  isLoading.value = true;
  try {
    const response = await get_laporan_presensi(filters.value);
    summary.value = response.data.summary;
    list.value = response.data.list;
  } catch (error) {
    console.error(error);
  } finally {
    isLoading.value = false;
  }
}

function getStatusClass(status: string) {
  switch (status.toLowerCase()) {
    case 'hadir':
      return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'izin':
      return 'bg-amber-100 text-amber-700 border-amber-200';
    case 'sakit':
      return 'bg-rose-100 text-rose-700 border-rose-200';
    case 'dinas luar':
      return 'bg-teal-100 text-teal-700 border-teal-200';
    case 'alpha':
      return 'bg-gray-100 text-gray-700 border-gray-200';
    default:
      return 'bg-gray-100 text-gray-700 border-gray-200';
  }
}

function getEvaluationClass(evaluation?: string) {
  switch (evaluation) {
    case 'ON_TIME':
      return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    case 'LATE':
      return 'bg-rose-100 text-rose-700 border-rose-200';
    default:
      return 'bg-gray-100 text-gray-600 border-gray-200';
  }
}

onMounted(async () => {
  await loadEmployees();
  await loadReport();
});

watch(
  filters,
  () => {
    loadReport();
  },
  { deep: true },
);
</script>

<template>
  <div class="p-6 space-y-6 animate-fade-in">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
      <div>
        <h1
          class="text-3xl font-black school-theme-accent dark:text-white mb-2 uppercase tracking-tight font-semibold"
        >
          Laporan Presensi Pegawai
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Ringkasan kehadiran pegawai berdasarkan data absensi
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <div
          class="flex items-center gap-2 bg-white dark:bg-gray-800 p-1 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm"
        >
          <input
            type="date"
            v-model="filters.date_start"
            class="border-none bg-transparent text-sm focus:ring-0 cursor-pointer"
          />
          <span class="text-gray-400 text-xs font-bold px-1">SD</span>
          <input
            type="date"
            v-model="filters.date_end"
            class="border-none bg-transparent text-sm focus:ring-0 cursor-pointer"
          />
        </div>
        <select
          v-model="filters.pegawai_id"
          class="block w-full md:w-64 pl-3 pr-10 py-2 text-sm border-gray-300 focus:outline-none focus:ring-seulanga-navy focus:border-seulanga-navy rounded-lg dark:bg-gray-800 dark:border-gray-700 dark:text-white shadow-sm"
        >
          <option :value="undefined">Semua Pegawai</option>
          <option v-for="emp in employees" :key="emp.id" :value="emp.id">
            {{ emp.name }}
          </option>
        </select>
      </div>
    </div>

    <!-- Stats Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
      <!-- Hadir -->
      <div
        class="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 relative overflow-hidden group"
      >
        <div class="flex items-center gap-3 mb-3">
          <div class="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
            <IconUserCheck class="text-lg text-blue-600 dark:text-blue-400" />
          </div>
          <span class="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider"
            >Hadir</span
          >
        </div>
        <div class="flex flex-col">
          <span class="text-2xl font-black text-gray-900 dark:text-white">{{
            isLoading ? '...' : summary.hadir
          }}</span>
          <span class="text-[10px] text-blue-600 dark:text-blue-400 font-bold uppercase"
            >Total Kehadiran</span
          >
        </div>
      </div>

      <!-- Terlambat -->
      <div
        class="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 relative overflow-hidden group"
      >
        <div class="flex items-center gap-3 mb-3">
          <div class="p-2 bg-rose-50 dark:bg-rose-900/30 rounded-lg">
            <IconClock class="text-lg text-rose-600 dark:text-rose-400" />
          </div>
          <span class="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider"
            >Terlambat</span
          >
        </div>
        <div class="flex flex-col">
          <span class="text-2xl font-black text-gray-900 dark:text-white">{{
            isLoading ? '...' : summary.terlambat
          }}</span>
          <span class="text-[10px] text-rose-600 dark:text-rose-400 font-bold uppercase"
            >Dari Total Hadir</span
          >
        </div>
      </div>

      <!-- Izin -->
      <div
        class="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 relative overflow-hidden group"
      >
        <div class="flex items-center gap-3 mb-3">
          <div class="p-2 bg-amber-50 dark:bg-amber-900/30 rounded-lg">
            <IconFileText class="text-lg text-amber-600 dark:text-amber-400" />
          </div>
          <span class="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider"
            >Izin</span
          >
        </div>
        <div class="flex flex-col">
          <span class="text-2xl font-black text-gray-900 dark:text-white">{{
            isLoading ? '...' : summary.izin
          }}</span>
          <span class="text-[10px] text-amber-600 dark:text-amber-400 font-bold uppercase"
            >Permohonan Izin</span
          >
        </div>
      </div>

      <!-- Sakit -->
      <div
        class="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 relative overflow-hidden group"
      >
        <div class="flex items-center gap-3 mb-3">
          <div class="p-2 bg-rose-50 dark:bg-rose-900/30 rounded-lg">
            <IconBuildingHospital class="text-lg text-rose-600 dark:text-rose-400" />
          </div>
          <span class="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider"
            >Sakit</span
          >
        </div>
        <div class="flex flex-col">
          <span class="text-2xl font-black text-gray-900 dark:text-white">{{
            isLoading ? '...' : summary.sakit
          }}</span>
          <span class="text-[10px] text-rose-600 dark:text-rose-400 font-bold uppercase"
            >Keterangan Sakit</span
          >
        </div>
      </div>

      <!-- Dinas Luar -->
      <div
        class="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 relative overflow-hidden group"
      >
        <div class="flex items-center gap-3 mb-3">
          <div class="p-2 bg-teal-50 dark:bg-teal-900/30 rounded-lg">
            <IconBriefcase class="text-lg text-teal-600 dark:text-teal-400" />
          </div>
          <span class="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider"
            >Dinas Luar</span
          >
        </div>
        <div class="flex flex-col">
          <span class="text-2xl font-black text-gray-900 dark:text-white">{{
            isLoading ? '...' : summary.dinas_luar
          }}</span>
          <span class="text-[10px] text-teal-600 dark:text-teal-400 font-bold uppercase"
            >Tugas Luar</span
          >
        </div>
      </div>

      <!-- Alpha -->
      <div
        class="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 relative overflow-hidden group opacity-60"
      >
        <div class="flex items-center gap-3 mb-3">
          <div class="p-2 bg-gray-50 dark:bg-gray-900/30 rounded-lg">
            <IconUserX class="text-lg text-gray-600 dark:text-gray-400" />
          </div>
          <span class="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider"
            >Alpha</span
          >
        </div>
        <div class="flex flex-col">
          <span class="text-2xl font-black text-gray-900 dark:text-white">{{
            isLoading ? '...' : summary.alpha
          }}</span>
          <span class="text-[10px] text-gray-600 dark:text-gray-400 font-bold uppercase"
            >Tanpa Keterangan</span
          >
        </div>
      </div>
    </div>

    <!-- Table Section -->
    <div
      class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden"
    >
      <div
        class="p-5 border-b border-gray-50 dark:border-gray-700 flex items-center justify-between"
      >
        <h3 class="text-lg font-bold school-theme-accent dark:text-white flex items-center gap-2">
          <IconListCheck class="school-theme-accent" />
          Detail Riwayat Presensi
        </h3>
        <div v-if="list.length > 0" class="flex gap-2">
          <!-- Potential Export Buttons -->
        </div>
      </div>

      <BaseTable
        :columns="tableColumns"
        :data="list"
        :loading="isLoading"
        :showNumbering="true"
        :showActions="false"
        :showAddButton="false"
        :showSearch="false"
        :showAdd="false"
      >
        <template #cell-pegawai_name="{ row }">
          <div class="flex items-center gap-3">
            <PegawaiAvatar :name="row.pegawai_name" :photo="row.pegawai_photo" :size="36" />
            <span class="font-semibold">{{ row.pegawai_name || '-' }}</span>
          </div>
        </template>
        <template #cell-status="{ row }">
          <span
            :class="[
              'text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border leading-none',
              getStatusClass(row.status),
            ]"
          >
            {{ row.status }}
          </span>
        </template>
        <template #cell-check_in_time="{ row }">
          <span class="text-blue-600 font-bold">{{ row.check_in_time || '--:--' }}</span>
        </template>
        <template #cell-check_out_time="{ row }">
          <span class="text-orange-600 font-bold">{{ row.check_out_time || '--:--' }}</span>
        </template>
        <template #cell-evaluation_label="{ row }">
          <div class="flex flex-col items-center gap-1">
            <span
              :class="[
                'text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border leading-none',
                getEvaluationClass(row.attendance_evaluation),
              ]"
            >
              {{ row.evaluation_label || 'Belum dievaluasi' }}
            </span>
            <span
              v-if="row.evaluation_reason"
              class="text-[9px] text-gray-400 max-w-36 truncate"
              :title="row.evaluation_reason"
            >
              {{ row.evaluation_reason }}
            </span>
          </div>
        </template>
      </BaseTable>

      <div
        v-if="!isLoading && list.length === 0"
        class="flex flex-col items-center justify-center py-20 text-gray-400"
      >
        <IconCalendarX class="text-6xl mb-4 opacity-10" />
        <p class="font-bold uppercase tracking-widest text-xs">Data tidak ditemukan</p>
        <p class="text-[10px] mt-1">Silakan sesuaikan filter tanggal atau pegawai</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.animate-fade-in {
  animation: fadeIn 0.5s ease-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

input[type='date']::-webkit-calendar-picker-indicator {
  cursor: pointer;
  opacity: 0.5;
  transition: opacity 0.2s;
}

input[type='date']::-webkit-calendar-picker-indicator:hover {
  opacity: 1;
}
</style>
