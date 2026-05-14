<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import PegawaiSidebar from './components/pegawai/PegawaiSidebar.vue';
import PegawaiHeader from './components/pegawai/PegawaiHeader.vue';
import PegawaiStatCard from './components/pegawai/PegawaiStatCard.vue';
import FullScreenLoader from '@/components/Loader/FullScreenLoader.vue';
import { 
  IconClockCheck, 
  IconCalendarEvent, 
  IconUserCheck, 
  IconAlertCircle,
  IconArrowRight,
  IconDotsVertical,
  IconMapPin,
  IconCheck
} from '@tabler/icons-vue';

const router = useRouter();
const isPageLoading = ref(true);
const pegawai = ref<any>(null);

onMounted(() => {
  const storedPegawai = localStorage.getItem('pegawai_data');
  const token = localStorage.getItem('pegawai_token');

  if (!token || !storedPegawai) {
    router.push('/login-pegawai');
    return;
  }

  pegawai.value = JSON.parse(storedPegawai);
  
  setTimeout(() => {
    isPageLoading.value = false;
  }, 800);
});

const handleLogout = () => {
  localStorage.removeItem('pegawai_token');
  localStorage.removeItem('pegawai_data');
  router.push('/login-pegawai');
};

const stats = [
  { title: 'Hadir Bulan Ini', value: '18 Hari', icon: IconClockCheck, bgClass: 'bg-green-50', colorClass: 'text-green-500' },
  { title: 'Jadwal Hari Ini', value: '4 Sesi', icon: IconCalendarEvent, bgClass: 'bg-blue-50', colorClass: 'text-blue-500' },
  { title: 'Izin / Sakit', value: '2 Kali', icon: IconAlertCircle, bgClass: 'bg-orange-50', colorClass: 'text-orange-500' },
  { title: 'Status Akun', value: 'Aktif', icon: IconUserCheck, bgClass: 'bg-purple-50', colorClass: 'text-purple-500' },
];

const recentActivity = [
  { time: '07:30', activity: 'Presensi Masuk', info: 'SMAN 9 ABDYA - Area Lobby', status: 'Success' },
  { time: '08:00', activity: 'Mengajar: Matematika', info: 'Kelas X-MIPA 1', status: 'Done' },
  { time: '10:15', activity: 'Mengajar: Fisika', info: 'Laboratorium Fisika', status: 'Current' },
  { time: '12:00', activity: 'Istirahat / ISHOMA', info: 'Area Sekolah', status: 'Upcoming' },
];
</script>

