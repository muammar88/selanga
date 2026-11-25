import { createApp, nextTick, type App } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sistemLogsService } from '@/service/sekolah/sistem_logs';
import SistemLogs from '../SistemLogs.vue';

vi.mock('@/service/sekolah/sistem_logs', () => ({
  sistemLogsService: {
    getAll: vi.fn(),
  },
}));

describe('SistemLogs', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  beforeEach(() => {
    vi.mocked(sistemLogsService.getAll).mockResolvedValue({
      data: {
        list: [
          {
            id: 1,
            action: 'UPDATE',
            module: 'Pengaturan Umum',
            description: 'Pengaturan sekolah diperbarui',
            user_id: null,
            ip_address: '127.0.0.1',
            meta: {
              actor: {
                name: 'Admin A',
                role: 'Admin Sekolah',
              },
            },
            created_at_formatted: '25 November 2026 11:00:00',
          },
        ],
        total: 1,
      },
    });
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('renders the admin actor from metadata instead of System', async () => {
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(SistemLogs);
    app.mount(host);

    await nextTick();
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    await nextTick();

    expect(host?.textContent).toContain('Admin A (Admin Sekolah)');
    expect(host?.textContent).not.toContain('User ID: System');
  });

  it('shows a retry state instead of an empty log table when loading fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(sistemLogsService.getAll)
      .mockRejectedValueOnce(new Error('network unavailable'))
      .mockResolvedValueOnce({
        data: {
          list: [
            {
              id: 2,
              action: 'CREATE',
              module: 'Daftar Kelas',
              description: 'Kelas berhasil ditambahkan',
              user_id: null,
              ip_address: '127.0.0.1',
              meta: {
                actor: {
                  name: 'Admin A',
                  role: 'Admin Sekolah',
                },
              },
              created_at_formatted: '25 November 2026 11:05:00',
            },
          ],
          total: 1,
        },
      });

    host = document.createElement('div');
    document.body.append(host);
    app = createApp(SistemLogs);
    app.mount(host);

    await nextTick();
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    await nextTick();

    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Riwayat log gagal dimuat');
    expect(host.querySelector('tbody')).toBeNull();

    const retryButton = Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.includes('Coba lagi'),
    );
    retryButton?.click();

    await nextTick();
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    await nextTick();

    expect(sistemLogsService.getAll).toHaveBeenCalledTimes(2);
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(host.textContent).toContain('Kelas berhasil ditambahkan');
  });
});
