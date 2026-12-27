import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/core/network/api_exception.dart';
import 'package:selanga_mobile/features/reports/models/report_models.dart';
import 'package:selanga_mobile/features/reports/presentation/reports_controller.dart';

import 'test_helpers.dart';

class _SingleFlightReportsRepository extends FakeReportsRepository {
  final gate = Completer<ReportSummary>();
  int calls = 0;

  @override
  Future<ReportSummary> getSummary({int? classId, int? scheduleId}) async {
    calls++;
    summaryCalls++;
    lastClassId = classId;
    lastScheduleId = scheduleId;
    if (calls > 1) {
      throw const ApiException(
        kind: ApiErrorKind.offline,
        safeMessage: 'Request ganda tidak diharapkan.',
      );
    }
    return gate.future;
  }
}

class _ContextRaceReportsRepository extends FakeReportsRepository {
  final oldRefreshGate = Completer<void>();
  int calls = 0;

  @override
  Future<ReportSummary> getSummary({int? classId, int? scheduleId}) async {
    calls++;
    summaryCalls++;
    lastClassId = classId;
    lastScheduleId = scheduleId;
    if (calls == 1) return testReportSummary();
    if (calls == 2) {
      await oldRefreshGate.future;
      throw const ApiException(
        kind: ApiErrorKind.offline,
        safeMessage: 'Respons lama gagal.',
      );
    }
    return _summaryWithContext(classId: classId!, scheduleId: scheduleId!);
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

  test(
    'refresh dan resume berdekatan memakai satu request yang berhasil',
    () async {
      final reports = _SingleFlightReportsRepository();
      final controller = ReportsController(reports);
      addTearDown(controller.dispose);
      await Future<void>.delayed(Duration.zero);

      final firstRefresh = controller.refresh();
      final secondRefresh = controller.refresh();
      controller.didChangeAppLifecycleState(AppLifecycleState.resumed);
      await Future<void>.delayed(Duration.zero);

      expect(reports.calls, 1);
      expect(identical(firstRefresh, secondRefresh), isTrue);

      reports.gate.complete(testReportSummary());
      await Future.wait([firstRefresh, secondRefresh]);
      await Future<void>.delayed(Duration.zero);

      expect(controller.report, isNotNull);
      expect(controller.error, isNull);
      expect(reports.calls, 1);
    },
  );

  test('perubahan filter tidak diblokir request lama dan respons lama tidak menimpa', () async {
    final reports = _ContextRaceReportsRepository();
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);
    await Future<void>.delayed(Duration.zero);

    final oldRefresh = controller.refresh();
    final filterRequest = controller.selectContext(classId: 4, scheduleId: 13);
    await filterRequest;

    expect(controller.report?.studentAttendance.subjects.selectedClass?.id, 4);
    expect(
      controller.report?.studentAttendance.subjects.selectedSchedule?.id,
      13,
    );

    reports.oldRefreshGate.complete();
    await oldRefresh;
    await Future<void>.delayed(Duration.zero);

    expect(reports.calls, 3);
    expect(controller.report?.studentAttendance.subjects.selectedClass?.id, 4);
    expect(
      controller.report?.studentAttendance.subjects.selectedSchedule?.id,
      13,
    );
    expect(controller.error, isNull);
  });

  test(
    'request baru tetap dikirim setelah request sebelumnya selesai',
    () async {
      final reports = _SingleFlightReportsRepository();
      final controller = ReportsController(reports);
      addTearDown(controller.dispose);
      await Future<void>.delayed(Duration.zero);

      reports.gate.complete(testReportSummary());
      await Future<void>.delayed(Duration.zero);
      expect(reports.calls, 1);

      await controller.refresh();
      expect(reports.calls, 2);
      expect(controller.error?.safeMessage, 'Request ganda tidak diharapkan.');
    },
  );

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

ReportSummary _summaryWithContext({
  required int classId,
  required int scheduleId,
}) {
  final base = testReportSummary();
  final classInfo = ReportSchoolClass(
    id: classId,
    name: 'Kelas $classId',
    level: 11,
  );
  final schedule = ReportSchedule(
    id: scheduleId,
    classId: classId,
    day: 'minggu',
    startTime: '08:00',
    endTime: '09:30',
    label: 'Jadwal $scheduleId',
    subjectName: 'Mapel $scheduleId',
    className: 'Kelas $classId',
  );
  final subjects = base.studentAttendance.subjects;
  return ReportSummary(
    serverTime: base.serverTime,
    timezone: base.timezone,
    date: base.date,
    dateLabel: base.dateLabel,
    weekday: base.weekday,
    updatedAt: base.updatedAt,
    updatedAtDisplay: base.updatedAtDisplay,
    schoolUuid: base.schoolUuid,
    schoolName: base.schoolName,
    academicYear: base.academicYear,
    totals: base.totals,
    studentAttendance: ReportStudentAttendance(
      generalDaily: base.studentAttendance.generalDaily,
      subjects: ReportSubjectAttendance(
        available: subjects.available,
        reasonCode: subjects.reasonCode,
        message: subjects.message,
        classes: [
          ReportClassOption(classInfo: classInfo, schedules: [schedule]),
        ],
        selectedClass: classInfo,
        selectedSchedule: schedule,
        selectedCounts: subjects.selectedCounts,
        classSummaries: [
          ReportClassSummary(
            classInfo: classInfo,
            studentsActive: 30,
            schedule: schedule,
            counts: subjects.selectedCounts,
          ),
        ],
      ),
    ),
    employeeAttendance: base.employeeAttendance,
    attention: base.attention,
  );
}
