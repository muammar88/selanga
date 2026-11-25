import { describe, expect, it } from 'vitest';
import { buildEmployeeAttendancePdf } from '../employeeAttendancePdf';
import { validateReportDates } from '../employeeAttendanceReport';
import { reportFixture } from './reportFixture';
import { mkdirSync, writeFileSync } from 'node:fs';

function saveEvidence(name: string, document: ReturnType<typeof buildEmployeeAttendancePdf>) {
  if (process.env.ISSUE060_PDF_EVIDENCE !== '1') return;
  const directory = '../Docs/Issues/060-evidence/web';
  mkdirSync(directory, { recursive: true });
  writeFileSync(`${directory}/${name}.pdf`, Buffer.from(document.output('arraybuffer')));
}

describe('PDF absensi pegawai web', () => {
  it('creates a real A3 recap with counts, school, and principal', () => {
    const doc = buildEmployeeAttendancePdf(reportFixture());
    const pdf = doc.output();
    expect(pdf.startsWith('%PDF-')).toBe(true);
    expect(doc.internal.pageSize.getWidth()).toBeCloseTo(297, 0);
    for (const text of [
      'REKAP DAFTAR HADIR',
      'Guru Uji',
      'Kepala Sekolah Uji',
      'Total Hari',
      '98765',
      '25 November 2026',
    ])
      expect(pdf).toContain(text);
    expect(pdf).not.toContain('Invalid date');
    saveEvidence('rekap-contoh', doc);
  });
  it('prints all 800 history rows with repeated headers, continuing numbers, and final summary', () => {
    const report = reportFixture('riwayat');
    report.items = Array.from({ length: 800 }, (_, i) => ({
      ...report.items[0]!,
      nama: `Pegawai ${i + 1}`,
    }));
    const doc = buildEmployeeAttendancePdf(report);
    const pdf = doc.output();
    expect(doc.getNumberOfPages()).toBeGreaterThan(20);
    expect(pdf).toContain('Pegawai 800');
    expect(pdf.match(/Waktu Masuk/g)?.length).toBeGreaterThan(20);
    expect(pdf).toContain('Ringkasan hasil filter');
    expect(pdf).toContain('Kepala Sekolah Uji');
    saveEvidence('riwayat-800-baris', doc);
  });
  it('validates real dates, ordering, school today, and maximum range', () => {
    expect(validateReportDates('2024-02-29', '2024-02-29', '2026-11-25')).toBe('');
    for (const [start, end] of [
      ['2026-02-29', '2026-03-01'],
      ['2026-11-25', '2026-11-01'],
      ['2026-11-01', '2026-11-26'],
      ['2025-01-01', '2026-11-25'],
    ]) {
      expect(validateReportDates(start!, end!, '2026-11-25')).not.toBe('');
    }
  });
});
