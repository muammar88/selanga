<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useSekolahStore } from '@/stores/sekolahStore';
import { LandingService } from '@/service/public/landing';
import Topbar from './components/TopBar.vue';
import HeaderNav from './components/HeaderNav.vue';
import FooterSection from './components/FooterSection.vue';
import FullScreenLoader from '@/components/Loader/FullScreenLoader.vue';

const sekolahStore = useSekolahStore();
const uuid = sekolahStore.uuid;
const landingData = ref<any>(null);
const isPageLoading = ref(true);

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
  <div v-if="landingData" class="font-poppins text-sma-teks bg-white overflow-x-hidden min-h-screen flex flex-col">
    <Topbar :sekolah="landingData.sekolah" />
    <HeaderNav :sekolah="landingData.sekolah" :ppdb="landingData.ppdb" />
    
    <main class="flex-1">
      <section class="relative overflow-hidden py-14 md:py-24"
        style="background:linear-gradient(135deg,#0d4f82 0%,#1a7abf 60%,#3aaee0 100%)">
        <div class="max-w-[1200px] mx-auto px-4 md:px-6 relative z-10 text-center">
          <h1 class="font-black text-white mb-5 tracking-tight" style="font-size:clamp(32px,6vw,52px)">
            Profil <span style="color:#f5a94a">Sekolah</span>
          </h1>
          <p class="text-white/80 text-[16px] md:text-[18px] max-w-2xl mx-auto">
            Mengenal lebih dekat SMAN 9 Abdya, institusi pendidikan yang berdedikasi mencetak generasi unggul.
          </p>
        </div>
      </section>

      <section class="max-w-[900px] mx-auto px-4 md:px-6 py-16 md:py-24">
        <div class="bg-white rounded-[40px] p-8 md:p-14 shadow-xl border border-sma-abu">
          <h2 class="text-2xl font-bold text-sma-biru mb-6">Tentang Kami</h2>
          <div class="text-sma-teks-abu leading-relaxed space-y-4">
             <p v-if="landingData.sekolah.description">{{ landingData.sekolah.description }}</p>
             <p v-else>SMAN 9 Aceh Barat Daya adalah lembaga pendidikan menengah atas yang berkomitmen untuk memberikan layanan pendidikan terbaik bagi putra-putri daerah. Dengan dukungan fasilitas yang memadai dan tenaga pengajar profesional, kami terus berupaya menciptakan lingkungan belajar yang inspiratif.</p>
             
             <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mt-10">
               <div class="bg-sma-abu-terang p-6 rounded-2xl">
                 <h4 class="font-bold text-sma-biru mb-2">Alamat</h4>
                 <p class="text-sm">{{ landingData.sekolah.alamat }}</p>
               </div>
               <div class="bg-sma-abu-terang p-6 rounded-2xl">
                 <h4 class="font-bold text-sma-biru mb-2">Kabupaten/Kota</h4>
                 <p class="text-sm">{{ landingData.sekolah.kabupaten_kota }}</p>
               </div>
             </div>
          </div>
        </div>
      </section>
    </main>

    <FooterSection
      :sekolah="landingData?.sekolah"
      :sosmed="landingData?.sekolah?.meta?.sosmed"
    />
  </div>
</template>
