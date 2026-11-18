<script setup lang="ts">
import { nextTick, ref, onMounted, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import { GalleryService } from '@/service/public/gallery';
import { API_URL } from '@/config/config';
import { IconPhotoOff, IconZoomIn } from '@tabler/icons-vue';

const props = defineProps<{
  uuid: string;
}>();

const route = useRoute();
const galleryId = route.params.slug as string;
const gallery = ref<any>(null);
const isLoading = ref(true);
const selectedImage = ref<string | null>(null);
const closeButton = ref<any>(null);
const lightbox = ref<any>(null);
let imageTrigger: any = null;

const imageErrors = ref<Record<number, boolean>>({});
const handleImageError = (id: number) => {
  imageErrors.value[id] = true;
};

const fetchData = async () => {
  isLoading.value = true;
  try {
    const response = await GalleryService.getDetail(props.uuid, galleryId);
    gallery.value = response.data;
  } catch (error) {
    console.error('Failed to fetch gallery detail:', error);
  } finally {
    isLoading.value = false;
  }
};

const openLightbox = async (imagePath: string, event?: any) => {
  imageTrigger = event?.currentTarget || null;
  selectedImage.value = imagePath.startsWith('http') ? imagePath : `${API_URL}${imagePath}`;
  document.body.style.overflow = 'hidden';
  await nextTick();
  closeButton.value?.focus();
};

const closeLightbox = () => {
  selectedImage.value = null;
  document.body.style.overflow = '';
  imageTrigger?.focus();
  imageTrigger = null;
};

const handleKeydown = (event: any) => {
  if (!selectedImage.value) return;
  if (event.key === 'Escape') {
    closeLightbox();
    return;
  }
  if (event.key === 'Tab' && lightbox.value) {
    const focusable = lightbox.value.querySelectorAll(
      'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && event.target === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && event.target === last) {
      event.preventDefault();
      first?.focus();
    }
  }
};

onMounted(() => {
  fetchData();
  document.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown);
  document.body.style.overflow = '';
});
</script>

<template>
  <div class="bg-white min-h-screen">
    <!-- ── LIGHTBOX ── -->
    <Transition name="fade">
      <div
        v-if="selectedImage"
        ref="lightbox"
        class="fixed inset-0 z-[1000] bg-black/95 flex items-center justify-center p-4 md:p-10"
        role="dialog"
        aria-modal="true"
        aria-label="Pratinjau foto galeri"
        @click="closeLightbox"
      >
        <button
          ref="closeButton"
          type="button"
          class="absolute top-6 right-6 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white text-2xl transition hover:bg-white/20"
          aria-label="Tutup pratinjau foto"
        >
          <i class="ti ti-x"></i>
        </button>
        <img
          :src="selectedImage"
          alt="Pratinjau foto galeri"
          class="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
          @click.stop
        />
      </div>
    </Transition>

    <!-- ── HERO / HEADER ── -->
    <section
      class="theme-hero relative overflow-hidden py-14 md:py-20"
      style="background: linear-gradient(135deg, #0d4f82 0%, #1a7abf 60%, #3aaee0 100%)"
    >
      <div
        class="absolute inset-0 opacity-[0.04]"
        style="
          background-image: radial-gradient(#fff 1px, transparent 1px);
          background-size: 24px 24px;
        "
      ></div>

      <div class="max-w-[1200px] mx-auto px-4 md:px-6 relative z-10">
        <div class="flex items-center gap-2 text-white/60 text-[13px] mb-5">
          <router-link to="/" class="hover:text-white transition-colors no-underline"
            >Beranda</router-link
          >
          <i class="ti ti-chevron-right text-[10px]"></i>
          <router-link to="/gallery" class="hover:text-white transition-colors no-underline"
            >Galeri</router-link
          >
          <i class="ti ti-chevron-right text-[10px]"></i>
          <span class="text-white font-medium line-clamp-1">{{
            gallery?.title || 'Detail Album'
          }}</span>
        </div>

        <div v-if="gallery" class="max-w-3xl">
          <h1
            class="font-black text-white mb-4 tracking-tight leading-tight"
            style="font-size: clamp(28px, 5vw, 48px)"
          >
            {{ gallery.title }}
          </h1>
          <p class="text-white/80 text-[15px] md:text-[16px] leading-relaxed">
            {{ gallery.description || 'Tidak ada deskripsi untuk album ini.' }}
          </p>
          <div class="flex items-center gap-4 mt-8">
            <div
              class="bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/10 flex items-center gap-2 text-white text-sm"
            >
              <i class="ti ti-photo text-lg"></i> {{ gallery.imagePhoto?.length || 0 }} Foto
            </div>
            <div
              class="bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/10 flex items-center gap-2 text-white text-sm"
            >
              <i class="ti ti-calendar-event text-lg"></i>
              {{
                new Date(gallery.created_at).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })
              }}
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ── PHOTO GRID ── -->
    <div class="max-w-[1200px] mx-auto px-4 md:px-6 py-12 md:py-20">
      <div v-if="isLoading" class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
        <div
          v-for="i in 8"
          :key="i"
          class="animate-pulse bg-sma-abu-terang rounded-2xl aspect-square"
        ></div>
      </div>

      <div
        v-else-if="gallery?.imagePhoto?.length > 0"
        class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6"
      >
        <div
          v-for="(photo, index) in gallery.imagePhoto"
          :key="photo.id"
          class="group relative aspect-square overflow-hidden rounded-2xl bg-sma-abu-terang cursor-pointer shadow-sm hover:shadow-xl transition-all duration-500"
          role="button"
          tabindex="0"
          :aria-label="`Buka foto ${photo.name || index + 1}`"
          @click="openLightbox(photo.file_path, $event)"
          @keydown.enter="openLightbox(photo.file_path, $event)"
          @keydown.space.prevent="openLightbox(photo.file_path, $event)"
        >
          <div
            v-if="imageErrors[photo.id]"
            class="w-full h-full flex flex-col items-center justify-center text-white/20 bg-sma-abu-terang"
          >
            <IconPhotoOff class="h-10 w-10 mb-2" />
            <span class="text-[10px] uppercase font-bold text-sma-teks-abu">Not Found</span>
          </div>
          <img
            v-else
            :src="
              photo.file_path.startsWith('http') ? photo.file_path : `${API_URL}${photo.file_path}`
            "
            :alt="photo.name || `Foto galeri ${index + 1}`"
            class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
            @error="handleImageError(photo.id)"
          />
          <div
            v-if="!imageErrors[photo.id]"
            class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center"
          >
            <div
              class="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white scale-50 group-hover:scale-100 transition-transform duration-300"
            >
              <IconZoomIn class="h-6 w-6" />
            </div>
          </div>
          <!-- Photo Label (Optional) -->
          <div
            v-if="photo.name && !imageErrors[photo.id]"
            class="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/70 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-300"
          >
            <p class="text-white text-[11px] font-medium line-clamp-1">{{ photo.name }}</p>
          </div>
        </div>
      </div>

      <div v-else class="text-center py-20">
        <div
          class="w-20 h-20 bg-sma-abu-terang rounded-full flex items-center justify-center mx-auto mb-6"
        >
          <IconPhotoOff class="h-8 w-8 text-sma-teks-abu opacity-30" />
        </div>
        <h3 class="text-xl font-bold text-sma-teks mb-2">Album Kosong</h3>
        <p class="text-sma-teks-abu">Belum ada foto yang diunggah ke album ini.</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
