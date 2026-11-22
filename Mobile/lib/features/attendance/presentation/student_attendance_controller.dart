import 'dart:async';

import 'package:flutter/widgets.dart';

import '../../../core/network/api_exception.dart';
import '../data/attendance_repository.dart';
import '../models/attendance_models.dart';

class _StudentDraftSnapshot {
  const _StudentDraftSnapshot({
    required this.date,
    required this.classId,
    required this.scheduleId,
    required this.page,
    required this.selections,
  });

  final String date;
  final int classId;
  final int scheduleId;
  final int page;
  final Map<int, StudentAttendanceStatus> selections;
}

class StudentAttendanceController extends ChangeNotifier
    with WidgetsBindingObserver {
  StudentAttendanceController(this._attendance) {
    WidgetsBinding.instance.addObserver(this);
    unawaited(_loadClasses());
  }

  final AttendanceRepository _attendance;
  bool _disposed = false;
  Future<void>? _classesLoad;
  StudentClasses? get classes => _classes;
  StudentClassOption? get selectedClass => _selectedClass;
  TeachingSchedule? get selectedSchedule => _selectedSchedule;
  bool get loading => _loadingClasses;
  ApiException? get error => _classesError;
  StudentRoster? get roster => _roster;
  StudentAttendanceStatus? statusFor(int studentId) => _selections[studentId];
  int get selectionCount => _selections.length;
  ApiException? get rosterError => _rosterError;
  bool get loadingRoster => _loadingRoster;
  bool get saving => _saving;

  void _update(VoidCallback change) {
    if (_disposed) return;
    change();
    notifyListeners();
  }

  StudentClasses? _classes;
  StudentClassOption? _selectedClass;
  TeachingSchedule? _selectedSchedule;
  StudentRoster? _roster;
  final Map<int, StudentAttendanceStatus> _selections = {};
  final Map<int, String?> _savedNotes = {};
  ApiException? _classesError;
  ApiException? _rosterError;
  bool _loadingClasses = true;
  bool _loadingRoster = false;
  bool _saving = false;
  int _classesGeneration = 0;
  int _rosterGeneration = 0;
  int _page = 1;
  Timer? _dayRefreshTimer;
  bool _refreshAfterSave = false;
  _StudentDraftSnapshot? _draft;

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _requestContextRefresh();
    } else {
      _dayRefreshTimer?.cancel();
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _dayRefreshTimer?.cancel();
    _disposed = true;
    _classesGeneration++;
    _rosterGeneration++;
    super.dispose();
  }

  Future<StudentClasses> getClasses() async {
    if (_classesError != null) await retryClasses();
    while (true) {
      final load = _classesLoad;
      await load;
      if (identical(load, _classesLoad)) break;
    }
    if (_classesError != null) throw _classesError!;
    final classes = _classes;
    if (classes == null || _disposed) {
      throw const ApiException(
        kind: ApiErrorKind.unknown,
        safeMessage: 'Jadwal belum dapat dimuat.',
      );
    }
    return classes;
  }

  Future<StudentClasses> getHistoryClasses() {
    return _attendance.getStudentHistoryClasses();
  }

  Future<void> _loadClasses({int? preferredClassId, int? preferredScheduleId}) {
    final load = _fetchClasses(
      preferredClassId: preferredClassId,
      preferredScheduleId: preferredScheduleId,
    );
    _classesLoad = load;
    return load;
  }

  Future<void> _fetchClasses({
    int? preferredClassId,
    int? preferredScheduleId,
  }) async {
    if (_disposed) return;
    _rosterGeneration++;
    final draft = _draft;
    final generation = ++_classesGeneration;
    _update(() {
      _loadingClasses = true;
      _classesError = null;
    });
    try {
      final classes = await _attendance.getStudentClasses();
      if (_disposed || generation != _classesGeneration) return;
      final selectedClass = _pickClass(classes.items, preferredClassId);
      final schedule = selectedClass == null
          ? null
          : _todayScheduleById(selectedClass, preferredScheduleId) ??
                _firstTodaySchedule(selectedClass);
      final restoreDraft =
          draft != null &&
          selectedClass != null &&
          schedule != null &&
          draft.date == classes.date &&
          draft.classId == selectedClass.id &&
          draft.scheduleId == schedule.id;
      final targetPage = restoreDraft ? draft.page : 1;
      _update(() {
        _classes = classes;
        _selectedClass = selectedClass;
        _selectedSchedule = schedule;
        _roster = null;
        _selections.clear();
        _savedNotes.clear();
        _page = targetPage;
        _loadingClasses = false;
        if (!restoreDraft) _draft = null;
      });
      _scheduleDayRefresh(classes);
      if (schedule != null) {
        unawaited(loadRoster(schedule: schedule, page: targetPage));
      }
    } on ApiException catch (error) {
      if (_disposed || generation != _classesGeneration) return;
      _update(() {
        _loadingClasses = false;
        _classesError = error;
      });
    }
  }

  StudentClassOption? _pickClass(
    List<StudentClassOption> classes,
    int? preferredClassId,
  ) {
    if (classes.isEmpty) return null;
    if (preferredClassId != null) {
      for (final option in classes) {
        if (option.id == preferredClassId) return option;
      }
    }
    for (final option in classes) {
      if (_firstTodaySchedule(option) != null) return option;
    }
    return classes.first;
  }

  TeachingSchedule? _firstTodaySchedule(StudentClassOption option) {
    for (final schedule in option.schedules) {
      if (schedule.isScheduledToday) return schedule;
    }
    return null;
  }

  TeachingSchedule? _todayScheduleById(
    StudentClassOption option,
    int? scheduleId,
  ) {
    if (scheduleId == null) return null;
    for (final schedule in option.schedules) {
      if (schedule.id == scheduleId && schedule.isScheduledToday) {
        return schedule;
      }
    }
    return null;
  }

  void _requestContextRefresh() {
    if (_disposed) return;
    if (_saving) {
      _refreshAfterSave = true;
      return;
    }
    unawaited(
      _loadClasses(
        preferredClassId: _selectedClass?.id,
        preferredScheduleId: _selectedSchedule?.id,
      ),
    );
  }

  _StudentDraftSnapshot? _captureDraft() {
    final classes = _classes;
    final selectedClass = _selectedClass;
    final selectedSchedule = _selectedSchedule;
    if (classes == null || selectedClass == null || selectedSchedule == null) {
      return null;
    }
    return _StudentDraftSnapshot(
      date: classes.date,
      classId: selectedClass.id,
      scheduleId: selectedSchedule.id,
      page: _page,
      selections: Map<int, StudentAttendanceStatus>.of(_selections),
    );
  }

  Future<void> retryClasses() {
    return _loadClasses(
      preferredClassId: _selectedClass?.id,
      preferredScheduleId: _selectedSchedule?.id,
    );
  }

  Map<int, StudentAttendanceStatus>? _draftSelectionsFor(
    TeachingSchedule schedule,
    int page,
  ) {
    final draft = _draft;
    if (draft == null ||
        draft.date != _classes?.date ||
        draft.classId != _selectedClass?.id ||
        draft.scheduleId != schedule.id ||
        draft.page != page) {
      return null;
    }
    return draft.selections;
  }

  Future<void> retryRoster(TeachingSchedule schedule) {
    return loadRoster(schedule: schedule, page: _page);
  }

  void _scheduleDayRefresh(StudentClasses classes) {
    _dayRefreshTimer?.cancel();
    final date = DateTime.tryParse(classes.date);
    if (date == null) return;
    final timezoneOffset = switch (classes.timezone) {
      'Asia/Jakarta' => const Duration(hours: 7),
      'Asia/Makassar' => const Duration(hours: 8),
      'Asia/Jayapura' => const Duration(hours: 9),
      _ => Duration.zero,
    };
    final schoolNow = classes.serverTime.toUtc().add(timezoneOffset);
    final nextMidnight = DateTime.utc(date.year, date.month, date.day + 1);
    var delay = nextMidnight.difference(schoolNow);
    if (delay <= Duration.zero) delay = const Duration(seconds: 1);
    _dayRefreshTimer = Timer(
      delay + const Duration(seconds: 1),
      _requestContextRefresh,
    );
  }

  Future<void> selectClass(int? classId) async {
    if (_saving || classId == null || classId == _selectedClass?.id) return;
    StudentClassOption? selected;
    for (final option in _classes?.items ?? const <StudentClassOption>[]) {
      if (option.id == classId) {
        selected = option;
        break;
      }
    }
    if (selected == null) return;
    final schedule = _firstTodaySchedule(selected);
    _update(() {
      _selectedClass = selected;
      _selectedSchedule = schedule;
      _roster = null;
      _rosterError = null;
      _selections.clear();
      _savedNotes.clear();
      _page = 1;
      _draft = null;
    });
    if (schedule != null) {
      await loadRoster(schedule: schedule, page: 1);
    }
  }

  Future<void> selectSchedule(int? scheduleId) async {
    if (_saving || scheduleId == null || scheduleId == _selectedSchedule?.id) {
      return;
    }
    TeachingSchedule? selected;
    for (final schedule
        in _selectedClass?.schedules ?? const <TeachingSchedule>[]) {
      if (schedule.id == scheduleId && schedule.isScheduledToday) {
        selected = schedule;
        break;
      }
    }
    if (selected == null) return;
    _update(() {
      _selectedSchedule = selected;
      _roster = null;
      _rosterError = null;
      _selections.clear();
      _savedNotes.clear();
      _page = 1;
      _draft = null;
    });
    await loadRoster(schedule: selected, page: 1);
  }

  Future<void> loadRoster({
    required TeachingSchedule schedule,
    required int page,
  }) async {
    final date = _classes?.date;
    if (_disposed || date == null || _selectedSchedule?.id != schedule.id) {
      return;
    }
    final generation = ++_rosterGeneration;
    _update(() {
      if (_draft != null && _draftSelectionsFor(schedule, page) == null) {
        _draft = null;
      }
      _loadingRoster = true;
      _rosterError = null;
      _page = page;
      _selections.clear();
      _savedNotes.clear();
    });
    try {
      final roster = await _attendance.getStudentRoster(
        scheduleId: schedule.id,
        date: date,
        page: page,
      );
      if (_disposed ||
          generation != _rosterGeneration ||
          _selectedSchedule?.id != schedule.id ||
          _classes?.date != date) {
        return;
      }
      _update(() {
        _roster = roster;
        _loadingRoster = false;
        final visibleStudentIds = roster.items
            .map((entry) => entry.studentId)
            .toSet();
        for (final entry in roster.items) {
          final status = StudentAttendanceStatus.fromApi(entry.saved?.status);
          if (status != null) _selections[entry.studentId] = status;
          if (entry.saved != null) {
            _savedNotes[entry.studentId] = entry.saved!.note;
          }
        }
        final preservedSelections = _draftSelectionsFor(schedule, page);
        if (preservedSelections != null) {
          for (final studentId in visibleStudentIds) {
            _selections.remove(studentId);
          }
          for (final entry in preservedSelections.entries) {
            if (visibleStudentIds.contains(entry.key)) {
              _selections[entry.key] = entry.value;
            }
          }
        }
      });
    } on ApiException catch (error) {
      if (_disposed ||
          generation != _rosterGeneration ||
          _selectedSchedule?.id != schedule.id ||
          _classes?.date != date) {
        return;
      }
      _update(() {
        _loadingRoster = false;
        _rosterError = error;
      });
    }
  }

  void setStatus(int studentId, StudentAttendanceStatus status) {
    _update(() {
      if (_selections[studentId] == status) {
        _selections.remove(studentId);
      } else {
        _selections[studentId] = status;
      }
      // Keep user intent independently of the roster, including an empty
      // selection after deselecting. Fetches and retries never consume it.
      _draft = _captureDraft();
    });
  }

  Future<String?> save() async {
    final schedule = _selectedSchedule;
    final date = _classes?.date;
    if (_disposed || _saving || schedule == null || date == null) return null;
    if (_selections.isEmpty) {
      return 'Pilih status minimal satu siswa sebelum menyimpan.';
    }
    _update(() => _saving = true);
    try {
      final result = await _attendance.saveStudentAttendance(
        scheduleId: schedule.id,
        date: date,
        entries: [
          for (final entry in _selections.entries)
            StudentAttendanceEntryInput(
              studentId: entry.key,
              status: entry.value.apiValue,
              note: _savedNotes[entry.key],
            ),
        ],
      );
      if (_disposed) return null;
      _draft = null;
      await loadRoster(schedule: schedule, page: _page);
      if (_disposed) return null;
      return '${result.entryCount} status tersimpan '
          '(${result.created} baru, ${result.unchanged} sudah sama).';
    } on ApiException catch (error) {
      if (_disposed) return null;
      await loadRoster(schedule: schedule, page: _page);
      if (_disposed) return null;
      return error.safeMessage;
    } finally {
      if (!_disposed) {
        _update(() => _saving = false);
        if (_refreshAfterSave) {
          _refreshAfterSave = false;
          _requestContextRefresh();
        }
      }
    }
  }
}
