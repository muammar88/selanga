<template>
  <div class="w-full">
    <label v-if="label_status" :for="id" class="block text-sm font-medium text-gray-700 mb-2">
      {{ label }}
      <span v-if="required" class="text-red-500">*</span>
    </label>
    <div class="relative">
      <input
        :type="isVisible ? 'text' : 'password'"
        :id="id"
        v-model="model"
        :placeholder="placeholder"
        :class="[
          'text-gray-700 w-full px-4 py-2 pr-10 border rounded-lg focus:ring-2 focus:ring-seulanga-primary focus:border-seulanga-primary transition-all duration-200',
          error ? 'border-red-500 shadow-sm' : 'border-gray-300 shadow-sm',
        ]"
        :required="required"
      />
      <button
        type="button"
        @click="isVisible = !isVisible"
        class="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-seulanga-primary focus:outline-none transition-colors"
        tabindex="-1"
      >
        <IconEyeOff v-if="isVisible" class="w-4 h-4" />
        <IconEye v-else class="w-4 h-4" />
      </button>
    </div>
    <p v-if="error" class="text-red-500 text-sm mt-1">{{ error }}</p>
    <p v-if="note" class="text-xs text-gray-600 mt-2">{{ note }}</p>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { IconEye, IconEyeOff } from '@tabler/icons-vue';

const model = defineModel<string | number>();

defineProps({
  id: {
    type: String,
    default: 'password',
  },
  label: {
    type: String,
    default: 'Password',
  },
  placeholder: {
    type: String,
    default: 'Password',
  },
  error: {
    type: String,
    default: '',
  },
  note: {
    type: String,
    default: 'Password hanya terdiri dari alpha numeric.',
  },
  label_status: {
    type: Boolean,
    default: true,
  },
  required: { type: Boolean, default: false },
});

const isVisible = ref(false);
</script>
