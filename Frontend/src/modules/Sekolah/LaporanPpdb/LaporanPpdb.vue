<script setup lang="ts">
import {
  IconUsers,
  IconUserCheck,
  IconClock,
  IconUserX,
  IconChartPie,
  IconFolderOpen,
} from '@tabler/icons-vue';

import { ref, onMounted, watch } from 'vue';
import { get_ppdb_summary, get_ppdb_periods } from '@/service/sekolah/laporan_ppdb';
import { useTabStore } from '@/stores/useTabStore';

const summary = ref({
  total: 0,
  lulus: 0,
  tidak_lulus: 0,
  pending: 0,
});

const periods = ref<any[]>([]);
const selectedPeriod = ref<number | undefined>(undefined);
const isLoading = ref(false);

async function loadPeriods() {
  try {
    const response = await get_ppdb_periods();
    periods.value = response.data;
  } catch (error) {
    console.error(error);
  }
}

async function loadSummary() {
  isLoading.value = true;
  try {
    const response = await get_ppdb_summary(selectedPeriod.value);
    summary.value = response.data;
  } catch (error) {
    console.error(error);
  } finally {
    isLoading.value = false;
  }
}

onMounted(async () => {
  await loadPeriods();
  await loadSummary();
});

watch(selectedPeriod, () => {
  loadSummary();
});
</script>

<template>
  <div class="p-6 space-y-6 animate-fade-in">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
      <div>
        <h1
          class="text-3xl font-black school-theme-accent dark:text-white mb-2 uppercase tracking-tight font-semibold"
        >
          Laporan PPDB
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Ringkasan data pendaftar siswa baru
        </p>
      </div>

      <div class="flex items-center gap-3">
        <label
          for="period-filter"
          class="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap"
        >
          Filter Periode:
        </label>
        <select
          id="period-filter"
          v-model="selectedPeriod"
          class="block w-full md:w-64 pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-seulanga-navy focus:border-seulanga-navy sm:text-sm rounded-lg dark:bg-gray-800 dark:border-gray-700 dark:text-white"
        >
          <option :value="undefined">Semua Periode</option>
          <option v-for="period in periods" :key="period.id" :value="period.id">
            {{ period.name }} ({{ period.tahunAjaran?.name || 'N/A' }})
          </option>
        </select>
      </div>
    </div>

    <!-- Stats Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      <!-- Total Pendaftar -->
      <div
        class="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 relative overflow-hidden group"
      >
        <div
          class="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500"
        >
          <IconUsers class="text-8xl school-theme-accent" />
        </div>
        <div class="flex items-center gap-4 mb-4">
          <div class="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-xl">
            <IconUsers class="text-xl text-blue-600 dark:text-blue-400" />
          </div>
          <span
            class="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
            >Total Pendaftar</span
          >
        </div>
        <div class="flex flex-col">
          <span class="text-3xl font-black text-gray-900 dark:text-white">{{
            isLoading ? '...' : summary.total
          }}</span>
          <span class="text-xs text-blue-600 dark:text-blue-400 mt-1 font-medium"
            >Siswa terdaftar</span
          >
        </div>
      </div>

      <!-- Diterima -->
      <div
        class="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 relative overflow-hidden group"
      >
        <div
          class="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500"
        >
          <IconUserCheck class="text-8xl text-green-600" />
        </div>
        <div class="flex items-center gap-4 mb-4">
          <div class="p-3 bg-green-50 dark:bg-green-900/30 rounded-xl">
            <IconUserCheck class="text-xl text-green-600 dark:text-green-400" />
          </div>
          <span
            class="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
            >Diterima</span
          >
        </div>
        <div class="flex flex-col">
          <span class="text-3xl font-black text-gray-900 dark:text-white">{{
            isLoading ? '...' : summary.lulus
          }}</span>
          <span class="text-xs text-green-600 dark:text-green-400 mt-1 font-medium"
            >Lulus seleksi</span
          >
        </div>
      </div>

      <!-- Pending -->
      <div
        class="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 relative overflow-hidden group"
      >
        <div
          class="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500"
        >
          <IconClock class="text-8xl text-amber-600" />
        </div>
        <div class="flex items-center gap-4 mb-4">
          <div class="p-3 bg-amber-50 dark:bg-amber-900/30 rounded-xl">
            <IconClock class="text-xl text-amber-600 dark:text-amber-400" />
          </div>
          <span
            class="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
            >Pending</span
          >
        </div>
        <div class="flex flex-col">
          <span class="text-3xl font-black text-gray-900 dark:text-white">{{
            isLoading ? '...' : summary.pending
          }}</span>
          <span class="text-xs text-amber-600 dark:text-amber-400 mt-1 font-medium"
            >Menunggu verifikasi</span
          >
        </div>
      </div>

      <!-- Ditolak -->
      <div
        class="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 relative overflow-hidden group"
      >
        <div
          class="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500"
        >
          <IconUserX class="text-8xl text-red-600" />
        </div>
        <div class="flex items-center gap-4 mb-4">
          <div class="p-3 bg-red-50 dark:bg-red-900/30 rounded-xl">
            <IconUserX class="text-xl text-red-600 dark:text-red-400" />
          </div>
          <span
            class="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
            >Ditolak</span
          >
        </div>
        <div class="flex flex-col">
          <span class="text-3xl font-black text-gray-900 dark:text-white">{{
            isLoading ? '...' : summary.tidak_lulus
          }}</span>
          <span class="text-xs text-red-600 dark:text-red-400 mt-1 font-medium"
            >Tidak lulus seleksi</span
          >
        </div>
      </div>
    </div>

    <!-- Additional Info / Visualization Placeholder -->
    <div
      class="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-sm border border-gray-100 dark:border-gray-700"
    >
      <div class="flex items-center justify-between mb-8">
        <h3 class="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <IconChartPie class="school-theme-accent" />
          Persentase Kelulusan
        </h3>
      </div>

      <div v-if="summary.total > 0" class="flex flex-col gap-6">
        <!-- Progress Bars -->
        <div class="space-y-4">
          <div class="space-y-2">
            <div class="flex justify-between text-sm">
              <span class="font-medium text-gray-700 dark:text-gray-300">Tingkat Kelulusan</span>
              <span class="text-green-600 font-bold"
                >{{ Math.round((summary.lulus / summary.total) * 100) }}%</span
              >
            </div>
            <div class="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-3">
              <div
                class="bg-green-500 h-3 rounded-full transition-all duration-1000"
                :style="{ width: (summary.lulus / summary.total) * 100 + '%' }"
              ></div>
            </div>
          </div>

          <div class="space-y-2">
            <div class="flex justify-between text-sm">
              <span class="font-medium text-gray-700 dark:text-gray-300">Dalam Proses</span>
              <span class="text-amber-600 font-bold"
                >{{ Math.round((summary.pending / summary.total) * 100) }}%</span
              >
            </div>
            <div class="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-3">
              <div
                class="bg-amber-500 h-3 rounded-full transition-all duration-1000"
                :style="{ width: (summary.pending / summary.total) * 100 + '%' }"
              ></div>
            </div>
          </div>
        </div>
      </div>
      <div v-else class="flex flex-col items-center justify-center py-12 text-gray-400">
        <IconFolderOpen class="text-5xl mb-4 opacity-20" />
        <p>Tidak ada data untuk periode ini</p>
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
</style>
