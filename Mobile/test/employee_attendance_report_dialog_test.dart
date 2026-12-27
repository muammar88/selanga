import 'dart:async';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/core/network/api_exception.dart';
import 'package:selanga_mobile/core/theme/app_theme.dart';
import 'package:selanga_mobile/features/reports/models/employee_attendance_report_models.dart';
import 'package:selanga_mobile/features/reports/presentation/employee_attendance_report_dialog.dart';

import 'test_helpers.dart';

void main() {
  testWidgets(
    'modal filters employees and generates one PDF after valid submission',
    (tester) async {
      final reports = FakeReportsRepository();
      final gate = Completer<void>();
      reports.employeeReportGate = gate;
      Uint8List? sharedBytes;
      String? sharedFilename;

      await _openDialog(
        tester,
        reports: reports,
        type: EmployeeAttendanceReportType.recap,
        sharePdf: (bytes, filename) async {
          sharedBytes = bytes;
          sharedFilename = filename;
        },
      );

      expect(find.text('Cetak Rekap Absensi'), findsOneWidget);
      expect(find.text('Semua Pegawai'), findsOneWidget);
      expect(reports.employeeReportOptionsCalls, 1);
      expect(reports.employeeReportCalls, 0);

      final employeeFilter = find.byKey(
        const Key('employee-report-employee-filter'),
      );
      await tester.tap(employeeFilter);
      await tester.pumpAndSettle();
      await tester.tap(find.text('Dewi Lestari - NIP 19900202').last);
      await tester.pumpAndSettle();

      final submit = find.byKey(const Key('employee-report-submit'));
      await tester.ensureVisible(submit);
      await tester.tap(submit);
      await tester.pump();
      expect(find.text('Memproses...'), findsOneWidget);
      await tester.tap(submit);
      await tester.pump();
      expect(reports.employeeReportCalls, 1);

      gate.complete();
      await tester.pumpAndSettle();

      expect(sharedBytes, isNotNull);
      expect(String.fromCharCodes(sharedBytes!.take(4)), '%PDF');
      expect(sharedFilename, 'rekap-absensi-2026-11-01_2026-11-22.pdf');
      expect(
        reports.lastEmployeeReportType,
        EmployeeAttendanceReportType.recap,
      );
      expect(reports.lastEmployeeReportEmployeeId, 8);
      expect(reports.lastEmployeeReportStart, '2026-11-01');
      expect(reports.lastEmployeeReportEnd, '2026-11-22');
      expect(find.text('Cetak Rekap Absensi'), findsNothing);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('history status filter is sent and appears only for history', (
    tester,
  ) async {
    final reports = FakeReportsRepository();
    Uint8List? sharedBytes;

    await _openDialog(
      tester,
      reports: reports,
      type: EmployeeAttendanceReportType.history,
      sharePdf: (bytes, _) async => sharedBytes = bytes,
    );

    expect(
      find.byKey(const Key('employee-report-status-filter')),
      findsOneWidget,
    );
    await tester.tap(find.byKey(const Key('employee-report-status-filter')));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Sakit').last);
    await tester.pumpAndSettle();

    final submit = find.byKey(const Key('employee-report-submit'));
    await tester.ensureVisible(submit);
    await tester.tap(submit);
    await tester.pumpAndSettle();

    expect(
      reports.lastEmployeeReportFilter,
      EmployeeAttendanceStatusFilter.sick,
    );
    expect(
      reports.lastEmployeeReportType,
      EmployeeAttendanceReportType.history,
    );
    expect(sharedBytes, isNotNull);
    expect(String.fromCharCodes(sharedBytes!.take(4)), '%PDF');
    expect(tester.takeException(), isNull);
  });

  testWidgets('empty result does not create a PDF and keeps the modal open', (
    tester,
  ) async {
    final reports = FakeReportsRepository()
      ..attendanceReport = testEmployeeAttendanceReport(
        summary: const EmployeeAttendanceRecap(
          present: 0,
          permit: 0,
          fieldDuty: 0,
          sick: 0,
          maternityLeave: 0,
          unexcused: 0,
          totalDays: 0,
          undeterminedDays: 0,
          totalRecords: 0,
        ),
        items: const [],
      );
    var shared = false;

    await _openDialog(
      tester,
      reports: reports,
      type: EmployeeAttendanceReportType.history,
      sharePdf: (_, _) async => shared = true,
    );

    final submit = find.byKey(const Key('employee-report-submit'));
    await tester.ensureVisible(submit);
    await tester.tap(submit);
    await tester.pumpAndSettle();

    expect(shared, isFalse);
    expect(
      find.textContaining('Tidak ada data absensi untuk filter yang dipilih.'),
      findsOneWidget,
    );
    expect(find.byKey(const Key('employee-report-submit')), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('request error keeps filters available for retry', (
    tester,
  ) async {
    final reports = FakeReportsRepository()
      ..employeeReportError = unauthorizedApiException;
    var shared = false;

    await _openDialog(
      tester,
      reports: reports,
      type: EmployeeAttendanceReportType.recap,
      sharePdf: (_, _) async => shared = true,
    );

    final submit = find.byKey(const Key('employee-report-submit'));
    await tester.ensureVisible(submit);
    await tester.tap(submit);
    await tester.pumpAndSettle();

    expect(find.text(unauthorizedApiException.safeMessage), findsOneWidget);
    expect(find.byKey(const Key('employee-report-submit')), findsOneWidget);
    expect(reports.employeeReportCalls, 1);
    expect(shared, isFalse);

    reports.employeeReportError = null;
    await tester.tap(submit);
    await tester.pumpAndSettle();
    expect(reports.employeeReportCalls, 2);
    expect(shared, isTrue);
    expect(tester.takeException(), isNull);
  });

  testWidgets('share failure keeps filters and does not report success', (
    tester,
  ) async {
    final reports = FakeReportsRepository();
    var shareAttempts = 0;
    Uint8List? sharedBytes;

    await _openDialog(
      tester,
      reports: reports,
      type: EmployeeAttendanceReportType.recap,
      sharePdf: (bytes, _) async {
        shareAttempts++;
        if (shareAttempts == 1) {
          throw StateError('Share sheet unavailable');
        }
        sharedBytes = bytes;
      },
    );

    final submit = find.byKey(const Key('employee-report-submit'));
    await tester.ensureVisible(submit);
    await tester.tap(submit);
    await tester.pumpAndSettle();

    expect(
      find.textContaining('PDF sudah dibuat, tetapi belum dapat dibagikan.'),
      findsOneWidget,
    );
    expect(find.text('Cetak Rekap Absensi'), findsOneWidget);
    expect(find.byKey(const Key('employee-report-submit')), findsOneWidget);
    expect(sharedBytes, isNull);

    await tester.tap(submit);
    await tester.pumpAndSettle();

    expect(reports.employeeReportCalls, 2);
    expect(sharedBytes, isNotNull);
    expect(find.text('Cetak Rekap Absensi'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('forbidden employee options invoke callback and close safely', (
    tester,
  ) async {
    ApiException? forbidden;
    final reports = FakeReportsRepository()
      ..employeeReportOptionsError = const ApiException(
        kind: ApiErrorKind.forbidden,
        statusCode: 403,
        safeMessage: 'Akses laporan dicabut.',
      );

    await _openDialog(
      tester,
      reports: reports,
      type: EmployeeAttendanceReportType.recap,
      sharePdf: (_, _) async {},
      onForbidden: (error) => forbidden = error,
    );

    expect(forbidden?.kind, ApiErrorKind.forbidden);
    expect(reports.employeeReportOptionsCalls, 1);
    expect(find.byType(EmployeeAttendanceReportDialog), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('forbidden employee submit invoke callback and close safely', (
    tester,
  ) async {
    ApiException? forbidden;
    final reports = FakeReportsRepository()
      ..employeeReportError = const ApiException(
        kind: ApiErrorKind.forbidden,
        statusCode: 403,
        safeMessage: 'Akses laporan dicabut.',
      );

    await _openDialog(
      tester,
      reports: reports,
      type: EmployeeAttendanceReportType.history,
      sharePdf: (_, _) async {},
      onForbidden: (error) => forbidden = error,
    );

    final submit = find.byKey(const Key('employee-report-submit'));
    await tester.ensureVisible(submit);
    await tester.tap(submit);
    await tester.pumpAndSettle();

    expect(forbidden?.kind, ApiErrorKind.forbidden);
    expect(reports.employeeReportCalls, 1);
    expect(find.byType(EmployeeAttendanceReportDialog), findsNothing);
    expect(tester.takeException(), isNull);
  });
}

Future<void> _openDialog(
  WidgetTester tester, {
  required FakeReportsRepository reports,
  required EmployeeAttendanceReportType type,
  required PdfShareHandler sharePdf,
  ValueChanged<ApiException>? onForbidden,
}) async {
  await tester.pumpWidget(
    MaterialApp(
      theme: AppTheme.fromTenant(
        const Color(0xFF0D4F82),
        const Color(0xFFF07B1A),
      ),
      home: Builder(
        builder: (context) => Scaffold(
          body: Center(
            child: FilledButton(
              key: const Key('open-employee-report'),
              onPressed: () => showEmployeeAttendanceReportDialog(
                context: context,
                type: type,
                repository: reports,
                schoolToday: '2026-11-22',
                sharePdf: sharePdf,
                onForbidden: onForbidden,
              ),
              child: const Text('Buka'),
            ),
          ),
        ),
      ),
    ),
  );
  await tester.tap(find.byKey(const Key('open-employee-report')));
  await tester.pumpAndSettle();
}
