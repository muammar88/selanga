<script setup lang="ts">
import { computed, ref } from 'vue';
import { GalleryService } from '@/service/public/gallery';
import { useSekolahStore } from '@/stores/sekolahStore';
import PageHero from './components/PageHero.vue';
import ThemeFooter from './components/ThemeFooter.vue';
import ThemeHeader from './components/ThemeHeader.vue';
import ThemeState from './components/ThemeState.vue';
import { apiErrorMessage, formatDate, publicAssetUrl } from './themeData';
import { useDefaultLandingData } from './useDefaultLandingData';

const sekolahStore = useSekolahStore();
const {
  data: landing,
  isLoading: isLandingLoading,
  error: landingError,
  load: loadLanding,
} = useDefaultLandingData();
const albums = ref<any[]>([]);
const total = ref(0);
const currentPage = ref(1);
const totalPage = ref(1);
const isLoading = ref(true);
const error = ref('');
const failedImages = ref<Record<number, boolean>>({});
let requestId = 0;

const sekolah = computed(() => landing.value?.sekolah);
const ppdbActive = computed(() => Boolean(landing.value?.ppdb?.active));
const pageNumbers = computed(() => {
  const start = Math.max(1, Math.min(currentPage.value - 2, totalPage.value - 4));
  const end = Math.min(totalPage.value, start + 4);
  return Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index);
});

function coverOf(item: any) {
  return publicAssetUrl(item?.imagePhoto?.[0]?.file_path);
}

async function loadAlbums() {
  const id = ++requestId;
  isLoading.value = true;
  error.value = '';
  try {
    const response = await GalleryService.getList(sekolahStore.uuid, {
      page: currentPage.value,
      limit: 9,
    });
    if (id !== requestId) return;
    const payload = response?.data ?? {};
    albums.value = Array.isArray(payload.list) ? payload.list : [];
    total.value = Number(payload.totalData ?? albums.value.length);
    totalPage.value = Math.max(1, Number(payload.totalPage ?? 1));
  } catch (requestError) {
    if (id !== requestId) return;
    albums.value = [];
    total.value = 0;
    error.value = apiErrorMessage(requestError, 'Galeri sekolah belum dapat dimuat.');
  } finally {
    if (id === requestId) isLoading.value = false;
  }
}

function changePage(page: number) {
  if (page < 1 || page > totalPage.value) return;
  currentPage.value = page;
  loadAlbums();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

void loadAlbums();
</script>

<template>
  <div class="default-theme">
    <ThemeHeader :sekolah="sekolah" :ppdb-active="ppdbActive" />

    <main v-if="isLandingLoading" class="default-page">
      <div class="default-shell"><ThemeState title="Memuat galeri sekolah" loading /></div>
    </main>
    <main v-else-if="landingError || !landing" class="default-page">
      <div class="default-shell">
        <ThemeState
          title="Galeri belum dapat dimuat"
          :message="landingError"
          @retry="loadLanding"
          retryable
        />
      </div>
    </main>
    <template v-else>
      <PageHero
        eyebrow="Album visual"
        title="Kehidupan sekolah dalam bingkai."
        section="Galeri"
        description="Dokumentasi kegiatan dan momen sekolah yang telah diunggah oleh pengelola."
      />

      <section class="default-page">
        <div class="default-shell">
          <div class="gallery-summary">
            <span
              ><strong>{{ total }}</strong> album foto</span
            >
          </div>

          <ThemeState v-if="isLoading" title="Memuat album foto" loading />
          <ThemeState
            v-else-if="error"
            title="Galeri belum dapat dimuat"
            :message="error"
            @retry="loadAlbums"
            retryable
          />
          <ThemeState
            v-else-if="!albums.length"
            title="Belum ada album foto"
            message="Dokumentasi kegiatan akan tampil setelah sekolah mengunggah album pertama."
          />

          <div v-else class="album-grid">
            <router-link
              v-for="(album, index) in albums"
              :key="album.id"
              :to="`/gallery/${album.id}`"
              class="album-card"
              :class="{ 'album-card--feature': index === 0 }"
            >
              <div class="album-card__image">
                <img
                  v-if="coverOf(album) && !failedImages[album.id]"
                  :src="coverOf(album)"
                  :alt="album.title"
                  @error="failedImages[album.id] = true"
                />
                <div v-else class="default-image-fallback">Sampul album belum tersedia</div>
                <span>{{ album.imagePhoto?.length ? 'Album foto' : 'Album kosong' }}</span>
              </div>
              <div class="album-card__copy">
                <p>{{ formatDate(album.created_at, 'short') }}</p>
                <h2>{{ album.title }}</h2>
                <span>{{ album.description || 'Deskripsi album belum dicantumkan.' }}</span>
              </div>
            </router-link>
          </div>

          <nav v-if="totalPage > 1" class="default-pagination" aria-label="Paginasi galeri">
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
.gallery-summary {
  display: flex;
  justify-content: flex-end;
  padding-bottom: 16px;
  border-bottom: 4px solid var(--default-primary);
  color: var(--default-muted);
  font-size: 0.76rem;
}

.gallery-summary strong {
  color: var(--default-primary);
}

.album-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 22px;
  margin-top: 28px;
}

.album-card {
  display: grid;
  align-content: start;
  overflow: hidden;
  border: 1px solid var(--default-line);
  background: var(--default-surface);
  color: var(--default-text);
  text-decoration: none;
}

.album-card--feature {
  grid-column: span 2;
  grid-row: span 2;
}

.album-card__image {
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: var(--default-primary-soft);
}

.album-card--feature .album-card__image {
  aspect-ratio: 16 / 10;
}

.album-card__image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 300ms ease;
}

.album-card:hover .album-card__image img {
  transform: scale(1.025);
}

.album-card__image > span {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 5px 8px;
  border-radius: 3px;
  background: var(--default-primary);
  color: #fff;
  font-size: 0.64rem;
  font-weight: 800;
}

.album-card__copy {
  padding: 18px;
}

.album-card__copy p {
  margin: 0 0 7px;
  color: var(--default-accent);
  font-size: 0.68rem;
  font-weight: 800;
}

.album-card h2 {
  margin: 0 0 8px;
  font-size: 1.5rem;
  line-height: 1.06;
}

.album-card--feature h2 {
  font-size: clamp(2rem, 4vw, 3.5rem);
}

.album-card__copy > span {
  color: var(--default-muted);
  font-size: 0.8rem;
  line-height: 1.55;
}

@media (max-width: 900px) {
  .album-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .album-card--feature {
    grid-column: span 2;
    grid-row: auto;
  }
}

@media (max-width: 560px) {
  .album-grid {
    grid-template-columns: 1fr;
  }

  .album-card--feature {
    grid-column: auto;
  }

  .album-card--feature .album-card__image {
    aspect-ratio: 4 / 3;
  }
}
</style>
