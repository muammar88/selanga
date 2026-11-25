import 'dart:typed_data';

import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;

import '../models/employee_attendance_report_models.dart';

const _maximumEmployeeAttendancePdfPages = 1000;
const employeeAttendanceRecapMethodNote =
    'Total Hari menghitung hari wajib yang sudah dapat diketahui, termasuk hari berjalan yang status presensinya masih diproses. '
    'Kolom Belum Ditentukan menghitung hari-pegawai yang status atau dasar kewajibannya belum dapat dipastikan; '
    'angka ini dapat tumpang tindih dengan Total Hari dan tidak diubah menjadi TK.';

class EmployeeAttendancePdfGenerator {
  const EmployeeAttendancePdfGenerator();

  Future<Uint8List> build(EmployeeAttendanceReport report) async {
    final document = pw.Document(
      title: _documentTitle(report),
      author: report.school.name ?? 'Selanga',
      subject:
          '${_reportTitle(report)} ${report.periodStart} sampai ${report.periodEnd}',
      creator: 'Selanga Mobile',
    );
    final theme = pw.ThemeData.withFont(
      base: pw.Font.helvetica(),
      bold: pw.Font.helveticaBold(),
      italic: pw.Font.helveticaOblique(),
    );

    document.addPage(
      pw.MultiPage(
        pageFormat: PdfPageFormat.a3,
        margin: const pw.EdgeInsets.fromLTRB(34, 34, 34, 38),
        theme: theme,
        maxPages: _maximumEmployeeAttendancePdfPages,
        footer: (context) => _buildFooter(context),
        build: (context) => [
          _buildSchoolHeader(report),
          pw.SizedBox(height: 12),
          pw.Container(height: 2.2, color: PdfColors.black),
          pw.SizedBox(height: 16),
          pw.Center(
            child: pw.Text(
              _reportTitle(report),
              textAlign: pw.TextAlign.center,
              style: pw.TextStyle(fontSize: 12, fontWeight: pw.FontWeight.bold),
            ),
          ),
          pw.SizedBox(height: 14),
          _buildPeriodAndFilter(report),
          pw.SizedBox(height: 12),
          if (report.type == EmployeeAttendanceReportType.recap.apiValue)
            _buildRecapTable(report)
          else
            _buildHistoryTable(report),
          pw.SizedBox(height: 18),
          if (report.type == EmployeeAttendanceReportType.history.apiValue)
            _buildHistorySummary(report),
          pw.SizedBox(height: 20),
          _buildNotes(report),
          pw.SizedBox(height: 22),
          _buildSignature(report),
        ],
      ),
    );

    return document.save();
  }

  pw.Widget _buildSchoolHeader(EmployeeAttendanceReport report) {
    final school = report.school;
    final details = [
      if (_hasText(school.address)) school.address!,
      if (_hasText(school.regency)) school.regency!,
      if (_hasText(school.website)) 'Website: ${school.website}',
      if (_hasText(school.email)) 'Email: ${school.email}',
    ];
    return pw.Column(
      crossAxisAlignment: pw.CrossAxisAlignment.center,
      children: [
        pw.Text(
          'SELANGA',
          style: pw.TextStyle(
            fontSize: 8,
            letterSpacing: 2.2,
            color: PdfColors.grey600,
          ),
        ),
        pw.SizedBox(height: 5),
        pw.Text(
          (school.name ?? 'Sekolah').toUpperCase(),
          textAlign: pw.TextAlign.center,
          style: pw.TextStyle(fontSize: 17, fontWeight: pw.FontWeight.bold),
        ),
        if (details.isNotEmpty) ...[
          pw.SizedBox(height: 5),
          pw.Text(
            details.join(' | '),
            textAlign: pw.TextAlign.center,
            style: pw.TextStyle(
              fontSize: 8.5,
              color: PdfColors.grey700,
              lineSpacing: 2,
            ),
          ),
        ],
      ],
    );
  }