<template>
  <FullScreenLoader :show="isPageLoading" />
  
  <div v-if="pegawai" class="min-h-screen bg-[#f8faff] font-poppins">
    <PegawaiSidebar @logout="handleLogout" />

    <main class="ml-64 min-h-screen">
      <PegawaiHeader :pegawaiName="pegawai.name" />

      <div class="p-8 space-y-10">
        <!-- Welcome Section -->
        <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 class="text-3xl font-bold text-sma-teks">Selamat Datang, {{ pegawai.name.split(' ')[0] }}! 👋</h1>
            <p class="text-sma-teks-abu text-sm mt-1">Hari ini adalah {{ new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(new Date()) }}</p>
          </div>
          <div class="flex gap-3">
            <button class="bg-white px-5 py-2.5 rounded-xl border border-gray-100 text-xs font-bold text-sma-teks-abu hover:bg-gray-50 transition-all flex items-center gap-2">
              <IconCalendarEvent class="w-4 h-4" />
              Lihat Kalender
            </button>
            <button class="bg-sma-biru px-5 py-2.5 rounded-xl text-white text-xs font-bold shadow-lg shadow-sma-biru/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-2">
              <IconClockCheck class="w-4 h-4" />
              Presensi Sekarang
            </button>
          </div>
        </div>

        <!-- Stats Grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <PegawaiStatCard 
            v-for="stat in stats" 
            :key="stat.title"
            v-bind="stat"
          />
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <!-- Left Column: Activity -->
          <div class="lg:col-span-2 space-y-8">
            <div class="bg-white rounded-[32px] border border-gray-100 p-8 shadow-sm">
              <div class="flex justify-between items-center mb-8">
                <div>
                  <h3 class="text-lg font-bold text-sma-teks">Aktivitas Hari Ini</h3>
                  <p class="text-xs text-sma-teks-abu">Log harian tugas dan presensi Anda</p>
                </div>
                <button class="p-2 hover:bg-gray-50 rounded-lg transition-all text-gray-400">
                  <IconDotsVertical class="w-5 h-5" />
                </button>
              </div>

              <div class="relative space-y-1">
                <!-- Timeline Line -->
                <div class="absolute left-6 top-2 bottom-8 w-[2px] bg-gray-50"></div>

                <div v-for="(item, idx) in recentActivity" :key="idx" class="relative pl-16 py-4 group">
                  <!-- Indicator -->
                  <div 
                    class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-4 border-white z-10 transition-all"
                    :class="item.status === 'Success' ? 'bg-green-500 ring-4 ring-green-100' : 
                            item.status === 'Current' ? 'bg-sma-biru ring-8 ring-sma-biru/10 scale-125' : 
                            item.status === 'Done' ? 'bg-gray-300' : 'bg-gray-200'"
                  ></div>

                  <div class="flex items-center justify-between p-4 rounded-2xl hover:bg-gray-50 transition-all cursor-default">
                    <div>
                      <div class="flex items-center gap-2 mb-1">
                        <span class="text-[10px] font-bold text-sma-biru bg-sma-biru/5 px-2 py-0.5 rounded-full">{{ item.time }}</span>
                        <h4 class="text-sm font-bold text-sma-teks">{{ item.activity }}</h4>
                      </div>
                      <div class="flex items-center gap-1.5 text-[11px] text-sma-teks-abu">
                        <IconMapPin class="w-3.5 h-3.5 opacity-40" />
                        {{ item.info }}
                      </div>
                    </div>
                    <div v-if="item.status === 'Success' || item.status === 'Done'" class="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center">
                      <IconCheck class="w-4 h-4 text-green-500" />
                    </div>
                    <div v-if="item.status === 'Current'" class="flex items-center gap-2">
                      <span class="flex h-2 w-2 relative">
                        <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-sma-biru opacity-75"></span>
                        <span class="relative inline-flex rounded-full h-2 w-2 bg-sma-biru"></span>
                      </span>
                      <span class="text-[10px] font-bold text-sma-biru uppercase tracking-wider">Sedang Berlangsung</span>
                    </div>
                  </div>
                </div>
              </div>

              <div class="mt-8 pt-6 border-t border-gray-50 text-center">
                <button class="text-xs font-bold text-sma-biru hover:gap-3 transition-all flex items-center gap-2 mx-auto">
                  Lihat Riwayat Lengkap
                  <IconArrowRight class="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <!-- Right Column: Info Sidebar -->
          <div class="space-y-8">
            <!-- Profil Card -->
            <div class="bg-gradient-to-br from-sma-biru-tua to-sma-biru p-8 rounded-[32px] text-white shadow-xl shadow-sma-biru/20 relative overflow-hidden">
              <div class="absolute -top-10 -right-10 w-40 h-40 bg-white/5 rounded-full"></div>
              <div class="relative z-10 flex flex-col items-center text-center">
                <img 
                  :src="'https://ui-avatars.com/api/?name=' + pegawai.name + '&background=fff&color=1a7abf&size=128'" 
                  class="w-24 h-24 rounded-[28px] object-cover border-4 border-white/20 shadow-2xl mb-4"
                />
                <h3 class="font-bold text-lg leading-tight">{{ pegawai.name }}</h3>
                <p class="text-white/60 text-xs mb-6">{{ pegawai.nip || 'NIP belum diatur' }}</p>
                
                <div class="grid grid-cols-2 w-full gap-4 pt-6 border-t border-white/10">
                  <div class="text-center">
                    <p class="text-[10px] text-white/50 uppercase tracking-widest mb-1">Status</p>
                    <p class="text-xs font-bold">Pegawai Tetap</p>
                  </div>
                  <div class="text-center">
                    <p class="text-[10px] text-white/50 uppercase tracking-widest mb-1">Jabatan</p>
                    <p class="text-xs font-bold">Guru Mapel</p>
                  </div>
                </div>
              </div>
            </div>

            <!-- Quick Access / Announcements -->
            <div class="bg-white rounded-[32px] border border-gray-100 p-8 shadow-sm">
              <h4 class="font-bold text-sma-teks mb-6">Pengumuman Terbaru</h4>
              <div class="space-y-6">
                <div class="group cursor-pointer">
                  <div class="flex items-start gap-4">
                    <div class="w-2 h-10 bg-sma-aksen rounded-full shrink-0 group-hover:scale-y-110 transition-transform"></div>
                    <div>
                      <h5 class="text-[13px] font-bold text-sma-teks line-clamp-1 group-hover:text-sma-aksen transition-colors">Rapat Evaluasi Semester Genap</h5>
                      <p class="text-[11px] text-sma-teks-abu mt-1">15 Mei 2025 · Ruang Multimedia</p>
                    </div>
                  </div>
                </div>
                <div class="group cursor-pointer">
                  <div class="flex items-start gap-4">
                    <div class="w-2 h-10 bg-sma-biru rounded-full shrink-0 group-hover:scale-y-110 transition-transform"></div>
                    <div>
                      <h5 class="text-[13px] font-bold text-sma-teks line-clamp-1 group-hover:text-sma-biru transition-colors">Pemutakhiran Data Dapodik</h5>
                      <p class="text-[11px] text-sma-teks-abu mt-1">10 Mei 2025 · Bagian TU</p>
                    </div>
                  </div>
                </div>
              </div>
              <button class="w-full mt-8 py-3 rounded-xl bg-gray-50 text-[11px] font-bold text-sma-teks-abu hover:bg-sma-biru/5 hover:text-sma-biru transition-all">
                Lihat Semua Pengumuman
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.font-poppins {
  font-family: 'Poppins', sans-serif;
}

::-webkit-scrollbar {
  width: 6px;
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
