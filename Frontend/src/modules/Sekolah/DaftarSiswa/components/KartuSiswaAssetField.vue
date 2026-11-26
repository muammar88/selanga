<script setup lang="ts">
import type { KartuSiswaAssetStatus } from '../pengaturanKartuSiswa';

defineProps<{
  id: string;
  label: string;
  description: string;
  preview: string | null;
  canRemove?: boolean;
  removeLabel?: string;
  canRetry?: boolean;
  disabled?: boolean;
  aspect?: 'wide' | 'signature';
  status?: KartuSiswaAssetStatus;
  errorMessage?: string;
}>();

const emit = defineEmits<{
  pick: [event: Event];
  remove: [];
  retry: [];
  'preview-error': [url: string];
}>();
</script>

<template>
  <div
    class="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6"
    :aria-busy="status === 'loading'"
  >
    <div class="flex items-start justify-between gap-3">
      <div>
        <label :for="id" class="text-sm font-bold text-gray-800 dark:text-gray-100">
          {{ label }}
        </label>
        <p
          :id="`${id}-description`"
          class="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400"
        >
          {{ description }}
        </p>
      </div>
    </div>
    <div
      class="mt-5 flex items-center justify-center overflow-hidden rounded-xl border border-dashed border-gray-300 bg-gray-50 dark:border-gray-600 dark:bg-gray-950/60"
      :class="aspect === 'signature' ? 'h-24 sm:h-28' : 'h-28 sm:h-32'"
    >
      <img
        v-if="preview"
        :src="preview"
        :alt="label"
        class="h-full w-full object-contain"
        @error="emit('preview-error', preview)"
      />
      <span
        v-else-if="status === 'loading'"
        class="flex items-center gap-2 px-4 text-center text-xs font-semibold text-gray-500 dark:text-gray-400"
        role="status"
        aria-live="polite"
      >
        <span
          class="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-slate-700 dark:border-gray-600 dark:border-t-white"
          aria-hidden="true"
        />
        Memuat gambar...
      </span>
      <span
        v-else-if="status === 'error'"
        class="px-4 text-center text-xs font-semibold leading-5 text-rose-700 dark:text-rose-300"
        role="alert"
      >
        {{ errorMessage || 'Gambar gagal dimuat.' }}
      </span>
      <span v-else class="px-4 text-center text-xs text-gray-400">Belum ada gambar</span>
    </div>
    <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
      <input
        :id="id"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        class="peer sr-only"
        :aria-describedby="`${id}-description`"
        :disabled="disabled"
        @change="emit('pick', $event)"
      />
      <label
        :for="id"
        class="inline-flex cursor-pointer items-center justify-center rounded-xl school-theme-accent-soft px-4 py-2.5 text-xs font-bold transition peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-slate-700"
        :class="{ 'pointer-events-none opacity-50': disabled }"
      >
        Pilih gambar
      </label>
      <button
        v-if="canRemove"
        type="button"
        class="rounded-xl px-3 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 dark:text-rose-300 dark:hover:bg-rose-950/40"
        :disabled="disabled"
        :aria-label="removeLabel || `Hapus ${label}`"
        @click="emit('remove')"
      >
        {{ removeLabel || 'Hapus' }}
      </button>
      <button
        v-if="canRetry && status === 'error'"
        type="button"
        class="rounded-xl border border-amber-300 px-3 py-2.5 text-xs font-bold text-amber-800 transition hover:bg-amber-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 disabled:opacity-50 dark:border-amber-800 dark:text-amber-200 dark:hover:bg-amber-950/40"
        :disabled="disabled"
        @click="emit('retry')"
      >
        Coba lagi
      </button>
    </div>
  </div>
</template>
