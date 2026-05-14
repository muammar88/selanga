<template>
  <div class="hero relative h-auto md:h-[520px] overflow-hidden" ref="heroRef">
    <div 
      class="hero-slides flex h-full transition-transform duration-700 ease-[cubic-bezier(0.77,0,0.18,1)]"
      :style="{ transform: `translateX(-${slideSkrg * 100}%)` }"
    >
      <!-- Slide 1 -->
      <div class="hero-slide min-w-full h-full relative flex items-center min-h-[calc(100svh-64px)] md:min-h-0 py-10 pb-[60px] md:py-0">
        <div class="bg absolute inset-0 bg-cover bg-center" style="background-image:url('https://picsum.photos/seed/school1/1400/600');"></div>
        <div class="overlay absolute inset-0 bg-gradient-to-r from-sma-biru-tua/85 via-sma-biru-tua/45 to-transparent md:bg-gradient-to-r md:from-sma-biru-tua/85 md:via-sma-biru-tua/45 md:to-transparent bg-[linear-gradient(160deg,rgba(13,79,130,0.7)_0%,rgba(13,79,130,0.92)_100%)] md:bg-none"></div>
        <div class="hero-content relative z-[2] max-w-[1200px] mx-auto px-12 w-full px-5 md:px-12 fade-up">
          <div class="hero-badge inline-block bg-sma-aksen text-sma-biru-tua text-[11px] font-bold tracking-[1.5px] uppercase py-[5px] px-3.5 rounded-[20px] mb-4">🏆 Akreditasi A — Unggul</div>
          <h1 class="font-poppins text-[26px] md:text-[48px] text-white leading-[1.15] max-w-[560px] mb-4 drop-shadow-[0_2px_12px_rgba(0,0,0,0.2)]">Sekolah Terbaik di Selanga, Aceh</h1>
          <p class="text-white/85 text-[13.5px] md:text-base max-w-[440px] mb-[28px] leading-[1.7]">Mewujudkan generasi berakhlak mulia, berprestasi tinggi, dan siap menghadapi tantangan global.</p>
          <div class="hero-btns flex flex-wrap gap-2.5 md:gap-3">
            <router-link to="/ppdb" class="btn-hero-utama">Daftar PPDB 2025</router-link>
            <a href="#" class="btn-hero-outline">Profil Sekolah</a>
          </div>
        </div>
      </div>

      <!-- Slide 2 -->
      <div class="hero-slide min-w-full h-full relative flex items-center min-h-[calc(100svh-64px)] md:min-h-0 py-10 pb-[60px] md:py-0">
        <div class="bg absolute inset-0 bg-cover bg-center" style="background-image:url('https://picsum.photos/seed/classroom/1400/600');"></div>
        <div class="overlay absolute inset-0 bg-gradient-to-r from-sma-biru-tua/85 via-sma-biru-tua/45 to-transparent bg-[linear-gradient(160deg,rgba(13,79,130,0.7)_0%,rgba(13,79,130,0.92)_100%)] md:bg-none"></div>
        <div class="hero-content relative z-[2] max-w-[1200px] mx-auto px-12 w-full px-5 md:px-12">
          <div class="hero-badge inline-block bg-sma-aksen text-sma-biru-tua text-[11px] font-bold tracking-[1.5px] uppercase py-[5px] px-3.5 rounded-[20px] mb-4">📚 Prestasi Akademik 2024</div>
          <h1 class="font-poppins text-[26px] md:text-[48px] text-white leading-[1.15] max-w-[560px] mb-4 drop-shadow-[0_2px_12px_rgba(0,0,0,0.2)]">Juara Olimpiade Sains Nasional Tingkat Provinsi</h1>
          <p class="text-white/85 text-[13.5px] md:text-base max-w-[440px] mb-[28px] leading-[1.7]">Siswa-siswi kami meraih medali emas di bidang Matematika, Fisika, dan Biologi tingkat nasional.</p>
          <div class="hero-btns flex flex-wrap gap-2.5 md:gap-3">
            <a href="#prestasi" class="btn-hero-utama">Lihat Prestasi</a>
            <a href="#berita" class="btn-hero-outline">Baca Berita</a>
          </div>
        </div>
      </div>

      <!-- Slide 3 -->
      <div class="hero-slide min-w-full h-full relative flex items-center min-h-[calc(100svh-64px)] md:min-h-0 py-10 pb-[60px] md:py-0">
        <div class="bg absolute inset-0 bg-cover bg-center" style="background-image:url('https://picsum.photos/seed/students/1400/600');"></div>
        <div class="overlay absolute inset-0 bg-gradient-to-r from-sma-biru-tua/85 via-sma-biru-tua/45 to-transparent bg-[linear-gradient(160deg,rgba(13,79,130,0.7)_0%,rgba(13,79,130,0.92)_100%)] md:bg-none"></div>
        <div class="hero-content relative z-[2] max-w-[1200px] mx-auto px-12 w-full px-5 md:px-12">
          <div class="hero-badge inline-block bg-sma-aksen text-sma-biru-tua text-[11px] font-bold tracking-[1.5px] uppercase py-[5px] px-3.5 rounded-[20px] mb-4">🎓 Ekskul & Kegiatan</div>
          <h1 class="font-poppins text-[26px] md:text-[48px] text-white leading-[1.15] max-w-[560px] mb-4 drop-shadow-[0_2px_12px_rgba(0,0,0,0.2)]">Ekstrakurikuler Beragam untuk Potensi Terbaik</h1>
          <p class="text-white/85 text-[13.5px] md:text-base max-w-[440px] mb-[28px] leading-[1.7]">Lebih dari 20 kegiatan ekskul, dari robotika hingga seni budaya, tersedia untuk mengembangkan bakatmu.</p>
          <div class="hero-btns flex flex-wrap gap-2.5 md:gap-3">
            <a href="#gallery" class="btn-hero-utama">Lihat Galeri</a>
            <a href="#agenda" class="btn-hero-outline">Agenda Sekolah</a>
          </div>
        </div>
      </div>
    </div>

    <button class="hero-arrow kiri hidden md:flex absolute top-1/2 -translate-y-1/2 left-6 bg-white/15 border-none text-white w-11 h-11 rounded-full items-center justify-center text-lg cursor-pointer z-10 transition-colors backdrop-blur-[4px] hover:bg-white/30" @click="geserSlide(-1)">&#8592;</button>
    <button class="hero-arrow kanan hidden md:flex absolute top-1/2 -translate-y-1/2 right-6 bg-white/15 border-none text-white w-11 h-11 rounded-full items-center justify-center text-lg cursor-pointer z-10 transition-colors backdrop-blur-[4px] hover:bg-white/30" @click="geserSlide(1)">&#8594;</button>

    <div class="hero-dots absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 z-10">
      <div 
        v-for="i in totalSlide" 
        :key="i" 
        class="dot w-2 h-2 rounded-full bg-white/50 cursor-pointer transition-all duration-300"
        :class="{ 'aktif bg-sma-aksen w-6 !rounded-[4px]': slideSkrg === i - 1 }"
        @click="keSlide(i - 1)"
      ></div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';

