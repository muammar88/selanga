import type { Navigation } from '@/types/navigation';
import { createApp, h, nextTick, type App } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import GrupPenggunaFormModal from '../GrupPenggunaFormModal.vue';

const accessOptions: Navigation = [
  {
    id: 1,
    name: 'Pengaturan',
    icon: 'settings',
    path: 'pengaturan',
    tabs: [],
    submenus: [
      {
        id: 2,
        name: 'Sistem',
        icon: 'computer',
        path: 'sistem',
        tabs: [
          { id: 20, name: 'Grup Pengguna', path: 'grup_pengguna' },
          { id: 21, name: 'Pengguna', path: 'pengguna' },
        ],
      },
      {
        id: 3,
        name: 'Informasi',
        icon: 'info-circle',
        path: 'informasi',
        tabs: [{ id: 30, name: 'Broadcast', path: 'broadcast' }],
      },
      {
        id: 4,
        name: 'System Log',
        icon: 'logs',
        path: 'system_log',
        tabs: [{ id: 40, name: 'Log Sekolah', path: 'system_log_sekolah' }],
      },
    ],
  },
];

let app: App | undefined;
let host: HTMLDivElement | undefined;
afterEach(() => {
  app?.unmount();
  host?.remove();
  app = undefined;
  host = undefined;
  document.body.replaceChildren();
});

describe('GrupPenggunaFormModal', () => {
  it('never renders Sistem or Broadcast as grantable leaf tabs', async () => {
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () =>
        h(GrupPenggunaFormModal, {
          show: true,
          group: null,
          accessOptions,
          loading: false,
          serverError: '',
        }),
    });
    app.component('IconX', { render: () => null });
    app.component('IconPlus', { render: () => null });
    app.mount(host);
    await nextTick();

    const text = document.querySelector('fieldset')?.textContent ?? '';
    expect(text).toContain('Log Sekolah');
    const labels = Array.from(document.querySelectorAll('label')).map(
      (label) => label.textContent ?? '',
    );
    expect(labels.some((label) => label.includes('Grup Pengguna'))).toBe(false);
    expect(labels.some((label) => label.includes('Broadcast'))).toBe(false);
    expect(
      Array.from(document.querySelectorAll('label')).some((label) =>
        label.textContent?.includes('Sistem'),
      ),
    ).toBe(false);
  });
});
