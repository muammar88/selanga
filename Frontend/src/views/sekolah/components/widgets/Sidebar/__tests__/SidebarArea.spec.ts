import { useSidebarStore } from '@/stores/sidebarStore';
import { useSekolahStore } from '@/stores/sekolahStore';
import { useTabStore } from '@/stores/useTabStore';
import type { Navigation } from '@/types/navigation';
import { createPinia } from 'pinia';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';
import SidebarArea from '../SidebarArea.vue';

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
        name: 'Daftar Siswa',
        icon: 'user-check',
        path: 'daftar_siswa',
        tabs: [{ id: 101, name: 'Daftar Siswa', path: 'daftar_siswa', icon: 'school' }],
      },
      {
        id: 12,
        name: 'Berita & Pengumuman',
        icon: 'news',
        path: 'berita_pengumuman',
        tabs: [{ id: 102, name: 'Berita', path: 'hero_settings', icon: 'news' }],
      },
      {
        id: 13,
        name: 'Submenu dengan label yang sangat panjang',
        icon: 'ikon-tidak-dikenal',
        path: 'submenu-panjang',
        tabs: [{ id: 103, name: 'Fallback', path: 'fallback', icon: 'help' }],
      },
    ],
  },
];

describe('SidebarArea sekolah', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.replaceChildren();
  });

  it('renders each submenu icon from sub.icon and preserves tab interaction', async () => {
    window.innerWidth = 1280;
    const pinia = createPinia();
    const tabStore = useTabStore(pinia);
    const sidebarStore = useSidebarStore(pinia);
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(SidebarArea, { navigation }) });
    app.use(pinia);
    app.mount(host);
    await nextTick();

    const submenuButtons = Array.from(host.querySelectorAll<HTMLButtonElement>('.sidebar-sublink'));
    const menuButton = host.querySelector<HTMLButtonElement>('.sidebar-link');
    const studentIcon = submenuButtons[0].querySelector('svg');
    const newsIcon = submenuButtons[1].querySelector('svg');
    const fallbackIcon = submenuButtons[2].querySelector('svg');

    expect(host.querySelector('.sidebar-building-image')).toBeNull();
    expect(studentIcon?.classList.contains('tabler-icon-user-check')).toBe(true);
    expect(newsIcon?.classList.contains('tabler-icon-news')).toBe(true);
    expect(fallbackIcon?.classList.contains('tabler-icon-question-mark')).toBe(true);
    expect(menuButton?.getAttribute('aria-expanded')).toBe('true');
    expect(menuButton?.getAttribute('aria-controls')).toBe('sekolah-submenu-1');
    expect(studentIcon?.getAttribute('width')).toBe('16');
    expect(studentIcon?.getAttribute('height')).toBe('16');
    expect(studentIcon?.getAttribute('aria-hidden')).toBe('true');
    expect(studentIcon?.classList.contains('shrink-0')).toBe(true);
    expect(submenuButtons.map((button) => button.textContent?.trim())).toEqual([
      'Daftar Siswa',
      'Berita & Pengumuman',
      'Submenu dengan label yang sangat panjang',
    ]);

    submenuButtons[1].click();
    await nextTick();

    expect(tabStore.activeTabPath).toBe('hero_settings');
    expect(submenuButtons[1].getAttribute('aria-current')).toBe('page');
    expect(submenuButtons[1].classList.contains('active')).toBe(true);
    expect(submenuButtons[2].querySelector('span')?.classList.contains('truncate')).toBe(true);

    window.innerWidth = 360;
    submenuButtons[2].click();
    await nextTick();

    expect(tabStore.activeTabPath).toBe('fallback');
    expect(sidebarStore.isSidebarOpen).toBe(false);
  });

  it('asks the navigation guard before replacing the active submenu group', async () => {
    window.innerWidth = 1280;
    const pinia = createPinia();
    const tabStore = useTabStore(pinia);
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(SidebarArea, { navigation }) });
    app.use(pinia);
    app.mount(host);
    await nextTick();

    const guard = vi.fn(() => false);
    const release = tabStore.registerNavigationGuard(guard);
    const submenuButtons = Array.from(host.querySelectorAll<HTMLButtonElement>('.sidebar-sublink'));

    submenuButtons[1].click();
    await nextTick();

    expect(guard).toHaveBeenCalledTimes(1);
    expect(tabStore.activeTabPath).toBe('daftar_siswa');
    expect(tabStore.tabs.map((tab) => tab.path)).toEqual(['daftar_siswa']);
    release();
  });

  it('renders only a loaded sidebar building image directly before the administrator card', async () => {
    const pinia = createPinia();
    const school = useSekolahStore(pinia);
    school.setUuid('school-a');
    school.setPageMeta({
      meta: {
        sidebar_building_image: '/public/sekolah/17/sidebar_building_image/building-a.webp',
      },
    });
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(SidebarArea, { navigation }) });
    app.use(pinia);
    app.mount(host);
    await nextTick();

    const decoration = host.querySelector<HTMLElement>('.sidebar-building-image');
    const image = decoration?.querySelector<HTMLImageElement>('img');
    const adminCard = host.querySelector<HTMLElement>('.sidebar-panel');
    const footer = host.querySelector<HTMLElement>('footer');
    const sidebarMain = host.querySelector<HTMLElement>('.sidebar-main');
    const navigationElement = host.querySelector<HTMLElement>('nav');
    const aside = host.querySelector<HTMLElement>('.sidebar-container');
    const avatar = host.querySelector<HTMLElement>('.sidebar-avatar');

    expect(image?.getAttribute('src')).toContain(
      '/public/sekolah/17/sidebar_building_image/building-a.webp',
    );
    expect(image?.getAttribute('alt')).toBe('');
    expect(image?.hasAttribute('tabindex')).toBe(false);
    expect(aside?.classList.contains('fixed')).toBe(true);
    expect(aside?.classList.contains('relative')).toBe(false);
    expect(aside?.classList.contains('isolate')).toBe(true);
    expect(decoration?.getAttribute('aria-hidden')).toBe('true');
    expect(decoration?.parentElement).toBe(sidebarMain);
    expect(navigationElement?.parentElement).toBe(sidebarMain);
    expect(decoration?.nextElementSibling).toBe(navigationElement);
    expect(footer?.contains(decoration ?? null)).toBe(false);
    expect(adminCard?.parentElement).toBe(footer);
    expect(footer?.classList.contains('sidebar-profile-footer')).toBe(true);
    expect(adminCard?.classList.contains('rounded-xl')).toBe(false);
    expect(adminCard?.classList.contains('sidebar-panel')).toBe(true);
    expect(avatar?.classList.contains('h-8')).toBe(true);
    expect(avatar?.classList.contains('w-8')).toBe(true);
    expect(avatar?.classList.contains('shadow-lg')).toBe(false);
    expect(decoration?.classList.contains('is-loaded')).toBe(false);
    expect(
      decoration && adminCard
        ? Boolean(decoration.compareDocumentPosition(adminCard) & Node.DOCUMENT_POSITION_FOLLOWING)
        : false,
    ).toBe(true);

    image?.dispatchEvent(new Event('load'));
    await nextTick();
    expect(decoration?.classList.contains('is-loaded')).toBe(true);

    image?.dispatchEvent(new Event('error'));
    await nextTick();
    expect(host.querySelector('.sidebar-building-image')).toBeNull();
    expect(host.textContent).toContain('Administrator');
  });

  it('recovers when the photo path changes and drops stale metadata on tenant switch', async () => {
    const pinia = createPinia();
    const school = useSekolahStore(pinia);
    school.setUuid('school-a');
    school.setPageMeta({
      meta: {
        sidebar_building_image: '/public/sekolah/17/sidebar_building_image/building-a.webp',
      },
    });
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(SidebarArea, { navigation }) });
    app.use(pinia);
    app.mount(host);
    await nextTick();

    host
      .querySelector<HTMLImageElement>('.sidebar-building-image img')
      ?.dispatchEvent(new Event('error'));
    await nextTick();
    expect(host.querySelector('.sidebar-building-image')).toBeNull();

    school.setPageMeta({
      meta: {
        sidebar_building_image: '/public/sekolah/17/sidebar_building_image/building-b.webp',
      },
    });
    await nextTick();
    expect(
      host.querySelector<HTMLImageElement>('.sidebar-building-image img')?.getAttribute('src'),
    ).toContain('building-b.webp');

    school.setUuid('school-b');
    await nextTick();
    expect(host.querySelector('.sidebar-building-image')).toBeNull();
    expect(host.querySelector('.sidebar-panel')).not.toBeNull();
  });
});
