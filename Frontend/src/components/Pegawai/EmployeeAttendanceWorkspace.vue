<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { isAxiosError } from 'axios';
import api from '@/service/api_pegawai';
import PegawaiAvatar from '@/components/Pegawai/PegawaiAvatar.vue';
import SessionInfoBar from '@/components/Session/SessionInfoBar.vue';
import { apiErrorMessage } from '@/themes/default/themeData';
import {
  BrowserLocationError,
  getBrowserAttendanceLocation,
} from '@/utils/employeeAttendanceLocation';

type Capability = {
  allowed: boolean;
  reason_code: string;
  reason: string;
};

type AttendanceAction = 'check_in' | 'check_out';

type AttendanceMoment = {
  at?: string;
  display_time?: string;
};

type EmployeeToday = {
  server_time: string;
  server_time_display: string;
  timezone: string;
  date: string;
  weekday: string;
  holiday?: { type: string; description?: string | null } | null;
  permit?: {
    id: number;
    type: string;
    label: string;
    start_date: string;
    end_date: string;
  } | null;
  work_schedule?: {
    work_day_name?: string | null;
    start_check_in?: string | null;
    end_check_in?: string | null;
    start_check_out?: string | null;
    end_check_out?: string | null;
    scheduled_start_time?: string | null;
    late_tolerance_minutes?: number | null;
  } | null;
  check_in?: (AttendanceMoment & {
    attendance_evaluation: string;
    evaluation_label: string;
    evaluation_reason?: string | null;
  }) | null;
  check_out?: AttendanceMoment | null;
  capabilities: {
    check_in: Capability;
    check_out: Capability;
  };
  location: {
    configured: boolean;
    radius_meters: number | null;
    required: boolean;
  };
};

type HistoryItem = {
  id: number;
  date: string;
  check_in?: AttendanceMoment | null;
  check_out?: AttendanceMoment | null;
  attendance_evaluation: string;
  evaluation_label: string;
  evaluation_reason?: string | null;
};

type EmployeeHistory = {
  server_time: string;
  timezone: string;
  month: string;
  items: HistoryItem[];
  total: number;
  page: number;
  limit: number;
  summary: {
    present: number;
    late: number;
    not_evaluated: number;
    check_out_recorded: number;
    permit_days: {
      izin: number;
      sakit: number;
      cuti_hamil: number;
      dinas_luar: number;
    };
  };
};

type Verification = {
  distance_meters: number;
  accuracy_meters: number;
  radius_meters: number;
};

type LocationState =
  | 'idle'
  | 'requesting'
  | 'ready'
  | 'sending'
  | 'verifying'
  | 'recovered'
  | 'success'
  | 'error';

const router = useRouter();
const route = useRoute();
const profile = ref<any | null>(null);
const today = ref<EmployeeToday | null>(null);
const history = ref<EmployeeHistory | null>(null);
const isLoading = ref(true);
const isHistoryLoading = ref(false);
const isStatusRefreshing = ref(false);
const isLoggingOut = ref(false);
const loadError = ref('');
const historyError = ref('');
const actionError = ref('');
const actionMessage = ref('');
const requestedMonth = ref('');
const requestedPage = ref(1);
const statusRecoveryRequired = ref(false);
const statusRefreshError = ref('');
const clock = ref('');
const dateLabel = ref('');
const locationState = ref<LocationState>('idle');
const locationMessage = ref('Lokasi baru akan diminta saat Anda menekan tombol absensi.');
const verification = ref<Verification | null>(null);
let clockTimer: number | null = null;
let statusRefreshTimer: number | null = null;
let schoolClockAnchor = Date.now();
let localClockAnchor = Date.now();
let nextStatusRefreshAt = 0;
let statusRequestGeneration = 0;
let lastStatusSyncAt = 0;

