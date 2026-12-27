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

class _EmployeeAttendancePageState extends State<EmployeeAttendancePage>
    with WidgetsBindingObserver {
  EmployeeHistory? _history;
  ApiException? _historyError;
  bool _historyLoading = true;
  bool _historyRefreshing = false;
  int _historyRequestGeneration = 0;
  Future<void>? _historyLoadFuture;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    unawaited(_loadHistory());
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && mounted) {
      unawaited(_loadHistory(showLoading: false));
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _historyRequestGeneration++;
    _historyLoadFuture = null;
    super.dispose();
  }

  Future<void> _loadHistory({bool showLoading = true, bool forceNew = false}) {
    if (!mounted) return Future.value();
    final running = _historyLoadFuture;
    if (!forceNew && running != null) return running;

    late final Future<void> operation;
    operation = _loadHistoryOnce(showLoading: showLoading).whenComplete(() {
      if (identical(_historyLoadFuture, operation)) {
        _historyLoadFuture = null;
      }
    });
    _historyLoadFuture = operation;
    return operation;
  }

  Future<void> _loadHistoryOnce({required bool showLoading}) async {
    final generation = ++_historyRequestGeneration;
    setState(() {
      if (_history == null) {
        _historyLoading = showLoading;
        _historyRefreshing = false;
      } else {
        _historyLoading = false;
        _historyRefreshing = !showLoading;
      }
      _historyError = null;
    });
    try {
      final history = await widget.attendance.getEmployeeHistory();
      if (!mounted || generation != _historyRequestGeneration) return;
      setState(() {
        _history = history;
        _historyError = null;
        _historyLoading = false;
        _historyRefreshing = false;
      });
    } on ApiException catch (error) {
      if (!mounted || generation != _historyRequestGeneration) return;
      setState(() {
        _historyError = error;
        _historyLoading = false;
        _historyRefreshing = false;
      });
    } catch (_) {
      if (!mounted || generation != _historyRequestGeneration) return;
      setState(() {
        _historyError = const ApiException(
          kind: ApiErrorKind.unknown,
          safeMessage: 'Ringkasan absensi belum dapat dimuat. Coba lagi.',
        );
        _historyLoading = false;
        _historyRefreshing = false;
      });
    }
  }

  Future<void> _record(EmployeeAttendanceAction action) async {
    try {
      final outcome = await widget.controller.record(action);
      if (outcome == null) return;
      if (!mounted) return;
      await _loadHistory(showLoading: false, forceNew: true);
      if (!mounted) return;
      final time = outcome.action == EmployeeAttendanceAction.checkIn
          ? outcome.status.checkIn?.displayTime ?? ''
          : outcome.status.checkOut?.displayTime ?? '';
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            outcome.action == EmployeeAttendanceAction.checkIn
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

  Future<void> _refreshAttendance() async {
    await Future.wait([
      widget.controller.load(showLoading: false),
      _loadHistory(showLoading: false),
    ]);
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
        final action = _activeAction(today);
        final capability = _displayCapability(today);
        final actionLabel = _buttonLabel(today, action);
        final statusHeadline = _statusHeadline(today, action);
        final checkoutWithoutCheckIn =
            today?.checkIn == null && today?.checkOut != null;
        final checkoutAvailableWithoutCheckIn =
            action == EmployeeAttendanceAction.checkOut &&
            today?.checkIn == null;

        return AttendancePageScroll(
          pageKey: const Key('dashboard-employee-attendance'),
          refreshKey: const Key('employee-attendance-refresh'),
          onRefresh: _refreshAttendance,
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
                    Text(
                      statusHeadline,
                      key: const Key('employee-status-headline'),
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        color: AttendanceColors.brandPrimaryText(context),
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 10),
                    AttendancePrimaryButton(
                      key: const Key('employee-punch'),
                      icon: _buttonIcon(today, action),
                      label: actionLabel,
                      busy: acting,
                      onPressed: action != null && !acting
                          ? () => unawaited(_record(action))
                          : null,
                    ),
                    if (checkoutAvailableWithoutCheckIn) ...[
                      const SizedBox(height: 12),
                      const AttendanceInlineNotice(
                        key: Key('employee-check-in-missing'),
                        icon: Icons.info_outline_rounded,
                        message: 'Belum absen masuk.',
                      ),
                    ],
                    if (capability != null && !capability.allowed) ...[
                      const SizedBox(height: 12),
                      AttendanceInlineNotice(
                        key: const Key('employee-punch-reason'),
                        icon: Icons.info_outline_rounded,
                        message: capability.reason,
                      ),
                    ],
                    if (checkoutWithoutCheckIn) ...[
                      const SizedBox(height: 8),
                      const AttendanceInlineNotice(
                        key: Key('employee-check-out-only'),
                        icon: Icons.fact_check_outlined,
                        message: 'Absen pulang tercatat, absen masuk belum tercatat.',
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
                        key: const Key('employee-check-in-recorded'),
                        icon: Icons.schedule_rounded,
                        message:
                            'Absen masuk sudah tercatat - ${today!.checkIn!.evaluationLabel}'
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
            _EmployeeSummaryCard(
              summary: _history?.summary,
              loading: _historyLoading,
              refreshing: _historyRefreshing,
              error: _historyError,
              onRetry: () =>
                  unawaited(_loadHistory(showLoading: _history == null)),
            ),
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

  Future<void> _refresh() {
    return _load(
      month: _requestedMonth,
      page: _requestedPage,
      showLoading: false,
    );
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
      refreshKey: const Key('employee-history-refresh'),
      onRefresh: _refresh,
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
  const _EmployeeSummaryCard({
    required this.summary,
    required this.loading,
    required this.refreshing,
    required this.error,
    required this.onRetry,
  });

  final EmployeeHistorySummary? summary;
  final bool loading;
  final bool refreshing;
  final ApiException? error;
  final VoidCallback onRetry;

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
          if (loading && summary == null)
            Row(
              key: const Key('employee-summary-loading'),
              children: [
                const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Memuat ringkasan dari server...',
                    style: TextStyle(
                      color: AttendanceColors.muted,
                      fontSize: 12,
                    ),
                  ),
                ),
              ],
            )
          else if (error != null && summary == null)
            Container(
              key: const Key('employee-summary-error'),
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: AttendanceColors.dangerSurface,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    error!.safeMessage,
                    style: const TextStyle(
                      color: AttendanceColors.danger,
                      fontSize: 12,
                      height: 1.45,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Align(
                    alignment: Alignment.centerLeft,
                    child: TextButton.icon(
                      key: const Key('employee-summary-retry'),
                      onPressed: onRetry,
                      icon: const Icon(Icons.refresh_rounded, size: 18),
                      label: const Text('Coba lagi'),
                    ),
                  ),
                ],
              ),
            )
          else if (summary != null)
            Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (refreshing) ...[
                  const LinearProgressIndicator(
                    key: Key('employee-summary-refresh-progress'),
                    minHeight: 2,
                  ),
                  const SizedBox(height: 10),
                ],
                if (error != null) ...[
                  Container(
                    key: const Key('employee-summary-refresh-error'),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: AttendanceColors.warningSurface,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const Text(
                          'Ringkasan belum dapat diperbarui. Data terakhir '
                          'tetap ditampilkan.',
                          style: TextStyle(
                            color: AttendanceColors.warning,
                            fontSize: 12,
                            height: 1.4,
                          ),
                        ),
                        Align(
                          alignment: Alignment.centerLeft,
                          child: TextButton.icon(
                            key: const Key('employee-summary-retry'),
                            onPressed: onRetry,
                            icon: const Icon(Icons.refresh_rounded, size: 18),
                            label: const Text('Coba lagi'),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 10),
                ],
                _EmployeeSummaryGrid(summary: summary),
                if (summary!.totalRecords == 0) ...[
                  const SizedBox(height: 10),
                  Text(
                    'Belum ada catatan absensi pada bulan ini.',
                    key: const Key('employee-summary-empty'),
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: AttendanceColors.muted,
                      fontSize: 11,
                      height: 1.4,
                    ),
                  ),
                ],
              ],
            )
          else
            Container(
              key: const Key('employee-summary-error'),
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: AttendanceColors.dangerSurface,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Column(
                children: [
                  const Text(
                    'Ringkasan absensi belum dapat dimuat. Coba lagi.',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: AttendanceColors.danger,
                      fontSize: 12,
                    ),
                  ),
                  TextButton.icon(
                    key: const Key('employee-summary-retry'),
                    onPressed: onRetry,
                    icon: const Icon(Icons.refresh_rounded, size: 18),
                    label: const Text('Coba lagi'),
                  ),
                ],
              ),
            ),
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
    final notEvaluated = item.evaluation == 'NOT_EVALUATED';
    final needsAttention = late || notEvaluated;
    final statusColor = needsAttention
        ? AttendanceColors.warning
        : AttendanceColors.success;
    final statusSurface = needsAttention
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
              late
                  ? Icons.schedule_rounded
                  : notEvaluated
                  ? Icons.fact_check_outlined
                  : Icons.event_available_outlined,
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

EmployeeAttendanceAction? _activeAction(EmployeeToday? today) {
  if (today == null) return null;
  if (today.checkInCapability.allowed) {
    return EmployeeAttendanceAction.checkIn;
  }
  if (today.checkOutCapability.allowed) {
    return EmployeeAttendanceAction.checkOut;
  }
  return null;
}

AttendanceCapability? _displayCapability(EmployeeToday? today) {
  if (today == null) return null;
  if (today.checkIn != null) return today.checkOutCapability;
  if (today.checkOutCapability.allowed) return today.checkOutCapability;
  return today.checkInCapability;
}

String _buttonLabel(EmployeeToday? today, EmployeeAttendanceAction? action) {
  if (today?.checkIn != null && today?.checkOut != null) {
    return 'Absensi Lengkap';
  }
  if (action == EmployeeAttendanceAction.checkIn) return 'Absen Masuk';
  if (action == EmployeeAttendanceAction.checkOut) return 'Absen Pulang';
  return 'Tidak ada aksi aktif';
}

String _statusHeadline(EmployeeToday? today, EmployeeAttendanceAction? action) {
  if (today == null) return 'Status absensi belum tersedia';
  if (today.checkIn != null && today.checkOut != null) {
    return 'Absensi lengkap';
  }
  if (today.checkIn == null && today.checkOut != null) {
    return 'Absen pulang tercatat, absen masuk belum tercatat';
  }
  if (action == EmployeeAttendanceAction.checkIn) {
    return 'Waktu absen masuk';
  }
  if (action == EmployeeAttendanceAction.checkOut) {
    return 'Waktu absen pulang';
  }
  if (today.checkIn != null) {
    return 'Absen masuk sudah tercatat';
  }
  final capability = _displayCapability(today);
  final code = capability?.reasonCode;
  if (code == 'work_time_overlap' ||
      code == 'work_time_invalid' ||
      code == 'work_time_incomplete') {
    return 'Konfigurasi jadwal belum valid';
  }
  if (code == 'check_out_not_open' &&
      today.checkInCapability.reasonCode == 'check_in_window_closed') {
    return 'Menunggu jadwal absensi berikutnya';
  }
  if (code == 'check_in_not_open' || code == 'check_out_not_open') {
    return 'Belum masuk waktu absensi';
  }
  return 'Di luar waktu absensi';
}

IconData _buttonIcon(EmployeeToday? today, EmployeeAttendanceAction? action) {
  if (action == EmployeeAttendanceAction.checkIn) return Icons.login_rounded;
  if (action == EmployeeAttendanceAction.checkOut) return Icons.logout_rounded;
  if (today?.checkIn != null || today?.checkOut != null) {
    return Icons.check_circle_outline_rounded;
  }
  return Icons.info_outline_rounded;
}

String _formatClock(DateTime value) {
  return '${value.hour.toString().padLeft(2, '0')}:'
      '${value.minute.toString().padLeft(2, '0')}';
}

String _currentMonthString() {
  final now = DateTime.now();
  return '${now.year}-${now.month.toString().padLeft(2, '0')}';
}
