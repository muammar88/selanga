<template>
  <div>
    <!-- Label -->
    <label v-if="label" :for="id" class="block text-sm font-semibold text-gray-700 mb-2">
      {{ label }}
      <span v-if="required" class="text-red-500">*</span>
    </label>

    <!-- Hidden File Input -->
    <input
      :id="id"
      ref="fileInput"
      type="file"
      :accept="accept"
      :multiple="multiple"
      class="hidden"
      @change="onFileChange"
    />

    <!-- Upload Area -->
    <label
      :for="id"
      class="block w-full text-sm text-gray-700 border-2 border-dashed border-gray-300 rounded-lg p-6 cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all duration-200 text-center"
      :class="{
        'border-red-300 bg-red-50': errorMessage,
        'border-blue-500 bg-blue-50': isDragging,
      }"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="onDrop"
    >
      <div class="flex flex-col items-center space-y-2">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="lucide lucide-cloud-upload w-20 h-20 text-gray-400"
        >
          <path d="M12 13v8" />
          <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
          <path d="m8 17 4-4 4 4" />
        </svg>
        <div>
          <span class="text-blue-600 font-medium">{{ buttonText }}</span>
          <span class="text-gray-500"> atau drag & drop</span>
        </div>
        <p class="text-xs text-gray-500">
          {{ acceptText }}
          <span v-if="maxFiles > 0"> • Maks {{ maxFiles }} file</span>
          <span v-if="maxSizePerFile"> • Maks {{ maxSizePerFile }} KB/file</span>
        </p>
      </div>
    </label>

    <p v-if="errorMessage" class="text-red-500 text-sm mt-2">
      {{ errorMessage }}
    </p>

    <!-- File List with Meta Inputs -->
    <div v-if="modelValue.length > 0" class="mt-4 space-y-4">
      <div
        v-for="(item, index) in modelValue"
        :key="item.id || index"
        class="flex flex-col sm:flex-row gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200"
      >
        <!-- Image Preview -->
        <div
          class="flex-shrink-0 w-full sm:w-32 h-32 bg-gray-200 rounded overflow-hidden relative group"
        >
          <img
            v-if="item.previewUrl && !imageErrors[index]"
            :src="item.previewUrl"
            class="w-full h-full object-cover"
            loading="lazy"
            @error="handleImageError(index)"
          />
          <div v-else-if="item.previewUrl && imageErrors[index]" class="w-full h-full flex flex-col items-center justify-center bg-blue-50 text-blue-500" title="Image Not Found">
            <svg class="w-8 h-8 opacity-60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3l18 18M15 8h.01M3 6a3 3 0 013-3h12a3 3 0 013 3v12a3 3 0 01-3 3H6a3 3 0 01-3-3V6zm0 10l5-5c.928-.893 2.072-.893 3 0l3 3M14 14l1-1" />
            </svg>
          </div>
          <div v-else class="w-full h-full flex items-center justify-center text-gray-400">
            <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              ></path>
            </svg>
          </div>
          <!-- Delete Button -->
          <button
            @click="removeFile(index)"
            type="button"
            class="absolute top-1 right-1 bg-white rounded-full p-1 shadow-sm text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors"
            title="Hapus foto"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M6 18L18 6M6 6l12 12"
              ></path>
            </svg>
          </button>
        </div>

        <!-- Meta Inputs -->
        <div class="flex-1 flex flex-col gap-3">
          <div>
            <label class="block text-xs font-semibold text-gray-600 mb-1"
              >Nama Foto <span class="text-red-500">*</span></label
            >
            <input
              v-model="item.name"
              type="text"
              class="w-full text-sm border-gray-300 rounded-md shadow-sm focus:border-blue-500 focus:ring-blue-500"
              placeholder="Contoh: Foto Bersama"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-gray-600 mb-1">Deskripsi Singkat</label>
            <textarea
              v-model="item.description"
              rows="2"
              class="w-full text-sm border-gray-300 rounded-md shadow-sm focus:border-blue-500 focus:ring-blue-500 resize-none"
              placeholder="Tambahkan keterangan..."
            ></textarea>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

const imageErrors = ref<Record<number, boolean>>({});

const handleImageError = (index: number) => {
  imageErrors.value[index] = true;
};

export interface GalleryPhotoItem {
  id?: number;
  file?: File;
  previewUrl?: string;
  name: string;
  description: string;
}

const props = defineProps({
  modelValue: { type: Array as () => GalleryPhotoItem[], default: () => [] },
  id: { type: String, default: 'gallery-upload' },
  label: { type: String, default: 'Foto Galeri' },
  buttonText: { type: String, default: 'Pilih Foto' },
  accept: { type: String, default: 'image/png, image/jpeg, image/jpg' },
  acceptText: { type: String, default: 'PNG, JPG, JPEG' },
  multiple: { type: Boolean, default: true },
  maxFiles: { type: Number, default: 0 }, // 0 berarti tidak ada batas
  maxSizePerFile: { type: Number, default: 1024 }, // KB
  required: { type: Boolean, default: false },
  error: { type: String, default: '' },
});

const emit = defineEmits<{
  (e: 'update:modelValue', val: GalleryPhotoItem[]): void;
  (e: 'delete-existing', id: number): void;
}>();

const internalError = ref('');
const fileInput = ref<HTMLInputElement | null>(null);
const isDragging = ref(false);

const errorMessage = computed(() => props.error || internalError.value);

function onDrop(e: DragEvent) {
  isDragging.value = false;
  if (e.dataTransfer && e.dataTransfer.files) {
    handleFiles(Array.from(e.dataTransfer.files));
  }
}

function onFileChange(e: Event) {
  const target = e.target as HTMLInputElement;
  if (target.files) {
    handleFiles(Array.from(target.files));
  }
}

function handleFiles(newFiles: File[]) {
  if (newFiles.length === 0) return;

  let currentTotal = props.modelValue.length;
  const updatedList = [...props.modelValue];
  const errors: string[] = [];

  for (const file of newFiles) {
    if (props.maxFiles > 0 && currentTotal >= props.maxFiles) {
      if (!errors.includes(`Maksimal ${props.maxFiles} foto tercapai.`)) {
        errors.push(`Maksimal ${props.maxFiles} foto tercapai.`);
      }
      break;
    }

    // Validasi Tipe File (hanya menerima gambar)
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      errors.push(`"${file.name}" ditolak (format tidak didukung).`);
      continue;
    }

    // Validasi Ukuran File
    const fileSizeKB = Math.round(file.size / 1024);
    if (props.maxSizePerFile > 0 && fileSizeKB > props.maxSizePerFile) {
      errors.push(`"${file.name}" ditolak (terlalu besar, maks ${props.maxSizePerFile} KB).`);
      continue;
    }

    updatedList.push({
      file,
      previewUrl: URL.createObjectURL(file),
      name: '',
      description: '',
    });
    currentTotal++;
  }

  if (errors.length > 0) {
    internalError.value = errors.join(' ');
  } else {
    internalError.value = '';
  }

  if (updatedList.length !== props.modelValue.length) {
    emit('update:modelValue', updatedList);
  }

  if (fileInput.value) fileInput.value.value = '';
}

function removeFile(index: number) {
  const item = props.modelValue[index];
  if (item.id) {
    emit('delete-existing', item.id);
  }
  const updatedList = [...props.modelValue];
  if (updatedList[index].previewUrl && updatedList[index].file) {
    URL.revokeObjectURL(updatedList[index].previewUrl!);
  }
  updatedList.splice(index, 1);
  emit('update:modelValue', updatedList);
  internalError.value = '';
}
</script>
