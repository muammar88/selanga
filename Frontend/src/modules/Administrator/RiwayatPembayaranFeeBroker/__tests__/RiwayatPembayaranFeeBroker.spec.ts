import { createApp, h, nextTick, type App } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

const payments = vi.fn();
const accruals = vi.fn();
const brokerOptions = vi.fn();

vi.mock('@/service/administrator/brokers', () => ({
  brokersService: {
    options: (...args: unknown[]) => brokerOptions(...args),
  },
}));

vi.mock('@/service/administrator/brokerFees', () => ({
  brokerFeesService: {
    payments: (...args: unknown[]) => payments(...args),
    accruals: (...args: unknown[]) => accruals(...args),
    createPayment: vi.fn(),
    payment: vi.fn(),
    void: vi.fn(),
  },
}));

import RiwayatPembayaranFeeBroker from '../RiwayatPembayaranFeeBroker.vue';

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

describe('Riwayat Pembayaran Fee Broker', () => {
  it('paginates all fee balances and preserves allocations selected on prior pages', async () => {
    payments.mockResolvedValue({
      list: [],
      total: 0,
      page: 1,
      limit: 10,
      summary: { totalAmount: '0' },
    });
    brokerOptions.mockResolvedValue([
      { id: 3, name: 'Budi', isActive: true, outstanding: '0' },
    ]);
    const row = (id: string, transactionNumber: string) => ({
      id,
      brokerId: 3,
      brokerName: 'Budi',
      schoolId: 7,
      schoolName: 'Sekolah Uji',
      transactionNumber,
      feeAmount: '100000',
      paid: '0',
      outstanding: '100000',
      balanceStatus: 'BELUM_DIBAYAR' as const,
      accruedAt: '2026-11-29T00:00:00.000Z',
    });
    accruals.mockImplementation(async (params: { balanceStatus: string; page: number }) => {
      if (params.balanceStatus === 'SEBAGIAN') {
        return {
          list: [],
          total: 0,
          page: 1,
          limit: 10,
          summary: { totalFee: '0', paid: '0', outstanding: '0' },
        };
      }
      return {
        list: [
          params.page === 1
            ? row('00000000-0000-4000-8000-000000000301', 'TRX-PAGE-1')
            : row('00000000-0000-4000-8000-000000000302', 'TRX-PAGE-2'),
        ],
        total: 15,
        page: params.page,
        limit: 10,
        summary: { totalFee: '1500000', paid: '0', outstanding: '1500000' },
      };
    });

    host = document.createElement('div');
    document.body.append(host);
    app = createApp({ render: () => h(RiwayatPembayaranFeeBroker) });
    app.mount(host);
    await flush();

    Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
      .find((button) => button.textContent?.includes('Catat Pembayaran Fee'))!
      .click();
    await flush();

    const brokerSelect = Array.from(
      document.querySelectorAll<HTMLSelectElement>('select'),
    ).find((select) =>
      Array.from(select.options).some((option) => option.textContent?.includes('Budi')),
    )!;
    brokerSelect.value = '3';
    brokerSelect.dispatchEvent(new Event('change', { bubbles: true }));
    await flush();
    await flush();

    expect(accruals).toHaveBeenCalledWith(
      expect.objectContaining({
        balanceStatus: 'BELUM_DIBAYAR',
        page: 1,
        limit: 10,
      }),
    );

    const allocation = document.querySelector<HTMLInputElement>(
      'input[placeholder="Nominal alokasi"]',
    )!;
    allocation.value = '50000';
    allocation.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
      .find((button) => button.textContent?.trim() === 'Berikutnya')!
      .click();
    await flush();
    await flush();

    expect(accruals).toHaveBeenCalledWith(
      expect.objectContaining({
        balanceStatus: 'BELUM_DIBAYAR',
        page: 2,
        limit: 10,
      }),
    );
    expect(document.body.textContent).toContain('TRX-PAGE-2');
    expect(document.body.textContent).toContain('1 hak fee dipilih');
    expect(document.body.textContent).toMatch(/Rp\s*50\.000/);
  });
});