const employee = computed(() => profile.value);
const employeeBreadcrumb = computed(() => {
  const routeTitle =
    typeof route.meta.title === 'string' ? route.meta.title.trim() : '';
  return [
    { label: routeTitle || 'Area Pegawai' },
    { label: 'Absensi Pegawai' },
  ];
});
const activeAction = computed<AttendanceAction | null>(() => {
  if (!today.value) return null;
  if (today.value.capabilities.check_in.allowed) return 'check_in';
  if (today.value.capabilities.check_out.allowed) return 'check_out';
  return null;
});
const activeCapability = computed(() => {
  if (!today.value) return undefined;
  if (today.value.check_in != null) return today.value.capabilities.check_out;
  if (today.value.capabilities.check_out.allowed) {
    return today.value.capabilities.check_out;
  }
  return today.value.capabilities.check_in;
});
const completed = computed(
  () => today.value?.check_in != null && today.value?.check_out != null,
);
const checkoutWithoutCheckIn = computed(
  () => today.value?.check_in == null && today.value?.check_out != null,
);
const actionLabel = computed(() => {
  if (completed.value) return 'Absensi lengkap';
  if (checkoutWithoutCheckIn.value) {
    return 'Absen pulang tercatat, absen masuk belum tercatat';
  }
  if (activeAction.value === 'check_in') return 'Absen masuk';
  if (activeAction.value === 'check_out') return 'Absen pulang';
  if (today.value?.check_in != null) return 'Absen masuk sudah tercatat';
  const code = activeCapability.value?.reason_code;
  if (
    code === 'work_time_overlap' ||
    code === 'work_time_invalid' ||
    code === 'work_time_incomplete'
  ) {
    return 'Konfigurasi jadwal belum valid';
  }
  if (
    code === 'check_out_not_open' &&
    today.value?.capabilities.check_in.reason_code ===
      'check_in_window_closed'
  ) {
    return 'Menunggu jadwal absensi berikutnya';
  }
  if (code === 'check_in_not_open' || code === 'check_out_not_open') {
    return 'Belum masuk waktu absensi';
  }
  return 'Di luar waktu absensi';
});
const buttonLabel = computed(() => {
  if (activeAction.value === 'check_in') return 'Absen masuk';
  if (activeAction.value === 'check_out') return 'Absen pulang';
  return 'Tidak ada aksi aktif';
});
const isBusy = computed(
  () =>
    locationState.value === 'requesting' ||
    locationState.value === 'sending' ||
    locationState.value === 'verifying',
);
const canAct = computed(
  () =>
    !isBusy.value &&
    !isStatusRefreshing.value &&
    !statusRecoveryRequired.value &&
    today.value?.location.configured === true &&
    activeAction.value != null &&
    activeCapability.value?.allowed === true,
);
const capabilityMessage = computed(() => {
  if (!today.value) return '';
  if (!today.value.location.configured) {
    return 'Lokasi absensi sekolah belum diatur lengkap. Hubungi operator sekolah.';
  }
  return activeCapability.value?.allowed
    ? ''
    : (activeCapability.value?.reason ?? '');
});
const totalPages = computed(() =>
  history.value
    ? Math.max(1, Math.ceil(history.value.total / history.value.limit))
    : 1,
);
const monthValue = computed(
  () => requestedMonth.value || history.value?.month || '',
);
const locationStatusLabel = computed(() => {
  switch (locationState.value) {
    case 'requesting':
      return 'Meminta izin dan mencari lokasi';
    case 'ready':
      return 'Lokasi siap dikirim';
    case 'sending':
      return 'Memverifikasi lokasi dan waktu di server';
    case 'verifying':
      return 'Memuat ulang status server';
    case 'recovered':
      return 'Status server sudah dimuat ulang';
    case 'success':
      return 'Posisi diterima server';
    case 'error':
      return 'Lokasi belum berhasil';
    default:
      return 'Lokasi belum diminta';
  }
});

function updateClock() {
  if (!today.value) {
    clock.value = '--:--';
    dateLabel.value = 'Tanggal sekolah belum tersedia';
    return;
  }
  const schoolInstant = new Date(
    schoolClockAnchor + (Date.now() - localClockAnchor),
  );
  try {
    clock.value = new Intl.DateTimeFormat('id-ID', {
      timeZone: today.value.timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).format(schoolInstant);
    dateLabel.value = new Intl.DateTimeFormat('id-ID', {
      timeZone: today.value.timezone,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(schoolInstant);
  } catch {
    clock.value = today.value.server_time_display;
    dateLabel.value = `${today.value.weekday}, ${formatDate(today.value.date)}`;
  }
  if (
    nextStatusRefreshAt > 0 &&
    Date.now() >= nextStatusRefreshAt &&
    !isStatusRefreshing.value
  ) {
    void handleScheduledStatusRefresh();
  }
}

function syncSchoolClock(value: EmployeeToday) {
  schoolClockAnchor = new Date(value.server_time).getTime();
  localClockAnchor = Date.now();
  lastStatusSyncAt = Date.now();
  updateClock();
}

function currentSchoolInstant() {
  return new Date(schoolClockAnchor + (Date.now() - localClockAnchor));
}

function currentSchoolSeconds() {
  if (!today.value) return null;
  try {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: today.value.timezone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      })
        .formatToParts(currentSchoolInstant())
        .filter((part) => part.type !== 'literal')
        .map((part) => [part.type, Number(part.value)]),
    );
    if (
      !Number.isFinite(parts.hour) ||
      !Number.isFinite(parts.minute) ||
      !Number.isFinite(parts.second)
    ) {
      return null;
    }
    return parts.hour * 3600 + parts.minute * 60 + parts.second;
  } catch {
    return null;
  }
}

function timeToSeconds(value?: string | null): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value ?? '');
  return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 : null;
}

function scheduleStatusRefresh(retryDelay?: number) {
  if (statusRefreshTimer !== null) window.clearTimeout(statusRefreshTimer);
  nextStatusRefreshAt = 0;
  if (!today.value) return;

  let delay = retryDelay;
  if (delay == null) {
    const currentSeconds = currentSchoolSeconds();
    if (currentSeconds == null) {
      delay = 30_000;
    } else {
      const boundaries = [
        timeToSeconds(today.value.work_schedule?.start_check_in),
        timeToSeconds(today.value.work_schedule?.end_check_in),
        timeToSeconds(today.value.work_schedule?.start_check_out),
        timeToSeconds(today.value.work_schedule?.end_check_out),
      ];
      const checkOutEnd = boundaries[3];
      if (checkOutEnd != null) boundaries.push(checkOutEnd + 60);
      const checkInEnd = boundaries[1];
      if (checkInEnd != null) boundaries.push(checkInEnd + 60);
      boundaries.push(86_400);
      const upcoming = boundaries
        .filter((value): value is number => value != null && value > currentSeconds)
        .map((value) => value - currentSeconds);
      delay = Math.max(1, Math.min(...upcoming)) * 1000;
    }
  }

  nextStatusRefreshAt = Date.now() + delay;
  statusRefreshTimer = window.setTimeout(() => {
    statusRefreshTimer = null;
    void handleScheduledStatusRefresh();
  }, delay);
}

