<script setup lang="ts">
import { computed } from 'vue';
import PageHero from './components/PageHero.vue';
import ThemeFooter from './components/ThemeFooter.vue';
import ThemeHeader from './components/ThemeHeader.vue';
import ThemeState from './components/ThemeState.vue';
import { useDefaultLandingData } from './useDefaultLandingData';

const { data, isLoading, error, load } = useDefaultLandingData();
const sekolah = computed(() => data.value?.sekolah);
const ppdbActive = computed(() => Boolean(data.value?.ppdb?.active));
const achievements = computed(() => sekolah.value?.meta?.prestasi ?? []);
const groupedAchievements = computed(() => {
  const groups = new Map<string, any[]>();
  for (const item of achievements.value) {
    const year = String(item.year || 'Tahun tidak dicantumkan');
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year)?.push(item);
  }
  return [...groups.entries()];
});
</script>

<template>
  <div class="default-theme">
    <ThemeHeader :sekolah="sekolah" :ppdb-active="ppdbActive" />

    <main v-if="isLoading" class="default-page">
      <div class="default-shell"><ThemeState title="Memuat prestasi sekolah" loading /></div>
    </main>
    <main v-else-if="error || !data" class="default-page">
      <div class="default-shell">
        <ThemeState title="Prestasi belum dapat dimuat" :message="error" @retry="load" retryable />
      </div>
    </main>
    <template v-else>
      <PageHero
        eyebrow="Jejak pencapaian"
        title="Prestasi warga sekolah."
        section="Prestasi"
        description="Catatan pencapaian yang telah dipublikasikan sekolah, disusun menurut tahun bila tersedia."
      />

      <section class="default-page">
        <div v-if="!achievements.length" class="default-shell">
          <ThemeState
            title="Belum ada prestasi yang dipublikasikan"
            message="Sekolah belum mencantumkan data prestasi pada profil publik."
          />
        </div>
        <div v-else class="default-shell achievements">
          <section v-for="[year, items] in groupedAchievements" :key="year">
            <header>
              <span>{{ year }}</span>
              <p>{{ items.length }} pencapaian</p>
            </header>
            <div class="achievement-grid">
              <article v-for="(item, index) in items" :key="`${item.title}-${index}`">
                <span class="achievement-grid__index">{{
                  String(index + 1).padStart(2, '0')
                }}</span>
                <h2>{{ item.title }}</h2>
                <p v-if="item.desc">{{ item.desc }}</p>
                <p v-else class="achievement-grid__quiet">Keterangan tambahan belum dicantumkan.</p>
              </article>
            </div>
          </section>
        </div>
      </section>
    </template>

    <ThemeFooter :sekolah="sekolah" :ppdb-active="ppdbActive" />
  </div>
</template>

<style scoped>
.achievements {
  display: grid;
  gap: 52px;
}

.achievements section > header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 20px;
  padding-bottom: 14px;
  border-bottom: 4px solid var(--default-primary);
}

.achievements section > header span {
  color: var(--default-primary);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(2rem, 5vw, 4rem);
}

.achievements section > header p {
  margin: 0;
  color: var(--default-muted);
  font-size: 0.76rem;
}

.achievement-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.achievement-grid article {
  min-height: 220px;
  padding: 24px;
  border-bottom: 1px solid var(--default-line);
  background: var(--default-surface);
}

.achievement-grid article + article {
  border-left: 1px solid var(--default-line);
}

.achievement-grid__index {
  color: var(--default-accent);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 0.8rem;
}

.achievement-grid h2 {
  margin: 28px 0 12px;
  font-size: 1.55rem;
  line-height: 1.1;
}

.achievement-grid p {
  margin: 0;
  color: var(--default-muted);
  font-size: 0.84rem;
  line-height: 1.65;
}

.achievement-grid__quiet {
  font-style: italic;
}

@media (max-width: 820px) {
  .achievement-grid {
    grid-template-columns: 1fr;
  }

  .achievement-grid article + article {
    border-left: 0;
  }
}
</style>
