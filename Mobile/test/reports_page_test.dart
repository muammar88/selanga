import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/core/network/api_exception.dart';
import 'package:selanga_mobile/core/theme/app_theme.dart';
import 'package:selanga_mobile/features/reports/models/report_models.dart';
import 'package:selanga_mobile/features/reports/presentation/reports_controller.dart';
import 'package:selanga_mobile/features/reports/presentation/reports_page.dart';

import 'test_helpers.dart';

Widget _reportsHarness({
  required ReportsController controller,
  required FakeReportsRepository reports,
  Color primary = const Color(0xFF0D4F82),
  Color secondary = const Color(0xFFF07B1A),
}) {
  return MaterialApp(
    theme: AppTheme.fromTenant(primary, secondary),
    home: Scaffold(
      backgroundColor: const Color(0xFFF2F6FB),
      body: ReportsPage(controller: controller, repository: reports),
    ),
  );
}

Future<void> _closeReportsController(
  WidgetTester tester,
  ReportsController controller,
) async {
  await tester.pumpWidget(const SizedBox.shrink());
  controller.dispose();
}

ReportSummary _summaryWith({
  required ReportSummary base,
  ReportAttention? attention,
  ReportEmployeeAttendance? employeeAttendance,
  ReportStudentAttendance? studentAttendance,
  String? updatedAtDisplay,
}) {
  return ReportSummary(
    serverTime: base.serverTime,
    timezone: base.timezone,
    date: base.date,
    dateLabel: base.dateLabel,
    weekday: base.weekday,
    updatedAt: base.updatedAt,
    updatedAtDisplay: updatedAtDisplay ?? base.updatedAtDisplay,
    schoolUuid: base.schoolUuid,
    schoolName: base.schoolName,
    academicYear: base.academicYear,
    totals: base.totals,
    studentAttendance: studentAttendance ?? base.studentAttendance,
    employeeAttendance: employeeAttendance ?? base.employeeAttendance,
    attention: attention ?? base.attention,
  );
}

ReportEmployeeAttendance _employeeWith({
  required ReportEmployeeAttendance base,
  bool? obligationAvailable,
  ReportAvailability? availability,
  ReportHoliday? holiday,
  ReportWorkSchedule? workSchedule,
  EmployeeAttendanceCounts? counts,
}) {
  return ReportEmployeeAttendance(
    availability: availability ?? base.availability,
    holiday: holiday ?? base.holiday,
    workSchedule: workSchedule ?? base.workSchedule,
    obligationAvailable: obligationAvailable ?? base.obligationAvailable,
    attentionLabel: base.attentionLabel,
    counts: counts ?? base.counts,
    missingEmployees: base.missingEmployees,
  );
}

