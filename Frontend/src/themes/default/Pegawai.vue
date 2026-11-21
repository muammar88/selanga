<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import api from '@/service/api_pegawai';
import { getPegawaiAttendanceTime } from '@/utils/pegawaiAttendanceTime';
import ThemeFooter from './components/ThemeFooter.vue';
import ThemeHeader from './components/ThemeHeader.vue';
import ThemeState from './components/ThemeState.vue';
import PegawaiAvatar from '@/components/Pegawai/PegawaiAvatar.vue';
import { apiErrorMessage } from './themeData';
import { useDefaultLandingData } from './useDefaultLandingData';

const router = useRouter();
const { data: landing, isLoading: isLandingLoading } = useDefaultLandingData();
const storedEmployee = ref<any | null>(null);
const profile = ref<any | null>(null);
const dashboard = ref<any | null>(null);
const schedules = ref<any[]>([]);
const announcements = ref<any[]>([]);
const isLoading = ref(true);
const error = ref('');
const actionMessage = ref('');
const actionError = ref('');
const isSubmittingAttendance = ref(false);
const currentTime = ref('');
const currentDate = ref('');
let clockTimer: number | null = null;
let actionTimer: number | null = null;

const sekolah = computed(() => landing.value?.sekolah);
const ppdbActive = computed(() => Boolean(landing.value?.ppdb?.active));
const employee = computed(() => profile.value ?? storedEmployee.value);
const stats = computed(() => dashboard.value?.stats ?? {});
const recentActivities = computed(() => dashboard.value?.recentActivities ?? []);

function updateClock() {
  const now = new Date();
  currentTime.value = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(now);
  currentDate.value = new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(now);
}

async function loadEmployeeArea() {
  isLoading.value = true;
  error.value = '';
  try {
    const [profileResponse, dashboardResponse, scheduleResponse, announcementResponse] =
      await Promise.all([
        api.get('/pegawai/profil'),
        api.get('/pegawai/dashboard'),
        api.get('/pegawai/jadwal-mengajar?limit=100&page=1'),
        api.get('/pegawai/pengumuman?status=PUBLISHED&limit=5&page=1'),
      ]);
    profile.value = profileResponse.data?.data ?? null;
    dashboard.value = dashboardResponse.data?.data ?? null;
    schedules.value = scheduleResponse.data?.data?.list ?? [];
    announcements.value = announcementResponse.data?.data?.list ?? [];
  } catch (requestError) {
    error.value = apiErrorMessage(
      requestError,
      'Data area pegawai belum dapat dimuat. Silakan coba lagi.',
    );
  } finally {
    isLoading.value = false;
  }
}

async function handleAttendance() {
  if (isSubmittingAttendance.value) return;
  isSubmittingAttendance.value = true;
  actionMessage.value = '';
  actionError.value = '';
  try {
    const attendanceTime = await getPegawaiAttendanceTime();
    await api.post('/pegawai/presensi', attendanceTime);
    actionMessage.value = 'Presensi berhasil dicatat oleh server sekolah.';
    await loadEmployeeArea();
  } catch (requestError) {
    actionError.value = apiErrorMessage(
      requestError,
      'Presensi belum dapat dicatat. Pastikan waktu sekolah dan koneksi tersedia.',
    );
  } finally {
    isSubmittingAttendance.value = false;
    if (actionTimer !== null) window.clearTimeout(actionTimer);
    actionTimer = window.setTimeout(() => {
      actionMessage.value = '';
      actionError.value = '';
    }, 6000);
  }
}

function leaveEmployeeArea() {
  localStorage.removeItem('pegawai_data');
  localStorage.removeItem('user-role');
  localStorage.removeItem('pegawai_token');
  router.push('/login-pegawai');
}

onMounted(() => {
  updateClock();
  clockTimer = window.setInterval(updateClock, 1000);
  const stored = localStorage.getItem('pegawai_data');
  if (!stored) {
    router.replace('/login-pegawai');
    return;
  }
  try {
    storedEmployee.value = JSON.parse(stored);
  } catch {
    localStorage.removeItem('pegawai_data');
    router.replace('/login-pegawai');
    return;
  }
  loadEmployeeArea();
});

