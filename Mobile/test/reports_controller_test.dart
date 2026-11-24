import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/core/network/api_exception.dart';
import 'package:selanga_mobile/features/reports/models/report_models.dart';
import 'package:selanga_mobile/features/reports/presentation/reports_controller.dart';

import 'test_helpers.dart';

class _SequencedReportsRepository extends FakeReportsRepository {
  final first = Completer<void>();
  final second = Completer<void>();
  int calls = 0;

  @override
  Future<ReportSummary> getSummary({int? classId, int? scheduleId}) async {
    calls++;
    await (calls == 1 ? first.future : second.future);
    throw const ApiException(
      kind: ApiErrorKind.offline,
      safeMessage: 'Offline',
    );
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('refresh gagal mempertahankan data lama dan menandainya', () async {
    final reports = FakeReportsRepository();
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);
    await Future<void>.delayed(Duration.zero);

    expect(controller.report, isNotNull);
    reports.error = const ApiException(
      kind: ApiErrorKind.offline,
      safeMessage: 'Koneksi terputus.',
    );
    await controller.refresh();

    expect(controller.report, isNotNull);
    expect(controller.showingPrevious, isTrue);
    expect(controller.error?.safeMessage, 'Koneksi terputus.');
  });

  test(
    '403 membersihkan data laporan dan menghentikan request berikutnya',
    () async {
      final reports = FakeReportsRepository()
        ..error = const ApiException(
          kind: ApiErrorKind.forbidden,
          statusCode: 403,
          safeMessage: 'Akses dicabut.',
        );
      final controller = ReportsController(reports);
      addTearDown(controller.dispose);
      await Future<void>.delayed(Duration.zero);

      expect(controller.forbidden, isTrue);
      expect(controller.report, isNull);
      final calls = reports.summaryCalls;
      await controller.refresh();
      expect(reports.summaryCalls, calls);
    },
  );

  test('respons request lama tidak menimpa data refresh terbaru', () async {
    final reports = _SequencedReportsRepository();
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);
    await Future<void>.delayed(Duration.zero);

    final oldRequest = controller.refresh();
    final newRequest = controller.refresh();
    reports.second.complete();
    await newRequest;
    reports.first.complete();
    await oldRequest;

    expect(reports.calls, 3);
    expect(controller.error?.safeMessage, 'Offline');
  });

  test(
    'refresh dan resume mempertahankan konteks kelas serta jadwal',
    () async {
      final schoolNow = DateTime.now().toUtc().add(const Duration(hours: 7));
      final schoolDate =
          '${schoolNow.year.toString().padLeft(4, '0')}-'
          '${schoolNow.month.toString().padLeft(2, '0')}-'
          '${schoolNow.day.toString().padLeft(2, '0')}';
      final reports = FakeReportsRepository(
        summary: testReportSummary(date: schoolDate),
      );
      final controller = ReportsController(reports);
      addTearDown(controller.dispose);
      await Future<void>.delayed(Duration.zero);

      await controller.selectContext(classId: 3, scheduleId: 12);
      await controller.refresh();
      controller.didChangeAppLifecycleState(AppLifecycleState.resumed);
      await Future<void>.delayed(Duration.zero);

      expect(reports.summaryCalls, greaterThanOrEqualTo(3));
      expect(reports.lastClassId, 3);
      expect(reports.lastScheduleId, 12);
    },
  );

  test('konteks lama tidak dikirim setelah pergantian hari sekolah', () async {
    final reports = FakeReportsRepository(
      summary: testReportSummary(
        date: '2026-11-21',
        dateLabel: '21 November 2026',
        weekday: 'Sabtu',
      ),
    );
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);
    await Future<void>.delayed(Duration.zero);

    await controller.refresh();

    expect(reports.lastClassId, isNull);
    expect(reports.lastScheduleId, isNull);
  });
}
