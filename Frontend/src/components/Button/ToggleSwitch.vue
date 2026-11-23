<script setup lang="ts">
withDefaults(
  defineProps<{
    id: string | number;
    checked: boolean;
    label?: string;
    ariaLabel?: string;
    disabled?: boolean;
  }>(),
  {
    label: '',
    ariaLabel: '',
    disabled: false,
  },
);

const emit = defineEmits<{
  (event: 'change', checked: boolean): void;
}>();

const handleChange = (event: Event) => {
  emit('change', (event.target as HTMLInputElement).checked);
};
</script>

<template>
  <label
    :for="'toggle-' + id"
    class="relative inline-flex items-center gap-2 cursor-pointer"
    :class="{ 'cursor-not-allowed opacity-60': disabled }"
  >
    <input
      type="checkbox"
      :id="'toggle-' + id"
      class="sr-only peer focus-visible:outline-none"
      :checked="checked"
      :disabled="disabled"
      :aria-label="ariaLabel || label || undefined"
      @change="handleChange"
    />
    <div
      class="relative w-11 h-6 flex-shrink-0 bg-gray-200 rounded-full peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600 peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-indigo-500 peer-disabled:cursor-not-allowed"
    ></div>
    <span v-if="label" class="text-xs font-semibold text-gray-600">{{ label }}</span>
  </label>
</template>
