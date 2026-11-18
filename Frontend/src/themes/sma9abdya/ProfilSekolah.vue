<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useSekolahStore } from '@/stores/sekolahStore';
import { LandingService } from '@/service/public/landing';
import Topbar from './components/TopBar.vue';
import HeaderNav from './components/HeaderNav.vue';
import FooterSection from './components/FooterSection.vue';
import FullScreenLoader from '@/components/Loader/FullScreenLoader.vue';
import { API_URL } from '@/config/config';
import PageUnavailable from './components/PageUnavailable.vue';

const sekolahStore = useSekolahStore();
const uuid = sekolahStore.uuid;
const landingData = ref<any>(null);
const isPageLoading = ref(true);
const logoError = ref(false);

onMounted(async () => {
  try {
    const res = await LandingService.getLandingData(uuid);
    landingData.value = res.data;
  } catch (err) {
    console.error('Gagal mengambil data landing page:', err);
  } finally {
    isPageLoading.value = false;
  }
});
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
      <section
        class="theme-hero relative overflow-hidden py-14 md:py-24"
        style="background: linear-gradient(135deg, #0d4f82 0%, #1a7abf 60%, #3aaee0 100%)"
      >
        <div class="max-w-[1200px] mx-auto px-4 md:px-6 relative z-10 text-center">
          <h1
            class="font-black text-white mb-5 tracking-tight"
            style="font-size: clamp(32px, 6vw, 52px)"
          >
            Profil <span style="color: #f5a94a">Sekolah</span>
          </h1>
          <p class="text-white/80 text-[16px] md:text-[18px] max-w-2xl mx-auto">
            Mengenal identitas, nilai, dan komitmen sekolah untuk menyelenggarakan pendidikan yang
            bermutu bagi seluruh peserta didik.
          </p>
        </div>
      </section>

      <section class="theme-section max-w-[1100px] mx-auto px-4 md:px-6">
        <div class="theme-card overflow-hidden p-6 md:p-10 lg:p-12">
          <div class="grid grid-cols-1 gap-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
            <div class="flex flex-col items-center text-center lg:items-start lg:text-left">
              <div
                class="flex h-32 w-32 items-center justify-center rounded-2xl border border-sma-abu bg-sma-abu-terang p-4"
              >
                <img
                  v-if="landingData.sekolah.logo && !logoError"
                  :src="`${API_URL}/public/sekolah/logo/${landingData.sekolah.logo}`"
                  :alt="landingData.sekolah.name"
                  class="h-full w-full object-contain"
                  @error="logoError = true"
                />
                <span v-else class="text-4xl font-extrabold text-sma-biru">
                  {{ landingData.sekolah.name?.charAt(0) || 'S' }}
                </span>
              </div>
              <h2 class="mt-5 text-xl font-extrabold text-sma-teks">
                {{ landingData.sekolah.name }}
              </h2>
              <p
                v-if="landingData.sekolah.tagline"
                class="mt-2 text-sm leading-6 text-sma-teks-abu"
              >
                {{ landingData.sekolah.tagline }}
              </p>
            </div>

            <div class="min-w-0">
              <span class="section-kicker">
                <i class="ti ti-school" aria-hidden="true"></i>
                Tentang Kami
              </span>
              <h2 class="section-title">Profil <span class="text-sma-biru">Sekolah</span></h2>
              <p
                v-if="landingData.sekolah.description"
                class="theme-prose mt-5 whitespace-pre-line text-[15px] leading-8"
              >
                {{ landingData.sekolah.description }}
              </p>
              <div v-else class="theme-empty mt-5 !p-6">
                <p class="text-sm">Deskripsi sekolah belum tersedia.</p>
              </div>

              <div class="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div
                  v-if="landingData.sekolah.alamat || landingData.sekolah.meta?.contact?.address"
                  class="rounded-xl bg-sma-abu-terang p-5"
                >
                  <h3
                    class="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sma-biru"
                  >
                    <i class="ti ti-map-pin" aria-hidden="true"></i>Alamat
                  </h3>
                  <p class="text-sm leading-6 text-sma-teks-abu">
                    {{ landingData.sekolah.meta?.contact?.address || landingData.sekolah.alamat }}
                  </p>
                </div>
                <div
                  v-if="landingData.sekolah.kabupaten_kota"
                  class="rounded-xl bg-sma-abu-terang p-5"
                >
                  <h3
                    class="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sma-biru"
                  >
                    <i class="ti ti-building-community" aria-hidden="true"></i>Kabupaten/Kota
                  </h3>
                  <p class="text-sm leading-6 text-sma-teks-abu">
                    {{ landingData.sekolah.kabupaten_kota }}
                  </p>
                </div>
              </div>

              <router-link to="/kontak" class="theme-button-secondary mt-6">
                Hubungi Sekolah
                <i class="ti ti-arrow-right" aria-hidden="true"></i>
              </router-link>
            </div>
          </div>
        </div>
      </section>
    </main>

    <FooterSection :sekolah="landingData?.sekolah" :sosmed="landingData?.sekolah?.meta?.sosmed" />
  </div>
</template>
