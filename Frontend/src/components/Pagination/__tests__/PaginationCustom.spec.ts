import { createApp, h, nextTick, type App } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import PaginationCustom from '../PaginationCustom.vue';

describe('PaginationCustom school theme', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.replaceChildren();
  });

  it('marks the active page for themed secondary styling', async () => {
    host = document.createElement('div');
    host.style.setProperty('--school-secondary', '#0F766E');
    document.body.append(host);

    app = createApp({
      render: () =>
        h(PaginationCustom, {
          currentPage: 2,
          totalPages: 3,
          totalColumns: 4,
          totalRow: 24,
        }),
    });
    app.mount(host);
    await nextTick();

    const active = host.querySelector<HTMLButtonElement>('.pagination-custom-page--active');
    expect(active?.textContent?.trim()).toBe('2');
    expect(host.style.getPropertyValue('--school-secondary')).toBe('#0F766E');
  });
});
