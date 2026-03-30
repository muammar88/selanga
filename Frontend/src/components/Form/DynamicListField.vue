<template>
  <div class="space-y-3">
    <!-- Header row: desc + add button -->
    <div class="flex items-center justify-between">
      <p v-if="description" class="text-xs text-gray-400 font-medium">{{ description }}</p>
      <button
        type="button"
        @click="$emit('add')"
        class="inline-flex items-center gap-1.5 text-xs font-bold text-seulanga-primary border border-seulanga-primary/30 bg-seulanga-primary/5 hover:bg-seulanga-primary/10 px-3 py-1.5 rounded-lg transition-colors"
      >
        <font-awesome-icon icon="fa-solid fa-plus" class="text-[10px]" />
        {{ addLabel || 'Tambah' }}
      </button>
    </div>

    <!-- Items -->
    <div
      v-for="(_, i) in items"
      :key="i"
      class="flex items-start gap-3 bg-gray-50 border border-gray-200 rounded-xl p-4"
    >
      <!-- Order controls -->
      <div class="flex flex-col gap-1 flex-shrink-0 pt-0.5">
        <button
          type="button"
          :disabled="i === 0"
          @click="move(i, i - 1)"
          title="Naik"
          class="w-6 h-6 flex items-center justify-center rounded-md bg-white border border-gray-200 text-gray-400 hover:bg-blue-50 hover:text-seulanga-primary hover:border-blue-200 transition disabled:opacity-30 disabled:cursor-not-allowed text-[10px]"
        >
          <font-awesome-icon icon="fa-solid fa-chevron-up" />
        </button>
        <button
          type="button"
          :disabled="i === items.length - 1"
          @click="move(i, i + 1)"
          title="Turun"
          class="w-6 h-6 flex items-center justify-center rounded-md bg-white border border-gray-200 text-gray-400 hover:bg-blue-50 hover:text-seulanga-primary hover:border-blue-200 transition disabled:opacity-30 disabled:cursor-not-allowed text-[10px]"
        >
          <font-awesome-icon icon="fa-solid fa-chevron-down" />
        </button>
      </div>

      <!-- Dynamic slot content -->
      <div class="flex-1 min-w-0">
        <slot :item="items[i]" :index="i" />
      </div>

      <!-- Remove button -->
      <button
        type="button"
        @click="$emit('remove', i)"
        title="Hapus"
        class="flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-lg bg-red-50 text-red-400 hover:bg-red-100 hover:text-red-600 transition mt-0.5"
      >
        <font-awesome-icon icon="fa-solid fa-trash-can" class="text-xs" />
      </button>
    </div>

    <!-- Empty state -->
    <div
      v-if="items.length === 0"
      class="text-center py-8 border-2 border-dashed border-gray-200 rounded-xl"
    >
      <font-awesome-icon
        :icon="emptyIcon || 'fa-solid fa-inbox'"
        class="text-2xl text-gray-300 mb-2"
      />
      <p class="text-sm text-gray-400 font-medium">
        {{ emptyLabel || 'Belum ada data. Klik "+ Tambah" untuk menambahkan.' }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  items: any[];
  description?: string;
  addLabel?: string;
  emptyLabel?: string;
  emptyIcon?: string;
}>();

const emit = defineEmits<{
  (e: 'add'): void;
  (e: 'remove', index: number): void;
  (e: 'update:items', items: any[]): void;
}>();

const move = (from: number, to: number) => {
  const copy = [...props.items];
  const item = copy.splice(from, 1)[0];
  copy.splice(to, 0, item);
  emit('update:items', copy);
};
</script>