async function handleScheduledStatusRefresh() {
  if (isStatusRefreshing.value) {
    scheduleStatusRefresh(1_000);
    return;
  }
  nextStatusRefreshAt = 0;
  const previousMonth = today.value?.date.slice(0, 7);
  const statusLoaded = await refreshTodayStatus();
  if (
    statusLoaded &&
    previousMonth &&
    today.value &&
    previousMonth !== today.value.date.slice(0, 7)
  ) {
    await loadHistory({ showLoading: false });
  }
}

async function retryStatusRecovery() {
  actionError.value = '';
  locationState.value = 'idle';
  locationMessage.value =
    'Memuat status terbaru sebelum tombol absensi tersedia kembali.';
  const statusLoaded = await refreshTodayStatus();
  if (statusLoaded) {
    actionMessage.value = 'Status absensi terbaru berhasil dimuat ulang.';
    locationMessage.value = 'Status server sudah diperbarui.';
  } else {
    actionError.value =
      statusRefreshError.value ||
      'Status server belum dapat dimuat ulang. Coba lagi.';
  }
}

function handleVisibilityChange() {
  if (
    document.visibilityState === 'visible' &&
    (Date.now() >= nextStatusRefreshAt ||
      Date.now() - lastStatusSyncAt >= 30_000) &&
    !isStatusRefreshing.value
  ) {
    void handleScheduledStatusRefresh();
  }
}

async function loadProfile() {
  const response = await api.get('/profil');
  profile.value = response.data?.data ?? null;
}

async function loadToday() {
  const generation = ++statusRequestGeneration;
  const response = await api.get('/absensi/hari-ini');
  if (generation !== statusRequestGeneration) return false;
  const recoveredFromRefreshFailure = statusRecoveryRequired.value;
  today.value = response.data?.data as EmployeeToday;
  statusRecoveryRequired.value = false;
  statusRefreshError.value = '';
  if (recoveredFromRefreshFailure) actionError.value = '';
  syncSchoolClock(today.value);
  scheduleStatusRefresh();
  return true;
}

async function refreshTodayStatus(): Promise<boolean> {
  if (isStatusRefreshing.value) return false;
  isStatusRefreshing.value = true;
  try {
    return await loadToday();
  } catch (error) {
    statusRecoveryRequired.value = true;
    statusRefreshError.value = apiErrorMessage(
      error,
      'Status absensi terbaru belum dapat dimuat. Muat ulang sebelum mencoba absen.',
    );
    actionError.value = statusRefreshError.value;
    scheduleStatusRefresh(30_000);
    return false;
  } finally {
    isStatusRefreshing.value = false;
  }
}

async function loadHistory({
  month = requestedMonth.value || undefined,
  page = 1,
  showLoading = true,
}: {
  month?: string;
  page?: number;
  showLoading?: boolean;
} = {}) {
  if (showLoading) isHistoryLoading.value = true;
  historyError.value = '';
  try {
    const response = await api.get('/absensi/riwayat', {
      params: {
        ...(month ? { month } : {}),
        page,
        limit: 10,
      },
    });
    history.value = response.data?.data as EmployeeHistory;
    requestedMonth.value = history.value.month;
    requestedPage.value = page;
  } catch (error) {
    historyError.value = apiErrorMessage(
      error,
      'Riwayat absensi belum dapat dimuat.',
    );
  } finally {
    if (showLoading) isHistoryLoading.value = false;
  }
}

async function loadWorkspace() {
  isLoading.value = true;
  loadError.value = '';
  const [profileResult, todayResult, historyResult] = await Promise.allSettled([
    loadProfile(),
    loadToday(),
    loadHistory({ showLoading: false }),
  ]);
  if (todayResult.status === 'rejected') {
    loadError.value = apiErrorMessage(
      todayResult.reason,
      'Status absensi belum dapat dimuat. Periksa sesi dan koneksi Anda.',
    );
  }
  if (profileResult.status === 'rejected' && !loadError.value) {
    loadError.value = apiErrorMessage(
      profileResult.reason,
      'Identitas pegawai belum dapat dimuat.',
    );
  }
  if (historyResult.status === 'rejected') {
    historyError.value = apiErrorMessage(
      historyResult.reason,
      'Riwayat absensi belum dapat dimuat.',
    );
  }
  isLoading.value = false;
}

async function refreshStatusAfterAmbiguousFailure() {
  const statusLoaded = await refreshTodayStatus();
  if (statusLoaded) {
    await loadHistory({ showLoading: false });
  }
  return statusLoaded;
}

