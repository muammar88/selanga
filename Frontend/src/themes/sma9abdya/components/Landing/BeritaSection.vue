<template>
  <section id="berita" class="theme-section bg-sma-abu-terang">
    <div class="theme-container">
      <div class="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10">
        <div>
          <span class="section-kicker">
            <i class="ti ti-news" aria-hidden="true"></i>
            Informasi Terkini
          </span>
          <h2 class="section-title">Berita <span class="text-sma-biru">Sekolah</span></h2>
        </div>
        <router-link to="/berita" class="theme-button-secondary !min-h-10 !px-4 !py-2">
          Semua Berita
          <i class="ti ti-arrow-right" aria-hidden="true"></i>
        </router-link>
      </div>

      <div
        v-if="data?.length"
        class="berita-grid grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(300px,1fr)]"
      >
        <router-link
          v-if="beritaUtama"
          :to="`/berita/${beritaUtama.slug}`"
          class="berita-utama theme-card theme-card-interactive group flex min-h-full flex-col overflow-hidden text-inherit no-underline"
        >
          <div class="relative aspect-[16/9] w-full overflow-hidden bg-sma-biru-tua">
            <img
              v-if="!imageErrors[beritaUtama.id] && beritaUtama.thumbnail_url"
              :src="getImageUrl(beritaUtama.thumbnail_url)"
              :alt="beritaUtama.title"
              class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              @error="handleImageError(beritaUtama.id)"
            />
            <div
              v-else
              class="flex h-full w-full items-center justify-center bg-gradient-to-br from-sma-biru-tua to-sma-biru px-8 text-center text-2xl font-bold text-white/80"
            >
              {{ beritaUtama.title }}
            </div>
            <div
              class="absolute inset-0 bg-gradient-to-t from-sma-biru-tua/55 via-transparent to-transparent"
            ></div>
            <span
              class="absolute left-4 top-4 rounded-full bg-sma-aksen px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.08em] text-sma-teks"
            >
              {{ beritaUtama.berita_tags?.[0]?.tag?.name || 'Berita' }}
            </span>
          </div>
          <div class="flex flex-1 flex-col p-5 md:p-7">
            <div
              class="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium text-sma-teks-abu"
            >
              <span class="inline-flex items-center gap-1.5">
                <i class="ti ti-calendar" aria-hidden="true"></i
                >{{ formatDate(beritaUtama.published_at) }}
              </span>
              <span v-if="beritaUtama.author" class="inline-flex items-center gap-1.5">
                <i class="ti ti-user" aria-hidden="true"></i>{{ beritaUtama.author }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <i class="ti ti-eye" aria-hidden="true"></i>{{ beritaUtama.views || 0 }} dibaca
              </span>
            </div>
            <h3
              class="mb-3 text-xl font-bold leading-snug text-sma-teks transition-colors group-hover:text-sma-biru md:text-2xl"
            >
              {{ beritaUtama.title }}
            </h3>
            <p class="line-clamp-3 text-sm leading-7 text-sma-teks-abu">
              {{ beritaUtama.excerpt || beritaUtama.title }}
            </p>
            <span
              class="mt-auto inline-flex items-center gap-2 pt-5 text-xs font-bold text-sma-biru"
            >
              Baca selengkapnya
              <i
                class="ti ti-arrow-right transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              ></i>
            </span>
          </div>
        </router-link>

        <div class="berita-list flex flex-col gap-3">
          <router-link
            v-for="berita in beritaKecil"
            :key="berita.id"
            :to="`/berita/${berita.slug}`"
            class="berita-kecil theme-card theme-card-interactive group flex min-h-[112px] overflow-hidden text-inherit no-underline"
          >
            <div class="relative w-24 shrink-0 overflow-hidden bg-sma-biru-tua sm:w-28">
              <img
                v-if="!imageErrors[berita.id] && berita.thumbnail_url"
                :src="getImageUrl(berita.thumbnail_url)"
                :alt="berita.title"
                class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
                @error="handleImageError(berita.id)"
              />
              <div
                v-else
                class="flex h-full min-h-[112px] items-center justify-center bg-gradient-to-br from-sma-biru-tua to-sma-biru px-2 text-center text-xs font-bold text-white/75"
              >
                {{ berita.title }}
              </div>
            </div>
            <div class="min-w-0 flex-1 p-4">
              <div
                class="mb-1.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-sma-biru"
              >
                {{ berita.berita_tags?.[0]?.tag?.name || 'Berita' }}
              </div>
              <h4
                class="line-clamp-2 text-[13.5px] font-bold leading-snug text-sma-teks transition-colors group-hover:text-sma-biru"
              >
                {{ berita.title }}
              </h4>
              <div class="mt-2 flex items-center gap-1.5 text-[11px] text-sma-teks-abu">
                <i class="ti ti-calendar" aria-hidden="true"></i
                >{{ formatDate(berita.published_at) }}
              </div>
            </div>
          </router-link>
        </div>
      </div>

      <div v-else class="theme-empty">
        <i class="ti ti-news-off mb-3 text-4xl text-sma-teks-abu" aria-hidden="true"></i>
        <h3 class="font-bold">Belum ada berita</h3>
        <p class="text-sm text-sma-teks-abu">Informasi terbaru sekolah akan tampil di sini.</p>
      </div>
    </div>
  </section>
</template>

<script setup>
import { formatDate } from '@/libs/dateFormatter';
import { computed, ref } from 'vue';

const props = defineProps({
  data: {
    type: Array,
    default: () => [],
  },
});

const imageErrors = ref({});
const API_URL = import.meta.env.VITE_API_URL;

const handleImageError = (id) => {
  imageErrors.value[id] = true;
};

const beritaUtama = computed(() => props.data[0]);
const beritaKecil = computed(() => props.data.slice(1));

const getImageUrl = (path) => {
  if (!path) return '';
  if (/^https?:\/\//.test(path)) return path;
  return `${API_URL}${path.startsWith('/') ? '' : '/'}${path}`;
};
</script>
