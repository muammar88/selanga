import 'dart:async';

import 'package:flutter/widgets.dart';

import '../../../core/network/api_exception.dart';
import '../data/attendance_repository.dart';
import '../models/attendance_models.dart';

class StudentAttendanceController extends ChangeNotifier
    with WidgetsBindingObserver {
  StudentAttendanceController(this._attendance) {
    WidgetsBinding.instance.addObserver(this);
    unawaited(loadOptions());
  }

  final AttendanceRepository _attendance;
  bool _disposed = false;
  bool _loading = true;
  bool _scanning = false;
  bool _scanInFlight = false;
  int _optionsGeneration = 0;
  int _scanContextGeneration = 0;
  Future<void>? _optionsLoadFuture;
  Timer? _dayRefreshTimer;
  String? _activePayload;
  String? _lastCompletedPayload;
  DateTime? _lastCompletedPayloadAt;
  final List<String> _pendingPayloads = [];

  StudentScanOptions? _options;
  StudentAttendanceCategory? _selectedCategory;
  StudentGeneralType? _selectedGeneralType;
  StudentScanSchedule? _selectedSchedule;
  ApiException? _optionsError;
  String? _scanFeedback;
  StudentScanResult? _latestScan;
  final List<StudentScanResult> _recentScans = [];

  StudentScanOptions? get options => _options;
  StudentAttendanceCategory? get selectedCategory => _selectedCategory;
  StudentGeneralType? get selectedGeneralType => _selectedGeneralType;
  StudentScanSchedule? get selectedSchedule => _selectedSchedule;
  ApiException? get error => _optionsError;
  bool get loading => _loading;
  bool get scanning => _scanning;
  bool get scanInFlight => _scanInFlight;
  int get pendingScanCount => _pendingPayloads.length;
  String? get scanFeedback => _scanFeedback;
  StudentScanResult? get latestScan => _latestScan;
  List<StudentScanResult> get recentScans =>
      List<StudentScanResult>.unmodifiable(_recentScans);

  bool get hasSelectedContext {
    if (_selectedCategory == StudentAttendanceCategory.umum) {
      return _selectedGeneralType != null;
    }
    if (_selectedCategory == StudentAttendanceCategory.mataPelajaran) {
      return _selectedSchedule != null;
    }
    return false;
  }

  bool get canStartScan =>
      !_loading &&
      !_scanInFlight &&
      (_options?.canScan ?? false) &&
      hasSelectedContext &&
      !_scanning;

  bool get canChangeContext => !_scanInFlight;

  String? get selectedContextLabel {
    if (_selectedCategory == StudentAttendanceCategory.umum) {
      return _selectedGeneralType?.name;
    }
    if (_selectedCategory == StudentAttendanceCategory.mataPelajaran) {
      return _selectedSchedule?.contextLabel;
    }
    return null;
  }

  void _update(VoidCallback change, {bool notify = true}) {
    if (_disposed) return;
    change();
    if (notify) notifyListeners();
  }

  void _clearScanQueue() {
    _activePayload = null;
    _lastCompletedPayload = null;
    _lastCompletedPayloadAt = null;
    _pendingPayloads.clear();
  }

  Future<void> loadOptions({
    bool preserveSelection = false,
    String? feedbackAfterLoad,
    bool forceNew = false,
  }) {
    if (_disposed) return Future.value();
    final running = _optionsLoadFuture;
    if (!forceNew && running != null) return running;

    late final Future<void> operation;
    operation =
        _loadOptionsOnce(
          preserveSelection: preserveSelection,
          feedbackAfterLoad: feedbackAfterLoad,
        ).whenComplete(() {
          if (identical(_optionsLoadFuture, operation)) {
            _optionsLoadFuture = null;
          }
        });
    _optionsLoadFuture = operation;
    return operation;
  }

  Future<void> _loadOptionsOnce({
    required bool preserveSelection,
    required String? feedbackAfterLoad,
  }) async {
    final generation = ++_optionsGeneration;
    final previousDate = _options?.date;
    final previousCategory = _selectedCategory;
    final previousGeneralTypeId = _selectedGeneralType?.id;
    final previousScheduleId = _selectedSchedule?.id;
    _update(() {
      _loading = true;
      _optionsError = null;
    });
    try {
      final options = await _attendance.getStudentScanOptions();
      if (_disposed || generation != _optionsGeneration) return;
      final keepSelection =
          preserveSelection && previousDate == options.date && options.canScan;
      StudentAttendanceCategory? category = keepSelection
          ? previousCategory
          : null;
      StudentGeneralType? generalType;
      StudentScanSchedule? schedule;
      if (category == StudentAttendanceCategory.umum) {
        for (final item in options.generalTypes) {
          if (item.id == previousGeneralTypeId) {
            generalType = item;
            break;
          }
        }
      } else if (category == StudentAttendanceCategory.mataPelajaran) {
        for (final item in options.schedules) {
          if (item.id == previousScheduleId) {
            schedule = item;
            break;
          }
        }
      }
      if (category == StudentAttendanceCategory.umum && generalType == null) {
        category = null;
      }
      if (category == StudentAttendanceCategory.mataPelajaran &&
          schedule == null) {
        category = null;
      }
      _scanContextGeneration++;
      _clearScanQueue();
      _update(() {
        _options = options;
        _selectedCategory = category;
        _selectedGeneralType = generalType;
        _selectedSchedule = schedule;
        _scanning = false;
        _scanInFlight = false;
        _scanFeedback = feedbackAfterLoad;
        _latestScan = null;
        _loading = false;
      });
      _scheduleDayRefresh(options);
    } on ApiException catch (error) {
      if (_disposed || generation != _optionsGeneration) return;
      _scanContextGeneration++;
      _clearScanQueue();
      _update(() {
        _loading = false;
        _scanning = false;
        _scanInFlight = false;
        _optionsError = error;
        if (feedbackAfterLoad != null) {
          _scanFeedback = feedbackAfterLoad;
        }
      });
    }
  }

  Future<void> retryOptions() => loadOptions(preserveSelection: true);

  void selectCategory(StudentAttendanceCategory? category) {
    if (!canChangeContext || category == _selectedCategory) return;
    _scanContextGeneration++;
    _clearScanQueue();
    _update(() {
      _selectedCategory = category;
      _selectedGeneralType = null;
      _selectedSchedule = null;
      _scanning = false;
      _scanFeedback = null;
      _latestScan = null;
    });
  }

  void selectGeneralType(int? id) {
    if (!canChangeContext ||
        _selectedCategory != StudentAttendanceCategory.umum) {
      return;
    }
    StudentGeneralType? selected;
    for (final item in _options?.generalTypes ?? const []) {
      if (item.id == id) {
        selected = item;
        break;
      }
    }
    if (selected == null && id != null) return;
    if (selected?.id == _selectedGeneralType?.id) return;
    _scanContextGeneration++;
    _clearScanQueue();
    _update(() {
      _selectedGeneralType = selected;
      _scanning = false;
      _scanFeedback = null;
      _latestScan = null;
    });
  }

  void selectSchedule(int? id) {
    if (!canChangeContext ||
        _selectedCategory != StudentAttendanceCategory.mataPelajaran) {
      return;
    }
    StudentScanSchedule? selected;
    for (final item in _options?.schedules ?? const []) {
      if (item.id == id) {
        selected = item;
        break;
      }
    }
    if (selected == null && id != null) return;
    if (selected?.id == _selectedSchedule?.id) return;
    _scanContextGeneration++;
    _clearScanQueue();
    _update(() {
      _selectedSchedule = selected;
      _scanning = false;
      _scanFeedback = null;
      _latestScan = null;
    });
  }

  void startScan() {
    if (!canStartScan) return;
    _scanContextGeneration++;
    _clearScanQueue();
    _update(() {
      _scanning = true;
      _scanFeedback = null;
      _latestScan = null;
    });
  }

  void stopScan({bool notify = true}) {
    if (!_scanning) return;
    _scanContextGeneration++;
    _clearScanQueue();
    _update(() {
      _scanning = false;
      _scanInFlight = false;
    }, notify: notify);
  }

  void reportScannerError(String message) {
    _scanContextGeneration++;
    _clearScanQueue();
    _update(() {
      _scanning = false;
      _scanInFlight = false;
      _scanFeedback = message;
    });
  }

  Future<void> handleScannedPayload(String payload) async {
    final options = _options;
    final value = payload.trim();
    if (_disposed ||
        !_scanning ||
        options == null ||
        !options.canScan ||
        value.isEmpty ||
        !hasSelectedContext) {
      return;
    }

    final now = DateTime.now();
    if (_lastCompletedPayload == value &&
        _lastCompletedPayloadAt != null &&
        now.difference(_lastCompletedPayloadAt!) < const Duration(seconds: 3)) {
      return;
    }
    if (_scanInFlight) {
      if (value == _activePayload || _pendingPayloads.contains(value)) return;
      if (_pendingPayloads.length >= 20) {
        _update(() {
          _scanFeedback =
              'Antrean scan penuh. Tunggu request berjalan selesai.';
        });
        return;
      }
      _pendingPayloads.add(value);
      _update(() {});
      return;
    }

    await _processScannedPayload(value, _scanContextGeneration);
  }

  Future<void> _processScannedPayload(String value, int generation) async {
    if (_disposed ||
        generation != _scanContextGeneration ||
        !_scanning ||
        !hasSelectedContext) {
      return;
    }
    final category = _selectedCategory;
    final generalType = _selectedGeneralType;
    final schedule = _selectedSchedule;
    final options = _options;
    if (category == null ||
        options == null ||
        !options.canScan ||
        options.academicYear == null) {
      return;
    }
    final expectedDate = options.date;
    final expectedAcademicYear = options.academicYear!.id;
    _activePayload = value;
    _update(() {
      _scanInFlight = true;
      _latestScan = null;
      _scanFeedback = 'Mengirim data kehadiran...';
    });
    try {
      final result = await _attendance.scanStudentAttendance(
        category: category,
        qrPayload: value,
        date: expectedDate,
        academicYearId: expectedAcademicYear,
        generalTypeId: category == StudentAttendanceCategory.umum
            ? generalType?.id
            : null,
        scheduleId: category == StudentAttendanceCategory.mataPelajaran
            ? schedule?.id
            : null,
      );
      if (_disposed ||
          generation != _scanContextGeneration ||
          !_scanning ||
          _options?.date != expectedDate ||
          _options?.academicYear?.id != expectedAcademicYear) {
        return;
      }
      _update(() {
        _latestScan = result;
        _lastCompletedPayload = value;
        _lastCompletedPayloadAt = DateTime.now();
        if (result.isNew) {
          _scanFeedback = result.recordedTime == null
              ? '${result.studentName} tercatat Hadir.'
              : '${result.studentName} tercatat Hadir pukul '
                    '${result.recordedTime}.';
        } else {
          _scanFeedback = result.recordedTime == null
              ? '${result.studentName} sudah tercatat. Waktu scan historis '
                    'tidak tersedia.'
              : '${result.studentName} sudah tercatat pukul '
                    '${result.recordedTime}.';
        }
        _recentScans.insert(0, result);
        if (_recentScans.length > 25) _recentScans.removeLast();
      });
    } on ApiException catch (error) {
      if (_disposed || generation != _scanContextGeneration) return;
      final requiresRefresh = _requiresContextRefresh(error.safeMessage);
      _update(() {
        _latestScan = null;
        _lastCompletedPayload = null;
        _lastCompletedPayloadAt = null;
        _scanFeedback = error.safeMessage;
        if (requiresRefresh) {
          _scanning = false;
          if (_selectedCategory == StudentAttendanceCategory.umum) {
            _selectedGeneralType = null;
          } else if (_selectedCategory ==
              StudentAttendanceCategory.mataPelajaran) {
            _selectedSchedule = null;
          }
          _clearScanQueue();
        }
      });
      if (requiresRefresh) {
        unawaited(
          loadOptions(feedbackAfterLoad: error.safeMessage, forceNew: true),
        );
      }
    } finally {
      if (!_disposed && generation == _scanContextGeneration) {
        _activePayload = null;
        _update(() => _scanInFlight = false);
        _startNextQueuedScan(generation);
      }
    }
  }

  void _startNextQueuedScan(int generation) {
    if (_disposed ||
        generation != _scanContextGeneration ||
        !_scanning ||
        _pendingPayloads.isEmpty) {
      return;
    }
    final next = _pendingPayloads.removeAt(0);
    unawaited(_processScannedPayload(next, generation));
  }

  Future<StudentClasses> getHistoryClasses() {
    return _attendance.getStudentHistoryClasses();
  }

  Future<StudentHistoryOptions> getHistoryOptions() {
    return _attendance.getStudentHistoryOptions();
  }

  Future<StudentGeneralHistory> getGeneralHistory({
    String? month,
    int? academicYearId,
    int page = 1,
    int limit = 20,
  }) {
    return _attendance.getStudentGeneralHistory(
      month: month,
      academicYearId: academicYearId,
      page: page,
      limit: limit,
    );
  }

  bool _requiresContextRefresh(String message) {
    final normalized = message.toLowerCase();
    return normalized.contains('tahun ajaran aktif') ||
        normalized.contains('jadwal absensi umum tidak tersedia') ||
        normalized.contains('jadwal tidak tersedia') ||
        normalized.contains('jenis absensi umum tidak tersedia') ||
        normalized.contains('tanggal sekolah');
  }

  void _scheduleDayRefresh(StudentScanOptions options) {
    _dayRefreshTimer?.cancel();
    final date = DateTime.tryParse(options.date);
    if (date == null) return;
    final offset = switch (options.timezone) {
      'Asia/Jakarta' => const Duration(hours: 7),
      'Asia/Makassar' => const Duration(hours: 8),
      'Asia/Jayapura' => const Duration(hours: 9),
      _ => Duration.zero,
    };
    final schoolNow = options.serverTime.toUtc().add(offset);
    final nextMidnight = DateTime.utc(date.year, date.month, date.day + 1);
    var delay = nextMidnight.difference(schoolNow);
    if (delay <= Duration.zero) delay = const Duration(seconds: 1);
    _dayRefreshTimer = Timer(
      delay + const Duration(seconds: 1),
      () => unawaited(loadOptions(forceNew: true)),
    );
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      unawaited(loadOptions(preserveSelection: true));
      return;
    }
    _dayRefreshTimer?.cancel();
    if (_scanning || _scanInFlight) {
      _scanContextGeneration++;
      _clearScanQueue();
      _update(() {
        _scanning = false;
        _scanInFlight = false;
      });
    }
  }

  @override
  void dispose() {
    if (_disposed) return;
    WidgetsBinding.instance.removeObserver(this);
    _dayRefreshTimer?.cancel();
    _disposed = true;
    _optionsGeneration++;
    _scanContextGeneration++;
    _optionsLoadFuture = null;
    _clearScanQueue();
    super.dispose();
  }
}
