/// <reference lib="dom" />

import { useTabStore } from '@/stores/useTabStore';
import { useAuthStore } from '@/stores/authStore';
import type { Navigation } from '@/types/navigation';
import type { Tab } from '@/types/tab';
import { createPinia } from 'pinia';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, type App } from 'vue';
import ContentViews from '../ContentViews.vue';

const mockMountCounts = { sekolah: 0, pengguna: 0 };

vi.mock('@/views/administrator/components/registry/tabComponents', async () => {
  const { h: createElement } = await import('vue');

  const page = (key: 'sekolah' | 'pengguna', label: string) => ({
    name: `TestPage-${key}`,
    setup() {
      mockMountCounts[key] += 1;
      return () => createElement('div', { 'data-page': key }, label);
    },
  });

  return {
    tabComponents: {
      daftar_sekolah: page('sekolah', 'Konten sekolah'),
      pengguna: page('pengguna', 'Konten pengguna'),
      notFound: page('sekolah', 'Konten fallback'),
    },
  };
});

const navigation: Navigation = [
  {
    id: 1,
    name: 'Manajemen',
    icon: 'building',
    path: 'manajemen',
    tabs: [
      { id: 201, name: 'Sekolah', path: 'daftar_sekolah', icon: 'building' },
      { id: 202, name: 'Pengguna', path: 'pengguna', icon: 'users' },
    ],
    submenus: [],
  },
];

const tabs: Tab[] = [
  { id: 201, name: 'Sekolah', path: 'daftar_sekolah' },
  { id: 202, name: 'Pengguna', path: 'pengguna' },
];

let app: App | undefined;
let host: HTMLDivElement | undefined;

async function waitForContent(page: string) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 5));
    if (host?.querySelector(`[data-page="${page}"]`)) return;
  }
}

afterEach(() => {
  app?.unmount();
  host?.remove();
  app = undefined;
  host = undefined;
  mockMountCounts.sekolah = 0;
  mockMountCounts.pengguna = 0;
});

describe('ContentViews Administrator', () => {
  it('keeps the layout and tab buttons while the panel is replaced', async () => {
    const pinia = createPinia();
    const store = useTabStore(pinia);
    store.addTab(tabs);
    useAuthStore(pinia).user = {
      id: 1,
      name: 'Admin Platform',
      fullname: 'Admin Platform',
      username: 'admin-platform',
    };

    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(ContentViews, { navigation }) });
    app.component('font-awesome-icon', { render: () => null });
    app.use(pinia);
    app.mount(host);
    await waitForContent('sekolah');

    const tabList = host.querySelector<HTMLElement>('[role="tablist"]');
    const panel = host.querySelector<HTMLElement>('[role="tabpanel"]');
    const contentRoot = host.firstElementChild as HTMLElement;
    const buttons = Array.from(host.querySelectorAll<HTMLButtonElement>('[role="tab"]'));

    expect(host.querySelector('.session-message')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Masuk sebagai Administrator Platform.',
    );
    expect(host.querySelector('nav[aria-label="Breadcrumb"]')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Manajemen / Sekolah',
    );
    expect(buttons).toHaveLength(2);
    expect(contentRoot.classList.contains('bg-gray')).toBe(true);
    expect(contentRoot.classList.contains('dark:bg-gray-900')).toBe(true);
    expect(tabList?.classList.contains('bg-gray')).toBe(true);
    expect(tabList?.classList.contains('dark:bg-gray-900')).toBe(true);
    expect(mockMountCounts.sekolah).toBe(1);

    buttons[1].focus();
    buttons[1].click();
    await waitForContent('pengguna');

    expect(host.querySelector('[role="tablist"]')).toBe(tabList);
    expect(host.querySelector('[role="tabpanel"]')).toBe(panel);
    expect(host.querySelectorAll<HTMLButtonElement>('[role="tab"]')[0]).toBe(buttons[0]);
    expect(document.activeElement).toBe(buttons[1]);
    expect(buttons[1].getAttribute('aria-selected')).toBe('true');
    expect(mockMountCounts).toEqual({ sekolah: 1, pengguna: 1 });

    buttons[1].click();
    await waitForContent('pengguna');
    expect(mockMountCounts.pengguna).toBe(1);

    buttons[0].click();
    await waitForContent('sekolah');
    expect(mockMountCounts.sekolah).toBe(2);
    expect(host.querySelector('[role="tablist"]')).toBe(tabList);
  });
});