  pw.Widget _buildPeriodAndFilter(EmployeeAttendanceReport report) {
    final employee = report.filterEmployee;
    final employeeText = employee == null
        ? 'Semua Pegawai'
        : '${employee.name ?? 'Pegawai'}${_hasText(employee.nip) ? ' - NIP ${employee.nip}' : ''}';
    return pw.Container(
      padding: const pw.EdgeInsets.symmetric(horizontal: 8, vertical: 6),
      decoration: pw.BoxDecoration(
        border: pw.Border.all(color: PdfColors.grey500, width: 0.6),
      ),
      child: pw.Row(
        crossAxisAlignment: pw.CrossAxisAlignment.start,
        children: [
          pw.Expanded(
            child: pw.Column(
              crossAxisAlignment: pw.CrossAxisAlignment.start,
              children: [
                _infoLine('Dari', report.periodStartLabel),
                _infoLine('Sampai', report.periodEndLabel),
                _infoLine('Hari kalender', '${report.calendarDays} hari'),
              ],
            ),
          ),
          pw.SizedBox(width: 18),
          pw.Expanded(
            child: pw.Column(
              crossAxisAlignment: pw.CrossAxisAlignment.start,
              children: [
                _infoLine('Pegawai', employeeText),
                if (report.type ==
                    EmployeeAttendanceReportType.history.apiValue)
                  _infoLine('Status kehadiran', report.filterStatusLabel),
                _infoLine('Zona waktu', report.timezone),
              ],
            ),
          ),
        ],
      ),
    );
  }

  pw.Widget _infoLine(String label, String value) {
    return pw.Padding(
      padding: const pw.EdgeInsets.only(bottom: 2),
      child: pw.Row(
        crossAxisAlignment: pw.CrossAxisAlignment.start,
        children: [
          pw.SizedBox(
            width: 92,
            child: pw.Text(label, style: const pw.TextStyle(fontSize: 8.5)),
          ),
          pw.Text(': ', style: const pw.TextStyle(fontSize: 8.5)),
          pw.Expanded(
            child: pw.Text(value, style: const pw.TextStyle(fontSize: 8.5)),
          ),
        ],
      ),
    );
  }

  pw.Widget _buildRecapTable(EmployeeAttendanceReport report) {
    final rows = <List<String>>[];
    for (var index = 0; index < report.employees.length; index++) {
      final employee = report.employees[index];
      rows.add(employeeAttendanceRecapRow(employee, index + 1));
    }

    return pw.Column(
      crossAxisAlignment: pw.CrossAxisAlignment.stretch,
      children: [
        pw.Text(
          'KETERANGAN STATUS',
          style: pw.TextStyle(fontSize: 8.5, fontWeight: pw.FontWeight.bold),
        ),
        pw.SizedBox(height: 4),
        pw.TableHelper.fromTextArray(
          headers: const [
            'No',
            'Nama / NIP',
            'Status',
            'Hadir',
            'Izin',
            'DL',
            'Sakit',
            'Cuti Hamil',
            'TK',
            'Total Hari',
            'Belum Ditentukan',
          ],
          data: rows,
          border: pw.TableBorder.all(color: PdfColors.grey500, width: 0.5),
          headerDecoration: const pw.BoxDecoration(color: PdfColors.grey200),
          headerStyle: pw.TextStyle(
            fontSize: 7.7,
            fontWeight: pw.FontWeight.bold,
          ),
          cellStyle: const pw.TextStyle(fontSize: 7.4, lineSpacing: 1.3),
          cellPadding: const pw.EdgeInsets.symmetric(
            horizontal: 3,
            vertical: 4,
          ),
          headerPadding: const pw.EdgeInsets.symmetric(
            horizontal: 3,
            vertical: 5,
          ),
          headerAlignment: pw.Alignment.center,
          cellAlignment: pw.Alignment.centerLeft,
          cellAlignments: {
            0: pw.Alignment.center,
            2: pw.Alignment.center,
            3: pw.Alignment.center,
            4: pw.Alignment.center,
            5: pw.Alignment.center,
            6: pw.Alignment.center,
            7: pw.Alignment.center,
            8: pw.Alignment.center,
            9: pw.Alignment.center,
            10: pw.Alignment.center,
          },
          columnWidths: const {
            0: pw.FixedColumnWidth(32),
            1: pw.FlexColumnWidth(3.2),
            2: pw.FixedColumnWidth(68),
            3: pw.FixedColumnWidth(54),
            4: pw.FixedColumnWidth(52),
            5: pw.FixedColumnWidth(46),
            6: pw.FixedColumnWidth(52),
            7: pw.FixedColumnWidth(68),
            8: pw.FixedColumnWidth(42),
            9: pw.FixedColumnWidth(64),
            10: pw.FixedColumnWidth(76),
          },
          headerCount: 1,
        ),
        pw.SizedBox(height: 8),
        pw.Text(
          employeeAttendanceRecapMethodNote,
          style: const pw.TextStyle(
            fontSize: 7.5,
            color: PdfColors.grey700,
            lineSpacing: 1.4,
          ),
        ),
      ],
    );
  }

