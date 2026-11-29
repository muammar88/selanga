import { createApp, h, nextTick, type App } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

const list = vi.fn();
const schools = vi.fn();
const create = vi.fn();

vi.mock('@/service/administrator/broadcasts', () => ({
  broadcastsService: {
    list: (...args: unknown[]) => list(...args),
    schools: (...args: unknown[]) => schools(...args),
    create: (...args: unknown[]) => create(...args),
    detail: vi.fn(),
    recipients: vi.fn(),
  },
}));

import Broadcast from '../Broadcast.vue';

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

describe('Broadcast administrator', () => {
  it('can select school 101 through server-side school pagination', async () => {
    list.mockResolvedValue({
      list: [],
      total: 0,
      page: 1,
      limit: 10,
    });
    schools.mockImplementation(
      async (params: { page: number; limit: number }) => {
        if (params.page === 11) {
          return {
            list: [
              {
                id: 101,
                uuid: '00000000-0000-4000-8000-000000000101',
                name: 'Sekolah 101',
                region: 'Aceh',
              },
            ],
            total: 101,
            page: 11,
            limit: 10,
          };
        }
        return {
          list: Array.from({ length: 10 }, (_, index) => ({
            id: (params.page - 1) * 10 + index + 1,
            uuid: `00000000-0000-4000-8000-${String(
              (params.page - 1) * 10 + index + 1,
            ).padStart(12, '0')}`,
            name: `Sekolah ${(params.page - 1) * 10 + index + 1}`,
            region: 'Aceh',
          })),
          total: 101,
          page: params.page,
          limit: 10,
        };
      },
    );
    create.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000999',
      title: 'Pengumuman',
      body: 'Isi',
      source: 'MANUAL',
      senderName: 'Admin',
      audienceMode: 'SELECTED',
      recipientCount: 1,
      sentAt: '2026-11-29T00:00:00.000Z',
    });

    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(Broadcast) });
    app.mount(host);
    await flush();

    Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
      .find((button) => button.textContent?.includes('Tulis Pesan'))!
      .click();
    await flush();

    for (let page = 1; page < 11; page += 1) {
      Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
        .find((button) => button.textContent?.trim() === 'Berikutnya')!
        .click();
      await flush();
    }

    expect(document.body.textContent).toContain('Sekolah 101');
    const schoolLabel = Array.from(document.querySelectorAll('label')).find(
      (label) => label.textContent?.includes('Sekolah 101'),
    )!;
    schoolLabel.querySelector<HTMLInputElement>('input')!.click();
    await nextTick();

    const titleInput = Array.from(
      document.querySelectorAll<HTMLInputElement>('input'),
    ).find((input) => input.maxLength === 160)!;
    const bodyInput = document.querySelector<HTMLTextAreaElement>(
      'textarea[maxlength="10000"]',
    )!;
    titleInput.value = 'Pengumuman';
    titleInput.dispatchEvent(new Event('input', { bubbles: true }));
    bodyInput.value = 'Isi';
    bodyInput.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
      .find((button) => button.textContent?.includes('KIRIM PESAN'))!
      .click();
    await flush();

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'SELECTED',
        schoolUuids: ['00000000-0000-4000-8000-000000000101'],
      }),
    );
  });
});
