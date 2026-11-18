<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { PengumumanService } from '@/service/public/pengumuman';
import PengumumanCard from './PengumumanCard.vue';

const props = defineProps<{
  uuid: string;
}>();

const pengumumanList = ref<any[]>([]);
const totalData = ref(0);
const currentPage = ref(1);
const limit = ref(10);
const searchQuery = ref('');
const isLoading = ref(true);

const totalPages = computed(() => Math.ceil(totalData.value / limit.value));

const fetchData = async () => {
  isLoading.value = true;
  try {
    const params = {
      page: currentPage.value,
      limit: limit.value,
      search: searchQuery.value,
    };
    const response = await PengumumanService.getList(props.uuid, params);
    // Backend returns { data: { list, totalData, totalPage, ... } }
    // Frontend service returns response.data
    const result = response.data;
    pengumumanList.value = result.list || [];
    totalData.value = result.totalData || 0;
  } catch (error) {
    console.error('Failed to fetch pengumuman:', error);
    pengumumanList.value = [];
    totalData.value = 0;
  } finally {
    isLoading.value = false;
  }
};

const handleSearch = () => {
  currentPage.value = 1;
  fetchData();
};

const changePage = (page: number) => {
  if (page < 1 || page > totalPages.value) return;
  currentPage.value = page;
  fetchData();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

const resetFilter = () => {
  searchQuery.value = '';
  currentPage.value = 1;
  fetchData();
};

onMounted(() => {
  fetchData();
});
</script>

<template>
  <div class="bg-sma-abu-terang min-h-screen">
    <!-- ── HERO ── -->
    <section
      class="theme-hero relative overflow-hidden py-12 md:py-16"
      style="background: linear-gradient(135deg, #0d4f82 0%, #1a7abf 60%, #3aaee0 100%)"
    >
      <div
        class="absolute inset-0 opacity-[0.04]"
        style="
          background-image: radial-gradient(#fff 1px, transparent 1px);
          background-size: 28px 28px;
        "
      ></div>
      <div class="absolute -top-20 -right-16 w-72 h-72 rounded-full opacity-[0.07] bg-white"></div>
      <div
        class="absolute -bottom-12 left-[4%] w-52 h-52 rounded-full opacity-[0.07] bg-white"
      ></div>

      <div class="max-w-[1200px] mx-auto px-4 md:px-6 relative z-10">
        <div class="flex items-center gap-2 text-white/55 text-[12.5px] mb-4">
          <router-link to="/" class="hover:text-white transition-colors no-underline"
            >Beranda</router-link
          >
          <i class="ti ti-chevron-right text-xs"></i>
          <span class="text-white">Pengumuman</span>
        </div>
        <h1 class="font-bold text-white mb-3" style="font-size: clamp(24px, 4vw, 40px)">
          Pengumuman <span style="color: #f5a94a">Sekolah</span>
        </h1>
        <p class="text-white/70 text-[14px] leading-relaxed max-w-xl">
          Informasi resmi dan pengumuman penting dari pihak sekolah untuk seluruh warga sekolah.
        </p>

        <!-- Search Input -->
        <div class="relative max-w-md mt-7">
          <i
            class="ti ti-search absolute left-4 top-1/2 -translate-y-1/2 text-muted text-[18px] pointer-events-none"
          ></i>
          <input
            type="text"
            v-model="searchQuery"
            @keyup.enter="handleSearch"
            placeholder="Cari pengumuman..."
            class="w-full pl-11 pr-4 py-3.5 rounded-2xl text-[14px] bg-white outline-none font-sans text-ink"
            style="box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15)"
          />
        </div>
      </div>
    </section>

    <!-- ── CONTENT ── -->
    <div class="max-w-[1200px] mx-auto px-4 md:px-6 py-10 md:py-14">
      <div class="flex flex-col lg:flex-row gap-8 items-start">
        <!-- ── Main Column ── -->
        <div class="flex-1 min-w-0 w-full">
          <!-- Result Count Info -->
          <div class="flex items-center justify-between mb-6 flex-wrap gap-2">
            <p class="text-[13px] text-sma-teks-abu">
              Menampilkan <strong class="text-sma-teks">{{ pengumumanList.length }}</strong> dari
              <strong class="text-sma-teks">{{ totalData }}</strong> pengumuman
            </p>
          </div>

          <!-- Loading State -->
          <div v-if="isLoading" class="flex flex-col gap-4">
            <div
              v-for="i in 3"
              :key="i"
              class="animate-pulse bg-white rounded-2xl p-6 h-32 shadow-card"
              style="border: 1px solid #ddeaf5"
            ></div>
          </div>

          <!-- List Display -->
          <template v-else>
            <div v-if="pengumumanList.length > 0" class="flex flex-col gap-4">
              <PengumumanCard
                v-for="item in pengumumanList"
                :key="item.id"
                :pengumuman="item"
                :uuid="uuid"
              />
            </div>

            <!-- Empty State -->
            <div
              v-else
              class="bg-white rounded-[32px] p-12 text-center border border-sma-abu shadow-sm"
            >
              <div
                class="w-20 h-20 bg-sma-abu-terang rounded-full flex items-center justify-center mx-auto mb-5"
              >
                <i class="ti ti-speakerphone-off text-3xl text-sma-teks-abu opacity-40"></i>
              </div>
              <h3 class="text-lg font-bold text-sma-teks mb-2">Tidak ada pengumuman</h3>
              <p class="text-sm text-sma-teks-abu mb-6 max-w-xs mx-auto">
                Belum ada pengumuman yang sesuai dengan kriteria pencarian Anda saat ini.
              </p>
              <button
                @click="resetFilter"
                class="px-6 py-2.5 rounded-full text-[13px] font-bold text-sma-biru border border-sma-biru hover:bg-sma-biru hover:text-white transition-all cursor-pointer font-sans"
              >
                Reset Pencarian
              </button>
            </div>

            <!-- Pagination Controls -->
            <div v-if="totalPages > 1" class="flex items-center justify-center gap-2 mt-10">
              <button
                :disabled="currentPage === 1"
                @click="changePage(currentPage - 1)"
                class="w-10 h-10 rounded-xl flex items-center justify-center border border-sma-abu bg-white text-sma-teks-abu hover:border-sma-biru hover:text-sma-biru transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <i class="ti ti-chevron-left"></i>
              </button>

              <button
                v-for="page in totalPages"
                :key="page"
                @click="changePage(page)"
                class="w-10 h-10 rounded-xl flex items-center justify-center text-[14px] font-bold border transition-all cursor-pointer"
                :class="
                  currentPage === page
                    ? 'bg-sma-biru text-white border-sma-biru shadow-lg shadow-sma-biru/20'
                    : 'text-sma-teks-abu border-sma-abu bg-white hover:border-sma-biru hover:text-sma-biru'
                "
              >
                {{ page }}
              </button>

              <button
                :disabled="currentPage === totalPages"
                @click="changePage(currentPage + 1)"
                class="w-10 h-10 rounded-xl flex items-center justify-center border border-sma-abu bg-white text-sma-teks-abu hover:border-sma-biru hover:text-sma-biru transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <i class="ti ti-chevron-right"></i>
              </button>
            </div>
          </template>
        </div>

        <!-- ── Sidebar ── -->
        <aside class="w-full lg:w-[300px] shrink-0 flex flex-col gap-6">
          <div class="bg-white rounded-3xl p-6 border border-sma-abu shadow-sm">
            <h3 class="font-bold text-base text-sma-teks mb-3 flex items-center gap-2">
              <i class="ti ti-info-circle text-sma-biru"></i> Pusat Informasi
            </h3>
            <p class="text-[13px] text-sma-teks-abu leading-relaxed">
              Halaman ini menyajikan informasi resmi, berita singkat, dan instruksi penting dari
              manajemen sekolah untuk seluruh warga sekolah.
            </p>
          </div>

          <div
            class="rounded-3xl p-6 text-white relative overflow-hidden group shadow-lg"
            style="background: linear-gradient(135deg, #0d4f82, #1a7abf)"
          >
            <div
              class="absolute -bottom-8 -right-8 w-32 h-32 rounded-full opacity-10 bg-white group-hover:scale-110 transition-transform"
            ></div>
            <div class="text-sm font-bold mb-2">📬 Butuh Bantuan?</div>
            <p class="text-white/70 text-[12px] leading-relaxed mb-5">
              Hubungi sekretariat sekolah jika Anda memerlukan klarifikasi lebih lanjut mengenai
              pengumuman.
            </p>
            <router-link
              to="/kontak"
              class="flex items-center justify-center gap-2 py-3 rounded-xl text-[13px] font-bold text-white no-underline transition-all hover:brightness-110"
              style="background: #f07b1a"
            >
              <i class="ti ti-phone-call text-sm"></i> Hubungi Kami
            </router-link>
          </div>
        </aside>
      </div>
    </div>
  </div>
</template>

<style scoped>
.shadow-card {
  box-shadow: 0 4px 24px rgba(26, 122, 191, 0.08);
}
.text-ink {
  color: #111e2b;
}
</style>

<style scoped>
.shadow-card {
  box-shadow: 0 4px 24px rgba(26, 122, 191, 0.1);
}
.text-ink {
  color: #111e2b;
}
.text-primary {
  color: #1a7abf;
}
.bg-primary {
  background-color: #1a7abf;
}
</style>
