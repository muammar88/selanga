import { pembayaranSppService } from '@/service/sekolah/pembayaran_spp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, defineComponent, h, nextTick, ref, type App } from 'vue';

vi.mock('@/components/Modal/SchoolForm.vue', () => ({
  default: {
    props: ['show', 'title', 'size', 'hideFooter', 'cancelLabel'],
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

vi.mock('../printKwitansiSpp', () => ({
  createKwitansiPrintJob: vi.fn(() => ({
    print: vi.fn(async () => undefined),
    cleanup: vi.fn(),
  })),
}));

import KwitansiSppModal from '../components/KwitansiSppModal.vue';
import { createKwitansiPrintJob } from '../printKwitansiSpp';

const receipt = {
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

describe('KwitansiSppModal', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  beforeEach(() => {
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

  it('reloads the same saved invoice after a preview failure without posting a payment', async () => {
    vi.mocked(pembayaranSppService.getDetailTransaction)
      .mockRejectedValueOnce({
        response: { data: { message: 'Detail sementara tidak tersedia.' } },
      })
      .mockResolvedValueOnce({
        message: 'OK',
        data: receipt,
      } as any);

    app = createApp(KwitansiSppModal, {
      show: true,
      invoiceId: 8,
    });
    app.mount(host!);
    await flushUi();

    expect(host?.textContent).toContain('Detail sementara tidak tersedia');
    const retryButton = Array.from(host?.querySelectorAll('button') ?? []).find(
      (candidate) => candidate.textContent?.trim() === 'Muat ulang kwitansi',
    );
    retryButton?.click();
    await flushUi();

    expect(pembayaranSppService.getDetailTransaction).toHaveBeenCalledTimes(2);
    expect(pembayaranSppService.getDetailTransaction).toHaveBeenNthCalledWith(1, 8);
    expect(pembayaranSppService.getDetailTransaction).toHaveBeenNthCalledWith(2, 8);
    expect(host?.textContent).toContain('KWITANSI PEMBAYARAN SPP');
    expect(host?.textContent).toContain('Sekolah Uji');
    expect(pembayaranSppService.processPayment).not.toHaveBeenCalled();
  });

  it('cleans up an in-progress print job immediately when the preview closes', async () => {
    vi.mocked(pembayaranSppService.getDetailTransaction).mockResolvedValue({
      message: 'OK',
      data: receipt,
    } as any);
    let finishPrint: (() => void) | undefined;
    const cleanup = vi.fn();
    vi.mocked(createKwitansiPrintJob).mockReturnValueOnce({
      print: () =>
        new Promise<void>((resolve) => {
          finishPrint = resolve;
        }),
      cleanup,
    });
    const show = ref(true);
    const wrapper = defineComponent({
      setup: () => () =>
        h(KwitansiSppModal, {
          show: show.value,
          invoiceId: 8,
          onClose: () => {
            show.value = false;
          },
        }),
    });

    app = createApp(wrapper);
    app.mount(host!);
    await flushUi();

    const printButton = Array.from(host?.querySelectorAll('button') ?? []).find(
      (candidate) => candidate.textContent?.trim() === 'Cetak',
    );
    printButton?.click();
    await nextTick();

    expect(createKwitansiPrintJob).toHaveBeenCalledTimes(1);
    expect(cleanup).not.toHaveBeenCalled();

    show.value = false;
    await nextTick();

    expect(cleanup).toHaveBeenCalledTimes(1);
    finishPrint?.();
    await flushUi();
  });
});
