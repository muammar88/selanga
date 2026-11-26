import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/features/attendance/data/device_location_provider.dart';
import 'package:selanga_mobile/features/attendance/presentation/employee_attendance_controller.dart';

import 'test_helpers.dart';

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
      final capability = controller.today!.checkInCapability;
      await controller.record(capability);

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
      final capability = controller.today!.checkInCapability;
      await expectLater(
        controller.record(capability),
        throwsA(isA<DeviceLocationException>()),
      );

      expect(attendance.checkInCalls, 0);
      expect(controller.actionError?.safeMessage, contains('ditolak permanen'));
      expect(controller.canOpenLocationSettings, isTrue);

      await controller.openLocationSettings();
      expect(locationProvider.settingsCalls, 1);
    },
  );
}
