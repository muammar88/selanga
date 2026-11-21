<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { StrukturService } from '@/service/public/struktur';
import { useSekolahStore } from '@/stores/sekolahStore';
import PageHero from './components/PageHero.vue';
import ThemeFooter from './components/ThemeFooter.vue';
import ThemeHeader from './components/ThemeHeader.vue';
import ThemeState from './components/ThemeState.vue';
import { apiErrorMessage } from './themeData';
import { useDefaultLandingData } from './useDefaultLandingData';
import { pegawaiPhotoUrl } from '@/utils/pegawaiPhoto';

const {
  data,
  isLoading: isLandingLoading,
  error: landingError,
  load: loadLanding,
} = useDefaultLandingData();
const sekolahStore = useSekolahStore();
const struktur = ref<any[]>([]);
const isLoadingStructure = ref(true);
const structureError = ref('');
const failedPhotos = ref<Record<string, boolean>>({});

const sekolah = computed(() => data.value?.sekolah);
const ppdbActive = computed(() => Boolean(data.value?.ppdb?.active));
const orderedStructure = computed(() =>
  [...struktur.value].sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0)),
);

async function loadStructure() {
  isLoadingStructure.value = true;
  structureError.value = '';
  try {
    const response = await StrukturService.getStruktur(sekolahStore.uuid);
    struktur.value = Array.isArray(response?.data) ? response.data : [];
  } catch (error) {
    struktur.value = [];
    structureError.value = apiErrorMessage(
      error,
      'Struktur organisasi belum dapat dimuat. Coba lagi beberapa saat lagi.',
    );
  } finally {
    isLoadingStructure.value = false;
  }
}

async function retryAll() {
  await Promise.allSettled([loadLanding(), loadStructure()]);
}

function photoUrl(item: any) {
  return pegawaiPhotoUrl(item?.pegawai?.photo);
}

function photoKey(item: any, index: number) {
  return String(item?.id ?? index);
}

onMounted(loadStructure);
</script>

<template>
  <div class="default-theme">
    <ThemeHeader :sekolah="sekolah" :ppdb-active="ppdbActive" />

    <main v-if="isLandingLoading" class="default-page">
      <div class="default-shell"><ThemeState title="Memuat struktur organisasi" loading /></div>
    </main>
    <main v-else-if="landingError || !data" class="default-page">
      <div class="default-shell">
        <ThemeState
          title="Informasi belum dapat dimuat"
          :message="landingError"
          @retry="retryAll"
          retryable
        />
      </div>
    </main>
    <template v-else>
      <PageHero
        eyebrow="Tata kelola"
        title="Struktur organisasi sekolah."
        section="Struktur organisasi"
        description="Susunan peran dan tanggung jawab yang mendukung penyelenggaraan layanan pendidikan di sekolah."
      />

      <section class="default-page">
        <div class="default-shell">
          <ThemeState v-if="isLoadingStructure" title="Memuat struktur organisasi" loading />
          <ThemeState
            v-else-if="structureError"
            title="Struktur belum dapat dimuat"
            :message="structureError"
            @retry="loadStructure"
            retryable
          />
          <ThemeState
            v-else-if="!orderedStructure.length"
            title="Struktur organisasi belum tersedia"
            message="Sekolah belum mempublikasikan susunan struktur organisasi pada layanan publik."
          />
          <div v-else class="org-tree">
            <article v-if="orderedStructure[0]" class="org-tree__lead">
              <div class="org-tree__portrait">
                <img
                  v-if="
                    photoUrl(orderedStructure[0]) && !failedPhotos[photoKey(orderedStructure[0], 0)]
                  "
                  :src="photoUrl(orderedStructure[0])"
                  :alt="orderedStructure[0].pegawai?.name || orderedStructure[0].title"
                  @error="failedPhotos[photoKey(orderedStructure[0], 0)] = true"
                />
                <div v-else class="default-image-fallback">
                  {{ orderedStructure[0].pegawai?.name?.charAt(0) || 'S' }}
                </div>
              </div>
              <div>
                <p class="default-kicker">{{ orderedStructure[0].title }}</p>
                <h2>{{ orderedStructure[0].pegawai?.name || 'Belum ditentukan' }}</h2>
                <p v-if="orderedStructure[0].pegawai?.nip">
                  NIP {{ orderedStructure[0].pegawai.nip }}
                </p>
              </div>
            </article>

            <div class="org-tree__connector" aria-hidden="true"></div>

            <div class="org-tree__grid">
              <article v-for="(item, index) in orderedStructure.slice(1)" :key="item.id ?? index">
                <div class="org-tree__portrait">
                  <img
                    v-if="photoUrl(item) && !failedPhotos[photoKey(item, index + 1)]"
                    :src="photoUrl(item)"
                    :alt="item.pegawai?.name || item.title"
                    @error="failedPhotos[photoKey(item, index + 1)] = true"
                  />
                  <div v-else class="default-image-fallback">
                    {{ item.pegawai?.name?.charAt(0) || 'P' }}
                  </div>
                </div>
                <p class="default-kicker">{{ item.title }}</p>
                <h3>{{ item.pegawai?.name || 'Belum ditentukan' }}</h3>
                <p v-if="item.pegawai?.nip" class="org-tree__nip">NIP {{ item.pegawai.nip }}</p>
              </article>
            </div>
          </div>
        </div>
      </section>
    </template>

    <ThemeFooter :sekolah="sekolah" :ppdb-active="ppdbActive" />
  </div>
</template>

<style scoped>
.org-tree {
  display: grid;
  justify-items: center;
}

.org-tree__lead {
  display: grid;
  grid-template-columns: 150px minmax(0, 1fr);
  gap: 28px;
  align-items: center;
  width: min(100%, 620px);
  padding: 28px;
  border: 1px solid var(--default-line);
  background: var(--default-surface);
}

.org-tree__portrait {
  aspect-ratio: 4 / 5;
  overflow: hidden;
  background: var(--default-primary-soft);
}

.org-tree__lead .org-tree__portrait {
  width: 150px;
}

.org-tree__portrait img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.org-tree__lead h2 {
  margin: 0 0 8px;
  font-size: clamp(2rem, 4vw, 3rem);
  line-height: 1;
}

.org-tree__lead p:last-child {
  margin: 0;
  color: var(--default-muted);
}

.org-tree__connector {
  width: 1px;
  height: 56px;
  background: var(--default-line);
}

.org-tree__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
  width: 100%;
  padding-top: 24px;
  border-top: 1px solid var(--default-line);
}

.org-tree__grid article {
  min-width: 0;
  padding-top: 12px;
  border-top: 3px solid var(--default-accent);
}

.org-tree__grid .org-tree__portrait {
  margin-bottom: 16px;
}

.org-tree__grid h3 {
  margin: 0 0 5px;
  overflow-wrap: anywhere;
  font-size: 1.3rem;
  line-height: 1.08;
}

.org-tree__nip {
  margin: 0;
  color: var(--default-muted);
  font-size: 0.72rem;
}

@media (max-width: 900px) {
  .org-tree__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .org-tree__lead {
    grid-template-columns: 94px minmax(0, 1fr);
    gap: 18px;
    padding: 18px;
  }

  .org-tree__lead .org-tree__portrait {
    width: 94px;
  }

  .org-tree__grid {
    grid-template-columns: 1fr;
  }
}
</style>
