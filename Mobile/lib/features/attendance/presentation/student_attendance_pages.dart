import 'dart:async';

import 'package:flutter/material.dart';

import '../../../core/network/api_exception.dart';
import '../data/attendance_repository.dart';
import '../models/attendance_models.dart';
import 'attendance_ui.dart';
import 'student_attendance_controller.dart';

class StudentAttendancePage extends StatelessWidget {
  const StudentAttendancePage({super.key, required this.controller});

  final StudentAttendanceController controller;

  Future<void> _save(BuildContext context) async {
    final message = await controller.save();
    if (!context.mounted || message == null) return;
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text(message)));
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: controller,
    builder: (context, _) => _buildContent(context),
  );

  Widget _buildContent(BuildContext context) {
    final classes = controller.classes;
    final selectedClass = controller.selectedClass;
    final selectedSchedule = controller.selectedSchedule;
    final todaySchedules =
        selectedClass?.schedules
            .where((schedule) => schedule.isScheduledToday)
            .toList(growable: false) ??
        const <TeachingSchedule>[];
    final totalPages = controller.roster == null
        ? 1
        : (controller.roster!.total / controller.roster!.limit)
              .ceil()
              .clamp(1, 9999)
              .toInt();

    return AttendancePageScroll(
      pageKey: const Key('dashboard-student-attendance'),
      children: [
        if (controller.loading)
          const AttendanceLoadingCard(
            key: Key('student-classes-loading'),
            message: 'Memuat kelas dan jadwal mengajar...',
          )
        else if (controller.error != null)
          AttendanceErrorCard(
            key: const Key('student-classes-error'),
            error: controller.error!,
            onRetry: () => unawaited(controller.retryClasses()),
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
                      enabled: !controller.saving,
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
                      onChanged: (value) =>
                          unawaited(controller.selectClass(value)),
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
                    enabled: !controller.saving,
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
                    onChanged: (value) =>
                        unawaited(controller.selectSchedule(value)),
                  ),
                ],
                if (selectedSchedule != null) ...[
                  const SizedBox(height: 12),
                  _StatusLegend(entries: controller.roster?.items ?? const []),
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
          else if (controller.loadingRoster)
            const AttendanceLoadingCard(
              key: Key('student-roster-loading'),
              message: 'Memuat siswa pada jadwal terpilih...',
            )
          else if (controller.rosterError != null)
            AttendanceErrorCard(
              key: const Key('student-roster-error'),
              error: controller.rosterError!,
              onRetry: () =>
                  unawaited(controller.retryRoster(selectedSchedule!)),
            )
          else if (controller.roster == null ||
              controller.roster!.items.isEmpty)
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
            for (final entry in controller.roster!.items) ...[
              _StudentStatusTile(
                entry: entry,
                selected: controller.statusFor(entry.studentId),
                onSelected: controller.saving
                    ? null
                    : (status) => controller.setStatus(entry.studentId, status),
              ),
              const SizedBox(height: 10),
            ],
            if (controller.roster!.total > controller.roster!.limit) ...[
              AttendanceInlineNotice(
                icon: Icons.pages_outlined,
                message:
                    'Halaman ${controller.roster!.page} dari $totalPages. Penyimpanan '
                    'mencakup ${controller.roster!.items.length} siswa di halaman ini; '
                    'lanjutkan halaman lain untuk siswa berikutnya.',
              ),
              const SizedBox(height: 8),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  IconButton(
                    tooltip: 'Halaman sebelumnya',
                    onPressed: controller.roster!.page > 1
                        ? () => unawaited(
                            controller.loadRoster(
                              schedule: selectedSchedule!,
                              page: controller.roster!.page - 1,
                            ),
                          )
                        : null,
                    icon: const Icon(Icons.chevron_left_rounded),
                  ),
                  Text(
                    '${controller.roster!.page} / $totalPages',
                    style: const TextStyle(
                      color: AttendanceColors.muted,
                      fontSize: 12,
                    ),
                  ),
                  IconButton(
                    tooltip: 'Halaman berikutnya',
                    onPressed: controller.roster!.page < totalPages
                        ? () => unawaited(
                            controller.loadRoster(
                              schedule: selectedSchedule!,
                              page: controller.roster!.page + 1,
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
              label: controller.selectionCount == 0
                  ? 'Pilih status siswa'
                  : 'Simpan ${controller.selectionCount} Status',
              busy: controller.saving,
              onPressed: controller.selectionCount > 0 && !controller.saving
                  ? () => unawaited(_save(context))
                  : null,
            ),
          ],
        ],
      ],
    );
  }
}

class StudentHistoryPage extends StatefulWidget {
  const StudentHistoryPage({
    super.key,
    required this.attendance,
    required this.controller,
  });

  final AttendanceRepository attendance;
  final StudentAttendanceController controller;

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
      final classes = await widget.controller.getHistoryClasses();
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
