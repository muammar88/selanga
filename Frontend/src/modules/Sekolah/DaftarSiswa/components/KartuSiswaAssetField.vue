<script setup lang="ts">
defineProps<{
  id: string;
  label: string;
  description: string;
  preview: string | null;
  canRemove?: boolean;
  disabled?: boolean;
  aspect?: 'wide' | 'signature';
}>();

const emit = defineEmits<{
  pick: [event: Event];
  remove: [];
}>();
</script>

<template>
  <div
    class="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-950/50"
  >
    <div class="mb-2 flex items-start justify-between gap-2">
      <div>
        <label :for="id" class="text-xs font-bold text-gray-800 dark:text-gray-100">
          {{ label }}
        </label>
        <p class="mt-0.5 text-[11px] leading-4 text-gray-500 dark:text-gray-400">
          {{ description }}
        </p>
      </div>
    </div>
    <div
      class="flex items-center justify-center overflow-hidden rounded-lg border border-dashed border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-900"
      :class="aspect === 'signature' ? 'h-24' : 'h-28'"
    >
      <img v-if="preview" :src="preview" :alt="label" class="h-full w-full object-contain" />
      <span v-else class="px-3 text-center text-[11px] text-gray-400">Belum ada gambar</span>
    </div>
    <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
      <label
        :for="id"
        class="cursor-pointer rounded-lg school-theme-accent-soft px-3 py-1.5 text-[11px] font-bold"
        :class="{ 'pointer-events-none opacity-50': disabled }"
      >
        Pilih gambar
      </label>
      <input
        :id="id"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        class="sr-only"
        :disabled="disabled"
        @change="emit('pick', $event)"
      />
      <button
        v-if="canRemove"
        type="button"
        class="rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/40"
        :disabled="disabled"
        @click="emit('remove')"
      >
        Hapus
      </button>
    </div>
  </div>
</template>
