<script setup lang="ts">
import { computed, ref } from 'vue';
import PageHero from './components/PageHero.vue';
import ThemeFooter from './components/ThemeFooter.vue';
import ThemeHeader from './components/ThemeHeader.vue';
import ThemeState from './components/ThemeState.vue';
import { publicAssetUrl } from './themeData';
import { useDefaultLandingData } from './useDefaultLandingData';

const { data, isLoading, error, load } = useDefaultLandingData();
const failedImages = ref<Record<number, boolean>>({});
const sekolah = computed(() => data.value?.sekolah);
const ppdbActive = computed(() => Boolean(data.value?.ppdb?.active));
const activities = computed(() => data.value?.ekstrakurikuler ?? []);
</script>

<template>
  <div class="default-theme">
    <ThemeHeader :sekolah="sekolah" :ppdb-active="ppdbActive" />

    <main v-if="isLoading" class="default-page">
      <div class="default-shell"><ThemeState title="Memuat ekstrakurikuler" loading /></div>
    </main>
    <main v-else-if="error || !data" class="default-page">
      <div class="default-shell">
        <ThemeState title="Data belum dapat dimuat" :message="error" @retry="load" retryable />
      </div>
    </main>
    <template v-else>
      <PageHero
        eyebrow="Pengembangan diri"
        title="Ruang untuk menemukan minat."
        section="Ekstrakurikuler"
        description="Kegiatan pengembangan diri beserta informasi pembina dan jadwal yang dipublikasikan sekolah."
      />

      <section class="default-page">
        <div v-if="!activities.length" class="default-shell">
          <ThemeState
            title="Belum ada ekstrakurikuler yang dipublikasikan"
            message="Informasi kegiatan akan tampil setelah sekolah menambahkan datanya."
          />
        </div>
        <div v-else class="default-shell activity-layout">
          <article
            v-for="(item, index) in activities"
            :key="item.id ?? index"
            class="activity-card"
          >
            <div class="activity-card__number">{{ String(index + 1).padStart(2, '0') }}</div>
            <div v-if="item.image" class="activity-card__image">
              <img
                v-if="!failedImages[index]"
                :src="publicAssetUrl(item.image)"
                :alt="item.name"
                @error="failedImages[index] = true"
              />
              <div v-else class="default-image-fallback">Foto belum tersedia</div>
            </div>
            <div class="activity-card__copy">
              <div class="default-meta">
                <span v-if="item.coach">Pembina: {{ item.coach }}</span>
                <span v-if="item.schedule">{{ item.schedule }}</span>
              </div>
              <h2>{{ item.name }}</h2>
              <p v-if="item.description">
                {{ item.description }}
              </p>
              <p v-else class="activity-card__quiet">
                Deskripsi kegiatan belum dicantumkan oleh sekolah.
              </p>
            </div>
          </article>
        </div>
      </section>
    </template>

    <ThemeFooter :sekolah="sekolah" :ppdb-active="ppdbActive" />
  </div>
</template>

<style scoped>
.activity-layout {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 22px;
}

.activity-card {
  position: relative;
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr);
  overflow: hidden;
  border: 1px solid var(--default-line);
  background: var(--default-surface);
}

.activity-card__number {
  display: grid;
  place-items: center;
  padding-top: 22px;
  color: var(--default-accent);
  font-family: Georgia, 'Times New Roman', serif;
  writing-mode: vertical-rl;
}

.activity-card__image,
.activity-card__copy {
  grid-column: 2;
}

.activity-card__image {
  aspect-ratio: 16 / 8;
  overflow: hidden;
  background: var(--default-primary-soft);
}

.activity-card__image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.activity-card__copy {
  padding: 24px;
}

.activity-card h2 {
  margin: 12px 0;
  font-size: clamp(1.7rem, 3vw, 2.5rem);
  line-height: 1.03;
}

.activity-card__copy > p {
  margin: 0;
  color: var(--default-muted);
  line-height: 1.7;
  white-space: pre-line;
}

.activity-card__quiet {
  font-style: italic;
}

@media (max-width: 760px) {
  .activity-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 440px) {
  .activity-card {
    grid-template-columns: 34px minmax(0, 1fr);
  }

  .activity-card__copy {
    padding: 18px;
  }
}
</style>
