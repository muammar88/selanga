import { describe, expect, it } from 'vitest';
import {
  getVisiblePaginationItems,
  type PaginationItem,
} from '@/components/Pagination/paginationItems';

const labels = (items: PaginationItem[]) =>
  items.map((item) => (item.type === 'page' ? item.number : '…'));

describe('getVisiblePaginationItems', () => {
  it('shows every page when there are at most seven pages', () => {
    expect(labels(getVisiblePaginationItems(1, 1))).toEqual([1]);
    expect(labels(getVisiblePaginationItems(4, 7))).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it.each([
    [1, [1, 2, 3, 4, 5, '…', 47]],
    [3, [1, 2, 3, 4, 5, '…', 47]],
    [4, [1, '…', 3, 4, 5, '…', 47]],
    [24, [1, '…', 23, 24, 25, '…', 47]],
    [45, [1, '…', 43, 44, 45, 46, 47]],
    [47, [1, '…', 43, 44, 45, 46, 47]],
  ])('matches the specified 47-page layout for active page %i', (current, expected) => {
    expect(labels(getVisiblePaginationItems(current, 47))).toEqual(expected);
  });

  it('moves through start, middle, and end layouts without duplicated pages', () => {
    expect(labels(getVisiblePaginationItems(3, 8))).toEqual([1, 2, 3, 4, 5, '…', 8]);
    expect(labels(getVisiblePaginationItems(4, 8))).toEqual([1, '…', 3, 4, 5, '…', 8]);
    expect(labels(getVisiblePaginationItems(5, 8))).toEqual([1, '…', 4, 5, 6, '…', 8]);
    expect(labels(getVisiblePaginationItems(6, 8))).toEqual([1, '…', 4, 5, 6, 7, 8]);
    expect(labels(getVisiblePaginationItems(8, 8))).toEqual([1, '…', 4, 5, 6, 7, 8]);
  });

  it('keeps a huge page total bounded and direct', () => {
    const start = getVisiblePaginationItems(1, 100000);
    const middle = getVisiblePaginationItems(50000, 100000);
    const end = getVisiblePaginationItems(100000, 100000);

    expect(labels(start)).toEqual([1, 2, 3, 4, 5, '…', 100000]);
    expect(labels(middle)).toEqual([1, '…', 49999, 50000, 50001, '…', 100000]);
    expect(labels(end)).toEqual([1, '…', 99996, 99997, 99998, 99999, 100000]);

    for (const items of [start, middle, end]) {
      expect(items.length).toBe(7);
      expect(new Set(items.map((item) => item.key)).size).toBe(items.length);
      expect(
        items
          .filter((item) => item.type === 'page')
          .every((item) => item.number >= 1 && item.number <= 100000),
      ).toBe(true);
    }
  });

  it('normalizes invalid bounds to a safe single page', () => {
    expect(labels(getVisiblePaginationItems(0, 0))).toEqual([1]);
    expect(labels(getVisiblePaginationItems(-10, -2))).toEqual([1]);
  });
});