  pw.Widget _buildHistoryTable(EmployeeAttendanceReport report) {
    final data = [
      for (var index = 0; index < report.items.length; index++)
        [
          '${index + 1}',
          _historyIdentity(report.items[index]),
          report.items[index].employmentStatus,
          report.items[index].checkIn ?? '-',
          report.items[index].checkOut ?? '-',
          report.items[index].note,
          report.items[index].date,
        ],
    ];
    return pw.TableHelper.fromTextArray(
      headers: const [
        'No',
        'Nama / NIP / Jabatan',
        'Status',
        'Waktu Masuk',
        'Waktu Keluar',
        'Ket',
        'Tanggal',
      ],
      data: data,
      border: pw.TableBorder.all(color: PdfColors.grey500, width: 0.5),
      headerDecoration: const pw.BoxDecoration(color: PdfColors.grey200),
      headerStyle: pw.TextStyle(fontSize: 7.8, fontWeight: pw.FontWeight.bold),
      cellStyle: const pw.TextStyle(fontSize: 7.4, lineSpacing: 1.35),
      cellPadding: const pw.EdgeInsets.symmetric(horizontal: 4, vertical: 5),
      headerPadding: const pw.EdgeInsets.symmetric(horizontal: 3, vertical: 6),
      headerAlignment: pw.Alignment.center,
      cellAlignment: pw.Alignment.centerLeft,
      cellAlignments: {
        0: pw.Alignment.center,
        2: pw.Alignment.center,
        3: pw.Alignment.center,
        4: pw.Alignment.center,
        6: pw.Alignment.center,
      },
      columnWidths: const {
        0: pw.FixedColumnWidth(30),
        1: pw.FlexColumnWidth(3.2),
        2: pw.FixedColumnWidth(62),
        3: pw.FixedColumnWidth(72),
        4: pw.FixedColumnWidth(72),
        5: pw.FlexColumnWidth(1.65),
        6: pw.FixedColumnWidth(92),
      },
      headerCount: 1,
    );
  }

  pw.Widget _buildHistorySummary(EmployeeAttendanceReport report) {
    final summary = report.summary;
    return pw.Row(
      crossAxisAlignment: pw.CrossAxisAlignment.start,
      children: [
        pw.Expanded(
          child: pw.Column(
            crossAxisAlignment: pw.CrossAxisAlignment.start,
            children: [
              pw.Text(
                'REKAP KEHADIRAN',
                style: pw.TextStyle(
                  fontSize: 9,
                  fontWeight: pw.FontWeight.bold,
                ),
              ),
              pw.SizedBox(height: 6),
              _summaryLine('Hadir', summary.present),
              _summaryLine('Dinas Luar', summary.fieldDuty),
              _summaryLine('Izin', summary.permit),
              _summaryLine('Cuti Hamil', summary.maternityLeave),
              _summaryLine('Sakit', summary.sick),
              _summaryLine('Tanpa Keterangan', summary.unexcused),
              if (summary.undeterminedDays > 0)
                _summaryLine(
                  'Belum dapat ditentukan',
                  summary.undeterminedDays,
                ),
              pw.SizedBox(height: 3),
              pw.Text(
                'Satuan: hari-pegawai. Satu pegawai pada satu tanggal dihitung sekali.',
                style: const pw.TextStyle(
                  fontSize: 7.2,
                  color: PdfColors.grey700,
                ),
              ),
            ],
          ),
        ),
        pw.SizedBox(width: 36),
      ],
    );
  }

  pw.Widget _summaryLine(String label, int value) {
    return pw.Padding(
      padding: const pw.EdgeInsets.only(bottom: 2),
      child: pw.Row(
        children: [
          pw.SizedBox(
            width: 122,
            child: pw.Text(label, style: const pw.TextStyle(fontSize: 8)),
          ),
          pw.Text(': ', style: const pw.TextStyle(fontSize: 8)),
          pw.Text(
            '$value hari-pegawai',
            style: const pw.TextStyle(fontSize: 8),
          ),
        ],
      ),
    );
  }

  pw.Widget _buildNotes(EmployeeAttendanceReport report) {
    if (report.notes.isEmpty && report.summary.undeterminedDays == 0) {
      return pw.SizedBox();
    }
    return pw.Container(
      padding: const pw.EdgeInsets.all(8),
      decoration: pw.BoxDecoration(
        color: PdfColors.grey100,
        border: pw.Border.all(color: PdfColors.grey400, width: 0.5),
      ),
      child: pw.Column(
        crossAxisAlignment: pw.CrossAxisAlignment.start,
        children: [
          pw.Text(
            'CATATAN PERHITUNGAN',
            style: pw.TextStyle(fontSize: 8, fontWeight: pw.FontWeight.bold),
          ),
          pw.SizedBox(height: 4),
          for (final note in report.notes)
            pw.Padding(
              padding: const pw.EdgeInsets.only(bottom: 2),
              child: pw.Text(
                '- $note',
                style: const pw.TextStyle(
                  fontSize: 7.2,
                  color: PdfColors.grey700,
                  lineSpacing: 1.35,
                ),
              ),
            ),
        ],
      ),
    );
  }

