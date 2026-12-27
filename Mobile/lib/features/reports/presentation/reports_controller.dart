import 'dart:async';

import 'package:flutter/widgets.dart';

import '../../../core/network/api_exception.dart';
import '../data/reports_repository.dart';
import '../models/report_models.dart';

class ReportsController extends ChangeNotifier with WidgetsBindingObserver {
  ReportsController(this._reports) {
    WidgetsBinding.instance.addObserver(this);
    unawaited(load());
  }

  final ReportsRepository _reports;
  ReportSummary? _report;
  ApiException? _error;
  bool _loading = true;
  bool _refreshing = false;
  bool _forbidden = false;
  bool _showingPrevious = false;
  bool _disposed = false;
  int _generation = 0;
  Future<void>? _loadFuture;
  String? _loadRequestKey;
  int? _selectedClassId;
  int? _selectedScheduleId;
  Timer? _dayRefreshTimer;

  ReportSummary? get report => _report;
  ApiException? get error => _error;
  bool get loading => _loading;
  bool get refreshing => _refreshing;
  bool get forbidden => _forbidden;
  bool get showingPrevious => _showingPrevious;
  DateTime? get lastSuccessfulAt => _report?.updatedAt;

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (_disposed) return;
    if (state == AppLifecycleState.resumed) {
      unawaited(load(showLoading: false));
    } else {
      _dayRefreshTimer?.cancel();
    }
  }

  Future<void> load({
    bool showLoading = true,
    int? classId,
    int? scheduleId,
    bool forceNew = false,
  }) {
    if (_disposed || _forbidden) return Future.value();
    final running = _loadFuture;
    if (!forceNew && running != null && classId == null && scheduleId == null) {
      return running;
    }

    final preserveSelection = _reportMatchesCurrentSchoolDate();
    final requestedClassId =
        classId ?? (preserveSelection ? _selectedClassId : null);
    final requestedScheduleId =
        scheduleId ?? (preserveSelection ? _selectedScheduleId : null);
    final requestKey =
        '${requestedClassId ?? '-'}:${requestedScheduleId ?? '-'}';
    if (!forceNew && running != null && requestKey == _loadRequestKey) {
      return running;
    }

    late final Future<void> operation;
    operation =
        _loadOnce(
          showLoading: showLoading,
          classId: requestedClassId,
          scheduleId: requestedScheduleId,
        ).whenComplete(() {
          if (identical(_loadFuture, operation)) {
            _loadFuture = null;
            _loadRequestKey = null;
          }
        });
    _loadFuture = operation;
    _loadRequestKey = requestKey;
    return operation;
  }

  Future<void> _loadOnce({
    required bool showLoading,
    required int? classId,
    required int? scheduleId,
  }) async {
    final generation = ++_generation;
    _dayRefreshTimer?.cancel();
    _error = null;
    if (_report == null) {
      _loading = showLoading;
      _refreshing = false;
    } else {
      _refreshing = true;
      _loading = false;
    }
    notifyListeners();

    try {
      final report = await _reports.getSummary(
        classId: classId,
        scheduleId: scheduleId,
      );
      if (_disposed || generation != _generation) return;
      _report = report;
      _error = null;
      _loading = false;
      _refreshing = false;
      _showingPrevious = false;
      _forbidden = false;
      _selectedClassId = report.studentAttendance.subjects.selectedClass?.id;
      _selectedScheduleId =
          report.studentAttendance.subjects.selectedSchedule?.id;
      notifyListeners();
      _scheduleDayRefresh(report);
    } on ApiException catch (error) {
      if (_disposed || generation != _generation) return;
      _handleFailure(error);
    } catch (_) {
      if (_disposed || generation != _generation) return;
      _handleFailure(
        const ApiException(
          kind: ApiErrorKind.unknown,
          safeMessage: 'Laporan sekolah belum dapat dimuat.',
        ),
      );
    }
  }

  Future<void> refresh() => load(showLoading: false);

  Future<void> selectContext({
    required int classId,
    required int scheduleId,
  }) async {
    if (_disposed || _forbidden) return;
    final current = _report;
    if (current == null) return;
    if (_reportMatchesCurrentSchoolDate() &&
        current.studentAttendance.subjects.selectedClass?.id == classId &&
        current.studentAttendance.subjects.selectedSchedule?.id == scheduleId) {
      return;
    }
    await load(showLoading: false, classId: classId, scheduleId: scheduleId);
  }

  void markForbidden() {
    if (_disposed || _forbidden) return;
    _generation++;
    _loadFuture = null;
    _loadRequestKey = null;
    _dayRefreshTimer?.cancel();
    _report = null;
    _error = const ApiException(
      kind: ApiErrorKind.forbidden,
      statusCode: 403,
      safeMessage: 'Akses laporan sudah tidak tersedia.',
    );
    _forbidden = true;
    _showingPrevious = false;
    _loading = false;
    _refreshing = false;
    _selectedClassId = null;
    _selectedScheduleId = null;
    notifyListeners();
  }

  void _handleFailure(ApiException error) {
    _error = error;
    _loading = false;
    _refreshing = false;
    if (error.kind == ApiErrorKind.forbidden) {
      _forbidden = true;
      _report = null;
      _showingPrevious = false;
      _selectedClassId = null;
      _selectedScheduleId = null;
      _dayRefreshTimer?.cancel();
    } else {
      _showingPrevious = _report != null;
      final report = _report;
      if (report != null) _scheduleDayRefresh(report);
    }
    notifyListeners();
  }

  void _scheduleDayRefresh(ReportSummary report) {
    _dayRefreshTimer?.cancel();
    final date = DateTime.tryParse(report.date);
    if (date == null) return;
    final offset = switch (report.timezone) {
      'Asia/Jakarta' => const Duration(hours: 7),
      'Asia/Makassar' => const Duration(hours: 8),
      'Asia/Jayapura' => const Duration(hours: 9),
      _ => Duration.zero,
    };
    final schoolNow = DateTime.now().toUtc().add(offset);
    final nextMidnight = DateTime.utc(
      schoolNow.year,
      schoolNow.month,
      schoolNow.day + 1,
    );
    var delay = nextMidnight.difference(schoolNow);
    if (delay <= Duration.zero) delay = const Duration(seconds: 1);
    _dayRefreshTimer = Timer(
      delay + const Duration(seconds: 1),
      () => unawaited(load(showLoading: false, forceNew: true)),
    );
  }

  bool _reportMatchesCurrentSchoolDate() {
    final report = _report;
    if (report == null) return false;
    final offset = switch (report.timezone) {
      'Asia/Jakarta' => const Duration(hours: 7),
      'Asia/Makassar' => const Duration(hours: 8),
      'Asia/Jayapura' => const Duration(hours: 9),
      _ => Duration.zero,
    };
    final now = DateTime.now().toUtc().add(offset);
    final currentDate =
        '${now.year.toString().padLeft(4, '0')}-'
        '${now.month.toString().padLeft(2, '0')}-'
        '${now.day.toString().padLeft(2, '0')}';
    return report.date == currentDate;
  }

  @override
  void dispose() {
    if (_disposed) return;
    _disposed = true;
    _generation++;
    _loadFuture = null;
    _loadRequestKey = null;
    WidgetsBinding.instance.removeObserver(this);
    _dayRefreshTimer?.cancel();
    super.dispose();
  }
}