async function recordAttendance() {
  const action = activeAction.value;
  if (!canAct.value || !today.value || !action) return;
  actionError.value = '';
  actionMessage.value = '';
  verification.value = null;
  locationState.value = 'requesting';
  locationMessage.value =
    'Mengambil posisi baru dengan akurasi tinggi. Izinkan akses lokasi bila diminta browser.';

  try {
    const position = await getBrowserAttendanceLocation(
      today.value.location.radius_meters,
    );
    locationState.value = 'ready';
    locationMessage.value = `Posisi siap. Akurasi perangkat sekitar ${Math.round(
      position.accuracy,
    )} meter.`;
    locationState.value = 'sending';
    const endpoint =
      action === 'check_in' ? '/absensi/masuk' : '/absensi/pulang';
    const response = await api.post(endpoint, position);
    const data = response.data?.data;
    today.value = data.status as EmployeeToday;
    syncSchoolClock(today.value);
    verification.value = data.action?.verification ?? null;
    const actionType =
      data.action?.type === 'check_out' ? 'Absensi pulang' : 'Absensi masuk';
    actionMessage.value = data.action?.already_recorded
      ? `${actionType} sebelumnya sudah tercatat. Waktu pertama tidak diubah.`
      : `${actionType} berhasil diverifikasi dan dicatat server.`;
    locationState.value = 'success';
    locationMessage.value = verification.value
      ? `Posisi diterima pada jarak ${formatMeters(
          verification.value.distance_meters,
        )} dari pusat sekolah.`
      : 'Posisi diterima server sekolah.';
    await loadHistory({ showLoading: false });
  } catch (error) {
    locationState.value = 'error';
    if (error instanceof BrowserLocationError) {
      locationMessage.value = error.message;
      actionError.value = error.message;
    } else {
      const ambiguous =
        isAxiosError(error) &&
        !error.response &&
        ['ECONNABORTED', 'ETIMEDOUT', 'ERR_NETWORK'].includes(
          error.code ?? '',
        );
      if (ambiguous) {
        locationState.value = 'verifying';
        locationMessage.value =
          'Koneksi terputus setelah pengiriman. Memuat ulang status sebelum tombol absensi dapat digunakan lagi.';
        const statusLoaded = await refreshStatusAfterAmbiguousFailure();
        if (statusLoaded) {
          locationState.value = 'recovered';
          actionError.value =
            'Hasil pengiriman belum diketahui secara pasti, tetapi status terbaru berhasil dimuat ulang. Periksa catatan hari ini sebelum mencoba lagi.';
          locationMessage.value =
            'Status terbaru berhasil dimuat dari server. Periksa catatan hari ini.';
        } else {
          locationState.value = 'error';
          actionError.value =
            'Hasil pengiriman belum diketahui dan status server gagal dimuat ulang. Muat status sebelum mencoba lagi.';
          locationMessage.value =
            'Status server belum berhasil dimuat ulang. Tombol absensi tetap dikunci.';
        }
      } else {
        actionError.value = apiErrorMessage(
          error,
          'Absensi belum dapat dicatat. Periksa lokasi, jadwal, dan koneksi Anda.',
        );
        locationMessage.value = actionError.value;
      }
    }
  }
}

async function changeMonth(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  requestedMonth.value = value;
  await loadHistory({ month: value || undefined, page: 1 });
}

async function changePage(page: number) {
  if (page < 1 || page > totalPages.value || isHistoryLoading.value) return;
  await loadHistory({ month: monthValue.value, page });
}

async function logout() {
  if (isLoggingOut.value) return;
  isLoggingOut.value = true;
  actionError.value = '';
  try {
    await api.post('/auth/logout', {}, { timeout: 5_000 });
  } catch (error) {
    actionError.value = apiErrorMessage(
      error,
      'Logout belum berhasil. Sesi browser mungkin masih aktif; coba lagi.',
    );
    return;
  } finally {
    isLoggingOut.value = false;
  }

  localStorage.removeItem('pegawai_data');
  localStorage.removeItem('user-role');
  localStorage.removeItem('pegawai_token');
  profile.value = null;
  today.value = null;
  history.value = null;
  await router.replace('/login-pegawai');
}

function formatMeters(value: number) {
  return `${new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 1,
  }).format(value)} m`;
}

