import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/app/app_router.dart';
import 'package:selanga_mobile/core/network/api_exception.dart';
import 'package:selanga_mobile/core/theme/app_theme.dart';
import 'package:selanga_mobile/core/tenant/tenant_context.dart';
import 'package:selanga_mobile/features/attendance/data/attendance_repository.dart';
import 'package:selanga_mobile/features/attendance/data/device_location_provider.dart';
import 'package:selanga_mobile/features/attendance/models/attendance_models.dart';
import 'package:selanga_mobile/features/dashboard/presentation/dashboard_screen.dart';
import 'package:selanga_mobile/features/profile/data/profile_repository.dart';
import 'package:selanga_mobile/features/reports/data/reports_repository.dart';
import 'package:selanga_mobile/features/reports/models/report_models.dart';
import 'package:selanga_mobile/shared/widgets/mobile_avatar.dart';
import 'package:selanga_mobile/shared/widgets/tenant_logo.dart';

import 'test_helpers.dart';

class _ForbiddenSecondStudentDetailsRepository extends FakeReportsRepository {
  int detailPageCalls = 0;

  @override
  Future<ReportStudentDetails> getStudentDetails({
    required int classId,
    required int scheduleId,
    required String status,
    int page = 1,
    int limit = 20,
  }) async {
    detailPageCalls++;
    if (page > 1) {
      throw const ApiException(
        kind: ApiErrorKind.forbidden,
        statusCode: 403,
        safeMessage: 'Akses dicabut.',
      );
    }
    return ReportStudentDetails(
      status: status,
      statusLabel: 'Hadir',
      date: '2026-11-22',
      schedule: testReportSchedule(),
      items: [
        for (var index = 1; index <= 20; index++)
          ReportStudentDetailItem(
            id: index,
            name: 'Siswa $index',
            className: 'XI IPA 1',
            statusLabel: 'Hadir',
          ),
      ],
      total: 40,
      page: 1,
      limit: 20,
    );
  }
}

class _RacingAttendanceRepository extends FakeAttendanceRepository {
  _RacingAttendanceRepository()
    : super(
        studentClasses: StudentClasses(
          serverTime: DateTime.utc(2026, 11, 21, 1),
          timezone: 'Asia/Jakarta',
          date: '2026-11-21',
          weekday: 'Sabtu',
          items: const [
            StudentClassOption(
              id: 3,
              name: 'XI IPA 1',
              schedules: [
                TeachingSchedule(
                  id: 12,
                  day: 'sabtu',
                  startTime: '08:00',
                  endTime: '09:30',
                  subjectName: 'Matematika',
                  studentCount: 1,
                  isScheduledToday: true,
                ),
              ],
            ),
            StudentClassOption(
              id: 4,
              name: 'XI IPA 2',
              schedules: [
                TeachingSchedule(
                  id: 13,
                  day: 'sabtu',
                  startTime: '10:00',
                  endTime: '11:30',
                  subjectName: 'Fisika',
                  studentCount: 1,
                  isScheduledToday: true,
                ),
              ],
            ),
          ],
          total: 2,
        ),
      );

  final firstRoster = Completer<StudentRoster>();

  @override
  Future<StudentRoster> getStudentRoster({
    required int scheduleId,
    required String date,
    int page = 1,
    int limit = 20,
  }) {
    if (scheduleId == 12) return firstRoster.future;
    return Future.value(
      StudentRoster(
        serverTime: DateTime.utc(2026, 11, 21, 1),
        timezone: 'Asia/Jakarta',
        date: date,
        schedule: const StudentScheduleIdentity(
          id: 13,
          day: 'sabtu',
          startTime: '10:00',
          endTime: '11:30',
          classId: 4,
          className: 'XI IPA 2',
          subjectName: 'Fisika',
          label: 'Fisika • XI IPA 2 • 10:00–11:30',
        ),
        items: const [
          StudentRosterEntry(studentId: 99, name: 'Siswa Kelas Dua'),
        ],
        total: 1,
        savedTotal: 0,
        page: 1,
        limit: 20,
      ),
    );
  }
}

class _DelayedSaveAttendanceRepository extends FakeAttendanceRepository {
  final saveGate = Completer<StudentSaveResult>();

  @override
  Future<StudentSaveResult> saveStudentAttendance({
    required int scheduleId,
    required String date,
    required List<StudentAttendanceEntryInput> entries,
  }) {
    saveCalls++;
    lastScheduleId = scheduleId;
    lastDate = date;
    lastEntries = entries;
    return saveGate.future;
  }
}

class _RetryRosterRepository extends FakeAttendanceRepository {
  int remainingFailures = 0;
  bool failSave = false;

  @override
  Future<StudentSaveResult> saveStudentAttendance({
    required int scheduleId,
    required String date,
    required List<StudentAttendanceEntryInput> entries,
  }) async {
    if (failSave) {
      throw const ApiException(
        kind: ApiErrorKind.offline,
        safeMessage: 'Tidak dapat terhubung ke server.',
      );
    }
    return super.saveStudentAttendance(
      scheduleId: scheduleId,
      date: date,
      entries: entries,
    );
  }

  @override
  Future<StudentRoster> getStudentRoster({
    required int scheduleId,
    required String date,
    int page = 1,
    int limit = 20,
  }) async {
    rosterCalls++;
    lastScheduleId = scheduleId;
    lastDate = date;
    if (remainingFailures > 0) {
      remainingFailures--;
      throw const ApiException(
        kind: ApiErrorKind.offline,
        safeMessage: 'Tidak dapat terhubung ke server.',
      );
    }
    return studentRoster;
  }
}

class _SequencedEmployeeTodayRepository extends FakeAttendanceRepository {
  final firstRequest = Completer<EmployeeToday>();
  final secondRequest = Completer<EmployeeToday>();
  int employeeTodayRequestCalls = 0;

  @override
  Future<EmployeeToday> getEmployeeToday() {
    employeeTodayRequestCalls++;
    return employeeTodayRequestCalls == 1
        ? firstRequest.future
        : secondRequest.future;
  }
}

class _DelayedStudentClassesRepository extends FakeAttendanceRepository {
  final classesGate = Completer<StudentClasses>();

  @override
  Future<StudentClasses> getStudentClasses() {
    classesCalls++;
    return classesGate.future;
  }
}

class _SequencedStudentClassesRepository extends FakeAttendanceRepository {
  final firstClasses = Completer<StudentClasses>();

  @override
  Future<StudentClasses> getStudentClasses() {
    classesCalls++;
    return classesCalls == 1
        ? firstClasses.future
        : Future.value(studentClasses);
  }
}

class _HistoricalOnlyAttendanceRepository extends FakeAttendanceRepository {
  @override
  Future<StudentClasses> getStudentClasses() async {
    return StudentClasses(
      serverTime: DateTime.utc(2026, 11, 21, 1),
      timezone: 'Asia/Jakarta',
      date: '2026-11-21',
      weekday: 'Sabtu',
      items: const [],
      total: 0,
    );
  }

  @override
  Future<StudentClasses> getStudentHistoryClasses() async {
    return testStudentClasses();
  }
}

class _RacingEmployeeSummaryRepository extends FakeAttendanceRepository {
  final olderSummary = Completer<EmployeeHistory>();
  final latestSummary = Completer<EmployeeHistory>();
  var summaryRequests = 0;

  @override
  Future<EmployeeHistory> getEmployeeHistory({
    String? month,
    int page = 1,
    int limit = 20,
  }) {
    employeeHistoryCalls++;
    summaryRequests++;
    if (summaryRequests == 1) {
      return Future.value(testEmployeeHistory());
    }
    if (summaryRequests == 2) return olderSummary.future;
    return latestSummary.future;
  }
}

class _IdentityRacingEmployeeSummaryRepository
    extends FakeAttendanceRepository {
  final oldIdentitySummary = Completer<EmployeeHistory>();
  final newIdentitySummary = Completer<EmployeeHistory>();
  var summaryRequests = 0;

  @override
  Future<EmployeeHistory> getEmployeeHistory({
    String? month,
    int page = 1,
    int limit = 20,
  }) {
    employeeHistoryCalls++;
    summaryRequests++;
    if (summaryRequests == 1) {
      return Future.value(
        _employeeHistoryWithSummary(
          const EmployeeHistorySummary(
            totalRecords: 77,
            onTime: 77,
            late: 0,
            notEvaluated: 0,
            present: 77,
            lateIncludedInPresent: true,
            checkOutRecorded: 77,
            izinDays: 0,
            sakitDays: 0,
            cutiHamilDays: 0,
            dinasLuarDays: 0,
          ),
        ),
      );
    }
    if (summaryRequests == 2) return oldIdentitySummary.future;
    return newIdentitySummary.future;
  }
}

Widget dashboardHarness(
  FakeSessionController controller,
  TenantContext tenant, {
  GlobalKey<NavigatorState>? navigatorKey,
  double textScale = 1,
  bool disableAnimations = true,
  EdgeInsets padding = EdgeInsets.zero,
  AttendanceRepository? attendance,
  ProfileRepository? profile,
  ReportsRepository? reports,
  DeviceLocationProvider? locationProvider,
}) {
  return MaterialApp(
    navigatorKey: navigatorKey,
    theme: AppTheme.fromTenant(tenant.primaryColor, tenant.secondaryColor),
    builder: (context, child) {
      final mediaQuery = MediaQuery.of(context);
      return MediaQuery(
        data: mediaQuery.copyWith(
          textScaler: TextScaler.linear(textScale),
          disableAnimations: disableAnimations,
          padding: padding,
        ),
        child: child!,
      );
    },
    home: DashboardScreen(
      controller: controller,
      tenant: tenant,
      attendance: attendance ?? FakeAttendanceRepository(),
      profile: profile ?? FakeProfileRepository(),
      reports: reports ?? FakeReportsRepository(),
      locationProvider: locationProvider ?? FakeDeviceLocationProvider(),
    ),
  );
}

Future<void> _openReportTab(
  WidgetTester tester, {
  required String currentTab,
  required String targetTab,
  double scrollDelta = 180,
}) async {
  final tab = find.byKey(Key(targetTab));
  final scrollable = find
      .descendant(
        of: find.byKey(Key('reports-scroll-$currentTab')),
        matching: find.byType(Scrollable),
      )
      .first;
  await tester.scrollUntilVisible(tab, scrollDelta, scrollable: scrollable);
  await tester.pumpAndSettle();
  await tester.tap(tab);
  await tester.pumpAndSettle();
}

Future<void> _scrollReportContentIntoView(
  WidgetTester tester, {
  required String tab,
  required String targetKey,
}) async {
  final scrollable = find
      .descendant(
        of: find.byKey(Key('reports-scroll-$tab')),
        matching: find.byType(Scrollable),
      )
      .first;
  await tester.scrollUntilVisible(
    find.byKey(Key(targetKey)),
    180,
    scrollable: scrollable,
  );
  await tester.pumpAndSettle();
}

ValueChanged<T?>? _dropdownOnChanged<T>(WidgetTester tester, String key) {
  final finder = find.descendant(
    of: find.byKey(Key(key)),
    matching: find.byWidgetPredicate(
      (widget) => widget is DropdownButtonFormField<T>,
    ),
  );
  return tester.widget<DropdownButtonFormField<T>>(finder).onChanged;
}

FilledButton _primaryButton(WidgetTester tester, String key) {
  return tester.widget<FilledButton>(
    find.descendant(
      of: find.byKey(Key(key)),
      matching: find.byType(FilledButton),
    ),
  );
}

Future<void> _tapSaveProfile(WidgetTester tester) async {
  final finder = find.byKey(const Key('account-save-profile'));
  await tester.ensureVisible(finder);
  await tester.pumpAndSettle();
  expect(tester.widget<FilledButton>(finder).onPressed, isNotNull);
  await tester.tap(finder);
  await tester.pumpAndSettle();
}

StudentClasses _studentClassesFor({
  required DateTime serverTime,
  required String date,
  required String weekday,
  required int scheduleId,
  required String subject,
  required String startTime,
  required String endTime,
}) {
  return StudentClasses(
    serverTime: serverTime,
    timezone: 'Asia/Jakarta',
    date: date,
    weekday: weekday,
    items: [
      StudentClassOption(
        id: 3,
        name: 'XI IPA 1',
        schedules: [
          TeachingSchedule(
            id: scheduleId,
            day: weekday.toLowerCase(),
            startTime: startTime,
            endTime: endTime,
            subjectName: subject,
            studentCount: 2,
            isScheduledToday: true,
          ),
        ],
      ),
    ],
    total: 1,
  );
}

EmployeeHistory _employeeHistoryWithSummary(EmployeeHistorySummary summary) {
  final base = testEmployeeHistory();
  return EmployeeHistory(
    serverTime: base.serverTime,
    timezone: base.timezone,
    month: base.month,
    items: base.items,
    total: base.total,
    page: base.page,
    limit: base.limit,
    summary: summary,
  );
}

