<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import api from '@/service/api_pegawai';
import { useNotification } from '@/composables/useNotification';
import Notification from '@/components/Modal/Notification.vue';
import {
  IconClockCheck,
  IconCalendarEvent,
  IconUserCheck,
  IconAlertCircle,
  IconArrowRight,
  IconMapPin,
  IconCheck,
  IconMoodSmile,
} from '@tabler/icons-vue';
import PegawaiStatCard from '../PegawaiStatCard.vue';

const props = defineProps<{
  pegawai: {
    id: number;
    name: string;
    nip?: string;
    status_aktif: string;
    jabatan_id: number;
  };
}>();

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const totalHadir = ref(0);
const totalJadwalHariIni = ref(0);
const totalIzinSakit = ref(0);
const statusAkun = ref('Aktif');

const recentActivity = ref<any[]>([]);
const pengumumanList = ref<any[]>([]);
const isDataLoading = ref(true);
const isCheckingIn = ref(false);

const getDayNameInIndonesian = (dayIndex: number): string => {
  const days = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
  return days[dayIndex];
};

const stats = computed(() => [
  {
    title: 'Hadir Bulan Ini',
    value: `${totalHadir.value} Hari`,
    icon: IconClockCheck,
    bgClass: 'bg-green-50',
    colorClass: 'text-green-500',
  },
  {
    title: 'Jadwal Hari Ini',
    value: `${totalJadwalHariIni.value} Sesi`,
    icon: IconCalendarEvent,
    bgClass: 'bg-blue-50',
    colorClass: 'text-blue-500',
  },
  {
    title: 'Izin / Sakit',
    value: `${totalIzinSakit.value} Kali`,
    icon: IconAlertCircle,
    bgClass: 'bg-orange-50',
    colorClass: 'text-orange-500',
  },
  {
    title: 'Status Akun',
    value: statusAkun.value,
    icon: IconUserCheck,
    bgClass: 'bg-purple-50',
    colorClass: 'text-purple-500',
  },
]);

const handlePresensi = async () => {
  if (isCheckingIn.value) return;
  isCheckingIn.value = true;
  try {
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0]; // "YYYY-MM-DD"
    const timeStr = today
      .toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      .replace('.', ':');

    // Check out 8 hours later
    const checkOutTime = new Date(today.getTime() + 8 * 60 * 60 * 1000);
    const checkOutStr = checkOutTime
      .toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      .replace('.', ':');

    await api.post(`/pegawai/presensi`, {
      pegawai_id: props.pegawai.id,
      date_presensi: dateStr,
      check_in_time: timeStr,
      check_out_time: checkOutStr,
    });

    displayNotification('Presensi berhasil dicatat!', 'success');
    setTimeout(() => {
      window.location.reload();
    }, 1500);
  } catch (error: any) {
    const msg = error.response?.data?.message || 'Gagal melakukan presensi';
    displayNotification(typeof msg === 'string' ? msg : msg[0] || 'Error', 'error');
  } finally {
    isCheckingIn.value = false;
  }
};

onMounted(async () => {
  try {
    // 1. Fetch Dashboard Stats
    const dashboardRes = await api.get(`/pegawai/dashboard`);
    const dbData = dashboardRes.data?.data || {};

    totalHadir.value = dbData.stats?.presensiBulanIni || 0;
    totalIzinSakit.value = dbData.stats?.izinBulanIni || 0;
    statusAkun.value = props.pegawai.status_aktif === 'aktif' ? 'Aktif' : 'Nonaktif';

    // 2. Fetch Schedules for Timeline
    const jadwalRes = await api.get(`/pegawai/jadwal-mengajar?limit=100&page=1`);
    const myJadwal = jadwalRes.data?.data?.list || [];

    // Filter today's schedule (with weekday fallback if weekend/empty)
    const todayIndo = getDayNameInIndonesian(new Date().getDay());
    let todayJadwal = myJadwal.filter((j: any) => j.day?.toLowerCase() === todayIndo);

    if (todayJadwal.length === 0 && myJadwal.length > 0) {
      const weekdaysOrder = ['senin', 'selasa', 'rabu', 'kamis', 'jumat'];
      for (const day of weekdaysOrder) {
        const found = myJadwal.filter((j: any) => j.day?.toLowerCase() === day);
        if (found.length > 0) {
          todayJadwal = found;
          break;
        }
      }
    }

    totalJadwalHariIni.value = todayJadwal.length;

    // 4. Map actual recent activities from the backend
    const activities: any[] = [];

    if (dbData.recentActivities && Array.isArray(dbData.recentActivities)) {
      dbData.recentActivities.forEach((act: any) => {
        activities.push({
          time: act.waktu,
          activity: act.label,
          info:
            act.tipe === 'presensi'
              ? `${act.tgl} - Area Sekolah`
              : `Status: ${act.status} - ${act.tgl}`,
          status: act.status === 'Hadir' ? 'Success' : 'Done',
        });
      });
    }

    recentActivity.value = activities;

    // 3. Fetch Announcements
    const pengumumanRes = await api.get(`/pengumuman?status=PUBLISHED&limit=3&page=1`);
    pengumumanList.value = pengumumanRes.data?.data?.list || [];
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
  } finally {
    isDataLoading.value = false;
  }
});
</script>

