import 'dart:async';

import 'package:flutter/widgets.dart';

import '../../../core/network/api_exception.dart';
import '../data/attendance_repository.dart';
import '../data/device_location_provider.dart';
import '../models/attendance_models.dart';

class EmployeeAttendanceActionOutcome {
  const EmployeeAttendanceActionOutcome({
    required this.action,
    required this.status,
  });

  final EmployeeAttendanceAction action;
  final EmployeeToday status;

  bool get checkingIn => action == EmployeeAttendanceAction.checkIn;
}

class EmployeeAttendanceController extends ChangeNotifier
    with WidgetsBindingObserver {
  EmployeeAttendanceController(
    this._attendance, {
    DeviceLocationProvider? locationProvider,
  }) : _locationProvider =
           locationProvider ?? const GeolocatorDeviceLocationProvider() {
    WidgetsBinding.instance.addObserver(this);
    _clockTimer = Timer.periodic(const Duration(seconds: 30), (_) {
      if (!_disposed) notifyListeners();
    });
    unawaited(load());
  }

  final AttendanceRepository _attendance;
  final DeviceLocationProvider _locationProvider;
  EmployeeToday? _today;
  ApiException? _error;
  ApiException? _actionError;
  bool _canOpenLocationSettings = false;
  bool _loading = true;
  bool _acting = false;
  bool _disposed = false;
  int _requestGeneration = 0;
  Future<void>? _loadFuture;
  DateTime _schoolClockAnchor = DateTime(2000, 1, 1);
  DateTime _localAnchor = DateTime.now();
  Timer? _clockTimer;
  Timer? _capabilityRefreshTimer;
  Timer? _dayRefreshTimer;

  EmployeeToday? get today => _today;
  ApiException? get error => _error;
  ApiException? get actionError => _actionError;
  bool get canOpenLocationSettings => _canOpenLocationSettings;
  bool get loading => _loading;
  bool get acting => _acting;

  DateTime get schoolNow =>
      _schoolClockAnchor.add(DateTime.now().difference(_localAnchor));

  void clearForLogout() {
    if (_disposed) return;
    _requestGeneration++;
    _loadFuture = null;
    _today = null;
    _error = null;
    _actionError = null;
    _canOpenLocationSettings = false;
    _loading = false;
    _acting = false;
    _capabilityRefreshTimer?.cancel();
    _dayRefreshTimer?.cancel();
    notifyListeners();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (_disposed) return;
    if (state == AppLifecycleState.resumed) {
      _clockTimer ??= Timer.periodic(const Duration(seconds: 30), (_) {
        if (!_disposed) notifyListeners();
      });
      unawaited(load());
    } else {
      _clockTimer?.cancel();
      _clockTimer = null;
      _capabilityRefreshTimer?.cancel();
    }
  }

  Future<void> load({
    bool showLoading = true,
    bool clearCurrent = false,
    bool forceNew = false,
  }) {
    if (_disposed) return Future.value();
    final running = _loadFuture;
    if (!forceNew && !clearCurrent && running != null) {
      return running;
    }

    late final Future<void> operation;
    operation = _load(showLoading: showLoading, clearCurrent: clearCurrent)
        .whenComplete(() {
          if (identical(_loadFuture, operation)) {
            _loadFuture = null;
          }
        });
    _loadFuture = operation;
    return operation;
  }

  Future<void> _load({
    required bool showLoading,
    required bool clearCurrent,
  }) async {
    final generation = ++_requestGeneration;
    _capabilityRefreshTimer?.cancel();
    if (clearCurrent) _today = null;
    _loading = showLoading;
    _error = null;
    notifyListeners();

    try {
      final today = await _attendance.getEmployeeToday();
      if (_disposed || generation != _requestGeneration) return;
      _today = today;
      _error = null;
      _loading = false;
      _schoolClockAnchor = _parseSchoolClock(today);
      _localAnchor = DateTime.now();
      notifyListeners();
      _scheduleRefreshes(today);
    } on ApiException catch (error) {
      if (_disposed || generation != _requestGeneration) return;
      _error = error;
      _loading = false;
      notifyListeners();
      _ensureDayRefreshScheduled();
    } catch (_) {
      if (_disposed || generation != _requestGeneration) return;
      _error = const ApiException(
        kind: ApiErrorKind.unknown,
        safeMessage: 'Status absensi belum dapat dimuat.',
      );
      _loading = false;
      notifyListeners();
      _ensureDayRefreshScheduled();
    }
  }

  Future<EmployeeAttendanceActionOutcome?> record(
    EmployeeAttendanceAction action,
  ) async {
    if (_disposed || _acting) return null;
    final today = _today;
    if (today == null) return null;
    final capability = action == EmployeeAttendanceAction.checkIn
        ? today.checkInCapability
        : today.checkOutCapability;
    if (!capability.allowed) return null;
    _acting = true;
    _actionError = null;
    _canOpenLocationSettings = false;
    notifyListeners();

    try {
      final location = await _locationProvider.getCurrentLocation(
        radiusMeters: today.location.radiusMeters,
      );
      final status = action == EmployeeAttendanceAction.checkIn
          ? await _attendance.checkIn(location: location)
          : await _attendance.checkOut(location: location);
      if (_disposed) return null;
      _today = status;
      _error = null;
      _actionError = null;
      _schoolClockAnchor = _parseSchoolClock(status);
      _localAnchor = DateTime.now();
      notifyListeners();
      _scheduleRefreshes(status);
      await load(showLoading: false, forceNew: true);
      if (_disposed) return null;
      return EmployeeAttendanceActionOutcome(action: action, status: status);
    } on DeviceLocationException catch (error) {
      if (_disposed) return null;
      _actionError = ApiException(
        kind: ApiErrorKind.validation,
        safeMessage: error.safeMessage,
      );
      _canOpenLocationSettings = error.canOpenSettings;
      rethrow;
    } on ApiException catch (error) {
      if (_disposed) return null;
      _actionError = error;
      // POST tidak diulang otomatis. Muat ulang status agar timeout tidak
      // menawarkan pengiriman kedua sebelum hasil server diketahui.
      await load(showLoading: false, forceNew: true);
      _actionError = error;
      rethrow;
    } finally {
      if (!_disposed) {
        _acting = false;
        notifyListeners();
      }
    }
  }

  Future<void> openLocationSettings() async {
    if (_disposed) return;
    await _locationProvider.openLocationSettings();
  }

  void _scheduleRefreshes(EmployeeToday today) {
    _capabilityRefreshTimer?.cancel();

    final boundaries = <DateTime>[];
    final schedule = today.workSchedule;
    if (schedule != null) {
      void addBoundary(String? value, {required bool afterMinute}) {
        final parsed = value == null ? null : _tryParseSchoolClock(value);
        if (parsed == null) return;
        boundaries.add(
          afterMinute ? parsed.add(const Duration(minutes: 1)) : parsed,
        );
      }

      addBoundary(schedule.startCheckIn, afterMinute: false);
      // Backend membandingkan HH:mm, sehingga batas akhir tetap valid selama
      // menit tersebut. Refresh pertama setelah selesai adalah HH:mm+1 menit.
      addBoundary(schedule.endCheckIn, afterMinute: true);
      addBoundary(schedule.startCheckOut, afterMinute: false);
      addBoundary(schedule.endCheckOut, afterMinute: true);
    }

    final now = schoolNow;
    final upcomingBoundaries = boundaries
        .where((boundary) => boundary.isAfter(now))
        .toList(growable: false);
    if (upcomingBoundaries.isNotEmpty) {
      final nextBoundary = upcomingBoundaries.reduce(
        (a, b) => a.isBefore(b) ? a : b,
      );
      _capabilityRefreshTimer = Timer(nextBoundary.difference(now), () {
        if (!_disposed) unawaited(load(showLoading: false));
      });
    }

    _scheduleDayRefresh();
  }

  void _ensureDayRefreshScheduled() {
    if (_dayRefreshTimer?.isActive ?? false) return;
    _scheduleDayRefresh();
  }

  void _scheduleDayRefresh() {
    _dayRefreshTimer?.cancel();
    final now = schoolNow;
    var nextDay = DateTime(2000, 1, 1);
    while (!nextDay.isAfter(now)) {
      nextDay = nextDay.add(const Duration(days: 1));
    }
    _dayRefreshTimer = Timer(nextDay.difference(now), () {
      if (!_disposed) unawaited(load(clearCurrent: true));
    });
  }

  @override
  void dispose() {
    if (_disposed) return;
    _disposed = true;
    _requestGeneration++;
    _loadFuture = null;
    WidgetsBinding.instance.removeObserver(this);
    _clockTimer?.cancel();
    _capabilityRefreshTimer?.cancel();
    _dayRefreshTimer?.cancel();
    super.dispose();
  }
}

DateTime _parseSchoolClock(EmployeeToday today) {
  const offsetHours = {
    'Asia/Jakarta': 7,
    'Asia/Makassar': 8,
    'Asia/Jayapura': 9,
  };
  final offset = offsetHours[today.timezone];
  if (offset != null) {
    final local = today.serverTime.toUtc().add(Duration(hours: offset));
    return DateTime(
      2000,
      1,
      1,
      local.hour,
      local.minute,
      local.second,
      local.millisecond,
      local.microsecond,
    );
  }
  return _tryParseSchoolClock(today.serverTimeDisplay) ?? DateTime(2000, 1, 1);
}

DateTime? _tryParseSchoolClock(String value) {
  final parts = value.split(':');
  final hour = parts.length >= 2 ? int.tryParse(parts[0]) : null;
  final minute = parts.length >= 2 ? int.tryParse(parts[1]) : null;
  if (hour == null ||
      minute == null ||
      hour < 0 ||
      hour > 23 ||
      minute < 0 ||
      minute > 59) {
    return null;
  }
  return DateTime(2000, 1, 1, hour, minute);
}
