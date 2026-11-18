<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import PrestasiCard from './PrestasiCard.vue';

const props = defineProps<{
  data: any[];
}>();

const searchQuery = ref('');
const currentPage = ref(1);
const itemsPerPage = 6; // Menampilkan 6 item per halaman

const filteredPrestasi = computed(() => {
  if (!props.data) return [];
  let list = props.data;

  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase();
    list = list.filter(
      (p) =>
        p.title?.toLowerCase().includes(q) ||
        p.desc?.toLowerCase().includes(q) ||
        p.year?.toString().includes(q),
    );
  }

  return list;
});

const totalPages = computed(() => Math.ceil(filteredPrestasi.value.length / itemsPerPage));

const paginatedPrestasi = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage;
  const end = start + itemsPerPage;
  return filteredPrestasi.value.slice(start, end);
});

const changePage = (page: number) => {
  if (page < 1 || page > totalPages.value) return;
  currentPage.value = page;
  window.scrollTo({ top: 400, behavior: 'smooth' });
};

const resetFilter = () => {
  searchQuery.value = '';
  currentPage.value = 1;
};

// Reset ke halaman 1 jika mencari
watch(searchQuery, () => {
  currentPage.value = 1;
});
</script>

<template>
  <div class="bg-sma-abu-terang min-h-screen">
    <!-- ── HERO ── -->
    <section
      class="theme-hero relative overflow-hidden py-14 md:py-20"
      style="background: linear-gradient(135deg, #0d4f82 0%, #1a7abf 60%, #3aaee0 100%)"
    >
      <div
        class="absolute inset-0 opacity-[0.05]"
        style="
          background-image: radial-gradient(#fff 1px, transparent 1px);
          background-size: 32px 32px;
        "
      ></div>

      <!-- Animated blobs -->
      <div
        class="absolute -top-24 -right-20 w-80 h-80 rounded-full opacity-[0.08] bg-white animate-pulse"
      ></div>
      <div
        class="absolute -bottom-16 left-[5%] w-64 h-64 rounded-full opacity-[0.08] bg-white"
        style="animation: pulse 8s infinite"
      ></div>

      <div class="max-w-[1200px] mx-auto px-4 md:px-6 relative z-10">
        <div class="flex items-center gap-2 text-white/60 text-[13px] mb-5">
          <router-link to="/" class="hover:text-white transition-colors no-underline"
            >Beranda</router-link
          >
          <i class="ti ti-chevron-right text-[10px]"></i>
          <span class="text-white font-medium">Prestasi</span>
        </div>

        <div class="max-w-2xl">
          <h1
            class="font-black text-white mb-4 tracking-tight"
            style="font-size: clamp(32px, 5vw, 52px); line-height: 1.1"
          >
            Prestasi <span style="color: #f5a94a">Siswa</span>
          </h1>
          <p class="text-white/75 text-[15px] md:text-[16px] leading-relaxed mb-10">
            Daftar pencapaian luar biasa dan dedikasi tinggi dari putra-putri terbaik sekolah kami
            dalam mengharumkan nama almamater.
          </p>

          <!-- Search Box -->
          <div class="relative max-w-lg group">
            <i
              class="ti ti-search absolute left-5 top-1/2 -translate-y-1/2 text-muted text-[22px] group-focus-within:text-sma-biru transition-colors pointer-events-none"
            ></i>
            <input
              type="text"
              v-model="searchQuery"
              placeholder="Cari prestasi, tahun, atau kategori..."
              class="w-full pl-14 pr-6 py-4.5 rounded-2xl text-[15px] bg-white outline-none font-sans text-[#111e2b] shadow-2xl transition-all focus:ring-4 focus:ring-white/20"
              style="box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15)"
            />
          </div>
        </div>
      </div>
    </section>

    <!-- ── GRID CONTENT ── -->
    <div class="max-w-[1200px] mx-auto px-4 md:px-6 py-12 md:py-20">
      <div v-if="paginatedPrestasi.length > 0">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          <PrestasiCard v-for="(item, index) in paginatedPrestasi" :key="index" :prestasi="item" />
        </div>

        <!-- Pagination Controls -->
        <div v-if="totalPages > 1" class="flex items-center justify-center gap-2 mt-16">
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
          class="w-24 h-24 bg-sma-abu-terang rounded-3xl flex items-center justify-center mx-auto mb-6 transform rotate-6"
        >
          <i class="ti ti-trophy-off text-4xl text-sma-teks-abu opacity-30"></i>
        </div>
        <h3 class="text-2xl font-black text-sma-teks mb-3">Belum Ada Data</h3>
        <p class="text-[15px] text-sma-teks-abu mb-8 max-w-sm mx-auto leading-relaxed">
          Kami tidak menemukan prestasi yang sesuai dengan pencarian Anda. Coba kata kunci lain atau
          reset filter.
        </p>
        <button
          @click="resetFilter"
          class="px-8 py-3.5 rounded-2xl text-[14px] font-bold text-white bg-sma-biru hover:bg-sma-biru-tua shadow-lg shadow-sma-biru/20 transition-all cursor-pointer"
        >
          Tampilkan Semua Prestasi
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.py-4\.5 {
  padding-top: 1.125rem;
  padding-bottom: 1.125rem;
}

@keyframes pulse {
  0%,
  100% {
    transform: scale(1);
    opacity: 0.08;
  }
  50% {
    transform: scale(1.1);
    opacity: 0.12;
  }
}
</style>
