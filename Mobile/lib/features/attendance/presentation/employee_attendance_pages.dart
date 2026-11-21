import 'dart:async';

import 'package:flutter/material.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/session/auth_session.dart';
import '../data/attendance_repository.dart';
import '../models/attendance_models.dart';
import 'attendance_ui.dart';

class EmployeeAttendancePage extends StatefulWidget {
  const EmployeeAttendancePage({
    super.key,
    required this.session,
    required this.attendance,
  });

  final AuthSession session;
  final AttendanceRepository attendance;

  @override
  State<EmployeeAttendancePage> createState() => _EmployeeAttendancePageState();
}

class _EmployeeAttendancePageState extends State<EmployeeAttendancePage>
    with WidgetsBindingObserver {
  EmployeeToday? _today;
  EmployeeHistory? _history;
  ApiException? _error;
  bool _loading = true;
  bool _acting = false;
  int _requestGeneration = 0;
  DateTime _schoolClockAnchor = DateTime(2000, 1, 1);
  DateTime _localAnchor = DateTime.now();
  Timer? _clockTimer;
  Timer? _capabilityRefreshTimer;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    unawaited(_load());
    _clockTimer = Timer.periodic(const Duration(seconds: 30), (_) {
      if (mounted) setState(() {});
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      unawaited(_load(showLoading: false));
    } else {
      _capabilityRefreshTimer?.cancel();
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _clockTimer?.cancel();
    _capabilityRefreshTimer?.cancel();
    super.dispose();
  }

  Future<void> _load({bool showLoading = true}) async {
    final generation = ++_requestGeneration;
    if (mounted) {
      setState(() {
        _loading = showLoading;
        _error = null;
      });
    }
    try {
      final today = await widget.attendance.getEmployeeToday();
      if (!mounted || generation != _requestGeneration) return;
      final history = await widget.attendance.getEmployeeHistory();
      if (!mounted || generation != _requestGeneration) return;
      setState(() {
        _today = today;
        _history = history;
        _schoolClockAnchor = _parseSchoolClock(today.serverTimeDisplay);
        _localAnchor = DateTime.now();
        _loading = false;
        _error = null;
      });
      _scheduleCapabilityRefresh(today);
    } on ApiException catch (error) {
      if (!mounted || generation != _requestGeneration) return;
      setState(() {
        _loading = false;
        _error = error;
      });
    } catch (_) {
      if (!mounted || generation != _requestGeneration) return;
      setState(() {
        _loading = false;
        _error = const ApiException(
          kind: ApiErrorKind.unknown,
          safeMessage: 'Status absensi belum dapat dimuat.',
        );
      });
    }
  }

  Future<void> _record(AttendanceCapability capability) async {
    if (_acting || !capability.allowed) return;
    setState(() => _acting = true);
    final checkingIn = _today?.checkIn == null;
    try {
      final status = checkingIn
          ? await widget.attendance.checkIn()
          : await widget.attendance.checkOut();
      if (!mounted) return;
      setState(() {
        _today = status;
        _schoolClockAnchor = _parseSchoolClock(status.serverTimeDisplay);
        _localAnchor = DateTime.now();
      });
      _scheduleCapabilityRefresh(status);
      await _load(showLoading: false);
      if (!mounted) return;
      final time = checkingIn
          ? status.checkIn?.displayTime ?? ''
          : status.checkOut?.displayTime ?? '';
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            checkingIn
                ? 'Absensi masuk tercatat ${time.isEmpty ? 'oleh server' : time}.'
                : 'Absensi pulang tercatat ${time.isEmpty ? 'oleh server' : time}.',
          ),
        ),
      );
    } on ApiException catch (error) {
      if (!mounted) return;
      // POST tidak diulang otomatis. Muat ulang status agar timeout tidak
      // menawarkan pengiriman kedua sebelum hasil server diketahui.
      await _load(showLoading: false);
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(error.safeMessage)));
    } finally {
      if (mounted) setState(() => _acting = false);
    }
  }

  DateTime get _schoolNow =>
      _schoolClockAnchor.add(DateTime.now().difference(_localAnchor));

  void _scheduleCapabilityRefresh(EmployeeToday today) {
    _capabilityRefreshTimer?.cancel();
    final boundaries = <DateTime>[DateTime(2000, 1, 2)];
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

    final now = _schoolNow;
    final next = boundaries
        .where((boundary) => boundary.isAfter(now))
        .reduce((a, b) => a.isBefore(b) ? a : b);
    final delay = next.difference(now);
    _capabilityRefreshTimer = Timer(delay, () {
      if (mounted) unawaited(_load(showLoading: false));
    });
  }

  @override
  Widget build(BuildContext context) {
    final today = _today;
    final capability = today?.checkIn == null
        ? today?.checkInCapability
        : today?.checkOutCapability;
    final actionLabel = today?.checkIn == null
        ? 'Absen Masuk'
        : today?.checkOut == null
        ? 'Absen Pulang'
        : 'Absensi Lengkap';

    return AttendancePageScroll(
      pageKey: const Key('dashboard-employee-attendance'),
      children: [
        if (_loading)
          const AttendanceLoadingCard(
            key: Key('employee-attendance-loading'),
            message: 'Memuat waktu dan jadwal kerja dari server...',
          )
        else if (_error != null)
          AttendanceErrorCard(
            key: const Key('employee-attendance-error'),
            error: _error!,
            onRetry: () => unawaited(_load()),
          )
        else
          AttendanceSurfaceCard(
            padding: const EdgeInsets.fromLTRB(18, 20, 18, 18),
            child: Column(
              children: [
                Text(
                  today == null ? '--:--' : _formatClock(_schoolNow),
                  key: const Key('employee-clock'),
                  style: const TextStyle(
                    color: AttendanceColors.green,
                    fontSize: 44,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -1,
                    height: 1.15,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  today == null
                      ? 'Waktu server belum tersedia'
                      : '${today.weekday}, ${formatAttendanceApiDate(today.date)}',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    color: AttendanceColors.muted,
                    fontSize: 13,
                    height: 1.45,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  today == null
                      ? 'Waktu perangkat tidak dipakai sebagai waktu resmi'
                      : 'Waktu server • ${today.timezone}',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    color: AttendanceColors.muted,
                    fontSize: 11.5,
                    height: 1.4,
                  ),
                ),
                if (today?.workSchedule != null) ...[
                  const SizedBox(height: 10),
                  Text(
                    'Jadwal ${today!.workSchedule!.workDayName ?? ''} • '
                    'Masuk ${today.workSchedule!.startCheckIn ?? 'belum diatur'}–'
                    '${today.workSchedule!.endCheckIn ?? 'belum diatur'}\n'
                    'Pulang ${today.workSchedule!.startCheckOut ?? 'belum diatur'}–'
                    '${today.workSchedule!.endCheckOut ?? 'belum diatur'}',
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      color: AttendanceColors.muted,
                      fontSize: 11,
                      height: 1.45,
                    ),
                  ),
                ],
                if (today?.holiday != null) ...[
                  const SizedBox(height: 10),
                  AttendanceInlineNotice(
                    icon: Icons.event_busy_outlined,
                    message:
                        'Hari libur${today!.holiday!.description == null ? '' : ': ${today.holiday!.description}'}',
                  ),
                ],
                if (today?.permit != null) ...[
                  const SizedBox(height: 10),
                  AttendanceInlineNotice(
                    icon: Icons.assignment_ind_outlined,
                    message:
                        '${today!.permit!.label} • ${today.permit!.startDate} sampai ${today.permit!.endDate}',
                  ),
                ],
                const SizedBox(height: 18),
                AttendancePrimaryButton(
                  key: const Key('employee-punch'),
                  icon: today?.checkOut != null
                      ? Icons.check_circle_outline_rounded
                      : today?.checkIn == null
                      ? Icons.login_rounded
                      : Icons.logout_rounded,
                  label: actionLabel,
                  busy: _acting,
                  onPressed: capability?.allowed == true && !_acting
                      ? () => unawaited(_record(capability!))
                      : null,
                ),
                if (capability != null && !capability.allowed) ...[
                  const SizedBox(height: 12),
                  AttendanceInlineNotice(
                    key: const Key('employee-punch-reason'),
                    icon: Icons.info_outline_rounded,
                    message: capability.reason,
                  ),
                ],
                if (today?.checkIn != null) ...[
                  const SizedBox(height: 12),
                  AttendanceInlineNotice(
                    icon: Icons.schedule_rounded,
                    message:
                        '${today!.checkIn!.evaluationLabel}'
                        '${today.checkIn!.evaluationReason == null ? '' : ': ${today.checkIn!.evaluationReason}'}',
                  ),
                ],
              ],
            ),
          ),
        const SizedBox(height: 14),
        Row(
          children: [
            Expanded(
              child: AttendanceMetricCard(
                key: const Key('employee-check-in-time'),
                label: 'Masuk',
                value: today?.checkIn?.displayTime ?? 'Belum tercatat',
                icon: Icons.login_rounded,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: AttendanceMetricCard(
                key: const Key('employee-check-out-time'),
                label: 'Pulang',
                value: today?.checkOut?.displayTime ?? 'Belum tercatat',
                icon: Icons.logout_rounded,
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        _EmployeeSummaryCard(summary: _history?.summary),
        const SizedBox(height: 14),
        AttendanceIdentityStrip(session: widget.session),
      ],
    );
  }
}

class EmployeeHistoryPage extends StatefulWidget {
  const EmployeeHistoryPage({
    super.key,
    required this.session,
    required this.attendance,
  });

  final AuthSession session;
  final AttendanceRepository attendance;

  @override
  State<EmployeeHistoryPage> createState() => _EmployeeHistoryPageState();
}

class _EmployeeHistoryPageState extends State<EmployeeHistoryPage> {
  EmployeeHistory? _history;
  ApiException? _error;
  bool _loading = true;
  String? _requestedMonth;
  int _requestedPage = 1;
  int _generation = 0;

  @override
  void initState() {
    super.initState();
    unawaited(_load());
  }

  Future<void> _load({
    String? month,
    int page = 1,
    bool showLoading = true,
  }) async {
    final generation = ++_generation;
    setState(() {
      _requestedMonth = month;
      _requestedPage = page;
      _loading = showLoading;
      _error = null;
    });
    try {
      final history = await widget.attendance.getEmployeeHistory(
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
        _error = error;
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final history = _history;
    final month = _requestedMonth ?? history?.month ?? _currentMonthString();
    final totalPages = history == null
        ? 1
        : (history.total / history.limit).ceil().clamp(1, 9999);

    return AttendancePageScroll(
      pageKey: const Key('dashboard-employee-history'),
      children: [
        if (_loading)
          const AttendanceLoadingCard(
            key: Key('employee-history-loading'),
            message: 'Memuat riwayat absensi...',
          )
        else if (_error != null)
          AttendanceErrorCard(
            key: const Key('employee-history-error'),
            error: _error!,
            onRetry: () =>
                unawaited(_load(month: _requestedMonth, page: _requestedPage)),
          )
        else ...[
          AttendanceSurfaceCard(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                AttendanceMonthNavigator(
                  month: formatAttendanceMonth(month),
                  subtitle: 'Riwayat kehadiran Anda',
                  onPrevious: () =>
                      unawaited(_load(month: shiftAttendanceMonth(month, -1))),
                  onNext: () =>
                      unawaited(_load(month: shiftAttendanceMonth(month, 1))),
                ),
                const SizedBox(height: 12),
                _EmployeeSummaryGrid(summary: history?.summary),
              ],
            ),
          ),
          const SizedBox(height: 14),
          if (history == null || history.items.isEmpty)
            AttendanceEmptyCard(
              key: const Key('employee-history-empty'),
              icon: Icons.history_toggle_off_rounded,
              title: 'Belum ada catatan',
              message:
                  'Tidak ada absensi pegawai pada bulan yang dipilih. '
                  'Data izin dan sakit tetap dihitung pada ringkasan bila tersedia.',
            )
          else
            for (final item in history.items) ...[
              _EmployeeHistoryTile(item: item),
              const SizedBox(height: 10),
            ],
          if (history != null && history.total > history.limit)
            _PaginationBar(
              page: history.page,
              totalPages: totalPages,
              onPrevious: history.page > 1
                  ? () => unawaited(_load(month: month, page: history.page - 1))
                  : null,
              onNext: history.page < totalPages
                  ? () => unawaited(_load(month: month, page: history.page + 1))
                  : null,
            ),
          const SizedBox(height: 14),
          AttendanceIdentityStrip(session: widget.session),
        ],
      ],
    );
  }
}

class _EmployeeSummaryCard extends StatelessWidget {
  const _EmployeeSummaryCard({this.summary});

  final EmployeeHistorySummary? summary;

  @override
  Widget build(BuildContext context) {
    return AttendanceSurfaceCard(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          const Row(
            children: [
              Expanded(
                child: Text(
                  'Ringkasan bulan ini',
                  style: TextStyle(
                    color: AttendanceColors.green,
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              Flexible(
                child: Text(
                  'Seluruh periode',
                  textAlign: TextAlign.end,
                  style: TextStyle(color: AttendanceColors.muted, fontSize: 11),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          _EmployeeSummaryGrid(summary: summary),
        ],
      ),
    );
  }
}

class _EmployeeSummaryGrid extends StatelessWidget {
  const _EmployeeSummaryGrid({this.summary});

  final EmployeeHistorySummary? summary;

  @override
  Widget build(BuildContext context) {
    final values = [
      ('Hadir', summary?.present),
      ('Terlambat', summary?.late),
      ('Izin', summary?.izinDays),
      ('Sakit', summary?.sakitDays),
    ];
    return LayoutBuilder(
      builder: (context, constraints) {
        final compact =
            constraints.maxWidth < 360 ||
            MediaQuery.textScalerOf(context).scale(1) > 1.3;
        final columns = compact ? 2 : 4;
        final spacing = 7.0;
        final width =
            (constraints.maxWidth - spacing * (columns - 1)) / columns;
        return Wrap(
          spacing: spacing,
          runSpacing: spacing,
          children: [
            for (final entry in values)
              SizedBox(
                width: width,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 4,
                    vertical: 10,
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
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          color: AttendanceColors.muted,
                          fontSize: 10.5,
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

class _EmployeeHistoryTile extends StatelessWidget {
  const _EmployeeHistoryTile({required this.item});

  final EmployeeHistoryItem item;

  @override
  Widget build(BuildContext context) {
    final late = item.evaluation == 'LATE';
    return AttendanceSurfaceCard(
      padding: const EdgeInsets.all(14),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 42,
            height: 42,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: late
                  ? const Color(0xFFFBF0CC)
                  : AttendanceColors.iconSurface,
              borderRadius: BorderRadius.circular(13),
            ),
            child: Icon(
              late ? Icons.schedule_rounded : Icons.event_available_outlined,
              color: AttendanceColors.green,
              size: 20,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  formatAttendanceApiDate(item.date),
                  style: const TextStyle(
                    color: AttendanceColors.green,
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  'Masuk ${item.checkIn?.displayTime ?? 'belum tercatat'} • '
                  'Pulang ${item.checkOut?.displayTime ?? 'belum tercatat'}',
                  style: const TextStyle(
                    color: AttendanceColors.muted,
                    fontSize: 12,
                    height: 1.4,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  item.evaluationReason ?? item.evaluationLabel,
                  style: const TextStyle(
                    color: AttendanceColors.muted,
                    fontSize: 11.5,
                    height: 1.4,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Flexible(
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
              decoration: BoxDecoration(
                color: late
                    ? const Color(0xFFFBF0CC)
                    : AttendanceColors.iconSurface,
                borderRadius: BorderRadius.circular(999),
              ),
              child: Text(
                item.evaluationLabel,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  color: AttendanceColors.green,
                  fontSize: 10.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _PaginationBar extends StatelessWidget {
  const _PaginationBar({
    required this.page,
    required this.totalPages,
    this.onPrevious,
    this.onNext,
  });

  final int page;
  final int totalPages;
  final VoidCallback? onPrevious;
  final VoidCallback? onNext;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        IconButton(
          tooltip: 'Halaman sebelumnya',
          onPressed: onPrevious,
          icon: const Icon(Icons.chevron_left_rounded),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8),
          child: Text(
            'Halaman $page dari $totalPages',
            style: const TextStyle(color: AttendanceColors.muted, fontSize: 12),
          ),
        ),
        IconButton(
          tooltip: 'Halaman berikutnya',
          onPressed: onNext,
          icon: const Icon(Icons.chevron_right_rounded),
        ),
      ],
    );
  }
}

String _formatClock(DateTime value) {
  return '${value.hour.toString().padLeft(2, '0')}:'
      '${value.minute.toString().padLeft(2, '0')}';
}

DateTime _parseSchoolClock(String value) {
  return _tryParseSchoolClock(value) ?? DateTime(2000, 1, 1);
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

String _currentMonthString() {
  final now = DateTime.now();
  return '${now.year}-${now.month.toString().padLeft(2, '0')}';
}