<template>
  <div class="p-8 space-y-10">
    <!-- Welcome Section -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 class="text-3xl font-bold text-sma-teks flex items-center gap-3">
          Selamat Datang, {{ pegawai.name.split(' ')[0] }}!
          <IconMoodSmile class="w-8 h-8 text-sma-biru" />
        </h1>
        <p class="text-sma-teks-abu text-sm mt-1">
          Hari ini adalah
          {{ new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(new Date()) }}
        </p>
      </div>
      <div class="flex gap-3">
        <router-link
          to="/pegawai/jadwal"
          class="bg-white px-5 py-2.5 rounded-xl border border-gray-100 text-xs font-bold text-sma-teks-abu hover:bg-gray-50 transition-all flex items-center gap-2 no-underline"
        >
          <IconCalendarEvent class="w-4 h-4" />
          Lihat Jadwal Mengajar
        </router-link>
        <button
          @click="handlePresensi"
          :disabled="isCheckingIn"
          class="bg-sma-biru px-5 py-2.5 rounded-xl text-white text-xs font-bold shadow-lg shadow-sma-biru/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-2 disabled:opacity-75"
        >
          <IconClockCheck class="w-4 h-4" />
          {{ isCheckingIn ? 'Memproses...' : 'Presensi Sekarang' }}
        </button>
      </div>
    </div>

    <!-- Stats Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      <PegawaiStatCard v-for="stat in stats" :key="stat.title" v-bind="stat" />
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
            <i class="ti ti-activity text-xl text-sma-biru-muda" aria-hidden="true"></i>
          </div>

          <div class="relative space-y-0">
            <!-- Timeline Line -->
            <div class="absolute left-6 top-4 bottom-4 w-[2px] bg-gray-50"></div>

            <div v-for="(item, idx) in recentActivity" :key="idx" class="relative pl-16 group">
              <!-- Indicator -->
              <div
                class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-4 border-white z-10 transition-all"
                :class="
                  item.status === 'Success'
                    ? 'bg-green-500 ring-4 ring-green-100'
                    : item.status === 'Current'
                      ? 'bg-sma-biru ring-8 ring-sma-biru/10 scale-125'
                      : item.status === 'Done'
                        ? 'bg-gray-300'
                        : 'bg-gray-200'
                "
              ></div>

              <div
                class="flex items-center justify-between py-2.5 px-4 rounded-2xl hover:bg-gray-50 transition-all cursor-default"
              >
                <div>
                  <div class="flex items-center gap-2 mb-1">
                    <span
                      class="text-[10px] font-bold text-sma-biru bg-sma-biru/5 px-2 py-0.5 rounded-full"
                      >{{ item.time }}</span
                    >
                    <h4 class="text-sm font-bold text-sma-teks">{{ item.activity }}</h4>
                  </div>
                  <div class="flex items-center gap-1.5 text-[11px] text-sma-teks-abu">
                    <IconMapPin class="w-3.5 h-3.5 opacity-40" />
                    {{ item.info }}
                  </div>
                </div>
                <div
                  v-if="item.status === 'Success' || item.status === 'Done'"
                  class="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center"
                >
                  <IconCheck class="w-4 h-4 text-green-500" />
                </div>
                <div v-if="item.status === 'Current'" class="flex items-center gap-2">
                  <span class="flex h-2 w-2 relative">
                    <span
                      class="animate-ping absolute inline-flex h-full w-full rounded-full bg-sma-biru opacity-75"
                    ></span>
                    <span class="relative inline-flex rounded-full h-2 w-2 bg-sma-biru"></span>
                  </span>
                  <span class="text-[10px] font-bold text-sma-biru uppercase tracking-wider"
                    >Sedang Berlangsung</span
                  >
                </div>
              </div>
            </div>
            <div
              v-if="!isDataLoading && recentActivity.length === 0"
              class="py-8 text-center text-sm text-sma-teks-abu"
            >
              Belum ada aktivitas presensi pada periode ini.
            </div>
          </div>

          <div class="mt-8 pt-6 border-t border-gray-50 text-center">
            <router-link
              to="/pegawai/presensi"
              class="text-xs font-bold text-sma-biru hover:gap-3 transition-all flex items-center gap-2 mx-auto no-underline w-fit"
            >
              Lihat Riwayat Lengkap
              <IconArrowRight class="w-4 h-4" />
            </router-link>
          </div>
        </div>
      </div>

      <!-- Right Column: Info Sidebar -->
      <div class="space-y-8">
        <!-- Profil Card -->
        <div
          class="bg-gradient-to-br from-sma-biru-tua to-sma-biru p-8 rounded-[32px] text-white shadow-xl shadow-sma-biru/20 relative overflow-hidden"
        >
          <div class="absolute -top-10 -right-10 w-40 h-40 bg-white/5 rounded-full"></div>
          <div class="relative z-10 flex flex-col items-center text-center">
            <div
              class="mb-4 flex h-24 w-24 items-center justify-center rounded-[28px] border-4 border-white/20 bg-white text-2xl font-extrabold text-sma-biru shadow-2xl"
            >
              {{
                pegawai.name
                  ?.split(' ')
                  .slice(0, 2)
                  .map((part) => part.charAt(0))
                  .join('')
                  .toUpperCase()
              }}
            </div>
            <h3 class="font-bold text-lg leading-tight">{{ pegawai.name }}</h3>
            <p class="text-white/60 text-xs mb-6">{{ pegawai.nip || 'NIP belum diatur' }}</p>

            <div class="grid grid-cols-2 w-full gap-4 pt-6 border-t border-white/10">
              <div class="text-center">
                <p class="text-[10px] text-white/50 uppercase tracking-widest mb-1">Status</p>
                <p class="text-xs font-bold">{{ statusAkun }}</p>
              </div>
              <div class="text-center">
                <p class="text-[10px] text-white/50 uppercase tracking-widest mb-1">NIP</p>
                <p class="text-xs font-bold">{{ pegawai.nip || 'Belum diatur' }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Quick Access / Announcements -->
        <div class="bg-white rounded-[32px] border border-gray-100 p-8 shadow-sm">
          <h4 class="font-bold text-sma-teks mb-6">Pengumuman Terbaru</h4>
          <div class="space-y-6">
            <div v-for="item in pengumumanList" :key="item.id" class="group cursor-pointer">
              <div class="flex items-start gap-4">
                <div
                  class="w-2 h-10 bg-sma-aksen rounded-full shrink-0 group-hover:scale-y-110 transition-transform"
                ></div>
                <div>
                  <h5
                    class="text-[13px] font-bold text-sma-teks line-clamp-1 group-hover:text-sma-aksen transition-colors"
                  >
                    {{ item.title }}
                  </h5>
                  <p class="text-[11px] text-sma-teks-abu mt-1">
                    {{ item.date_label || 'Baru saja' }}
                  </p>
                </div>
              </div>
            </div>
            <div
              v-if="pengumumanList.length === 0"
              class="text-xs text-sma-teks-abu text-center py-4"
            >
              Tidak ada pengumuman baru.
            </div>
          </div>
          <router-link
            to="/pegawai/pengumuman"
            class="w-full mt-8 py-3 rounded-xl bg-gray-50 text-[11px] font-bold text-sma-teks-abu hover:bg-sma-biru/5 hover:text-sma-biru transition-all flex justify-center no-underline"
          >
            Lihat Semua Pengumuman
          </router-link>
        </div>
      </div>
    </div>

    <!-- Notification Modal -->
    <Notification
      :show-notification="showNotification"
      :notification-type="notificationType"
      :notification-message-html="notificationMessage"
      @close="hideNotification"
    />
  </div>
</template>
