/// <reference lib="dom" />

import { useAuthStore } from '@/stores/authStore';
import { useTabStore } from '@/stores/useTabStore';
import type { Navigation } from '@/types/navigation';
import type { Tab } from '@/types/tab';
import { createPinia } from 'pinia';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, type App } from 'vue';
import ContentViews from '../ContentViews.vue';

const mockMountCounts = { siswa: 0, pegawai: 0, kelas: 0 };

vi.mock('@/views/sekolah/components/registry/tabComponents', async () => {
  const { h: createElement } = await import('vue');

  const page = (key: 'siswa' | 'pegawai' | 'kelas', label: string) => ({
    name: `TestPage-${key}`,
    setup() {
      mockMountCounts[key] += 1;
      return () => createElement('div', { 'data-page': key }, label);
    },
  });

  return {
    tabComponents: {
      siswa: page('siswa', 'Konten siswa'),
      pegawai: page('pegawai', 'Konten pegawai'),
      kelas: page('kelas', 'Konten kelas'),
      notFound: page('siswa', 'Konten fallback'),
    },
  };
});

const navigation: Navigation = [
  {
    id: 1,
    name: 'Siswa',
    icon: 'school',
    path: 'siswa',
    tabs: [],
    submenus: [
      {
        id: 11,
        name: 'Data Siswa',
        icon: 'id',
        path: 'data-siswa',
        tabs: [
          { id: 101, name: 'Siswa', path: 'siswa', icon: 'history' },
          { id: 102, name: 'Pegawai', path: 'pegawai', icon: 'users' },
          { id: 103, name: 'Kelas', path: 'kelas', icon: 'chalkboard' },
        ],
      },
    ],
  },
];

const tabs: Tab[] = [
  { id: 101, name: 'Siswa', path: 'siswa', icon: 'history' },
  { id: 102, name: 'Pegawai', path: 'pegawai', icon: 'users' },
  { id: 103, name: 'Kelas', path: 'kelas', icon: 'chalkboard' },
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
  mockMountCounts.siswa = 0;
  mockMountCounts.pegawai = 0;
  mockMountCounts.kelas = 0;
});

