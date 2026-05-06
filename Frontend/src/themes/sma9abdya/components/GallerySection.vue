<template>
  <section id="gallery" class="bg-sma-biru-tua py-11 md:py-[72px]">
    <div class="container max-w-[1200px] mx-auto px-4 md:px-6">
      <div class="section-header flex flex-wrap md:flex-nowrap gap-3 md:gap-0 items-start md:items-end justify-between mb-10">
        <div>
          <span class="section-label inline-block text-[11px] font-bold tracking-[2px] uppercase text-sma-aksen-muda mb-2">📸 Dokumentasi Kegiatan</span>
          <h2 class="section-title font-poppins text-2xl md:text-[32px] text-white leading-tight">Galeri <span class="text-sma-aksen-muda">Foto</span></h2>
        </div>
        <a href="#" class="lihat-semua text-[13px] text-sma-aksen-muda no-underline font-semibold border-[1.5px] border-sma-aksen-muda py-2 px-[18px] rounded-[20px] transition-all whitespace-nowrap hover:bg-sma-aksen-muda hover:text-sma-biru-tua">Semua Foto →</a>
      </div>

      <div class="gallery-tabs flex flex-wrap gap-1.5 md:gap-2 mb-7 md:mb-[28px]">
        <button 
          v-for="tab in tabs" 
          :key="tab"
          @click="activeTab = tab"
          class="gallery-tab bg-white/10 text-white/70 border-[1.5px] border-white/15 py-1.5 md:py-2 px-3.5 md:px-[18px] rounded-[20px] text-xs md:text-[13px] font-semibold cursor-pointer transition-all font-poppins"
          :class="{ 'aktif !bg-sma-aksen !text-sma-biru-tua !border-sma-aksen': activeTab === tab }"
        >
          {{ tab }}
        </button>
      </div>

      <div class="gallery-masonry grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 md:gap-[14px]">
        <div v-for="(item, index) in filteredGallery" :key="index" 
          class="gallery-item rounded-xl overflow-hidden relative cursor-pointer bg-white/10"
          :class="item.class"
        >
          <div class="img-wrap w-full pt-[70%] relative overflow-hidden" :class="item.aspect">
            <img :src="item.img" :alt="item.caption" class="absolute inset-0 w-full h-full object-cover transition-transform duration-[400ms] hover:scale-108">
          </div>
          <div class="hover-overlay absolute inset-0 bg-gradient-to-t from-sma-biru-tua/85 to-transparent opacity-100 lg:opacity-0 transition-opacity duration-300 flex items-end p-4">
            <p class="text-white text-[13px] font-semibold">{{ item.caption }}</p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed } from 'vue';

const activeTab = ref('Semua');
const tabs = ['Semua', 'Akademik', 'Pramuka', 'Olahraga', 'Seni Budaya', 'PPDB'];

const galleryItems = [
  { img: 'https://picsum.photos/seed/upacara/700/460', caption: '🏫 Upacara Kemerdekaan 17 Agustus 2024', category: 'Semua', class: 'lg:col-span-2 lg:row-span-2', aspect: 'lg:!pt-[65%]' },
  { img: 'https://picsum.photos/seed/labipa/400/280', caption: '🔬 Praktikum Laboratorium IPA', category: 'Akademik' },
  { img: 'https://picsum.photos/seed/futsal/400/280', caption: '⚽ Turnamen Futsal Antar Kelas', category: 'Olahraga' },
  { img: 'https://picsum.photos/seed/pentas/700/280', caption: '🎭 Pentas Seni Akhir Tahun', category: 'Seni Budaya', class: 'lg:col-span-2' },
  { img: 'https://picsum.photos/seed/pramuka/400/280', caption: '🏕 Kemah Pramuka Tingkat Kwartir', category: 'Pramuka' },
  { img: 'https://picsum.photos/seed/wisuda/400/280', caption: '🎓 Wisuda Kelas XII 2024', category: 'Semua' },
  { img: 'https://picsum.photos/seed/lomba/400/280', caption: '💻 Lomba IT & Pemrograman', category: 'Akademik' }
];

const filteredGallery = computed(() => {
  if (activeTab.value === 'Semua') return galleryItems;
  return galleryItems.filter(item => item.category === activeTab.value || item.category === 'Semua');
});
</script>

<style scoped>
.gallery-item:hover .hover-overlay {
  @apply lg:opacity-100;
}
.scale-108 {
  transform: scale(1.08);
}
</style>
