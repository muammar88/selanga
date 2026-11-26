import { pembayaranSppService } from '@/service/sekolah/pembayaran_spp';
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';
import { createPinia, setActivePinia, type Pinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick, type App } from 'vue';

vi.mock('@/composables/useNotification', () => ({
  useNotification: () => ({
    displayNotification: vi.fn(),
  }),
}));

vi.mock('@/service/sekolah/pembayaran_spp', () => ({
  pembayaranSppService: {
    findSiswaByNis: vi.fn(),
    getTodayTransactions: vi.fn(),
    processPayment: vi.fn(),
    getDetailTransaction: vi.fn(),
    getTagihanSiswa: vi.fn(),
  },
}));

vi.mock('../components/DetailTransaksiFormModal.vue', () => ({
  default: {
    name: 'DetailTransaksiFormModalStub',
    props: ['show', 'id'],
    emits: ['close', 'open-receipt'],
    template: '<div data-testid="detail-modal">{{ show }} {{ id }}</div>',
  },
}));

vi.mock('../components/KwitansiSppModal.vue', () => ({
  default: {
    name: 'KwitansiSppModalStub',
    props: ['show', 'invoiceId'],
    emits: ['close'],
    template:
      '<div data-testid="receipt-modal">{{ show ? "Kwitansi " + invoiceId : "Tertutup" }}</div>',
  },
}));

import PembayaranSPP from '../PembayaranSPP.vue';

const student = {
  id: 7,
  name: 'Siswa Uji',
  nis: '00123',
  kelas: { name: 'X IPA' },
};

const bills = [
  {
    id: 11,
    siswa_id: 7,
    amount_billed: 100_000,
    amount_paid: 0,
    billing_month: 'Januari',
    billing_year: '2026',
    paid_at: null,
    siswa: { name: 'Siswa Uji', nis: '00123' },
    installment_info: {
      installment_number: null,
      description: 'SPP Januari',
    },
  },
  {
    id: 12,
    siswa_id: 7,
    amount_billed: 200_000,
    amount_paid: 0,
    billing_month: 'Februari',
    billing_year: '2026',
    paid_at: null,
    siswa: { name: 'Siswa Uji', nis: '00123' },
    installment_info: {
      installment_number: null,
      description: 'SPP Februari',
    },
  },
];

const lookupResponse = {
  message: 'Berhasil',
  data: {
    siswa: student,
    list: bills,
  },
};

const flushUi = async () => {
  await Promise.resolve();
  await nextTick();
  await Promise.resolve();
  await nextTick();
};