void main() {
  testWidgets(
    'header siswa memakai profil pegawai dan jadwal kelas yang sama',
    (tester) async {
      final attendance = FakeAttendanceRepository();
      final sessions = FakeSessionController(fakeSession: testSession());
      await tester.pumpWidget(
        dashboardHarness(
          sessions,
          testTenant(),
          attendance: attendance,
          profile: FakeProfileRepository(
            profile: testMobileProfile(name: 'Ahmad Fauzi'),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(attendance.classesCalls, 0);
      await tester.tap(find.byKey(const Key('dashboard-nav-student')));
      await tester.pumpAndSettle();
      expect(find.textContaining(', Ahmad'), findsOneWidget);
      expect(
        tester
            .widget<MobileAvatar>(
              find.byKey(const Key('dashboard-attendance-avatar')),
            )
            .name,
        'Ahmad Fauzi',
      );
      expect(find.text('Jadwal hari ini • Matematika'), findsOneWidget);
      expect(find.text('XI IPA 1 • 08.00–09.30 • Ruang 4'), findsOneWidget);
      expect(
        find.byKey(const Key('dashboard-attendance-schedule')),
        findsNothing,
      );
      expect(attendance.classesCalls, 1);
      final chip = find.byKey(const Key('student-82-izin'));
      await tester.ensureVisible(chip);
      await tester.tap(chip);
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const Key('dashboard-tab-history')));
      await tester.pumpAndSettle();
      expect(find.text('Jadwal hari ini • Matematika'), findsOneWidget);
      expect(attendance.classesCalls, 1);
      await tester.tap(find.byKey(const Key('dashboard-tab-attendance')));
      await tester.pumpAndSettle();
      await tester.ensureVisible(chip);
      expect(tester.widget<ChoiceChip>(chip).selected, isTrue);
      expect(attendance.classesCalls, 1);
      expect(tester.takeException(), isNull);
    },
    skip: true,
  );

  testWidgets(
    'header siswa mengikuti pilihan kelas dan jadwal tanpa lokasi palsu',
    (tester) async {
      final source = _RacingAttendanceRepository();
      final attendance = FakeAttendanceRepository(
        studentClasses: source.studentClasses,
      );
      final sessions = FakeSessionController(fakeSession: testSession());
      await tester.pumpWidget(
        dashboardHarness(sessions, testTenant(), attendance: attendance),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const Key('dashboard-nav-student')));
      await tester.pumpAndSettle();
      expect(find.text('XI IPA 1 • 08.00–09.30'), findsOneWidget);
      _dropdownOnChanged<int>(tester, 'student-class-filter')!(4);
      await tester.pumpAndSettle();
      expect(find.text('Jadwal hari ini • Fisika'), findsOneWidget);
      expect(find.text('XI IPA 2 • 10.00–11.30'), findsOneWidget);
      expect(find.text('Jadwal hari ini • Matematika'), findsNothing);
      expect(attendance.lastScheduleId, 13);
      expect(attendance.classesCalls, 1);
      expect(tester.takeException(), isNull);
    },
    skip: true,
  );

  testWidgets('header siswa membedakan loading dan error jadwal', (
    tester,
  ) async {
    final attendance = _DelayedStudentClassesRepository();
    final sessions = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(sessions, testTenant(), attendance: attendance),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pump();
    expect(find.text('Memuat jadwal hari ini...'), findsOneWidget);
    attendance.classesGate.completeError(
      const ApiException(kind: ApiErrorKind.offline, safeMessage: 'Offline'),
    );
    await tester.pumpAndSettle();
    expect(find.text('Jadwal belum dapat dimuat'), findsOneWidget);
    expect(find.text('Belum ada jadwal hari ini'), findsNothing);
    expect(
      find.byKey(const Key('dashboard-attendance-avatar')),
      findsOneWidget,
    );
    expect(tester.takeException(), isNull);
  }, skip: true);

  for (final hasClass in [false, true]) {
    testWidgets(
      'header siswa membedakan tanpa ${hasClass ? 'jadwal' : 'penugasan'}',
      (tester) async {
        final source = testStudentClasses();
        final attendance = FakeAttendanceRepository(
          studentClasses: StudentClasses(
            serverTime: source.serverTime,
            timezone: source.timezone,
            date: source.date,
            weekday: source.weekday,
            items: hasClass
                ? [
                    const StudentClassOption(
                      id: 3,
                      name: 'XI IPA 1',
                      schedules: [],
                    ),
                  ]
                : [],
            total: hasClass ? 1 : 0,
          ),
        );
        await tester.pumpWidget(
          dashboardHarness(
            FakeSessionController(fakeSession: testSession()),
            testTenant(),
            attendance: attendance,
          ),
        );
        await tester.pumpAndSettle();
        await tester.tap(find.byKey(const Key('dashboard-nav-student')));
        await tester.pumpAndSettle();
        expect(
          find.text(
            hasClass
                ? 'Belum ada jadwal hari ini'
                : 'Belum ada penugasan kelas',
          ),
          findsOneWidget,
        );
        expect(find.text('Hari libur'), findsNothing);
        expect(tester.takeException(), isNull);
      },
      skip: true,
    );
  }

  testWidgets(
    'header siswa pada Riwayat ikut refresh setelah pembaruan token',
    (tester) async {
      final attendance = FakeAttendanceRepository();
      final sessions = FakeSessionController(fakeSession: testSession());
      await tester.pumpWidget(
        dashboardHarness(sessions, testTenant(), attendance: attendance),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const Key('dashboard-nav-student')));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const Key('dashboard-tab-history')));
      await tester.pumpAndSettle();
      sessions.fakeSession = testSession(accessToken: 'new-token');
      sessions.notifyListeners();
      attendance.studentClasses = _studentClassesFor(
        serverTime: DateTime.utc(2026, 11, 22, 1),
        date: '2026-11-22',
        weekday: 'Minggu',
        scheduleId: 14,
        subject: 'Fisika',
        startTime: '10:00',
        endTime: '11:30',
      );
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pumpAndSettle();
      expect(find.text('Jadwal hari ini • Fisika'), findsOneWidget);
      expect(
        find.byKey(const Key('dashboard-student-history')),
        findsOneWidget,
      );
      expect(attendance.classesCalls, 2);
      expect(tester.takeException(), isNull);
    },
    skip: true,
  );

  testWidgets('tab Riwayat siswa hanya menampilkan riwayat umum', (
    tester,
  ) async {
    final attendance = _HistoricalOnlyAttendanceRepository();
    final sessions = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(sessions, testTenant(), attendance: attendance),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-tab-history')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('student-history-mode')), findsNothing);
    expect(find.byKey(const Key('student-history-class-filter')), findsNothing);
    expect(find.text('Riwayat Absensi Umum'), findsOneWidget);
    expect(attendance.generalHistoryCalls, 1);
    expect(attendance.historyClassesCalls, 0);
  });

  testWidgets(
    'membuka riwayat saat scan aktif tidak memicu build saat tree terkunci',
    (tester) async {
      final attendance = FakeAttendanceRepository();
      await tester.pumpWidget(
        dashboardHarness(
          FakeSessionController(fakeSession: testSession()),
          testTenant(),
          attendance: attendance,
        ),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const Key('dashboard-nav-student')));
      await tester.pumpAndSettle();

      _dropdownOnChanged<StudentAttendanceCategory>(
        tester,
        'student-category-filter',
      )!(StudentAttendanceCategory.umum);
      await tester.pumpAndSettle();
      _dropdownOnChanged<int>(tester, 'student-general-type-filter')!(21);
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.byKey(const Key('student-scan-start')));
      await tester.tap(find.byKey(const Key('student-scan-start')));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));
      expect(find.byKey(const Key('student-scanner-panel')), findsOneWidget);

      await tester.tap(find.byKey(const Key('dashboard-tab-history')));
      await tester.pump();

      expect(tester.takeException(), isNull);
      expect(find.text('Riwayat Absensi Umum'), findsOneWidget);
    },
  );

  testWidgets(
    'header siswa mengabaikan respons sesi lama setelah ganti pegawai',
    (tester) async {
      const newUser = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
      final attendance = _SequencedStudentClassesRepository();
      final sessions = FakeSessionController(fakeSession: testSession());
      final profiles = FakeProfileRepository();
      await tester.pumpWidget(
        dashboardHarness(
          sessions,
          testTenant(),
          attendance: attendance,
          profile: profiles,
        ),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const Key('dashboard-nav-student')));
      await tester.pump();
      profiles.profile = testMobileProfile(name: 'Pegawai Baru', uuid: newUser);
      sessions.fakeSession = testSession(userUuid: newUser);
      sessions.notifyListeners();
      await tester.pumpAndSettle();
      expect(find.text('Jadwal hari ini • Matematika'), findsOneWidget);
      expect(
        tester
            .widget<MobileAvatar>(
              find.byKey(const Key('dashboard-attendance-avatar')),
            )
            .name,
        'Pegawai Baru',
      );
      attendance.firstClasses.complete(
        _studentClassesFor(
          serverTime: DateTime.utc(2026, 11, 21, 1),
          date: '2026-11-21',
          weekday: 'Sabtu',
          scheduleId: 99,
          subject: 'Jadwal Pegawai Lama',
          startTime: '11:00',
          endTime: '12:00',
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Jadwal hari ini • Matematika'), findsOneWidget);
      expect(find.textContaining('Jadwal Pegawai Lama'), findsNothing);
      expect(attendance.classesCalls, 2);
      expect(tester.takeException(), isNull);
    },
    skip: true,
  );

  testWidgets('header siswa aman pada layar pendek dengan teks 2x', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(320, 480));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(
      dashboardHarness(
        FakeSessionController(fakeSession: testSession()),
        testTenant(),
        textScale: 2,
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('dashboard-student-schedule')), findsOneWidget);
    await tester.tap(find.byKey(const Key('dashboard-tab-history')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('dashboard-student-history')), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('konten dashboard bergulir di bawah header tetap', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(320, 640));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');
    await tester.pumpWidget(
      dashboardHarness(controller, tenant, textScale: 1.5),
    );
    await tester.pumpAndSettle();

    for (final page in [
      'employee-attendance',
      'employee-history',
      'student-attendance',
      'student-history',
      'account-page',
    ]) {
      if (page == 'account-page') {
        await tester.tap(find.byKey(const Key('dashboard-nav-account')));
      } else if (page == 'student-attendance') {
        await tester.tap(find.byKey(const Key('dashboard-nav-student')));
      } else if (page.endsWith('history')) {
        await tester.tap(find.byKey(const Key('dashboard-tab-history')));
      }
      await tester.pumpAndSettle();
      final scroll = find.byKey(Key('dashboard-$page'));
      final header = find.byKey(const Key('dashboard-header'));
      final navigation = find.byKey(const Key('dashboard-bottom-navigation'));
      final headerBefore = tester.getRect(header);
      final navigationBefore = tester.getRect(navigation);
      final scrollWidget = tester.widget<SingleChildScrollView>(scroll);
      final center = scrollWidget.child! as Center;
      final constraint = center.child! as ConstrainedBox;
      final column = constraint.child! as Column;
      final firstCard = find.byWidget(column.children.first);
      final cardBefore = tester.getTopLeft(firstCard);
      expect(cardBefore.dy, greaterThanOrEqualTo(headerBefore.bottom + 16));
      expect(
        tester.getTopLeft(scroll).dy,
        greaterThanOrEqualTo(headerBefore.bottom),
      );
      expect(scrollWidget.clipBehavior, Clip.hardEdge);

      await tester.drag(scroll, const Offset(0, -180));
      await tester.pumpAndSettle();

      expect(tester.getTopLeft(firstCard).dy, lessThan(cardBefore.dy));
      expect(tester.getRect(header), headerBefore);
      expect(tester.getRect(navigation), navigationBefore);
      expect(tester.takeException(), isNull);
    }
  });

  testWidgets('shell menampilkan absensi pegawai dan identitas tenant', (
    tester,
  ) async {
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant(primaryColorValue: 0xFFB42318)
      ..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(dashboardHarness(controller, tenant));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('dashboard-screen')), findsOneWidget);
    expect(find.text('Absensi Pegawai'), findsWidgets);
    expect(find.byKey(const Key('employee-clock')), findsOneWidget);
    expect(find.textContaining('Absensi pegawai belum tersedia'), findsNothing);
    expect(find.textContaining('Sekolah Selanga'), findsOneWidget);
    expect(find.textContaining('Pegawai Selanga'), findsOneWidget);
    expect(find.textContaining('Aulia Rahma'), findsNothing);

    final header = tester.widget<Container>(
      find.byKey(const Key('dashboard-header')),
    );
    expect(
      (header.decoration! as BoxDecoration).color,
      const Color(0xFFB42318),
    );
  });

  testWidgets('header tenant terang memakai foreground dan ikon sistem gelap', (
    tester,
  ) async {
    const primary = Color(0xFFE6ECE7);
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant(
      primaryColorValue: 0xFFE6ECE7,
      secondaryColorValue: 0xFFFFFFFF,
    )..hydrate(schoolName: 'Sekolah Tema Terang');

    await tester.pumpWidget(dashboardHarness(controller, tenant));
    await tester.pumpAndSettle();

    final title = tester.widget<Text>(find.byKey(const Key('dashboard-title')));
    expect(title.style?.color, AppTheme.foregroundFor(primary));
    expect(
      _contrastRatio(title.style!.color!, primary),
      greaterThanOrEqualTo(AppTheme.minimumTextContrast),
    );
    final greeting = tester.widget<Text>(
      find.byKey(const Key('dashboard-attendance-greeting')),
    );
    expect(
      _contrastRatio(
        Color.alphaBlend(greeting.style!.color!, primary),
        primary,
      ),
      greaterThanOrEqualTo(AppTheme.minimumTextContrast),
    );
    final systemOverlay = tester.widget<AnnotatedRegion<SystemUiOverlayStyle>>(
      find.byType(AnnotatedRegion<SystemUiOverlayStyle>).first,
    );
    expect(systemOverlay.value.statusBarIconBrightness, Brightness.dark);
  });

  testWidgets(
    'header pegawai memuat nama dan avatar profil tanpa membuka Akun',
    (tester) async {
      final profileRepository = FakeProfileRepository(
        profile: testMobileProfile(name: '  Ahmad   Fauzi  '),
      );
      final controller = FakeSessionController(fakeSession: testSession());
      await tester.pumpWidget(
        dashboardHarness(controller, testTenant(), profile: profileRepository),
      );
      await tester.pumpAndSettle();

      final header = find.byKey(const Key('dashboard-header'));
      expect(profileRepository.calls, 1);
      expect(
        find.descendant(of: header, matching: find.textContaining(', Ahmad')),
        findsOneWidget,
      );
      final avatarFinder = find.byKey(const Key('dashboard-attendance-avatar'));
      final avatar = tester.widget<MobileAvatar>(avatarFinder);
      expect(avatar.name, 'Ahmad   Fauzi');
      expect(avatar.photoUrl, isNull);
      expect(
        find.descendant(of: header, matching: find.byType(TenantLogo)),
        findsNothing,
      );
      expect(
        find.descendant(
          of: header,
          matching: find.text('Sekolah dari Database'),
        ),
        findsNothing,
      );
      expect(
        find.descendant(of: header, matching: find.text('Guru')),
        findsNothing,
      );

      final semantics = tester.ensureSemantics();
      expect(
        tester.getSemantics(avatarFinder).label,
        contains('Foto Ahmad   Fauzi'),
      );
      semantics.dispose();
    },
  );

  testWidgets('nama kosong tidak menambah koma dan header aman pada teks 2x', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(320, 640));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    final profileRepository = FakeProfileRepository(
      profile: testMobileProfile(name: '   '),
    );
    final controller = FakeSessionController(fakeSession: testSession());

    await tester.pumpWidget(
      dashboardHarness(
        controller,
        testTenant(),
        profile: profileRepository,
        textScale: 2,
      ),
    );
    await tester.pumpAndSettle();

    final greeting = tester.widget<Text>(
      find.byKey(const Key('dashboard-attendance-greeting')),
    );
    expect(greeting.data, isNot(contains(',')));
    expect(greeting.data, startsWith('Selamat '));
    expect(
      find.descendant(
        of: find.byKey(const Key('dashboard-attendance-avatar')),
        matching: find.byIcon(Icons.person_rounded),
      ),
      findsOneWidget,
    );
    expect(find.byKey(const Key('dashboard-tab-attendance')), findsOneWidget);
    expect(
      find.byKey(const Key('dashboard-bottom-navigation')),
      findsOneWidget,
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets('profil lambat atau gagal tidak menghalangi status absensi', (
    tester,
  ) async {
    final profileRepository = FakeProfileRepository()..gate = Completer<void>();
    final controller = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(controller, testTenant(), profile: profileRepository),
    );
    await tester.pump();
    await tester.pump();

    expect(find.byKey(const Key('employee-clock')), findsOneWidget);
    expect(
      tester
          .widget<Text>(find.byKey(const Key('dashboard-attendance-greeting')))
          .data,
      isNot(contains(',')),
    );

    profileRepository.error = const ApiException(
      kind: ApiErrorKind.offline,
      safeMessage: 'Tidak dapat terhubung ke server.',
    );
    profileRepository.gate!.complete();
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('employee-clock')), findsOneWidget);
    expect(find.byKey(const Key('employee-attendance-error')), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'perubahan identitas sesi membersihkan profil lama sebelum memuat profil baru',
    (tester) async {
      const newUserUuid = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
      const newSchoolUuid = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
      final profileRepository = FakeProfileRepository(
        profile: testMobileProfile(
          name: 'Pegawai Lama',
          photoUrl: 'https://example.test/pegawai-lama.jpg',
        ),
      );
      final controller = FakeSessionController(fakeSession: testSession());
      await tester.pumpWidget(
        dashboardHarness(controller, testTenant(), profile: profileRepository),
      );
      await tester.pumpAndSettle();
      expect(find.textContaining(', Pegawai'), findsOneWidget);

      profileRepository
        ..gate = Completer<void>()
        ..profile = testMobileProfile(
          name: 'Pegawai Baru Sesi',
          photoUrl: 'https://example.test/pegawai-baru.jpg',
          uuid: newUserUuid,
          schoolUuid: newSchoolUuid,
        );
      controller.fakeSession = testSession(
        userUuid: newUserUuid,
        schoolUuid: newSchoolUuid,
        userName: 'Pegawai Baru Sesi',
      );
      controller.notifyListeners();
      await tester.pump();

      expect(profileRepository.calls, 2);
      expect(
        tester
            .widget<Text>(
              find.byKey(const Key('dashboard-attendance-greeting')),
            )
            .data,
        isNot(contains(',')),
      );
      final loadingAvatar = tester.widget<MobileAvatar>(
        find.byKey(const Key('dashboard-attendance-avatar')),
      );
      expect(loadingAvatar.name, isNull);
      expect(loadingAvatar.photoUrl, isNull);
      expect(find.textContaining('Pegawai Lama'), findsNothing);

      profileRepository.gate!.complete();
      await tester.pumpAndSettle();

      expect(find.textContaining(', Pegawai'), findsOneWidget);
      final loadedAvatar = tester.widget<MobileAvatar>(
        find.byKey(const Key('dashboard-attendance-avatar')),
      );
      expect(loadedAvatar.name, 'Pegawai Baru Sesi');
      expect(loadedAvatar.photoUrl, 'https://example.test/pegawai-baru.jpg');
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'token refresh dengan identitas sama tidak mematikan controller absensi',
    (tester) async {
      final attendance = FakeAttendanceRepository();
      final controller = FakeSessionController(fakeSession: testSession());
      await tester.pumpWidget(
        dashboardHarness(controller, testTenant(), attendance: attendance),
      );
      await tester.pumpAndSettle();
      expect(attendance.todayCalls, 1);

      controller.fakeSession = testSession(
        accessToken: 'access-fresh',
        refreshToken: 'refresh-fresh',
      );
      controller.notifyListeners();
      await tester.pump();
      expect(attendance.todayCalls, 1);

      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pumpAndSettle();
      expect(attendance.todayCalls, greaterThanOrEqualTo(2));

      await tester.tap(find.byKey(const Key('employee-punch')));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 500));

      expect(find.text('08:05'), findsWidgets);
      expect(attendance.todayCalls, greaterThanOrEqualTo(3));
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('header menampilkan jadwal hari ini dengan label field API', (
    tester,
  ) async {
    final controller = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(dashboardHarness(controller, testTenant()));
    await tester.pumpAndSettle();

    final header = find.byKey(const Key('dashboard-header'));
    expect(
      find.descendant(
        of: header,
        matching: find.text('Jadwal hari ini • Mulai kerja 08.00'),
      ),
      findsOneWidget,
    );
    expect(
      find.descendant(
        of: header,
        matching: find.text('Absen masuk 07.00–09.00 • Pulang 15.00–17.00'),
      ),
      findsOneWidget,
    );
    expect(find.textContaining('Shift Pagi'), findsNothing);
    expect(find.textContaining('Kantor Pusat'), findsNothing);
    expect(find.textContaining('Lokasi penugasan'), findsNothing);
  });

  final scheduleStates =
      <
        ({
          String name,
          AttendanceWorkSchedule? schedule,
          AttendanceHoliday? holiday,
          String expectedTitle,
          String? expectedDetail,
        })
      >[
        (
          name: 'jadwal tidak tersedia',
          schedule: null,
          holiday: null,
          expectedTitle: 'Belum ada jadwal hari ini',
          expectedDetail: null,
        ),
        (
          name: 'jam kerja belum lengkap',
          schedule: const AttendanceWorkSchedule(
            workTimeId: 4,
            workDayName: 'Sabtu',
          ),
          holiday: null,
          expectedTitle: 'Jam kerja belum lengkap',
          expectedDetail: null,
        ),
        (
          name: 'jadwal parsial',
          schedule: const AttendanceWorkSchedule(
            workTimeId: 4,
            workDayName: 'Sabtu',
            startCheckIn: '07:30',
            endCheckOut: '17:00',
          ),
          holiday: null,
          expectedTitle: 'Jadwal hari ini',
          expectedDetail: 'Absen masuk mulai 07.30 • Pulang sampai 17.00',
        ),
        (
          name: 'hari libur',
          schedule: const AttendanceWorkSchedule(
            workTimeId: 4,
            workDayName: 'Sabtu',
            startCheckIn: '07:30',
          ),
          holiday: const AttendanceHoliday(
            type: 'nasional',
            description: 'Hari besar nasional',
          ),
          expectedTitle: 'Hari libur',
          expectedDetail: 'Hari besar nasional',
        ),
      ];
  for (final state in scheduleStates) {
    testWidgets('header membedakan ${state.name}', (tester) async {
      final attendance = FakeAttendanceRepository(
        employeeToday: testEmployeeToday(
          workSchedule: state.schedule,
          holiday: state.holiday,
        ),
      );
      final controller = FakeSessionController(fakeSession: testSession());
      await tester.pumpWidget(
        dashboardHarness(controller, testTenant(), attendance: attendance),
      );
      await tester.pumpAndSettle();

      expect(
        tester
            .widget<Text>(
              find.byKey(const Key('dashboard-attendance-schedule-title')),
            )
            .data,
        state.expectedTitle,
      );
      if (state.expectedDetail == null) {
        expect(
          find.byKey(const Key('dashboard-attendance-schedule-detail')),
          findsNothing,
        );
      } else {
        expect(
          tester
              .widget<Text>(
                find.byKey(const Key('dashboard-attendance-schedule-detail')),
              )
              .data,
          state.expectedDetail,
        );
      }
    });
  }

  testWidgets('header membedakan loading dan kegagalan jadwal', (tester) async {
    final attendance = FakeAttendanceRepository()
      ..employeeGate = Completer<void>();
    final controller = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(controller, testTenant(), attendance: attendance),
    );
    await tester.pump();

    expect(
      tester
          .widget<Text>(
            find.byKey(const Key('dashboard-attendance-schedule-title')),
          )
          .data,
      'Memuat jadwal hari ini...',
    );

    attendance.error = const ApiException(
      kind: ApiErrorKind.offline,
      safeMessage: 'Tidak dapat terhubung ke server.',
    );
    attendance.employeeGate!.complete();
    await tester.pumpAndSettle();

    expect(
      tester
          .widget<Text>(
            find.byKey(const Key('dashboard-attendance-schedule-title')),
          )
          .data,
      'Jadwal belum dapat dimuat',
    );
    expect(find.byKey(const Key('employee-attendance-error')), findsOneWidget);
  });

  testWidgets('tab Riwayat tetap memakai jadwal hari ini yang diperbarui', (
    tester,
  ) async {
    final attendance = FakeAttendanceRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(controller, testTenant(), attendance: attendance),
    );
    await tester.pumpAndSettle();
    final initialTodayCalls = attendance.todayCalls;

    await tester.tap(find.byKey(const Key('dashboard-tab-history')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('dashboard-employee-history')), findsOneWidget);
    expect(
      find.byKey(const Key('dashboard-attendance-schedule')),
      findsOneWidget,
    );
    expect(attendance.todayCalls, initialTodayCalls);

    attendance.employeeToday = testEmployeeToday(
      serverTimeDisplay: '10:00',
      workSchedule: const AttendanceWorkSchedule(
        workTimeId: 5,
        workDayName: 'Minggu',
        scheduledStartTime: '10:00',
        startCheckIn: '09:30',
        endCheckIn: '10:30',
      ),
    );
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pumpAndSettle();

    expect(attendance.todayCalls, greaterThan(initialTodayCalls));
    expect(find.text('Jadwal hari ini • Mulai kerja 10.00'), findsOneWidget);
    expect(find.byKey(const Key('dashboard-employee-history')), findsOneWidget);
  });

  testWidgets('ringkasan Absensi Pegawai utama tetap menampilkan nilai', (
    tester,
  ) async {
    final controller = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(
        controller,
        testTenant(),
        attendance: FakeAttendanceRepository(),
      ),
    );
    await tester.pumpAndSettle();

    final summary = find.byKey(const Key('employee-attendance-summary'));
    expect(summary, findsOneWidget);
    for (final label in ['Hadir', 'Terlambat', 'Izin', 'Sakit']) {
      expect(
        find.descendant(of: summary, matching: find.text(label)),
        findsOneWidget,
      );
    }
    for (final value in ['12', '2', '1', '0']) {
      expect(
        find.descendant(of: summary, matching: find.text(value)),
        findsOneWidget,
      );
    }
  });

  testWidgets(
    'menarik area absensi pegawai ke bawah memuat ulang status dan ringkasan',
    (tester) async {
      final attendance = FakeAttendanceRepository();
      final sessions = FakeSessionController(fakeSession: testSession());
      await tester.pumpWidget(
        dashboardHarness(sessions, testTenant(), attendance: attendance),
      );
      await tester.pumpAndSettle();

      expect(attendance.todayCalls, 1);
      expect(attendance.employeeHistoryCalls, 1);
      final scroll = find.byKey(const Key('dashboard-employee-attendance'));
      expect(
        find.ancestor(of: scroll, matching: find.byType(RefreshIndicator)),
        findsOneWidget,
      );

      attendance
        ..employeeToday = testEmployeeToday(
          serverTimeDisplay: '08:15',
          checkIn: EmployeeCheckIn(
            at: DateTime.utc(2026, 11, 21, 1, 15),
            displayTime: '08:15',
            evaluation: 'ON_TIME',
            evaluationLabel: 'Tepat waktu',
          ),
        )
        ..employeeHistory = _employeeHistoryWithSummary(
          const EmployeeHistorySummary(
            totalRecords: 42,
            onTime: 40,
            late: 2,
            notEvaluated: 0,
            present: 42,
            lateIncludedInPresent: true,
            checkOutRecorded: 41,
            izinDays: 1,
            sakitDays: 0,
            cutiHamilDays: 0,
            dinasLuarDays: 0,
          ),
        );

      await tester.fling(scroll, const Offset(0, 360), 1000);
      await tester.pump();
      await tester.pump(const Duration(seconds: 1));
      await tester.pumpAndSettle();

      expect(attendance.todayCalls, 2);
      expect(attendance.employeeHistoryCalls, 2);
      expect(find.text('08:15'), findsWidgets);
      expect(
        find.descendant(
          of: find.byKey(const Key('employee-attendance-summary')),
          matching: find.text('42'),
        ),
        findsOneWidget,
      );
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'navigasi pertama tidak menggandakan request dan kunjungan kembali refresh',
    (tester) async {
      final attendance = FakeAttendanceRepository();
      final reports = FakeReportsRepository();
      final profiles = FakeProfileRepository(
        profile: testMobileProfile(canViewReports: true),
      );
      final sessions = FakeSessionController(fakeSession: testSession());

      await tester.pumpWidget(
        dashboardHarness(
          sessions,
          testTenant(),
          attendance: attendance,
          profile: profiles,
          reports: reports,
        ),
      );
      await tester.pumpAndSettle();

      expect(profiles.calls, 1);
      expect(attendance.todayCalls, 1);
      expect(attendance.employeeHistoryCalls, 1);
      expect(attendance.scanOptionsCalls, 0);
      expect(reports.summaryCalls, 0);

      await tester.tap(find.byKey(const Key('dashboard-nav-employee')));
      await tester.pump();
      await tester.pump(const Duration(seconds: 31));
      expect(attendance.todayCalls, 1);
      expect(attendance.employeeHistoryCalls, 1);

      await tester.tap(find.byKey(const Key('dashboard-nav-student')));
      await tester.pumpAndSettle();
      expect(attendance.scanOptionsCalls, 1);
      expect(attendance.todayCalls, 1);

      await tester.tap(find.byKey(const Key('dashboard-nav-student')));
      await tester.pumpAndSettle();
      expect(attendance.scanOptionsCalls, 1);

      attendance
        ..employeeToday = testEmployeeToday(
          checkIn: EmployeeCheckIn(
            at: DateTime.utc(2026, 11, 21, 1, 15),
            displayTime: '08:15',
            evaluation: 'ON_TIME',
            evaluationLabel: 'Tepat waktu',
          ),
        )
        ..employeeHistory = _employeeHistoryWithSummary(
          const EmployeeHistorySummary(
            totalRecords: 42,
            onTime: 40,
            late: 2,
            notEvaluated: 0,
            present: 42,
            lateIncludedInPresent: true,
            checkOutRecorded: 41,
            izinDays: 1,
            sakitDays: 0,
            cutiHamilDays: 0,
            dinasLuarDays: 0,
          ),
        );
      await tester.tap(find.byKey(const Key('dashboard-nav-employee')));
      await tester.pumpAndSettle();
      expect(attendance.todayCalls, 2);
      expect(attendance.employeeHistoryCalls, 2);
      expect(attendance.scanOptionsCalls, 1);
      expect(find.text('08:15'), findsOneWidget);
      expect(
        find.descendant(
          of: find.byKey(const Key('employee-attendance-summary')),
          matching: find.text('42'),
        ),
        findsOneWidget,
      );

      await tester.tap(find.byKey(const Key('dashboard-nav-student')));
      await tester.pumpAndSettle();
      expect(attendance.scanOptionsCalls, 2);
      expect(attendance.todayCalls, 2);

      await tester.tap(find.byKey(const Key('dashboard-nav-reports')));
      await tester.pumpAndSettle();
      expect(reports.summaryCalls, 1);

      await tester.tap(find.byKey(const Key('dashboard-nav-reports')));
      await tester.pumpAndSettle();
      expect(reports.summaryCalls, 1);

      await tester.tap(find.byKey(const Key('dashboard-nav-employee')));
      await tester.pumpAndSettle();
      final todayAfterEmployeeReturn = attendance.todayCalls;
      await tester.tap(find.byKey(const Key('dashboard-nav-reports')));
      await tester.pumpAndSettle();
      expect(reports.summaryCalls, 2);
      expect(attendance.todayCalls, todayAfterEmployeeReturn);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'kembali ke Siswa me-refresh opsi dan mempertahankan pilihan yang valid',
    (tester) async {
      final attendance = FakeAttendanceRepository();
      await tester.pumpWidget(
        dashboardHarness(
          FakeSessionController(fakeSession: testSession()),
          testTenant(),
          attendance: attendance,
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const Key('dashboard-nav-student')));
      await tester.pumpAndSettle();
      expect(attendance.scanOptionsCalls, 1);

      _dropdownOnChanged<StudentAttendanceCategory>(
        tester,
        'student-category-filter',
      )!(StudentAttendanceCategory.umum);
      await tester.pumpAndSettle();
      _dropdownOnChanged<int>(tester, 'student-general-type-filter')!(21);
      await tester.pumpAndSettle();

      attendance.studentScanOptions = testStudentScanOptions(
        generalTypes: const [StudentGeneralType(id: 21, name: 'Apel Terbaru')],
      );
      await tester.tap(find.byKey(const Key('dashboard-nav-employee')));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const Key('dashboard-nav-student')));
      await tester.pumpAndSettle();

      expect(attendance.scanOptionsCalls, 2);
      final generalType = tester.widget<DropdownButtonFormField<int>>(
        find.descendant(
          of: find.byKey(const Key('student-general-type-filter')),
          matching: find.byType(DropdownButtonFormField<int>),
        ),
      );
      expect(generalType.initialValue, 21);
      expect(find.text('Apel Terbaru'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'kembali ke Laporan me-refresh ringkasan dan mempertahankan konteks valid',
    (tester) async {
      final schoolNow = DateTime.now().toUtc().add(const Duration(hours: 7));
      final schoolDate =
          '${schoolNow.year.toString().padLeft(4, '0')}-'
          '${schoolNow.month.toString().padLeft(2, '0')}-'
          '${schoolNow.day.toString().padLeft(2, '0')}';
      final reports = FakeReportsRepository(
        summary: testReportSummary(date: schoolDate),
      );
      await tester.pumpWidget(
        dashboardHarness(
          FakeSessionController(fakeSession: testSession()),
          testTenant(),
          profile: FakeProfileRepository(
            profile: testMobileProfile(canViewReports: true),
          ),
          reports: reports,
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const Key('dashboard-nav-reports')));
      await tester.pumpAndSettle();
      expect(reports.summaryCalls, 1);

      reports.summary = testReportSummary(
        date: schoolDate,
        updatedAtDisplay: '2026-12-27 09:15 Asia/Jakarta',
      );
      await tester.tap(find.byKey(const Key('dashboard-nav-employee')));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const Key('dashboard-nav-reports')));
      await tester.pumpAndSettle();

      expect(reports.summaryCalls, 2);
      expect(reports.lastClassId, 3);
      expect(reports.lastScheduleId, 12);
      expect(
        tester
            .widget<Text>(find.byKey(const Key('report-updated-at')))
            .textSpan!
            .toPlainText(),
        'Diperbarui 2026-12-27 09:15 Asia/Jakarta',
      );
      await tester.tap(find.byKey(const Key('dashboard-nav-reports')));
      await tester.pumpAndSettle();
      expect(reports.summaryCalls, 2);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'navigasi ke Pegawai dan resume berdekatan menggabung status serta ringkasan',
    (tester) async {
      final attendance = FakeAttendanceRepository();
      await tester.pumpWidget(
        dashboardHarness(
          FakeSessionController(fakeSession: testSession()),
          testTenant(),
          attendance: attendance,
        ),
      );
      await tester.pumpAndSettle();
      expect(attendance.todayCalls, 1);
      expect(attendance.employeeHistoryCalls, 1);

      await tester.tap(find.byKey(const Key('dashboard-nav-student')));
      await tester.pumpAndSettle();
      attendance
        ..employeeGate = Completer<void>()
        ..employeeHistoryGate = Completer<void>();

      await tester.tap(find.byKey(const Key('dashboard-nav-employee')));
      await tester.pump();
      expect(attendance.todayCalls, 2);
      expect(attendance.employeeHistoryCalls, 2);

      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump();
      expect(attendance.todayCalls, 2);
      expect(attendance.employeeHistoryCalls, 2);

      attendance.employeeGate!.complete();
      attendance.employeeHistoryGate!.complete();
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('employee-clock')), findsOneWidget);
      expect(
        find.byKey(const Key('employee-attendance-summary')),
        findsOneWidget,
      );
      expect(attendance.todayCalls, 2);
      expect(attendance.employeeHistoryCalls, 2);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'navigasi ke Laporan dan resume berdekatan memakai satu ringkasan',
    (tester) async {
      final reports = FakeReportsRepository();
      await tester.pumpWidget(
        dashboardHarness(
          FakeSessionController(fakeSession: testSession()),
          testTenant(),
          profile: FakeProfileRepository(
            profile: testMobileProfile(canViewReports: true),
          ),
          reports: reports,
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const Key('dashboard-nav-reports')));
      await tester.pumpAndSettle();
      expect(reports.summaryCalls, 1);

      await tester.tap(find.byKey(const Key('dashboard-nav-employee')));
      await tester.pumpAndSettle();
      reports.summaryGate = Completer<void>();

      await tester.tap(find.byKey(const Key('dashboard-nav-reports')));
      await tester.pump();
      expect(reports.summaryCalls, 2);

      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump();
      expect(reports.summaryCalls, 2);

      reports.summaryGate!.complete();
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('reports-page')), findsOneWidget);
      expect(reports.summaryCalls, 2);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('navigasi ke Siswa dan resume berdekatan memakai satu opsi', (
    tester,
  ) async {
    final attendance = FakeAttendanceRepository();
    await tester.pumpWidget(
      dashboardHarness(
        FakeSessionController(fakeSession: testSession()),
        testTenant(),
        attendance: attendance,
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pumpAndSettle();
    expect(attendance.scanOptionsCalls, 1);

    await tester.tap(find.byKey(const Key('dashboard-nav-employee')));
    await tester.pumpAndSettle();
    attendance.scanOptionsGate = Completer<void>();

    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pump();
    expect(attendance.scanOptionsCalls, 2);

    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pump();
    expect(attendance.scanOptionsCalls, 2);

    attendance.scanOptionsGate!.complete();
    await tester.pumpAndSettle();

    expect(
      find.byKey(const Key('dashboard-student-attendance')),
      findsOneWidget,
    );
    expect(attendance.scanOptionsCalls, 2);
    expect(tester.takeException(), isNull);
  });

  testWidgets('ringkasan pegawai gagal lalu retry tanpa mengganggu status', (
    tester,
  ) async {
    final attendance = FakeAttendanceRepository()
      ..employeeHistoryError = const ApiException(
        kind: ApiErrorKind.offline,
        safeMessage: 'Ringkasan tidak dapat terhubung ke server.',
      );
    await tester.pumpWidget(
      dashboardHarness(
        FakeSessionController(fakeSession: testSession()),
        testTenant(),
        attendance: attendance,
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('employee-clock')), findsOneWidget);
    expect(find.byKey(const Key('employee-attendance-error')), findsNothing);
    expect(find.byKey(const Key('employee-summary-error')), findsOneWidget);
    expect(
      find.text('Ringkasan tidak dapat terhubung ke server.'),
      findsOneWidget,
    );
    expect(attendance.employeeHistoryCalls, 1);

    attendance.employeeHistoryError = null;
    final retry = find.byKey(const Key('employee-summary-retry'));
    await tester.ensureVisible(retry);
    await tester.pumpAndSettle();
    await tester.tap(retry);
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('employee-summary-error')), findsNothing);
    expect(attendance.employeeHistoryCalls, 2);
    expect(
      find.descendant(
        of: find.byKey(const Key('employee-attendance-summary')),
        matching: find.text('12'),
      ),
      findsOneWidget,
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'gagal refresh ringkasan mempertahankan nilai lama dan retry memulihkan',
    (tester) async {
      final attendance = FakeAttendanceRepository();
      await tester.pumpWidget(
        dashboardHarness(
          FakeSessionController(fakeSession: testSession()),
          testTenant(),
          attendance: attendance,
        ),
      );
      await tester.pumpAndSettle();

      attendance.employeeHistoryError = const ApiException(
        kind: ApiErrorKind.offline,
        safeMessage: 'Koneksi terputus.',
      );
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pumpAndSettle();

      expect(
        find.byKey(const Key('employee-summary-refresh-error')),
        findsOneWidget,
      );
      expect(
        find.descendant(
          of: find.byKey(const Key('employee-attendance-summary')),
          matching: find.text('12'),
        ),
        findsOneWidget,
      );

      attendance.employeeHistoryError = null;
      final retry = find.byKey(const Key('employee-summary-retry'));
      await tester.ensureVisible(retry);
      await tester.pumpAndSettle();
      await tester.tap(retry);
      await tester.pumpAndSettle();

      expect(
        find.byKey(const Key('employee-summary-refresh-error')),
        findsNothing,
      );
      expect(attendance.employeeHistoryCalls, 3);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('ringkasan kosong dari server ditampilkan sebagai kosong sah', (
    tester,
  ) async {
    final attendance = FakeAttendanceRepository()
      ..employeeHistory = _employeeHistoryWithSummary(
        const EmployeeHistorySummary(
          totalRecords: 0,
          onTime: 0,
          late: 0,
          notEvaluated: 0,
          present: 0,
          lateIncludedInPresent: true,
          checkOutRecorded: 0,
          izinDays: 0,
          sakitDays: 0,
          cutiHamilDays: 0,
          dinasLuarDays: 0,
        ),
      );
    await tester.pumpWidget(
      dashboardHarness(
        FakeSessionController(fakeSession: testSession()),
        testTenant(),
        attendance: attendance,
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('employee-summary-empty')), findsOneWidget);
    expect(
      find.descendant(
        of: find.byKey(const Key('employee-attendance-summary')),
        matching: find.text('0'),
      ),
      findsNWidgets(4),
    );
    expect(find.byKey(const Key('employee-summary-error')), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('refresh ringkasan setelah presensi mengabaikan respons lama', (
    tester,
  ) async {
    final attendance = _RacingEmployeeSummaryRepository();
    await tester.pumpWidget(
      dashboardHarness(
        FakeSessionController(fakeSession: testSession()),
        testTenant(),
        attendance: attendance,
      ),
    );
    await tester.pumpAndSettle();

    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pump();
    expect(attendance.summaryRequests, 2);

    await tester.tap(find.byKey(const Key('employee-punch')));
    await tester.pump();
    expect(attendance.summaryRequests, 3);

    attendance.latestSummary.complete(
      _employeeHistoryWithSummary(
        const EmployeeHistorySummary(
          totalRecords: 98,
          onTime: 98,
          late: 0,
          notEvaluated: 0,
          present: 98,
          lateIncludedInPresent: true,
          checkOutRecorded: 97,
          izinDays: 0,
          sakitDays: 0,
          cutiHamilDays: 0,
          dinasLuarDays: 0,
        ),
      ),
    );
    await tester.pump();
    await tester.pump();

    attendance.olderSummary.complete(
      _employeeHistoryWithSummary(
        const EmployeeHistorySummary(
          totalRecords: 1,
          onTime: 1,
          late: 0,
          notEvaluated: 0,
          present: 1,
          lateIncludedInPresent: true,
          checkOutRecorded: 1,
          izinDays: 0,
          sakitDays: 0,
          cutiHamilDays: 0,
          dinasLuarDays: 0,
        ),
      ),
    );
    await tester.pump();

    expect(
      find.descendant(
        of: find.byKey(const Key('employee-attendance-summary')),
        matching: find.text('98'),
      ),
      findsOneWidget,
    );
    expect(
      find.descendant(
        of: find.byKey(const Key('employee-attendance-summary')),
        matching: find.text('1'),
      ),
      findsNothing,
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets('ringkasan lama tidak tampil setelah identitas sesi berganti', (
    tester,
  ) async {
    final attendance = _IdentityRacingEmployeeSummaryRepository();
    final sessions = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(sessions, testTenant(), attendance: attendance),
    );
    await tester.pumpAndSettle();
    expect(
      find.descendant(
        of: find.byKey(const Key('employee-attendance-summary')),
        matching: find.text('77'),
      ),
      findsOneWidget,
    );

    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pump();
    sessions.fakeSession = testSession(
      userUuid: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      userName: 'Pegawai Baru',
    );
    sessions.notifyListeners();
    await tester.pump();
    await tester.pump();

    attendance.newIdentitySummary.complete(
      _employeeHistoryWithSummary(
        const EmployeeHistorySummary(
          totalRecords: 5,
          onTime: 5,
          late: 0,
          notEvaluated: 0,
          present: 5,
          lateIncludedInPresent: true,
          checkOutRecorded: 5,
          izinDays: 0,
          sakitDays: 0,
          cutiHamilDays: 0,
          dinasLuarDays: 0,
        ),
      ),
    );
    await tester.pump();
    await tester.pump();
    expect(
      find.descendant(
        of: find.byKey(const Key('employee-attendance-summary')),
        matching: find.text('5'),
      ),
      findsOneWidget,
    );

    attendance.oldIdentitySummary.complete(
      _employeeHistoryWithSummary(
        const EmployeeHistorySummary(
          totalRecords: 77,
          onTime: 77,
          late: 0,
          notEvaluated: 0,
          present: 77,
          lateIncludedInPresent: true,
          checkOutRecorded: 77,
          izinDays: 0,
          sakitDays: 0,
          cutiHamilDays: 0,
          dinasLuarDays: 0,
        ),
      ),
    );
    await tester.pump();

    expect(
      find.descendant(
        of: find.byKey(const Key('employee-attendance-summary')),
        matching: find.text('5'),
      ),
      findsOneWidget,
    );
    expect(
      find.descendant(
        of: find.byKey(const Key('employee-attendance-summary')),
        matching: find.text('77'),
      ),
      findsNothing,
    );
    expect(attendance.employeeHistoryCalls, 3);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'navigasi dan resume berdekatan memakai satu request status pegawai',
    (tester) async {
      final attendance = _SequencedEmployeeTodayRepository();
      final controller = FakeSessionController(fakeSession: testSession());
      await tester.pumpWidget(
        dashboardHarness(controller, testTenant(), attendance: attendance),
      );
      await tester.pump();

      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump();
      expect(attendance.employeeTodayRequestCalls, 1);

      attendance.firstRequest.complete(
        testEmployeeToday(
          serverTimeDisplay: '09:00',
          workSchedule: const AttendanceWorkSchedule(
            workTimeId: 8,
            workDayName: 'Sabtu',
            scheduledStartTime: '09:00',
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Jadwal hari ini • Mulai kerja 09.00'), findsOneWidget);
      expect(attendance.employeeTodayRequestCalls, 1);

      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pump();
      expect(attendance.employeeTodayRequestCalls, 2);

      attendance.secondRequest.complete(
        testEmployeeToday(
          serverTimeDisplay: '10:00',
          workSchedule: const AttendanceWorkSchedule(
            workTimeId: 9,
            workDayName: 'Sabtu',
            scheduledStartTime: '10:00',
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Jadwal hari ini • Mulai kerja 10.00'), findsOneWidget);
      expect(find.text('Jadwal hari ini • Mulai kerja 09.00'), findsNothing);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('menu aktif berupa pil dan hanya menampilkan satu label', (
    tester,
  ) async {
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(dashboardHarness(controller, tenant));
    await tester.pumpAndSettle();

    final navigation = find.byKey(const Key('dashboard-bottom-navigation'));
    expect(
      find.descendant(of: navigation, matching: find.text('Absensi Pegawai')),
      findsOneWidget,
    );
    expect(
      find.descendant(of: navigation, matching: find.text('Absensi Siswa')),
      findsNothing,
    );
    expect(
      find.descendant(of: navigation, matching: find.text('Akun')),
      findsNothing,
    );
    expect(
      find.descendant(
        of: navigation,
        matching: find.byIcon(Icons.badge_outlined),
      ),
      findsOneWidget,
    );
    expect(
      find.descendant(
        of: navigation,
        matching: find.byIcon(Icons.groups_2_outlined),
      ),
      findsOneWidget,
    );
    expect(
      find.descendant(
        of: navigation,
        matching: find.byIcon(Icons.account_circle_outlined),
      ),
      findsOneWidget,
    );

    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pumpAndSettle();

    expect(
      find.descendant(of: navigation, matching: find.text('Absensi Pegawai')),
      findsNothing,
    );
    expect(
      find.descendant(of: navigation, matching: find.text('Absensi Siswa')),
      findsOneWidget,
    );
    expect(
      find.descendant(of: navigation, matching: find.text('Akun')),
      findsNothing,
    );
  });

  testWidgets(
    'bar navigasi mengikuti permukaan putih dan area sentuh minimum',
    (tester) async {
      final controller = FakeSessionController(fakeSession: testSession());
      final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');

      await tester.pumpWidget(dashboardHarness(controller, tenant));
      await tester.pumpAndSettle();

      final navigation = tester.widget<Container>(
        find.byKey(const Key('dashboard-bottom-navigation')),
      );
      final decoration = navigation.decoration! as BoxDecoration;
      expect(decoration.color, Colors.white);
      expect(decoration.borderRadius, isNull);
      expect(decoration.boxShadow, hasLength(1));
      expect(
        decoration.boxShadow!.single.color,
        Colors.black.withValues(alpha: 0.04),
      );
      expect(decoration.boxShadow!.single.blurRadius, 20);
      expect(decoration.boxShadow!.single.offset, const Offset(0, -5));

      for (final key in const [
        Key('dashboard-nav-employee'),
        Key('dashboard-nav-student'),
        Key('dashboard-nav-account'),
      ]) {
        final size = tester.getSize(find.byKey(key));
        expect(size.width, greaterThanOrEqualTo(48));
        expect(size.height, greaterThanOrEqualTo(48));
      }

      final employeePill = tester.widget<AnimatedContainer>(
        find.descendant(
          of: find.byKey(const Key('dashboard-nav-employee')),
          matching: find.byType(AnimatedContainer),
        ),
      );
      expect(
        (employeePill.decoration! as BoxDecoration).color,
        const Color(0xFF0D4F82).withValues(alpha: 0.10),
      );
      expect(
        tester.getSize(find.byKey(const Key('dashboard-nav-employee'))).width,
        greaterThan(
          tester.getSize(find.byKey(const Key('dashboard-nav-student'))).width,
        ),
      );
    },
  );

  testWidgets('indikator aktif dianimasikan selama 300 ms', (tester) async {
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(
      dashboardHarness(controller, tenant, disableAnimations: false),
    );
    await tester.pumpAndSettle();

    final employeePill = tester.widget<AnimatedContainer>(
      find.descendant(
        of: find.byKey(const Key('dashboard-nav-employee')),
        matching: find.byType(AnimatedContainer),
      ),
    );
    expect(employeePill.duration, const Duration(milliseconds: 300));
    expect(employeePill.curve, Curves.easeOutQuint);

    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 150));

    final widthDuringTransition = tester
        .getSize(find.byKey(const Key('dashboard-nav-student')))
        .width;
    expect(widthDuringTransition, greaterThan(48));
    expect(widthDuringTransition, lessThan(464));
    expect(tester.takeException(), isNull);
  });

  testWidgets('menu pegawai dan siswa selalu kembali ke tab absensi', (
    tester,
  ) async {
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant(primaryColorValue: 0xFF0F2155)
      ..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(dashboardHarness(controller, tenant));
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const Key('dashboard-tab-history')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('dashboard-employee-history')), findsOneWidget);

    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pumpAndSettle();
    expect(
      find.byKey(const Key('dashboard-student-attendance')),
      findsOneWidget,
    );
    expect(find.byKey(const Key('student-save')), findsOneWidget);
    expect(
      find.byKey(const Key('dashboard-attendance-schedule')),
      findsNothing,
    );

    await tester.tap(find.byKey(const Key('dashboard-tab-history')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('dashboard-student-history')), findsOneWidget);

    await tester.tap(find.byKey(const Key('dashboard-nav-employee')));
    await tester.pumpAndSettle();
    expect(
      find.byKey(const Key('dashboard-employee-attendance')),
      findsOneWidget,
    );

    await tester.tap(find.byKey(const Key('dashboard-tab-history')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('dashboard-employee-history')), findsOneWidget);

    await tester.tap(find.byKey(const Key('dashboard-nav-employee')));
    await tester.pumpAndSettle();
    expect(
      find.byKey(const Key('dashboard-employee-attendance')),
      findsOneWidget,
    );

    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('dashboard-account-page')), findsOneWidget);
    expect(find.byKey(const Key('dashboard-user-name')), findsOneWidget);
    expect(find.text('Pegawai dari Database'), findsWidgets);
    expect(
      tester.widget<Text>(find.byKey(const Key('account-username'))).data,
      '@pegawai_database',
    );
  }, skip: true);

  testWidgets('kembali ke tab Riwayat siswa memuat hasil terbaru', (
    tester,
  ) async {
    final attendance = FakeAttendanceRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(controller, testTenant(), attendance: attendance),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-tab-history')));
    await tester.pumpAndSettle();
    expect(attendance.generalHistoryCalls, 1);

    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pumpAndSettle();
    expect(
      find.byKey(const Key('dashboard-student-attendance')),
      findsOneWidget,
    );
    await tester.tap(find.byKey(const Key('dashboard-tab-history')));
    await tester.pumpAndSettle();

    expect(attendance.generalHistoryCalls, 2);
    expect(find.byKey(const Key('dashboard-student-history')), findsOneWidget);
  });

  testWidgets('navigasi siswa dapat dijalankan melalui aksi aksesibilitas', (
    tester,
  ) async {
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');
    await tester.pumpWidget(dashboardHarness(controller, tenant));
    await tester.pumpAndSettle();
    final semantics = tester.ensureSemantics();

    final node = tester.getSemantics(
      find.byKey(const Key('dashboard-nav-student')),
    );
    expect(node.getSemanticsData().hasAction(SemanticsAction.tap), isTrue);
    tester.semantics.tap(find.semantics.byLabel('Absensi Siswa').last);
    await tester.pump();

    expect(
      find.byKey(const Key('dashboard-student-attendance')),
      findsOneWidget,
    );
    semantics.dispose();
  });

  testWidgets('reduce motion membuat tab dan indikator menu instan', (
    tester,
  ) async {
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');
    await tester.pumpWidget(dashboardHarness(controller, tenant));
    await tester.pumpAndSettle();

    final tabAnimation = tester.widget<AnimatedContainer>(
      find.descendant(
        of: find.byKey(const Key('dashboard-tab-attendance')),
        matching: find.byType(AnimatedContainer),
      ),
    );
    final navAnimation = tester.widget<AnimatedContainer>(
      find.descendant(
        of: find.byKey(const Key('dashboard-nav-employee')),
        matching: find.byType(AnimatedContainer),
      ),
    );
    expect(tabAnimation.duration, Duration.zero);
    expect(navAnimation.duration, Duration.zero);
    expect(
      find.descendant(
        of: find.byKey(const Key('dashboard-nav-employee')),
        matching: find.byType(AnimatedSize),
      ),
      findsNothing,
    );

    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pump();
    expect(
      find.byKey(const Key('dashboard-student-attendance')),
      findsOneWidget,
    );
  });

  testWidgets('akun menampilkan data database sebagai form dan info baca', (
    tester,
  ) async {
    final profileRepository = FakeProfileRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant(primaryColorValue: 0xFFB42318)
      ..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(
      dashboardHarness(controller, tenant, profile: profileRepository),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pumpAndSettle();

    expect(profileRepository.calls, 2);
    expect(find.text('Pegawai dari Database'), findsWidgets);
    expect(find.text('@pegawai_database'), findsWidgets);
    expect(find.text('1987 0615 2010 01 2 005'), findsOneWidget);
    expect(find.text('Guru'), findsOneWidget);
    expect(find.text('Informasi pribadi'), findsOneWidget);
    expect(find.text('Informasi kepegawaian'), findsOneWidget);
    expect(find.text('Perempuan'), findsOneWidget);
    expect(
      tester
          .widget<TextFormField>(
            find.byKey(const Key('account-profile-name-input')),
          )
          .controller!
          .text,
      'Pegawai dari Database',
    );
    expect(
      find.textContaining('Pembaruan email dan nomor HP belum tersedia'),
      findsOneWidget,
    );
    expect(find.text('siti.rahmawati@sekolah.sch.id'), findsNothing);
    expect(find.byKey(const Key('account-edit-help')), findsNothing);
  });

  testWidgets('akun membedakan loading, error, dan retry profil', (
    tester,
  ) async {
    final profileRepository = FakeProfileRepository()..gate = Completer<void>();
    final controller = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(controller, testTenant(), profile: profileRepository),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pump();

    expect(find.byKey(const Key('account-profile-loading')), findsOneWidget);
    profileRepository.error = const ApiException(
      kind: ApiErrorKind.offline,
      safeMessage: 'Tidak dapat terhubung ke server.',
    );
    profileRepository.gate!.complete();
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('account-profile-error')), findsOneWidget);
    expect(find.text('Tidak dapat terhubung ke server.'), findsOneWidget);

    profileRepository
      ..gate = null
      ..error = null;
    await tester.tap(find.byKey(const Key('account-profile-retry')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('account-profile-error')), findsNothing);
    expect(find.byKey(const Key('account-nip')), findsOneWidget);
  });

  testWidgets('retry profil yang berhasil menerapkan capability laporan baru', (
    tester,
  ) async {
    final profiles =
        FakeProfileRepository(profile: testMobileProfile(canViewReports: true))
          ..error = const ApiException(
            kind: ApiErrorKind.offline,
            safeMessage: 'Tidak dapat terhubung ke server.',
          );
    await tester.pumpWidget(
      dashboardHarness(
        FakeSessionController(fakeSession: testSession()),
        testTenant(),
        profile: profiles,
      ),
    );
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('dashboard-nav-reports')), findsNothing);

    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('account-profile-error')), findsOneWidget);

    profiles.error = null;
    await tester.tap(find.byKey(const Key('account-profile-retry')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('account-profile-error')), findsNothing);
    expect(find.byKey(const Key('dashboard-nav-reports')), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Bantuan kata sandi menjelaskan keterbatasan dan admin', (
    tester,
  ) async {
    await tester.pumpWidget(
      dashboardHarness(
        FakeSessionController(fakeSession: testSession()),
        testTenant(),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pumpAndSettle();

    expect(find.text('Ubah kata sandi'), findsNothing);
    final help = find.text('Bantuan kata sandi');
    await tester.ensureVisible(help);
    await tester.pumpAndSettle();
    expect(find.textContaining('hubungi admin sekolah'), findsWidgets);
    await tester.tap(help);
    await tester.pumpAndSettle();

    expect(
      find.text(
        'Perubahan kata sandi belum tersedia di aplikasi mobile. '
        'Hubungi admin sekolah untuk bantuan perubahan kata sandi.',
      ),
      findsOneWidget,
    );
    expect(find.text('Mengerti'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('akun memuat ulang profil saat resume', (tester) async {
    final profileRepository = FakeProfileRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(controller, testTenant(), profile: profileRepository),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pumpAndSettle();
    expect(profileRepository.calls, 2);
    await tester.enterText(
      find.byKey(const Key('account-profile-name-input')),
      'Draft Saat Resume',
    );

    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pumpAndSettle();

    expect(profileRepository.calls, 3);
    expect(
      tester
          .widget<TextFormField>(
            find.byKey(const Key('account-profile-name-input')),
          )
          .controller!
          .text,
      'Draft Saat Resume',
    );
  });

  testWidgets(
    'gagal refresh mempertahankan profil terakhir dengan peringatan',
    (tester) async {
      final profileRepository = FakeProfileRepository();
      final controller = FakeSessionController(fakeSession: testSession());
      await tester.pumpWidget(
        dashboardHarness(controller, testTenant(), profile: profileRepository),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const Key('dashboard-nav-account')));
      await tester.pumpAndSettle();

      profileRepository.error = const ApiException(
        kind: ApiErrorKind.offline,
        safeMessage: 'Tidak dapat terhubung ke server.',
      );
      await tester.tap(find.byKey(const Key('account-profile-refresh')));
      await tester.pumpAndSettle();

      expect(
        find.byKey(const Key('account-profile-refresh-warning')),
        findsOneWidget,
      );
      expect(
        tester
            .widget<TextFormField>(
              find.byKey(const Key('account-profile-name-input')),
            )
            .controller!
            .text,
        'Pegawai dari Database',
      );
    },
  );

  testWidgets('draft nama tetap tersimpan saat refresh profil gagal', (
    tester,
  ) async {
    final profileRepository = FakeProfileRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(controller, testTenant(), profile: profileRepository),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byKey(const Key('account-profile-name-input')),
      'Draft Saat Gagal Refresh',
    );

    profileRepository.error = const ApiException(
      kind: ApiErrorKind.offline,
      safeMessage: 'Koneksi terputus.',
    );
    await tester.tap(find.byKey(const Key('account-profile-refresh')));
    await tester.pumpAndSettle();

    expect(
      tester
          .widget<TextFormField>(
            find.byKey(const Key('account-profile-name-input')),
          )
          .controller!
          .text,
      'Draft Saat Gagal Refresh',
    );
    profileRepository.error = null;
    await _tapSaveProfile(tester);
    expect(profileRepository.lastUpdate?.name, 'Draft Saat Gagal Refresh');
    expect(find.text('Perubahan berhasil disimpan.'), findsOneWidget);
  });

  testWidgets('nama kosong tetap dapat diisi dan field baca null jujur', (
    tester,
  ) async {
    final controller = FakeSessionController(fakeSession: testSession());
    final profileRepository = FakeProfileRepository(
      profile: testMobileProfile(name: null, nip: null, position: null),
    );
    await tester.pumpWidget(
      dashboardHarness(controller, testTenant(), profile: profileRepository),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pumpAndSettle();

    expect(
      tester
          .widget<TextFormField>(
            find.byKey(const Key('account-profile-name-input')),
          )
          .controller!
          .text,
      isEmpty,
    );
    expect(find.text('Nama lengkap wajib diisi.'), findsOneWidget);
    expect(find.text('Belum diisi'), findsNWidgets(2));
    await tester.enterText(
      find.byKey(const Key('account-profile-name-input')),
      '   ',
    );
    await tester.pump();
    expect(find.text('Nama lengkap wajib diisi.'), findsOneWidget);
    expect(
      tester
          .widget<FilledButton>(find.byKey(const Key('account-save-profile')))
          .onPressed,
      isNull,
    );
    expect(
      tester.widget<Text>(find.byKey(const Key('account-nip'))).data,
      'Belum diisi',
    );
    expect(
      tester.widget<Text>(find.byKey(const Key('account-position'))).data,
      'Belum diisi',
    );
  });

  testWidgets('nama dan gender disimpan eksplisit lalu menjadi baseline baru', (
    tester,
  ) async {
    final profileRepository = FakeProfileRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(controller, testTenant(), profile: profileRepository),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pumpAndSettle();

    final saveFinder = find.byKey(const Key('account-save-profile'));
    expect(tester.widget<FilledButton>(saveFinder).onPressed, isNull);

    await tester.enterText(
      find.byKey(const Key('account-profile-name-input')),
      '  Pegawai Baru  ',
    );
    final genderField = tester.widget<DropdownButtonFormField<String>>(
      find.descendant(
        of: find.byKey(const Key('account-gender-input')),
        matching: find.byType(DropdownButtonFormField<String>),
      ),
    );
    genderField.onChanged!('laki_laki');
    await tester.pump();

    expect(tester.widget<FilledButton>(saveFinder).onPressed, isNotNull);
    await _tapSaveProfile(tester);

    expect(profileRepository.updateCalls, 1);
    expect(profileRepository.lastUpdate?.name, 'Pegawai Baru');
    expect(profileRepository.lastUpdate?.gender, 'laki_laki');
    expect(find.text('Perubahan berhasil disimpan.'), findsOneWidget);
    expect(find.text('Pegawai Baru'), findsWidgets);
    expect(
      tester
          .widget<TextFormField>(
            find.byKey(const Key('account-profile-name-input')),
          )
          .controller!
          .text,
      'Pegawai Baru',
    );
    expect(tester.widget<FilledButton>(saveFinder).onPressed, isNull);

    await tester.tap(find.byKey(const Key('dashboard-nav-employee')));
    await tester.pumpAndSettle();
    expect(find.textContaining(', Pegawai'), findsOneWidget);
  });

  testWidgets('gender saja dikirim tanpa field nama yang tidak berubah', (
    tester,
  ) async {
    final profileRepository = FakeProfileRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(controller, testTenant(), profile: profileRepository),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pumpAndSettle();

    tester
        .widget<DropdownButtonFormField<String>>(
          find.descendant(
            of: find.byKey(const Key('account-gender-input')),
            matching: find.byType(DropdownButtonFormField<String>),
          ),
        )
        .onChanged!('laki_laki');
    await tester.pump();
    await _tapSaveProfile(tester);

    expect(profileRepository.lastUpdate?.toJson(), {'gender': 'laki_laki'});
  });

  testWidgets(
    'gagal simpan mempertahankan draft dan tidak mengganti baseline',
    (tester) async {
      final profileRepository = FakeProfileRepository()
        ..updateError = const ApiException(
          kind: ApiErrorKind.offline,
          safeMessage: 'Tidak dapat terhubung ke server.',
        );
      final controller = FakeSessionController(fakeSession: testSession());
      await tester.pumpWidget(
        dashboardHarness(controller, testTenant(), profile: profileRepository),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const Key('dashboard-nav-account')));
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const Key('account-profile-name-input')),
        'Draft Tetap',
      );
      await _tapSaveProfile(tester);

      expect(
        find.byKey(const Key('account-profile-save-error')),
        findsOneWidget,
      );
      expect(
        find.textContaining('Isian Anda tetap tersimpan.'),
        findsOneWidget,
      );
      expect(
        tester
            .widget<TextFormField>(
              find.byKey(const Key('account-profile-name-input')),
            )
            .controller!
            .text,
        'Draft Tetap',
      );
      expect(find.text('Pegawai dari Database'), findsWidgets);
      expect(
        tester
            .widget<FilledButton>(find.byKey(const Key('account-save-profile')))
            .onPressed,
        isNotNull,
      );
    },
  );

  testWidgets('request simpan kedua dicegah selama loading', (tester) async {
    final profileRepository = FakeProfileRepository()
      ..updateGate = Completer<void>();
    final controller = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(controller, testTenant(), profile: profileRepository),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pumpAndSettle();

    await tester.enterText(
      find.byKey(const Key('account-profile-name-input')),
      'Nama Disimpan',
    );
    await tester.ensureVisible(find.byKey(const Key('account-save-profile')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('account-save-profile')));
    await tester.pump();

    expect(profileRepository.updateCalls, 1);
    expect(
      tester
          .widget<FilledButton>(find.byKey(const Key('account-save-profile')))
          .onPressed,
      isNull,
    );
    expect(find.text('Menyimpan perubahan...'), findsOneWidget);

    profileRepository.updateGate!.complete();
    await tester.pumpAndSettle();
    expect(profileRepository.updateCalls, 1);
    expect(find.text('Perubahan berhasil disimpan.'), findsOneWidget);
  });

  testWidgets('respons simpan terlambat diabaikan setelah sesi berakhir', (
    tester,
  ) async {
    final profileRepository = FakeProfileRepository()
      ..updateGate = Completer<void>();
    final controller = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(controller, testTenant(), profile: profileRepository),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byKey(const Key('account-profile-name-input')),
      'Tidak Boleh Muncul',
    );
    await tester.ensureVisible(find.byKey(const Key('account-save-profile')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('account-save-profile')));
    await tester.pump();

    controller.fakeSession = null;
    controller.notifyListeners();
    await tester.pump();
    profileRepository.updateGate!.complete();
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('dashboard-screen')), findsNothing);
    expect(find.text('Tidak Boleh Muncul'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('draft akun bertahan saat pindah tab dan refresh', (
    tester,
  ) async {
    final profileRepository = FakeProfileRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(controller, testTenant(), profile: profileRepository),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byKey(const Key('account-profile-name-input')),
      'Draft Belum Disimpan',
    );

    await tester.tap(find.byKey(const Key('dashboard-nav-employee')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pumpAndSettle();
    expect(
      tester
          .widget<TextFormField>(
            find.byKey(const Key('account-profile-name-input')),
          )
          .controller!
          .text,
      'Draft Belum Disimpan',
    );

    profileRepository.profile = testMobileProfile(
      name: 'Nama Server Baru',
      gender: 'laki_laki',
    );
    await tester.tap(find.byKey(const Key('account-profile-refresh')));
    await tester.pumpAndSettle();

    expect(find.text('Nama Server Baru'), findsWidgets);
    expect(
      tester
          .widget<DropdownButtonFormField<String>>(
            find.descendant(
              of: find.byKey(const Key('account-gender-input')),
              matching: find.byType(DropdownButtonFormField<String>),
            ),
          )
          .initialValue,
      'laki_laki',
    );
    expect(
      tester
          .widget<TextFormField>(
            find.byKey(const Key('account-profile-name-input')),
          )
          .controller!
          .text,
      'Draft Belum Disimpan',
    );
    await _tapSaveProfile(tester);
    expect(profileRepository.lastUpdate?.toJson(), {
      'name': 'Draft Belum Disimpan',
    });
  });

  testWidgets('refresh hanya mempertahankan field yang sedang diedit', (
    tester,
  ) async {
    final profileRepository = FakeProfileRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(controller, testTenant(), profile: profileRepository),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pumpAndSettle();

    tester
        .widget<DropdownButtonFormField<String>>(
          find.descendant(
            of: find.byKey(const Key('account-gender-input')),
            matching: find.byType(DropdownButtonFormField<String>),
          ),
        )
        .onChanged!('laki_laki');
    await tester.pump();

    profileRepository.profile = testMobileProfile(
      name: 'Nama Server Terbaru',
      gender: 'perempuan',
    );
    await tester.tap(find.byKey(const Key('account-profile-refresh')));
    await tester.pumpAndSettle();

    expect(
      tester
          .widget<TextFormField>(
            find.byKey(const Key('account-profile-name-input')),
          )
          .controller!
          .text,
      'Nama Server Terbaru',
    );
    final genderField = tester.widget<DropdownButtonFormField<String>>(
      find.descendant(
        of: find.byKey(const Key('account-gender-input')),
        matching: find.byType(DropdownButtonFormField<String>),
      ),
    );
    expect(genderField.initialValue, 'laki_laki');

    await _tapSaveProfile(tester);
    expect(profileRepository.lastUpdate?.toJson(), {'gender': 'laki_laki'});
  });

  testWidgets('fade Akun berjalan sekali dan mengikuti reduce motion', (
    tester,
  ) async {
    final profileRepository = FakeProfileRepository()..gate = Completer<void>();
    final controller = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(
        controller,
        testTenant(),
        profile: profileRepository,
        disableAnimations: false,
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pump();
    final entrance = find.byKey(const Key('account-entrance-fade'));
    expect(profileRepository.calls, 1);
    expect(tester.widget<FadeTransition>(entrance).opacity.value, 0);

    await tester.pump(const Duration(milliseconds: 125));
    expect(
      tester.widget<FadeTransition>(entrance).opacity.value,
      inExclusiveRange(0, 1),
    );
    await tester.pump(const Duration(milliseconds: 130));
    expect(tester.widget<FadeTransition>(entrance).opacity.value, 1);
    profileRepository.gate!.complete();
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const Key('dashboard-nav-employee')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pump();
    expect(tester.widget<FadeTransition>(entrance).opacity.value, 1);
  });

  testWidgets('reduce motion menampilkan konten Akun tanpa fade', (
    tester,
  ) async {
    final controller = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(dashboardHarness(controller, testTenant()));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pump();

    expect(
      tester
          .widget<FadeTransition>(
            find.byKey(const Key('account-entrance-fade')),
          )
          .opacity
          .value,
      1,
    );
  });

  testWidgets(
    'navigasi aman pada layar sempit, teks besar, dan safe area bawah',
    (tester) async {
      await tester.binding.setSurfaceSize(const Size(320, 900));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      final controller = FakeSessionController(fakeSession: testSession());
      final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');

      await tester.pumpWidget(
        dashboardHarness(
          controller,
          tenant,
          textScale: 2,
          disableAnimations: false,
          padding: const EdgeInsets.only(bottom: 24),
        ),
      );
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);

      final items = find.byKey(const Key('dashboard-bottom-navigation-items'));
      expect(tester.getRect(items).bottom, closeTo(868, 0.01));
      expect(
        tester
            .getRect(find.byKey(const Key('dashboard-bottom-navigation')))
            .bottom,
        closeTo(900, 0.01),
      );

      for (final key in const [
        Key('dashboard-nav-employee'),
        Key('dashboard-nav-student'),
        Key('dashboard-nav-account'),
      ]) {
        final size = tester.getSize(find.byKey(key));
        expect(size.width, greaterThanOrEqualTo(48));
        expect(size.height, greaterThanOrEqualTo(48));
      }

      for (final destination in const [
        'dashboard-nav-student',
        'dashboard-nav-account',
        'dashboard-nav-employee',
      ]) {
        await tester.tap(find.byKey(Key(destination)));
        await tester.pump(const Duration(milliseconds: 150));
        expect(tester.takeException(), isNull);
        await tester.pump(const Duration(milliseconds: 200));
        expect(tester.takeException(), isNull);
      }
    },
  );

  testWidgets('layout navigasi tetap utuh pada 390 px dan layar lebar', (
    tester,
  ) async {
    final scenarios = <({Size size, double textScale})>[
      (size: const Size(390, 900), textScale: 1),
      (size: const Size(390, 900), textScale: 2),
      (size: const Size(800, 900), textScale: 1),
    ];

    for (final scenario in scenarios) {
      await tester.binding.setSurfaceSize(scenario.size);
      final controller = FakeSessionController(fakeSession: testSession());
      final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');
      await tester.pumpWidget(
        dashboardHarness(controller, tenant, textScale: scenario.textScale),
      );
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      expect(
        tester
            .getRect(find.byKey(const Key('dashboard-bottom-navigation')))
            .width,
        scenario.size.width,
      );
    }

    addTearDown(() => tester.binding.setSurfaceSize(null));
  });

  testWidgets('layout 320 px dan teks 1.5 tidak overflow di semua tujuan', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(320, 640));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant(
      appName: 'Selanga Mobile Sekolah Negeri',
      primaryColorValue: 0xFFB42318,
    )..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(
      dashboardHarness(controller, tenant, textScale: 1.5),
    );
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);

    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);

    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
    expect(
      tester.getRect(find.byKey(const Key('logout-button'))).bottom,
      greaterThan(0),
    );
  });

  testWidgets('tombol absensi pegawai memakai capability dan server status', (
    tester,
  ) async {
    final attendance = FakeAttendanceRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant(primaryColorValue: 0xFFB42318)
      ..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(
      dashboardHarness(controller, tenant, attendance: attendance),
    );
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('employee-clock')), findsOneWidget);
    expect(find.byKey(const Key('employee-punch')), findsOneWidget);
    await tester.tap(find.byKey(const Key('employee-punch')));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(attendance.todayCalls, greaterThanOrEqualTo(2));
    expect(tester.takeException(), isNull);
    expect(find.text('08:05'), findsWidgets);
  });

  testWidgets(
    'jendela pulang memanggil POST pulang walau absen masuk belum tercatat',
    (tester) async {
      final attendance = FakeAttendanceRepository(
        employeeToday: testEmployeeToday(
          serverTimeDisplay: '13:31',
          checkInCapability: const AttendanceCapability(
            allowed: false,
            reasonCode: 'check_in_window_closed',
            reason: 'Absensi masuk sudah berakhir.',
          ),
          checkOutCapability: const AttendanceCapability(
            allowed: true,
            reasonCode: 'ready',
            reason: 'Absensi pulang dapat dicatat sekarang.',
          ),
        ),
      );
      final controller = FakeSessionController(fakeSession: testSession());
      final tenant = testTenant(primaryColorValue: 0xFFB42318)
        ..hydrate(schoolName: 'Sekolah Selanga');

      await tester.pumpWidget(
        dashboardHarness(controller, tenant, attendance: attendance),
      );
      await tester.pumpAndSettle();

      expect(find.text('Belum absen masuk.'), findsOneWidget);
      expect(find.text('Absen Pulang'), findsWidgets);
      await tester.tap(find.byKey(const Key('employee-punch')));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 500));

      expect(attendance.checkInCalls, 0);
      expect(attendance.checkOutCalls, 1);
      expect(
        find.text('Absen pulang tercatat, absen masuk belum tercatat'),
        findsWidgets,
      );
      expect(find.text('Absensi Lengkap'), findsNothing);
      expect(find.byKey(const Key('employee-check-out-only')), findsOneWidget);
      expect(find.text('16:00'), findsWidgets);
      expect(_primaryButton(tester, 'employee-punch').onPressed, isNull);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('jam utama memakai waktu sekolah dari server, bukan UTC', (
    tester,
  ) async {
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant(primaryColorValue: 0xFFB42318)
      ..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(dashboardHarness(controller, tenant));
    await tester.pumpAndSettle();

    final clock = tester.widget<Text>(find.byKey(const Key('employee-clock')));
    expect(clock.data, startsWith('08:'));
    expect(clock.data, isNot(startsWith('01:')));
  });

  testWidgets(
    'capability pegawai dimuat ulang tepat saat jendela masuk dibuka',
    (tester) async {
      final attendance = FakeAttendanceRepository(
        employeeToday: testEmployeeToday(
          serverTimeDisplay: '06:59',
          checkInCapability: const AttendanceCapability(
            allowed: false,
            reasonCode: 'check_in_window_closed',
            reason: 'Absensi masuk hanya dapat dilakukan pukul 07:00–09:00.',
          ),
        ),
      );
      final controller = FakeSessionController(fakeSession: testSession());
      final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');

      await tester.pumpWidget(
        dashboardHarness(controller, tenant, attendance: attendance),
      );
      await tester.pumpAndSettle();
      expect(_primaryButton(tester, 'employee-punch').onPressed, isNull);

      attendance.employeeToday = testEmployeeToday(serverTimeDisplay: '07:00');
      await tester.pump(const Duration(seconds: 62));
      await tester.pumpAndSettle();

      expect(attendance.todayCalls, greaterThanOrEqualTo(2));
      expect(_primaryButton(tester, 'employee-punch').onPressed, isNotNull);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('capability pegawai dinonaktifkan setelah menit batas akhir', (
    tester,
  ) async {
    final attendance = FakeAttendanceRepository(
      employeeToday: testEmployeeToday(serverTimeDisplay: '08:59'),
    );
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(
      dashboardHarness(controller, tenant, attendance: attendance),
    );
    await tester.pumpAndSettle();
    expect(_primaryButton(tester, 'employee-punch').onPressed, isNotNull);

    attendance.employeeToday = testEmployeeToday(serverTimeDisplay: '09:00');
    await tester.pump(const Duration(seconds: 61));
    expect(attendance.todayCalls, 1);

    attendance.employeeToday = testEmployeeToday(
      serverTimeDisplay: '09:01',
      checkInCapability: const AttendanceCapability(
        allowed: false,
        reasonCode: 'check_in_window_closed',
        reason: 'Absensi masuk hanya dapat dilakukan pukul 07:00–09:00.',
      ),
    );
    await tester.pump(const Duration(seconds: 61));
    await tester.pumpAndSettle();

    expect(attendance.todayCalls, greaterThanOrEqualTo(2));
    expect(_primaryButton(tester, 'employee-punch').onPressed, isNull);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'check-out dibuka tepat setelah 13:30:59 dan tetap aktif pada 23:30:59',
    (tester) async {
      final attendance = FakeAttendanceRepository(
        employeeToday: testEmployeeToday(
          serverTimeDisplay: '13:30',
          serverTime: DateTime.utc(2026, 11, 21, 6, 30, 59),
          workSchedule: const AttendanceWorkSchedule(
            workTimeId: 4,
            workDayName: 'Sabtu',
            startCheckIn: '08:00',
            endCheckIn: '13:30',
            startCheckOut: '13:31',
            endCheckOut: '23:30',
            scheduledStartTime: '08:00',
            lateToleranceMinutes: 15,
          ),
          checkInCapability: const AttendanceCapability(
            allowed: true,
            reasonCode: 'ready',
            reason: 'Absensi masuk dapat dicatat sekarang.',
          ),
          checkOutCapability: const AttendanceCapability(
            allowed: false,
            reasonCode: 'check_out_not_open',
            reason: 'Absensi pulang belum dibuka.',
          ),
        ),
      );
      final controller = FakeSessionController(fakeSession: testSession());

      await tester.pumpWidget(
        dashboardHarness(controller, testTenant(), attendance: attendance),
      );
      await tester.pumpAndSettle();
      expect(find.text('Absen Masuk'), findsOneWidget);

      attendance.employeeToday = testEmployeeToday(
        serverTimeDisplay: '13:31',
        serverTime: DateTime.utc(2026, 11, 21, 6, 31),
        workSchedule: const AttendanceWorkSchedule(
          workTimeId: 4,
          workDayName: 'Sabtu',
          startCheckIn: '08:00',
          endCheckIn: '13:30',
          startCheckOut: '13:31',
          endCheckOut: '23:30',
          scheduledStartTime: '08:00',
          lateToleranceMinutes: 15,
        ),
        checkInCapability: const AttendanceCapability(
          allowed: false,
          reasonCode: 'check_in_window_closed',
          reason: 'Absensi masuk sudah berakhir.',
        ),
        checkOutCapability: const AttendanceCapability(
          allowed: true,
          reasonCode: 'ready',
          reason: 'Absensi pulang dapat dicatat sekarang.',
        ),
      );
      await tester.pump(const Duration(seconds: 1));
      await tester.pumpAndSettle();

      expect(attendance.todayCalls, greaterThanOrEqualTo(2));
      expect(find.text('Absen Pulang'), findsWidgets);
      expect(find.text('Belum absen masuk.'), findsOneWidget);

      attendance.employeeToday = testEmployeeToday(
        serverTimeDisplay: '23:30',
        serverTime: DateTime.utc(2026, 11, 21, 16, 30, 59),
        workSchedule: const AttendanceWorkSchedule(
          workTimeId: 4,
          workDayName: 'Sabtu',
          startCheckIn: '08:00',
          endCheckIn: '13:30',
          startCheckOut: '13:31',
          endCheckOut: '23:30',
          scheduledStartTime: '08:00',
          lateToleranceMinutes: 15,
        ),
        checkInCapability: const AttendanceCapability(
          allowed: false,
          reasonCode: 'check_in_window_closed',
          reason: 'Absensi masuk sudah berakhir.',
        ),
        checkOutCapability: const AttendanceCapability(
          allowed: true,
          reasonCode: 'ready',
          reason: 'Absensi pulang dapat dicatat sekarang.',
        ),
      );
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pumpAndSettle();
      expect(_primaryButton(tester, 'employee-punch').onPressed, isNotNull);

      attendance.employeeToday = testEmployeeToday(
        serverTimeDisplay: '23:31',
        serverTime: DateTime.utc(2026, 11, 21, 16, 31),
        workSchedule: const AttendanceWorkSchedule(
          workTimeId: 4,
          workDayName: 'Sabtu',
          startCheckIn: '08:00',
          endCheckIn: '13:30',
          startCheckOut: '13:31',
          endCheckOut: '23:30',
          scheduledStartTime: '08:00',
          lateToleranceMinutes: 15,
        ),
        checkInCapability: const AttendanceCapability(
          allowed: false,
          reasonCode: 'check_in_window_closed',
          reason: 'Absensi masuk sudah berakhir.',
        ),
        checkOutCapability: const AttendanceCapability(
          allowed: false,
          reasonCode: 'check_out_window_closed',
          reason: 'Absensi pulang sudah berakhir.',
        ),
      );
      await tester.pump(const Duration(seconds: 1));
      await tester.pumpAndSettle();

      expect(_primaryButton(tester, 'employee-punch').onPressed, isNull);
      expect(find.text('Tidak ada aksi aktif'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'refresh yang gagal sebelum tengah malam tidak membuang timer hari baru',
    (tester) async {
      final attendance = FakeAttendanceRepository(
        employeeToday: testEmployeeToday(
          serverTimeDisplay: '23:58',
          workSchedule: const AttendanceWorkSchedule(
            workTimeId: 4,
            workDayName: 'Sabtu',
            startCheckIn: '23:59',
            scheduledStartTime: '23:00',
          ),
        ),
      );
      final controller = FakeSessionController(fakeSession: testSession());
      await tester.pumpWidget(
        dashboardHarness(controller, testTenant(), attendance: attendance),
      );
      await tester.pumpAndSettle();
      expect(find.text('Jadwal hari ini • Mulai kerja 23.00'), findsOneWidget);

      attendance.error = const ApiException(
        kind: ApiErrorKind.offline,
        safeMessage: 'Tidak dapat terhubung ke server.',
      );
      await tester.pump(const Duration(minutes: 1));
      await tester.pump();
      expect(attendance.todayCalls, greaterThanOrEqualTo(2));

      attendance
        ..error = null
        ..employeeToday = testEmployeeToday(
          serverTimeDisplay: '00:00',
          date: '2026-11-22',
          weekday: 'Minggu',
          workSchedule: const AttendanceWorkSchedule(
            workTimeId: 5,
            workDayName: 'Minggu',
            scheduledStartTime: '10:00',
          ),
        );
      await tester.pump(const Duration(minutes: 1, seconds: 2));
      await tester.pumpAndSettle();

      expect(attendance.todayCalls, greaterThanOrEqualTo(3));
      expect(find.text('Jadwal hari ini • Mulai kerja 10.00'), findsOneWidget);
      expect(find.text('Jadwal hari ini • Mulai kerja 23.00'), findsNothing);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('simpan siswa tidak menandai siswa tanpa pilihan sebagai hadir', (
    tester,
  ) async {
    final attendance = FakeAttendanceRepository(
      studentRoster: testStudentRoster(seeded: false),
    );
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(
      dashboardHarness(controller, tenant, attendance: attendance),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('student-save')), findsOneWidget);
    await tester.ensureVisible(find.byKey(const Key('student-82-hadir')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('student-82-hadir')));
    await tester.pump();
    await tester.ensureVisible(find.byKey(const Key('student-save')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('student-save')));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(attendance.saveCalls, 1);
    expect(attendance.lastEntries, hasLength(1));
    expect(attendance.lastEntries.single.studentId, 82);
    expect(attendance.lastEntries.single.status, 'HADIR');
    expect(tester.takeException(), isNull);
  }, skip: true);

  testWidgets('catatan siswa existing dipertahankan saat batch dikirim ulang', (
    tester,
  ) async {
    final attendance = FakeAttendanceRepository(
      studentRoster: testStudentRoster(savedNote: 'Surat dokter terlampir'),
    );
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(
      dashboardHarness(controller, tenant, attendance: attendance),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.byKey(const Key('student-82-hadir')));
    await tester.tap(find.byKey(const Key('student-82-hadir')));
    await tester.pump();
    await tester.ensureVisible(find.byKey(const Key('student-save')));
    await tester.tap(find.byKey(const Key('student-save')));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    final existing = attendance.lastEntries.firstWhere(
      (entry) => entry.studentId == 81,
    );
    expect(existing.note, 'Surat dokter terlampir');
  }, skip: true);

  testWidgets('filter kelas dan jadwal terkunci selama penyimpanan', (
    tester,
  ) async {
    final attendance = _DelayedSaveAttendanceRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(
      dashboardHarness(controller, tenant, attendance: attendance),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.byKey(const Key('student-82-hadir')));
    await tester.tap(find.byKey(const Key('student-82-hadir')));
    await tester.pump();
    await tester.ensureVisible(find.byKey(const Key('student-save')));
    await tester.tap(find.byKey(const Key('student-save')));
    await tester.pump();

    expect(_dropdownOnChanged<int>(tester, 'student-class-filter'), isNull);
    expect(_dropdownOnChanged<int>(tester, 'student-schedule-filter'), isNull);

    attendance.saveGate.complete(
      StudentSaveResult(
        created: 1,
        unchanged: 1,
        entryCount: 2,
        date: attendance.lastDate!,
        schedule: attendance.studentRoster.schedule,
      ),
    );
    await tester.pumpAndSettle();

    expect(_dropdownOnChanged<int>(tester, 'student-class-filter'), isNotNull);
    expect(
      _dropdownOnChanged<int>(tester, 'student-schedule-filter'),
      isNotNull,
    );
    expect(tester.takeException(), isNull);
  }, skip: true);

  testWidgets('respons roster lama tidak menimpa kelas yang dipilih terakhir', (
    tester,
  ) async {
    final attendance = _RacingAttendanceRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(
      dashboardHarness(controller, tenant, attendance: attendance),
    );
    await tester.pump();
    await tester.pump();
    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pump();
    await tester.pump();

    await tester.tap(find.byKey(const Key('student-class-filter')));
    await tester.pump(const Duration(milliseconds: 300));
    await tester.tap(find.text('XI IPA 2').last);
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('Siswa Kelas Dua'), findsOneWidget);

    attendance.firstRoster.complete(testStudentRoster());
    await tester.pump(const Duration(milliseconds: 300));

    expect(find.text('Siswa Kelas Dua'), findsOneWidget);
    expect(find.text('Rizky Pratama'), findsNothing);
    expect(tester.takeException(), isNull);
  }, skip: true);

  testWidgets('resume siswa memuat ulang tanggal dan jadwal hari baru', (
    tester,
  ) async {
    final attendance = FakeAttendanceRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(
      dashboardHarness(controller, tenant, attendance: attendance),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pumpAndSettle();
    expect(attendance.lastDate, '2026-11-21');

    attendance.studentClasses = _studentClassesFor(
      serverTime: DateTime.utc(2026, 11, 22, 1),
      date: '2026-11-22',
      weekday: 'Minggu',
      scheduleId: 14,
      subject: 'Fisika',
      startTime: '10:00',
      endTime: '11:30',
    );
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pumpAndSettle();

    expect(attendance.classesCalls, greaterThanOrEqualTo(2));
    expect(attendance.lastDate, '2026-11-22');
    expect(attendance.lastScheduleId, 14);
    expect(tester.takeException(), isNull);
  }, skip: true);

  testWidgets('resume pada konteks sama mempertahankan draft status siswa', (
    tester,
  ) async {
    final attendance = FakeAttendanceRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(
      dashboardHarness(controller, tenant, attendance: attendance),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.byKey(const Key('student-82-hadir')));
    await tester.tap(find.byKey(const Key('student-82-hadir')));
    await tester.pump();
    expect(
      tester
          .widget<ChoiceChip>(find.byKey(const Key('student-82-hadir')))
          .selected,
      isTrue,
    );

    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pumpAndSettle();

    expect(attendance.classesCalls, greaterThanOrEqualTo(2));
    expect(
      tester
          .widget<ChoiceChip>(find.byKey(const Key('student-82-hadir')))
          .selected,
      isTrue,
    );
    expect(attendance.lastDate, '2026-11-21');
    expect(attendance.lastScheduleId, 12);
    expect(tester.takeException(), isNull);
  }, skip: true);

  testWidgets('draft siswa bertahan saat reload gagal lalu Coba lagi', (
    tester,
  ) async {
    final attendance = _RetryRosterRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(
      dashboardHarness(controller, tenant, attendance: attendance),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.byKey(const Key('student-82-hadir')));
    await tester.tap(find.byKey(const Key('student-82-hadir')));
    await tester.pump();

    attendance.remainingFailures = 2;
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('student-roster-error')), findsOneWidget);

    await tester.tap(find.byKey(const Key('attendance-retry')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('student-roster-error')), findsOneWidget);

    await tester.tap(find.byKey(const Key('attendance-retry')));
    await tester.pumpAndSettle();

    expect(attendance.rosterCalls, greaterThanOrEqualTo(4));
    expect(
      tester
          .widget<ChoiceChip>(find.byKey(const Key('student-82-hadir')))
          .selected,
      isTrue,
    );
    expect(tester.takeException(), isNull);
  }, skip: true);

  for (final failSave in [false, true]) {
    testWidgets(
      failSave
          ? 'draft bertahan setelah simpan dan rekonsiliasi gagal berulang'
          : 'draft bertahan setelah resume berulang ketika roster gagal',
      (tester) async {
        final attendance = _RetryRosterRepository();
        final controller = FakeSessionController(fakeSession: testSession());
        await tester.pumpWidget(
          dashboardHarness(controller, testTenant(), attendance: attendance),
        );
        await tester.pumpAndSettle();
        await tester.tap(find.byKey(const Key('dashboard-nav-student')));
        await tester.pumpAndSettle();
        final chip = find.byKey(const Key('student-82-hadir'));
        await tester.ensureVisible(chip);
        await tester.tap(chip);
        await tester.pump();
        expect(tester.widget<ChoiceChip>(chip).selected, isTrue);

        attendance.remainingFailures = 2;
        if (failSave) {
          attendance.failSave = true;
          final save = find.byKey(const Key('student-save'));
          await tester.ensureVisible(save);
          await tester.tap(save);
          await tester.pumpAndSettle();
          expect(find.byKey(const Key('student-roster-error')), findsOneWidget);
          final retry = find.byKey(const Key('attendance-retry'));
          await tester.ensureVisible(retry);
          await tester.tap(retry);
          await tester.pumpAndSettle();
        } else {
          for (var i = 0; i < 2; i++) {
            tester.binding.handleAppLifecycleStateChanged(
              AppLifecycleState.paused,
            );
            tester.binding.handleAppLifecycleStateChanged(
              AppLifecycleState.resumed,
            );
            await tester.pumpAndSettle();
            expect(
              find.byKey(const Key('student-roster-error')),
              findsOneWidget,
            );
          }
        }
        expect(find.byKey(const Key('student-roster-error')), findsOneWidget);
        final retry = find.byKey(const Key('attendance-retry'));
        await tester.ensureVisible(retry);
        await tester.tap(retry);
        await tester.pumpAndSettle();
        expect(tester.widget<ChoiceChip>(chip).selected, isTrue);
        expect(tester.takeException(), isNull);
      },
      skip: true,
    );
  }

  testWidgets('timer tengah malam siswa memuat konteks hari berikutnya', (
    tester,
  ) async {
    final attendance = FakeAttendanceRepository(
      studentClasses: _studentClassesFor(
        serverTime: DateTime.utc(2026, 11, 21, 16, 58),
        date: '2026-11-21',
        weekday: 'Sabtu',
        scheduleId: 12,
        subject: 'Matematika',
        startTime: '08:00',
        endTime: '09:30',
      ),
    );
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(
      dashboardHarness(controller, tenant, attendance: attendance),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-student')));
    await tester.pumpAndSettle();

    attendance.studentClasses = _studentClassesFor(
      serverTime: DateTime.utc(2026, 11, 22, 1),
      date: '2026-11-22',
      weekday: 'Minggu',
      scheduleId: 14,
      subject: 'Fisika',
      startTime: '10:00',
      endTime: '11:30',
    );
    await tester.pump(const Duration(minutes: 2, seconds: 2));
    await tester.pumpAndSettle();

    expect(attendance.classesCalls, greaterThanOrEqualTo(2));
    expect(attendance.lastDate, '2026-11-22');
    expect(attendance.lastScheduleId, 14);
    expect(tester.takeException(), isNull);
  }, skip: true);

  testWidgets('tick jam tidak memicu fetch absensi berulang', (tester) async {
    final attendance = FakeAttendanceRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(
      dashboardHarness(controller, tenant, attendance: attendance),
    );
    await tester.pumpAndSettle();
    final callsAfterLoad = attendance.todayCalls;

    await tester.pump(const Duration(seconds: 31));
    await tester.pump();

    expect(attendance.todayCalls, callsAfterLoad);
    expect(tester.takeException(), isNull);
  });

  testWidgets('error akses absensi memiliki pesan dan aksi coba lagi', (
    tester,
  ) async {
    final attendance = FakeAttendanceRepository()
      ..error = const ApiException(
        kind: ApiErrorKind.forbidden,
        statusCode: 403,
        safeMessage: 'Anda tidak memiliki akses ke data ini.',
      );
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(
      dashboardHarness(controller, tenant, attendance: attendance),
    );
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('employee-attendance-error')), findsOneWidget);
    expect(find.text('Akses tidak tersedia'), findsOneWidget);
    attendance.error = null;
    await tester.tap(find.byKey(const Key('attendance-retry')).first);
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('employee-clock')), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('logout melalui konfirmasi membersihkan sesi dan kembali login', (
    tester,
  ) async {
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant(primaryColorValue: 0xFFB42318)
      ..hydrate(schoolName: 'Sekolah Selanga');

    await tester.pumpWidget(
      dashboardHarness(
        controller,
        tenant,
        navigatorKey: AppRouter.navigatorKey,
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.byKey(const Key('logout-button')));
    await tester.tap(find.byKey(const Key('logout-button')));
    await tester.pumpAndSettle();

    expect(find.text('Keluar dari aplikasi?'), findsOneWidget);
    await tester.tap(find.byKey(const Key('logout-confirm')));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));

    expect(controller.logoutCalls, 1);
    expect(controller.session, isNull);
    expect(find.byKey(const Key('login-username')), findsOneWidget);
  });

  testWidgets('kepala sekolah melihat empat menu dan laporan nyata', (
    tester,
  ) async {
    final reports = FakeReportsRepository();
    await tester.pumpWidget(
      dashboardHarness(
        FakeSessionController(fakeSession: testSession()),
        testTenant(),
        profile: FakeProfileRepository(
          profile: testMobileProfile(
            position: 'Kepala Sekolah',
            canViewReports: true,
          ),
        ),
        reports: reports,
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('dashboard-nav-reports')), findsOneWidget);
    expect(find.byKey(const Key('dashboard-nav-account')), findsOneWidget);
    await tester.tap(find.byKey(const Key('dashboard-nav-reports')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('reports-page')), findsOneWidget);
    expect(find.text('Sekolah Selanga'), findsOneWidget);
    expect(find.byKey(const Key('report-tab-summary')), findsOneWidget);
    expect(find.byKey(const Key('report-summary-students')), findsOneWidget);
    expect(find.byKey(const Key('report-summary-employees')), findsOneWidget);
    expect(find.byKey(const Key('report-summary-classes')), findsOneWidget);
    await tester.tap(find.byKey(const Key('report-tab-students')));
    await tester.pumpAndSettle();
    expect(
      find.text('Kehadiran harian dari absensi umum belum tersedia.'),
      findsOneWidget,
    );
    expect(find.byKey(const Key('report-student-hadir')), findsOneWidget);
    expect(reports.summaryCalls, 1);
    expect(tester.takeException(), isNull);
  });

  testWidgets('header laporan seimbang dan kartu berfokus pada sekolah', (
    tester,
  ) async {
    await tester.pumpWidget(
      dashboardHarness(
        FakeSessionController(fakeSession: testSession()),
        testTenant(),
        profile: FakeProfileRepository(
          profile: testMobileProfile(canViewReports: true),
        ),
        reports: FakeReportsRepository(),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-reports')));
    await tester.pumpAndSettle();

    final dashboardHeader = find.byKey(const Key('dashboard-header'));
    final reportHeader = find.byKey(const Key('report-header'));
    final title = find.byKey(const Key('dashboard-title'));
    expect(
      find.descendant(of: dashboardHeader, matching: find.text('Laporan')),
      findsOneWidget,
    );
    expect(
      find.descendant(of: reportHeader, matching: find.text('Laporan')),
      findsNothing,
    );
    expect(tester.widget<Text>(title).data, 'Laporan');
    expect(
      find.descendant(
        of: reportHeader,
        matching: find.byIcon(Icons.assessment_outlined),
      ),
      findsNothing,
    );

    final avatarFinder = find.byKey(const Key('dashboard-attendance-avatar'));
    final avatar = tester.widget<MobileAvatar>(avatarFinder);
    final greetingRect = tester.getRect(
      find.byKey(const Key('dashboard-attendance-greeting')),
    );
    final titleRect = tester.getRect(title);
    expect(avatar.size, 48);
    expect(
      tester.getCenter(avatarFinder).dy,
      closeTo((greetingRect.top + titleRect.bottom) / 2, 0.5),
    );

    expect(
      tester.widget<Text>(find.byKey(const Key('report-school-name'))).data,
      'Sekolah Selanga',
    );
    expect(find.text('Minggu, 22 November 2026'), findsOneWidget);
    expect(find.text('Tahun ajaran 2026/2027'), findsOneWidget);
    final updatedAt = tester.widget<Text>(
      find.byKey(const Key('report-updated-at')),
    );
    expect(
      updatedAt.textSpan!.toPlainText(),
      'Diperbarui 2026-11-22 08:00 Asia/Jakarta',
    );
    expect(tester.getRect(reportHeader).height, lessThan(170));
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'layout laporan aman pada layar sempit, teks panjang, font besar, dan safe area',
    (tester) async {
      const longSchoolName =
          'Sekolah Menengah Atas Negeri Satu Wilayah Pesisir Timur';
      const longUpdatedAt =
          '2026-11-22 08:00 Asia/Jakarta (waktu sekolah saat ini)';
      addTearDown(() => tester.binding.setSurfaceSize(null));

      for (final scenario
          in <({Size size, double textScale, EdgeInsets padding})>[
            (
              size: const Size(320, 480),
              textScale: 1.5,
              padding: const EdgeInsets.only(top: 24, bottom: 24),
            ),
            (
              size: const Size(320, 640),
              textScale: 1,
              padding: EdgeInsets.zero,
            ),
            (
              size: const Size(320, 640),
              textScale: 1.5,
              padding: EdgeInsets.zero,
            ),
            (
              size: const Size(390, 700),
              textScale: 1,
              padding: EdgeInsets.zero,
            ),
            (
              size: const Size(390, 700),
              textScale: 1.5,
              padding: EdgeInsets.zero,
            ),
            (
              size: const Size(600, 700),
              textScale: 1,
              padding: EdgeInsets.zero,
            ),
            (
              size: const Size(600, 700),
              textScale: 1.5,
              padding: EdgeInsets.zero,
            ),
          ]) {
        await tester.binding.setSurfaceSize(scenario.size);
        await tester.pumpWidget(
          dashboardHarness(
            FakeSessionController(fakeSession: testSession()),
            testTenant(),
            textScale: scenario.textScale,
            padding: scenario.padding,
            profile: FakeProfileRepository(
              profile: testMobileProfile(canViewReports: true),
            ),
            reports: FakeReportsRepository(
              summary: testReportSummary(
                schoolName: longSchoolName,
                updatedAtDisplay: longUpdatedAt,
                academicYear: null,
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();
        await tester.tap(find.byKey(const Key('dashboard-nav-reports')));
        await tester.pumpAndSettle();

        expect(find.text(longSchoolName), findsOneWidget);
        expect(
          tester
              .widget<Text>(find.byKey(const Key('report-updated-at')))
              .textSpan!
              .toPlainText(),
          'Diperbarui $longUpdatedAt',
        );
        final titleRect = tester.getRect(
          find.byKey(const Key('dashboard-title')),
        );
        final headerRect = tester.getRect(
          find.byKey(const Key('dashboard-header')),
        );
        expect(titleRect.top, greaterThanOrEqualTo(headerRect.top));
        expect(titleRect.bottom, lessThan(headerRect.bottom));
        await _openReportTab(
          tester,
          currentTab: 'summary',
          targetTab: 'report-tab-students',
        );
        await _scrollReportContentIntoView(
          tester,
          tab: 'students',
          targetKey: 'report-student-section',
        );
        expect(find.byKey(const Key('report-student-section')), findsOneWidget);
        expect(tester.takeException(), isNull);
        await _openReportTab(
          tester,
          currentTab: 'students',
          targetTab: 'report-tab-employees',
          scrollDelta: -180,
        );
        await _scrollReportContentIntoView(
          tester,
          tab: 'employees',
          targetKey: 'report-employee-section',
        );
        expect(
          find.byKey(const Key('report-employee-section')),
          findsOneWidget,
        );
        expect(tester.takeException(), isNull);
        await tester.pumpWidget(const SizedBox.shrink());
        await tester.pumpAndSettle();
      }
    },
  );

  testWidgets('pegawai biasa tetap tiga menu tanpa laporan', (tester) async {
    await tester.pumpWidget(
      dashboardHarness(
        FakeSessionController(fakeSession: testSession()),
        testTenant(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('dashboard-nav-reports')), findsNothing);
    expect(find.byKey(const Key('dashboard-nav-account')), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('kartu status membuka rincian siswa dengan pagination', (
    tester,
  ) async {
    final reports = FakeReportsRepository();
    await tester.pumpWidget(
      dashboardHarness(
        FakeSessionController(fakeSession: testSession()),
        testTenant(),
        profile: FakeProfileRepository(
          profile: testMobileProfile(canViewReports: true),
        ),
        reports: reports,
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-reports')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('report-tab-students')));
    await tester.pumpAndSettle();

    final hadir = find.byKey(const Key('report-student-hadir'));
    await tester.ensureVisible(hadir);
    await tester.pumpAndSettle();
    await tester.tap(hadir);
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('report-details-page')), findsOneWidget);
    expect(find.text('Siti Aminah'), findsOneWidget);
    expect(reports.studentDetailsCalls, 1);
    expect(reports.lastClassId, 3);
    expect(reports.lastScheduleId, 12);
    expect(reports.lastStatus, 'HADIR');
    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('report-student-section')), findsOneWidget);
    expect(find.byKey(const Key('report-student-hadir')), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('tab pegawai bertahan saat rincian dibuka lalu kembali', (
    tester,
  ) async {
    final reports = FakeReportsRepository();
    await tester.pumpWidget(
      dashboardHarness(
        FakeSessionController(fakeSession: testSession()),
        testTenant(),
        profile: FakeProfileRepository(
          profile: testMobileProfile(canViewReports: true),
        ),
        reports: reports,
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-reports')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('report-tab-employees')));
    await tester.pumpAndSettle();

    final late = find.byKey(const Key('report-employee-terlambat'));
    await tester.ensureVisible(late);
    await tester.pumpAndSettle();
    await tester.tap(late);
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('report-details-page')), findsOneWidget);
    expect(reports.lastStatus, 'TERLAMBAT');
    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('report-employee-section')), findsOneWidget);
    expect(find.byKey(const Key('report-employee-terlambat')), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('403 laporan mengeluarkan pengguna ke Absensi Pegawai', (
    tester,
  ) async {
    final reports = FakeReportsRepository()
      ..error = const ApiException(
        kind: ApiErrorKind.forbidden,
        statusCode: 403,
        safeMessage: 'Akses laporan dicabut.',
      );
    await tester.pumpWidget(
      dashboardHarness(
        FakeSessionController(fakeSession: testSession()),
        testTenant(),
        profile: FakeProfileRepository(
          profile: testMobileProfile(canViewReports: true),
        ),
        reports: reports,
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-reports')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('employee-clock')), findsOneWidget);
    expect(find.byKey(const Key('dashboard-nav-reports')), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('403 PDF menutup dialog dan memperbarui menu capability', (
    tester,
  ) async {
    final profiles = FakeProfileRepository(
      profile: testMobileProfile(canViewReports: true),
    );
    final reports = FakeReportsRepository();
    await tester.pumpWidget(
      dashboardHarness(
        FakeSessionController(fakeSession: testSession()),
        testTenant(),
        profile: profiles,
        reports: reports,
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-reports')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('report-tab-employees')));
    await tester.pumpAndSettle();

    profiles.profile = testMobileProfile(canViewReports: false);
    reports.employeeReportOptionsError = const ApiException(
      kind: ApiErrorKind.forbidden,
      statusCode: 403,
      safeMessage: 'Akses laporan dicabut.',
    );
    final recap = find.byKey(const Key('employee-report-recap-button'));
    await tester.ensureVisible(recap);
    await tester.pumpAndSettle();
    await tester.tap(recap);
    await tester.pumpAndSettle();

    expect(find.text('Cetak Rekap Absensi'), findsNothing);
    expect(find.byKey(const Key('reports-page')), findsNothing);
    expect(find.byKey(const Key('employee-clock')), findsOneWidget);
    expect(find.byKey(const Key('dashboard-nav-reports')), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('403 halaman rincian membersihkan data dan keluar dari Laporan', (
    tester,
  ) async {
    final reports = _ForbiddenSecondStudentDetailsRepository();
    await tester.pumpWidget(
      dashboardHarness(
        FakeSessionController(fakeSession: testSession()),
        testTenant(),
        profile: FakeProfileRepository(
          profile: testMobileProfile(canViewReports: true),
        ),
        reports: reports,
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-reports')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('report-tab-students')));
    await tester.pumpAndSettle();

    final hadir = find.byKey(const Key('report-student-hadir'));
    await tester.ensureVisible(hadir);
    await tester.pumpAndSettle();
    await tester.tap(hadir);
    await tester.pumpAndSettle();
    expect(find.text('Siswa 1'), findsOneWidget);

    await tester.drag(
      find.byKey(const Key('report-details-scroll')),
      const Offset(0, -4000),
    );
    await tester.pumpAndSettle();

    expect(reports.detailPageCalls, greaterThanOrEqualTo(2));
    expect(find.byKey(const Key('report-details-page')), findsNothing);
    expect(find.byKey(const Key('employee-clock')), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('pencabutan akses saat resume menutup halaman rincian', (
    tester,
  ) async {
    final profiles = FakeProfileRepository(
      profile: testMobileProfile(canViewReports: true),
    );
    await tester.pumpWidget(
      dashboardHarness(
        FakeSessionController(fakeSession: testSession()),
        testTenant(),
        profile: profiles,
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-reports')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('report-tab-students')));
    await tester.pumpAndSettle();

    final hadir = find.byKey(const Key('report-student-hadir'));
    await tester.ensureVisible(hadir);
    await tester.pumpAndSettle();
    await tester.tap(hadir);
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('report-details-page')), findsOneWidget);

    profiles.profile = testMobileProfile(canViewReports: false);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('report-details-page')), findsNothing);
    expect(find.byKey(const Key('employee-clock')), findsOneWidget);
    expect(find.byKey(const Key('dashboard-nav-reports')), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('navigasi empat item dan halaman laporan aman di 320px', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(320, 640));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(
      dashboardHarness(
        FakeSessionController(fakeSession: testSession()),
        testTenant(),
        textScale: 1.5,
        profile: FakeProfileRepository(
          profile: testMobileProfile(canViewReports: true),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-reports')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('reports-page')), findsOneWidget);
    expect(find.byKey(const Key('dashboard-nav-reports')), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'perubahan capability 3 ke 4 menu tidak overflow saat animasi aktif',
    (tester) async {
      await tester.binding.setSurfaceSize(const Size(320, 640));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      final profiles = FakeProfileRepository(
        profile: testMobileProfile(canViewReports: true),
      )..gate = Completer<void>();
      await tester.pumpWidget(
        dashboardHarness(
          FakeSessionController(fakeSession: testSession()),
          testTenant(),
          textScale: 2,
          disableAnimations: false,
          profile: profiles,
        ),
      );
      await tester.pump();
      expect(find.byKey(const Key('dashboard-nav-reports')), findsNothing);

      profiles.gate!.complete();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 150));

      expect(find.byKey(const Key('dashboard-nav-reports')), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
    },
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
