<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue';
import api from '@/service/api_pegawai';
import { IconCalendarEvent, IconClock, IconMapPin, IconBook, IconUsers } from '@tabler/icons-vue';

const allSchedules = ref<any[]>([]);
const jadwalHariIni = ref<any[]>([]);
const jadwalMingguan = ref<any[]>([]);
const isDataLoading = ref(true);

const selectedDay = ref('Semua');
const days = ['Semua', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

const todayTitle = ref('Hari Ini');

const getDayNameInIndonesian = (dayIndex: number): string => {
  const days = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
  return days[dayIndex];
};

// Pagination & Limit States
const scheduleLimit = ref(100); // Default to 100 matching initial API request
const currentPage = ref(1);
const itemsPerPage = ref(100); // Dynamic limit matching scheduleLimit
const totalSchedules = ref(0); // Total count from server metadata

const fetchSchedules = async () => {
  try {
    isDataLoading.value = true;

    // Call server with exact limit and page parameters
    const response = await api.get(
      `/pegawai/jadwal-mengajar?limit=${scheduleLimit.value}&page=${currentPage.value}`,
    );

    const allJadwal = response.data?.data?.list || [];
    totalSchedules.value = response.data?.data?.total || 0;
    allSchedules.value = allJadwal;

    const todayIndo = getDayNameInIndonesian(new Date().getDay());
    let todayJadwal = allJadwal.filter((j: any) => j.day?.toLowerCase() === todayIndo);

    if (todayJadwal.length === 0 && allJadwal.length > 0) {
      const weekdaysOrder = ['senin', 'selasa', 'rabu', 'kamis', 'jumat'];
      for (const day of weekdaysOrder) {
        const found = allJadwal.filter((j: any) => j.day?.toLowerCase() === day);
        if (found.length > 0) {
          todayJadwal = found;
          todayTitle.value = day.charAt(0).toUpperCase() + day.slice(1) + ' (Hari Aktif Terdekat)';
          break;
        }
      }
    } else {
      todayTitle.value = todayIndo.charAt(0).toUpperCase() + todayIndo.slice(1);
    }

    jadwalHariIni.value = todayJadwal.map((j: any) => ({
      jam: `${j.start_time} - ${j.end_time}`,
      mapel: j.subject?.name || 'Mata Pelajaran',
      kelas: j.kelas?.name || 'Kelas',
      ruangan: j.room?.name || 'Ruangan',
    }));

    const weekdays = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
    const summary: any[] = [];

    weekdays.forEach((day: string) => {
      const dayJadwal = allJadwal.filter((j: any) => j.day?.toLowerCase() === day.toLowerCase());

      let earliestStart = '--:--';
      if (dayJadwal.length > 0) {
        dayJadwal.sort((a: any, b: any) => a.start_time.localeCompare(b.start_time));
        earliestStart = dayJadwal[0].start_time;
      }

      summary.push({
        hari: day,
        sesi: `${dayJadwal.length} Sesi`,
        jamMulai: earliestStart,
      });
    });

    jadwalMingguan.value = summary;
  } catch (error) {
    console.error('Error fetching schedules:', error);
  } finally {
    isDataLoading.value = false;
  }
};

onMounted(async () => {
  await fetchSchedules();
});

const handleLimitChange = async () => {
  itemsPerPage.value = scheduleLimit.value;
  currentPage.value = 1;
  await fetchSchedules();
};

const handlePageChange = async (page: number) => {
  currentPage.value = page;
  await fetchSchedules();
};

const filteredJadwalCount = computed(() => {
  return totalSchedules.value;
});

const printSchedule = () => {
  window.print();
};

const paginatedJadwal = computed(() => {
  let list = allSchedules.value;
  if (selectedDay.value !== 'Semua') {
    list = list.filter((j: any) => j.day?.toLowerCase() === selectedDay.value.toLowerCase());
  }

  const dayOrder: Record<string, number> = { senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5 };
  return list
    .map((j: any) => ({
      hari: j.day,
      jam: `${j.start_time} - ${j.end_time}`,
      mapel: j.subject?.name || 'Mata Pelajaran',
      kelas: j.kelas?.name || 'Kelas',
      ruangan: j.room?.name || 'Ruangan',
    }))
    .sort((a: any, b: any) => {
      const dayDiff = (dayOrder[a.hari.toLowerCase()] || 9) - (dayOrder[b.hari.toLowerCase()] || 9);
      if (dayDiff !== 0) return dayDiff;
      return a.jam.localeCompare(b.jam);
    });
});

const totalPages = computed(() => {
  return Math.ceil(totalSchedules.value / itemsPerPage.value);
});

watch(selectedDay, () => {
  currentPage.value = 1;
});
</script>

<template>
  <div class="p-8 space-y-10">
    <!-- Header Section -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 class="text-3xl font-bold text-sma-teks flex items-center gap-3">
          Jadwal Mengajar <IconBook class="w-8 h-8 text-sma-biru" />
        </h1>
        <p class="text-sma-teks-abu text-sm mt-1">
          Lihat dan atur jadwal kelas mengajar Anda hari ini dan mingguan
        </p>
      </div>
      <button
        type="button"
        @click="printSchedule"
        class="bg-white px-5 py-2.5 rounded-xl border border-gray-100 text-xs font-bold text-sma-teks-abu hover:bg-gray-50 transition-all flex items-center gap-2"
      >
        <IconCalendarEvent class="w-4 h-4" />
        Cetak Jadwal
      </button>
    </div>

    <!-- Main Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <!-- Left Column: Today's Schedule & Detailed List -->
      <div class="lg:col-span-2 space-y-8">
        <!-- Today's Schedule Card -->
        <div class="bg-white rounded-[32px] border border-gray-100 p-8 shadow-sm">
          <h3 class="text-lg font-bold text-sma-teks mb-6 flex items-center gap-2">
            <IconClock class="w-5 h-5 text-sma-biru" />
            Jadwal Mengajar - {{ todayTitle }}
          </h3>

          <div class="space-y-4">
            <div
              v-for="(jadwal, idx) in jadwalHariIni"
              :key="idx"
              class="p-5 border border-gray-100 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:border-sma-biru/30 transition-all hover:bg-sma-biru/[0.01]"
            >
              <div class="space-y-2">
                <div
                  class="flex items-center gap-2 text-xs font-bold text-sma-biru bg-sma-biru/5 px-2.5 py-1 rounded-lg w-fit"
                >
                  <IconClock class="w-3.5 h-3.5" />
                  {{ jadwal.jam }}
                </div>
                <h4 class="text-base font-bold text-sma-teks flex items-center gap-2">
                  <IconBook class="w-4 h-4 text-gray-400" />
                  {{ jadwal.mapel }}
                </h4>
              </div>

              <div class="flex items-center gap-6 text-xs text-sma-teks-abu">
                <div class="flex items-center gap-1.5">
                  <IconUsers class="w-4 h-4 opacity-50" />
                  {{ jadwal.kelas }}
                </div>
                <div class="flex items-center gap-1.5">
                  <IconMapPin class="w-4 h-4 opacity-50" />
                  {{ jadwal.ruangan }}
                </div>
              </div>
            </div>
            <div
              v-if="jadwalHariIni.length === 0"
              class="text-center py-8 text-sma-teks-abu text-sm"
            >
              Tidak ada jadwal mengajar hari ini.
            </div>
          </div>
        </div>

        <!-- Detail Rincian Jadwal Mengajar Card -->
        <div class="bg-white rounded-[32px] border border-gray-100 p-8 shadow-sm">
          <div
            class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8"
          >
            <div>
              <h3 class="text-lg font-bold text-sma-teks flex items-center gap-2">
                <IconCalendarEvent class="w-5 h-5 text-sma-biru" />
                Rincian Jadwal Mengajar
              </h3>
              <p class="text-xs text-sma-teks-abu mt-0.5">
                Filter rincian jadwal mengajar Anda berdasarkan hari
              </p>
            </div>

            <!-- Limit Dropdown Selector -->
            <div
              class="flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-xl px-3 py-1.5"
            >
              <span class="text-[10px] uppercase font-bold text-sma-teks-abu"
                >Sesi Per Halaman:</span
              >
              <select
                v-model="scheduleLimit"
                @change="handleLimitChange"
                class="bg-transparent text-xs font-bold text-sma-teks focus:outline-none cursor-pointer"
              >
                <option :value="5">5 Sesi</option>
                <option :value="10">10 Sesi</option>
                <option :value="25">25 Sesi</option>
                <option :value="50">50 Sesi</option>
                <option :value="100">100 Sesi</option>
              </select>
            </div>
          </div>

          <!-- Day Filter Tabs -->
          <div
            class="flex flex-wrap gap-2 mb-6 p-1 bg-gray-50/50 rounded-2xl border border-gray-100 w-fit"
          >
            <button
              v-for="d in days"
              :key="d"
              type="button"
              @click="selectedDay = d"
              class="px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300"
              :class="
                selectedDay === d
                  ? 'bg-sma-biru text-white shadow-md shadow-sma-biru/20 scale-105'
                  : 'text-sma-teks-abu hover:text-sma-teks hover:bg-gray-100'
              "
            >
              {{ d }}
            </button>
          </div>

          <!-- Detailed List -->
          <div class="space-y-4">
            <div
              v-for="(jadwal, idx) in paginatedJadwal"
              :key="idx"
              class="p-5 border border-gray-100 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:border-sma-biru/30 transition-all hover:bg-sma-biru/[0.01]"
            >
              <div class="space-y-2">
                <div class="flex items-center gap-2">
                  <span
                    class="text-xs font-bold text-sma-biru bg-sma-biru/5 px-2.5 py-1 rounded-lg"
                  >
                    {{ jadwal.hari }}
                  </span>
                  <span
                    class="text-xs font-bold text-gray-500 bg-gray-50 px-2.5 py-1 rounded-lg flex items-center gap-1"
                  >
                    <IconClock class="w-3.5 h-3.5" />
                    {{ jadwal.jam }}
                  </span>
                </div>
                <h4 class="text-base font-bold text-sma-teks flex items-center gap-2">
                  <IconBook class="w-4 h-4 text-gray-400" />
                  {{ jadwal.mapel }}
                </h4>
              </div>

              <div class="flex items-center gap-6 text-xs text-sma-teks-abu">
                <div class="flex items-center gap-1.5">
                  <IconUsers class="w-4 h-4 opacity-50" />
                  {{ jadwal.kelas }}
                </div>
                <div class="flex items-center gap-1.5">
                  <IconMapPin class="w-4 h-4 opacity-50" />
                  {{ jadwal.ruangan }}
                </div>
              </div>
            </div>

            <div
              v-if="paginatedJadwal.length === 0"
              class="text-center py-12 text-sma-teks-abu text-sm"
            >
              Tidak ada jadwal mengajar pada hari {{ selectedDay }}.
            </div>
          </div>

          <!-- Pagination Controls -->
          <div
            v-if="totalPages > 1"
            class="flex flex-col sm:flex-row justify-between items-center gap-4 pt-6 border-t border-gray-100 mt-6"
          >
            <span class="text-xs text-sma-teks-abu font-medium">
              Menampilkan {{ (currentPage - 1) * itemsPerPage + 1 }} -
              {{ Math.min(currentPage * itemsPerPage, filteredJadwalCount) }} dari
              {{ filteredJadwalCount }} Sesi
            </span>
            <div class="flex items-center gap-2">
              <button
                @click="currentPage > 1 && handlePageChange(currentPage - 1)"
                :disabled="currentPage === 1"
                class="px-3 py-1.5 rounded-lg border border-gray-100 text-xs font-bold text-sma-teks-abu hover:bg-gray-50 transition-all disabled:opacity-50 disabled:hover:bg-transparent"
              >
                Sebelumnya
              </button>
              <div class="flex items-center gap-1">
                <button
                  v-for="p in totalPages"
                  :key="p"
                  @click="handlePageChange(p)"
                  class="w-8 h-8 rounded-lg text-xs font-bold transition-all duration-300"
                  :class="
                    currentPage === p
                      ? 'bg-sma-biru text-white shadow-md shadow-sma-biru/10'
                      : 'text-sma-teks-abu hover:text-sma-teks hover:bg-gray-50'
                  "
                >
                  {{ p }}
                </button>
              </div>
              <button
                @click="currentPage < totalPages && handlePageChange(currentPage + 1)"
                :disabled="currentPage === totalPages"
                class="px-3 py-1.5 rounded-lg border border-gray-100 text-xs font-bold text-sma-teks-abu hover:bg-gray-50 transition-all disabled:opacity-50 disabled:hover:bg-transparent"
              >
                Berikutnya
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Right Column: Weekly Summary -->
      <div class="space-y-6">
        <div class="bg-white rounded-[32px] border border-gray-100 p-8 shadow-sm">
          <h3 class="text-lg font-bold text-sma-teks mb-6">Ringkasan Mingguan</h3>

          <div class="space-y-4">
            <div
              v-for="hari in jadwalMingguan"
              :key="hari.hari"
              class="flex justify-between items-center py-3 border-b border-gray-50 last:border-b-0"
            >
              <div>
                <p class="font-bold text-sma-teks text-sm">{{ hari.hari }}</p>
                <p class="text-xs text-sma-teks-abu">Mulai jam {{ hari.jamMulai }}</p>
              </div>
              <span class="bg-blue-50 text-sma-biru px-3 py-1 rounded-full text-xs font-bold">
                {{ hari.sesi }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
