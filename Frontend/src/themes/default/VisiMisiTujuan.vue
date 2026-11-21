<script setup lang="ts">
import { computed } from 'vue';
import PageHero from './components/PageHero.vue';
import ThemeFooter from './components/ThemeFooter.vue';
import ThemeHeader from './components/ThemeHeader.vue';
import ThemeState from './components/ThemeState.vue';
import { normalizeList } from './themeData';
import { useDefaultLandingData } from './useDefaultLandingData';

const { data, isLoading, error, load } = useDefaultLandingData();
const sekolah = computed(() => data.value?.sekolah);
const ppdbActive = computed(() => Boolean(data.value?.ppdb?.active));
const source = computed(() => sekolah.value?.meta?.visi_misi ?? {});
const vision = computed(() =>
  typeof source.value?.visi === 'string' ? source.value.visi.trim() : '',
);
const missions = computed(() => normalizeList(source.value?.misi));
const goals = computed(() => normalizeList(source.value?.tujuan));
const hasContent = computed(() =>
  Boolean(vision.value || missions.value.length || goals.value.length),
);
</script>

<template>
  <div class="default-theme">
    <ThemeHeader :sekolah="sekolah" :ppdb-active="ppdbActive" />

    <main v-if="isLoading" class="default-page">
      <div class="default-shell">
        <ThemeState title="Memuat arah pendidikan" loading />
      </div>
    </main>
    <main v-else-if="error || !data" class="default-page">
      <div class="default-shell">
        <ThemeState title="Informasi belum dapat dimuat" :message="error" @retry="load" retryable />
      </div>
    </main>
    <template v-else>
      <PageHero
        eyebrow="Arah pendidikan"
        title="Visi, misi & tujuan sekolah."
        section="Visi, misi & tujuan"
        description="Landasan yang menjadi kompas sekolah dalam menyelenggarakan pendidikan dan mendampingi peserta didik."
      />

      <section class="default-page">
        <div v-if="!hasContent" class="default-shell">
          <ThemeState
            title="Visi, misi, dan tujuan belum tersedia"
            message="Sekolah belum mempublikasikan informasi ini. Silakan kembali setelah data diperbarui oleh pengelola sekolah."
          />
        </div>

        <div v-else class="default-shell values-layout">
          <article v-if="vision" class="vision-card">
            <p class="default-kicker">Visi</p>
            <blockquote>“{{ vision }}”</blockquote>
            <span aria-hidden="true">01</span>
          </article>

          <div class="values-columns">
            <section v-if="missions.length">
              <div class="values-heading">
                <p class="default-kicker">Misi</p>
                <h2>Langkah untuk mewujudkannya.</h2>
              </div>
              <ol>
                <li v-for="(item, index) in missions" :key="`misi-${index}`">
                  <span>{{ String(index + 1).padStart(2, '0') }}</span>
                  <p>{{ item }}</p>
                </li>
              </ol>
            </section>

            <section v-if="goals.length">
              <div class="values-heading">
                <p class="default-kicker">Tujuan</p>
                <h2>Hasil yang hendak dicapai.</h2>
              </div>
              <ul>
                <li v-for="(item, index) in goals" :key="`tujuan-${index}`">
                  <span aria-hidden="true"></span>
                  <p>{{ item }}</p>
                </li>
              </ul>
            </section>
          </div>
        </div>
      </section>
    </template>

    <ThemeFooter :sekolah="sekolah" :ppdb-active="ppdbActive" />
  </div>
</template>

<style scoped>
.values-layout {
  display: grid;
  gap: 54px;
}

.vision-card {
  position: relative;
  overflow: hidden;
  padding: clamp(30px, 7vw, 76px);
  border-radius: 2px 38px 2px 2px;
  background: var(--default-primary);
  color: rgba(255, 255, 255, 0.76);
}

.vision-card .default-kicker {
  color: #e9b79d;
}

.vision-card blockquote {
  max-width: 960px;
  margin: 0;
  color: #fff;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(1.8rem, 4.8vw, 4.5rem);
  line-height: 1.15;
}

.vision-card > span {
  position: absolute;
  right: 24px;
  bottom: -26px;
  color: rgba(255, 255, 255, 0.06);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 9rem;
}

.values-columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(34px, 7vw, 88px);
}

.values-heading h2 {
  margin: 0 0 24px;
  font-size: clamp(1.8rem, 3vw, 2.8rem);
  line-height: 1.06;
}

.values-columns ol,
.values-columns ul {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--default-line);
}

.values-columns li {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  gap: 12px;
  padding: 18px 0;
  border-bottom: 1px solid var(--default-line);
}

.values-columns li > span {
  color: var(--default-accent);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 0.9rem;
}

.values-columns li > span:empty {
  width: 8px;
  height: 8px;
  margin-top: 7px;
  border-radius: 50%;
  background: var(--default-accent);
}

.values-columns li p {
  margin: 0;
  color: var(--default-muted);
  line-height: 1.75;
}

@media (max-width: 760px) {
  .values-columns {
    grid-template-columns: 1fr;
  }
}
</style>