onUnmounted(() => {
  if (clockTimer !== null) window.clearInterval(clockTimer);
  if (actionTimer !== null) window.clearTimeout(actionTimer);
});
</script>

<template>
  <div class="default-theme">
    <ThemeHeader :sekolah="sekolah" :ppdb-active="ppdbActive" />

    <main v-if="isLandingLoading || isLoading" class="default-page">
      <div class="default-shell"><ThemeState title="Memuat area pegawai" loading /></div>
    </main>
    <main v-else-if="error" class="default-page">
      <div class="default-shell">
        <ThemeState
          title="Area pegawai belum dapat dimuat"
          :message="error"
          @retry="loadEmployeeArea"
          retryable
        />
      </div>
    </main>
    <main v-else-if="employee" class="employee-page">
      <div class="default-shell">
        <header class="employee-heading">
          <div>
            <p class="default-kicker">Portal pegawai</p>
            <h1>Selamat datang, {{ employee.name }}.</h1>
            <p>{{ currentDate }} · {{ currentTime }}</p>
          </div>
          <div class="employee-heading__actions">
            <button
              type="button"
              class="default-button default-button--secondary"
              @click="leaveEmployeeArea"
            >
              Keluar dari tampilan pegawai
            </button>
            <p>
              Sesi autentikasi server tetap berlaku sampai kedaluwarsa karena endpoint logout
              pegawai belum tersedia.
            </p>
          </div>
        </header>

        <div v-if="actionMessage" class="default-alert default-alert--success" role="status">
          {{ actionMessage }}
        </div>
        <div v-if="actionError" class="default-alert default-alert--error" role="alert">
          {{ actionError }}
        </div>

        <section class="employee-dashboard" aria-label="Ringkasan pegawai">
          <aside class="employee-profile">
            <div class="employee-profile__avatar">
              <PegawaiAvatar :name="employee.name" :photo="employee.photo" :size="88" />
            </div>
            <h2>{{ employee.name }}</h2>
            <p>{{ employee.nip || 'NIP belum diatur' }}</p>
            <span>{{
              employee.jabatanSekolah?.name || employee.jabatan?.name || 'Pegawai sekolah'
            }}</span>
            <dl>
              <div>
                <dt>Status akun</dt>
                <dd>
                  {{
                    employee.status_aktif === 'aktif'
                      ? 'Aktif'
                      : employee.status_aktif || 'Tidak diketahui'
                  }}
                </dd>
              </div>
              <div>
                <dt>Kehadiran hari ini</dt>
                <dd>{{ stats.kehadiranHariIni || 'Belum tercatat' }}</dd>
              </div>
              <div v-if="stats.evaluasiKehadiranHariIni">
                <dt>Evaluasi waktu</dt>
                <dd>{{ stats.evaluasiKehadiranHariIni }}</dd>
              </div>
            </dl>
          </aside>

          <div class="employee-main">
            <section class="attendance-card" aria-labelledby="attendance-title">
              <div>
                <p class="default-kicker">Presensi</p>
                <h2 id="attendance-title">
                  {{ stats.kehadiranHariIni || 'Status presensi hari ini' }}
                </h2>
                <p>
                  Data presensi hanya diperbarui setelah server sekolah menerima catatan kehadiran.
                </p>
              </div>
              <button
                type="button"
                class="default-button default-button--accent"
                :disabled="isSubmittingAttendance"
                @click="handleAttendance"
              >
                {{ isSubmittingAttendance ? 'Mengirim presensi...' : 'Catat presensi sekarang' }}
              </button>
            </section>

            <dl class="employee-stats">
              <div>
                <dt>Presensi bulan ini</dt>
                <dd>{{ stats.presensiBulanIni ?? 0 }}</dd>
              </div>
              <div>
                <dt>Sesi mengajar</dt>
                <dd>{{ stats.sesiMengajar ?? 0 }}</dd>
              </div>
              <div>
                <dt>Izin / sakit bulan ini</dt>
                <dd>{{ stats.izinBulanIni ?? 0 }}</dd>
              </div>
            </dl>

            <div class="employee-columns">
              <section class="employee-panel">
                <div class="employee-panel__heading">
                  <h2>Aktivitas terbaru</h2>
                  <span>{{ recentActivities.length }} catatan</span>
                </div>
                <ol v-if="recentActivities.length" class="activity-timeline">
                  <li v-for="(item, index) in recentActivities" :key="`${item.label}-${index}`">
                    <time>{{ item.waktu || '—' }}</time>
                    <div>
                      <strong>{{ item.label }}</strong>
                      <span>{{ item.tgl }} · {{ item.status }}</span>
                    </div>
                  </li>
                </ol>
                <p v-else class="empty-copy">Belum ada aktivitas presensi atau izin.</p>
              </section>

              <section class="employee-panel">
                <div class="employee-panel__heading">
                  <h2>Pengumuman</h2>
                  <router-link to="/pengumuman">Lihat semua</router-link>
                </div>
                <div v-if="announcements.length" class="employee-announcements">
                  <article v-for="item in announcements" :key="item.id">
                    <span>{{
                      item.date_label || new Date(item.created_at).toLocaleDateString('id-ID')
                    }}</span>
                    <strong>{{ item.title }}</strong>
                  </article>
                </div>
                <p v-else class="empty-copy">Belum ada pengumuman aktif.</p>
              </section>
            </div>

            <section class="employee-panel">
              <div class="employee-panel__heading">
                <h2>Jadwal mengajar</h2>
                <span>{{ schedules.length }} sesi</span>
              </div>
              <div v-if="schedules.length" class="schedule-table-wrap">
                <table>
                  <caption class="sr-only">
                    Daftar jadwal mengajar pegawai
                  </caption>
                  <thead>
                    <tr>
                      <th>Hari</th>
                      <th>Jam</th>
                      <th>Mata pelajaran</th>
                      <th>Kelas</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(item, index) in schedules" :key="item.id ?? index">
                      <td>{{ item.day || '—' }}</td>
                      <td>{{ item.start_time }}–{{ item.end_time }}</td>
                      <td>{{ item.subject?.name || '—' }}</td>
                      <td>{{ item.kelas?.name || '—' }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p v-else class="empty-copy">Tidak ada jadwal mengajar yang tercatat.</p>
            </section>
          </div>
        </section>
      </div>
    </main>

    <ThemeFooter :sekolah="sekolah" :ppdb-active="ppdbActive" />
  </div>
</template>

<style scoped>
.employee-page {
  padding: 42px 0 72px;
}

.employee-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 26px;
  margin-bottom: 34px;
  padding-bottom: 24px;
  border-bottom: 4px solid var(--default-primary);
}

