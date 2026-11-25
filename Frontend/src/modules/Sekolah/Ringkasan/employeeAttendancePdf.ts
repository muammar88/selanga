import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getSchoolLogoUrl } from '@/utils/schoolBranding';
import type { EmployeeAttendanceReport } from './employeeAttendanceReport';

const value = (text: string | null | undefined) => text?.trim() || '-';

async function loadLogo(logo: string | null): Promise<string | null> {
  if (!logo) return null;
  return new Promise((resolve) => {
    const image = new Image();
    const timer = window.setTimeout(() => resolve(null), 4000);
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      window.clearTimeout(timer);
      try {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, 256 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    image.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    image.src = getSchoolLogoUrl(logo, '');
  });
}

export async function createEmployeeAttendancePdf(report: EmployeeAttendanceReport) {
  const logo = await loadLogo(report.sekolah.logo);
  return buildEmployeeAttendancePdf(report, logo);
}

export function buildEmployeeAttendancePdf(
  report: EmployeeAttendanceReport,
  logo: string | null = null,
) {
  const doc = new jsPDF({ format: 'a3', unit: 'mm', orientation: 'portrait' });
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const margin = 14;
  const title =
    report.jenis === 'rekap'
      ? 'REKAP DAFTAR HADIR GURU DAN TENDIK'
      : 'DAFTAR HADIR GURU DAN TENDIK';
  doc.setProperties({
    title,
    subject: `${value(report.sekolah.nama)} | ${report.periode.tanggal_mulai} - ${report.periode.tanggal_selesai}`,
    creator: 'Selanga',
  });
  const header = () => {
    if (logo) {
      const image = doc.getImageProperties(logo);
      const scale = 18 / Math.max(image.width, image.height);
      doc.addImage(
        logo,
        'PNG',
        margin,
        10,
        image.width * scale,
        image.height * scale,
        undefined,
        'FAST',
      );
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text(
      doc.splitTextToSize(value(report.sekolah.nama).toUpperCase(), width - 80).slice(0, 2),
      width / 2,
      14,
      { align: 'center' },
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(
      doc.splitTextToSize(value(report.sekolah.alamat), width - 80).slice(0, 2),
      width / 2,
      25,
      { align: 'center' },
    );
    doc.text(
      [report.sekolah.website, report.sekolah.email].filter(Boolean).join(' | '),
      width / 2,
      35,
      { align: 'center' },
    );
    doc.line(margin, 39, width - margin, 39);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(title, width / 2, 45, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(
      `Dari: ${report.periode.tanggal_mulai_label}   Sampai: ${report.periode.tanggal_selesai_label}`,
      margin,
      51,
    );
    doc.text(
      `Pegawai: ${value(report.filter.pegawai?.nama || 'Semua Pegawai')} | ${report.filter.status_label} | ${report.timezone}`,
      margin,
      56,
    );
  };
  const recap = report.jenis === 'rekap';
  autoTable(doc, {
    startY: 63,
    margin: { top: 63, bottom: 16, left: margin, right: margin },
    head: recap
      ? [
          [
            'No',
            'Nama / NIP / Jabatan',
            'Status',
            'Total Hari*',
            'Hadir',
            'Izin',
            'DL',
            'Sakit',
            'Cuti Hamil',
            'TK',
            'Belum dapat ditentukan',
          ],
        ]
      : [['No', 'Nama / NIP / Jabatan', 'Status', 'Waktu Masuk', 'Waktu Keluar', 'Ket', 'Tanggal']],
    body: recap
      ? report.employees.map((e, i) => [
          i + 1,
          `${value(e.nama)}\n${value(e.nip)}\n${value(e.jabatan)}`,
          e.status_pegawai,
          e.total_hari,
          e.hadir,
          e.izin,
          e.dinas_luar,
          e.sakit,
          e.cuti_hamil,
          e.tk,
          e.hari_wajib_belum_dapat_ditentukan,
        ])
      : report.items.map((e, i) => [
          i + 1,
          `${value(e.nama)}\n${value(e.nip)}\n${value(e.jabatan)}`,
          e.status_pegawai,
          value(e.check_in),
          value(e.check_out),
          `${e.status_label}\n${e.keterangan}`,
          e.tanggal_label,
        ]),
    styles: { fontSize: 9, cellPadding: 2.5, overflow: 'linebreak', valign: 'middle' },
    headStyles: { fillColor: [20, 42, 91], halign: 'center' },
    columnStyles: { 0: { cellWidth: 12 }, 1: { cellWidth: 62 } },
    rowPageBreak: 'avoid',
    showHead: 'everyPage',
    didDrawPage: header,
  });
  let y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;
  const write = (text: string, size = 9) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(size);
    const lines: string[] = doc.splitTextToSize(text, width - margin * 2);
    for (const line of lines) {
      if (y > height - 20) {
        doc.addPage();
        header();
        y = 66;
      }
      doc.text(line, margin, y);
      y += 4.5;
    }
    y += 2;
  };
  const s = report.summary;
  write(
    `Ringkasan hasil filter: Hadir ${s.hadir}, Izin ${s.izin}, Dinas Luar ${s.dinas_luar}, Sakit ${s.sakit}, Cuti Hamil ${s.cuti_hamil}, Tanpa Keterangan ${s.tk}.`,
  );
  for (const note of report.catatan) write(note, 8);
  if (y + 42 > height - 20) {
    doc.addPage();
    header();
    y = 66;
  }
  const principal = report.sekolah.kepala_sekolah;
  doc.setFontSize(10);
  const signX = width - 75;
  doc.text(`${value(report.sekolah.kabupaten_kota)}, ${report.tanggal_cetak_label}`, signX, y, {
    align: 'center',
  });
  doc.text(value(principal?.jabatan || 'Kepala Sekolah'), signX, y + 6, { align: 'center' });
  doc.text(value(principal?.nama), signX, y + 29, { align: 'center' });
  doc.text(`NIP: ${value(principal?.nip)}`, signX, y + 35, { align: 'center' });
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setFontSize(8);
    doc.text(`Halaman ${page} / ${pages}`, width - margin, height - 8, { align: 'right' });
  }
  return doc;
}
