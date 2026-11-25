import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/features/reports/models/employee_attendance_report_models.dart';
import 'package:selanga_mobile/features/reports/presentation/employee_attendance_pdf.dart';

import 'test_helpers.dart';

void main() {
  test(
    'builds 800 history rows without the default 20-page limit',
    () async {
      const generator = EmployeeAttendancePdfGenerator();
      final items = List.generate(
        800,
        (index) => EmployeeAttendanceHistoryItem(
          employeeId: (index % 40) + 1,
          name: 'Pegawai ${index + 1}',
          nip: '19800101200504${index.toString().padLeft(4, '0')}',
          position: 'Guru',
          employmentStatus: index.isEven ? 'PNS' : 'PPPK',
          date: '2026-11-25',
          dateLabel: '25 November 2026',
          weekday: 'Rabu',
          status: 'hadir',
          statusLabel: 'Hadir',
          checkIn: '07:15',
          checkOut: '15:05',
          note: 'Tepat waktu',
        ),
      );
      final report = testEmployeeAttendanceReport(
        type: EmployeeAttendanceReportType.history,
        summary: const EmployeeAttendanceRecap(
          present: 800,
          permit: 0,
          fieldDuty: 0,
          sick: 0,
          maternityLeave: 0,
          unexcused: 0,
          totalDays: 800,
          undeterminedDays: 0,
          totalRecords: 800,
        ),
        items: items,
      );

      final bytes = await generator.build(report);

      expect(String.fromCharCodes(bytes.take(4)), '%PDF');
      expect(bytes.length, greaterThan(100000));
      if (Platform.environment['WRITE_ISSUE060_PDF'] == '1') {
        final output = Directory('build/issue060')..createSync(recursive: true);
        File('${output.path}/riwayat-absensi-800-baris.pdf')
            .writeAsBytesSync(bytes);
      }
    },
    skip: Platform.environment['RUN_ISSUE060_LARGE_PDF_TEST'] != '1',
    timeout: const Timeout(Duration(minutes: 2)),
  );
}
