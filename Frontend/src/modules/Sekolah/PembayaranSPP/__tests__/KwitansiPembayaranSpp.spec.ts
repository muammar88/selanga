import { afterEach, describe, expect, it } from 'vitest';
import { createApp, nextTick, type App } from 'vue';
import KwitansiPembayaranSpp from '../components/KwitansiPembayaranSpp.vue';
import { sortSppMonths } from '../kwitansiSpp';

describe('KwitansiPembayaranSpp', () => {
  let app: App | null = null;
  let host: HTMLDivElement | null = null;

  afterEach(() => {
    app?.unmount();
    host?.remove();
    app = null;
    host = null;
  });

  it('renders API text as text, orders periods chronologically, and includes saved identities', async () => {
    host = document.createElement('div');
    document.body.appendChild(host);
    app = createApp(KwitansiPembayaranSpp, {
      data: {
        id: 9,
        invoice_number: 'INV-9',
        description: null,
        payer_name: 'Siswa Uji',
        payment_method: 'cash',
        note: '<img src=x onerror=alert(1)>',
        amount_paid: 300_000,
        change_amount: 0,
        total_billed: 300_000,
        paid_at: '10:15 - 26 Nov 2026',
        sekolah: {
          name: 'Sekolah Uji',
          alamat: 'Jalan Pendidikan',
          kabupaten_kota: 'Kota Uji',
        },
        received_by: { name: 'Petugas Uji' },
        siswa: {
          name: '<b>Siswa</b>',
          nis: '00123',
          kelas: { name: 'X IPA' },
        },
        months: [
          {
            billing_month: 'Maret',
            billing_year: '2026',
            amount_billed: 200_000,
          },
          {
            billing_month: 'Januari',
            billing_year: '2026',
            amount_billed: 100_000,
          },
        ],
        total_months: 2,
      },
    });
    app.mount(host);
    await nextTick();

    expect(host.textContent).toContain('Sekolah Uji');
    expect(host.textContent).toContain('00123');
    expect(host.textContent).toContain('X IPA');
    expect(host.textContent).toContain('Petugas Uji');
    expect(host.textContent).toContain('<img src=x onerror=alert(1)>');
    expect(host.querySelector('img')).toBeNull();
    expect(host.querySelector('b')).toBeNull();
    expect(host.textContent?.indexOf('Januari')).toBeLessThan(
      host.textContent?.indexOf('Maret') ?? 0,
    );
  });

  it('sorts numeric and named months without relying on database ids', () => {
    const sorted = sortSppMonths([
      { billing_month: '12', billing_year: '2025', amount_billed: 12 },
      { billing_month: 'Februari', billing_year: '2026', amount_billed: 2 },
      { billing_month: 'Januari', billing_year: '2026', amount_billed: 1 },
    ]);

    expect(sorted.map((month) => month.billing_month)).toEqual(['12', 'Januari', 'Februari']);
  });
});
