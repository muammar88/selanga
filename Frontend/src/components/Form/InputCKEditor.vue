<template>
  <div class="w-full">
    <!-- Label -->
    <label v-if="label_status" :for="id" class="block text-sm font-medium text-gray-700 mb-2">
      {{ label }}
      <span v-if="required" class="text-red-500">*</span>
    </label>

    <!-- CKEditor -->
    <!-- CKEditor -->
    <ckeditor
      v-if="editor"
      :id="id"
      v-model="model"
      :editor="editor"
      :config="mergedConfig"
      class="border border-gray-300 rounded-lg shadow-sm bg-white focus-within:ring-2 focus-within:ring-seulanga-primary focus-within:border-seulanga-primary transition-all duration-200 ease-in-out"
    />

    <!-- Skeleton Loader while CKEditor is loading -->
    <div
      v-else
      class="min-h-[120px] w-full border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50 flex flex-col items-center justify-center gap-3 animate-pulse"
    >
      <div class="w-8 h-8 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
      <span class="text-[11px] font-medium text-gray-400 uppercase tracking-widest"
        >Memuat Editor...</span
      >
    </div>

    <!-- Error -->
    <transition name="fade">
      <p v-if="error" class="text-red-500 text-sm mt-1">{{ error }}</p>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { Ckeditor } from '@ckeditor/ckeditor5-vue';
import { computed, onMounted, shallowRef } from 'vue';

// support v-model
const model = defineModel<string>();

const props = defineProps({
  label: { type: String, required: true },
  id: { type: String, required: true },
  placeholder: { type: String, default: '' },
  required: { type: Boolean, default: false },
  label_status: { type: Boolean, default: true },
  config: { type: Object, default: () => ({}) },
  error: { type: String, default: '' },
});

const editor = shallowRef(null);

onMounted(async () => {
  try {
    const ClassicEditor = await import('@ckeditor/ckeditor5-build-classic');
    editor.value = ClassicEditor.default;
  } catch (err) {
    console.error('Gagal memuat CKEditor:', err);
  }
});

const mergedConfig = computed(() => ({
  placeholder: props.placeholder,
  toolbar: [
    'heading',
    '|',
    'bold',
    'italic',
    'underline',
    'link',
    '|',
    'bulletedList',
    'numberedList',
    'blockQuote',
    '|',
    'insertTable',
    'undo',
    'redo',
  ],
  ...props.config,
}));
</script>

<style scoped>
/* Animasi fade untuk error */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Styling CKEditor agar lebih konsisten */
.ck-editor__editable {
  min-height: 120px;
  padding: 0.75rem;
  border-radius: 0.5rem;
}
</style>
