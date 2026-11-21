<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { PpdbService } from '@/service/public/ppdb';
import { useSekolahStore } from '@/stores/sekolahStore';
import { getPpdbRegistrationState } from './ppdbCalendar';
import PageHero from './components/PageHero.vue';
import ThemeFooter from './components/ThemeFooter.vue';
import ThemeHeader from './components/ThemeHeader.vue';
import ThemeState from './components/ThemeState.vue';
import {
  apiErrorMessage,
  contactHrefPhone,
  formatDate,
  getContactData,
  publicAssetUrl,
  whatsappHref,
} from './themeData';
import { useDefaultLandingData } from './useDefaultLandingData';

interface PpdbForm {
  name: string;
  nem: string;
  phone: string;
  address: string;
  asal_sekolah: string;
}

const sekolahStore = useSekolahStore();
const {
  data: landing,
  isLoading: isLandingLoading,
  error: landingError,
  load: loadLanding,
} = useDefaultLandingData();
const ppdb = ref<any | null>(null);
const faq = ref<any[]>([]);
const isLoading = ref(true);
const loadError = ref('');
const noActivePeriod = ref(false);
const selectedPath = ref<any | null>(null);
const formOpen = ref(false);
const isSubmitting = ref(false);
const submitError = ref('');
const submitSuccess = ref(false);
const fileError = ref('');
const selectedFiles = ref<File[]>([]);
const form = ref<PpdbForm>({
  name: '',
  nem: '',
  phone: '',
  address: '',
  asal_sekolah: '',
});
const checkNem = ref('');
const isChecking = ref(false);
const checkError = ref('');
const checkResult = ref<any | null>(null);
const registrationNameInput = ref<HTMLInputElement | null>(null);
const fileInput = ref<HTMLInputElement | null>(null);
const statusNow = ref(new Date());
let statusTimer: number | null = null;

const sekolah = computed(() => landing.value?.sekolah);
const contact = computed(() => getContactData(sekolah.value));
const ppdbActive = computed(() => Boolean(landing.value?.ppdb?.active));
const paths = computed(() => ppdb.value?.ppdbJalur ?? []);
const generalRequirements = computed(
  () => ppdb.value?.ppdbSyaratUmum?.map((item: any) => item.description).filter(Boolean) ?? [],
);
const stages = computed(() =>
  [...(ppdb.value?.ppdbAlur ?? [])].sort((a, b) => Number(a.num) - Number(b.num)),
);
const schedules = computed(() => {
  const general = ppdb.value?.ppdbJadwal ?? [];
  return paths.value.map((path: any) => ({
    ...path,
    schedule: general.filter((item: any) => item.jalur_id === path.id),
  }));
});
const scheduledPaths = computed(() => schedules.value.filter((item: any) => item.schedule.length));
const totalQuota = computed(() =>
  paths.value.reduce((total: number, path: any) => total + Number(path.kuota || 0), 0),
);
const registrationState = computed(() =>
  getPpdbRegistrationState(ppdb.value?.start_date, ppdb.value?.end_date, statusNow.value),
);
const registrationOpen = computed(() => registrationState.value === 'open');
const statusCopy = computed(() => {
  if (registrationState.value === 'open') return 'Pendaftaran dibuka';
  if (registrationState.value === 'upcoming') return 'Pendaftaran belum dibuka';
  return 'Pendaftaran ditutup';
});
const pdfUrl = computed(() => {
  const path = ppdb.value?.syarat_pdf;
  return publicAssetUrl(path);
});

function refreshStatusNow() {
  statusNow.value = new Date();
}

function refreshWhenVisible() {
  if (document.visibilityState === 'visible') refreshStatusNow();
}

function resetForm() {
  form.value = { name: '', nem: '', phone: '', address: '', asal_sekolah: '' };
  selectedFiles.value = [];
  fileError.value = '';
  if (fileInput.value) fileInput.value.value = '';
}

async function openRegistration(path: any | null) {
  if (!registrationOpen.value) return;
  selectedPath.value = path;
  submitError.value = '';
  submitSuccess.value = false;
  formOpen.value = true;
  await nextTick();
  document
    .querySelector('#ppdb-registration')
    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  registrationNameInput.value?.focus({ preventScroll: true });
}