describe('PembayaranSPP', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;
  let pinia: Pinia;

  const mountApp = () => {
    host = document.createElement('div');
    document.body.appendChild(host);
    app = createApp(PembayaranSPP);
    app.use(pinia);
    app.mount(host);
  };

  beforeEach(() => {
    pinia = createPinia();
    setActivePinia(pinia);
    useSekolahStore().uuid = 'school-a';
    vi.mocked(pembayaranSppService.getTodayTransactions).mockResolvedValue({
      message: 'OK',
      data: [],
    } as any);
    vi.mocked(pembayaranSppService.findSiswaByNis).mockResolvedValue(lookupResponse as any);
    vi.mocked(pembayaranSppService.processPayment).mockResolvedValue({
      message: 'OK',
      data: {
        invoice_id: 900,
        invoice_number: 'INV-900',
        total_billed: 300_000,
        amount_paid: 300_000,
        change_amount: 0,
      },
    } as any);

    mountApp();
  });

  afterEach(async () => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
    vi.clearAllMocks();
  });

  const setNis = async (value: string) => {
    const input = host?.querySelector<HTMLInputElement>('#nis-siswa');
    if (!input) throw new Error('Input NIS tidak ditemukan');
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
  };

  const submitSearch = async () => {
    const form = host?.querySelector('form');
    if (!form) throw new Error('Form pencarian tidak ditemukan');
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await flushUi();
  };

  const clickPayment = async () => {
    const button = getPaymentButton();
    if (!button) throw new Error('Tombol Bayar tidak ditemukan');
    button.click();
    await nextTick();
  };

  const getPaymentButton = () =>
    Array.from(host?.querySelectorAll('button') ?? []).find(
      (candidate) => candidate.textContent?.trim() === 'Bayar',
    );

  const selectBill = async (period: string) => {
    const label = Array.from(host?.querySelectorAll('label') ?? []).find((candidate) =>
      candidate.textContent?.includes(period),
    );
    const checkbox = label?.querySelector<HTMLInputElement>('input[type="checkbox"]');
    if (!checkbox) throw new Error(`Checkbox ${period} tidak ditemukan`);
    checkbox.click();
    await nextTick();
  };

  it('shows the student photo and restores photos on the next lookup after a load error', async () => {
    const photo = '/public/sekolah/3/siswa/siswa.webp';
    vi.mocked(pembayaranSppService.findSiswaByNis).mockResolvedValue({
      ...lookupResponse,
      data: { siswa: { ...student, photo }, list: [] },
    } as any);

    await setNis('00123');
    await submitSearch();

    const image = host?.querySelector<HTMLImageElement>('img[alt="Foto Siswa Uji"]');
    expect(image?.getAttribute('src')).toBe(`${API_URL}${photo}`);
    image?.dispatchEvent(new Event('error'));
    await nextTick();
    expect(host?.querySelector('img[alt="Foto Siswa Uji"]')).toBeNull();
    expect(host?.querySelector('[aria-labelledby="student-profile-title"] span')?.textContent).toBe('S');

    await submitSearch();
    expect(host?.querySelector('img[alt="Foto Siswa Uji"]')).not.toBeNull();
  });

  it('shows initials when the student has no photo', async () => {
    await setNis('00123');
    await submitSearch();

    const profile = host?.querySelector('[aria-labelledby="student-profile-title"]');
    expect(profile?.querySelector('img')).toBeNull();
    expect(profile?.querySelector('span')?.textContent).toBe('S');
  });

  it('uses the same exact NIS lookup from Enter and the Cari button while preserving leading zeroes', async () => {
    await setNis(' 00123 ');
    await submitSearch();
    await setNis('00123');

    const searchButton = Array.from(host?.querySelectorAll('button') ?? []).find(
      (candidate) => candidate.textContent?.trim() === 'Cari',
    );
    searchButton?.click();
    await flushUi();

    expect(pembayaranSppService.findSiswaByNis).toHaveBeenCalledTimes(2);
    expect(pembayaranSppService.findSiswaByNis).toHaveBeenNthCalledWith(
      1,
      '00123',
      expect.any(AbortSignal),
    );
    expect(pembayaranSppService.findSiswaByNis).toHaveBeenNthCalledWith(
      2,
      '00123',
      expect.any(AbortSignal),
    );
    expect(host?.textContent).toContain('Siswa Uji');
    expect(host?.textContent).toContain('00123');
  });

  it('ignores an older lookup response after a newer lookup has completed', async () => {
    let resolveFirst: ((value: any) => void) | undefined;
    vi.mocked(pembayaranSppService.findSiswaByNis)
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          }),
      )
      .mockResolvedValueOnce({
        message: 'OK',
        data: {
          siswa: { ...student, id: 8, name: 'Siswa Baru', nis: '00456' },
          list: [],
        },
      } as any);

    await setNis('00123');
    await submitSearch();
    await setNis('00456');
    await submitSearch();

    expect(host?.textContent).toContain('Siswa Baru');

    resolveFirst?.(lookupResponse);
    await flushUi();

    expect(host?.textContent).toContain('Siswa Baru');
    expect(host?.textContent).not.toContain('SPP Januari');
  });

  it('selects all bills, recalculates the exact total, and clears the selection again', async () => {
    await setNis('00123');
    await submitSearch();

    const selectAllLabel = Array.from(host?.querySelectorAll('label') ?? []).find((candidate) =>
      candidate.textContent?.includes('Pilih Semua'),
    );
    const selectAllCheckbox =
      selectAllLabel?.querySelector<HTMLInputElement>('input[type="checkbox"]');
    if (!selectAllCheckbox) throw new Error('Checkbox Pilih Semua tidak ditemukan');

    selectAllCheckbox.click();
    await nextTick();

    expect(host?.textContent).toContain('Rp 300.000');
    expect(getPaymentButton()?.hasAttribute('disabled')).toBe(false);

    selectAllCheckbox.click();
    await nextTick();

    expect(host?.textContent).toContain('Rp 0');
    expect(getPaymentButton()?.hasAttribute('disabled')).toBe(true);
  });

  it('keeps Bayar disabled when the student has no unpaid bills', async () => {
    vi.mocked(pembayaranSppService.findSiswaByNis).mockResolvedValueOnce({
      message: 'OK',
      data: {
        siswa: student,
        list: [],
      },
    } as any);

    await setNis('00123');
    await submitSearch();

    expect(host?.textContent).toContain('Tidak ada tagihan SPP belum lunas');
    expect(getPaymentButton()?.hasAttribute('disabled')).toBe(true);
  });

  it('sends one exact-cash payment for the selected bills and keeps the student for the receipt refresh', async () => {
    vi.mocked(pembayaranSppService.findSiswaByNis)
      .mockResolvedValueOnce(lookupResponse as any)
      .mockResolvedValueOnce({
        message: 'OK',
        data: {
          siswa: student,
          list: [],
        },
      } as any);
    let resolvePayment: ((value: any) => void) | undefined;
    vi.mocked(pembayaranSppService.processPayment).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePayment = resolve;
        }),
    );

    await setNis('00123');
    await submitSearch();
    await selectBill('Januari');
    await selectBill('Februari');

    expect(host?.textContent).toContain('Rp 300.000');
    const paymentButton = getPaymentButton();
    expect(paymentButton).toBeDefined();
    paymentButton?.click();
    paymentButton?.click();
    await nextTick();

    expect(pembayaranSppService.processPayment).toHaveBeenCalledTimes(1);
    expect(pembayaranSppService.processPayment).toHaveBeenCalledWith({
      siswa_id: 7,
      spp_siswa_ids: [11, 12],
      amount_paid: 300_000,
      payer_name: 'Siswa Uji',
      payment_method: 'cash',
      exact_cash_payment: true,
    });

    resolvePayment?.({
      message: 'OK',
      data: {
        invoice_id: 900,
        invoice_number: 'INV-900',
        total_billed: 300_000,
        amount_paid: 300_000,
        change_amount: 0,
      },
    });
    await flushUi();
    await flushUi();

    expect(host?.textContent).toContain('Siswa Uji');
    expect(host?.textContent).toContain('Pembayaran INV-900 berhasil disimpan');
    expect(host?.querySelector('[data-testid="receipt-modal"]')?.textContent).toContain(
      'Kwitansi 900',
    );
    expect(host?.textContent).toContain('Tidak ada tagihan SPP belum lunas');
  });

  it('does not retry a payment when the connection leaves the commit status unknown', async () => {
    vi.mocked(pembayaranSppService.processPayment).mockRejectedValueOnce(
      new Error('Network Error'),
    );

    await setNis('00123');
    await submitSearch();
    await selectBill('Januari');
    await clickPayment();
    await flushUi();

    expect(pembayaranSppService.processPayment).toHaveBeenCalledTimes(1);
    expect(pembayaranSppService.findSiswaByNis).toHaveBeenCalledTimes(1);
    expect(host?.textContent).toContain('Status pembayaran belum pasti');
    expect(host?.textContent).toContain('Jangan ulangi Bayar');

    const refreshButton = Array.from(host?.querySelectorAll('button') ?? []).find(
      (candidate) => candidate.textContent?.trim() === 'Muat ulang tagihan',
    );
    refreshButton?.click();
    await flushUi();

    expect(pembayaranSppService.findSiswaByNis).toHaveBeenCalledTimes(2);
    expect(host?.textContent).toContain('Status pembayaran belum pasti');
    expect(host?.textContent).toContain('tetap perlu diperiksa');
  });

  it('ignores a completed payment response after the active school changes', async () => {
    let resolvePayment: ((value: any) => void) | undefined;
    vi.mocked(pembayaranSppService.processPayment).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePayment = resolve;
        }),
    );

    await setNis('00123');
    await submitSearch();
    await selectBill('Januari');
    await clickPayment();

    useSekolahStore().uuid = 'school-b';
    await nextTick();
    await nextTick();

    resolvePayment?.({
      message: 'OK',
      data: {
        invoice_id: 901,
        invoice_number: 'INV-901',
        total_billed: 100_000,
        amount_paid: 100_000,
        change_amount: 0,
      },
    });
    await flushUi();
    await flushUi();

    expect(pembayaranSppService.processPayment).toHaveBeenCalledTimes(1);
    expect(host?.textContent).not.toContain('Pembayaran INV-901 berhasil disimpan');
    expect(host?.querySelector('[data-testid="receipt-modal"]')?.textContent).toContain('Tertutup');
  });

  it('clears the previous school transactions when the new school load fails', async () => {
    app?.unmount();
    host?.remove();

    useSekolahStore().uuid = 'school-a';
    vi.mocked(pembayaranSppService.getTodayTransactions)
      .mockReset()
      .mockResolvedValueOnce({
        message: 'OK',
        data: [
          {
            id: 77,
            invoice_number: 'INV-SEKOLAH-LAMA',
            description: 'Transaksi sekolah lama',
            payer_name: 'Siswa Lama',
            amount_paid: 100_000,
            total_billed: 100_000,
            paid_at: '10:00',
            received_by: { name: 'Petugas Lama' },
            siswa: { name: 'Siswa Lama', nis: '00001' },
            months: [],
          },
        ],
      } as any)
      .mockRejectedValueOnce(new Error('Gagal memuat sekolah baru'));

    mountApp();
    await flushUi();

    expect(host?.textContent).toContain('INV-SEKOLAH-LAMA');

    useSekolahStore().uuid = 'school-b';
    await flushUi();

    expect(pembayaranSppService.getTodayTransactions).toHaveBeenCalledTimes(2);
    expect(host?.textContent).not.toContain('INV-SEKOLAH-LAMA');
    expect(host?.textContent).not.toContain('Siswa Lama');
  });

  it('ignores a pending payment response after the page unmounts', async () => {
    let resolvePayment: ((value: any) => void) | undefined;
    vi.mocked(pembayaranSppService.processPayment).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePayment = resolve;
        }),
    );

    await setNis('00123');
    await submitSearch();
    await selectBill('Januari');
    await clickPayment();

    app?.unmount();
    app = null;
    host?.remove();
    host = null;

    resolvePayment?.({
      message: 'OK',
      data: {
        invoice_id: 902,
        invoice_number: 'INV-902',
        total_billed: 100_000,
        amount_paid: 100_000,
        change_amount: 0,
      },
    });
    await flushUi();
    await flushUi();

    expect(pembayaranSppService.processPayment).toHaveBeenCalledTimes(1);
    expect(pembayaranSppService.findSiswaByNis).toHaveBeenCalledTimes(1);
    expect(pembayaranSppService.getTodayTransactions).toHaveBeenCalledTimes(1);
  });

  it('keeps a committed payment successful when only the bill refresh fails', async () => {
    vi.mocked(pembayaranSppService.findSiswaByNis)
      .mockResolvedValueOnce(lookupResponse as any)
      .mockRejectedValueOnce({
        response: {
          data: {
            message: 'Gagal memuat tagihan terbaru.',
          },
        },
      });

    await setNis('00123');
    await submitSearch();
    await selectBill('Januari');
    await clickPayment();
    await flushUi();
    await flushUi();

    expect(pembayaranSppService.processPayment).toHaveBeenCalledTimes(1);
    expect(host?.textContent).toContain('Pembayaran INV-900 berhasil disimpan');
    expect(host?.textContent).toContain('Pembayaran berhasil, tagihan belum dapat diperbarui');
    expect(host?.textContent).not.toContain('Pembayaran belum selesai diproses');
  });
});
