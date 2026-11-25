<template>
  <div class="pagination-footer">
    <p class="pagination-summary">
      Total Data:
      <strong>{{ totalRow }}</strong>
    </p>

    <nav class="pagination-nav" aria-label="Navigasi halaman">
      <div class="pagination-mobile-nav" data-pagination-mobile>
        <button
          type="button"
          class="pagination-control pagination-mobile-control"
          :disabled="!canGoPrevious"
          aria-label="Halaman sebelumnya"
          @click="requestPreviousPage"
        >
          Previous
        </button>

        <span class="pagination-mobile-page" aria-live="polite">
          Halaman <strong>{{ safeCurrentPage }}</strong> dari <strong>{{ safeTotalPages }}</strong>
        </span>

        <button
          type="button"
          class="pagination-control pagination-mobile-control"
          :disabled="!canGoNext"
          aria-label="Halaman berikutnya"
          @click="requestNextPage"
        >
          Next
        </button>
      </div>

      <ul class="pagination-desktop-list" data-pagination-desktop>
        <li>
          <button
            type="button"
            class="pagination-control"
            :disabled="!canGoPrevious"
            aria-label="Halaman sebelumnya"
            @click="requestPreviousPage"
          >
            Previous
          </button>
        </li>

        <li v-for="item in visibleItems" :key="item.key">
          <button
            v-if="item.type === 'page'"
            type="button"
            class="pagination-control pagination-page"
            :class="{ 'pagination-page--active': item.number === safeCurrentPage }"
            :aria-current="item.number === safeCurrentPage ? 'page' : undefined"
            :aria-label="
              item.number === safeCurrentPage
                ? `Halaman ${item.number}, halaman aktif`
                : `Halaman ${item.number}`
            "
            :disabled="item.number === safeCurrentPage"
            @click="requestPage(item.number)"
          >
            {{ item.number }}
          </button>
          <span v-else class="pagination-ellipsis" aria-hidden="true">…</span>
        </li>

        <li>
          <button
            type="button"
            class="pagination-control"
            :disabled="!canGoNext"
            aria-label="Halaman berikutnya"
            @click="requestNextPage"
          >
            Next
          </button>
        </li>
      </ul>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { getVisiblePaginationItems } from './paginationItems';

const props = defineProps({
  currentPage: {
    type: Number,
    default: 1,
  },
  totalPages: {
    type: Number,
    default: 1,
  },
  pages: {
    type: Array,
    default: () => [],
  },
  totalRow: {
    type: Number,
    default: 0,
  },
});

const emit = defineEmits<{
  'prev-page': [];
  'next-page': [];
  'page-now': [page: number];
}>();

const safeTotalPages = computed(() => Math.max(1, Math.floor(Number(props.totalPages) || 1)));
const safeCurrentPage = computed(() =>
  Math.min(safeTotalPages.value, Math.max(1, Math.floor(Number(props.currentPage) || 1))),
);
const visibleItems = computed(() =>
  getVisiblePaginationItems(safeCurrentPage.value, safeTotalPages.value),
);
const canGoPrevious = computed(() => safeCurrentPage.value > 1);
const canGoNext = computed(() => safeCurrentPage.value < safeTotalPages.value);

function requestPage(page: number) {
  if (
    !Number.isInteger(page) ||
    page < 1 ||
    page > safeTotalPages.value ||
    page === safeCurrentPage.value
  ) {
    return;
  }

  emit('page-now', page);
}

function requestPreviousPage() {
  requestPage(safeCurrentPage.value - 1);
}

function requestNextPage() {
  requestPage(safeCurrentPage.value + 1);
}
</script>

<style scoped>
.pagination-footer {
  box-sizing: border-box;
  display: flex;
  width: 100%;
  min-width: 0;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
  padding: 0.875rem 1.5rem;
  border-top: 1px solid #e2e8f0;
  background: #f8fafc;
}

.pagination-summary {
  min-width: 0;
  margin: 0;
  color: #374151;
  font-size: 0.875rem;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.pagination-summary strong {
  color: #111827;
  font-weight: 600;
}

.pagination-nav {
  min-width: 0;
  max-width: 100%;
}

.pagination-desktop-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
  padding: 0;
  margin: 0;
  list-style: none;
}

.pagination-mobile-nav {
  display: none;
}

.pagination-control {
  display: inline-flex;
  min-height: 2.25rem;
  align-items: center;
  justify-content: center;
  padding: 0.45rem 0.7rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  background: #ffffff;
  color: #4b5563;
  font-size: 0.875rem;
  line-height: 1.25rem;
  white-space: nowrap;
  transition:
    background-color 150ms ease,
    border-color 150ms ease,
    color 150ms ease,
    box-shadow 150ms ease;
}

.pagination-control:not(:disabled):hover {
  border-color: #9ca3af;
  background: #f3f4f6;
  color: #1f2937;
}

.pagination-control:focus-visible {
  outline: 2px solid var(--school-secondary-ink, #2563eb);
  outline-offset: 2px;
}

.pagination-control:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.pagination-page {
  min-width: 2.25rem;
  padding-inline: 0.55rem;
}

.pagination-page--active,
.pagination-page--active:disabled {
  border-color: var(--school-secondary, #0f2155);
  background: var(--school-secondary, #0f2155);
  color: var(--school-on-secondary, #ffffff);
  cursor: default;
  opacity: 1;
}

.pagination-ellipsis {
  display: inline-flex;
  min-width: 1.75rem;
  align-items: center;
  justify-content: center;
  color: #6b7280;
  user-select: none;
}

.pagination-mobile-page {
  flex: 1 1 8.5rem;
  align-self: center;
  color: #4b5563;
  font-size: 0.8125rem;
  line-height: 1.25rem;
  text-align: center;
  overflow-wrap: anywhere;
}

.pagination-mobile-page strong {
  color: #111827;
}

@media (max-width: 640px) {
  .pagination-footer {
    align-items: stretch;
    gap: 0.75rem;
    padding: 0.875rem 1rem;
  }

  .pagination-summary {
    width: 100%;
  }

  .pagination-nav {
    width: 100%;
  }

  .pagination-desktop-list {
    display: none;
  }

  .pagination-mobile-nav {
    display: flex;
    width: 100%;
    min-width: 0;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .pagination-mobile-control {
    flex: 0 0 auto;
  }
}
</style>
