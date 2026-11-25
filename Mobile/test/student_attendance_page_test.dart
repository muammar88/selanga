import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:selanga_mobile/core/network/api_exception.dart';
import 'package:selanga_mobile/features/attendance/models/attendance_models.dart';
import 'package:selanga_mobile/features/attendance/presentation/attendance_ui.dart';
import 'package:selanga_mobile/features/attendance/presentation/student_attendance_controller.dart';
import 'package:selanga_mobile/features/attendance/presentation/student_attendance_pages.dart';
import 'package:selanga_mobile/features/attendance/presentation/student_qr_scanner.dart';

import 'test_helpers.dart';

Widget _harness(
  StudentAttendanceController controller, {
  FakeAttendanceRepository? attendance,
  bool noCamera = false,
  bool errorOnScan = false,
}) {
  var scanCount = 0;
  return MaterialApp(
    home: Scaffold(
      body: StudentAttendancePage(
        controller: controller,
        attendance: attendance ?? FakeAttendanceRepository(),
        scannerBuilder: (context, onPayload, onError) {
          return SizedBox(
            key: const Key('fake-scanner'),
            height: 260,
            child: Center(
              child: FilledButton(
                key: const Key('fake-scan-action'),
                onPressed: () {
                  scanCount++;
                  if (noCamera) {
                    onError('Izin kamera ditolak.');
                  } else if (errorOnScan && scanCount == 1) {
                    onPayload('81');
                  } else {
                    const payloads = [
                      'selanga:student:v1:11111111-1111-4111-8111-111111111111',
                      'selanga:student:v1:22222222-2222-4222-8222-222222222222',
                    ];
                    onPayload(payloads[(scanCount - 1) % payloads.length]);
                  }
                },
                child: const Text('Kirim QR uji'),
              ),
            ),
          );
        },
      ),
    ),
  );
}

Widget _historyHarness(
  FakeAttendanceRepository repository,
  StudentAttendanceController controller,
) {
  return MaterialApp(
    home: Scaffold(
      body: StudentHistoryPage(attendance: repository, controller: controller),
    ),
  );
}

Future<void> _selectDropdown(WidgetTester tester, Key key, String label) async {
  await tester.tap(find.byKey(key));
  await tester.pumpAndSettle();
  await tester.tap(find.text(label).last);
  await tester.pumpAndSettle();
}

Future<void> _closePage(
  WidgetTester tester,
  StudentAttendanceController controller,
) async {
  await tester.pumpWidget(const SizedBox.shrink());
  controller.dispose();
}

