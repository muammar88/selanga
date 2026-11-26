import 'dart:async';

import 'package:geolocator/geolocator.dart';

import '../models/attendance_device_location.dart';

class DeviceLocationException implements Exception {
  const DeviceLocationException({
    required this.code,
    required this.safeMessage,
    this.canOpenSettings = false,
  });

  final String code;
  final String safeMessage;
  final bool canOpenSettings;

  @override
  String toString() => safeMessage;
}

abstract class DeviceLocationProvider {
  Future<AttendanceDeviceLocation> getCurrentLocation({double? radiusMeters});

  Future<bool> openLocationSettings();
}

class GeolocatorDeviceLocationProvider implements DeviceLocationProvider {
  const GeolocatorDeviceLocationProvider();

  @override
  Future<AttendanceDeviceLocation> getCurrentLocation({
    double? radiusMeters,
  }) async {
    if (!await Geolocator.isLocationServiceEnabled()) {
      throw const DeviceLocationException(
        code: 'service_disabled',
        safeMessage: 'Layanan lokasi perangkat belum aktif. Aktifkan lokasi lalu coba lagi.',
        canOpenSettings: true,
      );
    }

    var permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
    }
    if (permission == LocationPermission.denied) {
      throw const DeviceLocationException(
        code: 'permission_denied',
        safeMessage: 'Izin lokasi diperlukan untuk absensi. Izinkan akses lokasi saat aplikasi digunakan.',
      );
    }
    if (permission == LocationPermission.deniedForever) {
      throw const DeviceLocationException(
        code: 'permission_denied_forever',
        safeMessage: 'Izin lokasi ditolak permanen. Buka pengaturan aplikasi untuk mengizinkan lokasi.',
        canOpenSettings: true,
      );
    }

    try {
      final position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          timeLimit: Duration(seconds: 20),
        ),
      );
      if (!position.latitude.isFinite ||
          !position.longitude.isFinite ||
          !position.accuracy.isFinite ||
          position.accuracy < 0) {
        throw const DeviceLocationException(
          code: 'invalid_position',
          safeMessage: 'Data lokasi perangkat tidak valid. Ambil ulang lokasi.',
        );
      }
      final maximumAccuracy =
          radiusMeters != null && radiusMeters.isFinite && radiusMeters > 0
          ? radiusMeters.clamp(0, 100).toDouble()
          : 100.0;
      if (position.accuracy > maximumAccuracy) {
        throw DeviceLocationException(
          code: 'accuracy_insufficient',
          safeMessage:
              'Akurasi lokasi ${position.accuracy.round()} meter belum cukup. '
              'Dibutuhkan maksimal ${maximumAccuracy.round()} meter; tunggu sinyal membaik.',
        );
      }
      return AttendanceDeviceLocation(
        latitude: position.latitude,
        longitude: position.longitude,
        accuracy: position.accuracy,
        capturedAt: position.timestamp,
      );
    } on DeviceLocationException {
      rethrow;
    } on TimeoutException {
      throw const DeviceLocationException(
        code: 'timeout',
        safeMessage: 'Pencarian lokasi melewati batas waktu. Coba lagi di area yang lebih terbuka.',
      );
    } catch (_) {
      throw const DeviceLocationException(
        code: 'position_unavailable',
        safeMessage:
            'Posisi perangkat belum tersedia. Aktifkan GPS lalu coba lagi.',
      );
    }
  }

  @override
  Future<bool> openLocationSettings() => Geolocator.openLocationSettings();
}
