<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';

// --- State ---
const currentTime = ref('');
const currentDate = ref('');
const isCheckedIn = ref(false);
const isProcessing = ref(false);

const staffProfile = {
  name: 'M. Budi Ardiansyah',
  nip: '19920815 202012 1 002',
  role: 'Staff IT / Administrator',
  avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Budi',
};

const stats = [
  {
    label: 'Kehadiran (Bulan Ini)',
    value: '22 / 24',
    icon: 'calendar-check',
    color: 'text-blue-600',
  },
  { label: 'Total Terlambat', value: '1 Jam 15m', icon: 'clock', color: 'text-yellow-500' },
  { label: 'Sisa Cuti Tanya', value: '12 Hari', icon: 'plane-departure', color: 'text-green-600' },
];

const history = ref([
  {
    date: '15 Mar 2026',
    timeIn: '07:25:12',
    timeOut: '16:05:30',
    status: 'Hadir',
    note: 'Tepat Waktu',
  },
  {
    date: '14 Mar 2026',
    timeIn: '07:45:00',
    timeOut: '16:10:22',
    status: 'Hadir',
    note: 'Terlambat 15m',
  },
  {
    date: '13 Mar 2026',
    timeIn: '07:15:45',
    timeOut: '15:55:10',
    status: 'Hadir',
    note: 'Tepat Waktu',
  },
  {
    date: '12 Mar 2026',
    timeIn: '07:20:00',
    timeOut: '16:00:00',
    status: 'Hadir',
    note: 'Tepat Waktu',
  },
  {
    date: '11 Mar 2026',
    timeIn: '07:30:15',
    timeOut: '16:02:45',
    status: 'Hadir',
    note: 'Tepat Waktu',
  },
]);

