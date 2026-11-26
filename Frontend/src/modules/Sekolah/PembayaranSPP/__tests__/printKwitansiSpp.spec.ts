import { afterEach, describe, expect, it, vi } from 'vitest';
import { createKwitansiPrintJob } from '../printKwitansiSpp';

describe('printKwitansiSpp', () => {
  afterEach(() => {
    document.querySelectorAll('iframe').forEach((frame) => frame.remove());
    vi.restoreAllMocks();
  });

  it('prints only the provided receipt element and removes the iframe on cleanup', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const dashboard = document.createElement('div');
    dashboard.textContent = 'Dashboard';
    document.body.appendChild(dashboard);
    const receipt = document.createElement('article');
    receipt.className = 'kwitansi-sheet';
    receipt.textContent = 'Kwitansi hanya';

    const printJob = createKwitansiPrintJob(receipt, 'Cetak kwitansi');
    await printJob.print();

    const frame = document.querySelector('iframe');
    expect(frame).not.toBeNull();
    expect(frame?.contentDocument?.body.textContent).toContain('Kwitansi hanya');
    expect(frame?.contentDocument?.body.textContent).not.toContain('Dashboard');

    printJob.cleanup();
    consoleError.mockRestore();
    expect(document.querySelector('iframe')).toBeNull();
    dashboard.remove();
  });

  it('allows the modal to clean up the iframe before print preparation finishes', async () => {
    const receipt = document.createElement('article');
    receipt.textContent = 'Kwitansi';
    const printJob = createKwitansiPrintJob(receipt, 'Cetak kwitansi');

    expect(document.querySelector('iframe')).not.toBeNull();
    const printing = printJob.print();
    printJob.cleanup();

    expect(document.querySelector('iframe')).toBeNull();
    await expect(printing).rejects.toThrow('Persiapan cetak dibatalkan.');
  });
});
