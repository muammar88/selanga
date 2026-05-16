<template>
  <section id="berita" class="bg-sma-abu-terang py-11 md:py-[72px]">
    <div class="container max-w-[1200px] mx-auto px-4 md:px-6">
      <div
        class="section-header flex flex-wrap md:flex-nowrap gap-3 md:gap-0 items-start md:items-end justify-between mb-10"
      >
        <div>
          <span
            class="section-label inline-block text-[11px] font-bold tracking-[2px] uppercase text-sma-biru-muda mb-2"
            >📰 Informasi Terkini</span
          >
          <h2
            class="section-title font-poppins text-2xl md:text-[32px] text-sma-teks leading-tight"
          >
            Berita
          </h2>
        </div>
        <router-link
          to="/berita"
          class="lihat-semua text-[13px] text-sma-biru no-underline font-semibold border-[1.5px] border-sma-biru py-2 px-[18px] rounded-[20px] transition-all whitespace-nowrap hover:bg-sma-biru hover:text-white"
          >Semua Berita</router-link>
      </div>

      <div
        class="berita-grid grid grid-cols-1 md:grid-cols-[1.6fr_1fr] gap-4 md:gap-6"
        v-if="data && data.length > 0"
      >
        <!-- Berita Utama -->
        <router-link
          v-if="beritaUtama"
          class="berita-utama block bg-white rounded-2xl overflow-hidden shadow-sma-shadow transition-transform duration-300 hover:-translate-y-1 no-underline text-inherit"
          :to="`/berita/${beritaUtama.slug}`"
        >
          <div
            class="gambar h-[180px] md:h-[240px] relative overflow-hidden bg-gradient-to-br from-sma-biru to-sma-biru-muda"
          >
            <img
              v-if="!imageErrors[beritaUtama.id]"
              :src="
                beritaUtama.thumbnail_url
                  ? `${API_URL}${beritaUtama.thumbnail_url}`
                  : 'https://picsum.photos/seed/placeholder/200/150'
              "
              :alt="beritaUtama.title"
              class="w-full h-full object-cover block opacity-90"
              @error="handleImageError(beritaUtama.id)"
            />
            <div
              v-else
              class="w-full h-full flex items-center justify-center bg-sma-biru-muda/20 text-sma-biru font-bold text-2xl p-4 text-center"
            >
              {{ beritaUtama.title }}
            </div>
            <span
              class="kategori-badge absolute top-4 left-4 bg-sma-aksen text-sma-biru-tua text-[11px] font-bold py-1 px-3 rounded-xl uppercase tracking-[.5px]"
              >{{ beritaUtama.berita_tags?.[0]?.tag?.name || 'Berita' }}</span
            >
          </div>
          <div class="isi p-[18px] md:p-6">
            <div class="meta text-xs text-sma-teks-abu mb-2.5 flex flex-wrap gap-1.5 md:gap-4">
              <span>📅 {{ formatDate(beritaUtama.published_at) }}</span>
              <span>👤 {{ beritaUtama.author || 'Admin' }}</span>
              <span>👁 {{ beritaUtama.views || 0 }} dibaca</span>
            </div>
            <h3 class="font-poppins text-[17px] md:text-xl text-sma-teks mb-2.5 leading-[1.35]">
              {{ beritaUtama.title }}
            </h3>
            <p class="text-[13.5px] text-sma-teks-abu leading-[1.65]">
              {{ beritaUtama.excerpt || beritaUtama.title }}
            </p>
          </div>
        </router-link>

        <!-- Berita Kecil -->
        <div class="berita-list flex flex-col gap-3 md:gap-[14px]">
          <router-link
            v-for="berita in beritaKecil"
            :key="berita.id"
            class="berita-kecil bg-white rounded-xl overflow-hidden shadow-sma-shadow flex no-underline text-inherit transition-transform duration-200 hover:translate-x-1"
            :to="`/berita/${berita.slug}`"
          >
            <div
              class="thumb w-[72px] md:w-[100px] min-h-[80px] md:min-h-[90px] shrink-0 bg-gradient-to-br from-sma-biru to-sma-biru-muda relative overflow-hidden"
            >
              <img
                v-if="!imageErrors[berita.id]"
                :src="
                  berita.thumbnail_url
                    ? `${API_URL}${berita.thumbnail_url}`
                    : 'https://picsum.photos/seed/placeholder/200/150'
                "
                :alt="berita.title"
                class="w-full h-full object-cover"
                loading="lazy"
                @error="handleImageError(berita.id)"
              />
              <div
                v-else
                class="w-full h-full flex items-center justify-center bg-sma-biru-muda/20 text-sma-biru font-bold text-[10px] p-2 text-center"
              >
                {{ berita.title.substring(0, 2) }}
              </div>
            </div>
            <div class="isi p-[10px_12px] md:p-[14px_16px] flex-1">
              <div
                class="kategori text-[10px] font-bold text-sma-biru-muda uppercase tracking-[.8px] mb-1"
              >
                {{ berita.berita_tags?.[0]?.tag?.name || 'Berita' }}
              </div>
              <h4
                class="text-[13px] md:text-[13.5px] font-semibold text-sma-teks leading-normal md:leading-[1.4] mb-1.5"
              >
                {{ berita.title }}
              </h4>
              <div class="tgl text-xs md:text-[11px] text-sma-teks-abu">
                📅 {{ formatDate(berita.published_at) }}
              </div>
            </div>
          </router-link>
        </div>
      </div>
      <div v-else class="text-center py-10 text-gray-500 text-sm">Belum ada berita.</div>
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

const handleImageError = (id) => {
  imageErrors.value[id] = true;
};

const beritaUtama = computed(() => props.data[0]);
const beritaKecil = computed(() => props.data.slice(1));

const API_URL = import.meta.env.VITE_API_URL;
</script>

<style scoped>
.shadow-sma-shadow {
  box-shadow: 0 4px 24px rgba(26, 122, 191, 0.12);
}
</style>