function closeRegistration() {
  formOpen.value = false;
  selectedPath.value = null;
  submitSuccess.value = false;
  submitError.value = '';
  resetForm();
}

function validateFiles(files: File[]) {
  if (files.length > 10) return 'Maksimal 10 berkas persyaratan.';
  const allowed: Record<string, string> = {
    pdf: 'application/pdf',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
  };
  for (const file of files) {
    if (file.size > 2 * 1024 * 1024) {
      return `Berkas ${file.name} melebihi batas 2 MiB.`;
    }
    const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!allowed[extension] || file.type.toLowerCase() !== allowed[extension]) {
      return 'Gunakan PDF, JPG, JPEG, atau PNG dengan tipe berkas yang sesuai.';
    }
  }
  return '';
}

function handleFiles(event: Event) {
  const files = Array.from((event.target as HTMLInputElement).files ?? []);
  const validation = validateFiles(files);
  fileError.value = validation;
  selectedFiles.value = validation ? [] : files;
  if (validation) {
    (event.target as HTMLInputElement).value = '';
  }
}

function validateRegistration() {
  if (!form.value.name.trim()) return 'Nama lengkap wajib diisi.';
  if (!form.value.nem.trim()) return 'NEM wajib diisi.';
  if (!form.value.phone.trim()) return 'Nomor HP/WhatsApp wajib diisi.';
  if (!form.value.asal_sekolah.trim()) return 'Asal sekolah wajib diisi.';
  return validateFiles(selectedFiles.value);
}

async function submitRegistration() {
  if (!ppdb.value || !registrationOpen.value || isSubmitting.value) return;
  const validation = validateRegistration();
  if (validation) {
    submitError.value = validation;
    return;
  }

  isSubmitting.value = true;
  submitError.value = '';
  submitSuccess.value = false;
  try {
    const payload = new FormData();
    payload.append('sekolah_id', String(ppdb.value.sekolah_id));
    payload.append('ppdb_id', String(ppdb.value.id));
    if (selectedPath.value?.id) payload.append('ppdb_jalur_id', String(selectedPath.value.id));
    payload.append('name', form.value.name.trim());
    payload.append('nem', form.value.nem.trim());
    payload.append(
      'data',
      JSON.stringify({
        phone: form.value.phone.trim(),
        address: form.value.address.trim(),
        asal_sekolah: form.value.asal_sekolah.trim(),
      }),
    );
    selectedFiles.value.forEach((file) => payload.append('berkas_syarat', file));

    await PpdbService.register(sekolahStore.uuid, payload);
    submitSuccess.value = true;
    resetForm();
  } catch (error) {
    submitError.value = apiErrorMessage(
      error,
      'Pendaftaran gagal diproses. Periksa kembali data lalu coba lagi.',
    );
  } finally {
    isSubmitting.value = false;
  }
}

async function checkStatus() {
  if (!ppdb.value || !checkNem.value.trim() || isChecking.value) return;
  isChecking.value = true;
  checkError.value = '';
  checkResult.value = null;
  try {
    const response = await PpdbService.checkStatus(sekolahStore.uuid, {
      sekolah_id: Number(ppdb.value.sekolah_id),
      ppdb_id: Number(ppdb.value.id),
      nem: checkNem.value.trim(),
    });
    checkResult.value = response?.data ?? null;
  } catch (error) {
    checkError.value = apiErrorMessage(
      error,
      'Status pendaftaran tidak ditemukan. Pastikan NEM yang dimasukkan benar.',
    );
  } finally {
    isChecking.value = false;
  }
}

function resetStatusCheck() {
  checkNem.value = '';
  checkResult.value = null;
  checkError.value = '';
}

function statusLabel(status: string) {
  return (
    {
      lulus: 'Diterima',
      tidak_lulus: 'Tidak diterima',
      pending: 'Sedang diproses',
    }[status] || status
  );
}

