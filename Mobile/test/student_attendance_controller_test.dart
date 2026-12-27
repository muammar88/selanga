import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/core/network/api_exception.dart';
import 'package:selanga_mobile/features/attendance/models/attendance_models.dart';
import 'package:selanga_mobile/features/attendance/presentation/student_attendance_controller.dart';

import 'test_helpers.dart';

class _DelayedScanRepository extends FakeAttendanceRepository {
  final scanGates = <Completer<StudentScanResult>>[];

  @override
  Future<StudentScanResult> scanStudentAttendance({
    required StudentAttendanceCategory category,
    required String qrPayload,
    required String date,
    required int academicYearId,
    int? generalTypeId,
    int? scheduleId,
  }) {
    scanCalls++;
    lastScanCategory = category;
    lastQrPayload = qrPayload;
    lastScanDate = date;
    lastAcademicYearId = academicYearId;
    final gate = Completer<StudentScanResult>();
    scanGates.add(gate);
    return gate.future;
  }
}

class _ScheduleConflictRepository extends FakeAttendanceRepository {
  bool rejectScan = true;

  @override
  Future<StudentScanResult> scanStudentAttendance({
    required StudentAttendanceCategory category,
    required String qrPayload,
    required String date,
    required int academicYearId,
    int? generalTypeId,
    int? scheduleId,
  }) async {
    scanCalls++;
    if (rejectScan) {
      rejectScan = false;
      throw const ApiException(
        kind: ApiErrorKind.conflict,
        statusCode: 409,
        safeMessage:
            'Jadwal absensi umum tidak tersedia hari ini atau sudah berubah. '
            'Muat ulang pilihan absensi.',
      );
    }
    return studentScanResult;
  }
}

class _RacingScanOptionsRepository extends FakeAttendanceRepository {
  final olderOptions = Completer<StudentScanOptions>();
  final latestOptions = Completer<StudentScanOptions>();
  var optionsRequests = 0;

  @override
  Future<StudentScanOptions> getStudentScanOptions() {
    scanOptionsCalls++;
    optionsRequests++;
    if (optionsRequests == 1) {
      return Future.value(testStudentScanOptions());
    }
    if (optionsRequests == 2) return olderOptions.future;
    return latestOptions.future;
  }
}

