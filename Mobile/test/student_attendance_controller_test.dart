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
}