function stageStatusLabel(status: string) {
  return (
    {
      done: 'Selesai',
      active: 'Berlangsung',
      process: 'Menunggu',
    }[status] || 'Tahapan'
  );
}

async function loadPpdb() {
  isLoading.value = true;
  loadError.value = '';
  noActivePeriod.value = false;
  try {
    const response = await PpdbService.getLanding(sekolahStore.uuid);
    if (response?.success && response.data?.ppdb) {
      ppdb.value = response.data.ppdb;
      faq.value = Array.isArray(response.data.faq) ? response.data.faq : [];
    } else {
      ppdb.value = null;
      faq.value = [];
      noActivePeriod.value = true;
    }
  } catch (error) {
    ppdb.value = null;
    loadError.value = apiErrorMessage(error, 'Informasi PPDB belum dapat dimuat.');
  } finally {
    isLoading.value = false;
  }
}

watch(registrationState, (state) => {
  if (state !== 'open' && formOpen.value) closeRegistration();
});

onMounted(() => {
  refreshStatusNow();
  statusTimer = window.setInterval(refreshStatusNow, 30_000);
  document.addEventListener('visibilitychange', refreshWhenVisible);
  void loadPpdb();
});

onUnmounted(() => {
  if (statusTimer !== null) window.clearInterval(statusTimer);
  document.removeEventListener('visibilitychange', refreshWhenVisible);
});
</script>

