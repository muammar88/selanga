<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { GalleryService } from '@/service/public/gallery';
import { useSekolahStore } from '@/stores/sekolahStore';
import ThemeFooter from './components/ThemeFooter.vue';
import ThemeHeader from './components/ThemeHeader.vue';
import ThemeState from './components/ThemeState.vue';
import { apiErrorMessage, formatDate, publicAssetUrl } from './themeData';
import { useDefaultLandingData } from './useDefaultLandingData';

const route = useRoute();
const sekolahStore = useSekolahStore();
const {
  data: landing,
  isLoading: isLandingLoading,
  error: landingError,
  load: loadLanding,
} = useDefaultLandingData();
const album = ref<any | null>(null);
const isLoading = ref(true);
const error = ref('');
const notFound = ref(false);
const failedPhotos = ref<Record<number, boolean>>({});
const selectedPhoto = ref<any | null>(null);
const dialog = ref<HTMLElement | null>(null);
const closeButton = ref<HTMLButtonElement | null>(null);
let photoTrigger: HTMLElement | null = null;
let previousOverflow = '';

const sekolah = computed(() => landing.value?.sekolah);
const ppdbActive = computed(() => Boolean(landing.value?.ppdb?.active));
const albumId = computed(() => {
  const id = route.params.slug;
  return typeof id === 'string' ? id : '';
});

async function loadAlbum() {
  isLoading.value = true;
  error.value = '';
  notFound.value = false;
  try {
    const response = await GalleryService.getDetail(sekolahStore.uuid, albumId.value);
    album.value = response?.data ?? null;
    if (!album.value) notFound.value = true;
  } catch (requestError) {
    album.value = null;
    const status = (requestError as { response?: { status?: number } })?.response?.status;
    notFound.value = status === 404 || status === 400;
    error.value = notFound.value
      ? ''
      : apiErrorMessage(requestError, 'Album foto belum dapat dimuat.');
  } finally {
    isLoading.value = false;
  }
}

async function openPhoto(photo: any, index: number, event: Event) {
  photoTrigger = event.currentTarget as HTMLElement;
  selectedPhoto.value = { ...photo, index };
  previousOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  await nextTick();
  closeButton.value?.focus();
}

function closePhoto() {
  selectedPhoto.value = null;
  document.body.style.overflow = previousOverflow;
  photoTrigger?.focus();
  photoTrigger = null;
}

function handleKeydown(event: KeyboardEvent) {
  if (!selectedPhoto.value) return;
  if (event.key === 'Escape') {
    closePhoto();
    return;
  }
  if (event.key !== 'Tab' || !dialog.value) return;
  const focusable = Array.from(
    dialog.value.querySelectorAll<HTMLElement>('button:not([disabled]), [href]'),
  );
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

watch(albumId, loadAlbum);
onMounted(() => {
  loadAlbum();
  document.addEventListener('keydown', handleKeydown);
});
onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown);
  document.body.style.overflow = previousOverflow;
});
</script>

