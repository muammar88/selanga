import { ref, computed } from 'vue';
import { getVisiblePaginationItems } from '@/components/Pagination/paginationItems';

export function usePagination(
  fetchData: () => void,
  options?: {
    perPage?: number;
    totalRow?: number;
  },
) {
  const currentPage = ref(1);
  const perPage = ref(options?.perPage ?? 10);
  const totalRow = ref(options?.totalRow ?? 0);

  // ✅ totalPages otomatis
  const totalPages = computed(() => Math.max(1, Math.ceil(totalRow.value / perPage.value)));

  function setPage(page: number) {
    if (!Number.isInteger(page) || page < 1 || page > totalPages.value) return;
    if (page === currentPage.value) return;
    currentPage.value = page;
    fetchData();
  }

  function nextPage() {
    setPage(currentPage.value + 1);
  }

  function prevPage() {
    setPage(currentPage.value - 1);
  }

  function pageNow(page: number) {
    setPage(page);
  }

  // Tetap menyediakan `pages` untuk kompatibilitas pemakai lama, tetapi hanya
  // menghitung nomor halaman yang memang akan dirender.
  const pages = computed(() =>
    getVisiblePaginationItems(currentPage.value, totalPages.value)
      .filter((item) => item.type === 'page')
      .map((item) => item.number),
  );

  return {
    currentPage,
    perPage,
    totalRow,
    totalPages,
    pages,
    nextPage,
    prevPage,
    pageNow,
    setPage,
  };
}
