<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSekolahStore } from '@/stores/sekolahStore';
import { BeritaService } from '@/service/public/berita';
import PageHero from './components/PageHero.vue';
import ThemeFooter from './components/ThemeFooter.vue';
import ThemeHeader from './components/ThemeHeader.vue';
import ThemeState from './components/ThemeState.vue';
import { apiErrorMessage, formatDate, plainText, publicAssetUrl } from './themeData';
import { useDefaultLandingData } from './useDefaultLandingData';

const route = useRoute();
const router = useRouter();
const sekolahStore = useSekolahStore();
const {
  data: landing,
  isLoading: isLandingLoading,
  error: landingError,
  load: loadLanding,
} = useDefaultLandingData();

const list = ref<any[]>([]);
const featured = ref<any[]>([]);
const popular = ref<any[]>([]);
const detail = ref<any | null>(null);
const total = ref(0);
const currentPage = ref(1);
const limit = 9;
const search = ref('');
const activeSearch = ref('');
const selectedTag = ref('');
const sortMode = ref<'terbaru' | 'terpopuler'>('terbaru');
const isLoadingContent = ref(true);
const contentError = ref('');
const detailStatus = ref<number | null>(null);
const failedImages = ref<Record<string, boolean>>({});
let contentRequest = 0;

const sekolah = computed(() => landing.value?.sekolah);
const ppdbActive = computed(() => Boolean(landing.value?.ppdb?.active));
const selectedSlug = computed(() => {
  const slug = route.params.slug;
  return typeof slug === 'string' && slug.trim() ? slug : '';
});
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / limit)));
const pageNumbers = computed(() => {
  const start = Math.max(1, Math.min(currentPage.value - 2, totalPages.value - 4));
  const end = Math.min(totalPages.value, start + 4);
  return Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index);
});
const availableTags = computed(() => {
  const tags = new Set<string>();
  [...list.value, ...featured.value, ...popular.value].forEach((article) => {
    article.berita_tags?.forEach((relation: any) => {
      if (relation.tag?.name) tags.add(relation.tag.name);
    });
  });
  return [...tags];
});
const leadArticle = computed(() => featured.value[0] ?? list.value[0] ?? null);
const remainingArticles = computed(() => {
  const leadId = leadArticle.value?.id;
  return (featured.value.length ? list.value : list.value.slice(1)).filter(
    (article) => article.id !== leadId,
  );
});

function articleHref(article: any) {
  return `/berita/${encodeURIComponent(String(article.slug))}`;
}

async function fetchList() {
  const requestId = ++contentRequest;
  isLoadingContent.value = true;
  contentError.value = '';
  try {
    const response = await BeritaService.getList(sekolahStore.uuid, {
      page: currentPage.value,
      limit,
      search: activeSearch.value || undefined,
      tag: selectedTag.value || undefined,
      sort: sortMode.value,
    });
    if (requestId !== contentRequest) return;
    const payload = response?.data ?? {};
    list.value = Array.isArray(payload.list) ? payload.list : [];
    featured.value = Array.isArray(payload.unggulan) ? payload.unggulan : [];
    popular.value = Array.isArray(payload.populer) ? payload.populer : [];
    total.value = Number(payload.total ?? list.value.length);
  } catch (requestError) {
    if (requestId !== contentRequest) return;
    list.value = [];
    featured.value = [];
    total.value = 0;
    contentError.value = apiErrorMessage(
      requestError,
      'Daftar berita belum dapat dimuat. Coba lagi beberapa saat lagi.',
    );
  } finally {
    if (requestId === contentRequest) isLoadingContent.value = false;
  }
}

async function fetchDetail(slug: string) {
  const requestId = ++contentRequest;
  isLoadingContent.value = true;
  contentError.value = '';
  detailStatus.value = null;
  try {
    const response = await BeritaService.getDetail(sekolahStore.uuid, slug);
    if (requestId !== contentRequest) return;
    detail.value = response?.data ?? null;
    if (!detail.value) detailStatus.value = 404;
  } catch (requestError) {
    if (requestId !== contentRequest) return;
    detail.value = null;
    const status = (requestError as { response?: { status?: number } })?.response?.status;
    detailStatus.value = status ?? 500;
    contentError.value =
      status === 404 ? '' : apiErrorMessage(requestError, 'Detail berita belum dapat dimuat.');
  } finally {
    if (requestId === contentRequest) isLoadingContent.value = false;
  }
}

