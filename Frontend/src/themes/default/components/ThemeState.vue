<script setup lang="ts">
defineProps<{
  title: string;
  message?: string;
  loading?: boolean;
  retryLabel?: string;
  retryable?: boolean;
}>();

defineEmits<{
  retry: [];
}>();
</script>

<template>
  <div class="default-state" role="status" aria-live="polite">
    <span v-if="loading" class="default-state__spinner" aria-hidden="true"></span>
    <span v-else class="default-state__mark" aria-hidden="true">§</span>
    <h2>{{ title }}</h2>
    <p v-if="message">{{ message }}</p>
    <button v-if="retryable" type="button" class="default-button" @click="$emit('retry')">
      {{ retryLabel || 'Coba lagi' }}
    </button>
    <slot />
  </div>
</template>
