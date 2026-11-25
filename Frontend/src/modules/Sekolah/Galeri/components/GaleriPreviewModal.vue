<script setup lang="ts">
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import { ref, watch } from 'vue';

const props = defineProps<{
  show: boolean;
  data: {
    title?: string;
    description?: string;
    imagePhoto?: {
      id: number;
      name: string;
      description: string;
      file_path: string;
    }[];
  } | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const API_URL = import.meta.env.VITE_API_URL;
const selectedImageIndex = ref(0);
const mainImageError = ref(false);
const thumbErrors = ref<Record<number, boolean>>({});

const handleThumbError = (index: number) => {
  thumbErrors.value[index] = true;
};

// Reset image index when modal opens
watch(
  () => props.show,
  (isShow) => {
    if (isShow) {
      selectedImageIndex.value = 0;
      mainImageError.value = false;
      thumbErrors.value = {};
    }
  },
);

watch(selectedImageIndex, () => {
  mainImageError.value = false;
});
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="data?.title || 'Preview Galeri'"
    size="max-w-6xl"
    cancel-label="Tutup"
    @close="emit('close')"
    @cancel="emit('close')"
  >
    <!-- Gallery Description -->
    <div class="mb-4 bg-gray-50 p-4 rounded-lg border border-gray-200">
      <p class="font-semibold text-gray-800 text-lg">Deskripsi Galeri</p>
      <p class="text-sm text-gray-600 leading-relaxed">
        {{ data?.description || 'Tidak ada deskripsi galeri.' }}
      </p>
    </div>

    <div class="flex flex-col md:flex-row gap-6">
      <!-- Main Image Area -->
      <div class="flex-1 flex flex-col">
        <div
          class="flex-1 bg-gray-100 rounded-t-xl flex items-center justify-center relative group min-h-[350px] border border-gray-200 overflow-hidden"
        >
          <template v-if="(data?.imagePhoto?.length || 0) > 0">
            <img
              v-if="!mainImageError"
              :src="`${API_URL}${data?.imagePhoto?.[selectedImageIndex].file_path}`"
              class="max-w-full max-h-[60vh] object-contain rounded-lg"
              :alt="data?.imagePhoto?.[selectedImageIndex].name"
              loading="lazy"
              @error="mainImageError = true"
            />
            <div v-else class="flex flex-col items-center justify-center text-blue-500 w-full h-full min-h-[300px]">
              <svg class="w-16 h-16 opacity-60 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3l18 18M15 8h.01M3 6a3 3 0 013-3h12a3 3 0 013 3v12a3 3 0 01-3 3H6a3 3 0 01-3-3V6zm0 10l5-5c.928-.893 2.072-.893 3 0l3 3M14 14l1-1" />
              </svg>
              <span class="text-sm font-semibold tracking-wide">Image Not Found</span>
            </div>

            <!-- Navigation Buttons -->
            <button
              type="button"
              v-if="selectedImageIndex > 0"
              @click="selectedImageIndex--"
              class="absolute left-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white p-2 rounded-full text-gray-800 shadow-md transition-all"
            >
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>

            <button
              type="button"
              v-if="selectedImageIndex < (data?.imagePhoto?.length || 0) - 1"
              @click="selectedImageIndex++"
              class="absolute right-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white p-2 rounded-full text-gray-800 shadow-md transition-all"
            >
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>
          </template>
          <div v-else class="text-gray-500 italic flex-1 flex items-center justify-center">
            Galeri ini belum memiliki foto.
          </div>
        </div>

        <!-- Photo Metadata Box -->
        <div
          v-if="(data?.imagePhoto?.length || 0) > 0"
          class="bg-white border-x border-b border-gray-200 rounded-b-xl p-4 shadow-sm"
        >
          <h4 class="font-bold text-gray-800 text-lg">
            {{ data?.imagePhoto?.[selectedImageIndex].name }}
          </h4>
          <p class="text-sm text-gray-600 mt-1">
            {{
              data?.imagePhoto?.[selectedImageIndex].description ||
              'Tidak ada keterangan untuk foto ini.'
            }}
          </p>
        </div>
      </div>

      <!-- Thumbnail Sidebar -->
      <div
        v-if="(data?.imagePhoto?.length || 0) > 1"
        class="w-full md:w-48 flex flex-row md:flex-col gap-3 overflow-x-auto overflow-y-hidden md:overflow-x-hidden md:overflow-y-auto max-h-[60vh] pb-2 md:pb-0 md:pr-2 custom-scrollbar"
      >
        <div
          v-for="(photo, index) in data?.imagePhoto"
          :key="photo.id"
          @click="selectedImageIndex = index"
          class="relative w-20 md:w-full h-20 md:h-28 rounded-lg overflow-hidden cursor-pointer shrink-0 border-2 transition-all duration-200"
          :class="
            selectedImageIndex === index
              ? 'border-blue-500 shadow-md scale-95'
              : 'border-transparent opacity-60 hover:opacity-100'
          "
        >
          <img
            v-if="!thumbErrors[index]"
            :src="`${API_URL}${photo.file_path}`"
            class="w-full h-full object-cover"
            loading="lazy"
            @error="handleThumbError(index)"
          />
          <div v-else class="w-full h-full flex items-center justify-center bg-blue-50 text-blue-500" title="Image Not Found">
            <svg class="w-6 h-6 opacity-60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3l18 18M15 8h.01M3 6a3 3 0 013-3h12a3 3 0 013 3v12a3 3 0 01-3 3H6a3 3 0 01-3-3V6zm0 10l5-5c.928-.893 2.072-.893 3 0l3 3M14 14l1-1" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  </BaseFormModal>
</template>