async function loadContent() {
  if (selectedSlug.value) {
    await fetchDetail(selectedSlug.value);
  } else {
    detail.value = null;
    await fetchList();
  }
}

function submitSearch() {
  currentPage.value = 1;
  activeSearch.value = search.value.trim();
  fetchList();
}

function resetFilters() {
  search.value = '';
  activeSearch.value = '';
  selectedTag.value = '';
  sortMode.value = 'terbaru';
  currentPage.value = 1;
  fetchList();
}

function toggleTag(tag: string) {
  selectedTag.value = selectedTag.value === tag ? '' : tag;
  currentPage.value = 1;
  fetchList();
}

function changePage(page: number) {
  if (page < 1 || page > totalPages.value) return;
  currentPage.value = page;
  fetchList();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function imageFailed(id: string | number) {
  failedImages.value[String(id)] = true;
}

watch(selectedSlug, loadContent, { immediate: true });
</script>

<template>
  <div class="default-theme">
    <ThemeHeader :sekolah="sekolah" :ppdb-active="ppdbActive" />

    <main v-if="isLandingLoading" class="default-page">
      <div class="default-shell"><ThemeState title="Memuat berita sekolah" loading /></div>
    </main>
    <main v-else-if="landingError || !landing" class="default-page">
      <div class="default-shell">
        <ThemeState
          title="Berita belum dapat dimuat"
          :message="landingError"
          @retry="loadLanding"
          retryable
        />
      </div>
    </main>
    <template v-else>
      <template v-if="!selectedSlug">
        <PageHero
          eyebrow="Kabar sekolah"
          title="Berita, catatan, dan cerita."
          section="Berita"
          description="Laporan kegiatan dan perkembangan sekolah yang telah dipublikasikan oleh pengelola."
        >
          <template #actions>
            <router-link to="/pengumuman" class="default-button default-button--secondary">
              Lihat pengumuman
            </router-link>
          </template>
        </PageHero>

        <section class="default-page news-page">
          <div class="default-shell">
            <form class="news-toolbar" role="search" @submit.prevent="submitSearch">
              <label class="news-search">
                <span>Cari berita</span>
                <input
                  v-model="search"
                  class="default-input"
                  type="search"
                  placeholder="Masukkan kata kunci"
                />
              </label>
              <label>
                <span>Urutkan</span>
                <select v-model="sortMode" class="default-select" @change="fetchList">
                  <option value="terbaru">Terbaru</option>
                  <option value="terpopuler">Terpopuler</option>
                </select>
              </label>
              <button type="submit" class="default-button">Terapkan</button>
              <button
                v-if="activeSearch || selectedTag || sortMode !== 'terbaru'"
                type="button"
                class="default-button default-button--secondary"
                @click="resetFilters"
              >
                Reset
              </button>
            </form>

            <div v-if="availableTags.length" class="tag-filter" aria-label="Filter kategori berita">
              <button
                v-for="tag in availableTags"
                :key="tag"
                type="button"
                :aria-pressed="selectedTag === tag"
                @click="toggleTag(tag)"
              >
                {{ tag }}
              </button>
            </div>

            <div v-if="isLoadingContent" class="news-loading">
              <ThemeState title="Memuat daftar berita" loading />
            </div>
            <ThemeState
              v-else-if="contentError"
              title="Daftar berita belum dapat dimuat"
              :message="contentError"
              @retry="fetchList"
              retryable
            />
            <ThemeState
              v-else-if="!list.length"
              title="Berita tidak ditemukan"
              message="Belum ada berita yang sesuai dengan pencarian atau sekolah belum mempublikasikan berita."
            >
              <template #default></template>
            </ThemeState>
            <template v-else>
              <article v-if="leadArticle" class="news-lead">
                <router-link :to="articleHref(leadArticle)" class="news-lead__image">
                  <img
                    v-if="leadArticle.thumbnail_url && !failedImages[String(leadArticle.id)]"
                    :src="publicAssetUrl(leadArticle.thumbnail_url)"
                    :alt="leadArticle.title"
                    @error="imageFailed(leadArticle.id)"
                  />
                  <div v-else class="default-image-fallback">Dokumentasi berita belum tersedia</div>
                </router-link>
                <div class="news-lead__copy">
                  <div class="default-meta">
                    <span class="default-pill default-pill--accent">Laporan utama</span>
                    <span>{{ formatDate(leadArticle.published_at) }}</span>
                    <span v-if="leadArticle.author">{{ leadArticle.author }}</span>
                  </div>
                  <h2>
                    <router-link :to="articleHref(leadArticle)">{{
                      leadArticle.title
                    }}</router-link>
                  </h2>
                  <p>
                    {{ leadArticle.excerpt || plainText(leadArticle.content).slice(0, 280) }}
                  </p>
                  <router-link :to="articleHref(leadArticle)" class="default-link-arrow">
                    Baca selengkapnya
                  </router-link>
                </div>
              </article>

              <div class="news-content-grid">
                <div>
                  <div class="result-summary">
                    <strong>{{ total }}</strong> berita ditemukan
                    <span v-if="activeSearch">untuk “{{ activeSearch }}”</span>
                  </div>
                  <div class="news-grid">
                    <article v-for="item in remainingArticles" :key="item.id" class="news-card">
                      <router-link :to="articleHref(item)" class="news-card__image">
                        <img
                          v-if="item.thumbnail_url && !failedImages[String(item.id)]"
                          :src="publicAssetUrl(item.thumbnail_url)"
                          :alt="item.title"
                          @error="imageFailed(item.id)"
                        />
                        <div v-else class="default-image-fallback">Foto belum tersedia</div>
                      </router-link>
                      <div class="news-card__copy">
                        <div class="default-meta">
                          <span>{{ formatDate(item.published_at) }}</span>
                          <span v-if="item.berita_tags?.[0]?.tag?.name">
                            {{ item.berita_tags[0].tag.name }}
                          </span>
                        </div>
                        <h3>
                          <router-link :to="articleHref(item)">{{ item.title }}</router-link>
                        </h3>
                        <p>{{ item.excerpt || plainText(item.content).slice(0, 135) }}</p>
                      </div>
                    </article>
                  </div>

                  <nav
                    v-if="totalPages > 1"
                    class="default-pagination"
                    aria-label="Paginasi berita"
                  >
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
                      :disabled="currentPage === totalPages"
                      aria-label="Halaman berikutnya"
                      @click="changePage(currentPage + 1)"
                    >
                      →
                    </button>
                  </nav>
                </div>

                <aside class="popular-panel">
                  <p class="default-kicker">Paling dibaca</p>
                  <h2>Arsip populer</h2>
                  <div v-if="popular.length" class="popular-list">
                    <router-link
                      v-for="(item, index) in popular.slice(0, 5)"
                      :key="item.id"
                      :to="articleHref(item)"
                    >
                      <span>{{ String(index + 1).padStart(2, '0') }}</span>
                      <div>
                        <strong>{{ item.title }}</strong>
                        <small>{{ item.views || 0 }} kali dibaca</small>
                      </div>
                    </router-link>
                  </div>
                  <p v-else class="popular-empty">Belum ada data berita populer.</p>
                </aside>
              </div>
            </template>
          </div>
        </section>
      </template>

      <template v-else>
        <main v-if="isLoadingContent" class="default-page">
          <div class="default-shell"><ThemeState title="Memuat artikel" loading /></div>
        </main>
        <main v-else-if="contentError" class="default-page">
          <div class="default-shell">
            <ThemeState
              title="Artikel belum dapat dimuat"
              :message="contentError"
              @retry="loadContent"
              retryable
            />
          </div>
        </main>
        <main v-else-if="!detail || detailStatus === 404" class="default-page">
          <div class="default-shell">
            <ThemeState
              title="Berita tidak ditemukan"
              message="Alamat berita tidak valid atau artikel sudah tidak dipublikasikan."
            >
              <router-link to="/berita" class="default-button"
                >Kembali ke daftar berita</router-link
              >
            </ThemeState>
          </div>
        </main>
        <article v-else class="article-page">
          <header class="article-hero">
            <div class="default-shell">
              <nav class="default-breadcrumb" aria-label="Breadcrumb">
                <router-link to="/">Beranda</router-link>
                <span aria-hidden="true">/</span>
                <router-link to="/berita">Berita</router-link>
                <span aria-hidden="true">/</span>
                <span aria-current="page">{{ detail.title }}</span>
              </nav>
              <div class="default-meta">
                <span
                  v-if="detail.berita_tags?.[0]?.tag?.name"
                  class="default-pill default-pill--accent"
                >
                  {{ detail.berita_tags[0].tag.name }}
                </span>
                <span>{{ formatDate(detail.published_at) }}</span>
                <span v-if="detail.author">Oleh {{ detail.author }}</span>
                <span>{{ detail.views || 0 }} kali dibaca</span>
              </div>
              <h1>{{ detail.title }}</h1>
              <p v-if="detail.excerpt">{{ detail.excerpt }}</p>
            </div>
          </header>

          <div v-if="detail.thumbnail_url" class="article-cover default-shell">
            <img :src="publicAssetUrl(detail.thumbnail_url)" :alt="detail.title" />
          </div>

          <div class="default-shell article-layout">
            <article class="article-body">
              <div class="article-content" v-html="detail.content"></div>
              <footer>
                <router-link to="/berita" class="default-button default-button--secondary">
                  ← Kembali ke berita
                </router-link>
                <button type="button" class="default-link-arrow" @click="router.back()">
                  Halaman sebelumnya
                </button>
              </footer>
            </article>

            <aside class="article-aside">
              <p class="default-kicker">Artikel lain</p>
              <h2>Baca berikutnya</h2>
              <div v-if="popular.length">
                <router-link
                  v-for="item in popular
                    .filter((popularItem) => popularItem.id !== detail.id)
                    .slice(0, 4)"
                  :key="item.id"
                  :to="articleHref(item)"
                >
                  <span>{{ formatDate(item.published_at, 'short') }}</span>
                  <strong>{{ item.title }}</strong>
                </router-link>
              </div>
              <p v-else class="article-aside__empty">Belum ada artikel lain yang dipublikasikan.</p>
            </aside>
          </div>
        </article>
      </template>
    </template>

    <ThemeFooter :sekolah="sekolah" :ppdb-active="ppdbActive" />
  </div>
</template>

<style scoped>
.news-page {
  padding-top: 38px;
}

.news-toolbar {
  display: grid;
  grid-template-columns: minmax(220px, 1fr) 190px auto auto;
  align-items: end;
  gap: 12px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--default-line);
}

