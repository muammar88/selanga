import SessionInfoBar from '@/components/Session/SessionInfoBar.vue';
import type { BreadcrumbItem } from '@/utils/sessionInfo';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, ref, type App } from 'vue';

let app: App | undefined;
let host: HTMLDivElement | undefined;

function mountSessionInfoBar(
  role = 'admin',
  initialBreadcrumb: BreadcrumbItem[] = [{ label: 'Dashboard' }, { label: 'Ringkasan' }],
  sessionMessage?: { opening: string; detail: string },
) {
  const breadcrumb = ref(initialBreadcrumb);
  host = document.createElement('div');
  document.body.append(host);
  app = createApp({
    setup() {
      return () =>
        h(SessionInfoBar, {
          role,
          breadcrumb: breadcrumb.value,
          sessionMessage,
        });
    },
  });
  app.mount(host);
  return { breadcrumb };
}

afterEach(() => {
  app?.unmount();
  host?.remove();
  app = undefined;
  host = undefined;
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('SessionInfoBar', () => {
  it('shows the local date and 24-hour clock immediately, then updates the snapshot every second', async () => {
    vi.useFakeTimers();
    const initialTime = new Date(2026, 10, 26, 23, 59, 59, 500);
    vi.setSystemTime(initialTime);
    mountSessionInfoBar();

    const clock = host?.querySelector<HTMLTimeElement>('time.session-datetime');
    expect(clock).not.toBeNull();
    expect(clock?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Kamis, 26 November 2026 · 23:59:59',
    );
    expect(clock?.dateTime).toBe(initialTime.toISOString());
    expect(clock?.hasAttribute('aria-live')).toBe(false);

    vi.advanceTimersByTime(1_000);
    await nextTick();

    expect(clock?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Jumat, 27 November 2026 · 00:00:00',
    );
    expect(clock?.dateTime).toBe(new Date(initialTime.getTime() + 1_000).toISOString());
  });

  it('keeps one clock while changing breadcrumbs and preserves role copy', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 26, 14, 35, 8, 0));
    const { breadcrumb } = mountSessionInfoBar();

    expect(host?.querySelectorAll('time.session-datetime')).toHaveLength(1);
    expect(host?.querySelector('.session-message')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Sesi administrator aktif. Seluruh aksi Anda pada panel ini tercatat dalam audit log sistem.',
    );

    breadcrumb.value = [
      { label: 'Dashboard' },
      { label: 'Label breadcrumb yang jauh lebih panjang tanpa spasi'.repeat(8) },
    ];
    await nextTick();

    expect(host?.querySelectorAll('time.session-datetime')).toHaveLength(1);
    expect(host?.querySelector('time.session-datetime')?.textContent).toContain('14:35:08');
    expect(host?.textContent).toContain('Label breadcrumb yang jauh lebih panjang tanpa spasi');

    breadcrumb.value = [];
    await nextTick();

    expect(host?.querySelector('nav[aria-label="Breadcrumb"]')).toBeNull();
    expect(host?.querySelectorAll('time.session-datetime')).toHaveLength(1);
    expect(host?.querySelector('time.session-datetime')?.textContent).toContain('14:35:08');
  });

  it('clears its interval on unmount and creates one fresh interval when remounted', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 26, 10, 0, 0, 0));
    const setIntervalSpy = vi.spyOn(window, 'setInterval');
    const clearIntervalSpy = vi.spyOn(window, 'clearInterval');

    mountSessionInfoBar('pegawai');
    const firstTimer = setIntervalSpy.mock.results[0]?.value;
    expect(setIntervalSpy).toHaveBeenCalledTimes(1);
    expect(firstTimer).toBeDefined();

    const firstApp = app;
    const firstHost = host;
    firstApp?.unmount();
    firstHost?.remove();
    expect(clearIntervalSpy).toHaveBeenCalledWith(firstTimer);

    mountSessionInfoBar('pegawai');
    expect(setIntervalSpy).toHaveBeenCalledTimes(2);
    expect(host?.querySelectorAll('time.session-datetime')).toHaveLength(1);
    expect(host?.querySelector('.session-message')?.textContent).toContain('Sesi pegawai aktif.');
  });

  it('uses a platform message override without changing the shared timer or breadcrumb', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 27, 10, 0, 0, 0));
    mountSessionInfoBar('admin', [{ label: 'Dashboard' }, { label: 'Ringkasan' }], {
      opening: 'Masuk sebagai Administrator Platform.',
      detail: '',
    });
    expect(host?.querySelector('.session-message')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Masuk sebagai Administrator Platform.',
    );
    expect(host?.querySelectorAll('time.session-datetime')).toHaveLength(1);
    expect(host?.querySelectorAll('nav[aria-label="Breadcrumb"] li')).toHaveLength(2);
  });
});