const slideSkrg = ref(0);
const totalSlide = 3;
const heroRef = ref(null);
let intervalId = null;
let touchStartX = 0;

const geserSlide = (arah) => {
  slideSkrg.value = (slideSkrg.value + arah + totalSlide) % totalSlide;
};

const keSlide = (n) => {
  slideSkrg.value = n;
};

const startAutoSlide = () => {
  intervalId = setInterval(() => {
    geserSlide(1);
  }, 5000);
};

const stopAutoSlide = () => {
  if (intervalId) clearInterval(intervalId);
};

onMounted(() => {
  startAutoSlide();
  
  if (heroRef.value) {
    heroRef.value.addEventListener('touchstart', e => {
      touchStartX = e.touches[0].clientX;
    }, { passive: true });

    heroRef.value.addEventListener('touchend', e => {
      const diff = touchStartX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 50) {
        geserSlide(diff > 0 ? 1 : -1);
      }
    }, { passive: true });
  }
});

onUnmounted(() => {
  stopAutoSlide();
});
</script>

<style scoped>
.btn-hero-utama {
  @apply bg-sma-aksen text-sma-biru-tua py-[11px] md:py-[13px] px-[22px] md:px-[28px] rounded-[30px] font-bold text-[13px] md:text-sm no-underline transition-all shadow-[0_3px_14px_rgba(240,123,26,0.4)] hover:bg-sma-aksen-muda hover:-translate-y-[2px];
}

.btn-hero-outline {
  @apply border-2 border-white/60 text-white py-[11px] md:py-[13px] px-[22px] md:px-[28px] rounded-[30px] font-semibold text-[13px] md:text-sm no-underline transition-all hover:bg-white/15 hover:border-white;
}

@keyframes fadeUp {
  from { opacity: 0; transform: translateY(24px); }
  to { opacity: 1; transform: translateY(0); }
}

.fade-up {
  animation: fadeUp .6s ease forwards;
}
</style>