<template>
  <div class="default-theme">
    <ThemeHeader :sekolah="sekolah" :ppdb-active="ppdbActive" />

    <main v-if="isLandingLoading" class="default-page">
      <div class="default-shell"><ThemeState title="Memuat informasi PPDB" loading /></div>
    </main>
    <main v-else-if="landingError || !landing" class="default-page">
      <div class="default-shell">
        <ThemeState
          title="PPDB belum dapat dimuat"
          :message="landingError"
          @retry="loadLanding"
          retryable
        />
      </div>
    </main>
    <template v-else>
      <PageHero
        eyebrow="Penerimaan peserta didik baru"
        title="Langkah baru dimulai di sini."
        section="PPDB"
        :description="
          ppdb?.description ||
          'Informasi jalur, persyaratan, jadwal, alur, dan status pendaftaran yang sedang berlaku.'
        "
      />

      <main v-if="isLoading" class="default-page">
        <div class="default-shell"><ThemeState title="Memuat periode PPDB" loading /></div>
      </main>
      <main v-else-if="loadError" class="default-page">
        <div class="default-shell">
          <ThemeState
            title="PPDB belum dapat dimuat"
            :message="loadError"
            @retry="loadPpdb"
            retryable
          />
        </div>
      </main>
      <main v-else-if="noActivePeriod || !ppdb" class="default-page">
        <div class="default-shell">
          <ThemeState
            title="Belum ada periode PPDB aktif"
            message="Sekolah belum mengaktifkan periode penerimaan peserta didik baru. Ikuti kanal resmi sekolah untuk informasi pembukaan berikutnya."
          >
            <router-link to="/kontak" class="default-button">Hubungi sekolah</router-link>
          </ThemeState>
        </div>
      </main>

      <template v-else>
        <section class="ppdb-overview default-page">
          <div class="default-shell ppdb-overview__grid">
            <div>
              <p class="default-kicker">{{ ppdb.name || 'PPDB sekolah' }}</p>
              <h2>{{ statusCopy }}</h2>
              <p>
                {{
                  registrationState === 'open'
                    ? 'Pastikan seluruh syarat sudah siap sebelum mengirim formulir.'
                    : 'Formulir hanya dapat dikirim pada periode pendaftaran yang ditetapkan sekolah.'
                }}
              </p>
              <button
                v-if="registrationOpen"
                type="button"
                class="default-button default-button--accent"
                @click="openRegistration(paths[0] ?? null)"
              >
                {{ paths.length ? 'Pilih jalur & daftar' : 'Buka formulir pendaftaran' }}
              </button>
              <span v-else class="ppdb-closed-label" aria-disabled="true">{{ statusCopy }}</span>
            </div>
            <dl class="ppdb-facts">
              <div>
                <dt>Periode</dt>
                <dd>{{ formatDate(ppdb.start_date) }} – {{ formatDate(ppdb.end_date) }}</dd>
              </div>
              <div v-if="totalQuota">
                <dt>Total kuota tercatat</dt>
                <dd>{{ totalQuota }} kursi</dd>
              </div>
              <div>
                <dt>Jalur penerimaan</dt>
                <dd>{{ paths.length }} jalur</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{{ statusCopy }}</dd>
              </div>
            </dl>
          </div>
        </section>

        <section
          v-if="paths.length"
          class="default-section ppdb-paths"
          aria-labelledby="paths-title"
        >
          <div class="default-shell">
            <div class="default-section-heading">
              <div>
                <p class="default-kicker">Jalur penerimaan</p>
                <h2 id="paths-title">Pilih jalur yang sesuai.</h2>
              </div>
              <p>Baca syarat setiap jalur sebelum membuka formulir pendaftaran.</p>
            </div>
            <div class="path-grid">
              <article v-for="path in paths" :key="path.id" class="path-card">
                <span v-if="path.tag">{{ path.tag }}</span>
                <h3>{{ path.name }}</h3>
                <p v-if="path.description">{{ path.description }}</p>
                <dl>
                  <div v-if="path.kuota">
                    <dt>Kuota</dt>
                    <dd>{{ path.kuota }}</dd>
                  </div>
                  <div v-if="path.persen">
                    <dt>Proporsi</dt>
                    <dd>{{ path.persen }}</dd>
                  </div>
                </dl>
                <ul v-if="path.syarat?.length">
                  <li v-for="requirement in path.syarat" :key="requirement.id">
                    {{ requirement.description }}
                  </li>
                </ul>
                <button
                  v-if="registrationOpen"
                  type="button"
                  class="default-button default-button--secondary"
                  @click="openRegistration(path)"
                >
                  Daftar jalur ini
                </button>
                <span v-else class="path-card__closed">{{ statusCopy }}</span>
              </article>
            </div>
          </div>
        </section>

        <section
          v-if="formOpen"
          id="ppdb-registration"
          class="default-section registration-section"
          aria-labelledby="registration-title"
        >
          <div class="default-shell">
            <div class="registration-panel">
              <div class="registration-panel__intro">
                <p class="default-kicker">Formulir pendaftaran</p>
                <h2 id="registration-title">
                  {{ selectedPath ? `Jalur ${selectedPath.name}` : 'Pendaftaran umum' }}
                </h2>
                <p>
                  Data dikirim langsung ke layanan PPDB sekolah. Jangan mengirim data percobaan ke
                  periode aktif.
                </p>
                <button type="button" class="default-link-arrow" @click="closeRegistration">
                  Tutup formulir
                </button>
              </div>

              <div v-if="submitSuccess" class="registration-success" role="status">
                <span aria-hidden="true">✓</span>
                <h3>Pendaftaran berhasil dikirim</h3>
                <p>Simpan nomor NEM yang digunakan untuk memeriksa status secara berkala.</p>
                <button type="button" class="default-button" @click="closeRegistration">
                  Selesai
                </button>
              </div>

              <form v-else class="registration-form" @submit.prevent="submitRegistration">
                <div v-if="submitError" class="default-alert default-alert--error" role="alert">
                  {{ submitError }}
                </div>
                <div class="default-form-grid">
                  <label class="default-label default-field-wide">
                    Nama lengkap
                    <input
                      id="ppdb-name"
                      ref="registrationNameInput"
                      v-model="form.name"
                      class="default-input"
                      autocomplete="name"
                      required
                    />
                  </label>
                  <label class="default-label">
                    NEM
                    <input v-model="form.nem" class="default-input" autocomplete="off" required />
                  </label>
                  <label class="default-label">
                    Nomor HP / WhatsApp
                    <input
                      v-model="form.phone"
                      class="default-input"
                      type="tel"
                      autocomplete="tel"
                      required
                    />
                  </label>
                  <label class="default-label default-field-wide">
                    Asal sekolah
                    <input
                      v-model="form.asal_sekolah"
                      class="default-input"
                      autocomplete="organization"
                      required
                    />
                  </label>
                  <label class="default-label default-field-wide">
                    Alamat
                    <textarea
                      v-model="form.address"
                      class="default-textarea"
                      autocomplete="street-address"
                    ></textarea>
                  </label>
                </div>

                <div class="file-field">
                  <label for="ppdb-files">Berkas persyaratan (opsional)</label>
                  <input
                    id="ppdb-files"
                    ref="fileInput"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    multiple
                    :aria-invalid="Boolean(fileError)"
                    aria-describedby="ppdb-file-help ppdb-file-error"
                    @change="handleFiles"
                  />
                  <p id="ppdb-file-help">
                    Maksimal 10 berkas; setiap berkas PDF/JPG/JPEG/PNG maksimal 2 MiB.
                  </p>
                  <p v-if="fileError" id="ppdb-file-error" class="field-error" role="alert">
                    {{ fileError }}
                  </p>
                  <p v-else-if="selectedFiles.length" class="file-selected">
                    {{ selectedFiles.length }} berkas siap dikirim.
                  </p>
                </div>

                <button type="submit" class="default-button" :disabled="isSubmitting">
                  {{ isSubmitting ? 'Mengirim pendaftaran...' : 'Kirim pendaftaran' }}
                </button>
              </form>
            </div>
          </div>
        </section>

        <section class="default-section default-section--surface">
          <div class="default-shell ppdb-information-grid">
            <section aria-labelledby="requirements-title">
              <p class="default-kicker">Dokumen</p>
              <h2 id="requirements-title">Persyaratan umum.</h2>
              <ul v-if="generalRequirements.length" class="numbered-list">
                <li v-for="(item, index) in generalRequirements" :key="`${item}-${index}`">
                  <span>{{ String(index + 1).padStart(2, '0') }}</span>
                  <p>{{ item }}</p>
                </li>
              </ul>
              <p v-else class="quiet-copy">Persyaratan umum belum dicantumkan pada periode ini.</p>
              <a
                v-if="pdfUrl"
                :href="pdfUrl"
                class="default-button default-button--secondary"
                target="_blank"
                rel="noopener noreferrer"
              >
                Buka PDF persyaratan
              </a>
            </section>

            <section aria-labelledby="stages-title">
              <p class="default-kicker">Alur</p>
              <h2 id="stages-title">Tahapan pendaftaran.</h2>
              <ol v-if="stages.length" class="stage-list">
                <li v-for="stage in stages" :key="stage.id">
                  <span>{{ String(stage.num).padStart(2, '0') }}</span>
                  <div>
                    <div class="default-meta">
                      <span>{{ stageStatusLabel(stage.status) }}</span>
                    </div>
                    <h3>{{ stage.title }}</h3>
                    <p>{{ stage.description }}</p>
                  </div>
                </li>
              </ol>
              <p v-else class="quiet-copy">Alur pendaftaran belum dicantumkan.</p>
            </section>
          </div>
        </section>

        <section v-if="scheduledPaths.length" class="default-section">
          <div class="default-shell">
            <div class="default-section-heading">
              <div>
                <p class="default-kicker">Jadwal</p>
                <h2>Kalender pelaksanaan.</h2>
              </div>
              <p v-if="ppdb.jadwal_note">{{ ppdb.jadwal_note }}</p>
            </div>
            <div class="schedule-grid">
              <section v-for="path in scheduledPaths" :key="path.id">
                <h3>{{ path.name }}</h3>
                <dl>
                  <div v-for="item in path.schedule" :key="item.id">
                    <dt>{{ item.kegiatan }}</dt>
                    <dd>{{ item.tgl }}</dd>
                  </div>
                </dl>
              </section>
            </div>
          </div>
        </section>

        <section class="status-check-section" aria-labelledby="status-check-title">
          <div class="default-shell status-check-grid">
            <div>
              <p class="default-kicker">Pantau proses</p>
              <h2 id="status-check-title">Cek status pendaftaran.</h2>
              <p>
                Masukkan NEM yang digunakan saat mendaftar. Sistem akan membaca status dari server
                sekolah.
              </p>
            </div>
            <div class="status-check-card">
              <form v-if="!checkResult" @submit.prevent="checkStatus">
                <label class="default-label">
                  NEM pendaftar
                  <input v-model="checkNem" class="default-input" autocomplete="off" required />
                </label>
                <div v-if="checkError" class="default-alert default-alert--error" role="alert">
                  {{ checkError }}
                </div>
                <button type="submit" class="default-button" :disabled="isChecking">
                  {{ isChecking ? 'Memeriksa...' : 'Periksa status' }}
                </button>
              </form>
              <div v-else class="status-result" role="status">
                <span>Status</span>
                <h3>{{ statusLabel(checkResult.status_lulus) }}</h3>
                <p>{{ checkResult.name }}</p>
                <p>Jalur {{ checkResult.jalur || 'Umum' }}</p>
                <button
                  type="button"
                  class="default-button default-button--secondary"
                  @click="resetStatusCheck"
                >
                  Periksa NEM lain
                </button>
              </div>
            </div>
          </div>
        </section>

        <section v-if="faq.length" class="default-section">
          <div class="default-shell faq-layout">
            <div>
              <p class="default-kicker">Pertanyaan umum</p>
              <h2>Hal yang sering ditanyakan.</h2>
            </div>
            <div class="faq-list">
              <details v-for="item in faq" :key="item.id" :open="item.is_open">
                <summary>{{ item.question }}</summary>
                <p>{{ item.answer }}</p>
              </details>
            </div>
          </div>
        </section>

        <section class="ppdb-help">
          <div class="default-shell ppdb-help__grid">
            <div>
              <p class="default-kicker">Bantuan</p>
              <h2>Masih memerlukan penjelasan?</h2>
            </div>
            <div class="ppdb-help__links">
              <a
                v-if="ppdb.whatsapp"
                :href="whatsappHref(ppdb.whatsapp)"
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp PPDB
              </a>
              <a v-if="contact.phone" :href="contactHrefPhone(contact.phone)">{{
                contact.phone
              }}</a>
              <router-link to="/kontak" class="default-button">Halaman kontak</router-link>
            </div>
          </div>
        </section>
      </template>
    </template>

    <ThemeFooter :sekolah="sekolah" :ppdb-active="ppdbActive" />
  </div>
