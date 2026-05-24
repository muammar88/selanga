<script setup lang="ts">
import { ref, watch } from 'vue';
import BaseFormModal from '@/components/Modal/Form.vue';
import { useNotification } from '@/composables/useNotification';
import Notification from '@/components/Modal/Notification.vue';
import { ppdbService } from '@/service/sekolah/ppdb';
import IconUpload from '@/components/Icons/IconUpload.vue';

const { displayNotification, showNotification, notificationType, notificationMessage, hideNotification } = useNotification();

const props = defineProps<{
  show: boolean;
  ppdbId: number | null;
  existingPdfUrl?: string | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'success'): void;
}>();

const isSubmitting = ref(false);
const selectedFile = ref<File | null>(null);
const fileError = ref<string | null>(null);

watch(
  () => props.show,
  (isShow) => {
    if (isShow) {
      selectedFile.value = null;
      fileError.value = null;
    }
  }
);

const handleFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    const file = target.files[0];
    
    if (file.type !== 'application/pdf') {
      fileError.value = 'File harus berformat PDF';
      selectedFile.value = null;
      return;
    }

    if (file.size > 1024 * 1024) { // 1 MB
      fileError.value = 'Ukuran file maksimal 1 MB';
      selectedFile.value = null;
      return;
    }

    fileError.value = null;
    selectedFile.value = file;
  }
};

const handleSubmit = async () => {
  if (!props.ppdbId) return;

  if (!selectedFile.value) {
    fileError.value = 'Silakan pilih file PDF terlebih dahulu';
    return;
  }

  isSubmitting.value = true;
  try {
    await ppdbService.uploadSyaratPdf(props.ppdbId, selectedFile.value);
    displayNotification('File persyaratan berhasil diunggah', 'success');
    emit('success');
    emit('close');
  } catch (error: any) {
    console.error('Submit error:', error);
    const msg = error?.response?.data?.message || 'Gagal mengunggah file';
    displayNotification(msg, 'error');
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    title="Upload File Persyaratan (PDF)"
    size="max-w-md"
    :loading="isSubmitting"
    submit-label="Unggah"
    @close="emit('close')"
    @cancel="emit('close')"
    @submit="handleSubmit"
  >
    <div class="space-y-4">
      <div v-if="existingPdfUrl" class="bg-blue-50 text-blue-800 text-sm p-3 rounded-lg flex justify-between items-center border border-blue-100">
        <div>
          <span class="font-semibold block">File Saat Ini:</span>
          Terdapat file PDF yang sudah diunggah sebelumnya.
        </div>
        <a :href="existingPdfUrl" target="_blank" class="text-xs bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700 transition">Lihat PDF</a>
      </div>

      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">Pilih File PDF</label>
        <div class="flex items-center justify-center w-full">
          <label class="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer transition-colors"
                :class="[fileError ? 'border-red-300 bg-red-50 hover:bg-red-100' : 'border-gray-300 bg-gray-50 hover:bg-gray-100']">
            <div class="flex flex-col items-center justify-center pt-5 pb-6">
              <IconUpload class="w-8 h-8 mb-2" :class="[fileError ? 'text-red-400' : 'text-gray-400']" />
              <p class="mb-1 text-sm font-semibold" :class="[fileError ? 'text-red-600' : 'text-gray-500']">
                {{ selectedFile ? selectedFile.name : 'Klik untuk mengunggah' }}
              </p>
              <p class="text-xs text-gray-500" v-if="!selectedFile">PDF (Maks. 1MB)</p>
            </div>
            <input type="file" class="hidden" accept="application/pdf" @change="handleFileChange" />
          </label>
        </div>
        <p v-if="fileError" class="mt-2 text-sm text-red-600">{{ fileError }}</p>
      </div>
    </div>
  </BaseFormModal>

  <Notification
    :show="showNotification"
    :type="notificationType"
    :message="notificationMessage"
    @close="hideNotification"
  />
</template>