<template>
  <div class="default-theme">
    <ThemeHeader :sekolah="sekolah" :ppdb-active="ppdbActive" />

    <main v-if="isLandingLoading" class="default-page">
      <div class="default-shell"><ThemeState title="Memuat album foto" loading /></div>
    </main>
    <main v-else-if="landingError || !landing" class="default-page">
      <div class="default-shell">
        <ThemeState
          title="Album belum dapat dimuat"
          :message="landingError"
          @retry="loadLanding"
          retryable
        />
      </div>
    </main>
    <main v-else-if="isLoading" class="default-page">
      <div class="default-shell"><ThemeState title="Memuat album foto" loading /></div>
    </main>
    <main v-else-if="error" class="default-page">
      <div class="default-shell">
        <ThemeState
          title="Album belum dapat dimuat"
          :message="error"
          @retry="loadAlbum"
          retryable
        />
      </div>
    </main>
    <main v-else-if="notFound || !album" class="default-page">
      <div class="default-shell">
        <ThemeState
          title="Album tidak ditemukan"
          message="Alamat album tidak valid atau album sudah tidak tersedia."
        >
          <router-link to="/gallery" class="default-button">Kembali ke galeri</router-link>
        </ThemeState>
      </div>
    </main>
    <template v-else>
      <header class="album-hero">
        <div class="default-shell">
          <nav class="default-breadcrumb" aria-label="Breadcrumb">
            <router-link to="/">Beranda</router-link>
            <span aria-hidden="true">/</span>
            <router-link to="/gallery">Galeri</router-link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{{ album.title }}</span>
          </nav>
          <p class="default-kicker">{{ formatDate(album.created_at) }}</p>
          <h1>{{ album.title }}</h1>
          <p>{{ album.description || 'Deskripsi album belum dicantumkan oleh sekolah.' }}</p>
        </div>
      </header>

      <section class="default-page">
        <div class="default-shell">
          <div v-if="album.imagePhoto?.length" class="photo-grid">
            <button
              v-for="(photo, index) in album.imagePhoto"
              :key="photo.id"
              type="button"
              class="photo-grid__item"
              :class="{ 'photo-grid__item--wide': index % 7 === 0 }"
              :aria-label="`Buka foto ${photo.name || index + 1}`"
              @click="openPhoto(photo, index, $event)"
            >
              <img
                v-if="!failedPhotos[photo.id]"
                :src="publicAssetUrl(photo.file_path)"
                :alt="photo.name || `Foto ${index + 1} dari album ${album.title}`"
                @error="failedPhotos[photo.id] = true"
              />
              <div v-else class="default-image-fallback">Foto gagal dimuat</div>
              <span v-if="photo.name">{{ photo.name }}</span>
            </button>
          </div>
          <ThemeState
            v-else
            title="Album ini belum memiliki foto"
            message="Belum ada foto yang diunggah ke album ini."
          />

          <div class="album-footer">
            <router-link to="/gallery" class="default-button default-button--secondary">
              ← Semua album
            </router-link>
            <span>{{ album.imagePhoto?.length || 0 }} foto</span>
          </div>
        </div>
      </section>
    </template>

    <Teleport to="body">
      <div
        v-if="selectedPhoto"
        ref="dialog"
        class="photo-dialog"
        role="dialog"
        aria-modal="true"
        :aria-label="selectedPhoto.name || 'Pratinjau foto galeri'"
        @click.self="closePhoto"
      >
        <button
          ref="closeButton"
          type="button"
          class="photo-dialog__close"
          aria-label="Tutup pratinjau foto"
          @click="closePhoto"
        >
          Tutup
        </button>
        <figure>
          <img
            :src="publicAssetUrl(selectedPhoto.file_path)"
            :alt="selectedPhoto.name || 'Foto galeri'"
          />
          <figcaption>
            <strong>{{ selectedPhoto.name || `Foto ${selectedPhoto.index + 1}` }}</strong>
            <span>{{ selectedPhoto.description || album?.title }}</span>
          </figcaption>
        </figure>
      </div>
    </Teleport>

    <ThemeFooter :sekolah="sekolah" :ppdb-active="ppdbActive" />
  </div>
</template>

<style scoped>
.album-hero {
  padding: 36px 0 44px;
  border-bottom: 1px solid var(--default-line);
  background: var(--default-surface);
}

.album-hero h1 {
  max-width: 960px;
  margin: 0;
  font-size: clamp(2.6rem, 7vw, 6rem);
  line-height: 0.98;
}

.album-hero > .default-shell > p:last-child {
  max-width: 720px;
  margin: 20px 0 0;
  color: var(--default-muted);
  line-height: 1.75;
}

.photo-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-flow: dense;
  gap: 12px;
}

.photo-grid__item {
  position: relative;
  aspect-ratio: 1;
  overflow: hidden;
  padding: 0;
  border: 1px solid var(--default-line);
  background: var(--default-primary-soft);
  cursor: zoom-in;
}

.photo-grid__item--wide {
  grid-column: span 2;
  aspect-ratio: 2 / 1;
}

.photo-grid__item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 300ms ease;
}

.photo-grid__item:hover img {
  transform: scale(1.025);
}

.photo-grid__item > span {
  position: absolute;
  right: 10px;
  bottom: 10px;
  left: 10px;
  padding: 7px 9px;
  background: rgba(23, 63, 53, 0.9);
  color: #fff;
  font-size: 0.7rem;
  text-align: left;
}

.album-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  margin-top: 30px;
  padding-top: 18px;
  border-top: 1px solid var(--default-line);
  color: var(--default-muted);
  font-size: 0.76rem;
}

:global(.photo-dialog) {
  position: fixed;
  z-index: 1000;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(10, 20, 17, 0.96);
  color: #fff;
}

:global(.photo-dialog__close) {
  position: absolute;
  top: 18px;
  right: 18px;
  min-width: 64px;
  min-height: 44px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  cursor: pointer;
}

:global(.photo-dialog figure) {
  display: grid;
  max-width: min(1200px, 92vw);
  max-height: 90vh;
  gap: 12px;
  margin: 0;
}

:global(.photo-dialog img) {
  max-width: 100%;
  max-height: 78vh;
  object-fit: contain;
}

:global(.photo-dialog figcaption) {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  color: rgba(255, 255, 255, 0.72);
  font-size: 0.78rem;
}

@media (max-width: 700px) {
  .photo-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .photo-grid__item--wide {
    grid-column: span 2;
  }
}

@media (max-width: 420px) {
  .photo-grid {
    grid-template-columns: 1fr;
  }

  .photo-grid__item--wide {
    grid-column: auto;
    aspect-ratio: 1;
  }

  .album-footer {
    align-items: flex-start;
    flex-direction: column;
  }

  :global(.photo-dialog figcaption) {
    flex-direction: column;
    gap: 4px;
  }
}
</style>
