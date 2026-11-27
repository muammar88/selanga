import { useTabStore } from '@/stores/useTabStore';
import type { Navigation } from '@/types/navigation';
import { createPinia } from 'pinia';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';

const getSummary = vi.fn();
vi.mock('@/service/administrator/ringkasan', () => ({
  administratorSummaryService: {
    get: (...args: unknown[]) => getSummary(...args),
  },
}));

import Dashboard from '../Dashboard.vue';

let app: App | undefined;
let host: HTMLDivElement | undefined;

const navigation: Navigation = [
  {
    id: 1,
    name: 'Dashboard',
    icon: 'chart-pie',
    path: 'dashboard',
    tabs: [{ id: 11, name: 'Ringkasan', path: 'ringkasan' }],
    submenus: [],
  },
  {
    id: 2,
    name: 'Manajemen Sekolah',
    icon: 'building-columns',
    path: '#',
    tabs: [],
    submenus: [
      {
        id: 21,
        name: 'Sekolah',
        icon: 'building',
        path: 'sekolah',
        tabs: [{ id: 22, name: 'Daftar Sekolah', path: 'daftar_sekolah' }],
      },
    ],
  },
];

afterEach(() => {
  app?.unmount();
  host?.remove();
  app = undefined;
  host = undefined;
  document.body.replaceChildren();
  vi.clearAllMocks();
});

describe('Administrator Dashboard Ringkasan', () => {
  it('renders server metrics, due status, and navigates with the runtime tab group', async () => {
    getSummary.mockResolvedValue({
      asOf: '2026-11-27T03:00:00.000Z',
      timezone: 'Asia/Jakarta',
      duePeriod: {
        from: '2026-11-01T00:00:00.000Z',
        untilExclusive: '2026-12-01T00:00:00.000Z',
      },
      metrics: {
        totalSchools: 12,
        activeSubscriptions: 8,
        dueThisMonth: 2,
        expiredSubscriptions: 3,
        unsetSubscriptions: 1,
      },
      attention: {
        mode: 'due_this_month',
        page: 1,
        limit: 10,
        total: 2,
        items: [
          {
            id: 7,
            uuid: '00000000-0000-4000-8000-000000000007',
            name: 'Sekolah Hari Ini',
            region: null,
            subscriptionEndAt: '2026-11-27T03:30:00.000Z',
            status: 'due_today',
            remainingCalendarDays: 0,
          },
        ],
      },
      registrationsByMonth: [
        { month: '2026-06', count: 0 },
        { month: '2026-07', count: 2 },
        { month: '2026-08', count: 0 },
        { month: '2026-09', count: 1 },
        { month: '2026-10', count: 4 },
        { month: '2026-11', count: 5 },
      ],
      recentSchools: [],
    });
    const pinia = createPinia();
    const tabs = useTabStore(pinia);
    tabs.addTab([{ id: 11, name: 'Ringkasan', path: 'ringkasan' }]);
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () => h(Dashboard, { navigation }),
    });
    app.component('font-awesome-icon', { render: () => h('span') });
    app.component('apexchart', { render: () => h('div', { 'data-chart': 'true' }) });
    app.use(pinia);
    app.mount(host);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();

    expect(getSummary).toHaveBeenCalledWith('due_this_month', 1, 10);
    expect(host.textContent).toContain('12');
    expect(host.textContent).toContain('Hari ini');
    expect(host.textContent).toContain('Tanggal akhir belum diatur: 1 sekolah');
    expect(host.querySelector('[data-chart="true"]')).not.toBeNull();

    const openList = Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.trim() === 'Buka Daftar Sekolah',
    );
    openList?.click();
    await nextTick();

    expect(tabs.activeTabPath).toBe('daftar_sekolah');
    expect(tabs.getTab.map((tab) => tab.path)).toEqual(['daftar_sekolah']);
  });
});
