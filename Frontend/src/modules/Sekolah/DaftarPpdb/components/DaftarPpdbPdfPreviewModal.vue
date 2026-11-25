<script setup lang="ts">
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import { API_URL } from '@/config/config';

const props = defineProps<{
  show: boolean;
  pdfUrl: string | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();
</script>

<template>
  <BaseFormModal
    :show="show"
    title="Pratinjau File Persyaratan (PDF)"
    size="max-w-5xl"
    cancel-label="Tutup"
    @close="emit('close')"
    @cancel="emit('close')"
  >
    <div v-if="pdfUrl" class="w-full h-[75vh] bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
      <iframe :src="API_URL + pdfUrl" class="w-full h-full" frameborder="0"></iframe>
    </div>
    <div v-else class="w-full h-64 flex items-center justify-center bg-gray-50 text-gray-400 rounded-lg">
      <p>File PDF tidak ditemukan atau belum tersedia.</p>
    </div>
  </BaseFormModal>
</template>
