import { computed, createApp, h, nextTick, reactive, ref, type App } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BaseTable from '@/components/Table/BaseTable.vue';

const columns = [{ key: 'name', label: 'Nama' }];
const rows = [{ id: 1, name: 'Siti Aminah' }];

describe('BaseTable pagination integration', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.innerHTML = '';
  });

  async function mountTable(
    tableProps: Record<string, unknown> = {},
    pagination: Record<string, unknown> = {
      currentPage: 1,
      totalPages: 47,
      totalRow: 461,
      perPage: 10,
    },
  ) {
    const pageChange = vi.fn();
    const props = reactive({
      columns,
      data: rows,
      showActions: false,
      showNumbering: true,
      pagination,
      ...tableProps,
    });

    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () =>
        h(BaseTable, {
          ...props,
          onPageChange: pageChange,
        }),
    });
    app.mount(host);
    await nextTick();

    return { props, pageChange };
  }

  const desktopButton = (label: string) =>
    Array.from(
      document.querySelectorAll<HTMLButtonElement>(
        '[data-pagination-desktop] button',
      ),
    ).find((button) => button.getAttribute('aria-label') === label);

  it('renders the real footer outside the horizontal scroll container', async () => {
    await mountTable();

    const scrollContainer = document.querySelector<HTMLElement>('[data-table-scroll]');
    const footer = document.querySelector<HTMLElement>('.pagination-footer');

    expect(scrollContainer).not.toBeNull();
    expect(footer).not.toBeNull();
    expect(scrollContainer?.contains(footer)).toBe(false);
    expect(footer?.parentElement?.classList.contains('base-table-wrapper')).toBe(true);
    expect(document.querySelector('tfoot')).toBeNull();
  });

  it('forwards exactly one page-change event per valid navigation action', async () => {
    const { pageChange } = await mountTable();

    desktopButton('Halaman 2')?.click();
    await nextTick();
    expect(pageChange).toHaveBeenCalledTimes(1);
    expect(pageChange).toHaveBeenLastCalledWith(2);

    document.querySelector<HTMLButtonElement>('[aria-current="page"]')?.click();
    await nextTick();
    expect(pageChange).toHaveBeenCalledTimes(1);

    desktopButton('Halaman berikutnya')?.click();
    await nextTick();
    expect(pageChange).toHaveBeenCalledTimes(2);
    expect(pageChange).toHaveBeenLastCalledWith(2);
  });

  it('supports ref-backed metadata and calculates row numbers from the actual page size', async () => {
    const currentPage = ref(2);
    const totalPages = computed(() => 47);
    const totalRow = ref(461);
    const perPage = ref(10);
    await mountTable(
      {},
      {
        currentPage,
        totalPages,
        totalRow,
        perPage,
      },
    );

    expect(document.querySelector('tbody tr td')?.textContent?.trim()).toBe('11');
    expect(document.querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('2');

    currentPage.value = 3;
    await nextTick();
    expect(document.querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('3');
    expect(document.querySelector('.pagination-summary')?.textContent).toContain('461');
  });

  it.each([
    {
      label: 'withPagination is false',
      tableProps: { withPagination: false },
      data: rows,
      pagination: { currentPage: 1, totalPages: 47, totalRow: 461, perPage: 10 },
    },
    {
      label: 'the table is loading',
      tableProps: { loading: true },
      data: rows,
      pagination: { currentPage: 1, totalPages: 47, totalRow: 461, perPage: 10 },
    },
    {
      label: 'there are no rows',
      tableProps: {},
      data: [],
      pagination: { currentPage: 1, totalPages: 1, totalRow: 0, perPage: 10 },
    },
    {
      label: 'totalRow is zero',
      tableProps: {},
      data: rows,
      pagination: { currentPage: 1, totalPages: 1, totalRow: 0, perPage: 10 },
    },
  ])('hides pagination when $label', async ({ tableProps, data, pagination }) => {
    await mountTable({ ...tableProps, data }, pagination);
    expect(document.querySelector('.pagination-footer')).toBeNull();
    expect(document.querySelectorAll('.pagination-control')).toHaveLength(0);
  });

  it('keeps search and row numbering behavior independent from pagination', async () => {
    vi.useFakeTimers();
    const search = vi.fn();
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () =>
        h(BaseTable, {
          columns,
          data: rows,
          showActions: false,
          pagination: {
            currentPage: 2,
            totalPages: 3,
            totalRow: 21,
            perPage: 10,
          },
          onSearch: search,
        }),
    });
    app.mount(host);

    const input = document.querySelector<HTMLInputElement>('.base-table-search-input')!;
    input.value = 'Siti';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    vi.advanceTimersByTime(500);
    await nextTick();

    expect(search).toHaveBeenCalledOnce();
    expect(search).toHaveBeenCalledWith('Siti');
    expect(document.querySelector('tbody tr td')?.textContent?.trim()).toBe('11');
    vi.useRealTimers();
  });

  it('does not leave an empty toolbar when all toolbar controls are disabled', async () => {
    await mountTable({
      showSearch: false,
      showAdd: false,
      showActions: false,
    });

    expect(document.querySelector('.base-table-toolbar')).toBeNull();
  });
});