  pw.Widget _buildSignature(EmployeeAttendanceReport report) {
    final principal = report.school.principal;
    return pw.Align(
      alignment: pw.Alignment.centerRight,
      child: pw.Container(
        width: 255,
        child: pw.Column(
          crossAxisAlignment: pw.CrossAxisAlignment.start,
          children: [
            pw.Text(
              employeeAttendanceSignaturePlaceDate(report),
              style: const pw.TextStyle(fontSize: 8.5),
            ),
            pw.Text(
              principal?.position ?? 'Kepala Sekolah',
              style: const pw.TextStyle(fontSize: 8.5),
            ),
            pw.SizedBox(height: 38),
            pw.Container(height: 0.6, color: PdfColors.grey600),
            pw.SizedBox(height: 5),
            pw.Text(
              principal?.name ?? 'Nama kepala sekolah belum tersedia',
              style: pw.TextStyle(
                fontSize: 8.5,
                fontWeight: pw.FontWeight.bold,
              ),
            ),
            pw.Text(
              _hasText(principal?.nip)
                  ? 'NIP: ${principal!.nip}'
                  : 'NIP belum tersedia',
              style: const pw.TextStyle(fontSize: 8),
            ),
          ],
        ),
      ),
    );
  }

  pw.Widget _buildFooter(pw.Context context) {
    return pw.Row(
      mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
      children: [
        pw.Text(
          'Dicetak melalui Selanga Mobile',
          style: const pw.TextStyle(fontSize: 7, color: PdfColors.grey600),
        ),
        pw.Text(
          'Halaman ${context.pageNumber} dari ${context.pagesCount}',
          style: const pw.TextStyle(fontSize: 7, color: PdfColors.grey600),
        ),
      ],
    );
  }

  String _documentTitle(EmployeeAttendanceReport report) =>
      '${_reportTitle(report)} ${report.periodStart}_${report.periodEnd}';

  String _reportTitle(EmployeeAttendanceReport report) {
    final schoolName = (report.school.name ?? 'Sekolah').toUpperCase();
    return report.type == EmployeeAttendanceReportType.recap.apiValue
        ? 'REKAP DAFTAR HADIR GURU DAN TENDIK $schoolName'
        : 'DAFTAR HADIR GURU DAN TENDIK $schoolName';
  }

  String _historyIdentity(EmployeeAttendanceHistoryItem item) {
    final result = <String>[
      item.name?.trim().isNotEmpty == true
          ? item.name!.trim()
          : 'Nama belum tersedia',
    ];
    if (_hasText(item.nip)) result.add('NIP: ${item.nip!.trim()}');
    result.add(
      'Jabatan: ${_hasText(item.position) ? item.position!.trim() : '-'}',
    );
    return result.join('\n');
  }

  bool _hasText(String? value) => value?.trim().isNotEmpty == true;
}

String employeeAttendanceReportFilename(EmployeeAttendanceReport report) {
  final prefix = report.type == EmployeeAttendanceReportType.recap.apiValue
      ? 'rekap'
      : 'riwayat';
  return '$prefix-absensi-${report.periodStart}_${report.periodEnd}.pdf';
}

String employeeAttendanceSignaturePlaceDate(EmployeeAttendanceReport report) {
  final location = report.school.regency?.trim().isNotEmpty == true
      ? report.school.regency!.trim()
      : 'Sekolah';
  return '$location, ${report.printDateLabel}';
}

List<String> employeeAttendanceRecapRow(
  EmployeeAttendanceRecap employee,
  int number,
) {
  return [
    '$number',
    [
      employee.name?.trim().isNotEmpty == true
          ? employee.name!.trim()
          : 'Nama belum tersedia',
      if (employee.nip?.trim().isNotEmpty == true)
        'NIP: ${employee.nip!.trim()}',
    ].join('\n'),
    employee.employmentStatus ?? '-',
    '${employee.present}',
    '${employee.permit}',
    '${employee.fieldDuty}',
    '${employee.sick}',
    '${employee.maternityLeave}',
    '${employee.unexcused}',
    '${employee.totalDays}',
    '${employee.undeterminedDays}',
  ];
}
