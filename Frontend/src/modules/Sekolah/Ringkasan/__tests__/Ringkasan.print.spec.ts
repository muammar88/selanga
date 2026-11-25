import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick, type App } from 'vue';
import { createPinia } from 'pinia';
import Ringkasan from '../Ringkasan.vue';
import { employeeAttendanceReportService } from '../employeeAttendanceReport';
import { createEmployeeAttendancePdf } from '../employeeAttendancePdf';
import { reportFixture } from './reportFixture';

vi.mock('@/components/Table/BaseTable.vue', () => ({ default: { template: '<div />' } }));
vi.mock('@/service/sekolah/ringkasan', () => ({
  ringkasanService: {
    getStats: vi.fn().mockResolvedValue({ data: {} }),
    getHistoryPegawaiAbsensiToday: vi.fn().mockResolvedValue({ data: { list: [], total: 0 } }),
  },
}));
vi.mock('../employeeAttendancePdf', () => ({ createEmployeeAttendancePdf: vi.fn() }));
vi.mock('../employeeAttendanceReport', async () => ({
  ...(await vi.importActual<Record<string, unknown>>('../employeeAttendanceReport')),
  employeeAttendanceReportService: { options: vi.fn(), get: vi.fn() },
}));

describe('Ringkasan web print actions', () => {
  let app: App;
  let host: HTMLDivElement;
  const savePdf = vi.fn();
  const settle = async () => {
    for (let i = 0; i < 8; i++) {
      await nextTick();
      await new Promise((r) => setTimeout(r, 5));
    }
  };
  const button = (label: string) =>
    Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes(label),
    );
  const submit = async () => {
    document
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await settle();
  };
  beforeEach(async () => {
    vi.clearAllMocks();
    vi.mocked(createEmployeeAttendancePdf).mockResolvedValue({
      save: savePdf,
    } as unknown as Awaited<ReturnType<typeof createEmployeeAttendancePdf>>);
    vi.mocked(employeeAttendanceReportService.options).mockResolvedValue({
      school: { name: 'Sekolah Uji', timezone: 'Asia/Jakarta', today: '2026-11-25' },
      employees: [{ id: 8, name: 'Guru Uji', nip: null }],
    });
    vi.mocked(employeeAttendanceReportService.get).mockResolvedValue(reportFixture());
    host = document.createElement('div');
    document.body.append(host);
    app = createApp(Ringkasan);
    app.use(createPinia());
    app.mount(host);
    await settle();
  });
  afterEach(() => {
    app.unmount();
    host.remove();
    document.body.replaceChildren();
  });
  it('opens both real filter modals without requesting a report until submit; cancel prints nothing', async () => {
    button('Rekap Absensi')?.click();
    await settle();
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain(
      'Cetak Rekap Absensi Pegawai',
    );
    expect(document.querySelectorAll('input[type="date"]')).toHaveLength(2);
    expect(employeeAttendanceReportService.get).not.toHaveBeenCalled();
    button('BATAL')?.click();
    await settle();
    button('Riwayat Absensi')?.click();
    await settle();
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain('Status kehadiran');
    expect(createEmployeeAttendancePdf).not.toHaveBeenCalled();
  });
  it('sends the selected period, employee and status then downloads the response PDF', async () => {
    const report = reportFixture('riwayat');
    vi.mocked(employeeAttendanceReportService.get).mockResolvedValue(report);
    button('Riwayat Absensi')?.click();
    await settle();
    const selects = document.querySelectorAll('select');
    selects[0]!.value = '8';
    selects[0]!.dispatchEvent(new Event('change', { bubbles: true }));
    selects[1]!.value = 'sakit';
    selects[1]!.dispatchEvent(new Event('change', { bubbles: true }));
    await submit();
    expect(employeeAttendanceReportService.get).toHaveBeenCalledWith({
      jenis: 'riwayat',
      tanggal_mulai: '2026-11-01',
      tanggal_selesai: '2026-11-25',
      pegawai_id: 8,
      status: 'sakit',
    });
    expect(createEmployeeAttendancePdf).toHaveBeenCalledWith(report);
    expect(savePdf).toHaveBeenCalledWith('riwayat-absensi-pegawai-2026-11-01-2026-11-25.pdf');
  });
  it('preserves filters on an API failure and allows retry', async () => {
    vi.mocked(employeeAttendanceReportService.get).mockRejectedValueOnce(new Error('offline'));
    button('Rekap Absensi')?.click();
    await settle();
    await submit();
    expect(document.querySelector('[role="alert"]')?.textContent).toContain('Silakan coba lagi');
    expect((document.querySelector('input[type="date"]') as HTMLInputElement).value).toBe(
      '2026-11-01',
    );
    expect(createEmployeeAttendancePdf).not.toHaveBeenCalled();
    await submit();
    expect(createEmployeeAttendancePdf).toHaveBeenCalledTimes(1);
  });
  it('shows empty data and validates date order without downloading', async () => {
    const report = reportFixture();
    report.employees = [];
    vi.mocked(employeeAttendanceReportService.get).mockResolvedValue(report);
    button('Rekap Absensi')?.click();
    await settle();
    await submit();
    expect(document.querySelector('[role="alert"]')?.textContent).toContain('Tidak ada data');
    const dates = document.querySelectorAll<HTMLInputElement>('input[type="date"]');
    dates[0]!.value = '2026-11-25';
    dates[0]!.dispatchEvent(new Event('input', { bubbles: true }));
    dates[1]!.value = '2026-11-01';
    dates[1]!.dispatchEvent(new Event('input', { bubbles: true }));
    await submit();
    expect(employeeAttendanceReportService.get).toHaveBeenCalledTimes(1);
    expect(createEmployeeAttendancePdf).not.toHaveBeenCalled();
  });
  it('ignores report responses after leaving Ringkasan and blocks double submit', async () => {
    let resolveReport!: (report: ReturnType<typeof reportFixture>) => void;
    vi.mocked(employeeAttendanceReportService.get).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveReport = resolve;
      }),
    );
    button('Rekap Absensi')?.click();
    await settle();
    await submit();
    await submit();
    expect(employeeAttendanceReportService.get).toHaveBeenCalledTimes(1);
    app.unmount();
    resolveReport(reportFixture());
    await settle();
    expect(createEmployeeAttendancePdf).not.toHaveBeenCalled();
    expect(savePdf).not.toHaveBeenCalled();
    app = createApp({ template: '<div />' });
    app.mount(host);
  });
  it('retries loading filter options without requesting a report', async () => {
    vi.mocked(employeeAttendanceReportService.options).mockRejectedValueOnce(new Error('offline'));
    button('Rekap Absensi')?.click();
    await settle();
    expect(document.querySelector('[role="alert"]')?.textContent).toContain('coba lagi');
    button('Coba Lagi')?.click();
    await settle();
    expect(document.querySelectorAll('input[type="date"]')).toHaveLength(2);
    expect(employeeAttendanceReportService.get).not.toHaveBeenCalled();
  });
  it('does not download a PDF that finishes generating after leaving Ringkasan', async () => {
    let finish!: (pdf: Awaited<ReturnType<typeof createEmployeeAttendancePdf>>) => void;
    vi.mocked(createEmployeeAttendancePdf).mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    button('Rekap Absensi')?.click();
    await settle();
    await submit();
    expect(createEmployeeAttendancePdf).toHaveBeenCalledTimes(1);
    app.unmount();
    finish({ save: savePdf } as unknown as Awaited<ReturnType<typeof createEmployeeAttendancePdf>>);
    await settle();
    expect(savePdf).not.toHaveBeenCalled();
    app = createApp({ template: '<div />' });
    app.mount(host);
  });
});
