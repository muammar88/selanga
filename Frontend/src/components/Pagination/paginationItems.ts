export type PaginationItem =
  | {
      type: 'page';
      number: number;
      key: string;
    }
  | {
      type: 'ellipsis';
      key: string;
    };

const pageItem = (number: number): PaginationItem => ({
  type: 'page',
  number,
  key: `page-${number}`,
});

const ellipsisItem = (position: 'start' | 'end'): PaginationItem => ({
  type: 'ellipsis',
  key: `${position}-ellipsis`,
});

const pageRange = (start: number, end: number) =>
  Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => pageItem(start + index));

export function getVisiblePaginationItems(
  currentPage: number,
  totalPages: number,
): PaginationItem[] {
  const total = Math.max(1, Math.floor(Number(totalPages) || 1));
  const current = Math.min(total, Math.max(1, Math.floor(Number(currentPage) || 1)));

  if (total <= 7) {
    return pageRange(1, total);
  }

  if (current <= 3) {
    return [...pageRange(1, 5), ellipsisItem('end'), pageItem(total)];
  }

  if (current >= total - 2) {
    return [pageItem(1), ellipsisItem('start'), ...pageRange(total - 4, total)];
  }

  return [
    pageItem(1),
    ellipsisItem('start'),
    ...pageRange(current - 1, current + 1),
    ellipsisItem('end'),
    pageItem(total),
  ];
}
