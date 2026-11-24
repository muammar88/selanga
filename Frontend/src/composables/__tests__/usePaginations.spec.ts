import { describe, expect, it, vi } from 'vitest';
import { usePagination } from '@/composables/usePaginations';

describe('usePagination', () => {
  it('keeps large page lists bounded and validates changes through one state owner', () => {
    const fetchData = vi.fn();
    const { currentPage, totalPages, totalRow, pages, setPage, nextPage, prevPage } =
      usePagination(fetchData);

    totalRow.value = 1_000_000;

    expect(totalPages.value).toBe(100000);
    expect(pages.value).toEqual([1, 2, 3, 4, 5, 100000]);

    setPage(1);
    setPage(0);
    setPage(100001);
    setPage(2.5);
    expect(fetchData).not.toHaveBeenCalled();
    expect(currentPage.value).toBe(1);

    setPage(24);
    expect(currentPage.value).toBe(24);
    expect(fetchData).toHaveBeenCalledOnce();
    expect(pages.value).toEqual([1, 23, 24, 25, 100000]);

    setPage(24);
    expect(fetchData).toHaveBeenCalledOnce();

    nextPage();
    prevPage();
    expect(currentPage.value).toBe(24);
    expect(fetchData).toHaveBeenCalledTimes(3);
  });
});
