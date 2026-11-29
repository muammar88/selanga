<template>
  <section id="gallery" class="theme-section relative overflow-hidden bg-sma-biru-tua">
    <div
      class="absolute inset-0 opacity-[0.05]"
      aria-hidden="true"
      style="
        background-image: radial-gradient(#fff 1px, transparent 1px);
        background-size: 30px 30px;
      "
    ></div>
    <div class="theme-container relative">
      <div class="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10">
        <div>
          <span class="section-kicker !text-sma-aksen-muda">
            <i class="ti ti-photo" aria-hidden="true"></i>
            Dokumentasi Kegiatan
          </span>
          <h2 class="section-title !text-white">
            Galeri <span class="text-sma-aksen-muda">Foto</span>
          </h2>
        </div>
        <router-link
          to="/gallery"
          class="inline-flex min-h-10 items-center gap-2 rounded-xl border border-sma-aksen-muda px-4 py-2 text-xs font-bold text-sma-aksen-muda no-underline transition hover:bg-sma-aksen-muda hover:text-sma-biru-tua"
        >
          Semua Foto
          <i class="ti ti-arrow-right" aria-hidden="true"></i>
        </router-link>
      </div>

      <div
        v-if="flatPhotos.length"
        class="mb-7 flex flex-wrap gap-2"
        role="group"
        aria-label="Filter galeri"
      >
        <button
          v-for="tab in tabs"
          :key="tab"
          type="button"
          class="min-h-10 rounded-full border px-4 py-2 text-xs font-semibold transition"
          :class="
            activeTab === tab
              ? 'border-sma-aksen bg-sma-aksen text-sma-teks'
              : 'border-white/20 bg-white/5 text-white/75 hover:border-white/50 hover:text-white'
          "
          :aria-pressed="activeTab === tab"
          @click="activeTab = tab"
        >
          {{ tab }}
        </button>
      </div>

      <div
        v-if="filteredGallery.length"
        class="gallery-masonry grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4"
      >
        <router-link
          v-for="(item, index) in filteredGallery"
          :key="item.id"
          :to="`/gallery/${item.gallery_id}`"
          class="gallery-item group relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 no-underline"
          :class="{ 'col-span-2 row-span-2': index === 0 }"
        >
          <div :class="index === 0 ? 'aspect-[4/3]' : 'aspect-square'">
            <div
              v-if="imageErrors[item.id] || !item.file_path"
              class="flex h-full flex-col items-center justify-center text-white/35"
            >
              <IconPhotoOff class="mb-2 h-8 w-8" aria-hidden="true" />
              <span class="text-[10px] font-bold uppercase tracking-widest"
                >Foto tidak tersedia</span
              >
            </div>
            <img
              v-else
              :src="getImageUrl(item.file_path)"
              :alt="item.name || item.galleryTitle || `Foto ${index + 1}`"
              class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
              @error="handleImageError(item.id)"
            />
          </div>
          <div
            class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-sma-biru-tua via-sma-biru-tua/75 to-transparent p-4 pt-12"
          >
            <p class="line-clamp-2 text-xs font-bold text-white md:text-sm">
              {{ item.name || item.galleryTitle || 'Galeri sekolah' }}
            </p>
          </div>
        </router-link>
      </div>

      <div v-else class="theme-empty border-white/20 bg-white/5 text-white">
        <i class="ti ti-photo-off mb-3 text-4xl text-white/45" aria-hidden="true"></i>
        <h3 class="font-bold !text-white">Belum ada foto</h3>
        <p class="text-sm text-white/60">Dokumentasi kegiatan sekolah akan tampil di sini.</p>
      </div>
    </div>
  </section>
</template>

<script setup>
import { API_URL } from '@/config/config';
import { IconPhotoOff } from '@tabler/icons-vue';
import { computed, ref } from 'vue';

const props = defineProps({
  data: {
    type: Array,
    default: () => [],
  },
});

const activeTab = ref('Semua');
const imageErrors = ref({});

const tabs = computed(() => {
  const categories = ['Semua'];
  props.data.forEach((gallery) => {
    if (gallery.title && !categories.includes(gallery.title)) categories.push(gallery.title);
  });
  return categories;
});

const flatPhotos = computed(() =>
  props.data.flatMap((gallery) =>
    (gallery.imagePhoto || []).map((image) => ({ ...image, galleryTitle: gallery.title })),
  ),
);

const filteredGallery = computed(() => {
  const photos =
    activeTab.value === 'Semua'
      ? flatPhotos.value
      : flatPhotos.value.filter((item) => item.galleryTitle === activeTab.value);
  return photos.slice(0, 8);
});

const handleImageError = (id) => {
  imageErrors.value[id] = true;
};

const getImageUrl = (path) => {
  if (/^https?:\/\//.test(path)) return path;
  return `${API_URL}${path.startsWith('/') ? '' : '/'}${path}`;
};
</script>
