<template>
  <tr class="border">
    <td class="px-4 py-4 text-center min-h-[200px]" :colspan="totalColumns - 2">
      <nav class="flex mt-0">
        <ul class="inline-flex items-center -space-x-px">
          <!-- Tombol Previous -->
          <li>
            <button
              @click="$emit('prev-page')"
              :disabled="currentPage === 1"
              class="px-3 py-2 ml-0 leading-tight text-gray-500 bg-white border border-gray-300 rounded-l-lg hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
          </li>

          <!-- Tombol halaman (dengan ellipsis) -->
          <li v-for="page in visiblePages" :key="page.key">
            <button
              v-if="page.type === 'page'"
              @click="$emit('page-now', page.number)"
              class="pagination-custom-page px-3 py-2 leading-tight border"
              :class="
                currentPage === page.number
                  ? 'pagination-custom-page--active'
                  : 'text-gray-500 bg-white border-gray-300 hover:bg-gray-100 hover:text-gray-700'
              "
            >
              {{ page.number }}
            </button>
            <span v-else class="px-3 py-2 text-gray-400 select-none">...</span>
          </li>

          <!-- Tombol Next -->
          <li>
            <button
              @click="$emit('next-page')"
              :disabled="currentPage === totalPages"
              class="px-3 py-2 leading-tight text-gray-500 bg-white border border-gray-300 rounded-r-lg hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </li>
        </ul>
      </nav>
    </td>
    <td class="px-4 py-4 text-right min-h-[200px] font-medium text-sm" colspan="2">
      Total Entries {{ totalRow }}
    </td>
  </tr>
</template>

<script setup>
import { computed } from 'vue';
import { getVisiblePaginationItems } from './paginationItems';

const props = defineProps({
  currentPage: Number,
  totalPages: Number,
  pages: Array,
  totalColumns: Number,
  totalRow: { type: Number, default: 0 },
});

defineEmits(['prev-page', 'next-page', 'page-now']);

const visiblePages = computed(() => getVisiblePaginationItems(props.currentPage, props.totalPages));
</script>

<style scoped>
.pagination-custom-page:focus-visible {
  outline: 2px solid var(--school-secondary-ink, #2563eb);
  outline-offset: 2px;
}

.pagination-custom-page--active {
  border-color: var(--school-secondary, #3a477d);
  background: var(--school-secondary, #3a477d);
  color: var(--school-on-secondary, #ffffff);
}
</style>