// --- Timer ---
let timer: any = null;
const updateClock = () => {
  const now = new Date();
  currentTime.value = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  currentDate.value = now.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

onMounted(() => {
  updateClock();
  timer = setInterval(updateClock, 1000);
});

onUnmounted(() => {
  if (timer) clearInterval(timer);
});

// --- Actions ---
const handleAttendance = () => {
  isProcessing.value = true;
  setTimeout(() => {
    isProcessing.value = false;
    isCheckedIn.value = !isCheckedIn.value;
  }, 1500);
};
</script>

<template>
  <div class="min-h-screen bg-gray-50 font-body text-gray-800">
    <!-- Top Navigation / Header -->
    <header class="bg-white border-b border-gray-100 sticky top-0 z-30">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <div class="flex items-center gap-4">
          <div
            class="w-10 h-10 bg-white border border-gray-100 rounded-xl flex items-center justify-center p-2 shadow-sm"
          >
            <img src="/logo-blue.png" alt="Logo" class="w-full h-full object-contain" />
          </div>
          <div class="hidden sm:block">
            <h1 class="font-black text-seulanga-navy tracking-tight leading-none">
              Presensi Terpadu
            </h1>
            <p class="text-[10px] uppercase font-bold text-gray-400 tracking-widest mt-1">
              Portal Staff Khusus
            </p>
          </div>
        </div>

        <div class="flex items-center gap-6">
          <div class="hidden md:flex flex-col items-end">
            <span class="text-xl font-black text-seulanga-navy leading-none">{{
              currentTime
            }}</span>
            <span class="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">{{
              currentDate
            }}</span>
          </div>
          <button
            class="w-10 h-10 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-400 hover:text-red-500 transition-colors"
          >
            <font-awesome-icon :icon="['fas', 'sign-out-alt']" />
          </button>
        </div>
      </div>
    </header>

    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <!-- LEFT: Profile & Actions -->
        <div class="lg:col-span-4 flex flex-col gap-6">
          <!-- Profile Card -->
          <div class="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm shadow-blue-100/20">
            <div class="flex items-center gap-6 mb-8">
              <div class="relative">
                <img
                  :src="staffProfile.avatar"
                  class="w-20 h-20 rounded-2xl bg-blue-50 border-2 border-white shadow-sm"
                />
                <div
                  class="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 border-4 border-white rounded-full"
                ></div>
              </div>
              <div>
                <h2 class="text-xl font-black text-seulanga-navy leading-tight">
                  {{ staffProfile.name }}
                </h2>
                <p class="text-xs font-bold text-gray-400 mt-1">{{ staffProfile.nip }}</p>
                <span
                  class="inline-block mt-2 px-3 py-1 bg-seulanga-bg-light text-seulanga-blue text-[10px] font-black uppercase tracking-widest rounded-lg"
                  >{{ staffProfile.role }}</span
                >
              </div>
            </div>

            <!-- Attendance Action Area -->
            <div class="p-6 bg-gray-50 rounded-2xl border border-gray-100 text-center">
              <p class="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">
                Aktivitas Hari Ini
              </p>

              <div class="mb-6">
                <div v-if="!isCheckedIn" class="text-gray-400 italic text-sm py-4">
                  Anda belum melakukan presensi masuk hari ini.
                </div>
                <div v-else class="flex flex-col items-center animate-fade-in">
                  <span
                    class="text-xs font-bold text-green-600 bg-green-50 px-4 py-2 rounded-full mb-2"
                    >Presensi Masuk Terdaftar</span
                  >
                  <span class="text-2xl font-black text-seulanga-navy">07:25:12</span>
                </div>
              </div>

              <button
                @click="handleAttendance"
                :disabled="isProcessing"
                class="w-full py-4 rounded-lg font-black text-sm tracking-wider transition-all active:scale-95 flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
                :class="
                  isCheckedIn
                    ? 'bg-white border border-red-100 text-red-500 hover:bg-red-50'
                    : 'bg-seulanga-blue text-white hover:bg-seulanga-blue-light shadow-seulanga-blue-soft/30'
                "
              >
                <font-awesome-icon :icon="['fas', 'spinner']" spin v-if="isProcessing" />
                <font-awesome-icon
                  :icon="['fas', isCheckedIn ? 'sign-out-alt' : 'fingerprint']"
                  class="text-xl"
                  v-else
                />
                <span>{{
                  isProcessing ? 'Memproses...' : isCheckedIn ? 'Absen Pulang' : 'Presensi Masuk'
                }}</span>
              </button>
            </div>
          </div>

          <!-- Stats Grid -->
          <div class="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-4">
            <div
              v-for="stat in stats"
              :key="stat.label"
              class="bg-white p-6 rounded-2xl border border-gray-100 flex items-center gap-5 transition-transform hover:translate-x-1"
            >
              <div
                class="w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center text-xl"
                :class="stat.color"
              >
                <font-awesome-icon :icon="['fas', stat.icon]" />
              </div>
              <div>
                <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                  {{ stat.label }}
                </p>
                <p class="text-lg font-black text-seulanga-navy">{{ stat.value }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- RIGHT: Attendance History -->
        <div class="lg:col-span-8">
          <div
            class="bg-white rounded-2xl border border-gray-100 shadow-sm shadow-blue-100/20 flex flex-col h-full overflow-hidden"
          >
            <div class="p-8 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 class="text-xl font-black text-seulanga-navy tracking-tight">
                  Riwayat Presensi
                </h3>
                <p class="text-xs font-bold text-gray-400 mt-1">Data kehadiran 30 hari terakhir</p>
              </div>
              <button
                class="px-5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-[11px] font-black text-gray-600 uppercase tracking-widest hover:bg-white transition-all"
              >
                Download PDF
              </button>
            </div>

            <!-- Table -->
            <div class="flex-1 overflow-x-auto">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-gray-50/50">
                    <th
                      class="px-8 py-5 text-[11px] font-black text-gray-400 uppercase tracking-widest"
                    >
                      Tanggal
                    </th>
                    <th
                      class="px-8 py-5 text-[11px] font-black text-gray-400 uppercase tracking-widest"
                    >
                      Masuk
                    </th>
                    <th
                      class="px-8 py-5 text-[11px] font-black text-gray-400 uppercase tracking-widest"
                    >
                      Pulang
                    </th>
                    <th
                      class="px-8 py-5 text-[11px] font-black text-gray-400 uppercase tracking-widest text-center"
                    >
                      Status
                    </th>
                    <th
                      class="px-8 py-5 text-[11px] font-black text-gray-400 uppercase tracking-widest"
                    >
                      Catatan
                    </th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-50">
                  <tr
                    v-for="item in history"
                    :key="item.date"
                    class="hover:bg-blue-50/30 transition-colors group"
                  >
                    <td class="px-8 py-6">
                      <div class="text-sm font-black text-seulanga-navy">{{ item.date }}</div>
                    </td>
                    <td class="px-8 py-6">
                      <div class="text-sm font-bold text-gray-600">{{ item.timeIn }}</div>
                    </td>
                    <td class="px-8 py-6">
                      <div class="text-sm font-bold text-gray-600">{{ item.timeOut }}</div>
                    </td>
                    <td class="px-8 py-6 text-center">
                      <span
                        class="inline-flex px-3 py-1 bg-green-50 text-green-600 text-[10px] font-black uppercase tracking-widest rounded-md"
                        >{{ item.status }}</span
                      >
                    </td>
                    <td class="px-8 py-6">
                      <div
                        class="text-[11px] font-bold"
                        :class="item.note === 'Tepat Waktu' ? 'text-gray-400' : 'text-yellow-600'"
                      >
                        {{ item.note }}
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="p-8 border-t border-gray-100 bg-gray-50/30">
              <div class="flex items-center justify-between">
                <p class="text-[11px] font-bold text-gray-400 uppercase tracking-widest">
                  Menampilkan 5 dari 22 hari kerja
                </p>
                <div class="flex gap-2">
                  <button
                    class="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-gray-400 hover:bg-white disabled:opacity-30"
                    disabled
                  >
                    <font-awesome-icon :icon="['fas', 'chevron-left']" class="text-[10px]" />
                  </button>
                  <button
                    class="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-gray-400 hover:bg-white"
                  >
                    <font-awesome-icon :icon="['fas', 'chevron-right']" class="text-[10px]" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <footer class="py-12 border-t border-gray-100 text-center">
      <p class="text-[11px] font-black text-gray-300 uppercase tracking-[0.4em]">
        Integrated Attendance System &bull; SMKN 1 Karang Baru &bull; 2026
      </p>
    </footer>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Satoshi:wght@400;500;700;900&family=DM+Sans:wght@400;500;700&display=swap');

.font-body {
  font-family: 'DM Sans', sans-serif;
}

.font-display {
  font-family: 'Satoshi', sans-serif;
}

h1,
h2,
h3,
.font-black {
  font-family: 'Satoshi', sans-serif;
  font-weight: 900;
}

.animate-fade-in {
  animation: fadeIn 0.8s ease-out forwards;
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

/* Custom Scrollbar */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: #e2e8f0;
  border-radius: 10px;
}
::-webkit-scrollbar-thumb:hover {
  background: #cbd5e1;
}
</style>
