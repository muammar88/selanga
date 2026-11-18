<template>
  <div>
    <!-- ── HERO ── -->
    <section
      class="theme-hero py-12 md:py-16 relative overflow-hidden"
      style="background: linear-gradient(135deg, #0d4f82 0%, #1a7abf 60%, #3aaee0 100%)"
    >
      <div
        class="absolute inset-0 opacity-[0.04]"
        style="
          background-image: radial-gradient(#fff 1px, transparent 1px);
          background-size: 28px 28px;
        "
      />
      <div class="absolute -top-20 -right-16 w-64 h-64 rounded-full opacity-[0.07] bg-white" />
      <div class="absolute -bottom-12 left-[5%] w-48 h-48 rounded-full opacity-[0.07] bg-white" />
      <div class="max-w-[1200px] mx-auto px-4 md:px-6 relative z-10">
        <div class="flex items-center gap-2 text-white/55 text-[13px] mb-4">
          <router-link to="/" class="hover:text-white transition-colors no-underline"
            >Beranda</router-link
          >
          <font-awesome-icon icon="fa-solid fa-chevron-right" class="text-xs" />
          <span class="text-white">Berita</span>
        </div>
        <h1 class="font-bold text-white mb-3" style="font-size: clamp(24px, 4vw, 40px)">
          Berita & <span style="color: #f5a94a">Pengumuman</span>
        </h1>
        <p class="text-white/70 text-[14px] leading-relaxed max-w-xl">
          Informasi terkini seputar kegiatan, prestasi, dan pengumuman resmi.
        </p>

        <!-- Search bar inline -->
        <div class="relative max-w-md mt-6">
          <font-awesome-icon
            icon="fa-solid fa-search"
            class="absolute left-4 top-1/2 -translate-y-1/2 text-muted text-[18px] pointer-events-none"
          />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Cari berita..."
            class="w-full pl-11 pr-4 py-3.5 rounded-2xl text-[14px] bg-white outline-none font-sans"
            style="color: #111e2b; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15)"
            @keyup.enter="handleSearch"
          />
        </div>
      </div>
    </section>

    <!-- ── CONTENT ── -->
    <div class="max-w-[1200px] mx-auto px-4 md:px-6 py-10 md:py-14">
      <div class="flex gap-8 items-start">
        <!-- ── Kolom Kiri: Daftar Berita ── -->
        <div class="flex-1 min-w-0">
          <!-- ── Berita Unggulan (hanya di halaman pertama tanpa filter) ── -->
          <template
            v-if="currentPage === 1 && !searchQuery && !selectedTag && unggulanBerita.length > 0"
          >
            <div class="mb-6">
              <div class="flex items-center gap-2 mb-4">
                <span
                  class="text-[11px] font-bold tracking-widest uppercase text-primary-light"
                  style="color: #1a7abf"
                  >⭐ Berita Unggulan</span
                >
              </div>
              <a
                v-for="b in unggulanBerita"
                :key="b.id"
                href="#"
                class="block bg-white rounded-2xl overflow-hidden shadow-sm border mb-4 no-underline text-ink group transition-all hover:-translate-y-1"
                style="border-color: #ddeaf5"
                @click.prevent="bukaBerita(b.slug)"
              >
                <div class="grid grid-cols-1 md:grid-cols-[2fr_3fr]">
                  <div class="relative overflow-hidden bg-gray-100" style="min-height: 200px">
                    <img
                      v-if="b.thumbnail_url && !imageErrors[b.id]"
                      :src="API_URL + b.thumbnail_url"
                      :alt="b.title"
                      class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 absolute inset-0"
                      @error="handleImageError(b.id)"
                    />
                    <div
                      v-else
                      class="w-full h-full absolute inset-0 flex items-center justify-center bg-blue-50 text-blue-300 font-bold text-2xl"
                    >
                      {{ b.title.charAt(0) }}
                    </div>

                    <span
                      v-if="b.berita_tags && b.berita_tags.length > 0"
                      class="absolute top-3 left-3 text-[11px] font-bold text-white px-3 py-1 rounded-full bg-blue-500"
                    >
                      {{ b.berita_tags[0].tag.name }}
                    </span>
                    <span
                      class="absolute top-3 right-3 text-[10px] font-bold text-white px-2.5 py-1 rounded-full"
                      style="background: rgba(240, 123, 26, 0.9)"
                      >⭐ Unggulan</span
                    >
                  </div>
                  <div class="p-5 md:p-6 flex flex-col justify-between">
                    <div>
                      <h2
                        class="font-bold text-[17px] md:text-[19px] text-ink leading-snug mb-2 group-hover:text-blue-600 transition-colors"
                      >
                        {{ b.title }}
                      </h2>
                      <p class="text-gray-500 text-[13px] leading-relaxed line-clamp-3">
                        {{ b.excerpt }}
                      </p>
                    </div>
                    <div class="flex items-center justify-between mt-4 flex-wrap gap-2">
                      <div class="flex items-center gap-3 text-[12px] text-gray-400">
                        <span>📅 {{ formatDate(b.published_at) }}</span>
                        <span v-if="b.author">👤 {{ b.author }}</span>
                        <span>👁 {{ b.views.toLocaleString() }}</span>
                      </div>
                      <span
                        class="text-[13px] font-semibold text-blue-600 group-hover:gap-2 transition-all flex items-center gap-1"
                      >
                        Baca selengkapnya
                        <font-awesome-icon icon="fa-solid fa-arrow-right" class="text-sm" />
                      </span>
                    </div>
                  </div>
                </div>
              </a>
            </div>
          </template>

          <!-- ── Grid Berita Biasa ── -->
          <div class="mb-4 flex items-center justify-between flex-wrap gap-2">
            <div class="text-[13px] text-gray-500">
              Menampilkan <strong class="text-ink">{{ totalData }}</strong> berita
              <span v-if="searchQuery">
                untuk "<em>{{ searchQuery }}</em
                >"</span
              >
              <span v-if="selectedTag">
                dengan tag "<em>#{{ selectedTag }}</em
                >"</span
              >
            </div>
            <select
              v-model="sortMode"
              @change="fetchData"
              class="px-3 py-1.5 rounded-lg text-[12.5px] border outline-none cursor-pointer font-sans"
              style="border-color: #ddeaf5; background: #f2f6fb; color: #4a6078"
            >
              <option value="terbaru">Terbaru</option>
              <option value="terpopuler">Terpopuler</option>
            </select>
          </div>

          <div v-if="isLoading" class="flex justify-center py-10">
            <span class="text-gray-400">Memuat data...</span>
          </div>

          <div v-else-if="beritaList.length === 0" class="text-center py-20 text-gray-400">
            <font-awesome-icon icon="fa-solid fa-news" class="text-5xl block mb-4 opacity-30" />
            <div class="text-[16px] font-semibold text-ink">Tidak ada berita ditemukan</div>
            <div class="text-[13px] mt-1">Coba ubah filter atau kata kunci pencarian</div>
            <button
              class="mt-4 px-5 py-2 rounded-full text-[13px] font-semibold text-blue-600 border border-blue-600 hover:bg-blue-600 hover:text-white transition-all cursor-pointer font-sans"
              @click="resetFilter"
            >
              Reset Filter
            </button>
          </div>

          <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">
            <a
              v-for="b in beritaList"
              :key="b.id"
              href="#"
              class="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 no-underline text-ink group transition-all hover:-translate-y-1 flex flex-col"
              @click.prevent="bukaBerita(b.slug)"
            >
              <!-- Gambar -->
              <div class="relative overflow-hidden bg-gray-100" style="height: 180px">
                <img
                  v-if="b.thumbnail_url && !imageErrors[b.id]"
                  :src="API_URL + b.thumbnail_url"
                  :alt="b.title"
                  class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  @error="handleImageError(b.id)"
                />
                <div
                  v-else
                  class="w-full h-full flex items-center justify-center bg-blue-50 text-blue-300 font-bold text-xl"
                >
                  {{ b.title.charAt(0) }}
                </div>
                <span
                  v-if="b.berita_tags && b.berita_tags.length > 0"
                  class="absolute top-3 left-3 text-[11px] font-bold text-white px-2.5 py-1 rounded-full bg-blue-500"
                >
                  {{ b.berita_tags[0].tag.name }}
                </span>
              </div>
              <!-- Konten -->
              <div class="p-4 flex flex-col flex-1">
                <h3
                  class="font-bold text-[14px] text-ink leading-snug mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors"
                >
                  {{ b.title }}
                </h3>
                <p class="text-gray-500 text-[12.5px] leading-relaxed line-clamp-2 flex-1">
                  {{ b.excerpt }}
                </p>
                <div
                  class="flex items-center justify-between mt-3 pt-3 border-t flex-wrap gap-1"
                  style="border-color: #f2f6fb"
                >
                  <div class="flex items-center gap-2 text-[11.5px] text-gray-400">
                    <span>📅 {{ formatDate(b.published_at) }}</span>
                    <span>👁 {{ b.views.toLocaleString() }}</span>
                  </div>
                  <span class="text-[12px] font-semibold text-blue-600 flex items-center gap-1">
                    Baca <font-awesome-icon icon="fa-solid fa-arrow-right" class="text-xs" />
                  </span>
                </div>
              </div>
            </a>
          </div>

          <!-- Pagination -->
          <div v-if="totalPages > 1" class="flex items-center justify-center gap-2">
            <button
              class="w-9 h-9 rounded-lg flex items-center justify-center border text-gray-400 transition-all hover:border-blue-600 hover:text-blue-600 cursor-pointer font-sans"
              style="border-color: #ddeaf5; background: white"
              :disabled="currentPage === 1"
              @click="changePage(currentPage - 1)"
            >
              <font-awesome-icon icon="fa-solid fa-chevron-left" class="text-xs" />
            </button>
            <button
              v-for="p in totalPages"
              :key="p"
              class="w-9 h-9 rounded-lg flex items-center justify-center text-[13px] font-semibold border transition-all cursor-pointer font-sans"
              :class="
                currentPage === p
                  ? 'text-white border-blue-600 bg-blue-600'
                  : 'text-gray-500 border-gray-200 bg-white hover:border-blue-600 hover:text-blue-600'
              "
              @click="changePage(p)"
            >
              {{ p }}
            </button>
            <button
              class="w-9 h-9 rounded-lg flex items-center justify-center border text-gray-400 transition-all hover:border-blue-600 hover:text-blue-600 cursor-pointer font-sans"
              style="border-color: #ddeaf5; background: white"
              :disabled="currentPage === totalPages"
              @click="changePage(currentPage + 1)"
            >
              <font-awesome-icon icon="fa-solid fa-chevron-right" class="text-xs" />
            </button>
          </div>
        </div>

        <!-- ── Sidebar Kanan ── -->
        <aside class="hidden lg:flex flex-col gap-5 w-[300px] shrink-0">
          <!-- Berita Terpopuler -->
          <div class="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">
            <div class="px-5 py-4 border-b" style="border-color: #ddeaf5">
              <h3 class="font-bold text-[14px] text-ink">🔥 Terpopuler</h3>
            </div>
            <div>
              <div
                v-if="beritaPopuler.length === 0"
                class="p-4 text-center text-[12px] text-gray-400"
              >
                Belum ada data
              </div>
              <a
                v-for="(b, i) in beritaPopuler"
                :key="b.id"
                href="#"
                class="flex gap-3 px-5 py-3.5 border-b last:border-b-0 no-underline text-ink transition-colors hover:bg-gray-50"
                style="border-color: #ddeaf5"
                @click.prevent="bukaBerita(b.slug)"
              >
                <div
                  class="font-extrabold text-[22px] leading-none shrink-0 w-7"
                  :style="i === 0 ? 'color:#f07b1a' : i === 1 ? 'color:#1a7abf' : 'color:#ddeaf5'"
                >
                  {{ i + 1 }}
                </div>
                <div>
                  <div
                    class="text-[12.5px] font-semibold line-clamp-2 leading-snug hover:text-blue-600 transition-colors"
                  >
                    {{ b.title }}
                  </div>
                  <div class="text-[11px] text-gray-400 mt-1">
                    👁 {{ b.views.toLocaleString() }} ·
                    {{ formatDate(b.published_at) }}
                  </div>
                </div>
              </a>
            </div>
          </div>

          <!-- Tags -->
          <div class="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h3 class="font-bold text-[14px] text-ink mb-3">🏷️ Tag</h3>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="tag in allTags"
                :key="tag"
                class="px-3 py-1.5 rounded-full text-[12px] font-medium border transition-all cursor-pointer font-sans"
                :class="
                  selectedTag === tag
                    ? 'text-white border-blue-600 bg-blue-600'
                    : 'text-gray-500 border-gray-200 bg-gray-50 hover:border-blue-600 hover:text-blue-600'
                "
                @click="toggleTag(tag)"
              >
                #{{ tag }}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </div>
</template>

<script setup>
import { API_URL } from '@/config/config';
import { BeritaService } from '@/service/public/berita';
import { useSekolahStore } from '@/stores/sekolahStore';
import { computed, onMounted, ref } from 'vue';

const emit = defineEmits(['buka-detail']);
const sekolahStore = useSekolahStore();

const searchQuery = ref('');
const selectedTag = ref('');
const sortMode = ref('terbaru');
const currentPage = ref(1);
const limit = ref(6);
const totalData = ref(0);

const isLoading = ref(true);
const beritaList = ref([]);
const unggulanBerita = ref([]);
const beritaPopuler = ref([]);
const allTags = ref([]);
const imageErrors = ref({});

const handleImageError = (id) => {
  imageErrors.value[id] = true;
};

const totalPages = computed(() => Math.ceil(totalData.value / limit.value));

onMounted(() => {
  fetchData();
});

async function fetchData() {
  isLoading.value = true;
  try {
    const params = {
      page: currentPage.value,
      limit: limit.value,
      sort: sortMode.value,
    };
    if (searchQuery.value.trim()) params.search = searchQuery.value;
    if (selectedTag.value) params.tag = selectedTag.value;

    const res = await BeritaService.getList(sekolahStore.uuid, params);
    const data = res.data;

    beritaList.value = data.list;
    totalData.value = data.total;

    // Unggulan and populer generally loaded mostly from the first request or global context
    // but the backend handles supplying it on page 1
    if (data.unggulan) unggulanBerita.value = data.unggulan;
    if (data.populer) beritaPopuler.value = data.populer;

    // Extract unique tags from current data (Ideally tags should be a separate endpoint, but we can aggregate here for now)
    extractTags(data.list);
    if (data.unggulan) extractTags(data.unggulan);
    if (data.populer) extractTags(data.populer);
  } catch (error) {
    console.error('Error fetching berita:', error);
  } finally {
    isLoading.value = false;
  }
}

function extractTags(list) {
  list.forEach((b) => {
    if (b.berita_tags) {
      b.berita_tags.forEach((bt) => {
        if (!allTags.value.includes(bt.tag.name)) {
          allTags.value.push(bt.tag.name);
        }
      });
    }
  });
}

function handleSearch() {
  currentPage.value = 1;
  fetchData();
}

function changePage(page) {
  currentPage.value = page;
  fetchData();
  scrollTop();
}

function toggleTag(tag) {
  selectedTag.value = selectedTag.value === tag ? '' : tag;
  currentPage.value = 1;
  fetchData();
  scrollTop();
}

function resetFilter() {
  searchQuery.value = '';
  selectedTag.value = '';
  sortMode.value = 'terbaru';
  currentPage.value = 1;
  fetchData();
}

function scrollTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function bukaBerita(slug) {
  emit('buka-detail', slug);
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
}
</script>