.news-toolbar label {
  display: grid;
  gap: 7px;
  color: var(--default-primary);
  font-size: 0.74rem;
  font-weight: 800;
}

.tag-filter {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin: 18px 0 30px;
}

.tag-filter button {
  min-height: 36px;
  padding: 6px 12px;
  border: 1px solid var(--default-line);
  border-radius: 999px;
  background: var(--default-surface);
  color: var(--default-muted);
  font-size: 0.74rem;
  cursor: pointer;
}

.tag-filter button[aria-pressed='true'] {
  border-color: var(--default-primary);
  background: var(--default-primary);
  color: #fff;
}

.news-loading {
  margin-top: 30px;
}

.news-lead {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(330px, 0.92fr);
  margin-top: 26px;
  border: 1px solid var(--default-line);
  background: var(--default-surface);
}

.news-lead__image {
  min-height: 420px;
  overflow: hidden;
  background: var(--default-primary-soft);
}

.news-lead__image img {
  width: 100%;
  height: 100%;
  min-height: 420px;
  object-fit: cover;
}

.news-lead__copy {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 18px;
  padding: clamp(28px, 5vw, 56px);
}

.news-lead h2 {
  margin: 0;
  font-size: clamp(2rem, 4vw, 3.7rem);
  line-height: 1.02;
}