void main() {
  test(
    'scanner memakai mode yang mengizinkan QR yang sama terdeteksi ulang',
    () {
      expect(studentQrDetectionSpeed, DetectionSpeed.normal);
    },
  );

  testWidgets('kamera muncul hanya setelah kategori dan konteks dipilih', (
    tester,
  ) async {
    final repository = FakeAttendanceRepository();
    final controller = StudentAttendanceController(repository);
    await tester.pumpWidget(_harness(controller));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('fake-scanner')), findsNothing);
    expect(find.byKey(const Key('student-scan-start')), findsOneWidget);
    expect(controller.canStartScan, isFalse);

    await _selectDropdown(
      tester,
      const Key('student-category-filter'),
      'Absensi Umum',
    );
    expect(
      find.byKey(const Key('student-general-type-filter')),
      findsOneWidget,
    );
    expect(find.byKey(const Key('fake-scanner')), findsNothing);

    await _selectDropdown(
      tester,
      const Key('student-general-type-filter'),
      'Apel Pagi',
    );
    expect(find.byKey(const Key('fake-scanner')), findsNothing);
    await tester.ensureVisible(find.byKey(const Key('student-scan-start')));
    await tester.tap(find.byKey(const Key('student-scan-start')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('fake-scanner')), findsOneWidget);
    expect(find.byKey(const Key('student-save')), findsNothing);
    expect(find.byKey(const Key('student-82-hadir')), findsNothing);
    await _closePage(tester, controller);
  });

  testWidgets('jadwal umum kosong menjelaskan jadwal hari ini', (tester) async {
    final repository = FakeAttendanceRepository(
      studentScanOptions: testStudentScanOptions(generalTypes: const []),
    );
    final controller = StudentAttendanceController(repository);
    await tester.pumpWidget(_harness(controller, attendance: repository));
    await tester.pumpAndSettle();

    await _selectDropdown(
      tester,
      const Key('student-category-filter'),
      'Absensi Umum',
    );

    expect(
      find.byKey(const Key('student-general-types-empty')),
      findsOneWidget,
    );
    expect(
      find.text(
        'Tidak ada jadwal absensi umum hari ini. Admin sekolah dapat '
        'memeriksa Jadwal Absensi Umum.',
      ),
      findsOneWidget,
    );
    expect(find.byKey(const Key('student-general-type-filter')), findsNothing);
    expect(controller.canStartScan, isFalse);

    await _selectDropdown(
      tester,
      const Key('student-category-filter'),
      'Absensi Mata Pelajaran',
    );
    expect(find.byKey(const Key('student-schedule-filter')), findsOneWidget);
    await tester.tap(find.byKey(const Key('student-schedule-filter')));
    await tester.pumpAndSettle();
    await tester.tap(find.textContaining('Matematika').last);
    await tester.pumpAndSettle();
    expect(controller.canStartScan, isTrue);
    await _closePage(tester, controller);
  });

  testWidgets('scan tunggal langsung menampilkan siswa Hadir dan siap lagi', (
    tester,
  ) async {
    final repository = FakeAttendanceRepository();
    final controller = StudentAttendanceController(repository);
    await tester.pumpWidget(_harness(controller));
    await tester.pumpAndSettle();
    await _selectDropdown(
      tester,
      const Key('student-category-filter'),
      'Absensi Umum',
    );
    await _selectDropdown(
      tester,
      const Key('student-general-type-filter'),
      'Apel Pagi',
    );
    await tester.ensureVisible(find.byKey(const Key('student-scan-start')));
    await tester.tap(find.byKey(const Key('student-scan-start')));
    await tester.pumpAndSettle();

    await tester.ensureVisible(find.byKey(const Key('fake-scan-action')));
    await tester.tap(find.byKey(const Key('fake-scan-action')));
    await tester.pumpAndSettle();

    expect(repository.scanCalls, 1);
    expect(find.textContaining('Siti Aminah tercatat Hadir'), findsOneWidget);
    expect(find.text('Siti Aminah'), findsOneWidget);
    expect(find.byKey(const Key('student-scan-stop')), findsOneWidget);
    expect(controller.scanning, isTrue);
    await _closePage(tester, controller);
  });

  testWidgets('mengganti kategori mereset pilihan anak dan menutup scanner', (
    tester,
  ) async {
    final controller = StudentAttendanceController(FakeAttendanceRepository());
    await tester.pumpWidget(_harness(controller));
    await tester.pumpAndSettle();
    await _selectDropdown(
      tester,
      const Key('student-category-filter'),
      'Absensi Umum',
    );
    await _selectDropdown(
      tester,
      const Key('student-general-type-filter'),
      'Apel Pagi',
    );
    expect(controller.selectedGeneralType, isNotNull);

    await _selectDropdown(
      tester,
      const Key('student-category-filter'),
      'Absensi Mata Pelajaran',
    );

    expect(controller.selectedGeneralType, isNull);
    expect(controller.selectedSchedule, isNull);
    expect(find.byKey(const Key('student-schedule-filter')), findsOneWidget);
    expect(find.byKey(const Key('fake-scanner')), findsNothing);
    await _closePage(tester, controller);
  });

  testWidgets('kegagalan izin kamera menampilkan arahan tanpa sukses palsu', (
    tester,
  ) async {
    final repository = FakeAttendanceRepository();
    final controller = StudentAttendanceController(repository);
    await tester.pumpWidget(_harness(controller, noCamera: true));
    await tester.pumpAndSettle();
    await _selectDropdown(
      tester,
      const Key('student-category-filter'),
      'Absensi Umum',
    );
    await _selectDropdown(
      tester,
      const Key('student-general-type-filter'),
      'Apel Pagi',
    );
    await tester.ensureVisible(find.byKey(const Key('student-scan-start')));
    await tester.tap(find.byKey(const Key('student-scan-start')));
    await tester.pumpAndSettle();

    await tester.ensureVisible(find.byKey(const Key('fake-scan-action')));
    await tester.tap(find.byKey(const Key('fake-scan-action')));
    await tester.pumpAndSettle();

    expect(find.text('Izin kamera ditolak.'), findsOneWidget);
    expect(controller.latestScan, isNull);
    expect(repository.scanCalls, 0);
    expect(find.byKey(const Key('fake-scanner')), findsNothing);
    await _closePage(tester, controller);
  });

  testWidgets(
    'scan kedua yang gagal tidak menampilkan identitas siswa pertama',
    (tester) async {
      final repository = FakeAttendanceRepository();
      final controller = StudentAttendanceController(repository);
      await tester.pumpWidget(_harness(controller));
      await tester.pumpAndSettle();
      await _selectDropdown(
        tester,
        const Key('student-category-filter'),
        'Absensi Umum',
      );
      await _selectDropdown(
        tester,
        const Key('student-general-type-filter'),
        'Apel Pagi',
      );
      await tester.ensureVisible(find.byKey(const Key('student-scan-start')));
      await tester.tap(find.byKey(const Key('student-scan-start')));
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.byKey(const Key('fake-scan-action')));
      await tester.tap(find.byKey(const Key('fake-scan-action')));
      await tester.pumpAndSettle();
      expect(controller.latestScan?.studentName, 'Siti Aminah');

      repository.error = const ApiException(
        kind: ApiErrorKind.offline,
        safeMessage: 'Tidak dapat terhubung ke server.',
      );
      await tester.ensureVisible(find.byKey(const Key('fake-scan-action')));
      await tester.tap(find.byKey(const Key('fake-scan-action')));
      await tester.pumpAndSettle();

      final feedback = find.byKey(const Key('student-scan-feedback'));
      expect(controller.latestScan, isNull);
      expect(
        find.descendant(
          of: feedback,
          matching: find.byIcon(Icons.error_outline),
        ),
        findsOneWidget,
      );
      expect(
        find.descendant(
          of: feedback,
          matching: find.textContaining('Siti Aminah'),
        ),
        findsNothing,
      );
      await _closePage(tester, controller);
    },
  );

  testWidgets('tahun ajaran tidak aktif memblokir kategori dan scanner', (
    tester,
  ) async {
    final repository = FakeAttendanceRepository(
      studentScanOptions: testStudentScanOptions(active: false),
    );
    final controller = StudentAttendanceController(repository);
    await tester.pumpWidget(_harness(controller));
    await tester.pumpAndSettle();

    expect(find.text('Tahun ajaran aktif belum tersedia'), findsWidgets);
    expect(find.textContaining('Hubungi admin sekolah'), findsOneWidget);
    expect(find.byKey(const Key('student-category-filter')), findsNothing);
    expect(find.byKey(const Key('student-scan-start')), findsNothing);
    await _closePage(tester, controller);
  });

  testWidgets(
    'Umum tetap terbuka tanpa kelas dan filter tahun mengulang halaman pertama',
    (tester) async {
      final repository = FakeAttendanceRepository();
      repository.studentClasses = StudentClasses(
        serverTime: DateTime.utc(2026, 11, 21, 1),
        timezone: 'Asia/Jakarta',
        date: '2026-11-21',
        weekday: 'Sabtu',
        items: const [],
        total: 0,
        academicYears: testStudentClasses().academicYears,
      );
      final controller = StudentAttendanceController(repository);
      await tester.pumpWidget(_historyHarness(repository, controller));
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('student-history-scope')), findsOneWidget);
      expect(find.text('Riwayat absensi umum sekolah'), findsWidgets);
      expect(find.text('Riwayat Absensi Umum'), findsOneWidget);
      expect(find.byKey(const Key('student-history-mode')), findsNothing);
      expect(
        find.byKey(const Key('student-history-class-filter')),
        findsNothing,
      );
      expect(repository.historyClassesCalls, 0);
      expect(repository.historyOptionsCalls, 1);
      expect(find.text('Apel Pagi • XI IPA 1'), findsOneWidget);
      expect(find.textContaining('Kelas saat scan: XI IPA 1'), findsOneWidget);

      await _selectDropdown(
        tester,
        const Key('student-history-year-filter'),
        '2025/2026',
      );
      expect(repository.lastHistoryAcademicYearId, 3);
      expect(repository.generalHistoryCalls, 2);
      expect(repository.historyClassesCalls, 0);
      await _closePage(tester, controller);
    },
  );

  testWidgets('kegagalan opsi tahun tidak menghilangkan data umum', (
    tester,
  ) async {
    final repository = FakeAttendanceRepository();
    repository.historyOptionsError = const ApiException(
      kind: ApiErrorKind.offline,
      safeMessage: 'Opsi kelas gagal dimuat.',
    );
    final controller = StudentAttendanceController(repository);
    await tester.pumpWidget(_historyHarness(repository, controller));
    await tester.pumpAndSettle();

    expect(find.text('Apel Pagi • XI IPA 1'), findsOneWidget);
    expect(
      find.byKey(const Key('student-history-options-retry-general')),
      findsOneWidget,
    );

    repository.historyOptionsError = null;
    await tester.tap(
      find.byKey(const Key('student-history-options-retry-general')),
    );
    await tester.pumpAndSettle();
    expect(repository.historyOptionsCalls, 2);
    expect(repository.generalHistoryCalls, 1);
    expect(repository.historyClassesCalls, 0);
    expect(find.byKey(const Key('student-history-error')), findsNothing);
    await _closePage(tester, controller);
  });

  testWidgets('riwayat mata pelajaran tetap dapat dibuka saat scan diblokir', (
    tester,
  ) async {
    final repository = FakeAttendanceRepository(
      studentScanOptions: testStudentScanOptions(
        active: false,
        schedules: const [],
      ),
    );
    final controller = StudentAttendanceController(repository);
    await tester.pumpWidget(_harness(controller, attendance: repository));
    await tester.pumpAndSettle();

    expect(
      find.byKey(const Key('student-subject-history-open')),
      findsOneWidget,
    );
    await tester.tap(find.byKey(const Key('student-subject-history-open')));
    await tester.pumpAndSettle();

    expect(
      find.byKey(const Key('dashboard-student-subject-history')),
      findsOneWidget,
    );
    expect(find.text('Absensi Mata Pelajaran'), findsOneWidget);
    expect(find.text('Riwayat'), findsOneWidget);
    expect(find.textContaining('Matematika'), findsOneWidget);
    expect(controller.scanning, isFalse);
    await _closePage(tester, controller);
  });

  testWidgets(
    'retry opsi pelajaran mempertahankan bulan terpilih pada request',
    (tester) async {
      final repository = FakeAttendanceRepository()
        ..historyClassesError = const ApiException(
          kind: ApiErrorKind.offline,
          safeMessage: 'Opsi kelas gagal dimuat.',
        );
      final controller = StudentAttendanceController(repository);
      await tester.pumpWidget(
        MaterialApp(
          home: StudentSubjectHistoryPage(
            attendance: repository,
            controller: controller,
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(
        find.byKey(const Key('student-subject-history-options-retry')),
        findsOneWidget,
      );
      await tester.tap(find.byKey(const Key('attendance-month-previous')));
      await tester.pumpAndSettle();
      repository.historyClassesError = null;
      await tester.tap(
        find.byKey(const Key('student-subject-history-options-retry')),
      );
      await tester.pumpAndSettle();

      expect(repository.historyClassesCalls, 2);
      expect(repository.historyCalls, 1);
      expect(repository.lastMonth, '2026-10');
      expect(find.text(formatAttendanceMonth('2026-10')), findsOneWidget);
      await _closePage(tester, controller);
    },
  );

  testWidgets(
    'membuka riwayat menghentikan scanner dan kembali tanpa scan otomatis',
    (tester) async {
      final repository = FakeAttendanceRepository();
      final controller = StudentAttendanceController(repository);
      await tester.pumpWidget(_harness(controller, attendance: repository));
      await tester.pumpAndSettle();
      await _selectDropdown(
        tester,
        const Key('student-category-filter'),
        'Absensi Umum',
      );
      await _selectDropdown(
        tester,
        const Key('student-general-type-filter'),
        'Apel Pagi',
      );
      await tester.ensureVisible(find.byKey(const Key('student-scan-start')));
      await tester.tap(find.byKey(const Key('student-scan-start')));
      await tester.pumpAndSettle();
      expect(find.byKey(const Key('fake-scanner')), findsOneWidget);

      await tester.ensureVisible(
        find.byKey(const Key('student-subject-history-open')),
      );
      await tester.tap(find.byKey(const Key('student-subject-history-open')));
      await tester.pumpAndSettle();

      expect(controller.scanning, isFalse);
      expect(find.byKey(const Key('fake-scanner')), findsNothing);
      expect(find.text('Absensi Mata Pelajaran'), findsOneWidget);

      await tester.pageBack();
      await tester.pumpAndSettle();
      expect(
        find.byKey(const Key('dashboard-student-attendance')),
        findsOneWidget,
      );
      expect(find.byKey(const Key('fake-scanner')), findsNothing);
      expect(controller.scanning, isFalse);
      await _closePage(tester, controller);
    },
  );
}
