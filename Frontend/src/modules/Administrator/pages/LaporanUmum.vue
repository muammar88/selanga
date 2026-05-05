<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { get_laporan_umum } from '@/service/administrator/laporan_umum';
import { sekolahService } from '@/service/administrator/sekolah';

const summary = ref<any>({
  siswa: { total: 0, active: 0 },
  attendance: { pegawai_total: 0, siswa_summary: {} },
  spp: { total_amount: 0, total_transactions: 0 },
  agenda: { total: 0 },
  logs: { summary: {}, total: 0 },
});

const startDate = ref<string>('');
const endDate = ref<string>('');
const isLoading = ref(false);

const schools = ref<any[]>([]);
const selectedSchool = ref<string>('');

const predefinedRanges = [
  { label: 'Hari Ini', value: 'today' },
  { label: '7 Hari Terakhir', value: '7days' },
  { label: 'Bulan Ini', value: 'this_month' },
  { label: 'Tahun Ini', value: 'this_year' },
  { label: 'Semua Waktu', value: 'all' },
];
const selectedRange = ref('this_month');

async function loadSchools() {
  try {
    const res = await sekolahService.getAll();
    if (res && res.data && res.data.list) {
      schools.value = res.data.list;
      if (schools.value.length > 0) {
        selectedSchool.value = schools.value[0].uuid;
      }
    }
  } catch (error) {
    console.error('Failed to load schools', error);
  }
}

function setDateRange(range: string) {
  const today = new Date();
  
  if (range === 'today') {
    const todayStr = today.toISOString().split('T')[0];
    startDate.value = todayStr;
    endDate.value = todayStr;
  } else if (range === '7days') {
    const last7Days = new Date(today);
    last7Days.setDate(today.getDate() - 6);
    startDate.value = last7Days.toISOString().split('T')[0];
    endDate.value = today.toISOString().split('T')[0];
  } else if (range === 'this_month') {
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    startDate.value = `${firstDay.getFullYear()}-${String(firstDay.getMonth() + 1).padStart(2, '0')}-01`;
    endDate.value = `${lastDay.getFullYear()}-${String(lastDay.getMonth() + 1).padStart(2, '0')}-${String(lastDay.getDate()).padStart(2, '0')}`;
  } else if (range === 'this_year') {
    startDate.value = `${today.getFullYear()}-01-01`;
    endDate.value = `${today.getFullYear()}-12-31`;
  } else {
    startDate.value = '';
    endDate.value = '';
  }
  
  if (selectedSchool.value) {
    loadSummary();
  }
}

async function loadSummary() {
  if (!selectedSchool.value) return;
  isLoading.value = true;
  try {
    const response = await get_laporan_umum(selectedSchool.value, startDate.value, endDate.value);
    summary.value = response.data;
  } catch (error) {
    console.error(error);
  } finally {
    isLoading.value = false;
  }
}

onMounted(async () => {
  await loadSchools();
  setDateRange('this_month');
});

watch(selectedRange, (newVal) => {
  if (newVal !== 'custom') {
    setDateRange(newVal);
  }
});

watch(selectedSchool, () => {
  loadSummary();
});

function formatRupiah(amount: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(amount);
}
</script>

