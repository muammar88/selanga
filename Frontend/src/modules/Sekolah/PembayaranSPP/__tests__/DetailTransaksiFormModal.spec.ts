import { pembayaranSppService } from '@/service/sekolah/pembayaran_spp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick, type App } from 'vue';

vi.mock('@/composables/useNotification', () => ({
  useNotification: () => ({
    displayNotification: vi.fn(),
  }),
}));

vi.mock('@/components/Modal/SchoolForm.vue', () => ({
  default: {
    props: ['show', 'title', 'size', 'cancelLabel'],
    emits: ['close', 'cancel', 'submit'],
    template: '<div v-if="show"><slot /></div>',
  },
}));

vi.mock('@/service/sekolah/pembayaran_spp', () => ({
  pembayaranSppService: {
    getDetailTransaction: vi.fn(),
    processPayment: vi.fn(),
  },
}));

import DetailTransaksiFormModal from '../components/DetailTransaksiFormModal.vue';

const detail = {
  id: 8,
  invoice_number: 'INV-8',
  description: 'SPP',
  payer_name: 'Siswa Uji',
  payment_method: 'cash',
  note: null,
  amount_paid: 100_000,
  change_amount: 0,
  total_billed: 100_000,
  paid_at: '10:00 - 26 Nov 2026',
  sekolah: {
    name: 'Sekolah Uji',
    alamat: 'Jalan Uji',
    kabupaten_kota: 'Kota Uji',
  },
  received_by: { name: 'Petugas Uji' },
  siswa: {
    name: 'Siswa Uji',
    nis: '00123',
    kelas: { name: 'X IPA' },
  },
  months: [
    {
      billing_month: 'Januari',
      billing_year: '2026',
      amount_billed: 100_000,
    },
  ],
  total_months: 1,
};

const flushUi = async () => {
  await Promise.resolve();
  await nextTick();
  await Promise.resolve();
  await nextTick();
};

describe('DetailTransaksiFormModal', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  beforeEach(() => {
    vi.mocked(pembayaranSppService.getDetailTransaction).mockResolvedValue({
      message: 'OK',
      data: detail,
    } as any);
    host = document.createElement('div');
    document.body.appendChild(host);
  });

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    vi.clearAllMocks();
  });

  it('opens the saved receipt from transaction detail without creating a payment', async () => {
    let openedInvoiceId: number | null = null;
    app = createApp(DetailTransaksiFormModal, {
      show: true,
      id: 8,
      onOpenReceipt: (id: number) => {
        openedInvoiceId = id;
      },
    });
    app.mount(host!);
    await flushUi();

    expect(pembayaranSppService.getDetailTransaction).toHaveBeenCalledWith(8);
    expect(host?.textContent).toContain('X IPA');

    const receiptButton = Array.from(host?.querySelectorAll('button') ?? []).find((candidate) =>
      candidate.textContent?.includes('Cetak Ulang Kwitansi'),
    );
    receiptButton?.click();

    expect(openedInvoiceId).toBe(8);
    expect(pembayaranSppService.processPayment).not.toHaveBeenCalled();
  });
});
