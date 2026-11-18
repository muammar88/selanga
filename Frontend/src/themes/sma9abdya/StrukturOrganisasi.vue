<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { IconCrown, IconPhotoOff } from '@tabler/icons-vue';
import { useSekolahStore } from '@/stores/sekolahStore';
import { LandingService } from '@/service/public/landing';
import { StrukturService } from '@/service/public/struktur';
import Topbar from './components/TopBar.vue';
import HeaderNav from './components/HeaderNav.vue';
import FooterSection from './components/FooterSection.vue';
import FullScreenLoader from '@/components/Loader/FullScreenLoader.vue';
import { API_URL } from '@/config/config';
import PageUnavailable from './components/PageUnavailable.vue';

const sekolahStore = useSekolahStore();
const uuid = sekolahStore.uuid;
const landingData = ref<any>(null);
const strukturList = ref<any[]>([]);
const isPageLoading = ref(true);

onMounted(async () => {
  try {
    const [resLanding, resStruktur] = await Promise.all([
      LandingService.getLandingData(uuid),
      StrukturService.getStruktur(uuid),
    ]);

    landingData.value = resLanding.data;
    strukturList.value = resStruktur.data;
  } catch (err) {
    console.error('Gagal mengambil data:', err);
  } finally {
    isPageLoading.value = false;
  }
});

const imageErrors = ref<Record<string, boolean>>({});

const getImageUrl = (logo: string, sekolahId: number) => {
  if (!logo) return undefined;
  return `${API_URL}/public/sekolah/${sekolahId}/pegawai/${logo}`;
};

const handleImageError = (id: string) => {
  imageErrors.value[id] = true;
};
</script>

