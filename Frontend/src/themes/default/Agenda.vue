<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { AgendaService } from '@/service/public/agenda';
import { useSekolahStore } from '@/stores/sekolahStore';
import { getAgendaStatus, type AgendaStatus } from './agendaTimeline';
import PageHero from './components/PageHero.vue';
import ThemeFooter from './components/ThemeFooter.vue';
import ThemeHeader from './components/ThemeHeader.vue';
import ThemeState from './components/ThemeState.vue';
import { apiErrorMessage, formatDate } from './themeData';
import { useDefaultLandingData } from './useDefaultLandingData';

type AgendaFilter = 'semua' | 'mendatang' | 'berlangsung' | 'selesai';

const sekolahStore = useSekolahStore();
const {
  data: landing,
  isLoading: isLandingLoading,
  error: landingError,
  load: loadLanding,
} = useDefaultLandingData();
const agenda = ref<any[]>([]);
const total = ref(0);
const currentPage = ref(1);
const totalPage = ref(1);
const search = ref('');
const activeSearch = ref('');
const activeFilter = ref<AgendaFilter>('semua');
const isLoading = ref(true);
const error = ref('');
const counts = ref({ semua: 0, mendatang: 0, berlangsung: 0, selesai: 0 });
const filters: AgendaFilter[] = ['semua', 'mendatang', 'berlangsung', 'selesai'];
const statusNow = ref(new Date());
let requestId = 0;
let statusTimer: number | null = null;

const sekolah = computed(() => landing.value?.sekolah);
const ppdbActive = computed(() => Boolean(landing.value?.ppdb?.active));
const pageNumbers = computed(() => {
  const start = Math.max(1, Math.min(currentPage.value - 2, totalPage.value - 4));
  const end = Math.min(totalPage.value, start + 4);
  return Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index);
});

function statusOf(item: any): AgendaStatus {
  return getAgendaStatus(item, statusNow.value);
}

function statusLabel(item: any) {
  return {
    mendatang: 'Akan datang',
    berlangsung: 'Berlangsung',
    selesai: 'Selesai',
  }[statusOf(item)];
}

function timeLabel(item: any) {
  if (item.is_all_day) return 'Sepanjang hari';
  const start = new Date(item.start_date);
  const end = item.end_date ? new Date(item.end_date) : null;
  const formatter = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return end ? `${formatter.format(start)}–${formatter.format(end)}` : formatter.format(start);
}

async function loadAgenda() {
  const id = ++requestId;
  isLoading.value = true;
  error.value = '';
  try {
    const response = await AgendaService.getList(sekolahStore.uuid, {
      page: currentPage.value,
      limit: 8,
      search: activeSearch.value || undefined,
      filter: activeFilter.value === 'semua' ? undefined : activeFilter.value,
    });
    if (id !== requestId) return;
    const payload = response?.data ?? {};
    agenda.value = Array.isArray(payload.list) ? payload.list : [];
    total.value = Number(payload.total ?? 0);
    totalPage.value = Math.max(1, Number(payload.totalPage ?? 1));
    counts.value = {
      semua: Number(payload.countByStatus?.semua ?? 0),
      mendatang: Number(payload.countByStatus?.mendatang ?? 0),
      berlangsung: Number(payload.countByStatus?.berlangsung ?? 0),
      selesai: Number(payload.countByStatus?.selesai ?? 0),
    };
  } catch (requestError) {
    if (id !== requestId) return;
    agenda.value = [];
    error.value = apiErrorMessage(requestError, 'Agenda sekolah belum dapat dimuat.');
  } finally {
    if (id === requestId) isLoading.value = false;
  }
}

function applySearch() {
  activeSearch.value = search.value.trim();
  currentPage.value = 1;
  loadAgenda();
}

function selectFilter(filter: AgendaFilter) {
  activeFilter.value = filter;
  currentPage.value = 1;
  loadAgenda();
}

