<script setup lang="ts">
import { ref } from 'vue';
import { API_URL } from '@/config/config';
import { IconPhotoOff, IconPhotoSearch } from '@tabler/icons-vue';

const props = defineProps<{
  gallery: any;
  uuid: string;
}>();

const imageError = ref(false);
const handleImageError = () => {
  imageError.value = true;
};

const coverImage = props.gallery.imagePhoto?.[0]?.file_path || null;
</script>

<template>
  <router-link
    :to="`/gallery/${gallery.id}`"
    class="gallery-card bg-white rounded-3xl overflow-hidden shadow-card transition-all duration-500 hover:-translate-y-2 hover:shadow-xl group no-underline"
  >
    <div class="relative aspect-[4/3] overflow-hidden bg-sma-abu-terang">
      <div v-if="imageError || !coverImage" class="w-full h-full flex flex-col items-center justify-center text-white/20">
        <IconPhotoOff class="h-12 w-12 mb-2" />
        <span class="text-xs uppercase font-bold text-sma-teks-abu">Not Found</span>
      </div>
      <img
        v-else
        :src="coverImage.startsWith('http') ? coverImage : `${API_URL}${coverImage}`"
        :alt="gallery.title"
        class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        @error="handleImageError"
      />
      <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-6">
        <span class="text-white text-sm font-bold flex items-center gap-2">
          <IconPhotoSearch class="h-5 w-5" /> Lihat Album
        </span>
      </div>
      <div class="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-xl shadow-sm">
        <span class="text-[11px] font-bold text-sma-biru flex items-center gap-1.5">
          <i class="ti ti-photo text-[14px]"></i> {{ gallery._count?.imagePhoto || 0 }} Foto
        </span>
      </div>
    </div>
    
    <div class="p-6">
      <h3 class="text-lg font-bold text-sma-teks mb-2 group-hover:text-sma-biru transition-colors line-clamp-1">
        {{ gallery.title }}
      </h3>
      <p class="text-[13px] text-sma-teks-abu line-clamp-2 leading-relaxed">
        {{ gallery.description || 'Tidak ada deskripsi' }}
      </p>
    </div>
  </router-link>
</template>

<style scoped>
.shadow-card {
  box-shadow: 0 4px 20px rgba(13, 79, 130, 0.05);
}
.gallery-card:hover {
  box-shadow: 0 15px 35px rgba(13, 79, 130, 0.12);
}
</style>