describe('ContentViews Sekolah', () => {
  it('keeps the tab bar and icon nodes mounted while only the active panel remounts', async () => {
    const pinia = createPinia();
    const store = useTabStore(pinia);
    store.addTab(tabs);

    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(ContentViews, { navigation }) });
    app.use(pinia);
    app.mount(host);
    await waitForContent('siswa');

    const tabList = host.querySelector<HTMLElement>('[role="tablist"]');
    const panel = host.querySelector<HTMLElement>('[role="tabpanel"]');
    const buttons = Array.from(host.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const icon = buttons[0].querySelector('svg');
    const sessionClock = host.querySelector<HTMLTimeElement>('time.session-datetime');

    expect(tabList).not.toBeNull();
    expect(panel).not.toBeNull();
    expect(buttons).toHaveLength(3);
    expect(icon).not.toBeNull();
    expect(sessionClock).not.toBeNull();
    expect(sessionClock?.dateTime).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(mockMountCounts.siswa).toBe(1);

    buttons[1].focus();
    buttons[1].click();
    await waitForContent('pegawai');

    expect(host.querySelector('[role="tablist"]')).toBe(tabList);
    expect(host.querySelector('[role="tabpanel"]')).toBe(panel);
    expect(host.querySelectorAll<HTMLButtonElement>('[role="tab"]')[0]).toBe(buttons[0]);
    expect(host.querySelectorAll<HTMLButtonElement>('[role="tab"]')[0].querySelector('svg')).toBe(
      icon,
    );
    expect(document.activeElement).toBe(buttons[1]);
    expect(buttons[1].getAttribute('aria-selected')).toBe('true');
    expect(mockMountCounts).toEqual({ siswa: 1, pegawai: 1, kelas: 0 });
    expect(host.querySelector('time.session-datetime')).toBe(sessionClock);

    buttons[1].click();
    await waitForContent('pegawai');
    expect(mockMountCounts.pegawai).toBe(1);

    buttons[0].click();
    await waitForContent('siswa');
    expect(mockMountCounts.siswa).toBe(2);
    expect(host.querySelector('[role="tablist"]')).toBe(tabList);

    buttons[1].click();
    buttons[2].click();
    await waitForContent('kelas');

    expect(store.activeTabPath).toBe('kelas');
    expect(buttons[2].getAttribute('aria-selected')).toBe('true');
    expect(mockMountCounts.kelas).toBe(1);
  });

  it('moves focus and selection with arrow, Home, and End keys', async () => {
    const pinia = createPinia();
    const store = useTabStore(pinia);
    store.addTab(tabs);

    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(ContentViews, { navigation }) });
    app.use(pinia);
    app.mount(host);
    await waitForContent('siswa');

    const buttons = Array.from(host.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    buttons[0].focus();
    buttons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await waitForContent('pegawai');
    expect(store.activeTabPath).toBe('pegawai');
    expect(document.activeElement).toBe(buttons[1]);

    buttons[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    await waitForContent('kelas');
    expect(store.activeTabPath).toBe('kelas');
    expect(document.activeElement).toBe(buttons[2]);

    buttons[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    await waitForContent('siswa');
    expect(store.activeTabPath).toBe('siswa');
    expect(document.activeElement).toBe(buttons[0]);
  });

  it('shows the administrator session message and current tab breadcrumb', async () => {
    const pinia = createPinia();
    const store = useTabStore(pinia);
    const authStore = useAuthStore(pinia);
    store.addTab(tabs);
    store.setActiveTab('pegawai');
    authStore.user = {
      id: 1,
      name: 'Administrator',
      username: 'admin',
      role: 'admin',
    };

    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(ContentViews, { navigation }) });
    app.use(pinia);
    app.mount(host);
    await waitForContent('pegawai');

    expect(host.querySelector('.session-message')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Sesi administrator aktif. Seluruh aksi Anda pada panel ini tercatat dalam audit log sistem.',
    );

    const breadcrumb = host.querySelector<HTMLElement>('nav[aria-label="Breadcrumb"]');
    expect(breadcrumb).not.toBeNull();
    expect(breadcrumb?.querySelector('ol')).not.toBeNull();
    expect(
      Array.from(breadcrumb?.querySelectorAll('.session-breadcrumb__label') ?? []).map(
        (item) => item.textContent?.trim(),
      ),
    ).toEqual(['Siswa', 'Data Siswa', 'Pegawai']);
    expect(
      breadcrumb
        ?.querySelectorAll('.session-breadcrumb__label')
        .item(2)
        .getAttribute('aria-current'),
    ).toBe('page');
    expect(
      Array.from(breadcrumb?.querySelectorAll('.session-breadcrumb__separator') ?? []).every(
        (separator) => separator.getAttribute('aria-hidden') === 'true',
      ),
    ).toBe(true);
    expect(breadcrumb?.querySelectorAll('a')).toHaveLength(0);
    expect(host.querySelector('.session-message__icon')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows the employee message without administrator audit copy', async () => {
    const pinia = createPinia();
    const store = useTabStore(pinia);
    const authStore = useAuthStore(pinia);
    store.addTab(tabs);
    authStore.user = {
      id: 2,
      name: 'Pegawai',
      username: 'pegawai',
      role: 'pegawai',
    };

    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(ContentViews, { navigation }) });
    app.use(pinia);
    app.mount(host);
    await waitForContent('siswa');

    expect(host.querySelector('.session-message')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Sesi pegawai aktif. Selamat datang di panel pegawai. Silakan akses layanan sesuai hak akses Anda.',
    );
    expect(host.textContent).not.toContain('audit log sistem');
  });

  it('uses the neutral message for an unknown role', async () => {
    const pinia = createPinia();
    const store = useTabStore(pinia);
    const authStore = useAuthStore(pinia);
    store.addTab(tabs);
    authStore.user = {
      id: 3,
      name: 'Pengguna',
      username: 'pengguna',
      role: 'role-baru',
    };

    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(ContentViews, { navigation }) });
    app.use(pinia);
    app.mount(host);
    await waitForContent('siswa');

    expect(host.querySelector('.session-message')?.textContent?.trim()).toBe(
      'Informasi sesi belum tersedia.',
    );
  });
});
