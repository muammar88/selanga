<script setup lang="ts">
import { computed, ref } from 'vue';
import { PengumumanService } from '@/service/public/pengumuman';
import { useSekolahStore } from '@/stores/sekolahStore';
import PageHero from './components/PageHero.vue';
import ThemeFooter from './components/ThemeFooter.vue';
import ThemeHeader from './components/ThemeHeader.vue';
import ThemeState from './components/ThemeState.vue';
import { apiErrorMessage, formatDate, plainText } from './themeData';
import { useDefaultLandingData } from './useDefaultLandingData';

const sekolahStore = useSekolahStore();
const {
  data: landing,
  isLoading: isLandingLoading,
  error: landingError,
  load: loadLanding,
} = useDefaultLandingData();
const announcements = ref<any[]>([]);
const total = ref(0);
const currentPage = ref(1);
const totalPage = ref(1);
const search = ref('');
const activeSearch = ref('');
const isLoading = ref(true);
const error = ref('');
let requestId = 0;

const sekolah = computed(() => landing.value?.sekolah);
const ppdbActive = computed(() => Boolean(landing.value?.ppdb?.active));
const pageNumbers = computed(() => {
  const start = Math.max(1, Math.min(currentPage.value - 2, totalPage.value - 4));
  const end = Math.min(totalPage.value, start + 4);
  return Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index);
});

function detailHref(item: any) {
  return `/pengumuman/${encodeURIComponent(String(item.slug || item.id))}`;
}

async function loadAnnouncements() {
  const id = ++requestId;
  isLoading.value = true;
  error.value = '';
  try {
    const response = await PengumumanService.getList(sekolahStore.uuid, {
      page: currentPage.value,
      limit: 10,
      search: activeSearch.value || undefined,
    });
    if (id !== requestId) return;
    const payload = response?.data ?? {};
    announcements.value = Array.isArray(payload.list) ? payload.list : [];
    total.value = Number(payload.totalData ?? announcements.value.length);
    totalPage.value = Math.max(1, Number(payload.totalPage ?? 1));
  } catch (requestError) {
    if (id !== requestId) return;
    announcements.value = [];
    error.value = apiErrorMessage(requestError, 'Pengumuman sekolah belum dapat dimuat.');
  } finally {
    if (id === requestId) isLoading.value = false;
  }
}

function submitSearch() {
  activeSearch.value = search.value.trim();
  currentPage.value = 1;
  loadAnnouncements();
}

function changePage(page: number) {
  if (page < 1 || page > totalPage.value) return;
  currentPage.value = page;
  loadAnnouncements();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

void loadAnnouncements();
</script>

<template>
  <div class="default-theme">
    <ThemeHeader :sekolah="sekolah" :ppdb-active="ppdbActive" />

    <main v-if="isLandingLoading" class="default-page">
      <div class="default-shell"><ThemeState title="Memuat pengumuman" loading /></div>
    </main>
    <main v-else-if="landingError || !landing" class="default-page">
      <div class="default-shell">
        <ThemeState
          title="Pengumuman belum dapat dimuat"
          :message="landingError"
          @retry="loadLanding"
          retryable
        />
      </div>
    </main>
    <template v-else>
      <PageHero
        eyebrow="Informasi resmi"
        title="Papan pengumuman sekolah."
        section="Pengumuman"
        description="Informasi resmi yang masih berlaku dan dipublikasikan oleh sekolah."
      >
        <template #actions>
          <router-link to="/berita" class="default-button default-button--secondary">
            Lihat berita sekolah
          </router-link>
        </template>
      </PageHero>

      <section class="default-page">
        <div class="default-shell">
          <form class="announcement-toolbar" role="search" @submit.prevent="submitSearch">
            <label class="default-label">
              Cari pengumuman
              <input
                v-model="search"
                class="default-input"
                type="search"
                placeholder="Masukkan kata kunci"
              />
            </label>
            <button type="submit" class="default-button">Cari</button>
          </form>

          <div class="announcement-summary">
            <span
              ><strong>{{ total }}</strong> pengumuman</span
            >
            <span v-if="activeSearch">Pencarian “{{ activeSearch }}”</span>
          </div>

          <ThemeState v-if="isLoading" title="Memuat pengumuman" loading />
          <ThemeState
            v-else-if="error"
            title="Pengumuman belum dapat dimuat"
            :message="error"
            @retry="loadAnnouncements"
            retryable
          />
          <ThemeState
            v-else-if="!announcements.length"
            title="Tidak ada pengumuman"
            message="Belum ada pengumuman aktif yang sesuai dengan pencarian."
          />

          <div v-else class="announcement-list">
            <router-link
              v-for="(item, index) in announcements"
              :key="item.id"
              :to="detailHref(item)"
              class="announcement-row"
            >
              <div class="announcement-row__date">
                <strong>{{
                  new Date(item.created_at).getDate().toString().padStart(2, '0')
                }}</strong>
                <span>{{
                  formatDate(item.created_at, 'short').split(' ').slice(1).join(' ')
                }}</span>
              </div>
              <div class="announcement-row__copy">
                <div class="default-meta">
                  <span class="default-pill"
                    >Pengumuman {{ String(index + 1).padStart(2, '0') }}</span
                  >
                  <span v-if="item.date_label">{{ item.date_label }}</span>
                </div>
                <h2>{{ item.title }}</h2>
                <p>{{ plainText(item.content).slice(0, 220) }}</p>
              </div>
              <span class="announcement-row__arrow" aria-hidden="true">→</span>
            </router-link>
          </div>

          <nav v-if="totalPage > 1" class="default-pagination" aria-label="Paginasi pengumuman">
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
      </section>
    </template>

    <ThemeFooter :sekolah="sekolah" :ppdb-active="ppdbActive" />
  </div>
</template>

<style scoped>
.announcement-toolbar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 12px;
  max-width: 680px;
}

.announcement-summary {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin: 26px 0 0;
  padding: 12px 0;
  border-block: 1px solid var(--default-line);
  color: var(--default-muted);
  font-size: 0.72rem;
}

.announcement-summary strong {
  color: var(--default-primary);
}

.announcement-list {
  display: grid;
}

.announcement-row {
  display: grid;
  grid-template-columns: 94px minmax(0, 1fr) auto;
  gap: 24px;
  align-items: center;
  padding: 24px 0;
  border-bottom: 1px solid var(--default-line);
  color: var(--default-text);
  text-decoration: none;
}

.announcement-row:hover h2 {
  color: var(--default-accent);
}

.announcement-row__date {
  display: grid;
  justify-items: center;
  padding-right: 24px;
  border-right: 1px solid var(--default-line);
  color: var(--default-accent);
}

.announcement-row__date strong {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 2.3rem;
  line-height: 1;
}

.announcement-row__date span {
  font-size: 0.66rem;
  font-weight: 800;
  text-transform: uppercase;
}

.announcement-row h2 {
  margin: 10px 0 7px;
  font-size: clamp(1.6rem, 3vw, 2.6rem);
  line-height: 1.04;
}

.announcement-row p {
  margin: 0;
  color: var(--default-muted);
  font-size: 0.83rem;
  line-height: 1.65;
}

.announcement-row__arrow {
  color: var(--default-accent);
  font-size: 1.4rem;
}

@media (max-width: 600px) {
  .announcement-toolbar {
    grid-template-columns: 1fr;
  }

  .announcement-row {
    grid-template-columns: 62px minmax(0, 1fr);
    gap: 16px;
  }

  .announcement-row__date {
    padding-right: 14px;
  }

  .announcement-row__arrow {
    display: none;
  }
}
</style>
