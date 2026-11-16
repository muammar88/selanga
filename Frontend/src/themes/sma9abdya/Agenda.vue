<script setup lang="ts">
import { AgendaService } from '@/service/public/agenda';
import { LandingService } from '@/service/public/landing';
import { useSekolahStore } from '@/stores/sekolahStore';
import { computed, onMounted, ref, watch } from 'vue';
import dayjs from 'dayjs';
import 'dayjs/locale/id';

import FooterSection from './components/FooterSection.vue';
import HeaderNav from './components/HeaderNav.vue';
import Topbar from './components/TopBar.vue';
import FullScreenLoader from '@/components/Loader/FullScreenLoader.vue';

dayjs.locale('id');

const props = defineProps<{ uuid: string }>();
const sekolahStore = useSekolahStore();
const uuid = sekolahStore.uuid;

const agendaList = ref<any[]>([]);
const countByStatus = ref({ semua: 0, mendatang: 0, berlangsung: 0, selesai: 0 });
const totalData = ref(0);
const currentPage = ref(1);
const limit = ref(10);
const totalPages = computed(() => Math.ceil(totalData.value / limit.value));
const isLoading = ref(true);
const isPageLoading = ref(true);
const landingData = ref<any>(null);
const activeFilter = ref<'semua' | 'mendatang' | 'berlangsung' | 'selesai'>('semua');
const searchQuery = ref('');