function changePage(page: number) {
  if (page < 1 || page > totalPage.value) return;
  currentPage.value = page;
  loadAgenda();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetFilters() {
  search.value = '';
  activeSearch.value = '';
  activeFilter.value = 'semua';
  currentPage.value = 1;
  loadAgenda();
}

onMounted(() => {
  loadAgenda();
  statusTimer = window.setInterval(() => {
    statusNow.value = new Date();
  }, 30_000);
});

onUnmounted(() => {
  if (statusTimer !== null) window.clearInterval(statusTimer);
});
</script>

<template>
  <div class="default-theme">
    <ThemeHeader :sekolah="sekolah" :ppdb-active="ppdbActive" />

    <main v-if="isLandingLoading" class="default-page">
      <div class="default-shell"><ThemeState title="Memuat agenda sekolah" loading /></div>
    </main>
    <main v-else-if="landingError || !landing" class="default-page">
      <div class="default-shell">
        <ThemeState
          title="Agenda belum dapat dimuat"
          :message="landingError"
          @retry="loadLanding"
          retryable
        />
      </div>
    </main>
    <template v-else>
      <PageHero
        eyebrow="Kalender sekolah"
        title="Agenda yang akan datang."
        section="Agenda"
        description="Jadwal kegiatan sekolah dalam urutan kronologis, lengkap dengan status dan waktu pelaksanaan."
      />

      <section class="default-page">
        <div class="default-shell">
          <form class="agenda-toolbar" role="search" @submit.prevent="applySearch">
            <label class="default-label">
              Cari agenda
              <input
                v-model="search"
                class="default-input"
                type="search"
                placeholder="Nama atau keterangan kegiatan"
              />
            </label>
            <button type="submit" class="default-button">Cari</button>
          </form>

          <div class="default-filter-row agenda-filters" aria-label="Filter status agenda">
            <button
              v-for="filter in filters"
              :key="filter"
              type="button"
              :aria-pressed="activeFilter === filter"
              @click="selectFilter(filter)"
            >
              {{
                filter === 'semua'
                  ? 'Semua'
                  : filter === 'mendatang'
                    ? 'Akan datang'
                    : filter === 'berlangsung'
                      ? 'Berlangsung'
                      : 'Selesai'
              }}
              <span>{{ counts[filter] }}</span>
            </button>
          </div>

          <div class="agenda-feed">
            <div class="agenda-feed__summary">
              <span>{{ total }} agenda</span>
              <span v-if="activeSearch">Pencarian “{{ activeSearch }}”</span>
            </div>

            <ThemeState v-if="isLoading" title="Memuat agenda" loading />
            <ThemeState
              v-else-if="error"
              title="Agenda belum dapat dimuat"
              :message="error"
              @retry="loadAgenda"
              retryable
            />
            <ThemeState
              v-else-if="!agenda.length"
              title="Agenda tidak ditemukan"
              message="Belum ada agenda yang sesuai dengan pencarian atau filter yang dipilih."
            >
              <button
                v-if="activeSearch || activeFilter !== 'semua'"
                type="button"
                class="default-button"
                @click="resetFilters"
              >
                Reset filter
              </button>
            </ThemeState>

            <ol v-else class="agenda-feed__list">
              <li v-for="item in agenda" :key="item.id">
                <time :datetime="item.start_date">
                  <span>{{
                    formatDate(item.start_date, 'short').split(' ').slice(1).join(' ')
                  }}</span>
                  <strong>{{
                    new Date(item.start_date).getDate().toString().padStart(2, '0')
                  }}</strong>
                </time>
                <article>
                  <div class="default-meta">
                    <span
                      class="default-pill"
                      :class="{ 'default-pill--accent': statusOf(item) === 'berlangsung' }"
                    >
                      {{ statusLabel(item) }}
                    </span>
                    <span>{{ timeLabel(item) }}</span>
                    <span v-if="item.end_date"> hingga {{ formatDate(item.end_date) }} </span>
                  </div>
                  <h2>{{ item.title }}</h2>
                  <p v-if="item.description">{{ item.description }}</p>
                </article>
              </li>
            </ol>

            <nav v-if="totalPage > 1" class="default-pagination" aria-label="Paginasi agenda">
              <button
                type="button"
                :disabled="currentPage === 1"
                aria-label="Halaman sebelumnya"
                @click="changePage(currentPage - 1)"
              >
                ←
              </button>
              <button
                v-for="page in pageNumbers"
                :key="page"
                type="button"
                :aria-current="currentPage === page ? 'page' : undefined"
                @click="changePage(page)"
              >
                {{ page }}
              </button>
              <button
                type="button"
                :disabled="currentPage === totalPage"
                aria-label="Halaman berikutnya"
                @click="changePage(currentPage + 1)"
              >
                →
              </button>
            </nav>
          </div>
        </div>
      </section>
    </template>

    <ThemeFooter :sekolah="sekolah" :ppdb-active="ppdbActive" />
  </div>
</template>

<style scoped>
.agenda-toolbar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 12px;
  max-width: 680px;
}

.agenda-filters {
  margin: 22px 0 34px;
}

.agenda-filters button span {
  margin-left: 5px;
  opacity: 0.65;
}

.agenda-feed__summary {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 0;
  border-block: 1px solid var(--default-line);
  color: var(--default-muted);
  font-size: 0.72rem;
}

.agenda-feed__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.agenda-feed__list li {
  display: grid;
  grid-template-columns: 102px minmax(0, 1fr);
  border-bottom: 1px solid var(--default-line);
  background: var(--default-surface);
}

.agenda-feed__list time {
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 2px;
  padding: 22px 10px;
  border-right: 1px solid var(--default-line);
  color: var(--default-accent);
}

.agenda-feed__list time span {
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.agenda-feed__list time strong {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 2.25rem;
  line-height: 1;
}

.agenda-feed__list article {
  min-width: 0;
  padding: 24px clamp(20px, 4vw, 40px);
}

.agenda-feed__list h2 {
  margin: 10px 0 8px;
  overflow-wrap: anywhere;
  font-size: clamp(1.5rem, 3vw, 2.35rem);
  line-height: 1.05;
}

.agenda-feed__list p {
  margin: 0;
  color: var(--default-muted);
  line-height: 1.7;
  white-space: pre-line;
}

@media (max-width: 560px) {
  .agenda-toolbar {
    grid-template-columns: 1fr;
  }

  .agenda-feed__list li {
    grid-template-columns: 70px minmax(0, 1fr);
  }

  .agenda-feed__list time strong {
    font-size: 1.8rem;
  }

  .agenda-feed__summary {
    flex-direction: column;
    gap: 4px;
  }
}
</style>