.news-lead h2 a {
  text-decoration: none;
}

.news-lead h2 a:hover {
  color: var(--default-accent);
}

.news-lead p {
  margin: 0;
  color: var(--default-muted);
  line-height: 1.75;
}

.news-content-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 290px;
  gap: 34px;
  margin-top: 34px;
}

.result-summary {
  margin-bottom: 16px;
  color: var(--default-muted);
  font-size: 0.78rem;
}

.result-summary strong {
  color: var(--default-primary);
}

.news-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.news-card {
  overflow: hidden;
  border: 1px solid var(--default-line);
  background: var(--default-surface);
}

.news-card__image {
  display: block;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: var(--default-primary-soft);
}

.news-card__image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 240ms ease;
}

.news-card:hover .news-card__image img {
  transform: scale(1.025);
}

.news-card__copy {
  padding: 18px;
}

.news-card h3 {
  margin: 10px 0 8px;
  font-size: 1.35rem;
  line-height: 1.1;
}

.news-card h3 a {
  text-decoration: none;
}

.news-card h3 a:hover {
  color: var(--default-accent);
}

.news-card p {
  margin: 0;
  color: var(--default-muted);
  font-size: 0.8rem;
  line-height: 1.6;
}

.popular-panel,
.article-aside {
  align-self: start;
  padding: 24px;
  border-top: 4px solid var(--default-primary);
  background: var(--default-surface);
}

