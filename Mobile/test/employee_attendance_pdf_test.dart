import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/features/reports/models/employee_attendance_report_models.dart';
import 'package:selanga_mobile/features/reports/presentation/employee_attendance_pdf.dart';

import 'test_helpers.dart';

void main() {
  test('builds openable recap and multipage history PDFs', () async {
    const generator = EmployeeAttendancePdfGenerator();
    final recap = testEmployeeAttendanceReport(
      type: EmployeeAttendanceReportType.recap,
    );
    final recapBytes = await generator.build(recap);

    expect(String.fromCharCodes(recapBytes.take(4)), '%PDF');
    expect(recapBytes.length, greaterThan(1000));
    expect(
      employeeAttendanceReportFilename(recap),
      'rekap-absensi-2026-11-01_2026-11-22.pdf',
    );
    expect(
      employeeAttendanceSignaturePlaceDate(recap),
      'Aceh Barat Daya, 25 November 2026',
    );
    expect(
      employeeAttendanceSignaturePlaceDate(recap),
      isNot(contains('22 November 2026')),
    );

    final historyItems = List.generate(
      80,
      (index) => EmployeeAttendanceHistoryItem(
        employeeId: (index % 25) + 1,
        name:
            'Pegawai dengan Nama Panjang Nomor ${(index % 25) + 1} dan Gelar Pendidikan',
        nip: '1980010120050410${index.toString().padLeft(2, '0')}',
        position: index.isEven ? 'Guru Mata Pelajaran' : 'Tenaga Kependidikan',
        employmentStatus: index.isEven ? 'PNS' : 'PPPK',
        date: '2026-11-${(index % 22 + 1).toString().padLeft(2, '0')}',
        dateLabel: '${index % 22 + 1} November 2026',
        weekday: 'Senin',
        status: index % 5 == 0 ? 'tk' : 'hadir',
        statusLabel: index % 5 == 0 ? 'Tanpa Keterangan' : 'Hadir',
        checkIn: index % 5 == 0 ? null : '07:15',
        checkOut: index % 5 == 0 ? null : '15:05',
        note: index % 5 == 0 ? 'Tanpa keterangan' : 'Tepat waktu',
      ),
    );
    final history = testEmployeeAttendanceReport(
      type: EmployeeAttendanceReportType.history,
      summary: EmployeeAttendanceRecap(
        present: 64,
        permit: 0,
        fieldDuty: 0,
        sick: 0,
        maternityLeave: 0,
        unexcused: 16,
        totalDays: 80,
        undeterminedDays: 0,
        totalRecords: 80,
      ),
      items: historyItems,
    );
    final historyBytes = await generator.build(history);

    expect(String.fromCharCodes(historyBytes.take(4)), '%PDF');
    expect(historyBytes.length, greaterThan(recapBytes.length));
    expect(
      employeeAttendanceReportFilename(history),
      'riwayat-absensi-2026-11-01_2026-11-22.pdf',
    );

    if (Platform.environment['WRITE_ISSUE060_PDF'] == '1') {
      final output = Directory('build/issue060')..createSync(recursive: true);
      File('${output.path}/${employeeAttendanceReportFilename(recap)}')
          .writeAsBytesSync(recapBytes);
      File('${output.path}/${employeeAttendanceReportFilename(history)}')
          .writeAsBytesSync(historyBytes);
    }
  });

  test(
    'prints per-employee undetermined days separately from Total Hari',
    () async {
      const employee = EmployeeAttendanceRecap(
        id: 7,
        name: 'Ahmad Fauzi',
        nip: '19800101',
        position: 'Guru',
        employmentStatus: 'PNS',
        present: 3,
        permit: 1,
        fieldDuty: 0,
        sick: 0,
        maternityLeave: 0,
        unexcused: 1,
        totalDays: 4,
        undeterminedDays: 3,
        totalRecords: 8,
      );
      final row = employeeAttendanceRecapRow(employee, 1);
      expect(row[9], '4');
      expect(row[10], '3');
      expect(
        employeeAttendanceRecapMethodNote,
        contains('dapat tumpang tindih'),
      );
      expect(
        employeeAttendanceRecapMethodNote,
        isNot(contains('tidak termasuk Total Hari')),
      );

      final report = testEmployeeAttendanceReport(
        type: EmployeeAttendanceReportType.recap,
        employees: const [employee],
        summary: const EmployeeAttendanceRecap(
          present: 3,
          permit: 1,
          fieldDuty: 0,
          sick: 0,
          maternityLeave: 0,
          unexcused: 1,
          totalDays: 4,
          undeterminedDays: 3,
          totalRecords: 8,
        ),
      );
      final bytes = await const EmployeeAttendancePdfGenerator().build(report);
      expect(String.fromCharCodes(bytes.take(4)), '%PDF');

      if (Platform.environment['WRITE_ISSUE060_PDF'] == '1') {
        final output = Directory('build/issue060')..createSync(recursive: true);
        File('${output.path}/rekap-absensi-dengan-ketidakpastian.pdf')
            .writeAsBytesSync(bytes);
      }
    },
  );

  test('builds a history PDF for a check-out-only row', () async {
    final report = testEmployeeAttendanceReport(
      type: EmployeeAttendanceReportType.history,
      items: const [
        EmployeeAttendanceHistoryItem(
          employeeId: 7,
          name: 'Ahmad Fauzi',
          nip: '19800101',
          position: 'Guru',
          employmentStatus: 'PNS',
          date: '2026-11-24',
          dateLabel: '24 November 2026',
          weekday: 'Selasa',
          status: 'tk',
          statusLabel: 'Tanpa Keterangan',
          checkIn: null,
          checkOut: '16:05',
          note: 'Tanpa keterangan - belum/tidak absen masuk; hanya waktu keluar tercatat',
        ),
      ],
      summary: const EmployeeAttendanceRecap(
        present: 0,
        permit: 0,
        fieldDuty: 0,
        sick: 0,
        maternityLeave: 0,
        unexcused: 1,
        totalDays: 1,
        undeterminedDays: 0,
        totalRecords: 1,
      ),
    );

    final bytes = await const EmployeeAttendancePdfGenerator().build(report);

    expect(String.fromCharCodes(bytes.take(4)), '%PDF');
    expect(bytes.length, greaterThan(1000));
  });
}