<template>
  <FullScreenLoader :show="isPageLoading" />
  <PageUnavailable v-if="!isPageLoading && !landingData" />
  <div
    v-if="landingData"
    class="sma-theme font-poppins text-sma-teks bg-white overflow-x-hidden min-h-screen flex flex-col"
  >
    <Topbar :sekolah="landingData.sekolah" />
    <HeaderNav :sekolah="landingData.sekolah" :ppdb="landingData.ppdb" />

    <main class="flex-1">
      <!-- ── HERO ── -->
      <section
        class="theme-hero relative overflow-hidden py-14 md:py-24"
        style="background: linear-gradient(135deg, #0d4f82 0%, #1a7abf 60%, #3aaee0 100%)"
      >
        <div
          class="absolute inset-0 opacity-[0.05]"
          style="
            background-image: radial-gradient(#fff 1.5px, transparent 1.5px);
            background-size: 32px 32px;
          "
        ></div>

        <div class="max-w-[1200px] mx-auto px-4 md:px-6 relative z-10 text-center">
          <div class="flex items-center justify-center gap-2 text-white/60 text-[13px] mb-6">
            <router-link to="/" class="hover:text-white transition-colors no-underline"
              >Beranda</router-link
            >
            <i class="ti ti-chevron-right text-[10px]"></i>
            <span class="text-white font-medium">Struktur Organisasi</span>
          </div>

          <h1
            class="font-black text-white mb-5 tracking-tight"
            style="font-size: clamp(32px, 6vw, 52px); line-height: 1.1"
          >
            Struktur <span style="color: #f5a94a">Organisasi</span>
          </h1>
          <p
            class="text-white/80 text-[16px] md:text-[18px] leading-relaxed mb-0 max-w-2xl mx-auto"
          >
            Susunan pimpinan dan tenaga kependidikan sekolah yang mendukung tata kelola pendidikan
            yang profesional dan akuntabel.
          </p>
        </div>
      </section>

      <section class="max-w-[1200px] mx-auto px-4 md:px-6 py-16 md:py-24">
        <div v-if="strukturList.length > 0" class="flex flex-col gap-16">
          <!-- PUCUK PIMPINAN (Kepala Sekolah) -->
          <div v-if="strukturList[0]" class="flex justify-center">
            <div class="text-center group">
              <div
                class="inline-block p-1.5 rounded-full bg-gradient-to-tr from-sma-biru to-sma-aksen mb-6 shadow-2xl shadow-sma-biru/20 group-hover:scale-105 transition-transform duration-500"
              >
                <div
                  class="w-40 h-40 md:w-48 md:h-48 rounded-full bg-sma-abu-terang overflow-hidden border-4 border-white flex items-center justify-center"
                >
                  <div
                    v-if="imageErrors['main'] || !strukturList[0].pegawai?.photo"
                    class="flex flex-col items-center text-sma-abu/50"
                  >
                    <IconPhotoOff class="h-10 w-10 mb-2" />
                    <span class="text-xs uppercase font-bold tracking-widest">No Photo</span>
                  </div>
                  <img
                    v-else
                    :src="getImageUrl(strukturList[0].pegawai?.photo, strukturList[0].sekolah_id)"
                    class="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700"
                    @error="handleImageError('main')"
                  />
                </div>
              </div>
              <div class="relative group-hover:scale-[1.02] transition-transform duration-500">
                <!-- Background Decorative Shape -->
                <div
                  class="absolute inset-0 bg-sma-biru/5 rounded-[40px] -rotate-2 scale-105 group-hover:rotate-0 transition-transform duration-700"
                ></div>

                <div
                  class="relative bg-white px-10 py-8 rounded-[35px] shadow-[0_20px_50px_rgba(13,79,130,0.08)] border border-sma-abu overflow-hidden"
                >
                  <!-- Decorative Accent -->
                  <div
                    class="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-sma-aksen/10 to-transparent rounded-bl-full"
                  ></div>

                  <!-- Badge Title -->
                  <div
                    class="inline-flex items-center gap-2 bg-gradient-to-r from-sma-biru to-sma-biru-muda text-white text-[11px] font-black uppercase tracking-[0.15em] px-5 py-2 rounded-full mb-5 shadow-lg shadow-sma-biru/20"
                  >
                    <IconCrown class="text-sma-aksen h-4 w-4" />
                    {{ strukturList[0].title }}
                  </div>

                  <h4 class="text-2xl md:text-3xl font-black text-sma-teks mb-2 tracking-tight">
                    {{ strukturList[0].pegawai?.name || 'Posisi Kosong' }}
                  </h4>

                  <div class="flex items-center justify-center gap-3">
                    <div class="h-[2px] w-8 bg-sma-aksen/30"></div>
                    <p
                      class="text-sma-teks-abu font-bold text-[13px] tracking-widest uppercase mb-0"
                    >
                      NIP. {{ strukturList[0].pegawai?.nip || '-' }}
                    </p>
                    <div class="h-[2px] w-8 bg-sma-aksen/30"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- STAFF / WAKIL (Baris 2) -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div
              v-for="(item, index) in strukturList.slice(1)"
              :key="index"
              class="flex flex-col items-center group"
            >
              <div class="relative mb-6">
                <div
                  class="w-28 h-28 rounded-3xl bg-sma-abu-terang overflow-hidden border-2 border-white shadow-lg group-hover:-translate-y-2 transition-all duration-500 flex items-center justify-center"
                >
                  <div
                    v-if="imageErrors[item.id] || !item.pegawai?.photo"
                    class="flex flex-col items-center text-sma-abu"
                  >
                    <IconPhotoOff class="h-8 w-8" />
                  </div>
                  <img
                    v-else
                    :src="getImageUrl(item.pegawai?.photo, item.sekolah_id)"
                    class="w-full h-full object-cover"
                    @error="handleImageError(item.id)"
                  />
                </div>
                <div
                  class="absolute -bottom-2 -right-2 w-10 h-10 bg-white rounded-2xl shadow-md flex items-center justify-center text-sma-biru"
                >
                  <i class="ti ti-user-star text-xl"></i>
                </div>
              </div>
              <div class="text-center">
                <h5
                  class="text-[13px] font-black text-sma-biru uppercase tracking-wider mb-2 leading-snug"
                >
                  {{ item.title }}
                </h5>
                <p class="text-[15px] font-bold text-sma-teks mb-1 leading-tight">
                  {{ item.pegawai?.name || 'Belum Ditentukan' }}
                </p>
                <p class="text-[11px] text-sma-teks-abu font-medium">
                  NIP. {{ item.pegawai?.nip || '-' }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div
          v-else
          class="text-center py-20 bg-sma-abu-terang rounded-[40px] border-2 border-dashed border-sma-abu"
        >
          <div
            class="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-6 text-sma-abu shadow-inner"
          >
            <i class="ti ti-hierarchy-2 text-4xl"></i>
          </div>
          <h3 class="text-xl font-bold text-sma-teks mb-2">Bagan Belum Tersedia</h3>
          <p class="text-sma-teks-abu text-sm max-w-sm mx-auto">
            Kami sedang memproses digitalisasi struktur organisasi sekolah untuk ditampilkan di
            halaman ini.
          </p>
        </div>
      </section>
    </main>

    <FooterSection :sekolah="landingData?.sekolah" :sosmed="landingData?.sekolah?.meta?.sosmed" />
  </div>
</template>

<style scoped>
.font-black {
  font-weight: 900 !important;
}
</style>