</template>

<style scoped>
.ppdb-overview__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(320px, 0.95fr);
  gap: clamp(34px, 7vw, 88px);
  align-items: center;
}

.ppdb-overview h2 {
  margin: 0;
  font-size: clamp(2.4rem, 6vw, 5.4rem);
  line-height: 0.98;
}

.ppdb-overview__grid > div > p:not(.default-kicker) {
  max-width: 620px;
  margin: 18px 0 24px;
  color: var(--default-muted);
  line-height: 1.75;
}

.ppdb-facts {
  display: grid;
  margin: 0;
  border-top: 4px solid var(--default-primary);
}

.ppdb-facts div {
  display: grid;
  grid-template-columns: 150px minmax(0, 1fr);
  gap: 20px;
  padding: 16px 0;
  border-bottom: 1px solid var(--default-line);
}

.ppdb-facts dt {
  color: var(--default-muted);
  font-size: 0.72rem;
}

.ppdb-facts dd {
  margin: 0;
  color: var(--default-primary);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.2rem;
}

.ppdb-closed-label,
.path-card__closed {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  padding: 10px 15px;
  border: 1px solid var(--default-line);
  border-radius: var(--default-radius);
  background: var(--default-surface);
  color: var(--default-muted);
  font-size: 0.8rem;
  font-weight: 700;
}