.employee-heading h1 {
  margin: 0;
  font-size: clamp(2.5rem, 6vw, 5rem);
  line-height: 0.98;
}

.employee-heading p:last-child {
  margin: 12px 0 0;
  color: var(--default-muted);
}

.employee-heading__actions {
  display: grid;
  max-width: 370px;
  justify-items: end;
  gap: 9px;
}

.employee-heading__actions p {
  margin: 0;
  color: var(--default-muted);
  font-size: 0.7rem;
  line-height: 1.5;
  text-align: right;
}

.employee-dashboard {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 24px;
  margin-top: 24px;
}

.employee-profile {
  align-self: start;
  padding: 24px;
  background: var(--default-primary);
  color: rgba(255, 255, 255, 0.7);
}

.employee-profile__avatar {
  display: grid;
  width: 92px;
  height: 92px;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 2rem;
}

.employee-profile h2 {
  margin: 18px 0 5px;
  color: #fff;
  font-size: 1.8rem;
  line-height: 1.05;
}

.employee-profile > p {
  margin: 0;
  font-size: 0.76rem;
}

.employee-profile > span {
  display: inline-block;
  margin-top: 12px;
  padding: 6px 9px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 3px;
  font-size: 0.7rem;
}

.employee-profile dl {
  display: grid;
  gap: 12px;
  margin: 24px 0 0;
  padding-top: 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.18);
}

.employee-profile dl div {
  display: grid;
  gap: 3px;
}

.employee-profile dt {
  color: rgba(255, 255, 255, 0.48);
  font-size: 0.66rem;
}

