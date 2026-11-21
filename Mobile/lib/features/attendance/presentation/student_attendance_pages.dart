import 'dart:async';

import 'package:flutter/material.dart';

import '../../../core/network/api_exception.dart';
import '../data/attendance_repository.dart';
import '../models/attendance_models.dart';
import 'attendance_ui.dart';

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

class StudentAttendancePage extends StatefulWidget {
  const StudentAttendancePage({super.key, required this.attendance});

  final AttendanceRepository attendance;

  @override
  State<StudentAttendancePage> createState() => _StudentAttendancePageState();
}

class _StudentAttendancePageState extends State<StudentAttendancePage>
    with WidgetsBindingObserver {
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
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    unawaited(_loadClasses());
  }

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
    super.dispose();
  }

  Future<void> _loadClasses({
    int? preferredClassId,
    int? preferredScheduleId,
  }) async {
    _dayRefreshTimer?.cancel();
    final draft = _draft;
    final generation = ++_classesGeneration;
    setState(() {
      _loadingClasses = true;
      _classesError = null;
    });
    try {
      final classes = await widget.attendance.getStudentClasses();
      if (!mounted || generation != _classesGeneration) return;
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
      setState(() {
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
      if (schedule != null) {
        await _loadRoster(schedule: schedule, page: targetPage);
      }
      _scheduleDayRefresh(classes);
    } on ApiException catch (error) {
      if (!mounted || generation != _classesGeneration) return;
      setState(() {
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
    if (!mounted) return;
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

  Future<void> _retryClasses() {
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

  Future<void> _retryRoster(TeachingSchedule schedule) {
    return _loadRoster(schedule: schedule, page: _page);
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

  Future<void> _selectClass(int? classId) async {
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
    setState(() {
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
      await _loadRoster(schedule: schedule, page: 1);
    }
  }

  Future<void> _selectSchedule(int? scheduleId) async {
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
    setState(() {
      _selectedSchedule = selected;
      _roster = null;
      _rosterError = null;
      _selections.clear();
      _savedNotes.clear();
      _page = 1;
      _draft = null;
    });
    await _loadRoster(schedule: selected, page: 1);
  }

  Future<void> _loadRoster({
    required TeachingSchedule schedule,
    required int page,
  }) async {
    final date = _classes?.date;
    if (date == null || _selectedSchedule?.id != schedule.id) return;
    final generation = ++_rosterGeneration;
    setState(() {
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
      final roster = await widget.attendance.getStudentRoster(
        scheduleId: schedule.id,
        date: date,
        page: page,
      );
      if (!mounted ||
          generation != _rosterGeneration ||
          _selectedSchedule?.id != schedule.id ||
          _classes?.date != date) {
        return;
      }
      setState(() {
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
      if (!mounted ||
          generation != _rosterGeneration ||
          _selectedSchedule?.id != schedule.id ||
          _classes?.date != date) {
        return;
      }
      setState(() {
        _loadingRoster = false;
        _rosterError = error;
      });
    }
  }

  void _setStatus(int studentId, StudentAttendanceStatus status) {
    setState(() {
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

  Future<void> _save() async {
    final schedule = _selectedSchedule;
    final date = _classes?.date;
    if (_saving || schedule == null || date == null) return;
    if (_selections.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Pilih status minimal satu siswa sebelum menyimpan.'),
        ),
      );
      return;
    }
    setState(() => _saving = true);
    try {
      final result = await widget.attendance.saveStudentAttendance(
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
      _draft = null;
      await _loadRoster(schedule: schedule, page: _page);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            '${result.entryCount} status tersimpan '
            '(${result.created} baru, ${result.unchanged} sudah sama).',
          ),
        ),
      );
    } on ApiException catch (error) {
      if (!mounted) return;
      await _loadRoster(schedule: schedule, page: _page);
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(error.safeMessage)));
    } finally {
      if (mounted) {
        setState(() => _saving = false);
        if (_refreshAfterSave) {
          _refreshAfterSave = false;
          _requestContextRefresh();
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final classes = _classes;
    final selectedClass = _selectedClass;
    final selectedSchedule = _selectedSchedule;
    final todaySchedules =
        selectedClass?.schedules
            .where((schedule) => schedule.isScheduledToday)
            .toList(growable: false) ??
        const <TeachingSchedule>[];
    final totalPages = _roster == null
        ? 1
        : (_roster!.total / _roster!.limit).ceil().clamp(1, 9999).toInt();

    return AttendancePageScroll(
      pageKey: const Key('dashboard-student-attendance'),
      children: [
        if (_loadingClasses)
          const AttendanceLoadingCard(
            key: Key('student-classes-loading'),
            message: 'Memuat kelas dan jadwal mengajar...',
          )
        else if (_classesError != null)
          AttendanceErrorCard(
            key: const Key('student-classes-error'),
            error: _classesError!,
            onRetry: () => unawaited(_retryClasses()),
          )
        else if (classes == null || classes.items.isEmpty)
          const AttendanceEmptyCard(
            key: Key('student-classes-empty'),
            icon: Icons.school_outlined,
            title: 'Belum ada jadwal mengajar',
            message:
                'Akun ini belum memiliki penugasan kelas. Hubungi admin '
                'sekolah jika jadwal seharusnya sudah tersedia.',
          )
        else ...[
          AttendanceSurfaceCard(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                LayoutBuilder(
                  builder: (context, constraints) {
                    final vertical =
                        constraints.maxWidth < 320 ||
                        MediaQuery.textScalerOf(context).scale(1) > 1.3;
                    final classFilter = AttendanceFilterField<int>(
                      key: const Key('student-class-filter'),
                      label: 'Kelas',
                      value: selectedClass?.id,
                      enabled: !_saving,
                      items: [
                        for (final option in classes.items)
                          DropdownMenuItem(
                            value: option.id,
                            child: Text(
                              option.label,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                      ],
                      onChanged: (value) => unawaited(_selectClass(value)),
                    );
                    final dateFilter = AttendanceStaticFilter(
                      label: 'Tanggal',
                      value: formatAttendanceApiDate(classes.date),
                      icon: Icons.calendar_today_outlined,
                    );
                    if (vertical) {
                      return Column(
                        children: [
                          classFilter,
                          const SizedBox(height: 10),
                          dateFilter,
                        ],
                      );
                    }
                    return Row(
                      children: [
                        Expanded(child: classFilter),
                        const SizedBox(width: 10),
                        Expanded(child: dateFilter),
                      ],
                    );
                  },
                ),
                if (todaySchedules.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  AttendanceFilterField<int>(
                    key: const Key('student-schedule-filter'),
                    label: 'Jadwal hari ini',
                    value: selectedSchedule?.id,
                    enabled: !_saving,
                    items: [
                      for (final schedule in todaySchedules)
                        DropdownMenuItem(
                          value: schedule.id,
                          child: Text(
                            _scheduleLabel(schedule),
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                    ],
                    onChanged: (value) => unawaited(_selectSchedule(value)),
                  ),
                ],
                if (selectedSchedule != null) ...[
                  const SizedBox(height: 12),
                  _StatusLegend(entries: _roster?.items ?? const []),
                ],
              ],
            ),
          ),
          const SizedBox(height: 14),
          if (todaySchedules.isEmpty)
            AttendanceEmptyCard(
              key: const Key('student-schedule-empty'),
              icon: Icons.free_cancellation_outlined,
              title: 'Tidak ada jadwal hari ini',
              message:
                  'Kelas ${selectedClass?.label ?? ''} tidak memiliki jadwal '
                  'mengajar pada ${classes.weekday}. Pilih kelas lain atau '
                  'buka tab Riwayat.',
            )
          else if (_loadingRoster)
            const AttendanceLoadingCard(
              key: Key('student-roster-loading'),
              message: 'Memuat siswa pada jadwal terpilih...',
            )
          else if (_rosterError != null)
            AttendanceErrorCard(
              key: const Key('student-roster-error'),
              error: _rosterError!,
              onRetry: () => unawaited(_retryRoster(selectedSchedule!)),
            )
          else if (_roster == null || _roster!.items.isEmpty)
            const AttendanceEmptyCard(
              key: Key('student-list-empty'),
              icon: Icons.groups_outlined,
              title: 'Tidak ada siswa aktif',
              message:
                  'Kelas pada jadwal ini belum memiliki siswa aktif yang '
                  'dapat diabsen.',
            )
          else ...[
            AttendanceInlineNotice(
              icon: Icons.touch_app_outlined,
              message:
                  'Pilih status hanya untuk siswa yang ingin dicatat. Siswa '
                  'tanpa pilihan tidak otomatis ditandai hadir.',
            ),
            const SizedBox(height: 10),
            for (final entry in _roster!.items) ...[
              _StudentStatusTile(
                entry: entry,
                selected: _selections[entry.studentId],
                onSelected: _saving
                    ? null
                    : (status) => _setStatus(entry.studentId, status),
              ),
              const SizedBox(height: 10),
            ],
            if (_roster!.total > _roster!.limit) ...[
              AttendanceInlineNotice(
                icon: Icons.pages_outlined,
                message:
                    'Halaman ${_roster!.page} dari $totalPages. Penyimpanan '
                    'mencakup ${_roster!.items.length} siswa di halaman ini; '
                    'lanjutkan halaman lain untuk siswa berikutnya.',
              ),
              const SizedBox(height: 8),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  IconButton(
                    tooltip: 'Halaman sebelumnya',
                    onPressed: _roster!.page > 1
                        ? () => unawaited(
                            _loadRoster(
                              schedule: selectedSchedule!,
                              page: _roster!.page - 1,
                            ),
                          )
                        : null,
                    icon: const Icon(Icons.chevron_left_rounded),
                  ),
                  Text(
                    '${_roster!.page} / $totalPages',
                    style: const TextStyle(
                      color: AttendanceColors.muted,
                      fontSize: 12,
                    ),
                  ),
                  IconButton(
                    tooltip: 'Halaman berikutnya',
                    onPressed: _roster!.page < totalPages
                        ? () => unawaited(
                            _loadRoster(
                              schedule: selectedSchedule!,
                              page: _roster!.page + 1,
                            ),
                          )
                        : null,
                    icon: const Icon(Icons.chevron_right_rounded),
                  ),
                ],
              ),
            ],
            const SizedBox(height: 14),
            AttendancePrimaryButton(
              key: const Key('student-save'),
              icon: Icons.save_outlined,
              label: _selections.isEmpty
                  ? 'Pilih status siswa'
                  : 'Simpan ${_selections.length} Status',
              busy: _saving,
              onPressed: _selections.isNotEmpty && !_saving
                  ? () => unawaited(_save())
                  : null,
            ),
          ],
        ],
      ],
    );
  }
}

class StudentHistoryPage extends StatefulWidget {
  const StudentHistoryPage({super.key, required this.attendance});

  final AttendanceRepository attendance;

  @override
  State<StudentHistoryPage> createState() => _StudentHistoryPageState();
}

class _StudentHistoryPageState extends State<StudentHistoryPage> {
  StudentClasses? _classes;
  StudentClassOption? _selectedClass;
  StudentHistory? _history;
  ApiException? _error;
  bool _loading = true;
  String? _month;
  int _page = 1;
  int _generation = 0;

  @override
  void initState() {
    super.initState();
    unawaited(_loadClasses());
  }

  Future<void> _loadClasses({int? preferredClassId}) async {
    final generation = ++_generation;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final classes = await widget.attendance.getStudentClasses();
      if (!mounted || generation != _generation) return;
      StudentClassOption? selected;
      for (final option in classes.items) {
        if (option.id == preferredClassId) {
          selected = option;
          break;
        }
      }
      selected ??= classes.items.isEmpty ? null : classes.items.first;
      setState(() {
        _classes = classes;
        _selectedClass = selected;
      });
      if (selected == null) {
        setState(() => _loading = false);
        return;
      }
      await _loadHistory(
        classId: selected.id,
        month: _month,
        page: 1,
        showLoading: false,
      );
    } on ApiException catch (error) {
      if (!mounted || generation != _generation) return;
      setState(() {
        _loading = false;
        _error = error;
      });
    }
  }

  Future<void> _loadHistory({
    required int classId,
    String? month,
    int page = 1,
    bool showLoading = true,
  }) async {
    final generation = ++_generation;
    setState(() {
      _month = month;
      _page = page;
      _loading = showLoading;
      _error = null;
    });
    try {
      final history = await widget.attendance.getStudentHistory(
        classId: classId,
        month: month,
        page: page,
      );
      if (!mounted || generation != _generation) return;
      setState(() {
        _history = history;
        _loading = false;
      });
    } on ApiException catch (error) {
      if (!mounted || generation != _generation) return;
      setState(() {
        _loading = false;
        _error = error;
      });
    }
  }

  Future<void> _selectClass(int? classId) async {
    if (classId == null || classId == _selectedClass?.id) return;
    StudentClassOption? selected;
    for (final option in _classes?.items ?? const <StudentClassOption>[]) {
      if (option.id == classId) {
        selected = option;
        break;
      }
    }
    if (selected == null) return;
    setState(() {
      _selectedClass = selected;
      _history = null;
    });
    await _loadHistory(classId: selected.id, month: _month);
  }

  @override
  Widget build(BuildContext context) {
    final history = _history;
    final month = _month ?? history?.month ?? _currentMonthString();
    final totalPages = history == null
        ? 1
        : (history.total / history.limit).ceil().clamp(1, 9999).toInt();

    return AttendancePageScroll(
      pageKey: const Key('dashboard-student-history'),
      children: [
        if (_loading)
          const AttendanceLoadingCard(
            key: Key('student-history-loading'),
            message: 'Memuat riwayat absensi siswa...',
          )
        else if (_error != null)
          AttendanceErrorCard(
            key: const Key('student-history-error'),
            error: _error!,
            onRetry: () => unawaited(
              _loadHistory(
                classId: _selectedClass!.id,
                month: _month,
                page: _page,
              ),
            ),
          )
        else if (_classes == null || _classes!.items.isEmpty)
          const AttendanceEmptyCard(
            key: Key('student-history-classes-empty'),
            icon: Icons.school_outlined,
            title: 'Belum ada kelas untuk riwayat',
            message:
                'Riwayat hanya tersedia dari kelas yang memiliki jadwal '
                'mengajar untuk akun ini.',
          )
        else ...[
          AttendanceSurfaceCard(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                AttendanceMonthNavigator(
                  month: formatAttendanceMonth(month),
                  subtitle: 'Ringkasan kelas terpilih',
                  onPrevious: () => unawaited(
                    _loadHistory(
                      classId: _selectedClass!.id,
                      month: shiftAttendanceMonth(month, -1),
                    ),
                  ),
                  onNext: () => unawaited(
                    _loadHistory(
                      classId: _selectedClass!.id,
                      month: shiftAttendanceMonth(month, 1),
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                AttendanceFilterField<int>(
                  key: const Key('student-history-class-filter'),
                  label: 'Kelas',
                  value: _selectedClass?.id,
                  items: [
                    for (final option in _classes!.items)
                      DropdownMenuItem(
                        value: option.id,
                        child: Text(
                          option.label,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                  ],
                  onChanged: (value) => unawaited(_selectClass(value)),
                ),
                const SizedBox(height: 12),
                _StudentSummaryGrid(summary: history?.summary),
              ],
            ),
          ),
          const SizedBox(height: 14),
          if (history == null || history.items.isEmpty)
            const AttendanceEmptyCard(
              key: Key('student-history-empty'),
              icon: Icons.insights_outlined,
              title: 'Belum ada riwayat',
              message:
                  'Belum ada status siswa yang tersimpan untuk kelas dan bulan '
                  'yang dipilih.',
            )
          else
            for (final item in history.items) ...[
              _StudentHistoryTile(item: item),
              const SizedBox(height: 10),
            ],
          if (history != null && history.total > history.limit)
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                IconButton(
                  tooltip: 'Halaman sebelumnya',
                  onPressed: history.page > 1
                      ? () => unawaited(
                          _loadHistory(
                            classId: history.classId,
                            month: month,
                            page: history.page - 1,
                          ),
                        )
                      : null,
                  icon: const Icon(Icons.chevron_left_rounded),
                ),
                Text(
                  'Halaman ${history.page} dari $totalPages',
                  style: const TextStyle(
                    color: AttendanceColors.muted,
                    fontSize: 12,
                  ),
                ),
                IconButton(
                  tooltip: 'Halaman berikutnya',
                  onPressed: history.page < totalPages
                      ? () => unawaited(
                          _loadHistory(
                            classId: history.classId,
                            month: month,
                            page: history.page + 1,
                          ),
                        )
                      : null,
                  icon: const Icon(Icons.chevron_right_rounded),
                ),
              ],
            ),
        ],
      ],
    );
  }
}

class _StatusLegend extends StatelessWidget {
  const _StatusLegend({required this.entries});

  final List<StudentRosterEntry> entries;

  @override
  Widget build(BuildContext context) {
    final counts = {
      for (final status in StudentAttendanceStatus.values)
        status: entries
            .where((entry) => entry.saved?.status == status.apiValue)
            .length,
    };
    return LayoutBuilder(
      builder: (context, constraints) {
        final compact =
            constraints.maxWidth < 360 ||
            MediaQuery.textScalerOf(context).scale(1) > 1.3;
        final width =
            (constraints.maxWidth - 7 * (compact ? 1 : 3)) / (compact ? 2 : 4);
        return Wrap(
          spacing: 7,
          runSpacing: 7,
          children: [
            for (final status in StudentAttendanceStatus.values)
              SizedBox(
                width: width,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 4,
                    vertical: 9,
                  ),
                  decoration: BoxDecoration(
                    color: AttendanceColors.input,
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Column(
                    children: [
                      Text(
                        '${counts[status]}',
                        style: const TextStyle(
                          color: AttendanceColors.green,
                          fontSize: 18,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      Text(
                        '${status.code} ${status.label}',
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          color: AttendanceColors.muted,
                          fontSize: 10,
                          height: 1.3,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
          ],
        );
      },
    );
  }
}

class _StudentStatusTile extends StatelessWidget {
  const _StudentStatusTile({
    required this.entry,
    required this.selected,
    required this.onSelected,
  });

  final StudentRosterEntry entry;
  final StudentAttendanceStatus? selected;
  final ValueChanged<StudentAttendanceStatus>? onSelected;

  @override
  Widget build(BuildContext context) {
    return AttendanceSurfaceCard(
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            entry.name,
            style: const TextStyle(
              color: AttendanceColors.green,
              fontSize: 14,
              fontWeight: FontWeight.w700,
            ),
          ),
          Text(
            entry.nis == null
                ? 'NIS belum tersedia'
                : 'NIS ${entry.nis}'
                      '${entry.saved == null ? ' • belum disimpan' : ' • tersimpan'}',
            style: const TextStyle(
              color: AttendanceColors.muted,
              fontSize: 11.5,
              height: 1.4,
            ),
          ),
          const SizedBox(height: 10),
          Wrap(
            spacing: 7,
            runSpacing: 7,
            children: [
              for (final status in StudentAttendanceStatus.values)
                ChoiceChip(
                  key: Key('student-${entry.studentId}-${status.name}'),
                  label: Text('${status.code} ${status.label}'),
                  selected: selected == status,
                  onSelected: onSelected == null
                      ? null
                      : (_) => onSelected!(status),
                  selectedColor: AttendanceColors.green,
                  labelStyle: TextStyle(
                    color: selected == status
                        ? Colors.white
                        : AttendanceColors.green,
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                  ),
                  backgroundColor: AttendanceColors.input,
                  side: const BorderSide(color: AttendanceColors.border),
                  showCheckmark: false,
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _StudentSummaryGrid extends StatelessWidget {
  const _StudentSummaryGrid({this.summary});

  final StudentHistorySummary? summary;

  @override
  Widget build(BuildContext context) {
    final values = [
      ('Hadir', summary?.hadir),
      ('Izin', summary?.izin),
      ('Sakit', summary?.sakit),
      ('Alpa', summary?.alpha),
    ];
    return LayoutBuilder(
      builder: (context, constraints) {
        final compact =
            constraints.maxWidth < 360 ||
            MediaQuery.textScalerOf(context).scale(1) > 1.3;
        final columns = compact ? 2 : 4;
        final width = (constraints.maxWidth - 7 * (columns - 1)) / columns;
        return Column(
          children: [
            Wrap(
              spacing: 7,
              runSpacing: 7,
              children: [
                for (final entry in values)
                  SizedBox(
                    width: width,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 3,
                        vertical: 9,
                      ),
                      decoration: BoxDecoration(
                        color: AttendanceColors.input,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Column(
                        children: [
                          Text(
                            entry.$2?.toString() ?? '—',
                            style: const TextStyle(
                              color: AttendanceColors.green,
                              fontSize: 18,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          Text(
                            entry.$1,
                            style: const TextStyle(
                              color: AttendanceColors.muted,
                              fontSize: 10,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              summary?.presentPercentage == null
                  ? 'Persentase hadir belum dapat ditentukan'
                  : 'Hadir ${summary!.presentPercentage!.toStringAsFixed(1)}% '
                        'dari ${summary!.totalRecords} catatan siswa-jadwal',
              textAlign: TextAlign.center,
              style: const TextStyle(
                color: AttendanceColors.muted,
                fontSize: 11,
                height: 1.4,
              ),
            ),
          ],
        );
      },
    );
  }
}

class _StudentHistoryTile extends StatelessWidget {
  const _StudentHistoryTile({required this.item});

  final StudentHistoryItem item;

  @override
  Widget build(BuildContext context) {
    final status = StudentAttendanceStatus.fromApi(item.status);
    final color = status == StudentAttendanceStatus.hadir
        ? AttendanceColors.green
        : status == StudentAttendanceStatus.alpha
        ? AttendanceColors.danger
        : AttendanceColors.gold;
    return AttendanceSurfaceCard(
      padding: const EdgeInsets.all(14),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 38,
            height: 38,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: AttendanceColors.input,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Text(
              status?.code ?? '?',
              style: TextStyle(
                color: color,
                fontSize: 16,
                fontWeight: FontWeight.w800,
              ),
            ),
          ),
          const SizedBox(width: 11),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  item.studentName,
                  style: const TextStyle(
                    color: AttendanceColors.green,
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  '${formatAttendanceApiDate(item.date)} • ${item.statusLabel}',
                  style: TextStyle(color: color, fontSize: 11.5),
                ),
                const SizedBox(height: 3),
                Text(
                  item.schedule.label,
                  style: const TextStyle(
                    color: AttendanceColors.muted,
                    fontSize: 11.5,
                    height: 1.4,
                  ),
                ),
                if (item.note != null) ...[
                  const SizedBox(height: 3),
                  Text(
                    item.note!,
                    style: const TextStyle(
                      color: AttendanceColors.muted,
                      fontSize: 11,
                      fontStyle: FontStyle.italic,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

String _scheduleLabel(TeachingSchedule schedule) {
  return '${schedule.subjectName ?? 'Mapel'} • ${schedule.startTime}–'
      '${schedule.endTime}';
}

String _currentMonthString() {
  final now = DateTime.now();
  return '${now.year}-${now.month.toString().padLeft(2, '0')}';
}