.ppdb-paths {
  background: var(--default-surface);
}

.path-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.path-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  padding: 24px;
  border: 1px solid var(--default-line);
  border-top: 4px solid var(--default-accent);
}

.path-card > span:first-child {
  color: var(--default-accent);
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.path-card h3 {
  margin: 12px 0 8px;
  font-size: 1.8rem;
  line-height: 1.05;
}

.path-card > p {
  margin: 0 0 18px;
  color: var(--default-muted);
  font-size: 0.84rem;
  line-height: 1.65;
}

.path-card dl {
  display: flex;
  gap: 20px;
  margin: 0 0 18px;
}

.path-card dl div {
  display: grid;
  gap: 3px;
}

.path-card dt {
  color: var(--default-muted);
  font-size: 0.66rem;
}

.path-card dd {
  margin: 0;
  color: var(--default-primary);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.3rem;
}

.path-card ul {
  display: grid;
  gap: 8px;
  margin: 0 0 22px;
  padding: 0;
  color: var(--default-muted);
  font-size: 0.78rem;
  line-height: 1.5;
  list-style: none;
}

.path-card li::before {
  content: '—';
  margin-right: 7px;
  color: var(--default-accent);
}

.path-card > .default-button,
.path-card__closed {
  margin-top: auto;
}

.registration-section {
  border-block: 1px solid var(--default-line);
  background: var(--default-accent-soft);
}

.registration-panel {
  display: grid;
  grid-template-columns: minmax(260px, 0.35fr) minmax(0, 0.65fr);
  overflow: hidden;
  border: 1px solid var(--default-line);
  background: var(--default-surface);
}

.registration-panel__intro {
  padding: 30px;
  background: var(--default-primary);
  color: rgba(255, 255, 255, 0.74);
}

.registration-panel__intro h2 {
  margin: 0 0 14px;
  color: #fff;
  font-size: clamp(2rem, 4vw, 3.3rem);
  line-height: 1;
}

.registration-panel__intro p:not(.default-kicker) {
  line-height: 1.7;
}

.registration-panel__intro .default-kicker,
.registration-panel__intro .default-link-arrow {
  color: #f0bca4;
}

.registration-form,
.registration-success {
  padding: clamp(24px, 5vw, 48px);
}

.registration-form {
  display: grid;
  gap: 20px;
}

.file-field {
  display: grid;
  gap: 7px;
  padding: 16px;
  border: 1px dashed var(--default-line);
  background: var(--default-canvas);
}

.file-field > label {
  color: var(--default-primary);
  font-size: 0.8rem;
  font-weight: 800;
}

.file-field p {
  margin: 0;
  color: var(--default-muted);
  font-size: 0.74rem;
  line-height: 1.5;
}

.field-error {
  color: var(--default-danger) !important;
}

.file-selected {
  color: var(--default-primary) !important;
  font-weight: 700;
}

.registration-success {
  display: grid;
  place-items: center;
  align-content: center;
  gap: 12px;
  text-align: center;
}

.registration-success > span {
  display: grid;
  width: 58px;
  height: 58px;
  place-items: center;
  border-radius: 50%;
  background: var(--default-primary-soft);
  color: var(--default-primary);
  font-size: 1.6rem;
}

.registration-success h3 {
  margin: 0;
  font-size: 2rem;
}

.registration-success p {
  max-width: 440px;
  margin: 0;
  color: var(--default-muted);
  line-height: 1.7;
}

.ppdb-information-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(34px, 7vw, 90px);
}