void main() {
  testWidgets('default Ringkasan dan pergantian tab tidak memuat ulang data', (
    tester,
  ) async {
    final reports = FakeReportsRepository();
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      _reportsHarness(controller: controller, reports: reports),
    );
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('report-tab-summary')), findsOneWidget);
    expect(find.byKey(const Key('report-tab-students')), findsOneWidget);
    expect(find.byKey(const Key('report-tab-employees')), findsOneWidget);
    expect(
      find.descendant(
        of: find.byKey(const Key('report-summary-students')),
        matching: find.text('30'),
      ),
      findsOneWidget,
    );
    expect(
      find.descendant(
        of: find.byKey(const Key('report-summary-employees')),
        matching: find.text('12'),
      ),
      findsOneWidget,
    );
    expect(
      find.descendant(
        of: find.byKey(const Key('report-summary-classes')),
        matching: find.text('4'),
      ),
      findsOneWidget,
    );
    expect(find.byKey(const Key('report-student-hadir')), findsNothing);
    expect(reports.summaryCalls, 1);

    await tester.tap(find.byKey(const Key('report-tab-students')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('report-student-section')), findsOneWidget);
    expect(find.byKey(const Key('report-student-hadir')), findsOneWidget);
    expect(
      find.text('Kehadiran harian dari absensi umum belum tersedia.'),
      findsOneWidget,
    );
    expect(find.byKey(const Key('report-selected-context')), findsOneWidget);
    expect(find.text('30 siswa dalam kelas ini'), findsOneWidget);
    expect(
      find.text(
        'Angka berikut hanya untuk kelas dan jadwal yang dipilih, bukan total kehadiran sekolah.',
      ),
      findsOneWidget,
    );
    for (final status in const [
      'hadir',
      'sakit',
      'izin',
      'alpha',
      'belum_diabsen',
    ]) {
      expect(find.byKey(Key('report-student-$status')), findsOneWidget);
    }
    expect(reports.summaryCalls, 1);

    await tester.tap(find.byKey(const Key('report-tab-employees')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('report-employee-section')), findsOneWidget);
    expect(find.byKey(const Key('report-employee-present')), findsOneWidget);
    expect(
      find.text('Terlambat sudah termasuk dalam jumlah sudah masuk.'),
      findsOneWidget,
    );
    for (final status in const [
      'sudah_masuk',
      'terlambat',
      'sakit',
      'izin',
      'belum_presensi',
    ]) {
      expect(find.byKey(Key('report-employee-$status')), findsOneWidget);
    }
    expect(
      tester
          .widget<Text>(
            find.descendant(
              of: find.byKey(const Key('report-employee-terlambat')),
              matching: find.text('Terlambat'),
            ),
          )
          .style
          ?.fontSize,
      12,
    );
    expect(
      tester
          .widget<Text>(
            find.descendant(
              of: find.byKey(const Key('report-employee-terlambat')),
              matching: find.text('Bagian dari sudah masuk'),
            ),
          )
          .style
          ?.fontSize,
      12,
    );
    expect(reports.summaryCalls, 1);
    expect(tester.takeException(), isNull);
    await _closeReportsController(tester, controller);
  });

  testWidgets('cetak laporan dipindahkan ke Ringkasan web', (tester) async {
    final reports = FakeReportsRepository();
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);
    await tester.pumpWidget(
      _reportsHarness(controller: controller, reports: reports),
    );
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('employee-report-recap-button')), findsNothing);
    expect(
      find.byKey(const Key('employee-report-history-button')),
      findsNothing,
    );
    expect(reports.employeeReportCalls, 0);
    await _closeReportsController(tester, controller);
  });

  testWidgets('tab pegawai membuka PDF rekapitulasi dengan tanggal sekolah', (
    tester,
  ) async {
    final reports = FakeReportsRepository();
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      _reportsHarness(controller: controller, reports: reports),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('report-tab-employees')));
    await tester.pumpAndSettle();

    final recap = find.byKey(const Key('employee-report-recap-button'));
    final history = find.byKey(const Key('employee-report-history-button'));
    expect(recap, findsOneWidget);
    expect(history, findsOneWidget);
    expect(find.text('Rekap Absensi (PDF)'), findsOneWidget);
    expect(find.text('Riwayat Absensi (PDF)'), findsOneWidget);

    await tester.ensureVisible(recap);
    await tester.pumpAndSettle();
    await tester.tap(recap);
    await tester.tap(recap, warnIfMissed: false);
    await tester.pumpAndSettle();

    expect(find.text('Cetak Rekap Absensi'), findsOneWidget);
    expect(reports.employeeReportOptionsCalls, 1);
    expect(reports.employeeReportCalls, 0);
    expect(
      find.descendant(
        of: find.byKey(const Key('employee-report-start-date')),
        matching: find.text('1 November 2026'),
      ),
      findsOneWidget,
    );
    expect(
      find.descendant(
        of: find.byKey(const Key('employee-report-end-date')),
        matching: find.text('22 November 2026'),
      ),
      findsOneWidget,
    );

    await tester.tap(find.text('Batal'));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('report-employee-section')), findsOneWidget);

    await tester.ensureVisible(history);
    await tester.pumpAndSettle();
    await tester.tap(history);
    await tester.pumpAndSettle();
    expect(find.text('Cetak Riwayat Absensi'), findsOneWidget);
    expect(
      find.byKey(const Key('employee-report-status-filter')),
      findsOneWidget,
    );
    expect(reports.employeeReportOptionsCalls, 2);
    expect(tester.takeException(), isNull);
    await _closeReportsController(tester, controller);
  });

  testWidgets('403 opsi PDF membersihkan laporan dan menutup dialog', (
    tester,
  ) async {
    final reports = FakeReportsRepository()
      ..employeeReportOptionsError = const ApiException(
        kind: ApiErrorKind.forbidden,
        statusCode: 403,
        safeMessage: 'Akses laporan dicabut.',
      );
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      _reportsHarness(controller: controller, reports: reports),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('report-tab-employees')));
    await tester.pumpAndSettle();

    final recap = find.byKey(const Key('employee-report-recap-button'));
    await tester.ensureVisible(recap);
    await tester.pumpAndSettle();
    await tester.tap(recap);
    await tester.pumpAndSettle();

    expect(controller.forbidden, isTrue);
    expect(controller.report, isNull);
    expect(find.text('Cetak Rekap Absensi'), findsNothing);
    expect(find.byKey(const Key('report-error')), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('403 submit PDF diteruskan sebagai pencabutan akses laporan', (
    tester,
  ) async {
    final reports = FakeReportsRepository()
      ..employeeReportError = const ApiException(
        kind: ApiErrorKind.forbidden,
        statusCode: 403,
        safeMessage: 'Akses laporan dicabut.',
      );
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      _reportsHarness(controller: controller, reports: reports),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('report-tab-employees')));
    await tester.pumpAndSettle();

    final history = find.byKey(const Key('employee-report-history-button'));
    await tester.ensureVisible(history);
    await tester.pumpAndSettle();
    await tester.tap(history);
    await tester.pumpAndSettle();

    final submit = find.byKey(const Key('employee-report-submit'));
    await tester.ensureVisible(submit);
    await tester.tap(submit);
    await tester.pumpAndSettle();

    expect(controller.forbidden, isTrue);
    expect(controller.report, isNull);
    expect(find.text('Cetak Riwayat Absensi'), findsNothing);
    expect(find.byKey(const Key('report-error')), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('jadwal siswa unavailable tidak menampilkan angka nol palsu', (
    tester,
  ) async {
    final base = testReportSummary();
    final reports = FakeReportsRepository(
      summary: _summaryWith(
        base: base,
        studentAttendance: ReportStudentAttendance(
          generalDaily: base.studentAttendance.generalDaily,
          subjects: const ReportSubjectAttendance(
            available: false,
            reasonCode: 'schedule_unavailable',
            message: 'Jadwal mata pelajaran hari ini belum tersedia.',
            classes: [],
            classSummaries: [],
          ),
        ),
      ),
    );
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      _reportsHarness(controller: controller, reports: reports),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('report-tab-students')));
    await tester.pumpAndSettle();

    expect(
      find.text('Jadwal mata pelajaran hari ini belum tersedia.'),
      findsOneWidget,
    );
    expect(find.byKey(const Key('report-student-hadir')), findsNothing);
    expect(find.byKey(const Key('report-class-recap')), findsNothing);
    expect(tester.takeException(), isNull);
    await _closeReportsController(tester, controller);
  });

  testWidgets('counts siswa null tidak disamakan dengan jadwal tidak ada', (
    tester,
  ) async {
    final base = testReportSummary();
    final subjects = base.studentAttendance.subjects;
    final reports = FakeReportsRepository(
      summary: _summaryWith(
        base: base,
        studentAttendance: ReportStudentAttendance(
          generalDaily: base.studentAttendance.generalDaily,
          subjects: ReportSubjectAttendance(
            available: subjects.available,
            classes: subjects.classes,
            selectedClass: subjects.selectedClass,
            selectedSchedule: subjects.selectedSchedule,
            selectedCounts: null,
            classSummaries: subjects.classSummaries,
          ),
        ),
      ),
    );
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      _reportsHarness(controller: controller, reports: reports),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('report-tab-students')));
    await tester.pumpAndSettle();

    expect(
      find.text('Jumlah kehadiran untuk kelas dan jadwal ini belum tersedia.'),
      findsOneWidget,
    );
    expect(find.byKey(const Key('report-student-hadir')), findsNothing);
    expect(tester.takeException(), isNull);
    await _closeReportsController(tester, controller);
  });

  testWidgets(
    'Ringkasan tidak mengklaim lengkap saat jadwal siswa unavailable',
    (tester) async {
      final base = testReportSummary();
      final reports = FakeReportsRepository(
        summary: _summaryWith(
          base: base,
          studentAttendance: ReportStudentAttendance(
            generalDaily: base.studentAttendance.generalDaily,
            subjects: const ReportSubjectAttendance(
              available: false,
              reasonCode: 'academic_year_unavailable',
              message: 'Tahun ajaran aktif belum tersedia untuk laporan siswa.',
              classes: [],
              classSummaries: [],
            ),
          ),
          attention: const ReportAttention(
            classes: [],
            classesTotal: 0,
            employees: [],
            employeesTotal: 0,
          ),
        ),
      );
      final controller = ReportsController(reports);
      addTearDown(controller.dispose);

      await tester.pumpWidget(
        _reportsHarness(controller: controller, reports: reports),
      );
      await tester.pumpAndSettle();

      expect(
        find.text('Tahun ajaran aktif belum tersedia untuk laporan siswa.'),
        findsOneWidget,
      );
      expect(
        find.text('Tidak ada data yang perlu diperiksa hari ini.'),
        findsNothing,
      );
      expect(
        find.text('Semua kelas pada konteks hari ini sudah lengkap.'),
        findsNothing,
      );
      expect(
        find.descendant(
          of: find.byKey(const Key('report-attention-section')),
          matching: find.text('—'),
        ),
        findsOneWidget,
      );
      expect(reports.summaryCalls, 1);
      expect(tester.takeException(), isNull);
      await _closeReportsController(tester, controller);
    },
  );

  testWidgets('pegawai unavailable menampilkan libur dan jadwal kerja saja', (
    tester,
  ) async {
    final base = testReportSummary();
    final employee = _employeeWith(
      base: base.employeeAttendance,
      availability: const ReportAvailability(
        available: false,
        reasonCode: 'schedule_unavailable',
        message: 'Data presensi pegawai hari ini belum tersedia.',
      ),
      holiday: const ReportHoliday(
        type: 'sekolah',
        description: 'Libur sekolah',
      ),
      workSchedule: const ReportWorkSchedule(
        workTimeId: 1,
        startCheckIn: '07:00',
        endCheckIn: '08:00',
        startCheckOut: '15:00',
        endCheckOut: '16:00',
        scheduledStartTime: '07:15',
        lateToleranceMinutes: 15,
      ),
    );
    final reports = FakeReportsRepository(
      summary: _summaryWith(base: base, employeeAttendance: employee),
    );
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      _reportsHarness(controller: controller, reports: reports),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('report-tab-employees')));
    await tester.pumpAndSettle();

    expect(find.text('Hari libur: Libur sekolah'), findsOneWidget);
    expect(
      find.byKey(const Key('report-employee-work-schedule')),
      findsOneWidget,
    );
    expect(
      find.text(
        'Angka kehadiran pegawai tidak ditampilkan karena data presensi hari ini belum tersedia.',
      ),
      findsOneWidget,
    );
    expect(find.byKey(const Key('report-employee-summary')), findsNothing);
    expect(find.byKey(const Key('report-employee-present')), findsNothing);
    expect(tester.takeException(), isNull);
    await _closeReportsController(tester, controller);
  });

  testWidgets('semua lengkap menampilkan pesan netral tanpa angka palsu', (
    tester,
  ) async {
    final base = testReportSummary();
    final reports = FakeReportsRepository(
      summary: _summaryWith(
        base: base,
        attention: const ReportAttention(
          classes: [],
          classesTotal: 0,
          employees: [],
          employeesTotal: 0,
        ),
      ),
    );
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      _reportsHarness(controller: controller, reports: reports),
    );
    await tester.pumpAndSettle();

    expect(
      find.text('Tidak ada data yang perlu diperiksa hari ini.'),
      findsOneWidget,
    );
    expect(find.byKey(const Key('report-attention-disclosure')), findsNothing);
    expect(tester.takeException(), isNull);
    await _closeReportsController(tester, controller);
  });

  testWidgets('pegawai belum dievaluasi tidak diklaim tepat waktu', (
    tester,
  ) async {
    final base = testReportSummary();
    final employee = _employeeWith(
      base: base.employeeAttendance,
      counts: const EmployeeAttendanceCounts(
        employeeTotal: 12,
        present: 7,
        onTime: 5,
        late: 1,
        notEvaluated: 1,
        sick: 1,
        permit: 1,
        notCheckedIn: 3,
      ),
    );
    final reports = FakeReportsRepository(
      summary: _summaryWith(base: base, employeeAttendance: employee),
    );
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      _reportsHarness(controller: controller, reports: reports),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('report-tab-employees')));
    await tester.pumpAndSettle();

    expect(
      find.textContaining(
        '1 pegawai sudah masuk tetapi belum dievaluasi tepat waktu atau terlambat.',
      ),
      findsOneWidget,
    );
    expect(
      find.byKey(const Key('report-employee-sudah_masuk')),
      findsOneWidget,
    );
    expect(tester.takeException(), isNull);
    await _closeReportsController(tester, controller);
  });

  testWidgets('refresh mempertahankan tab aktif dan menampilkan data baru', (
    tester,
  ) async {
    final reports = FakeReportsRepository();
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      _reportsHarness(controller: controller, reports: reports),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('report-tab-employees')));
    await tester.pumpAndSettle();

    reports.summary = testReportSummary(
      updatedAtDisplay: '2026-11-22 09:15 Asia/Jakarta',
    );
    reports.summaryGate = Completer<void>();
    final refresh = controller.refresh();
    await tester.pump();

    expect(find.byKey(const Key('report-employee-section')), findsOneWidget);
    expect(find.byKey(const Key('report-refresh-progress')), findsOneWidget);

    reports.summaryGate!.complete();
    await refresh;
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('report-employee-section')), findsOneWidget);
    final updatedAt = tester.widget<Text>(
      find.byKey(const Key('report-updated-at')),
    );
    expect(
      updatedAt.textSpan!.toPlainText(),
      'Diperbarui 2026-11-22 09:15 Asia/Jakarta',
    );
    expect(reports.summaryCalls, 2);
    expect(tester.takeException(), isNull);
    await _closeReportsController(tester, controller);
  });

  testWidgets('filter siswa nonaktif selama refresh tanpa spinner penuh', (
    tester,
  ) async {
    final reports = FakeReportsRepository();
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      _reportsHarness(controller: controller, reports: reports),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('report-tab-students')));
    await tester.pumpAndSettle();

    reports.summaryGate = Completer<void>();
    final refresh = controller.refresh();
    await tester.pump();

    expect(
      tester
          .widget<DropdownButtonFormField<int>>(
            find.byKey(const Key('report-class-filter')),
          )
          .onChanged,
      isNull,
    );
    expect(
      tester
          .widget<DropdownButtonFormField<int>>(
            find.byKey(const Key('report-schedule-filter')),
          )
          .onChanged,
      isNull,
    );
    expect(find.byKey(const Key('report-student-section')), findsOneWidget);
    expect(find.byKey(const Key('report-refresh-progress')), findsOneWidget);
    expect(find.byKey(const Key('report-loading')), findsNothing);

    reports.summaryGate!.complete();
    await refresh;
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('report-student-section')), findsOneWidget);
    expect(tester.takeException(), isNull);
    await _closeReportsController(tester, controller);
  });

  testWidgets('stale dan error refresh tetap terlihat pada tab aktif', (
    tester,
  ) async {
    final reports = FakeReportsRepository();
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      _reportsHarness(
        controller: controller,
        reports: reports,
        primary: const Color(0xFF2B9FD4),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('report-tab-employees')));
    await tester.pumpAndSettle();

    reports.error = const ApiException(
      kind: ApiErrorKind.offline,
      safeMessage: 'Koneksi terputus.',
    );
    await controller.refresh();
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('report-employee-section')), findsOneWidget);
    expect(find.byKey(const Key('report-stale-banner')), findsOneWidget);
    expect(find.byKey(const Key('report-refresh-error')), findsOneWidget);
    _expectRetryContrast(tester, bannerKey: const Key('report-stale-banner'));
    _expectRetryContrast(tester, bannerKey: const Key('report-refresh-error'));
    expect(reports.summaryCalls, 2);
    expect(tester.takeException(), isNull);
    await _closeReportsController(tester, controller);
  });

  testWidgets('quick access Ringkasan hanya berpindah tab lokal', (
    tester,
  ) async {
    final reports = FakeReportsRepository();
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      _reportsHarness(controller: controller, reports: reports),
    );
    await tester.pumpAndSettle();

    final openStudents = find.byKey(const Key('report-open-students'));
    await tester.ensureVisible(openStudents);
    await tester.pumpAndSettle();
    await tester.tap(openStudents);
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('report-student-section')), findsOneWidget);
    expect(reports.summaryCalls, 1);

    await tester.tap(find.byKey(const Key('report-tab-summary')));
    await tester.pumpAndSettle();
    final openEmployees = find.byKey(const Key('report-open-employees'));
    await tester.ensureVisible(openEmployees);
    await tester.pumpAndSettle();
    await tester.tap(openEmployees);
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('report-employee-section')), findsOneWidget);
    expect(reports.summaryCalls, 1);
    expect(tester.takeException(), isNull);
    await _closeReportsController(tester, controller);
  });

  testWidgets('perhatian memakai total server dan membuka konteks siswa', (
    tester,
  ) async {
    const classInfo = ReportSchoolClass(id: 4, name: 'XI IPA 2', level: 11);
    const schedule = ReportSchedule(
      id: 13,
      classId: 4,
      day: 'minggu',
      startTime: '10:00',
      endTime: '11:30',
      label: 'Fisika · XI IPA 2 · 10:00–11:30',
      subjectName: 'Fisika',
      className: 'XI IPA 2',
    );
    final base = testReportSummary();
    final reports = FakeReportsRepository(
      summary: _summaryWith(
        base: base,
        attention: const ReportAttention(
          classes: [
            ReportClassAttention(
              classInfo: classInfo,
              schedule: schedule,
              notRecorded: 2,
            ),
          ],
          classesTotal: 3,
          employees: [
            ReportEmployeeBrief(id: 12, name: 'Dewi Lestari', position: 'Guru'),
          ],
          employeesTotal: 3,
        ),
      ),
    );
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      _reportsHarness(controller: controller, reports: reports),
    );
    await tester.pumpAndSettle();

    await tester.tap(
      find.descendant(
        of: find.byKey(const Key('report-attention-disclosure')),
        matching: find.text('Lihat yang belum lengkap'),
      ),
    );
    await tester.pumpAndSettle();

    expect(
      find.text(
        'Menampilkan 1 dari 3 kelas. Gunakan tab terkait untuk melihat rincian lengkap.',
      ),
      findsOneWidget,
    );
    expect(
      find.text(
        'Menampilkan 1 dari 3 pegawai. Gunakan tab terkait untuk melihat rincian lengkap.',
      ),
      findsOneWidget,
    );

    final attentionClass = find.byKey(const Key('report-attention-class-4'));
    await tester.ensureVisible(attentionClass);
    await tester.pumpAndSettle();
    await tester.tap(attentionClass);
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('report-student-section')), findsOneWidget);
    expect(reports.lastClassId, 4);
    expect(reports.lastScheduleId, 13);
    expect(tester.takeException(), isNull);
    await _closeReportsController(tester, controller);
  });

  testWidgets('rekap kelas memilih kelas dan jadwal yang diketuk', (
    tester,
  ) async {
    const alternateClass = ReportSchoolClass(
      id: 4,
      name: 'XI IPA 2',
      level: 11,
    );
    const alternateSchedule = ReportSchedule(
      id: 13,
      classId: 4,
      day: 'minggu',
      startTime: '10:00',
      endTime: '11:30',
      label: 'Fisika · XI IPA 2 · 10:00–11:30',
      subjectName: 'Fisika',
      className: 'XI IPA 2',
    );
    final base = testReportSummary();
    final subjects = base.studentAttendance.subjects;
    final reports = FakeReportsRepository(
      summary: _summaryWith(
        base: base,
        studentAttendance: ReportStudentAttendance(
          generalDaily: base.studentAttendance.generalDaily,
          subjects: ReportSubjectAttendance(
            available: subjects.available,
            reasonCode: subjects.reasonCode,
            message: subjects.message,
            classes: subjects.classes,
            selectedClass: subjects.selectedClass,
            selectedSchedule: subjects.selectedSchedule,
            selectedCounts: subjects.selectedCounts,
            classSummaries: const [
              ReportClassSummary(
                classInfo: alternateClass,
                studentsActive: 28,
                schedule: alternateSchedule,
                counts: StudentAttendanceCounts(
                  studentTotal: 28,
                  hadir: 20,
                  sakit: 2,
                  izin: 1,
                  alpha: 1,
                  belumDiabsen: 4,
                ),
              ),
            ],
          ),
        ),
      ),
    );
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      _reportsHarness(controller: controller, reports: reports),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('report-tab-students')));
    await tester.pumpAndSettle();
    final recap = find.byKey(const Key('report-class-recap'));
    await tester.ensureVisible(recap);
    await tester.pumpAndSettle();
    await tester.tap(
      find.descendant(of: recap, matching: find.text('Rekap per kelas')),
    );
    await tester.pumpAndSettle();

    final alternate = find.byKey(const Key('report-class-4'));
    await tester.ensureVisible(alternate);
    await tester.pumpAndSettle();
    await tester.tap(alternate);
    await tester.pumpAndSettle();

    expect(reports.lastClassId, 4);
    expect(reports.lastScheduleId, 13);
    expect(find.byKey(const Key('report-student-section')), findsOneWidget);
    expect(tester.takeException(), isNull);
    await _closeReportsController(tester, controller);
  });

  testWidgets('kewajiban pegawai unavailable tidak diklaim sebagai nol', (
    tester,
  ) async {
    final base = testReportSummary();
    final employee = _employeeWith(
      base: base.employeeAttendance,
      obligationAvailable: false,
      availability: const ReportAvailability(
        available: true,
        reasonCode: 'work_obligation_unavailable',
        message: 'Jadwal wajib presensi pegawai belum tersedia.',
      ),
    );
    final reports = FakeReportsRepository(
      summary: _summaryWith(base: base, employeeAttendance: employee),
    );
    final controller = ReportsController(reports);
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      _reportsHarness(controller: controller, reports: reports),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('report-tab-employees')));
    await tester.pumpAndSettle();

    final missing = find.byKey(const Key('report-employee-belum_presensi'));
    await tester.ensureVisible(missing);
    await tester.pumpAndSettle();
    expect(
      find.descendant(of: missing, matching: find.text('—')),
      findsOneWidget,
    );
    await tester.tap(missing);
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('report-details-page')), findsNothing);
    expect(
      find.textContaining('Jadwal wajib presensi pegawai belum tersedia.'),
      findsWidgets,
    );
    expect(tester.takeException(), isNull);
    await _closeReportsController(tester, controller);
  });
}

void _expectRetryContrast(WidgetTester tester, {required Key bannerKey}) {
  final banner = tester.widget<Container>(find.byKey(bannerKey));
  final background = (banner.decoration! as BoxDecoration).color!;
  final button = tester.widget<TextButton>(
    find.descendant(
      of: find.byKey(bannerKey),
      matching: find.byType(TextButton),
    ),
  );
  final foreground = button.style?.foregroundColor?.resolve({});
  expect(foreground, isNotNull);
  expect(
    _contrastRatio(foreground!, background),
    greaterThanOrEqualTo(AppTheme.minimumTextContrast),
  );
}

double _contrastRatio(Color first, Color second) {
  final firstLuminance = first.computeLuminance();
  final secondLuminance = second.computeLuminance();
  final lighter = firstLuminance > secondLuminance
      ? firstLuminance
      : secondLuminance;
  final darker = firstLuminance > secondLuminance
      ? secondLuminance
      : firstLuminance;
  return (lighter + 0.05) / (darker + 0.05);
}
