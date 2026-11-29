import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';

const list = vi.fn();
const schoolOptions = vi.fn();
vi.mock('@/service/administrator/platformLogs', () => ({
  platformLogsService: {
    list: (...args: unknown[]) => list(...args),
    detail: vi.fn(),
    schools: (...args: unknown[]) => schoolOptions(...args),
  },
}));

import SistemLogPlatform from '../SistemLogPlatform.vue';

let app: App | undefined;
let host: HTMLDivElement | undefined;
afterEach(() => {
  app?.unmount();
  host?.remove();
  app = undefined;
  host = undefined;
  document.body.replaceChildren();
  vi.clearAllMocks();
});

describe('SistemLogPlatform', () => {
  it('calls the administrator-only resource and does not load school options', async () => {
    list.mockResolvedValue({
      list: [
        {
          id: 9,
          scope: 'ADMINISTRATOR',
          actorType: 'ADMINISTRATOR',
          actorId: 1,
          actorName: 'Admin Platform',
          outcome: 'SUCCESS',
          action: 'PAYMENT_CONFIRMED',
          module: 'Pembayaran Langganan',
          description: 'Mengonfirmasi pembayaran',
          school: { id: 7, uuid: 'u', name: 'Sekolah Tujuan' },
          target: { type: 'SUBSCRIPTION_PAYMENT', id: 'p1' },
          requestId: null,
          ipAddress: '127.0.0.1',
          metadata: {},
          createdAt: '2026-11-27T03:00:00.000Z',
        },
      ],
      total: 1,
    });
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () => h(SistemLogPlatform, { scope: 'administrator' }),
    });
    app.component('font-awesome-icon', { render: () => h('span') });
    app.mount(host);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();

    expect(list).toHaveBeenCalledWith(
      'administrator',
      expect.objectContaining({ page: 1, limit: 20 }),
    );
    expect(schoolOptions).not.toHaveBeenCalled();
    expect(host.textContent).toContain('System Log Administrator');
    expect(host.textContent).toContain('Sekolah Tujuan');
    expect(host.textContent).toContain('PAYMENT_CONFIRMED');
  });

  it('keeps the school scope and renders the detail action through BaseTable', async () => {
    list.mockResolvedValue({
      list: [
        {
          id: 10,
          scope: 'SCHOOL',
          actorType: 'SCHOOL_ADMIN',
          actorId: 7,
          actorName: 'Admin Sekolah',
          outcome: 'SUCCESS',
          action: 'SCHOOL_UPDATED',
          module: 'Sekolah',
          description: 'Memperbarui profil sekolah',
          school: { id: 7, uuid: 'u', name: 'Sekolah Uji' },
          target: { type: 'SCHOOL', id: '7' },
          requestId: null,
          ipAddress: null,
          metadata: {},
          createdAt: '2026-11-27T03:00:00.000Z',
        },
      ],
      total: 21,
    });
    schoolOptions.mockResolvedValue([
      { id: 7, uuid: 'u', name: 'Sekolah Uji', kabupaten_kota: 'Aceh' },
    ]);
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () => h(SistemLogPlatform, { scope: 'school' }),
    });
    app.component('font-awesome-icon', { render: () => h('span') });
    app.mount(host);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();

    expect(list).toHaveBeenCalledWith(
      'school',
      expect.objectContaining({ page: 1, limit: 20 }),
    );
    expect(schoolOptions).toHaveBeenCalled();
    expect(host.textContent).toContain('Sekolah Uji');
    expect(host.querySelector('.pagination-summary')?.textContent).toContain('21');
  });
});
