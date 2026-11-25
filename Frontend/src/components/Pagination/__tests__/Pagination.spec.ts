import { createApp, h, nextTick, reactive, type App } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Pagination from '@/components/Pagination/Pagination.vue';

describe('Pagination', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.innerHTML = '';
  });

  async function mountPagination(initial: {
    currentPage: number;
    totalPages: number;
    totalRow: number;
  }) {
    const state = reactive(initial);
    const pageNow = vi.fn();

    host = document.createElement('div');
    host.style.setProperty('--school-secondary', '#7C3AED');
    host.style.setProperty('--school-on-secondary', '#FFFFFF');
    document.body.append(host);
    app = createApp({
      render: () =>
        h(Pagination, {
          ...state,
          onPageNow: pageNow,
        }),
    });
    app.mount(host);
    await nextTick();

    return { state, pageNow };
  }

  const desktop = () =>
    document.querySelector<HTMLElement>('[data-pagination-desktop]') as HTMLElement;
  const desktopPages = () =>
    Array.from(desktop().querySelectorAll<HTMLButtonElement>('.pagination-page'));
  const desktopButton = (label: string) =>
    Array.from(desktop().querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.getAttribute('aria-label') === label,
    );

  it('renders a bounded desktop list with non-interactive ellipsis', async () => {
    await mountPagination({ currentPage: 4, totalPages: 47, totalRow: 461 });

    expect(document.querySelector('nav[aria-label="Navigasi halaman"]')).not.toBeNull();
    expect(document.querySelector('.pagination-summary')?.textContent).toContain('461');
    expect(desktopPages().map((button) => button.textContent?.trim())).toEqual([
      '1',
      '3',
      '4',
      '5',
      '47',
    ]);

    const ellipses = Array.from(desktop().querySelectorAll('.pagination-ellipsis'));
    expect(ellipses).toHaveLength(2);
    for (const ellipsis of ellipses) {
      expect(ellipsis.getAttribute('aria-hidden')).toBe('true');
      expect(ellipsis.hasAttribute('tabindex')).toBe(false);
      expect(ellipsis.tagName).toBe('SPAN');
    }
  });

  it('marks the active page and disables boundary navigation', async () => {
    await mountPagination({ currentPage: 1, totalPages: 47, totalRow: 461 });

    const active = desktop().querySelector<HTMLButtonElement>('[aria-current="page"]');
    expect(active?.textContent?.trim()).toBe('1');
    expect(active?.disabled).toBe(true);
    expect(active?.classList.contains('pagination-page--active')).toBe(true);
    expect(host?.style.getPropertyValue('--school-secondary')).toBe('#7C3AED');
    expect(active?.getAttribute('aria-label')).toContain('halaman aktif');
    expect(desktopButton('Halaman sebelumnya')?.disabled).toBe(true);
    expect(desktopButton('Halaman berikutnya')?.disabled).toBe(false);

    await nextTick();
    desktop().querySelector<HTMLButtonElement>('[aria-label="Halaman 47"]')?.click();
    await nextTick();
  });

  it('emits one page event for valid actions and none for the active page', async () => {
    const { pageNow, state } = await mountPagination({
      currentPage: 24,
      totalPages: 47,
      totalRow: 461,
    });

    desktopButton('Halaman 25')?.click();
    expect(pageNow).toHaveBeenCalledTimes(1);
    expect(pageNow).toHaveBeenLastCalledWith(25);

    desktop().querySelector<HTMLButtonElement>('[aria-current="page"]')?.click();
    expect(pageNow).toHaveBeenCalledTimes(1);

    desktopButton('Halaman sebelumnya')?.click();
    desktopButton('Halaman berikutnya')?.click();
    expect(pageNow).toHaveBeenCalledTimes(3);
    expect(pageNow).toHaveBeenNthCalledWith(2, 23);
    expect(pageNow).toHaveBeenNthCalledWith(3, 25);

    state.currentPage = 47;
    await nextTick();
    expect(desktopButton('Halaman berikutnya')?.disabled).toBe(true);
    desktopButton('Halaman berikutnya')?.click();
    expect(pageNow).toHaveBeenCalledTimes(3);
  });

  it('provides the compact mobile summary in addition to the desktop controls', async () => {
    const { state } = await mountPagination({
      currentPage: 24,
      totalPages: 47,
      totalRow: 461,
    });

    const mobile = document.querySelector<HTMLElement>('[data-pagination-mobile]');
    expect(mobile?.textContent).toContain('Halaman 24 dari 47');
    expect(mobile?.querySelectorAll('button')).toHaveLength(2);
    expect(desktop().querySelectorAll('.pagination-page').length).toBeGreaterThan(0);

    state.currentPage = 47;
    await nextTick();
    expect(mobile?.textContent).toContain('Halaman 47 dari 47');
  });
});