.employee-profile dd {
  margin: 0;
  color: #fff;
  font-size: 0.8rem;
}

.employee-main {
  display: grid;
  min-width: 0;
  gap: 20px;
}

.attendance-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 28px;
  border: 1px solid var(--default-line);
  background: var(--default-surface);
}

.attendance-card h2 {
  margin: 0;
  font-size: clamp(1.9rem, 3vw, 3rem);
}

.attendance-card p:last-child {
  margin: 9px 0 0;
  color: var(--default-muted);
  font-size: 0.84rem;
  line-height: 1.6;
}

.employee-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: 0;
  border: 1px solid var(--default-line);
  background: var(--default-surface);
}

.employee-stats div {
  display: flex;
  flex-direction: column-reverse;
  gap: 4px;
  padding: 18px;
}

.employee-stats div + div {
  border-left: 1px solid var(--default-line);
}

.employee-stats dt {
  color: var(--default-muted);
  font-size: 0.68rem;
}

.employee-stats dd {
  margin: 0;
  color: var(--default-primary);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 2rem;
}

.employee-columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.employee-panel {
  min-width: 0;
  padding: 22px;
  border: 1px solid var(--default-line);
  background: var(--default-surface);
}

.employee-panel__heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 16px;
}

.employee-panel__heading h2 {
  margin: 0;
  font-size: 1.55rem;
}

.employee-panel__heading span,
.employee-panel__heading a {
  color: var(--default-muted);
  font-size: 0.7rem;
}

.employee-panel__heading a {
  color: var(--default-accent);
  font-weight: 800;
  text-decoration: none;
}

.activity-timeline {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--default-line);
}

.activity-timeline li {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr);
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid var(--default-line);
}

.activity-timeline time {
  color: var(--default-accent);
  font-size: 0.72rem;
  font-weight: 800;
}

.activity-timeline strong,
.activity-timeline span {
  display: block;
}

.activity-timeline strong {
  color: var(--default-primary);
  font-size: 0.84rem;
}

.activity-timeline span {
  margin-top: 3px;
  color: var(--default-muted);
  font-size: 0.7rem;
}

.employee-announcements {
  display: grid;
  border-top: 1px solid var(--default-line);
}

.employee-announcements article {
  display: grid;
  gap: 5px;
  padding: 12px 0;
  border-bottom: 1px solid var(--default-line);
}

.employee-announcements span {
  color: var(--default-accent);
  font-size: 0.68rem;
}

.employee-announcements strong {
  color: var(--default-primary);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1rem;
  line-height: 1.2;
}

.schedule-table-wrap {
  max-width: 100%;
  overflow-x: auto;
}

table {
  width: 100%;
  min-width: 620px;
  border-collapse: collapse;
}

th,
td {
  padding: 11px 13px;
  border-block: 1px solid var(--default-line);
  color: var(--default-text);
  font-size: 0.78rem;
  text-align: left;
}

th {
  background: var(--default-canvas);
  color: var(--default-primary);
  font-size: 0.68rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

tbody tr + tr td {
  border-top: 0;
}

.empty-copy {
  margin: 0;
  color: var(--default-muted);
  font-size: 0.8rem;
  line-height: 1.6;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

@media (max-width: 960px) {
  .employee-dashboard {
    grid-template-columns: 1fr;
  }

  .employee-profile {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 4px 20px;
  }

  .employee-profile__avatar {
    grid-row: span 4;
  }

  .employee-profile dl {
    grid-column: 1 / -1;
  }
}

@media (max-width: 720px) {
  .employee-heading,
  .attendance-card {
    align-items: flex-start;
    flex-direction: column;
  }

  .employee-heading__actions {
    max-width: none;
    justify-items: start;
  }

  .employee-heading__actions p {
    text-align: left;
  }

  .employee-columns {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 520px) {
  .employee-stats {
    grid-template-columns: 1fr;
  }

  .employee-stats div + div {
    border-top: 1px solid var(--default-line);
    border-left: 0;
  }

  .employee-profile {
    display: block;
  }

  .attendance-card .default-button {
    width: 100%;
  }
}
</style>
