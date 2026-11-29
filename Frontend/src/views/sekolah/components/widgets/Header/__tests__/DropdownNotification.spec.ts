import { createApp, h, nextTick, type App } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

const unreadCount = vi.fn();
const list = vi.fn();
const detail = vi.fn();
const markRead = vi.fn();

vi.mock('@/service/sekolah/notifications', () => ({
  notificationsService: {
    unreadCount: (...args: unknown[]) => unreadCount(...args),
    list: (...args: unknown[]) => list(...args),
    detail: (...args: unknown[]) => detail(...args),
    markRead: (...args: unknown[]) => markRead(...args),
  },
}));

import DropdownNotification from '../DropdownNotification.vue';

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

async function flush() {
  await Promise.resolve();
  await Promise.resolve();
  await nextTick();
}

describe('DropdownNotification sekolah', () => {
  it('renders the server badge, does not mark on open, and updates count only after read succeeds', async () => {
    unreadCount.mockResolvedValue(2);
    list.mockResolvedValue({
      list: [
        {
          id: '00000000-0000-4000-8000-000000000101',
          title: 'Pembayaran dikonfirmasi',
          source: 'SYSTEM',
          sentAt: '2026-11-29T00:00:00.000Z',
          readAt: null,
        },
      ],
      total: 1,
      unreadCount: 2,
      page: 1,
      limit: 5,
    });
    detail.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000101',
      title: 'Pembayaran dikonfirmasi',
      body: 'Pembayaran berhasil.',
      source: 'SYSTEM',
      sentAt: '2026-11-29T00:00:00.000Z',
      readAt: null,
    });
    markRead.mockResolvedValue({
      readAt: '2026-11-29T00:01:00.000Z',
      unreadCount: 1,
    });

    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(DropdownNotification) });
    app.mount(host);
    await flush();

    expect(host.textContent).toContain('2');
    const bell = host.querySelector<HTMLButtonElement>(
      'button[aria-label="Notifikasi sekolah"]',
    )!;
    bell.click();
    await flush();

    expect(markRead).not.toHaveBeenCalled();
    const message = Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.includes('Pembayaran dikonfirmasi'),
    )!;
    message.click();
    await flush();
    await flush();

    expect(detail).toHaveBeenCalledWith(
      '00000000-0000-4000-8000-000000000101',
    );
    expect(markRead).toHaveBeenCalledTimes(1);
    expect(bell.textContent).toContain('1');
  });

  it('resumes polling after a stale count request is invalidated by mark-read', async () => {
    let resolveStaleCount!: (count: number) => void;
    unreadCount
      .mockImplementationOnce(
        () =>
          new Promise<number>((resolve) => {
            resolveStaleCount = resolve;
          }),
      )
      .mockResolvedValueOnce(0);
    list.mockResolvedValue({
      list: [
        {
          id: '00000000-0000-4000-8000-000000000102',
          title: 'Pesan baru',
          source: 'MANUAL',
          sentAt: '2026-11-29T00:00:00.000Z',
          readAt: null,
        },
      ],
      total: 1,
      unreadCount: 1,
      page: 1,
      limit: 5,
    });
    detail.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000102',
      title: 'Pesan baru',
      body: 'Isi',
      source: 'MANUAL',
      sentAt: '2026-11-29T00:00:00.000Z',
      readAt: null,
    });
    markRead.mockResolvedValue({
      readAt: '2026-11-29T00:01:00.000Z',
      unreadCount: 0,
    });

    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(DropdownNotification) });
    app.mount(host);
    await flush();

    host.querySelector<HTMLButtonElement>(
      'button[aria-label="Notifikasi sekolah"]',
    )!.click();
    await flush();
    const message = Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.includes('Pesan baru'),
    )!;
    message.click();
    await flush();
    await flush();

    resolveStaleCount(2);
    await flush();
    window.dispatchEvent(new Event('focus'));
    await flush();

    expect(unreadCount).toHaveBeenCalledTimes(2);
    expect(host.querySelector('button[aria-label="Notifikasi sekolah"]')?.textContent?.trim()).toBe('');
  });

  it('does not let a stale message-list response restore a read badge', async () => {
    let resolveStaleList!: (value: unknown) => void;
    unreadCount.mockResolvedValue(1);
    list
      .mockResolvedValueOnce({
        list: [
          {
            id: '00000000-0000-4000-8000-000000000103',
            title: 'Pesan untuk dibaca',
            source: 'MANUAL',
            sentAt: '2026-11-29T00:00:00.000Z',
            readAt: null,
          },
        ],
        total: 1,
        unreadCount: 1,
        page: 1,
        limit: 5,
      })
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveStaleList = resolve;
          }),
      );
    detail.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000103',
      title: 'Pesan untuk dibaca',
      body: 'Isi',
      source: 'MANUAL',
      sentAt: '2026-11-29T00:00:00.000Z',
      readAt: null,
    });
    markRead.mockResolvedValue({
      readAt: '2026-11-29T00:01:00.000Z',
      unreadCount: 0,
    });

    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(DropdownNotification) });
    app.mount(host);
    await flush();

    const bell = host.querySelector<HTMLButtonElement>(
      'button[aria-label="Notifikasi sekolah"]',
    )!;
    bell.click();
    await flush();
    const message = Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.includes('Pesan untuk dibaca'),
    )!;
    message.click();
    await flush();
    await flush();

    expect(bell.textContent).not.toContain('1');
    resolveStaleList({
      list: [
        {
          id: '00000000-0000-4000-8000-000000000103',
          title: 'Pesan untuk dibaca',
          source: 'MANUAL',
          sentAt: '2026-11-29T00:00:00.000Z',
          readAt: null,
        },
      ],
      total: 1,
      unreadCount: 1,
      page: 1,
      limit: 10,
    });
    await flush();

    expect(bell.textContent).not.toContain('1');
  });

  it('binds read responses to the original message when the selection changes', async () => {
    const messageA = '00000000-0000-4000-8000-000000000104';
    const messageB = '00000000-0000-4000-8000-000000000105';
    let resolveReadA!: (value: unknown) => void;
    unreadCount.mockResolvedValue(2);
    list.mockResolvedValue({
      list: [
        {
          id: messageA,
          title: 'Pesan A',
          source: 'MANUAL',
          sentAt: '2026-11-29T00:00:00.000Z',
          readAt: null,
        },
        {
          id: messageB,
          title: 'Pesan B',
          source: 'MANUAL',
          sentAt: '2026-11-29T00:00:00.000Z',
          readAt: null,
        },
      ],
      total: 2,
      unreadCount: 2,
      page: 1,
      limit: 5,
    });
    detail.mockImplementation(async (id: string) => ({
      id,
      title: id === messageA ? 'Pesan A' : 'Pesan B',
      body: id === messageA ? 'Isi A' : 'Isi B',
      source: 'MANUAL',
      sentAt: '2026-11-29T00:00:00.000Z',
      readAt: null,
    }));
    markRead
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveReadA = resolve;
          }),
      )
      .mockRejectedValueOnce(new Error('read B failed'))
      .mockResolvedValueOnce({
        readAt: '2026-11-29T00:02:00.000Z',
        unreadCount: 1,
      });

    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(DropdownNotification) });
    app.mount(host);
    await flush();

    const bell = host.querySelector<HTMLButtonElement>(
      'button[aria-label="Notifikasi sekolah"]',
    )!;
    bell.click();
    await flush();
    Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
      .find((button) => button.textContent?.includes('Pesan A'))!
      .click();
    await flush();

    document.querySelector<HTMLButtonElement>(
      'button[aria-label="Tutup modal"]',
    )!.click();
    await flush();
    bell.click();
    await flush();
    Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
      .find((button) => button.textContent?.includes('Pesan B'))!
      .click();
    await flush();
    await flush();

    expect(document.body.textContent).toContain('Isi B');
    expect(document.body.textContent).toContain('Status baca gagal disimpan');

    resolveReadA({
      readAt: '2026-11-29T00:01:00.000Z',
      unreadCount: 1,
    });
    await flush();

    expect(document.body.textContent).toContain('Isi B');
    expect(document.body.textContent).not.toContain('Dibaca ');
    expect(document.body.textContent).toContain('Ulangi status baca');

    Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
      .find((button) => button.textContent?.includes('Ulangi status baca'))!
      .click();
    await flush();
    await flush();

    expect(markRead).toHaveBeenNthCalledWith(3, messageB);
  });
});