Future<void> _flush() async {
  await Future<void>.delayed(Duration.zero);
  await Future<void>.delayed(Duration.zero);
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('scanner tetap terkunci sampai konteks anak dipilih', () async {
    final repository = FakeAttendanceRepository();
    final controller = StudentAttendanceController(repository);
    await _flush();

    expect(repository.scanOptionsCalls, 1);
    expect(controller.selectedCategory, isNull);
    expect(controller.hasSelectedContext, isFalse);
    expect(controller.canStartScan, isFalse);

    controller.selectCategory(StudentAttendanceCategory.umum);
    expect(controller.selectedCategory, StudentAttendanceCategory.umum);
    expect(controller.selectedGeneralType, isNull);
    expect(controller.canStartScan, isFalse);

    controller.selectGeneralType(21);
    expect(controller.selectedGeneralType?.name, 'Apel Pagi');
    expect(controller.canStartScan, isTrue);

    controller.selectCategory(StudentAttendanceCategory.mataPelajaran);
    expect(controller.selectedGeneralType, isNull);
    expect(controller.selectedSchedule, isNull);
    expect(controller.canStartScan, isFalse);
    controller.dispose();
  });

  test(
    'payload berbeda saat request berjalan masuk antrean dan tetap diproses',
    () async {
      final repository = _DelayedScanRepository();
      final controller = StudentAttendanceController(repository);
      await _flush();
      controller
        ..selectCategory(StudentAttendanceCategory.umum)
        ..selectGeneralType(21)
        ..startScan();

      final first = controller.handleScannedPayload(
        'selanga:student:v1:11111111-1111-4111-8111-111111111111',
      );
      await controller.handleScannedPayload(
        'selanga:student:v1:22222222-2222-4222-8222-222222222222',
      );

      expect(repository.scanCalls, 1);
      expect(controller.scanInFlight, isTrue);
      expect(controller.pendingScanCount, 1);
      expect(controller.canChangeContext, isFalse);

      repository.scanGates[0].complete(testStudentScanResult());
      await first;
      await _flush();

      expect(repository.scanCalls, 2);
      expect(
        repository.lastQrPayload,
        endsWith('22222222-2222-4222-8222-222222222222'),
      );
      expect(controller.pendingScanCount, 0);
      expect(controller.scanInFlight, isTrue);
      expect(controller.latestScan, isNull);

      repository.scanGates[1].complete(
        testStudentScanResult(studentName: 'Rizky Pratama'),
      );
      await _flush();

      expect(controller.scanInFlight, isFalse);
      expect(controller.latestScan?.studentName, 'Rizky Pratama');
      expect(controller.recentScans, hasLength(2));
      controller.dispose();
    },
  );

  test('duplikat QR setelah hasil sukses ditekan sebentar', () async {
    final repository = FakeAttendanceRepository();
    final controller = StudentAttendanceController(repository);
    await _flush();
    controller
      ..selectCategory(StudentAttendanceCategory.umum)
      ..selectGeneralType(21)
      ..startScan();
    const payload = 'selanga:student:v1:11111111-1111-4111-8111-111111111111';

    await controller.handleScannedPayload(payload);
    await controller.handleScannedPayload(payload);

    expect(repository.scanCalls, 1);
    controller.dispose();
  });

  test(
    'finally request generasi lama tidak membuka kunci request baru',
    () async {
      final repository = _DelayedScanRepository();
      final controller = StudentAttendanceController(repository);
      await _flush();
      controller
        ..selectCategory(StudentAttendanceCategory.umum)
        ..selectGeneralType(21)
        ..startScan();

      final oldRequest = controller.handleScannedPayload(
        'selanga:student:v1:11111111-1111-4111-8111-111111111111',
      );
      await _flush();
      expect(repository.scanCalls, 1);

      controller.didChangeAppLifecycleState(AppLifecycleState.paused);
      controller.didChangeAppLifecycleState(AppLifecycleState.resumed);
      await _flush();
      controller.startScan();

      final newRequest = controller.handleScannedPayload(
        'selanga:student:v1:22222222-2222-4222-8222-222222222222',
      );
      await _flush();
      expect(repository.scanCalls, 2);
      expect(controller.scanInFlight, isTrue);

      repository.scanGates[0].complete(testStudentScanResult());
      await oldRequest;
      await _flush();

      expect(controller.scanInFlight, isTrue);
      await controller.handleScannedPayload(
        'selanga:student:v1:33333333-3333-4333-8333-333333333333',
      );
      expect(repository.scanCalls, 2);
      expect(controller.pendingScanCount, 1);

      repository.scanGates[1].complete(
        testStudentScanResult(studentName: 'Rizky Pratama'),
      );
      await newRequest;
      await _flush();
      expect(repository.scanCalls, 3);
      repository.scanGates[2].complete(
        testStudentScanResult(studentName: 'Siswa Ketiga'),
      );
      await _flush();
      controller.dispose();
    },
  );

  test('hasil scan sukses memberi feedback hadir dan konteks', () async {
    final repository = FakeAttendanceRepository();
    final controller = StudentAttendanceController(repository);
    await _flush();
    controller
      ..selectCategory(StudentAttendanceCategory.mataPelajaran)
      ..selectSchedule(12)
      ..startScan();

    await controller.handleScannedPayload(
      'selanga:student:v1:11111111-1111-4111-8111-111111111111',
    );

    expect(
      repository.lastScanCategory,
      StudentAttendanceCategory.mataPelajaran,
    );
    expect(repository.lastScanDate, '2026-11-21');
    expect(repository.lastAcademicYearId, 4);
    expect(controller.scanFeedback, contains('Siti Aminah tercatat Hadir'));
    expect(controller.selectedContextLabel, contains('08:00–09:30'));
    controller.dispose();
  });

  test(
    'gangguan jaringan menampilkan error tanpa feedback sukses palsu',
    () async {
      final repository = FakeAttendanceRepository();
      final controller = StudentAttendanceController(repository);
      await _flush();
      controller
        ..selectCategory(StudentAttendanceCategory.umum)
        ..selectGeneralType(21)
        ..startScan();
      repository.error = const ApiException(
        kind: ApiErrorKind.offline,
        safeMessage: 'Tidak dapat terhubung ke server.',
      );

      await controller.handleScannedPayload(
        'selanga:student:v1:11111111-1111-4111-8111-111111111111',
      );

      expect(controller.latestScan, isNull);
      expect(controller.scanFeedback, 'Tidak dapat terhubung ke server.');
      expect(controller.scanning, isTrue);

      repository.error = null;
      await controller.handleScannedPayload(
        'selanga:student:v1:11111111-1111-4111-8111-111111111111',
      );

      expect(repository.scanCalls, 2);
      expect(controller.latestScan?.studentName, 'Siti Aminah');
      controller.dispose();
    },
  );

  test(
    'kegagalan siswa berikutnya menghapus identitas hasil sebelumnya',
    () async {
      final repository = FakeAttendanceRepository();
      final controller = StudentAttendanceController(repository);
      await _flush();
      controller
        ..selectCategory(StudentAttendanceCategory.umum)
        ..selectGeneralType(21)
        ..startScan();

      await controller.handleScannedPayload(
        'selanga:student:v1:11111111-1111-4111-8111-111111111111',
      );
      expect(controller.latestScan?.studentName, 'Siti Aminah');

      repository.error = const ApiException(
        kind: ApiErrorKind.offline,
        safeMessage: 'Tidak dapat terhubung ke server.',
      );
      await controller.handleScannedPayload(
        'selanga:student:v1:22222222-2222-4222-8222-222222222222',
      );

      expect(controller.latestScan, isNull);
      expect(controller.scanFeedback, 'Tidak dapat terhubung ke server.');
      controller.dispose();
    },
  );

  test('waktu scan historis yang tidak tersedia tidak dikarang', () async {
    final repository = FakeAttendanceRepository(
      studentScanResult: testStudentScanResult(
        outcome: 'sudah_tercatat',
        recordedTime: null,
      ),
    );
    final controller = StudentAttendanceController(repository);
    await _flush();
    controller
      ..selectCategory(StudentAttendanceCategory.umum)
      ..selectGeneralType(21)
      ..startScan();

    await controller.handleScannedPayload(
      'selanga:student:v1:11111111-1111-4111-8111-111111111111',
    );

    expect(controller.latestScan?.recordedTime, isNull);
    expect(controller.scanFeedback, contains('Waktu scan historis'));
    controller.dispose();
  });

  test('tanpa tahun ajaran aktif semua pilihan scan diblokir', () async {
    final repository = FakeAttendanceRepository(
      studentScanOptions: testStudentScanOptions(active: false),
    );
    final controller = StudentAttendanceController(repository);
    await _flush();

    controller
      ..selectCategory(StudentAttendanceCategory.umum)
      ..selectGeneralType(21);

    expect(controller.options?.academicYear, isNull);
    expect(controller.canStartScan, isFalse);
    controller.dispose();
  });

  test(
    'konflik jadwal menghentikan scan, membuang pilihan, dan memuat opsi baru',
    () async {
      final repository = _ScheduleConflictRepository();
      final controller = StudentAttendanceController(repository);
      await _flush();
      controller
        ..selectCategory(StudentAttendanceCategory.umum)
        ..selectGeneralType(21)
        ..startScan();
      repository.studentScanOptions = testStudentScanOptions(
        generalTypes: const [],
      );

      await controller.handleScannedPayload(
        'selanga:student:v1:11111111-1111-4111-8111-111111111111',
      );
      await _flush();

      expect(repository.scanCalls, 1);
      expect(repository.scanOptionsCalls, 2);
      expect(controller.scanning, isFalse);
      expect(controller.selectedCategory, isNull);
      expect(controller.selectedGeneralType, isNull);
      expect(controller.canStartScan, isFalse);
      expect(controller.options?.generalTypes, isEmpty);
      expect(controller.scanFeedback, contains('Muat ulang pilihan absensi'));
      controller.dispose();
    },
  );

  test('refresh yang menghapus jenis terpilih menghentikan scanner dan pilihan lama', () async {
    final repository = FakeAttendanceRepository();
    final controller = StudentAttendanceController(repository);
    await _flush();
    controller
      ..selectCategory(StudentAttendanceCategory.umum)
      ..selectGeneralType(21)
      ..startScan();
    repository.studentScanOptions = testStudentScanOptions(
      generalTypes: const [],
    );

    await controller.loadOptions(preserveSelection: true);

    expect(controller.scanning, isFalse);
    expect(controller.selectedCategory, isNull);
    expect(controller.selectedGeneralType, isNull);
    expect(controller.hasSelectedContext, isFalse);
    expect(controller.canStartScan, isFalse);
    controller.dispose();
  });

  test(
    'refresh aktivasi mempertahankan pilihan hanya saat tanggal sekolah sama',
    () async {
      final repository = FakeAttendanceRepository();
      final controller = StudentAttendanceController(repository);
      await _flush();
      controller
        ..selectCategory(StudentAttendanceCategory.umum)
        ..selectGeneralType(21);

      await controller.loadOptions(preserveSelection: true);

      expect(controller.selectedCategory, StudentAttendanceCategory.umum);
      expect(controller.selectedGeneralType?.id, 21);

      repository.studentScanOptions = testStudentScanOptions(
        serverTime: DateTime.utc(2026, 11, 22, 1),
        date: '2026-11-22',
        weekday: 'Minggu',
      );
      await controller.loadOptions(preserveSelection: true);

      expect(controller.options?.date, '2026-11-22');
      expect(controller.selectedCategory, isNull);
      expect(controller.selectedGeneralType, isNull);
      expect(controller.canStartScan, isFalse);
      controller.dispose();
    },
  );

  test('refresh opsi dari navigasi dan resume memakai satu request', () async {
    final repository = FakeAttendanceRepository()
      ..scanOptionsGate = Completer<void>();
    final controller = StudentAttendanceController(repository);

    final navigationLoad = controller.loadOptions(preserveSelection: true);
    final secondLoad = controller.loadOptions(preserveSelection: true);
    controller.didChangeAppLifecycleState(AppLifecycleState.resumed);

    expect(repository.scanOptionsCalls, 1);
    expect(identical(navigationLoad, secondLoad), isTrue);

    repository.scanOptionsGate!.complete();
    await navigationLoad;
    await _flush();

    expect(controller.options, isNotNull);
    expect(controller.loading, isFalse);
    expect(repository.scanOptionsCalls, 1);

    repository.scanOptionsGate = null;
    await controller.loadOptions(preserveSelection: true);
    expect(repository.scanOptionsCalls, 2);
    controller.dispose();
  });

  test(
    'refresh paksa opsi mengabaikan respons lama yang datang terbalik',
    () async {
      final repository = _RacingScanOptionsRepository();
      final controller = StudentAttendanceController(repository);
      await _flush();

      final olderRequest = controller.loadOptions(preserveSelection: true);
      final latestRequest = controller.loadOptions(
        preserveSelection: true,
        forceNew: true,
      );
      repository.latestOptions.complete(
        testStudentScanOptions(
          serverTime: DateTime.utc(2026, 11, 22, 1),
          date: '2026-11-22',
          weekday: 'Minggu',
        ),
      );
      await latestRequest;
      await _flush();
      repository.olderOptions.complete(
        testStudentScanOptions(
          serverTime: DateTime.utc(2026, 11, 20, 1),
          date: '2026-11-20',
          weekday: 'Jumat',
        ),
      );
      await olderRequest;
      await _flush();

      expect(repository.scanOptionsCalls, 3);
      expect(controller.options?.date, '2026-11-22');
      expect(controller.loading, isFalse);
      controller.dispose();
    },
  );
}