.popular-panel h2,
.article-aside h2 {
  margin: 0 0 18px;
  font-size: 1.75rem;
}

.popular-list {
  display: grid;
  border-top: 1px solid var(--default-line);
}

.popular-list a {
  display: grid;
  grid-template-columns: 30px minmax(0, 1fr);
  gap: 10px;
  padding: 13px 0;
  border-bottom: 1px solid var(--default-line);
  color: var(--default-primary);
  text-decoration: none;
}

.popular-list a > span {
  color: var(--default-accent);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 0.8rem;
}

.popular-list strong {
  display: block;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1rem;
  line-height: 1.2;
}

.popular-list small {
  display: block;
  margin-top: 5px;
  color: var(--default-muted);
  font-size: 0.68rem;
}

.popular-empty,
.article-aside__empty {
  color: var(--default-muted);
  font-size: 0.8rem;
  line-height: 1.6;
}

.article-hero {
  padding: 32px 0 48px;
  border-bottom: 1px solid var(--default-line);
  background: var(--default-surface);
}

.article-hero .default-breadcrumb {
  flex-wrap: wrap;
  margin-bottom: 42px;
}

.article-hero h1 {
  max-width: 1080px;
  margin: 20px 0 0;
  font-size: clamp(2.7rem, 7vw, 6.6rem);
  line-height: 0.98;
}

.article-hero > .default-shell > p {
  max-width: 760px;
  margin: 24px 0 0;
  color: var(--default-muted);
  font-size: 1.05rem;
  line-height: 1.75;
}

.article-cover {
  margin-top: 38px;
}

.article-cover img {
  width: 100%;
  max-height: 640px;
  border-radius: 2px 28px 2px 2px;
  object-fit: cover;
}

.article-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: clamp(32px, 7vw, 90px);
  padding-block: 52px 76px;
}

.article-body {
  min-width: 0;
}

.article-content {
  max-width: 760px;
  color: var(--default-text);
  font-size: 1rem;
  line-height: 1.9;
  overflow-wrap: anywhere;
}

.article-content :deep(p),
.article-content :deep(ul),
.article-content :deep(ol),
.article-content :deep(blockquote) {
  margin: 0 0 20px;
}

.article-content :deep(h2),
.article-content :deep(h3) {
  margin: 36px 0 14px;
  line-height: 1.12;
}

.article-content :deep(h2) {
  font-size: 2rem;
}

.article-content :deep(h3) {
  font-size: 1.5rem;
}

.article-content :deep(a) {
  color: var(--default-accent);
  text-underline-offset: 3px;
}

.article-content :deep(img) {
  max-width: 100%;
  height: auto;
  margin: 22px 0;
  border-radius: var(--default-radius);
}

.article-content :deep(blockquote) {
  padding: 18px 22px;
  border-left: 4px solid var(--default-accent);
  background: var(--default-accent-soft);
  color: var(--default-primary);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.2rem;
}

.article-content :deep(ul),
.article-content :deep(ol) {
  padding-left: 22px;
}

.article-body footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 48px;
  padding-top: 22px;
  border-top: 1px solid var(--default-line);
}

.article-aside > div {
  display: grid;
  border-top: 1px solid var(--default-line);
}

.article-aside a {
  display: grid;
  gap: 6px;
  padding: 14px 0;
  border-bottom: 1px solid var(--default-line);
  color: var(--default-primary);
  text-decoration: none;
}

.article-aside a span {
  color: var(--default-accent);
  font-size: 0.68rem;
}

.article-aside a strong {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.05rem;
  line-height: 1.2;
}

@media (max-width: 900px) {
  .news-lead,
  .news-content-grid,
  .article-layout {
    grid-template-columns: 1fr;
  }

  .news-lead__image,
  .news-lead__image img {
    min-height: 320px;
  }

  .popular-panel,
  .article-aside {
    display: none;
  }
}

@media (max-width: 700px) {
  .news-toolbar {
    grid-template-columns: 1fr 1fr;
  }

  .news-search {
    grid-column: 1 / -1;
  }

  .news-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .news-toolbar {
    grid-template-columns: 1fr;
  }

  .news-search {
    grid-column: auto;
  }

  .article-hero h1 {
    font-size: clamp(2.35rem, 14vw, 3.4rem);
  }
}
</style>
