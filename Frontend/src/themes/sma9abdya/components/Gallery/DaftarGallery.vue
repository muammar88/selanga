<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { GalleryService } from '@/service/public/gallery';
import GalleryCard from './GalleryCard.vue';

const props = defineProps<{
  uuid: string;
}>();

const galleryList = ref<any[]>([]);
const totalData = ref(0);
const currentPage = ref(1);
const limit = ref(9); // 3x3 grid
const isLoading = ref(true);

const totalPages = computed(() => Math.ceil(totalData.value / limit.value));

const fetchData = async () => {
  isLoading.value = true;
  try {
    const params = {
      page: currentPage.value,
      limit: limit.value,
    };
    const response = await GalleryService.getList(props.uuid, params);
    const result = response.data;
    galleryList.value = result.list || [];
    totalData.value = result.totalData || 0;
  } catch (error) {
    console.error('Failed to fetch gallery:', error);
    galleryList.value = [];
    totalData.value = 0;
  } finally {
    isLoading.value = false;
  }
};

const changePage = (page: number) => {
  if (page < 1 || page > totalPages.value) return;
  currentPage.value = page;
  fetchData();
  window.scrollTo({ top: 400, behavior: 'smooth' });
};

onMounted(() => {
  fetchData();
});
</script>

<template>
  <div class="bg-sma-abu-terang min-h-screen">
    <!-- ── HERO ── -->
    <section
      class="theme-hero relative overflow-hidden py-14 md:py-24"
      style="background: linear-gradient(135deg, #0d4f82 0%, #1a7abf 60%, #3aaee0 100%)"
    >
      <div
        class="absolute inset-0 opacity-[0.06]"
        style="
          background-image: radial-gradient(#fff 1.5px, transparent 1.5px);
          background-size: 40px 40px;
        "
      ></div>

      <div
        class="absolute -top-32 -right-24 w-96 h-96 rounded-full opacity-[0.07] bg-white animate-pulse"
      ></div>
      <div
        class="absolute -bottom-20 left-[4%] w-72 h-72 rounded-full opacity-[0.07] bg-white"
        style="animation: pulse 10s infinite"
      ></div>

      <div class="max-w-[1200px] mx-auto px-4 md:px-6 relative z-10 text-center">
        <div class="flex items-center justify-center gap-2 text-white/60 text-[13px] mb-6">
          <router-link to="/" class="hover:text-white transition-colors no-underline"
            >Beranda</router-link
          >
          <i class="ti ti-chevron-right text-[10px]"></i>
          <span class="text-white font-medium">Galeri</span>
        </div>

        <h1
          class="font-black text-white mb-5 tracking-tight"
          style="font-size: clamp(32px, 6vw, 56px); line-height: 1.1"
        >
          Galeri <span style="color: #f5a94a">Kegiatan</span>
        </h1>
        <p class="text-white/80 text-[16px] md:text-[18px] leading-relaxed mb-0 max-w-2xl mx-auto">
          Dokumentasi momen-momen berharga dan aktivitas seru di lingkungan sekolah kami.
        </p>
      </div>
    </section>

    <!-- ── GRID CONTENT ── -->
    <div class="max-w-[1200px] mx-auto px-4 md:px-6 py-12 md:py-20">
      <!-- Loading State -->
      <div v-if="isLoading" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <div
          v-for="i in 6"
          :key="i"
          class="animate-pulse bg-white rounded-3xl h-80 shadow-sm"
        ></div>
      </div>

      <div v-else-if="galleryList.length > 0">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <GalleryCard v-for="item in galleryList" :key="item.id" :gallery="item" :uuid="uuid" />
        </div>

        <!-- Pagination -->
        <div v-if="totalPages > 1" class="flex items-center justify-center gap-3 mt-16">
          <button
            :disabled="currentPage === 1"
            @click="changePage(currentPage - 1)"
            class="w-12 h-12 rounded-2xl flex items-center justify-center border border-sma-abu bg-white text-sma-teks-abu hover:border-sma-biru hover:text-sma-biru transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed shadow-sm"
          >
            <i class="ti ti-chevron-left text-xl"></i>
          </button>

          <button
            v-for="page in totalPages"
            :key="page"
            @click="changePage(page)"
            class="w-12 h-12 rounded-2xl flex items-center justify-center text-[15px] font-bold border transition-all cursor-pointer"
            :class="
              currentPage === page
                ? 'bg-sma-biru text-white border-sma-biru shadow-xl shadow-sma-biru/25 scale-110 z-10'
                : 'text-sma-teks-abu border-sma-abu bg-white hover:border-sma-biru hover:text-sma-biru'
            "
          >
            {{ page }}
          </button>

          <button
            :disabled="currentPage === totalPages"
            @click="changePage(currentPage + 1)"
            class="w-12 h-12 rounded-2xl flex items-center justify-center border border-sma-abu bg-white text-sma-teks-abu hover:border-sma-biru hover:text-sma-biru transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed shadow-sm"
          >
            <i class="ti ti-chevron-right text-xl"></i>
          </button>
        </div>
      </div>

      <!-- Empty State -->
      <div
        v-else
        class="bg-white rounded-[40px] p-16 text-center border border-sma-abu shadow-sm max-w-3xl mx-auto"
      >
        <div
          class="w-24 h-24 bg-sma-abu-terang rounded-3xl flex items-center justify-center mx-auto mb-6 transform -rotate-3"
        >
          <i class="ti ti-photo-off text-4xl text-sma-teks-abu opacity-30"></i>
        </div>
        <h3 class="text-2xl font-black text-sma-teks mb-3">Belum Ada Foto</h3>
        <p class="text-[15px] text-sma-teks-abu mb-0 max-w-sm mx-auto leading-relaxed">
          Saat ini belum ada dokumentasi kegiatan yang diunggah. Silakan kembali lagi nanti.
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes pulse {
  0%,
  100% {
    transform: scale(1);
    opacity: 0.07;
  }
  50% {
    transform: scale(1.05);
    opacity: 0.1;
  }
}
</style>
