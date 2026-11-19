<script setup lang="ts">
import { ref, onMounted } from 'vue';
import api from '@/service/api_pegawai';
import { useNotification } from '@/composables/useNotification';
import Notification from '@/components/Modal/Notification.vue';
import { getPegawaiAttendanceTime } from '@/utils/pegawaiAttendanceTime';
import {
  IconClockCheck,
  IconCalendarEvent,
  IconAlertCircle,
  IconMapPin,
  IconFingerprint,
  IconCalendar,
  IconTrendingUp,
} from '@tabler/icons-vue';

defineProps<{
  pegawai: {
    id: number;
    name: string;
    nip?: string;
  };
}>();

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const historyPresensi = ref<any[]>([]);
const totalHadir = ref(0);
const percentageHadir = ref(0);
const totalIzinSakit = ref(0);
const totalAlpa = ref(0);
const totalTerlambat = ref(0);
const isCheckingIn = ref(false);

const handlePresensi = async () => {
  if (isCheckingIn.value) return;
  isCheckingIn.value = true;
  try {
    const attendanceTime = await getPegawaiAttendanceTime();

    await api.post(`/pegawai/presensi`, {
      ...attendanceTime,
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
    const res = await api.get(`/pegawai/list_presensi`);
    const rawList = res.data?.data || [];

    // Map to frontend properties
    historyPresensi.value = rawList.map((p: any) => ({
      tanggal: p.tgl,
      masuk: p.checkIn,
      pulang: p.checkOut,
      status: p.status,
      evaluationLabel: p.evaluation_label || 'Belum dievaluasi',
      evaluation: p.attendance_evaluation,
      evaluationReason: p.evaluation_reason,
      lokasi: p.lokasi || p.room_name || '',
      keterangan: p.keterangan,
    }));

    // Calculate stats
    totalHadir.value = historyPresensi.value.filter((p) => p.status === 'Hadir').length;
    totalIzinSakit.value = historyPresensi.value.filter(
      (p) => p.status === 'Izin' || p.status === 'Sakit',
    ).length;
    totalTerlambat.value = historyPresensi.value.filter((p) => p.evaluation === 'LATE').length;

    percentageHadir.value = Math.min(Math.round((totalHadir.value / 20) * 100), 100);
    totalAlpa.value = Math.max(0, 20 - totalHadir.value - totalIzinSakit.value);
  } catch (error) {
    console.error('Error fetching presensi page data:', error);
  }
});
</script>

<template>
  <div class="p-8 space-y-10">
    <!-- Header Section -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 class="text-3xl font-bold text-sma-teks flex items-center gap-3">
          Presensi Saya <IconCalendarEvent class="w-8 h-8 text-sma-biru" />
        </h1>
        <p class="text-sma-teks-abu text-sm mt-1">Kelola dan lihat riwayat kehadiran Anda</p>
      </div>
      <button
        @click="handlePresensi"
        :disabled="isCheckingIn"
        class="bg-sma-biru px-5 py-2.5 rounded-xl text-white text-xs font-bold shadow-lg shadow-sma-biru/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-2 disabled:opacity-75"
      >
        <IconFingerprint class="w-4 h-4" />
        {{ isCheckingIn ? 'Memproses...' : 'Presensi Sekarang' }}
      </button>
    </div>

    <!-- Quick Stats -->
    <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-6">
      <div
        class="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4"
      >
        <div
          class="w-12 h-12 rounded-2xl bg-green-50 text-green-500 flex items-center justify-center"
        >
          <IconClockCheck class="w-6 h-6" />
        </div>
        <div>
          <p class="text-xs text-sma-teks-abu">Kehadiran Bulan Ini</p>
          <p class="text-xl font-bold text-sma-teks">{{ totalHadir }} / 20 Hari</p>
        </div>
      </div>

      <div
        class="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4"
      >
        <div
          class="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center"
        >
          <IconAlertCircle class="w-6 h-6" />
        </div>
        <div>
          <p class="text-xs text-sma-teks-abu">Terlambat</p>
          <p class="text-xl font-bold text-sma-teks">{{ totalTerlambat }} Kali</p>
        </div>
      </div>

      <div
        class="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4"
      >
        <div
          class="w-12 h-12 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center"
        >
          <IconTrendingUp class="w-6 h-6" />
        </div>
        <div>
          <p class="text-xs text-sma-teks-abu">Persentase Kehadiran</p>
          <p class="text-xl font-bold text-sma-teks">{{ percentageHadir }}%</p>
        </div>
      </div>

      <div
        class="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4"
      >
        <div
          class="w-12 h-12 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center"
        >
          <IconAlertCircle class="w-6 h-6" />
        </div>
        <div>
          <p class="text-xs text-sma-teks-abu">Sakit / Izin</p>
          <p class="text-xl font-bold text-sma-teks">{{ totalIzinSakit }} Hari</p>
        </div>
      </div>

      <div
        class="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4"
      >
        <div class="w-12 h-12 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center">
          <IconCalendar class="w-6 h-6" />
        </div>
        <div>
          <p class="text-xs text-sma-teks-abu">Tanpa Keterangan</p>
          <p class="text-xl font-bold text-sma-teks">{{ totalAlpa }} Hari</p>
        </div>
      </div>
    </div>

    <!-- Attendance Table -->
    <div class="bg-white rounded-[32px] border border-gray-100 p-8 shadow-sm">
      <div class="flex justify-between items-center mb-6">
        <h3 class="text-lg font-bold text-sma-teks">Riwayat Presensi Terbaru</h3>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr
              class="border-b border-gray-100 text-xs text-sma-teks-abu uppercase tracking-wider font-semibold"
            >
              <th class="pb-4">Tanggal</th>
              <th class="pb-4">Jam Masuk</th>
              <th class="pb-4">Jam Pulang</th>
              <th class="pb-4">Status</th>
              <th class="pb-4">Ketepatan</th>
              <th class="pb-4">Lokasi / Keterangan</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-50 text-sm">
            <tr
              v-for="presensi in historyPresensi"
              :key="presensi.tanggal"
              class="hover:bg-gray-50/50 transition-colors"
            >
              <td class="py-4 font-bold text-sma-teks">{{ presensi.tanggal }}</td>
              <td class="py-4 text-green-600 font-semibold">{{ presensi.masuk }}</td>
              <td class="py-4 text-blue-600 font-semibold">{{ presensi.pulang }}</td>
              <td class="py-4">
                <span
                  class="px-2.5 py-1 rounded-full text-[10px] font-bold"
                  :class="
                    presensi.status === 'Hadir'
                      ? 'bg-green-50 text-green-600'
                      : 'bg-orange-50 text-orange-600'
                  "
                >
                  {{ presensi.status }}
                </span>
              </td>
              <td class="py-4">
                <span
                  class="px-2.5 py-1 rounded-full text-[10px] font-bold"
                  :class="{
                    'bg-emerald-50 text-emerald-600': presensi.evaluation === 'ON_TIME',
                    'bg-rose-50 text-rose-600': presensi.evaluation === 'LATE',
                    'bg-gray-50 text-gray-500': presensi.evaluation === 'NOT_EVALUATED',
                  }"
                  :title="presensi.evaluationReason || ''"
                >
                  {{ presensi.evaluationLabel }}
                </span>
              </td>
              <td class="py-4 text-sma-teks-abu text-xs flex items-center gap-1">
                <IconMapPin v-if="presensi.status === 'Hadir'" class="w-3.5 h-3.5 opacity-50" />
                {{
                  presensi.status === 'Hadir'
                    ? presensi.lokasi || 'Lokasi tidak tersedia'
                    : presensi.keterangan || 'Keterangan tidak tersedia'
                }}
              </td>
            </tr>
            <tr v-if="historyPresensi.length === 0">
              <td colspan="6" class="py-8 text-center text-sma-teks-abu text-sm">
                Belum ada riwayat presensi bulan ini.
              </td>
            </tr>
          </tbody>
        </table>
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
