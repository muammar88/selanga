<script setup lang="ts">
import BaseFormModal from '@/components/Modal/Form.vue';
import { computed, ref, watch } from 'vue';
import { IconAlertTriangle, IconTrash } from '@tabler/icons-vue';

const props = defineProps<{
  show: boolean;
  title: string;
  warningMessageHtml: string; // Bisa menerima tag HTML (misal <strong>)
  expectedText: string;
  loading?: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'submit'): void;
}>();

const deleteInput = ref('');

const isMatch = computed(() => {
  return deleteInput.value === props.expectedText;
});

// Reset input setiap kali modal dibuka/ditutup
watch(
  () => props.show,
  (isShow) => {
    if (isShow) {
      deleteInput.value = '';
    }
  },
);

const handleSubmit = () => {
  if (isMatch.value && !props.loading) {
    emit('submit');
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="title"
    size="max-w-xl"
    submit-label="Hapus Permanen"
    submit-variant="danger"
    cancel-label="Batal"
    :loading="loading"
    @close="emit('close')"
    @cancel="emit('close')"
    @submit="handleSubmit"
  >
    <div class="space-y-5 py-2">
      <!-- Warning Box -->
      <div
        class="bg-red-50 text-red-600 p-4 rounded-lg border border-red-200 flex gap-3 items-start"
      >
        <IconAlertTriangle class="w-6 h-6 mt-0.5" />
        <div>
          <p class="text-sm font-bold mb-1">Peringatan Penghapusan!</p>
          <p class="text-xs leading-relaxed" v-html="warningMessageHtml"></p>
        </div>
      </div>

      <!-- Confirmation Input Area -->
      <div class="pt-2">
        <label class="block text-sm font-medium text-gray-700 mb-2">
          Untuk melanjutkan, silakan ketik teks di bawah secara persis:
          <span
            class="block mt-2 font-bold text-gray-900 bg-gray-100 p-2 border border-gray-300 rounded text-center select-all cursor-text"
            >{{ expectedText }}</span
          >
        </label>
        <input
          v-model="deleteInput"
          type="text"
          class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-red-500 focus:border-red-500 outline-none transition-shadow"
          placeholder="Ketik teks konfirmasi di sini..."
          :disabled="loading"
          required
        />
        <p v-if="deleteInput.length > 0 && !isMatch" class="text-xs text-red-500 mt-2 font-medium">
          Teks tidak cocok.
        </p>
      </div>
    </div>

    <!-- Override Submit Button Icon -->
    <template #submit-icon>
      <IconTrash class="w-4 h-4" />
    </template>
  </BaseFormModal>
</template>
