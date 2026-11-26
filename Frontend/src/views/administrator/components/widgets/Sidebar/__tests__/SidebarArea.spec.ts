import { useSidebarStore } from '@/stores/sidebarStore';
import { useTabStore } from '@/stores/useTabStore';
import type { Navigation } from '@/types/navigation';
import { createPinia } from 'pinia';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';
import SidebarArea from '../SidebarArea.vue';

const navigation: Navigation = [
  {
    id: 1,
    name: 'Pengaturan',
    icon: 'school',
    path: 'pengaturan',
    tabs: [],
    submenus: [
      {
        id: 11,
        name: 'Sistem',
        icon: 'computer',
        path: 'sistem',
        tabs: [{ id: 101, name: 'Sistem', path: 'pengguna', icon: 'users' }],
      },
      {
        id: 12,
        name: 'Konfigurasi',
        icon: 'screwdriver-wrench',
        path: 'konfigurasi',
        tabs: [{ id: 102, name: 'Konfigurasi', path: 'role_permission', icon: 'shield' }],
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

describe('SidebarArea administrator', () => {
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

    const submenuButtons = Array.from(
      host.querySelectorAll<HTMLButtonElement>('.sidebar-submenu-link'),
    );
    const menuButton = host.querySelector<HTMLButtonElement>('.sidebar-link');
    const systemIcon = submenuButtons[0].querySelector('svg');
    const configurationIcon = submenuButtons[1].querySelector('svg');
    const fallbackIcon = submenuButtons[2].querySelector('svg');

    expect(systemIcon?.classList.contains('tabler-icon-device-desktop')).toBe(true);
    expect(configurationIcon?.classList.contains('tabler-icon-tools')).toBe(true);
    expect(fallbackIcon?.classList.contains('tabler-icon-layout-grid')).toBe(true);
    expect(menuButton?.getAttribute('aria-expanded')).toBe('true');
    expect(menuButton?.getAttribute('aria-controls')).toBe('administrator-submenu-1');
    expect(systemIcon?.getAttribute('width')).toBe('16');
    expect(systemIcon?.getAttribute('height')).toBe('16');
    expect(systemIcon?.getAttribute('aria-hidden')).toBe('true');
    expect(systemIcon?.classList.contains('shrink-0')).toBe(true);
    expect(submenuButtons.map((button) => button.textContent?.trim())).toEqual([
      'Sistem',
      'Konfigurasi',
      'Submenu dengan label yang sangat panjang',
    ]);

    submenuButtons[1].click();
    await nextTick();

    expect(tabStore.activeTabPath).toBe('role_permission');
    expect(submenuButtons[1].getAttribute('aria-current')).toBe('page');
    expect(submenuButtons[1].classList.contains('active')).toBe(true);
    expect(submenuButtons[2].querySelector('span')?.classList.contains('truncate')).toBe(true);

    window.innerWidth = 360;
    submenuButtons[2].click();
    await nextTick();

    expect(tabStore.activeTabPath).toBe('fallback');
    expect(sidebarStore.isSidebarOpen).toBe(false);
  });
});