function formatDate(value?: string | null) {
  if (!value) return 'Tanggal tidak tersedia';
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function formatMonth(value?: string | null) {
  if (!value) return 'Bulan berjalan';
  const date = new Date(`${value}-01T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

onMounted(() => {
  updateClock();
  clockTimer = window.setInterval(updateClock, 1000);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  loadWorkspace();
});

onUnmounted(() => {
  if (clockTimer !== null) window.clearInterval(clockTimer);
  if (statusRefreshTimer !== null) window.clearTimeout(statusRefreshTimer);
  document.removeEventListener('visibilitychange', handleVisibilityChange);
});
</script>

<template>
  <section class="attendance-workspace" aria-labelledby="employee-attendance-title">
    <SessionInfoBar :role="profile?.role" :breadcrumb="employeeBreadcrumb" />

    <header class="attendance-heading">
      <div>
        <p class="attendance-kicker">Absensi pegawai</p>
        <h1 id="employee-attendance-title">Kehadiran hari ini</h1>
        <p>
          Waktu dan tanggal mengikuti zona waktu server sekolah. Posisi perangkat
          diverifikasi ulang oleh server sebelum catatan baru dibuat.
        </p>
      </div>
      <button
        type="button"
        class="attendance-logout"
        :disabled="isLoggingOut"
        @click="logout"
      >
        {{ isLoggingOut ? 'Keluar...' : 'Keluar' }}
      </button>
    </header>

    <div v-if="isLoading" class="attendance-state" role="status">
      <span class="attendance-spinner" aria-hidden="true"></span>
      <strong>Memuat area absensi</strong>
      <p>Memeriksa sesi, status hari ini, dan riwayat pribadi dari server.</p>
    </div>

    <div v-else-if="loadError" class="attendance-state attendance-state--error" role="alert">
      <strong>Area absensi belum dapat dimuat</strong>
      <p>{{ loadError }}</p>
      <button type="button" class="attendance-secondary" @click="loadWorkspace">
        Coba lagi
      </button>
    </div>

    <template v-else>
      <div v-if="actionMessage" class="attendance-alert attendance-alert--success" role="status">
        {{ actionMessage }}
      </div>
      <div v-if="actionError" class="attendance-alert attendance-alert--error" role="alert">
        <p>{{ actionError }}</p>
        <button
          v-if="statusRecoveryRequired"
          type="button"
          class="attendance-secondary"
          :disabled="isStatusRefreshing"
          @click="retryStatusRecovery"
        >
          {{ isStatusRefreshing ? 'Memuat status...' : 'Muat status server' }}
        </button>
      </div>

      <div class="attendance-layout">
        <aside class="attendance-identity">
          <PegawaiAvatar
            :name="employee?.name"
            :photo="employee?.photo"
            :size="92"
            :decorative="false"
          />
          <div>
            <p class="attendance-kicker">Pegawai</p>
            <h2>{{ employee?.name || 'Nama pegawai belum tersedia' }}</h2>
            <p>{{ employee?.nip || 'NIP belum diatur' }}</p>
            <span>{{
              employee?.jabatanSekolah?.name || employee?.jabatan?.name || 'Pegawai sekolah'
            }}</span>
          </div>
          <dl>
            <div>
              <dt>Tanggal sekolah</dt>
              <dd>{{ dateLabel }}</dd>
            </div>
            <div>
              <dt>Jam server</dt>
              <dd>{{ clock }} {{ today?.timezone }}</dd>
            </div>
            <div>
              <dt>Radius absensi</dt>
              <dd>
                {{
                  today?.location.configured
                    ? `${Math.round(today.location.radius_meters ?? 0)} meter`
                    : 'Belum dikonfigurasi'
                }}
              </dd>
            </div>
          </dl>
        </aside>

        <div class="attendance-main">
          <article class="attendance-punch-card">
            <div class="attendance-punch-card__copy">
              <p class="attendance-kicker">{{ today?.weekday }}</p>
              <h2>{{ actionLabel }}</h2>
              <p v-if="today?.work_schedule">
                Masuk
                {{ today.work_schedule.start_check_in || 'belum diatur' }} -
                {{ today.work_schedule.end_check_in || 'belum diatur' }} | Pulang
                {{ today.work_schedule.start_check_out || 'belum diatur' }} -
                {{ today.work_schedule.end_check_out || 'belum diatur' }}
              </p>
              <p v-else>Jadwal kerja hari ini tidak tersedia.</p>
            </div>
            <button
              type="button"
              class="attendance-primary"
              :disabled="!canAct"
              :aria-busy="isBusy"
              @click="recordAttendance"
            >
              <span v-if="isBusy" class="attendance-spinner attendance-spinner--small"></span>
              {{
                isBusy
                  ? 'Memproses lokasi...'
                  : buttonLabel
              }}
            </button>
          </article>

          <div
            class="attendance-location"
            :class="`attendance-location--${locationState}`"
            aria-live="polite"
          >
            <div>
              <strong>{{ locationStatusLabel }}</strong>
              <p>{{ locationMessage }}</p>
            </div>
            <p v-if="verification" class="attendance-verification">
              Jarak {{ formatMeters(verification.distance_meters) }} |
              akurasi {{ formatMeters(verification.accuracy_meters) }} |
              batas {{ formatMeters(verification.radius_meters) }}
            </p>
          </div>

          <p v-if="capabilityMessage" class="attendance-capability-message">
            {{ capabilityMessage }}
          </p>
          <p
            v-if="activeAction === 'check_out' && today?.check_in == null"
            class="attendance-capability-message"
          >
            Belum absen masuk.
          </p>
          <p
            v-if="checkoutWithoutCheckIn"
            class="attendance-capability-message"
          >
            Absen pulang tercatat, absen masuk belum tercatat.
          </p>
          <p v-if="today?.holiday" class="attendance-capability-message">
            Hari libur{{ today.holiday.description ? `: ${today.holiday.description}` : '.' }}
          </p>
          <p v-if="today?.permit" class="attendance-capability-message">
            {{ today.permit.label }} | {{ formatDate(today.permit.start_date) }} sampai
            {{ formatDate(today.permit.end_date) }}
          </p>

          <div class="attendance-today-grid">
            <article>
              <span>Masuk</span>
              <strong>{{ today?.check_in?.display_time || 'Belum tercatat' }}</strong>
              <small>{{ today?.check_in?.evaluation_label || 'Menunggu catatan server' }}</small>
            </article>
            <article>
              <span>Pulang</span>
              <strong>{{ today?.check_out?.display_time || 'Belum tercatat' }}</strong>
              <small>Waktu dicatat oleh server</small>
            </article>
            <article>
              <span>Ringkasan bulan ini</span>
              <strong>{{ history?.summary.present ?? '-' }} hadir</strong>
              <small>{{ history?.summary.late ?? 0 }} terlambat</small>
            </article>
          </div>

          <article class="attendance-history">
            <header>
              <div>
                <p class="attendance-kicker">Riwayat pribadi</p>
                <h2>{{ formatMonth(history?.month) }}</h2>
              </div>
              <label>
                Filter bulan
                <input
                  type="month"
                  :value="monthValue"
                  :disabled="isHistoryLoading"
                  @change="changeMonth"
                />
              </label>
            </header>

            <div v-if="isHistoryLoading" class="attendance-history-state" role="status">
              Memuat riwayat bulan yang dipilih...
            </div>
            <div v-else-if="historyError" class="attendance-history-state" role="alert">
              <p>{{ historyError }}</p>
              <button
                type="button"
                class="attendance-secondary"
                @click="loadHistory({ month: monthValue, page: requestedPage })"
              >
                Coba muat ulang
              </button>
            </div>
            <div
              v-else-if="!history?.items.length"
              class="attendance-history-state"
              role="status"
            >
              Tidak ada catatan absensi pada bulan yang dipilih.
            </div>
            <div v-else class="attendance-table-wrap">
              <table role="table">
                <caption class="attendance-sr-only">
                  Riwayat absensi pribadi {{ formatMonth(history.month) }}
                </caption>
                <thead role="rowgroup">
                  <tr role="row">
                    <th scope="col">Tanggal</th>
                    <th scope="col">Masuk</th>
                    <th scope="col">Pulang</th>
                    <th scope="col">Evaluasi</th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  <tr v-for="item in history.items" :key="item.id" role="row">
                    <td role="cell" data-label="Tanggal">{{ formatDate(item.date) }}</td>
                    <td role="cell" data-label="Masuk">{{ item.check_in?.display_time || 'Belum tercatat' }}</td>
                    <td role="cell" data-label="Pulang">{{ item.check_out?.display_time || 'Belum tercatat' }}</td>
                    <td role="cell" data-label="Evaluasi">
                      <span
                        class="attendance-status"
                        :class="{
                          'attendance-status--late': item.attendance_evaluation === 'LATE',
                        }"
                      >
                        {{ item.evaluation_label }}
                      </span>
                      <small v-if="item.evaluation_reason">{{ item.evaluation_reason }}</small>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <footer
              v-if="history && history.total > history.limit && !historyError"
              class="attendance-pagination"
            >
              <button
                type="button"
                :disabled="requestedPage <= 1 || isHistoryLoading"
                @click="changePage(requestedPage - 1)"
              >
                Sebelumnya
              </button>
              <span>Halaman {{ requestedPage }} dari {{ totalPages }}</span>
              <button
                type="button"
                :disabled="requestedPage >= totalPages || isHistoryLoading"
                @click="changePage(requestedPage + 1)"
              >
                Berikutnya
              </button>
            </footer>
          </article>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.attendance-workspace {
  --attendance-primary: var(--default-primary, #0d4f82);
  --attendance-accent: var(--default-accent, #d9822b);
  --attendance-surface: var(--default-surface, #ffffff);
  --attendance-canvas: var(--default-canvas, #f3f7fb);
  --attendance-line: var(--default-line, #d9e6f0);
  --attendance-text: var(--default-text, #111e2b);
  --attendance-muted: var(--default-muted, #60758a);
  --attendance-soft: var(--default-primary-soft, #e9f2f8);
  --attendance-danger: var(--default-danger, #a52f2f);
  --attendance-radius: var(--default-radius, 20px);
  color: var(--attendance-text);
  min-width: 0;
  overflow-wrap: anywhere;
}

.attendance-workspace > .session-info-bar {
  margin-bottom: 14px;
}

.attendance-workspace *,
.attendance-workspace *::before,
.attendance-workspace *::after {
  box-sizing: border-box;
}

.attendance-workspace :focus-visible {
  outline: 3px solid var(--attendance-accent);
  outline-offset: 3px;
}

.attendance-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 28px;
  margin-bottom: 26px;
  padding-bottom: 22px;
  border-bottom: 3px solid var(--attendance-primary);
}

.attendance-heading > div,
.attendance-punch-card__copy,
.attendance-location > div,
.attendance-identity,
.attendance-identity > div,
.attendance-history > header > div {
  min-width: 0;
}

.attendance-heading h1 {
  margin: 0;
  color: var(--attendance-primary);
  font-size: clamp(2.2rem, 6vw, 4.6rem);
  line-height: 0.98;
}

.attendance-heading > div > p:last-child {
  max-width: 720px;
  margin: 13px 0 0;
  color: var(--attendance-muted);
  line-height: 1.65;
}

.attendance-kicker {
  margin: 0 0 7px;
  color: var(--attendance-accent);
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.attendance-logout,
.attendance-secondary,
.attendance-primary,
.attendance-pagination button {
  min-height: 44px;
  border: 1px solid var(--attendance-primary);
  border-radius: var(--attendance-radius);
  cursor: pointer;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 800;
}

.attendance-logout,
.attendance-secondary {
  padding: 10px 16px;
  background: transparent;
  color: var(--attendance-primary);
}

.attendance-logout:hover,
.attendance-secondary:hover {
  background: var(--attendance-soft);
}

.attendance-layout {
  display: grid;
  grid-template-columns: minmax(220px, 280px) minmax(0, 1fr);
  gap: 22px;
}

.attendance-identity,
.attendance-punch-card,
.attendance-today-grid article,
.attendance-history,
.attendance-state {
  border: 1px solid var(--attendance-line);
  border-radius: var(--attendance-radius);
  background: var(--attendance-surface);
}

.attendance-identity {
  align-self: start;
  display: grid;
  gap: 17px;
  padding: 24px;
  color: #fff;
  background:
    linear-gradient(145deg, rgba(255, 255, 255, 0.08), transparent 52%),
    var(--attendance-primary);
}

.attendance-identity h2 {
  margin: 0;
  color: #fff;
  font-size: 1.65rem;
  line-height: 1.08;
}

.attendance-identity > div > p {
  margin: 5px 0 0;
  color: rgba(255, 255, 255, 0.68);
}

.attendance-identity > div > span {
  display: inline-block;
  margin-top: 10px;
  padding: 5px 8px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 999px;
  color: rgba(255, 255, 255, 0.82);
  font-size: 0.7rem;
}

.attendance-identity dl {
  display: grid;
  gap: 13px;
  margin: 0;
  padding-top: 17px;
  border-top: 1px solid rgba(255, 255, 255, 0.16);
}

.attendance-identity dl div {
  display: grid;
  gap: 3px;
}

.attendance-identity dt {
  color: rgba(255, 255, 255, 0.52);
  font-size: 0.68rem;
}

.attendance-identity dd {
  margin: 0;
  color: #fff;
  font-size: 0.82rem;
  line-height: 1.45;
}

.attendance-main {
  display: grid;
  min-width: 0;
  gap: 15px;
}

.attendance-punch-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 26px;
}

.attendance-punch-card h2 {
  margin: 0;
  color: var(--attendance-primary);
  font-size: clamp(1.75rem, 4vw, 3rem);
}

.attendance-punch-card__copy > p:last-child {
  margin: 8px 0 0;
  color: var(--attendance-muted);
  font-size: 0.8rem;
  line-height: 1.55;
}

.attendance-primary {
  display: inline-flex;
  min-width: 180px;
  align-items: center;
  justify-content: center;
  gap: 9px;
  padding: 13px 20px;
  background: var(--attendance-primary);
  color: #fff;
}

.attendance-primary:disabled,
.attendance-logout:disabled,
.attendance-pagination button:disabled {
  cursor: not-allowed;
  opacity: 0.48;
}

.attendance-location {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 17px;
  border: 1px solid var(--attendance-line);
  border-left: 4px solid var(--attendance-primary);
  border-radius: var(--attendance-radius);
  background: var(--attendance-surface);
}

.attendance-location strong {
  color: var(--attendance-primary);
  font-size: 0.82rem;
}

.attendance-location p {
  margin: 3px 0 0;
  color: var(--attendance-muted);
  font-size: 0.77rem;
  line-height: 1.5;
}

.attendance-location--success {
  border-left-color: #277451;
}

.attendance-location--recovered {
  border-left-color: var(--attendance-accent);
}

.attendance-location--error {
  border-left-color: var(--attendance-danger);
}

.attendance-verification {
  flex: 0 0 auto;
  font-variant-numeric: tabular-nums;
}

.attendance-capability-message {
  margin: 0;
  padding: 10px 13px;
  border-radius: var(--attendance-radius);
  background: var(--attendance-soft);
  color: var(--attendance-muted);
  font-size: 0.78rem;
  line-height: 1.55;
}

.attendance-alert {
  margin-bottom: 16px;
  padding: 13px 15px;
  border: 1px solid var(--attendance-line);
  border-left: 4px solid var(--attendance-primary);
  border-radius: var(--attendance-radius);
  background: var(--attendance-surface);
  color: var(--attendance-primary);
  font-size: 0.82rem;
  line-height: 1.55;
}

.attendance-alert--error {
  border-left-color: var(--attendance-danger);
  color: var(--attendance-danger);
}

.attendance-alert p {
  margin: 0;
}

.attendance-alert .attendance-secondary {
  margin-top: 10px;
}

.attendance-today-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 15px;
}

.attendance-today-grid article {
  display: grid;
  gap: 4px;
  padding: 17px;
}

.attendance-today-grid span,
.attendance-today-grid small {
  color: var(--attendance-muted);
  font-size: 0.7rem;
}

.attendance-today-grid strong {
  color: var(--attendance-primary);
  font-size: 1.2rem;
}

.attendance-history {
  overflow: hidden;
}

.attendance-history > header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  padding: 22px;
  border-bottom: 1px solid var(--attendance-line);
}

.attendance-history h2 {
  margin: 0;
  color: var(--attendance-primary);
  font-size: 1.7rem;
}

.attendance-history label {
  display: grid;
  gap: 5px;
  color: var(--attendance-muted);
  font-size: 0.7rem;
  font-weight: 700;
}

.attendance-history input {
  min-height: 44px;
  min-width: 0;
  max-width: 100%;
  padding: 8px 11px;
  border: 1px solid var(--attendance-line);
  border-radius: var(--attendance-radius);
  background: var(--attendance-surface);
  color: var(--attendance-text);
  font: inherit;
  font-size: 16px;
}

.attendance-history-state {
  padding: 36px 22px;
  color: var(--attendance-muted);
  text-align: center;
}

.attendance-history-state p {
  margin: 0 0 12px;
}

.attendance-table-wrap {
  overflow-x: auto;
}

table {
  width: 100%;
  min-width: 620px;
  border-collapse: collapse;
}

th,
td {
  padding: 12px 15px;
  border-bottom: 1px solid var(--attendance-line);
  color: var(--attendance-text);
  font-size: 0.77rem;
  text-align: left;
  vertical-align: top;
}

th {
  background: var(--attendance-canvas);
  color: var(--attendance-primary);
  font-size: 0.66rem;
  letter-spacing: 0.07em;
  text-transform: uppercase;
}

td small {
  display: block;
  margin-top: 3px;
  color: var(--attendance-muted);
}

.attendance-status {
  display: inline-flex;
  padding: 4px 8px;
  border-radius: 999px;
  background: #e4f3ea;
  color: #216442;
  font-size: 0.68rem;
  font-weight: 800;
}

.attendance-status--late {
  background: #faeadf;
  color: #9a4f32;
}

.attendance-pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 13px;
  padding: 17px;
}

.attendance-pagination button {
  padding: 8px 13px;
  background: transparent;
  color: var(--attendance-primary);
}

.attendance-pagination span {
  color: var(--attendance-muted);
  font-size: 0.75rem;
}

.attendance-state {
  display: grid;
  min-height: 250px;
  place-items: center;
  align-content: center;
  gap: 11px;
  padding: 35px;
  text-align: center;
}

.attendance-state strong {
  color: var(--attendance-primary);
  font-size: 1.2rem;
}

.attendance-state p {
  max-width: 540px;
  margin: 0;
  color: var(--attendance-muted);
  line-height: 1.6;
}

.attendance-spinner {
  width: 30px;
  height: 30px;
  border: 3px solid var(--attendance-line);
  border-top-color: var(--attendance-accent);
  border-radius: 50%;
  animation: attendance-spin 800ms linear infinite;
}

.attendance-spinner--small {
  width: 18px;
  height: 18px;
  border-width: 2px;
  border-color: rgba(255, 255, 255, 0.35);
  border-top-color: #fff;
}

.attendance-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

@keyframes attendance-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 900px) {
  .attendance-layout {
    grid-template-columns: 1fr;
  }

  .attendance-identity {
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
  }

  .attendance-identity dl {
    grid-column: 1 / -1;
  }
}

@media (max-width: 700px) {
  .attendance-heading,
  .attendance-punch-card,
  .attendance-location,
  .attendance-history > header {
    align-items: stretch;
    flex-direction: column;
  }

  .attendance-today-grid {
    grid-template-columns: 1fr;
  }

  .attendance-primary {
    width: 100%;
    min-width: 0;
    min-height: 48px;
  }

  .attendance-verification {
    flex-basis: auto;
  }

  .attendance-history input {
    width: 100%;
  }

  .attendance-history label {
    min-width: 0;
  }

  .attendance-pagination {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .attendance-pagination span {
    grid-column: 1 / -1;
    grid-row: 1;
    text-align: center;
  }

  .attendance-pagination button {
    min-width: 0;
    padding-inline: 8px;
  }

  .attendance-table-wrap {
    overflow: visible;
    padding: 14px;
  }

  table {
    display: block;
    min-width: 0;
  }

  thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  tbody {
    display: grid;
    gap: 12px;
  }

  tbody tr {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    padding: 14px;
    gap: 14px 12px;
    border: 1px solid var(--attendance-line);
    border-radius: var(--attendance-radius);
  }

  td {
    display: block;
    min-width: 0;
    padding: 0;
    border: 0;
    font-size: 0.82rem;
  }

  td:first-child,
  td:last-child {
    grid-column: 1 / -1;
  }

  td::before {
    display: block;
    margin-bottom: 5px;
    color: var(--attendance-muted);
    content: attr(data-label);
    font-size: 0.7rem;
    font-weight: 700;
  }
}

@media (max-width: 480px) {
  .attendance-identity {
    display: grid;
    grid-template-columns: 1fr;
  }

  .attendance-history > header,
  .attendance-punch-card {
    padding: 18px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .attendance-spinner {
    animation-duration: 1.2s;
  }
}
</style>
