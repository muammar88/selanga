<template>
  <section id="gallery" class="bg-sma-biru-tua py-11 md:py-[72px]">
    <div class="container max-w-[1200px] mx-auto px-4 md:px-6">
      <div
        class="section-header flex flex-wrap md:flex-nowrap gap-3 md:gap-0 items-start md:items-end justify-between mb-10"
      >
        <div>
          <span
            class="section-label inline-block text-[11px] font-bold tracking-[2px] uppercase text-sma-aksen-muda mb-2"
            >📸 Dokumentasi Kegiatan</span
          >
          <h2 class="section-title font-poppins text-2xl md:text-[32px] text-white leading-tight">
            Galeri <span class="text-sma-aksen-muda">Foto</span>
          </h2>
        </div>
        <router-link
          to="/gallery"
          class="lihat-semua text-[13px] text-sma-aksen-muda no-underline font-semibold border-[1.5px] border-sma-aksen-muda py-2 px-[18px] rounded-[20px] transition-all whitespace-nowrap hover:bg-sma-aksen-muda hover:text-sma-biru-tua"
          >Semua Foto</router-link>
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

      <div
        class="gallery-masonry grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 md:gap-[14px]"
        v-if="data && data.length > 0"
      >
        <router-link
          v-for="(item, index) in filteredGallery"
          :key="item.id"
          class="gallery-item rounded-xl overflow-hidden relative cursor-pointer bg-white/10 no-underline"
          :class="item.class"
          :to="`/gallery/${item.gallery_id}`"
        >
          <div
            class="img-wrap w-full pt-[70%] relative overflow-hidden flex items-center justify-center bg-white/5"
            :class="{ 'lg:!pt-[65%]': index === 0 }"
          >
            <div v-if="imageErrors[item.id] || !item.file_path" class="absolute inset-0 flex flex-col items-center justify-center text-white/20">
              <IconPhotoOff class="text-3xl mb-1" />
              <span class="text-[10px] uppercase font-bold">Not Found</span>
            </div>
            <img
              v-else
              :src="getImageUrl(item.file_path)"
              :alt="item.name || item.galleryTitle"
              class="absolute inset-0 w-full h-full object-cover transition-transform duration-[400ms] hover:scale-108"
              @error="handleImageError(item.id)"
            />
          </div>
          <div
            class="hover-overlay absolute inset-0 bg-gradient-to-t from-sma-biru-tua/85 to-transparent opacity-100 lg:opacity-0 transition-opacity duration-300 flex items-end p-4"
          >
            <p class="text-white text-[13px] font-semibold">
              {{ item.name || item.galleryTitle || 'Galeri' }}
            </p>
          </div>
        </router-link>
      </div>
      <div v-else class="text-center py-10 text-white/70 text-sm">Belum ada foto galeri.</div>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { IconPhotoOff } from '@tabler/icons-vue';

const props = defineProps({
  data: {
    type: Array,
    default: () => [],
  },
});

const activeTab = ref('Semua');

const tabs = computed(() => {
  const cats = ['Semua'];
  props.data.forEach((gallery) => {
    if (gallery.title && !cats.includes(gallery.title)) {
      cats.push(gallery.title);
    }
  });
  return cats;
});

const flatPhotos = computed(() => {
  const allPhotos = [];
  props.data.forEach((gallery) => {
    if (gallery.imagePhoto && Array.isArray(gallery.imagePhoto)) {
      gallery.imagePhoto.forEach((img) => {
        allPhotos.push({
          ...img,
          galleryTitle: gallery.title,
        });
      });
    }
  });
  return allPhotos;
});

const filteredGallery = computed(() => {
  const photos = activeTab.value === 'Semua'
    ? flatPhotos.value
    : flatPhotos.value.filter((item) => item.galleryTitle === activeTab.value);

  return photos.slice(0, 8); // Limit to 8 items on home
});

const imageErrors = ref({});

const handleImageError = (id) => {
  imageErrors.value[id] = true;
};

const getImageUrl = (file_path) => {
  if (!file_path) return null;
  if (file_path.startsWith('http')) return file_path;
  return import.meta.env.VITE_API_URL + file_path;
};
</script>

<style scoped>
.gallery-item:hover .hover-overlay {
  @apply lg:opacity-100;
}
.scale-108 {
  transform: scale(1.08);
}
</style>