const fetchData = async () => {
  isLoading.value = true;
  try {
    const params = {
      page: currentPage.value,
      limit: limit.value,
      search: searchQuery.value,
      filter: activeFilter.value !== 'semua' ? activeFilter.value : undefined,
    };
    const res = await AgendaService.getList(uuid, params);
    agendaList.value = res.data?.list || [];
    totalData.value = res.data?.total || 0;
    if (res.data?.countByStatus) {
      countByStatus.value = res.data.countByStatus;
    }
  } catch (e) {
    console.error('Failed to fetch agenda:', e);
    agendaList.value = [];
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
  currentPage.value = page;
  fetchData();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

watch(activeFilter, () => {
  currentPage.value = 1;
  fetchData();
});

onMounted(async () => {
  try {
    const res = await LandingService.getLandingData(uuid);
    landingData.value = res.data;
  } catch (err) {
    console.error('Gagal mengambil data landing page:', err);
  } finally {
    isPageLoading.value = false;
  }
  fetchData();
});

const getStatus = (item: any) => {
  const now = dayjs();
  const start = dayjs(item.start_date);
  const end = item.end_date ? dayjs(item.end_date) : null;

  if (end && now.isAfter(end)) return 'selesai';
  if (now.isBefore(start)) return 'mendatang';
  return 'berlangsung';
};

const getDaysUntil = (item: any) => {
  const now = dayjs().startOf('day');
  const start = dayjs(item.start_date).startOf('day');
  return start.diff(now, 'days');
};

const getDuration = (item: any) => {
  if (!item.end_date) return null;
  const start = dayjs(item.start_date);
  const end = dayjs(item.end_date);
  const hours = end.diff(start, 'hours');
  if (hours >= 24) return `${end.diff(start, 'days')} hari`;
  return `${hours} jam`;
};

const filteredList = computed(() => {
  let list = agendaList.value;
  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase();
    list = list.filter(
      (a) => a.title?.toLowerCase().includes(q) || a.description?.toLowerCase().includes(q),
    );
  }
  if (activeFilter.value !== 'semua') {
    list = list.filter((a) => getStatus(a) === activeFilter.value);
  }
  return list;
});

const nextAgenda = computed(
  () =>
    agendaList.value
      .filter((a) => getStatus(a) === 'mendatang')
      .sort((a, b) => dayjs(a.start_date).diff(dayjs(b.start_date)))[0],
);

const countdown = computed(() => {
  if (!nextAgenda.value) return null;
  const days = getDaysUntil(nextAgenda.value);
  if (days === 0) return 'Hari ini!';
  if (days === 1) return 'Besok';
  return `${days} hari lagi`;
});

const resetFilter = () => {
  searchQuery.value = '';
  activeFilter.value = 'semua';
  currentPage.value = 1;
  fetchData();
};
</script>

<template>
  <FullScreenLoader :show="isPageLoading" />
  <div
    v-if="landingData"
    style="background: #f2f6fb; min-height: 100vh; font-family: 'Satoshi', sans-serif"
  >
    <Topbar :sekolah="landingData.sekolah" />
    <HeaderNav :sekolah="landingData.sekolah" :ppdb="landingData.ppdb" />

    <!-- ── HERO ── -->
    <section
      class="relative overflow-hidden py-12 md:py-16"
      style="background: linear-gradient(135deg, #0d4f82 0%, #1a7abf 60%, #3aaee0 100%)"
    >
      <!-- dot pattern -->
      <div
        class="absolute inset-0 opacity-[0.04]"
        style="
          background-image: radial-gradient(#fff 1px, transparent 1px);
          background-size: 28px 28px;
        "
      ></div>
      <!-- blobs -->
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
          <span class="text-white">Agenda</span>
        </div>
        <h1 class="font-bold text-white mb-3" style="font-size: clamp(24px, 4vw, 40px)">
          Agenda <span style="color: #f5a94a">Sekolah</span>
        </h1>
        <p class="text-white/70 text-[14px] leading-relaxed max-w-xl">
          Jadwal kegiatan resmi sekolah. Selalu up-to-date agar tidak melewatkan momen penting.
        </p>
        <!-- Search -->
        <div class="relative max-w-md mt-6">
          <i
            class="ti ti-search absolute left-4 top-1/2 -translate-y-1/2 text-muted text-[18px] pointer-events-none"
          ></i>
          <input
            type="text"
            v-model="searchQuery"
            @keyup.enter="handleSearch"
            placeholder="Cari agenda..."
            class="w-full pl-11 pr-4 py-3.5 rounded-2xl text-[14px] bg-white outline-none font-sans text-ink"
            style="box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15)"
          />
        </div>
      </div>
    </section>

    <!-- ── CONTENT ── -->
    <div class="max-w-[1200px] mx-auto px-4 md:px-6 py-8 md:py-12">
      <div class="flex gap-8 items-start">
        <!-- ── Main Column ── -->
        <div class="flex-1 min-w-0">
          <!-- Result info -->
          <div class="flex items-center justify-between mb-5 flex-wrap gap-2">
            <p class="text-[13px]" style="color: #4a6078">
              Menampilkan <strong style="color: #111e2b">{{ totalData }}</strong> agenda
            </p>
          </div>

          <!-- Loading Skeleton -->
          <div v-if="isLoading" class="flex flex-col gap-4">
            <div
              v-for="i in 4"
              :key="i"
              class="animate-pulse bg-white rounded-2xl h-28 shadow-sm"
              style="border: 1px solid #ddeaf5"
            ></div>
          </div>

          <!-- Empty state -->
          <div
            v-else-if="filteredList.length === 0"
            class="text-center py-20"
            style="color: #4a6078"
          >
            <i class="ti ti-calendar-off text-5xl block mb-4 opacity-30"></i>
            <div class="text-[16px] font-semibold" style="color: #111e2b">
              Tidak ada agenda ditemukan
            </div>
            <div class="text-[13px] mt-1">Coba ubah kata kunci atau filter</div>
            <button
              @click="
                searchQuery = '';
                activeFilter = 'semua';
              "
              class="mt-4 px-5 py-2 rounded-full text-[13px] font-semibold border cursor-pointer font-sans transition-all hover:opacity-80"
              style="color: #1a7abf; border-color: #1a7abf; background: transparent"
            >
              Reset Filter
            </button>
          </div>

          <!-- Agenda List -->
          <div v-else class="flex flex-col gap-4">
            <div
              v-for="item in agendaList"
              :key="item.id"
              class="bg-white rounded-2xl overflow-hidden transition-all hover:-translate-y-0.5 group"
              :style="{
                boxShadow:
                  getStatus(item) === 'berlangsung'
                    ? '0 4px 24px rgba(26,122,191,0.18), 0 0 0 2px #1a7abf'
                    : '0 2px 12px rgba(13,79,130,0.08)',
                border: '1px solid #ddeaf5',
              }"
            >
              <div class="flex items-stretch gap-0">
                <!-- Left Accent Bar -->
                <div
                  class="w-1.5 shrink-0 rounded-l-2xl"
                  :style="{
                    background:
                      getStatus(item) === 'berlangsung'
                        ? '#1a7abf'
                        : getStatus(item) === 'mendatang'
                          ? '#f07b1a'
                          : '#9ca3af',
                  }"
                ></div>

                <!-- Date Badge -->
                <div
                  class="flex flex-col items-center justify-center px-4 md:px-5 py-4 shrink-0 border-r"
                  style="border-color: #f2f6fb; min-width: 72px"
                >
                  <span
                    class="text-[11px] font-bold uppercase tracking-wider"
                    style="color: #1a7abf"
                  >
                    {{ dayjs(item.start_date).format('MMM') }}
                  </span>
                  <span class="text-[28px] font-black leading-none mt-0.5" style="color: #0d4f82">
                    {{ dayjs(item.start_date).format('D') }}
                  </span>
                  <span class="text-[10px] font-medium mt-0.5" style="color: #4a6078">
                    {{ dayjs(item.start_date).format('YYYY') }}
                  </span>
                </div>

                <!-- Main Content -->
                <div class="flex-1 min-w-0 p-4 md:p-5">
                  <div class="flex items-start justify-between gap-3 mb-2 flex-wrap">
                    <!-- Status Badge -->
                    <span
                      class="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full"
                      :style="{
                        background:
                          getStatus(item) === 'berlangsung'
                            ? 'rgba(26,122,191,0.1)'
                            : getStatus(item) === 'mendatang'
                              ? 'rgba(240,123,26,0.1)'
                              : 'rgba(156,163,175,0.15)',
                        color:
                          getStatus(item) === 'berlangsung'
                            ? '#1a7abf'
                            : getStatus(item) === 'mendatang'
                              ? '#f07b1a'
                              : '#6b7280',
                      }"
                    >
                      <span
                        v-if="getStatus(item) === 'berlangsung'"
                        class="w-1.5 h-1.5 rounded-full animate-pulse"
                        style="background: #1a7abf"
                      ></span>
                      {{
                        getStatus(item) === 'berlangsung'
                          ? 'Sedang Berlangsung'
                          : getStatus(item) === 'mendatang'
                            ? 'Mendatang'
                            : 'Selesai'
                      }}
                    </span>

                    <!-- Day countdown for upcoming -->
                    <span
                      v-if="getStatus(item) === 'mendatang'"
                      class="text-[11px] font-semibold"
                      style="color: #f07b1a"
                    >
                      {{
                        getDaysUntil(item) === 0
                          ? 'Hari ini!'
                          : getDaysUntil(item) === 1
                            ? 'Besok'
                            : `${getDaysUntil(item)} hari lagi`
                      }}
                    </span>
                  </div>

                  <h3
                    class="font-bold text-[15px] md:text-[16px] leading-snug mb-1.5 transition-colors group-hover:text-sma-biru"
                    style="color: #111e2b"
                  >
                    {{ item.title }}
                  </h3>
                  <p
                    v-if="item.description"
                    class="text-[13px] leading-relaxed line-clamp-2 mb-3"
                    style="color: #4a6078"
                  >
                    {{ item.description }}
                  </p>

                  <!-- Meta row -->
                  <div
                    class="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px]"
                    style="color: #4a6078"
                  >
                    <!-- Time -->
                    <span v-if="item.is_all_day" class="flex items-center gap-1.5">
                      <i class="ti ti-sun text-sm" style="color: #1a7abf"></i>
                      Sepanjang hari
                    </span>
                    <span v-else class="flex items-center gap-1.5">
                      <i class="ti ti-clock text-sm" style="color: #1a7abf"></i>
                      {{ dayjs(item.start_date).format('HH:mm') }}
                      <template v-if="item.end_date">
                        — {{ dayjs(item.end_date).format('HH:mm') }} WIB
                      </template>
                    </span>

                    <!-- End date if multi-day -->
                    <span
                      v-if="
                        item.end_date &&
                        dayjs(item.end_date).diff(dayjs(item.start_date), 'days') > 0
                      "
                      class="flex items-center gap-1.5"
                    >
                      <i class="ti ti-calendar-due text-sm" style="color: #1a7abf"></i>
                      s/d {{ dayjs(item.end_date).format('D MMM YYYY') }}
                    </span>

                    <!-- Duration -->
                    <span v-if="getDuration(item)" class="flex items-center gap-1.5">
                      <i class="ti ti-hourglass text-sm" style="color: #f07b1a"></i>
                      {{ getDuration(item) }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Pagination -->
          <div v-if="totalPages > 1" class="flex items-center justify-center gap-2 mt-8">
            <button
              v-if="currentPage > 1"
              @click="changePage(currentPage - 1)"
              class="w-9 h-9 rounded-lg flex items-center justify-center border border-border bg-white text-muted hover:border-primary hover:text-primary transition-all cursor-pointer"
            >
              <i class="ti ti-chevron-left"></i>
            </button>
            <button
              v-for="page in totalPages"
              :key="page"
              @click="changePage(page)"
              class="w-9 h-9 rounded-lg flex items-center justify-center text-[13px] font-semibold border transition-all cursor-pointer"
              :class="
                currentPage === page
                  ? 'bg-primary text-white border-primary'
                  : 'text-muted border-border bg-white hover:border-primary hover:text-primary'
              "
            >
              {{ page }}
            </button>
            <button
              v-if="currentPage < totalPages"
              @click="changePage(currentPage + 1)"
              class="w-9 h-9 rounded-lg flex items-center justify-center border border-border bg-white text-muted hover:border-primary hover:text-primary transition-all cursor-pointer"
            >
              <i class="ti ti-chevron-right"></i>
            </button>
          </div>
        </div>

        <!-- ── Sidebar ── -->
        <aside class="hidden lg:flex flex-col gap-5 w-[280px] shrink-0">
          <!-- Mini Calendar Info -->
          <div
            class="bg-white rounded-2xl overflow-hidden"
            style="border: 1px solid #ddeaf5; box-shadow: 0 2px 12px rgba(13, 79, 130, 0.07)"
          >
            <div class="px-5 pt-5 pb-3">
              <div
                class="text-[11px] font-bold uppercase tracking-widest mb-1"
                style="color: #1a7abf"
              >
                Bulan Ini
              </div>
              <div class="text-[20px] font-black" style="color: #0d4f82">
                {{ dayjs().format('MMMM YYYY') }}
              </div>
            </div>
            <div class="border-t px-5 py-4 flex flex-col gap-3" style="border-color: #f2f6fb">
              <div class="flex justify-between text-[13px]">
                <span style="color: #4a6078">Total Agenda</span>
                <span class="font-bold" style="color: #0d4f82">{{ countByStatus.semua }}</span>
              </div>
              <div class="flex justify-between text-[13px]">
                <span style="color: #4a6078">Berlangsung</span>
                <span class="font-bold" style="color: #1a7abf">{{
                  countByStatus.berlangsung
                }}</span>
              </div>
              <div class="flex justify-between text-[13px]">
                <span style="color: #4a6078">Mendatang</span>
                <span class="font-bold" style="color: #f07b1a">{{ countByStatus.mendatang }}</span>
              </div>
              <div class="flex justify-between text-[13px]">
                <span style="color: #4a6078">Selesai</span>
                <span class="font-bold" style="color: #6b7280">{{ countByStatus.selesai }}</span>
              </div>
            </div>
          </div>

          <!-- Upcoming highlight -->
          <div
            v-if="nextAgenda"
            class="rounded-2xl p-5 text-white overflow-hidden relative"
            style="background: linear-gradient(135deg, #0d4f82, #1a7abf)"
          >
            <div
              class="absolute -bottom-6 -right-6 w-28 h-28 rounded-full opacity-10 bg-white"
            ></div>
            <div class="text-[11px] font-bold uppercase tracking-wider text-white/60 mb-1">
              Agenda Berikutnya
            </div>
            <div class="font-bold text-[14px] leading-snug mb-2">{{ nextAgenda.title }}</div>
            <div class="text-white/70 text-[12px] flex items-center gap-1.5 mb-3">
              <i class="ti ti-calendar-event text-sm"></i>
              {{ dayjs(nextAgenda.start_date).format('D MMMM YYYY') }}
            </div>
            <div
              class="inline-flex items-center gap-1.5 text-[12px] font-bold px-3 py-1.5 rounded-full"
              style="background: #f5a94a; color: #0d4f82"
            >
              <i class="ti ti-clock text-xs"></i>
              {{ countdown }}
            </div>
          </div>

          <!-- Legend -->
          <div
            class="bg-white rounded-2xl p-5"
            style="border: 1px solid #ddeaf5; box-shadow: 0 2px 12px rgba(13, 79, 130, 0.07)"
          >
            <div class="text-[13px] font-bold mb-3" style="color: #111e2b">Keterangan Status</div>
            <div class="flex flex-col gap-2.5">
              <div class="flex items-center gap-2.5 text-[12px]" style="color: #4a6078">
                <span class="w-3 h-3 rounded-full shrink-0" style="background: #1a7abf"></span>
                Sedang Berlangsung
              </div>
              <div class="flex items-center gap-2.5 text-[12px]" style="color: #4a6078">
                <span class="w-3 h-3 rounded-full shrink-0" style="background: #f07b1a"></span>
                Akan Datang
              </div>
              <div class="flex items-center gap-2.5 text-[12px]" style="color: #4a6078">
                <span class="w-3 h-3 rounded-full shrink-0 bg-gray-300"></span>
                Selesai
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>

    <FooterSection :sekolah="landingData?.sekolah" :sosmed="landingData?.sekolah?.meta?.sosmed" />
  </div>
</template>

<style scoped>
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.line-clamp-1 {
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
