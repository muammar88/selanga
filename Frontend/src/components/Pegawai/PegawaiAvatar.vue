<template>
  <div
    class="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-indigo-500 to-indigo-900 text-white shadow-sm"
    :style="{ width: `${size}px`, height: `${size}px` }"
    :aria-hidden="decorative ? 'true' : undefined"
    :aria-label="!decorative && name ? `Foto ${name}` : undefined"
    :role="!decorative ? 'img' : undefined"
  >
    <img
      v-if="resolvedPhoto && !failed"
      :key="resolvedPhoto"
      :src="resolvedPhoto"
      :alt="decorative || !name ? '' : name"
      class="h-full w-full object-cover"
      loading="lazy"
      decoding="async"
      @error="failed = true"
    />
    <span
      v-else-if="initials"
      :style="{ fontSize: `${Math.max(11, Math.round(size * 0.34))}px` }"
      class="font-bold leading-none"
      aria-hidden="true"
    >
      {{ initials }}
    </span>
    <svg
      v-else
      aria-hidden="true"
      :style="{ width: `${Math.max(16, size * 0.48)}px` }"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
    >
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.7-4 3.1-6 7-6s6.3 2 7 6" />
    </svg>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { pegawaiInitials, pegawaiPhotoUrl } from '@/utils/pegawaiPhoto';

const props = withDefaults(
  defineProps<{
    name?: string | null;
    photo?: string | null;
    size?: number;
    decorative?: boolean;
  }>(),
  {
    name: '',
    photo: '',
    size: 40,
    decorative: true,
  },
);

const failed = ref(false);
const resolvedPhoto = computed(() => pegawaiPhotoUrl(props.photo));
const initials = computed(() => pegawaiInitials(props.name));

watch(resolvedPhoto, () => {
  failed.value = false;
});
</script>
