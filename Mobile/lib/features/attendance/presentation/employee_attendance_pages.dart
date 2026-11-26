import 'dart:async';

import 'package:flutter/material.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/session/auth_session.dart';
import '../data/attendance_repository.dart';
import '../models/attendance_models.dart';
import 'attendance_ui.dart';
import 'employee_attendance_controller.dart';

class EmployeeAttendancePage extends StatefulWidget {
  const EmployeeAttendancePage({
    super.key,
    required this.session,
    required this.attendance,
    required this.controller,
  });

  final AuthSession session;
  final AttendanceRepository attendance;
  final EmployeeAttendanceController controller;

  @override
  State<EmployeeAttendancePage> createState() => _EmployeeAttendancePageState();
}

class _EmployeeAttendancePageState extends State<EmployeeAttendancePage> {
  EmployeeHistory? _history;
  int _historyRequestGeneration = 0;

  @override
  void initState() {
    super.initState();
    unawaited(_loadHistory());
  }

  Future<void> _loadHistory() async {
    final generation = ++_historyRequestGeneration;
    try {
      final history = await widget.attendance.getEmployeeHistory();
      if (!mounted || generation != _historyRequestGeneration) return;
      setState(() => _history = history);
    } catch (_) {
      // Ringkasan bersifat pelengkap; status hari ini tetap dimiliki controller.
    }
  }

  Future<void> _record(AttendanceCapability capability) async {
    try {
      final outcome = await widget.controller.record(capability);
      if (outcome == null) return;
      if (!mounted) return;
      await _loadHistory();
      if (!mounted) return;
      final time = outcome.checkingIn
          ? outcome.status.checkIn?.displayTime ?? ''
          : outcome.status.checkOut?.displayTime ?? '';
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            outcome.checkingIn
                ? 'Absensi masuk tercatat ${time.isEmpty ? 'oleh server' : time}.'
                : 'Absensi pulang tercatat ${time.isEmpty ? 'oleh server' : time}.',
          ),
        ),
      );
    } on ApiException catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(error.safeMessage)));
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.controller,
      builder: (context, _) {
        final today = widget.controller.today;
        final loading = widget.controller.loading;
        final error = widget.controller.error;
        final acting = widget.controller.acting;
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
            if (loading)
              const AttendanceLoadingCard(
                key: Key('employee-attendance-loading'),
                message: 'Memuat waktu dan jadwal kerja dari server...',
              )
            else if (error != null)
              AttendanceErrorCard(
                key: const Key('employee-attendance-error'),
                error: error,
                onRetry: () => unawaited(widget.controller.load()),
              )
            else
              AttendanceSurfaceCard(
                padding: const EdgeInsets.fromLTRB(18, 20, 18, 18),
                child: Column(
                  children: [
                    Text(
                      today == null
                          ? '--:--'
                          : _formatClock(widget.controller.schoolNow),
                      key: const Key('employee-clock'),
                      style: TextStyle(
                        color: AttendanceColors.brandPrimaryText(context),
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
                      style: TextStyle(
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
                      style: TextStyle(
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
                        style: TextStyle(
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
                      busy: acting,
                      onPressed: capability?.allowed == true && !acting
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
                    if (widget.controller.actionError != null) ...[
                      const SizedBox(height: 12),
                      AttendanceInlineNotice(
                        key: const Key('employee-location-error'),
                        icon: Icons.location_off_outlined,
                        message: widget.controller.actionError!.safeMessage,
                      ),
                    ],
                    if (widget.controller.canOpenLocationSettings) ...[
                      const SizedBox(height: 8),
                      OutlinedButton.icon(
                        key: const Key('employee-open-location-settings'),
                        onPressed: () =>
                            unawaited(widget.controller.openLocationSettings()),
                        icon: const Icon(Icons.settings_outlined),
                        label: const Text('Buka pengaturan lokasi'),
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
      },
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
            key: const Key('employee-history-month-picker'),
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            child: AttendanceMonthNavigator(
              month: formatAttendanceMonth(month),
              onPrevious: () =>
                  unawaited(_load(month: shiftAttendanceMonth(month, -1))),
              onNext: () =>
                  unawaited(_load(month: shiftAttendanceMonth(month, 1))),
            ),
          ),
          const SizedBox(height: 14),
          if (history == null || history.items.isEmpty)
            AttendanceEmptyCard(
              key: const Key('employee-history-empty'),
              icon: Icons.history_toggle_off_rounded,
              title: 'Belum ada catatan',
              message: 'Tidak ada absensi pegawai pada bulan yang dipilih.',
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
      key: const Key('employee-attendance-summary'),
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  'Ringkasan bulan ini',
                  style: TextStyle(
                    color: AttendanceColors.brandPrimaryText(context),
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
                        style: TextStyle(
                          color: AttendanceColors.brandPrimaryText(context),
                          fontSize: 18,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      Text(
                        entry.$1,
                        textAlign: TextAlign.center,
                        style: TextStyle(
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
    final statusColor = late
        ? AttendanceColors.warning
        : AttendanceColors.success;
    final statusSurface = late
        ? AttendanceColors.warningSurface
        : AttendanceColors.successSurface;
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
              color: statusSurface,
              borderRadius: BorderRadius.circular(13),
            ),
            child: Icon(
              late ? Icons.schedule_rounded : Icons.event_available_outlined,
              color: statusColor,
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
                  style: TextStyle(
                    color: AttendanceColors.brandPrimaryText(context),
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  'Masuk ${item.checkIn?.displayTime ?? 'belum tercatat'} • '
                  'Pulang ${item.checkOut?.displayTime ?? 'belum tercatat'}',
                  style: TextStyle(
                    color: AttendanceColors.muted,
                    fontSize: 12,
                    height: 1.4,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  item.evaluationReason ?? item.evaluationLabel,
                  style: TextStyle(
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
                color: statusSurface,
                borderRadius: BorderRadius.circular(999),
              ),
              child: Text(
                item.evaluationLabel,
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: statusColor,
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
            style: TextStyle(color: AttendanceColors.muted, fontSize: 12),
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

String _currentMonthString() {
  final now = DateTime.now();
  return '${now.year}-${now.month.toString().padLeft(2, '0')}';
}
