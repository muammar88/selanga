import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/app/app_router.dart';
import 'package:selanga_mobile/core/network/api_exception.dart';
import 'package:selanga_mobile/core/theme/app_theme.dart';
import 'package:selanga_mobile/core/tenant/tenant_context.dart';
import 'package:selanga_mobile/features/attendance/data/attendance_repository.dart';
import 'package:selanga_mobile/features/attendance/models/attendance_models.dart';
import 'package:selanga_mobile/features/dashboard/presentation/dashboard_screen.dart';
import 'package:selanga_mobile/features/profile/data/profile_repository.dart';

import 'test_helpers.dart';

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

Widget dashboardHarness(
  FakeSessionController controller,
  TenantContext tenant, {
  GlobalKey<NavigatorState>? navigatorKey,
  double textScale = 1,
  bool disableAnimations = true,
  EdgeInsets padding = EdgeInsets.zero,
  AttendanceRepository? attendance,
  ProfileRepository? profile,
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
    ),
  );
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

void main() {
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
    final tenant = testTenant()
      ..hydrate(
        schoolName: 'Sekolah Selanga',
        primaryColor: '#B42318',
        secondaryColor: '#E9B824',
      );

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
      const Color(0xFF173F36),
    );
  });

  testWidgets('menu aktif berupa pil dan hanya menampilkan satu label', (
    tester,
  ) async {
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');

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
      final tenant = testTenant()
        ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');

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
        const Color(0xFF173F36).withValues(alpha: 0.10),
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
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');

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
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#0F2155');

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
  });

  testWidgets('navigasi siswa dapat dijalankan melalui aksi aksesibilitas', (
    tester,
  ) async {
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');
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
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');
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

  testWidgets('akun menampilkan profil database dan null sebagai Belum diisi', (
    tester,
  ) async {
    final profileRepository = FakeProfileRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#B42318');

    await tester.pumpWidget(
      dashboardHarness(controller, tenant, profile: profileRepository),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pumpAndSettle();

    expect(profileRepository.calls, 1);
    expect(find.text('Pegawai dari Database'), findsWidgets);
    expect(find.text('@pegawai_database'), findsWidgets);
    expect(find.text('1987 0615 2010 01 2 005'), findsOneWidget);
    expect(find.text('Guru'), findsOneWidget);
    expect(find.text('Belum diisi'), findsNWidgets(2));
    expect(find.text('siti.rahmawati@sekolah.sch.id'), findsNothing);

    await tester.tap(find.byKey(const Key('account-edit-help')));
    await tester.pumpAndSettle();
    expect(find.textContaining('Perubahan nama, NIP, jabatan'), findsOneWidget);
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

  testWidgets('akun memuat ulang profil saat resume', (tester) async {
    final profileRepository = FakeProfileRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    await tester.pumpWidget(
      dashboardHarness(controller, testTenant(), profile: profileRepository),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('dashboard-nav-account')));
    await tester.pumpAndSettle();
    expect(profileRepository.calls, 1);

    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pumpAndSettle();

    expect(profileRepository.calls, 2);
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
        tester.widget<Text>(find.byKey(const Key('account-profile-name'))).data,
        'Pegawai dari Database',
      );
    },
  );

  testWidgets('field profil nullable memakai Belum diisi', (tester) async {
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
      tester.widget<Text>(find.byKey(const Key('account-profile-name'))).data,
      'Belum diisi',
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

  testWidgets(
    'navigasi aman pada layar sempit, teks besar, dan safe area bawah',
    (tester) async {
      await tester.binding.setSurfaceSize(const Size(320, 900));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      final controller = FakeSessionController(fakeSession: testSession());
      final tenant = testTenant()
        ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');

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
      final tenant = testTenant()
        ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');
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
    final tenant = testTenant(appName: 'Selanga Mobile Sekolah Negeri')
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#B42318');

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
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#B42318');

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

  testWidgets('jam utama memakai waktu sekolah dari server, bukan UTC', (
    tester,
  ) async {
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#B42318');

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
      final tenant = testTenant()
        ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');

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
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');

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

  testWidgets('simpan siswa tidak menandai siswa tanpa pilihan sebagai hadir', (
    tester,
  ) async {
    final attendance = FakeAttendanceRepository(
      studentRoster: testStudentRoster(seeded: false),
    );
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');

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
  });

  testWidgets('catatan siswa existing dipertahankan saat batch dikirim ulang', (
    tester,
  ) async {
    final attendance = FakeAttendanceRepository(
      studentRoster: testStudentRoster(savedNote: 'Surat dokter terlampir'),
    );
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');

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
  });

  testWidgets('filter kelas dan jadwal terkunci selama penyimpanan', (
    tester,
  ) async {
    final attendance = _DelayedSaveAttendanceRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');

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
  });

  testWidgets('respons roster lama tidak menimpa kelas yang dipilih terakhir', (
    tester,
  ) async {
    final attendance = _RacingAttendanceRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');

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
  });

  testWidgets('resume siswa memuat ulang tanggal dan jadwal hari baru', (
    tester,
  ) async {
    final attendance = FakeAttendanceRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');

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
  });

  testWidgets('resume pada konteks sama mempertahankan draft status siswa', (
    tester,
  ) async {
    final attendance = FakeAttendanceRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');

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
  });

  testWidgets('draft siswa bertahan saat reload gagal lalu Coba lagi', (
    tester,
  ) async {
    final attendance = _RetryRosterRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');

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
  });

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
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');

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
  });

  testWidgets('tick jam tidak memicu fetch absensi berulang', (tester) async {
    final attendance = FakeAttendanceRepository();
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');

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
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#173F36');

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
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Selanga', primaryColor: '#B42318');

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
}