<template>
  <div class="p-6 space-y-6 animate-fade-in">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900 dark:text-white">Laporan Umum</h1>
        <p class="text-sm text-gray-500 dark:text-gray-400">Ringkasan operasional dan aktivitas sekolah</p>
      </div>

      <div class="flex flex-col md:flex-row items-end md:items-center gap-3">
        <select
          v-model="selectedSchool"
          class="block w-full md:w-48 pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-seulanga-navy focus:border-seulanga-navy sm:text-sm rounded-lg dark:bg-gray-800 dark:border-gray-700 dark:text-white"
        >
          <option value="" disabled>Pilih Sekolah</option>
          <option v-for="school in schools" :key="school.uuid" :value="school.uuid">
            {{ school.name }}
          </option>
        </select>
        
        <select
          v-model="selectedRange"
          class="block w-full md:w-48 pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-seulanga-navy focus:border-seulanga-navy sm:text-sm rounded-lg dark:bg-gray-800 dark:border-gray-700 dark:text-white"
        >
          <option v-for="range in predefinedRanges" :key="range.value" :value="range.value">
            {{ range.label }}
          </option>
          <option value="custom">Kustom Tanggal</option>
        </select>
        
        <div v-if="selectedRange === 'custom'" class="flex items-center gap-2">
          <input 
            type="date" 
            v-model="startDate"
            class="block w-full pl-3 pr-3 py-2 text-base border-gray-300 focus:outline-none focus:ring-seulanga-navy focus:border-seulanga-navy sm:text-sm rounded-lg dark:bg-gray-800 dark:border-gray-700 dark:text-white"
          />
          <span class="text-gray-500">-</span>
          <input 
            type="date" 
            v-model="endDate"
            @change="loadSummary"
            class="block w-full pl-3 pr-3 py-2 text-base border-gray-300 focus:outline-none focus:ring-seulanga-navy focus:border-seulanga-navy sm:text-sm rounded-lg dark:bg-gray-800 dark:border-gray-700 dark:text-white"
          />
        </div>
      </div>
    </div>

    <!-- Overview Stats Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      <!-- Siswa -->
      <div class="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 relative overflow-hidden group">
        <div class="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500">
          <font-awesome-icon :icon="['fas', 'user-graduate']" class="text-8xl text-blue-600" />
        </div>
        <div class="flex items-center gap-4 mb-4">
          <div class="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-xl">
            <font-awesome-icon :icon="['fas', 'user-graduate']" class="text-xl text-blue-600 dark:text-blue-400" />
          </div>
          <span class="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Siswa Aktif</span>
        </div>
        <div class="flex flex-col">
          <span class="text-3xl font-black text-gray-900 dark:text-white">{{ isLoading ? '...' : summary.siswa.active }}</span>
          <span class="text-xs text-blue-600 dark:text-blue-400 mt-1 font-medium">Dari {{ summary.siswa.total }} total siswa</span>
        </div>
      </div>

      <!-- Pegawai Kehadiran -->
      <div class="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 relative overflow-hidden group">
        <div class="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500">
          <font-awesome-icon :icon="['fas', 'user-tie']" class="text-8xl text-emerald-600" />
        </div>
        <div class="flex items-center gap-4 mb-4">
          <div class="p-3 bg-emerald-50 dark:bg-emerald-900/30 rounded-xl">
            <font-awesome-icon :icon="['fas', 'user-tie']" class="text-xl text-emerald-600 dark:text-emerald-400" />
          </div>
          <span class="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Presensi Pegawai</span>
        </div>
        <div class="flex flex-col">
          <span class="text-3xl font-black text-gray-900 dark:text-white">{{ isLoading ? '...' : summary.attendance.pegawai_total }}</span>
          <span class="text-xs text-emerald-600 dark:text-emerald-400 mt-1 font-medium">Total Check-In</span>
        </div>
      </div>

      <!-- Keuangan (SPP) -->
      <div class="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 relative overflow-hidden group">
        <div class="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500">
          <font-awesome-icon :icon="['fas', 'money-bill-wave']" class="text-8xl text-amber-600" />
        </div>
        <div class="flex items-center gap-4 mb-4">
          <div class="p-3 bg-amber-50 dark:bg-amber-900/30 rounded-xl">
            <font-awesome-icon :icon="['fas', 'money-bill-wave']" class="text-xl text-amber-600 dark:text-amber-400" />
          </div>
          <span class="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Penerimaan SPP</span>
        </div>
        <div class="flex flex-col">
          <span class="text-2xl font-black text-gray-900 dark:text-white truncate" :title="formatRupiah(summary.spp.total_amount)">{{ isLoading ? '...' : formatRupiah(summary.spp.total_amount) }}</span>
          <span class="text-xs text-amber-600 dark:text-amber-400 mt-1 font-medium">{{ summary.spp.total_transactions }} Transaksi</span>
        </div>
      </div>

      <!-- Agenda -->
      <div class="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 relative overflow-hidden group">
        <div class="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500">
          <font-awesome-icon :icon="['fas', 'calendar-alt']" class="text-8xl text-purple-600" />
        </div>
        <div class="flex items-center gap-4 mb-4">
          <div class="p-3 bg-purple-50 dark:bg-purple-900/30 rounded-xl">
            <font-awesome-icon :icon="['fas', 'calendar-alt']" class="text-xl text-purple-600 dark:text-purple-400" />
          </div>
          <span class="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Agenda Sekolah</span>
        </div>
        <div class="flex flex-col">
          <span class="text-3xl font-black text-gray-900 dark:text-white">{{ isLoading ? '...' : summary.agenda.total }}</span>
          <span class="text-xs text-purple-600 dark:text-purple-400 mt-1 font-medium">Kegiatan Terjadwal</span>
        </div>
      </div>
    </div>

    <!-- Secondary Info Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      
      <!-- Presensi Siswa -->
      <div class="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-sm border border-gray-100 dark:border-gray-700">
        <div class="flex items-center justify-between mb-8">
          <h3 class="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <font-awesome-icon :icon="['fas', 'chart-pie']" class="text-seulanga-navy" />
            Rekap Presensi Siswa
          </h3>
        </div>
        
        <div v-if="Object.keys(summary.attendance.siswa_summary).length > 0" class="flex flex-col gap-6">
          <div class="space-y-4">
            <div v-for="(count, status) in summary.attendance.siswa_summary" :key="status" class="space-y-2">
              <div class="flex justify-between text-sm">
                <span class="font-medium text-gray-700 dark:text-gray-300 capitalize">{{ status }}</span>
                <span class="font-bold" :class="{
                  'text-emerald-600': status === 'HADIR',
                  'text-blue-600': status === 'IZIN',
                  'text-amber-600': status === 'SAKIT',
                  'text-red-600': status === 'ALPHA',
                }">{{ count }}</span>
              </div>
              <div class="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-3">
                <div 
                  class="h-3 rounded-full transition-all duration-1000" 
                  :class="{
                    'bg-emerald-500': status === 'HADIR',
                    'bg-blue-500': status === 'IZIN',
                    'bg-amber-500': status === 'SAKIT',
                    'bg-red-500': status === 'ALPHA',
                  }"
                  :style="{ width: Math.min((count / Math.max(...Object.values(summary.attendance.siswa_summary) as number[])) * 100, 100) + '%' }"
                ></div>
              </div>
            </div>
          </div>
        </div>
        <div v-else class="flex flex-col items-center justify-center py-12 text-gray-400">
          <font-awesome-icon :icon="['fas', 'folder-open']" class="text-5xl mb-4 opacity-20" />
          <p>Tidak ada data presensi siswa</p>
        </div>
      </div>

      <!-- Sistem Logs -->
      <div class="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-sm border border-gray-100 dark:border-gray-700">
        <div class="flex items-center justify-between mb-8">
          <h3 class="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <font-awesome-icon :icon="['fas', 'list-alt']" class="text-seulanga-navy" />
            Aktivitas Sistem
          </h3>
          <span class="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-3 py-1 rounded-full font-medium">
            Total: {{ summary.logs.total }} Log
          </span>
        </div>
        
        <div v-if="Object.keys(summary.logs.summary).length > 0" class="flex flex-wrap gap-3">
          <div v-for="(count, action) in summary.logs.summary" :key="action" 
               class="flex flex-col p-4 bg-gray-50 dark:bg-gray-750 border border-gray-100 dark:border-gray-600 rounded-xl min-w-[120px] flex-1">
            <span class="text-xs text-gray-500 dark:text-gray-400 font-medium mb-1 uppercase tracking-wider">{{ action }}</span>
            <span class="text-xl font-bold text-gray-900 dark:text-white">{{ count }}</span>
          </div>
        </div>
        <div v-else class="flex flex-col items-center justify-center py-12 text-gray-400">
          <font-awesome-icon :icon="['fas', 'folder-open']" class="text-5xl mb-4 opacity-20" />
          <p>Tidak ada aktivitas sistem</p>
        </div>
      </div>

    </div>
  </div>
</template>

<style scoped>
.animate-fade-in {
  animation: fadeIn 0.5s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.dark .dark\:bg-gray-750 {
  background-color: #2d3748;
}
</style>