.ppdb-information-grid h2 {
  margin: 0 0 24px;
  font-size: clamp(2rem, 4vw, 3.4rem);
}

.numbered-list,
.stage-list {
  display: grid;
  margin: 0 0 22px;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--default-line);
}

.numbered-list li,
.stage-list li {
  display: grid;
  gap: 14px;
  padding: 16px 0;
  border-bottom: 1px solid var(--default-line);
}

.numbered-list li {
  grid-template-columns: 32px minmax(0, 1fr);
}

.stage-list li {
  grid-template-columns: 42px minmax(0, 1fr);
}

.numbered-list li > span,
.stage-list li > span {
  color: var(--default-accent);
  font-family: Georgia, 'Times New Roman', serif;
}

.numbered-list p,
.stage-list p {
  margin: 0;
  color: var(--default-muted);
  line-height: 1.65;
}

.stage-list h3 {
  margin: 8px 0 6px;
  font-size: 1.3rem;
}

.schedule-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.schedule-grid section {
  border: 1px solid var(--default-line);
  background: var(--default-surface);
}

.schedule-grid h3 {
  margin: 0;
  padding: 16px;
  background: var(--default-primary);
  color: #fff;
  font-family: 'Satoshi', sans-serif;
  font-size: 0.9rem;
}

.schedule-grid dl {
  margin: 0;
}

