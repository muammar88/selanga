import { useSekolahStore } from '@/stores/sekolahStore';
import type { Navigation } from '@/types/navigation';
import { createPinia } from 'pinia';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import DashboardArea from '../DashboardArea.vue';

const navigation: Navigation = [];

describe('DashboardArea school theme', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.replaceChildren();
  });

  it('applies the persisted school palette to the dashboard root and reacts to saves', async () => {
    const pinia = createPinia();
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () => h(DashboardArea, { navigation }),
    });
    app.use(pinia);
    app.use(
      createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/', component: { template: '<div />' } }],
      }),
    );
    app.mount(host);

    const store = useSekolahStore(pinia);
    store.setThemeColors('#7C3AED', '#0F766E');
    await nextTick();

    const root = host.querySelector<HTMLElement>('[data-dashboard-theme]');
    expect(root).not.toBeNull();
    expect(root?.style.getPropertyValue('--school-primary')).toBe('#7C3AED');
    expect(root?.style.getPropertyValue('--school-secondary')).toBe('#0F766E');
    expect(root?.style.getPropertyValue('--school-on-primary')).not.toBe('');
    expect(root?.style.getPropertyValue('--school-on-secondary')).not.toBe('');
  });
});
