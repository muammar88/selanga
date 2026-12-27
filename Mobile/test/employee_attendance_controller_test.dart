import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/core/network/api_exception.dart';
import 'package:selanga_mobile/features/attendance/data/device_location_provider.dart';
import 'package:selanga_mobile/features/attendance/models/attendance_models.dart';
import 'package:selanga_mobile/features/attendance/presentation/employee_attendance_controller.dart';

import 'test_helpers.dart';

class _SingleFlightTodayRepository extends FakeAttendanceRepository {
  final gate = Completer<void>();
  int requests = 0;
  var rejectDuplicates = true;

  @override
  Future<EmployeeToday> getEmployeeToday() async {
    todayCalls++;
    requests++;
    if (rejectDuplicates && requests > 1) {
      throw const ApiException(
        kind: ApiErrorKind.offline,
        safeMessage: 'Request ganda tidak diharapkan.',
      );
    }
    await gate.future;
    return employeeToday;
  }
}

class _RacingEmployeeTodayRepository extends FakeAttendanceRepository {
  final oldRequest = Completer<EmployeeToday>();
  final newRequest = Completer<EmployeeToday>();
  int requests = 0;

  @override
  Future<EmployeeToday> getEmployeeToday() {
    todayCalls++;
    requests++;
    return requests == 1 ? oldRequest.future : newRequest.future;
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test(
    'record mengambil lokasi baru lalu mengirim payload yang sama',
    () async {
      final attendance = FakeAttendanceRepository();
      final locationProvider = FakeDeviceLocationProvider();
      final controller = EmployeeAttendanceController(
        attendance,
        locationProvider: locationProvider,
      );
      addTearDown(controller.dispose);

      await controller.load(showLoading: false);
      await controller.record(EmployeeAttendanceAction.checkIn);

      expect(locationProvider.calls, 1);
      expect(locationProvider.lastRadiusMeters, 100);
      expect(attendance.checkInCalls, 1);
      expect(attendance.lastEmployeeLocation, locationProvider.location);
      expect(controller.actionError, isNull);
    },
  );

  test(
    'izin lokasi gagal tidak memicu write dan menyediakan pengaturan',
    () async {
      final attendance = FakeAttendanceRepository();
      final locationProvider = FakeDeviceLocationProvider(
        error: const DeviceLocationException(
          code: 'permission_denied_forever',
          safeMessage: 'Izin lokasi ditolak permanen.',
          canOpenSettings: true,
        ),
      );
      final controller = EmployeeAttendanceController(
        attendance,
        locationProvider: locationProvider,
      );
      addTearDown(controller.dispose);

      await controller.load(showLoading: false);
      await expectLater(
        controller.record(EmployeeAttendanceAction.checkIn),
        throwsA(isA<DeviceLocationException>()),
      );

      expect(attendance.checkInCalls, 0);
      expect(controller.actionError?.safeMessage, contains('ditolak permanen'));
      expect(controller.canOpenLocationSettings, isTrue);

      await controller.openLocationSettings();
      expect(locationProvider.settingsCalls, 1);
    },
  );

  test(
    'record pulang memakai aksi eksplisit saat check-in masih kosong',
    () async {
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
      final locationProvider = FakeDeviceLocationProvider();
      final controller = EmployeeAttendanceController(
        attendance,
        locationProvider: locationProvider,
      );
      addTearDown(controller.dispose);

      await controller.load(showLoading: false);
      final outcome = await controller.record(
        EmployeeAttendanceAction.checkOut,
      );

      expect(outcome?.action, EmployeeAttendanceAction.checkOut);
      expect(outcome?.status.checkIn, isNull);
      expect(outcome?.status.checkOut?.displayTime, '16:00');
      expect(attendance.checkInCalls, 0);
      expect(attendance.checkOutCalls, 1);
      expect(locationProvider.calls, 1);
    },
  );

  test('record menolak aksi yang capability-nya tidak mengizinkan sebelum meminta lokasi', () async {
    final attendance = FakeAttendanceRepository();
    final locationProvider = FakeDeviceLocationProvider();
    final controller = EmployeeAttendanceController(
      attendance,
      locationProvider: locationProvider,
    );
    addTearDown(controller.dispose);

    await controller.load(showLoading: false);
    final outcome = await controller.record(EmployeeAttendanceAction.checkOut);

    expect(outcome, isNull);
    expect(locationProvider.calls, 0);
    expect(attendance.checkOutCalls, 0);
  });

  test(
    'load berdekatan dari navigasi dan resume memakai satu request',
    () async {
      final attendance = _SingleFlightTodayRepository();
      final controller = EmployeeAttendanceController(attendance);
      addTearDown(controller.dispose);

      final navigationLoad = controller.load(showLoading: false);
      final secondNavigationLoad = controller.load(showLoading: false);
      controller.didChangeAppLifecycleState(AppLifecycleState.resumed);

      expect(attendance.todayCalls, 1);
      expect(identical(navigationLoad, secondNavigationLoad), isTrue);

      attendance.gate.complete();
      await navigationLoad;
      await Future<void>.delayed(Duration.zero);

      expect(controller.today, isNotNull);
      expect(controller.error, isNull);
      expect(attendance.todayCalls, 1);

      attendance.rejectDuplicates = false;
      await controller.load(showLoading: false);
      expect(attendance.todayCalls, 2);
    },
  );

  test(
    'respons status tertunda tidak mengisi state sesi baru setelah logout',
    () async {
      final attendance = _RacingEmployeeTodayRepository();
      final controller = EmployeeAttendanceController(
        attendance,
        locationProvider: FakeDeviceLocationProvider(),
      );
      addTearDown(controller.dispose);

      final oldLoad = controller.load(showLoading: false);
      controller.clearForLogout();
      final newLoad = controller.load(showLoading: false);
      expect(attendance.requests, 2);

      attendance.newRequest.complete(
        testEmployeeToday(
          date: '2026-11-22',
          weekday: 'Minggu',
          serverTimeDisplay: '09:00',
        ),
      );
      await newLoad;
      expect(controller.today?.date, '2026-11-22');

      attendance.oldRequest.complete(
        testEmployeeToday(
          date: '2026-11-21',
          weekday: 'Sabtu',
          serverTimeDisplay: '08:00',
        ),
      );
      await oldLoad;
      await Future<void>.delayed(Duration.zero);

      expect(controller.today?.date, '2026-11-22');
    },
  );

  test('POST gagal tidak diulang dan status server direkonsiliasi', () async {
    final attendance = FakeAttendanceRepository();
    final controller = EmployeeAttendanceController(
      attendance,
      locationProvider: FakeDeviceLocationProvider(),
    );
    addTearDown(controller.dispose);

    await controller.load(showLoading: false);
    attendance.error = const ApiException(
      kind: ApiErrorKind.timeout,
      safeMessage: 'Hasil pengiriman belum diketahui.',
    );
    await expectLater(
      controller.record(EmployeeAttendanceAction.checkIn),
      throwsA(isA<ApiException>()),
    );

    expect(attendance.checkInCalls, 1);
    expect(attendance.todayCalls, 2);
    expect(controller.actionError?.safeMessage, contains('belum diketahui'));
  });
}