.schedule-grid dl div {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 13px 16px;
  border-bottom: 1px solid var(--default-line);
}

.schedule-grid dt {
  color: var(--default-text);
  font-size: 0.8rem;
}

.schedule-grid dd {
  margin: 0;
  color: var(--default-accent);
  font-size: 0.76rem;
  font-weight: 800;
  text-align: right;
}

.status-check-section {
  padding: 60px 0;
  background: var(--default-primary);
  color: rgba(255, 255, 255, 0.72);
}

.status-check-grid {
  display: grid;
  grid-template-columns: 0.9fr 1.1fr;
  gap: clamp(32px, 7vw, 86px);
  align-items: center;
}

.status-check-section h2 {
  color: #fff;
}

.status-check-section .default-kicker {
  color: #f0bca4;
}

.status-check-section h2 {
  margin: 0 0 14px;
  font-size: clamp(2.3rem, 5vw, 4.5rem);
  line-height: 1;
}

.status-check-grid > div > p:last-child {
  max-width: 540px;
  margin: 0;
  line-height: 1.7;
}

.status-check-card {
  padding: 28px;
  background: var(--default-surface);
  color: var(--default-text);
}

.status-check-card form {
  display: grid;
  gap: 14px;
}

.status-result {
  display: grid;
  gap: 8px;
}

.status-result > span {
  color: var(--default-accent);
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.status-result h3 {
  margin: 0;
  font-size: 2.3rem;
}

.status-result p {
  margin: 0;
  color: var(--default-muted);
}

.status-result .default-button {
  justify-self: start;
  margin-top: 10px;
}

.faq-layout {
  display: grid;
  grid-template-columns: 0.75fr 1.25fr;
  gap: clamp(32px, 7vw, 86px);
}

.faq-layout h2 {
  margin: 0;
  font-size: clamp(2.2rem, 5vw, 4.2rem);
  line-height: 1;
}

.faq-list {
  border-top: 1px solid var(--default-line);
}

.faq-list details {
  border-bottom: 1px solid var(--default-line);
}

.faq-list summary {
  padding: 18px 0;
  color: var(--default-primary);
  font-weight: 800;
  cursor: pointer;
}

.faq-list details p {
  margin: 0;
  padding: 0 0 18px;
  color: var(--default-muted);
  line-height: 1.7;
}

.ppdb-help {
  padding: 52px 0;
  border-top: 1px solid var(--default-line);
  background: var(--default-accent-soft);
}

.ppdb-help__grid {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 40px;
  align-items: center;
}

.ppdb-help h2 {
  margin: 0;
  font-size: clamp(2rem, 4vw, 3.7rem);
}

.ppdb-help__links {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.ppdb-help__links > a:not(.default-button) {
  padding: 9px 12px;
  border: 1px solid #cfafa0;
  border-radius: var(--default-radius);
  color: var(--default-primary);
  font-size: 0.8rem;
  font-weight: 700;
  text-decoration: none;
}

.quiet-copy {
  margin: 0 0 20px;
  color: var(--default-muted);
  line-height: 1.7;
}

@media (max-width: 960px) {
  .path-grid,
  .schedule-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .registration-panel,
  .ppdb-information-grid,
  .faq-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .ppdb-overview__grid,
  .status-check-grid,
  .ppdb-help__grid {
    grid-template-columns: 1fr;
  }

  .path-grid,
  .schedule-grid {
    grid-template-columns: 1fr;
  }

  .ppdb-facts div {
    grid-template-columns: 120px minmax(0, 1fr);
  }
}

@media (max-width: 480px) {
  .ppdb-facts div {
    grid-template-columns: 1fr;
    gap: 5px;
  }

  .registration-panel__intro,
  .registration-form,
  .registration-success,
  .status-check-card {
    padding: 20px;
  }
}
</style>
