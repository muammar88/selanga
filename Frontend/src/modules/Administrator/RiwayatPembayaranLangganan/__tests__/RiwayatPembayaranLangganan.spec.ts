import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';

const list = vi.fn();
const summary = vi.fn();
const schools = vi.fn();
vi.mock('@/service/administrator/subscriptionPayments', () => ({
  subscriptionPaymentsService: {
    list: (...args: unknown[]) => list(...args),
    summary: (...args: unknown[]) => summary(...args),
    schools: (...args: unknown[]) => schools(...args),
    create: vi.fn(),
    uploadProof: vi.fn(),
    detail: vi.fn(),
    preview: vi.fn(),
    confirm: vi.fn(),
    cancel: vi.fn(),
    proofUrl: vi.fn(),
  },
}));

import RiwayatPembayaranLangganan from '../RiwayatPembayaranLangganan.vue';

let app: App | undefined;
let host: HTMLDivElement | undefined;
afterEach(() => {
  app?.unmount();
  host?.remove();
  app = undefined;
  host = undefined;
  document.body.replaceChildren();
  sessionStorage.clear();
  vi.clearAllMocks();
});

describe('Riwayat Pembayaran Langganan', () => {
  it('uses confirmed monthly summary independently from the paginated table', async () => {
    list.mockResolvedValue({
      list: [
        {
          id: '00000000-0000-4000-8000-000000000111',
          transactionNumber: 'SEL-20261127-ABCDEF',
          schoolId: 7,
          schoolName: 'Sekolah Uji',
          amount: '1500000',
          currency: 'IDR',
          durationMonths: 1,
          paidAt: '2026-11-27T02:00:00.000Z',
          method: 'BANK_TRANSFER',
          reference: null,
          note: null,
          status: 'PENDING_CONFIRMATION',
          proofAvailable: false,
          proofRevision: 0,
          recordedByName: 'Admin',
          confirmedAt: null,
          confirmedByName: null,
          cancelledAt: null,
          cancelReason: null,
          createdAt: '2026-11-27T02:01:00.000Z',
        },
      ],
      total: 41,
    });
    summary.mockResolvedValue({
      asOf: '2026-11-27T03:00:00.000Z',
      timezone: 'Asia/Jakarta',
      period: {
        from: '2026-11-01T00:00:00.000Z',
        untilExclusive: '2026-12-01T00:00:00.000Z',
      },
      totalAmount: '9000000',
      transactionCount: 6,
      distinctSchools: 4,
    });
    schools.mockResolvedValue([]);
    host = document.createElement('div');
    document.body.append(host);
    app = createApp({
      render: () => h(RiwayatPembayaranLangganan),
    });
    app.component('font-awesome-icon', { render: () => h('span') });
    app.mount(host);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();

    const text = host.textContent?.replace(/\s+/g, ' ') ?? '';
    expect(text).toContain('Rp 9.000.000');
    expect(text).toContain('6');
    expect(text).toContain('4');
    expect(text).toContain('SEL-20261127-ABCDEF');
    expect(text).toContain('Pending');
    expect(text).toContain('Total Data: 41');
  });
});
