<script setup>
const emit = defineEmits(['click']);

defineProps({
  auto: { type: Boolean, default: true },
  // id: String,
  // placeholder: String,
  // type: { type: String, default: 'text' },
  // error: String,
  // note: String,
  // label_status: { type: Boolean, default: true },
  // readonly: { type: Boolean, default: false },
});
</script>
<template>
  <button
    @click="emit('click')"
    :class="auto ? 'md:w-auto' : ''"
    class="school-primary-button px-4 py-2 rounded-lg transition-colors duration-200 ease-in-out flex items-center gap-2 w-full justify-center"
  >
    <slot></slot>
  </button>
</template>

<style scoped>
.school-primary-button {
  background: var(--school-secondary, #455494);
  color: var(--school-on-secondary, #ffffff);
}

.school-primary-button:hover:not(:disabled) {
  background: var(--school-secondary-hover, #3a477d);
}

.school-primary-button:focus-visible {
  outline: 2px solid var(--school-secondary-border, #455494);
  outline-offset: 2px;
}

.school-primary-button:disabled {
  background: #d1d5db;
  color: #6b7280;
  cursor: not-allowed;
}
</style>
