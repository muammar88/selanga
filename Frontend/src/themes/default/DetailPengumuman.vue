<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { PengumumanService } from '@/service/public/pengumuman';
import { useSekolahStore } from '@/stores/sekolahStore';
import ThemeFooter from './components/ThemeFooter.vue';
import ThemeHeader from './components/ThemeHeader.vue';
import ThemeState from './components/ThemeState.vue';
import { apiErrorMessage, formatDate } from './themeData';
import { useDefaultLandingData } from './useDefaultLandingData';

const route = useRoute();
const sekolahStore = useSekolahStore();
const {
  data: landing,
  isLoading: isLandingLoading,
  error: landingError,
  load: loadLanding,
} = useDefaultLandingData();
const announcement = ref<any | null>(null);
const isLoading = ref(true);
const error = ref('');
const notFound = ref(false);
let requestId = 0;

const sekolah = computed(() => landing.value?.sekolah);
const ppdbActive = computed(() => Boolean(landing.value?.ppdb?.active));
const identifier = computed(() =>
  typeof route.params.slug === 'string' ? route.params.slug.trim() : '',
);

async function loadAnnouncement() {
  const id = ++requestId;
  isLoading.value = true;
  error.value = '';
  notFound.value = false;
  try {
    const response = await PengumumanService.getDetail(sekolahStore.uuid, identifier.value);
    if (id !== requestId) return;
    announcement.value = response?.data ?? null;
    if (!announcement.value) notFound.value = true;
  } catch (requestError) {
    if (id !== requestId) return;
    announcement.value = null;
    const status = (requestError as { response?: { status?: number } })?.response?.status;
    notFound.value = status === 404;
    error.value = notFound.value
      ? ''
      : apiErrorMessage(requestError, 'Detail pengumuman belum dapat dimuat.');
  } finally {
    if (id === requestId) isLoading.value = false;
  }
}

watch(identifier, loadAnnouncement, { immediate: true });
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
    <main v-else-if="isLoading" class="default-page">
      <div class="default-shell"><ThemeState title="Memuat pengumuman" loading /></div>
    </main>
    <main v-else-if="error" class="default-page">
      <div class="default-shell">
        <ThemeState
          title="Pengumuman belum dapat dimuat"
          :message="error"
          @retry="loadAnnouncement"
          retryable
        />
      </div>
    </main>
    <main v-else-if="notFound || !announcement" class="default-page">
      <div class="default-shell">
        <ThemeState
          title="Pengumuman tidak ditemukan"
          message="Alamat pengumuman tidak valid atau pengumuman sudah tidak dipublikasikan."
        >
          <router-link to="/pengumuman" class="default-button">Kembali ke daftar</router-link>
        </ThemeState>
      </div>
    </main>
    <article v-else class="announcement-article">
      <header>
        <div class="default-shell">
          <nav class="default-breadcrumb" aria-label="Breadcrumb">
            <router-link to="/">Beranda</router-link>
            <span aria-hidden="true">/</span>
            <router-link to="/pengumuman">Pengumuman</router-link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{{ announcement.title }}</span>
          </nav>
          <p class="default-kicker">Pengumuman resmi</p>
          <h1>{{ announcement.title }}</h1>
          <div class="default-meta">
            <span>{{ announcement.date_label || formatDate(announcement.created_at) }}</span>
            <span v-if="announcement.expiry_at">
              Berlaku hingga {{ formatDate(announcement.expiry_at) }}
            </span>
          </div>
        </div>
      </header>

      <div class="default-shell announcement-content">
        <aside>
          <p class="default-kicker">Catatan</p>
          <p>
            Informasi ini diterbitkan oleh pengelola sekolah. Periksa kembali kanal resmi sekolah
            bila terdapat perubahan jadwal atau ketentuan.
          </p>
        </aside>
        <div v-html="announcement.content || '<p>Isi pengumuman belum tersedia.</p>'"></div>
      </div>

      <footer class="default-shell announcement-article__footer">
        <router-link to="/pengumuman" class="default-button default-button--secondary">
          ← Semua pengumuman
        </router-link>
      </footer>
    </article>

    <ThemeFooter :sekolah="sekolah" :ppdb-active="ppdbActive" />
  </div>
</template>

<style scoped>
.announcement-article {
  min-height: 60vh;
}

.announcement-article > header {
  padding: 36px 0 48px;
  border-bottom: 1px solid var(--default-line);
  background: var(--default-surface);
}

.announcement-article h1 {
  max-width: 1040px;
  margin: 0 0 22px;
  font-size: clamp(2.7rem, 7vw, 6.4rem);
  line-height: 0.98;
}

.announcement-content {
  display: grid;
  grid-template-columns: 250px minmax(0, 760px);
  gap: clamp(36px, 8vw, 100px);
  justify-content: center;
  padding-block: 54px 40px;
}

.announcement-content aside {
  align-self: start;
  padding: 18px;
  border-top: 3px solid var(--default-accent);
  background: var(--default-surface);
}

.announcement-content aside p:last-child {
  margin: 0;
  color: var(--default-muted);
  font-size: 0.82rem;
  line-height: 1.7;
}

.announcement-content > div {
  color: var(--default-text);
  font-size: 1rem;
  line-height: 1.9;
  overflow-wrap: anywhere;
}

.announcement-content > div :deep(p),
.announcement-content > div :deep(ul),
.announcement-content > div :deep(ol) {
  margin: 0 0 20px;
}

.announcement-content > div :deep(img) {
  max-width: 100%;
  height: auto;
}

.announcement-article__footer {
  padding: 0 0 70px 350px;
}

@media (max-width: 840px) {
  .announcement-content {
    grid-template-columns: 1fr;
  }

  .announcement-article__footer {
    padding-left: 0;
  }
}
</style>
