import 'dart:async';

import 'package:flutter/material.dart';

import '../../../core/network/api_exception.dart';
import '../data/attendance_repository.dart';
import '../models/attendance_models.dart';
import 'attendance_ui.dart';
import 'student_attendance_controller.dart';
import 'student_qr_scanner.dart';

class StudentAttendancePage extends StatefulWidget {
  const StudentAttendancePage({
    super.key,
    required this.controller,
    required this.attendance,
    this.scannerBuilder,
  });

  final StudentAttendanceController controller;
  final AttendanceRepository attendance;
  final StudentQrScannerBuilder? scannerBuilder;

  @override
  State<StudentAttendancePage> createState() => _StudentAttendancePageState();
}

class _StudentAttendancePageState extends State<StudentAttendancePage> {
  StudentAttendanceController get controller => widget.controller;

  @override
  void dispose() {
    controller.stopScan(notify: false);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: controller,
    builder: (context, _) => _buildContent(context),
  );

  Widget _buildContent(BuildContext context) {
    final options = controller.options;
    return AttendancePageScroll(
      pageKey: const Key('dashboard-student-attendance'),
      children: [
        if (controller.loading)
          const AttendanceLoadingCard(
            key: Key('student-options-loading'),
            message: 'Memuat konteks absensi siswa...',
          )
        else if (controller.error != null)
          AttendanceErrorCard(
            key: const Key('student-options-error'),
            error: controller.error!,
            onRetry: () => unawaited(controller.retryOptions()),
          )
        else if (options == null)
          const AttendanceEmptyCard(
            key: Key('student-options-empty'),
            icon: Icons.qr_code_scanner_outlined,
            title: 'Konteks absensi belum tersedia',
            message: 'Muat ulang halaman untuk mengambil konteks terbaru.',
          )
        else ...[
          _ContextHeader(options: options),
          const SizedBox(height: 14),
          if (!options.canScan)
            AttendanceEmptyCard(
              key: const Key('student-academic-year-inactive'),
              icon: Icons.event_busy_outlined,
              title: options.academicYear == null
                  ? 'Tahun ajaran aktif belum tersedia'
                  : 'Tanggal di luar tahun ajaran aktif',
              message:
                  'Pencatatan diblokir. Hubungi admin sekolah agar tahun '
                  'ajaran aktif dan rentang tanggalnya diperbaiki.',
            )
          else ...[
            _CategoryCard(controller: controller, options: options),
            const SizedBox(height: 14),
            if (controller.scanning) ...[
              _ScannerCard(
                controller: controller,
                scannerBuilder: widget.scannerBuilder,
              ),
              const SizedBox(height: 14),
            ],
            if (!controller.scanning)
              AttendancePrimaryButton(
                key: const Key('student-scan-start'),
                icon: Icons.qr_code_scanner_rounded,
                label: controller.hasSelectedContext
                    ? 'Mulai Scan QR'
                    : 'Pilih konteks untuk scan',
                onPressed: controller.canStartScan
                    ? controller.startScan
                    : null,
              ),
            if (controller.scanFeedback != null) ...[
              const SizedBox(height: 12),
              _ScanFeedbackCard(controller: controller),
            ],
            if (controller.recentScans.isNotEmpty) ...[
              const SizedBox(height: 16),
              _RecentScans(scans: controller.recentScans),
            ],
          ],
        ],
        const SizedBox(height: 16),
        _SubjectHistoryEntry(
          controller: controller,
          attendance: widget.attendance,
        ),
      ],
    );
  }
}

class _SubjectHistoryEntry extends StatelessWidget {
  const _SubjectHistoryEntry({
    required this.controller,
    required this.attendance,
  });

  final StudentAttendanceController controller;
  final AttendanceRepository attendance;

  @override
  Widget build(BuildContext context) {
    return AttendanceSurfaceCard(
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'Absensi Mata Pelajaran',
            style: TextStyle(
              color: AttendanceColors.brandPrimaryText(context),
              fontSize: 14,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 4),
          const Text(
            'Buka riwayat jadwal mengajar tanpa bergantung pada jadwal hari ini.',
            style: TextStyle(
              color: AttendanceColors.muted,
              fontSize: 11.5,
              height: 1.4,
            ),
          ),
          const SizedBox(height: 12),
          OutlinedButton.icon(
            key: const Key('student-subject-history-open'),
            onPressed: () {
              controller.stopScan();
              Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) => StudentSubjectHistoryPage(
                    attendance: attendance,
                    controller: controller,
                    initialClassId: controller.selectedSchedule?.classId,
                  ),
                ),
              );
            },
            icon: const Icon(Icons.history_edu_outlined),
            label: const Text('Riwayat Mata Pelajaran'),
          ),
        ],
      ),
    );
  }
}

class _ContextHeader extends StatelessWidget {
  const _ContextHeader({required this.options});

  final StudentScanOptions options;

  @override
  Widget build(BuildContext context) {
    final academicYear =
        options.academicYear?.label ?? 'Tahun ajaran aktif belum tersedia';
    return AttendanceSurfaceCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: AttendanceColors.brandSurface(context),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Icon(
                  Icons.qr_code_scanner_rounded,
                  color: AttendanceColors.brandPrimaryText(context),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Scan kehadiran siswa',
                      style: TextStyle(
                        color: AttendanceColors.brandPrimaryText(context),
                        fontSize: 16,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      'QR berhasil langsung dicatat sebagai Hadir.',
                      style: TextStyle(
                        color: AttendanceColors.muted,
                        fontSize: 11.5,
                        height: 1.4,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          _InfoLine(
            icon: Icons.school_outlined,
            label: 'Tahun ajaran',
            value: academicYear,
          ),
          const SizedBox(height: 9),
          _InfoLine(
            icon: Icons.calendar_today_outlined,
            label: 'Tanggal sekolah',
            value:
                '${formatAttendanceApiDate(options.date)} • ${options.weekday}',
          ),
        ],
      ),
    );
  }
}

class _InfoLine extends StatelessWidget {
  const _InfoLine({
    required this.icon,
    required this.label,
    required this.value,
  });

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, color: AttendanceColors.muted, size: 17),
        const SizedBox(width: 8),
        SizedBox(
          width: 106,
          child: Text(
            label,
            style: TextStyle(color: AttendanceColors.muted, fontSize: 11.5),
          ),
        ),
        Expanded(
          child: Text(
            value,
            style: TextStyle(
              color: AttendanceColors.brandPrimaryText(context),
              fontSize: 12,
              fontWeight: FontWeight.w600,
              height: 1.4,
            ),
          ),
        ),
      ],
    );
  }
}

class _CategoryCard extends StatelessWidget {
  const _CategoryCard({required this.controller, required this.options});

  final StudentAttendanceController controller;
  final StudentScanOptions options;

  @override
  Widget build(BuildContext context) {
    final enabled = controller.canChangeContext;
    final category = controller.selectedCategory;
    return AttendanceSurfaceCard(
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          AttendanceFilterField<StudentAttendanceCategory>(
            key: const Key('student-category-filter'),
            label: 'Kategori Absensi',
            value: category,
            enabled: enabled,
            items: [
              for (final item in StudentAttendanceCategory.values)
                DropdownMenuItem(
                  value: item,
                  child: Text(item.label, overflow: TextOverflow.ellipsis),
                ),
            ],
            onChanged: controller.selectCategory,
          ),
          if (category == StudentAttendanceCategory.umum) ...[
            const SizedBox(height: 10),
            if (options.generalTypes.isEmpty)
              const AttendanceInlineNotice(
                key: Key('student-general-types-empty'),
                icon: Icons.event_note_outlined,
                message:
                    'Tidak ada jadwal absensi umum hari ini. Admin sekolah dapat '
                    'memeriksa Jadwal Absensi Umum.',
              )
            else
              AttendanceFilterField<int>(
                key: const Key('student-general-type-filter'),
                label: 'Jenis Absensi Umum',
                value: controller.selectedGeneralType?.id,
                enabled: enabled,
                items: [
                  for (final item in options.generalTypes)
                    DropdownMenuItem(
                      value: item.id,
                      child: Text(item.name, overflow: TextOverflow.ellipsis),
                    ),
                ],
                onChanged: controller.selectGeneralType,
              ),
          ],
          if (category == StudentAttendanceCategory.mataPelajaran) ...[
            const SizedBox(height: 10),
            if (options.schedules.isEmpty)
              const AttendanceInlineNotice(
                key: Key('student-schedules-empty'),
                icon: Icons.free_cancellation_outlined,
                message:
                    'Tidak ada jadwal mengajar pada hari ini. Absensi Umum '
                    'tetap dapat digunakan.',
              )
            else
              AttendanceFilterField<int>(
                key: const Key('student-schedule-filter'),
                label: 'Mata Pelajaran/Jadwal',
                value: controller.selectedSchedule?.id,
                enabled: enabled,
                items: [
                  for (final item in options.schedules)
                    DropdownMenuItem(
                      value: item.id,
                      child: Text(item.label, overflow: TextOverflow.ellipsis),
                    ),
                ],
                onChanged: controller.selectSchedule,
              ),
          ],
          if (category != null && controller.selectedContextLabel != null) ...[
            const SizedBox(height: 12),
            AttendanceInlineNotice(
              icon: Icons.check_circle_outline,
              message:
                  'Konteks aktif: ${controller.selectedContextLabel!}. '
                  'Kamera baru aktif setelah tombol Scan ditekan.',
            ),
          ],
        ],
      ),
    );
  }
}

class _ScannerCard extends StatefulWidget {
  const _ScannerCard({required this.controller, required this.scannerBuilder});

  final StudentAttendanceController controller;
  final StudentQrScannerBuilder? scannerBuilder;

  @override
  State<_ScannerCard> createState() => _ScannerCardState();
}

class _ScannerCardState extends State<_ScannerCard> {
  @override
  Widget build(BuildContext context) {
    final controller = widget.controller;
    final scanner =
        widget.scannerBuilder?.call(
          context,
          (payload) => unawaited(controller.handleScannedPayload(payload)),
          controller.reportScannerError,
        ) ??
        StudentQrScannerView(
          onPayload: (payload) =>
              unawaited(controller.handleScannedPayload(payload)),
          onError: controller.reportScannerError,
        );
    return AttendanceSurfaceCard(
      key: const Key('student-scanner-panel'),
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            controller.selectedContextLabel ?? '',
            style: TextStyle(
              color: AttendanceColors.brandPrimaryText(context),
              fontSize: 13,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 3),
          const Text(
            'Kamera siap. Setiap scan yang valid langsung dikirim ke server.',
            style: TextStyle(
              color: AttendanceColors.muted,
              fontSize: 11.5,
              height: 1.4,
            ),
          ),
          if (controller.pendingScanCount > 0) ...[
            const SizedBox(height: 5),
            Text(
              '${controller.pendingScanCount} scan menunggu diproses.',
              key: const Key('student-scan-pending-count'),
              style: TextStyle(
                color: AttendanceColors.warning,
                fontSize: 11.5,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
          const SizedBox(height: 12),
          Stack(
            children: [
              scanner,
              if (controller.scanInFlight)
                Positioned.fill(
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      color: Colors.black.withValues(alpha: 0.42),
                      borderRadius: BorderRadius.circular(24),
                    ),
                    child: const Center(
                      child: CircularProgressIndicator(color: Colors.white),
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 10),
          OutlinedButton.icon(
            key: const Key('student-scan-stop'),
            onPressed: controller.scanInFlight ? null : controller.stopScan,
            icon: const Icon(Icons.stop_circle_outlined),
            label: const Text('Hentikan Scan'),
          ),
        ],
      ),
    );
  }
}

class _ScanFeedbackCard extends StatelessWidget {
  const _ScanFeedbackCard({required this.controller});

  final StudentAttendanceController controller;

  @override
  Widget build(BuildContext context) {
    final latest = controller.latestScan;
    final inFlight = controller.scanInFlight;
    final hasError = latest == null && !inFlight;
    final color = inFlight
        ? AttendanceColors.brandPrimaryText(context)
        : hasError
        ? AttendanceColors.danger
        : AttendanceColors.success;
    return Container(
      key: const Key('student-scan-feedback'),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: inFlight
            ? AttendanceColors.brandSurface(context)
            : hasError
            ? AttendanceColors.danger.withValues(alpha: 0.08)
            : AttendanceColors.successSurface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: inFlight
              ? AttendanceColors.brandControl(context)
              : hasError
              ? AttendanceColors.danger.withValues(alpha: 0.25)
              : AttendanceColors.successBorder,
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            inFlight
                ? Icons.sync_rounded
                : hasError
                ? Icons.error_outline
                : Icons.verified_outlined,
            color: color,
            size: 21,
          ),
          const SizedBox(width: 9),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  controller.scanFeedback!,
                  style: TextStyle(
                    color: color,
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                    height: 1.45,
                  ),
                ),
                if (latest != null) ...[
                  const SizedBox(height: 3),
                  Text(
                    [
                      if (latest.studentNis != null) 'NIS ${latest.studentNis}',
                      if (latest.className != null) latest.className!,
                      latest.contextLabel,
                    ].join(' • '),
                    style: TextStyle(
                      color: AttendanceColors.muted,
                      fontSize: 11,
                      height: 1.45,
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

class _RecentScans extends StatelessWidget {
  const _RecentScans({required this.scans});

  final List<StudentScanResult> scans;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          'Hasil scan sesi ini',
          style: TextStyle(
            color: AttendanceColors.brandPrimaryText(context),
            fontSize: 14,
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 8),
        for (final item in scans) ...[
          AttendanceSurfaceCard(
            padding: const EdgeInsets.all(13),
            child: Row(
              children: [
                Container(
                  width: 34,
                  height: 34,
                  decoration: BoxDecoration(
                    color: AttendanceColors.brandSurface(context),
                    borderRadius: BorderRadius.circular(11),
                  ),
                  child: Icon(
                    Icons.check_rounded,
                    color: AttendanceColors.success,
                    size: 19,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        item.studentName,
                        style: TextStyle(
                          color: AttendanceColors.brandPrimaryText(context),
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      Text(
                        [
                          item.statusLabel,
                          item.recordedTime ??
                              'Waktu scan historis tidak tersedia',
                          item.contextLabel,
                        ].join(' • '),
                        style: TextStyle(
                          color: AttendanceColors.muted,
                          fontSize: 10.5,
                          height: 1.4,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 8),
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
  StudentHistoryOptions? _options;
  StudentGeneralHistory? _generalHistory;
  ApiException? _optionsError;
  ApiException? _historyError;
  bool _loadingOptions = true;
  bool _loadingHistory = true;
  String? _month;
  int? _selectedAcademicYearId;
  int _page = 1;
  int _optionsGeneration = 0;
  int _historyGeneration = 0;

  @override
  void initState() {
    super.initState();
    unawaited(_loadOptions());
    unawaited(_loadHistory());
  }

  Future<void> _loadOptions() async {
    final generation = ++_optionsGeneration;
    setState(() {
      _loadingOptions = true;
      _optionsError = null;
    });
    try {
      final options = await widget.controller.getHistoryOptions();
      if (!mounted || generation != _optionsGeneration) return;
      setState(() {
        _options = options;
        _loadingOptions = false;
      });
    } on ApiException catch (error) {
      if (!mounted || generation != _optionsGeneration) return;
      setState(() {
        _optionsError = error;
        _loadingOptions = false;
      });
    }
  }

  Future<void> _loadHistory({String? month, int page = 1}) async {
    final requestedMonth = month ?? _month;
    final generation = ++_historyGeneration;
    setState(() {
      if (month != null) _month = month;
      _page = page;
      _loadingHistory = true;
      _historyError = null;
      _generalHistory = null;
    });
    try {
      final history = await widget.controller.getGeneralHistory(
        month: requestedMonth,
        academicYearId: _selectedAcademicYearId,
        page: page,
      );
      if (!mounted || generation != _historyGeneration) {
        return;
      }
      setState(() {
        _generalHistory = history;
        _month ??= history.month;
        _loadingHistory = false;
      });
    } on ApiException catch (error) {
      if (!mounted || generation != _historyGeneration) {
        return;
      }
      setState(() {
        _historyError = error;
        _loadingHistory = false;
      });
    }
  }

  Future<void> _selectAcademicYear(int? yearId) async {
    if (yearId == _selectedAcademicYearId) return;
    setState(() => _selectedAcademicYearId = yearId);
    await _loadHistory(month: _month);
  }

  @override
  Widget build(BuildContext context) {
    final month = _month ?? _generalHistory?.month ?? _currentMonthString();
    final total = _generalHistory?.total ?? 0;
    final limit = _generalHistory?.limit ?? 20;
    final currentPage = _generalHistory?.page ?? _page;
    final totalPages = (total / limit).ceil().clamp(1, 9999).toInt();
    final summary = _generalHistory?.summary;

    return AttendancePageScroll(
      pageKey: const Key('dashboard-student-history'),
      children: [
        AttendanceSurfaceCard(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Riwayat Absensi Umum',
                style: TextStyle(
                  color: AttendanceColors.brandPrimaryText(context),
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 3),
              const Text(
                'Riwayat absensi umum sekolah berdasarkan catatan tersimpan.',
                style: TextStyle(
                  color: AttendanceColors.muted,
                  fontSize: 11.5,
                  height: 1.4,
                ),
              ),
              const SizedBox(height: 10),
              AttendanceMonthNavigator(
                month: formatAttendanceMonth(month),
                subtitle: 'Riwayat absensi umum sekolah',
                onPrevious: () => unawaited(
                  _loadHistory(month: shiftAttendanceMonth(month, -1)),
                ),
                onNext: () => unawaited(
                  _loadHistory(month: shiftAttendanceMonth(month, 1)),
                ),
              ),
              Text(
                'Riwayat absensi umum sekolah',
                key: const Key('student-history-scope'),
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: AttendanceColors.muted,
                  fontSize: 11,
                  height: 1.4,
                ),
              ),
              const SizedBox(height: 10),
              AttendanceFilterField<int>(
                key: const Key('student-history-year-filter'),
                label: 'Tahun ajaran',
                value: _selectedAcademicYearId,
                enabled: !_loadingOptions,
                items: [
                  const DropdownMenuItem<int>(
                    value: null,
                    child: Text('Semua tahun ajaran'),
                  ),
                  for (final year in _options?.academicYears ?? const [])
                    DropdownMenuItem<int>(
                      value: year.id,
                      child: Text(year.label, overflow: TextOverflow.ellipsis),
                    ),
                ],
                onChanged: (value) => unawaited(_selectAcademicYear(value)),
              ),
              if (_loadingOptions) ...[
                const SizedBox(height: 8),
                const LinearProgressIndicator(minHeight: 2),
              ] else if (_optionsError != null) ...[
                const SizedBox(height: 8),
                const AttendanceInlineNotice(
                  key: Key('student-history-options-error'),
                  icon: Icons.sync_problem_outlined,
                  message:
                      'Opsi tahun ajaran gagal dimuat. Riwayat umum tetap '
                      'ditampilkan tanpa filter tahun.',
                ),
                TextButton.icon(
                  key: const Key('student-history-options-retry-general'),
                  onPressed: () => unawaited(_loadOptions()),
                  icon: const Icon(Icons.refresh_rounded),
                  label: const Text('Muat ulang opsi tahun'),
                ),
              ],
              const SizedBox(height: 12),
              _StudentSummaryGrid(summary: summary),
            ],
          ),
        ),
        const SizedBox(height: 14),
        if (_loadingHistory)
          const AttendanceLoadingCard(
            key: Key('student-history-loading'),
            message: 'Memuat riwayat absensi umum...',
          )
        else if (_historyError != null)
          AttendanceErrorCard(
            key: const Key('student-history-error'),
            error: _historyError!,
            onRetry: () => unawaited(_loadHistory(month: _month, page: _page)),
          )
        else if (_generalHistory == null || _generalHistory!.items.isEmpty)
          const AttendanceEmptyCard(
            key: Key('student-general-history-empty'),
            icon: Icons.fact_check_outlined,
            title: 'Belum ada riwayat umum',
            message:
                'Belum ada siswa yang discan pada jenis absensi umum untuk '
                'bulan dan tahun ajaran yang dipilih.',
          )
        else
          for (final item in _generalHistory!.items) ...[
            _GeneralHistoryTile(item: item),
            const SizedBox(height: 10),
          ],
        if (total > limit)
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              IconButton(
                tooltip: 'Halaman sebelumnya',
                onPressed: currentPage > 1
                    ? () => unawaited(
                        _loadHistory(month: month, page: currentPage - 1),
                      )
                    : null,
                icon: const Icon(Icons.chevron_left_rounded),
              ),
              Text(
                'Halaman $currentPage dari $totalPages',
                style: TextStyle(color: AttendanceColors.muted, fontSize: 12),
              ),
              IconButton(
                tooltip: 'Halaman berikutnya',
                onPressed: currentPage < totalPages
                    ? () => unawaited(
                        _loadHistory(month: month, page: currentPage + 1),
                      )
                    : null,
                icon: const Icon(Icons.chevron_right_rounded),
              ),
            ],
          ),
      ],
    );
  }
}

class StudentSubjectHistoryPage extends StatefulWidget {
  const StudentSubjectHistoryPage({
    super.key,
    required this.attendance,
    required this.controller,
    this.initialClassId,
  });

  final AttendanceRepository attendance;
  final StudentAttendanceController controller;
  final int? initialClassId;

  @override
  State<StudentSubjectHistoryPage> createState() =>
      _StudentSubjectHistoryPageState();
}

class _StudentSubjectHistoryPageState extends State<StudentSubjectHistoryPage> {
  StudentClasses? _classes;
  StudentClassOption? _selectedClass;
  StudentHistory? _history;
  ApiException? _optionsError;
  ApiException? _historyError;
  bool _loadingOptions = true;
  bool _loadingHistory = false;
  String? _month;
  int? _selectedAcademicYearId;
  int _page = 1;
  int _optionsGeneration = 0;
  int _historyGeneration = 0;

  @override
  void initState() {
    super.initState();
    widget.controller.stopScan(notify: false);
    unawaited(_loadOptions());
  }

  Future<void> _loadOptions({bool loadHistory = true}) async {
    final generation = ++_optionsGeneration;
    setState(() {
      _loadingOptions = true;
      _optionsError = null;
    });
    try {
      final classes = await widget.controller.getHistoryClasses();
      if (!mounted || generation != _optionsGeneration) return;
      StudentClassOption? selected;
      for (final item in classes.items) {
        if (item.id == (_selectedClass?.id ?? widget.initialClassId)) {
          selected = item;
          break;
        }
      }
      selected ??= classes.items.isEmpty ? null : classes.items.first;
      setState(() {
        _classes = classes;
        _selectedClass = selected;
        _loadingOptions = false;
      });
      if (loadHistory && selected != null) {
        await _loadHistory(classId: selected.id, month: _month);
      }
    } on ApiException catch (error) {
      if (!mounted || generation != _optionsGeneration) return;
      setState(() {
        _optionsError = error;
        _loadingOptions = false;
      });
    }
  }

  Future<void> _loadHistory({int? classId, String? month, int page = 1}) async {
    final selectedClassId = classId ?? _selectedClass?.id;
    final requestedMonth = month ?? _month;
    if (selectedClassId == null) {
      setState(() {
        if (month != null) _month = month;
        _loadingHistory = false;
        _historyError = null;
        _history = null;
      });
      return;
    }
    final generation = ++_historyGeneration;
    setState(() {
      if (month != null) _month = month;
      _page = page;
      _loadingHistory = true;
      _historyError = null;
      _history = null;
    });
    try {
      final history = await widget.attendance.getStudentHistory(
        classId: selectedClassId,
        month: requestedMonth,
        academicYearId: _selectedAcademicYearId,
        page: page,
      );
      if (!mounted || generation != _historyGeneration) return;
      setState(() {
        _history = history;
        _month ??= history.month;
        _loadingHistory = false;
      });
    } on ApiException catch (error) {
      if (!mounted || generation != _historyGeneration) return;
      setState(() {
        _historyError = error;
        _loadingHistory = false;
      });
    }
  }

  Future<void> _retryOptions() async {
    await _loadOptions(loadHistory: false);
    if (!mounted || _selectedClass == null) return;
    await _loadHistory(classId: _selectedClass!.id, month: _month, page: _page);
  }

  Future<void> _selectClass(int? classId) async {
    if (classId == null || classId == _selectedClass?.id) return;
    for (final item in _classes?.items ?? const []) {
      if (item.id == classId) {
        setState(() {
          _selectedClass = item;
          _history = null;
        });
        await _loadHistory(classId: item.id, month: _month);
        return;
      }
    }
  }

  Future<void> _selectAcademicYear(int? yearId) async {
    if (yearId == _selectedAcademicYearId) return;
    setState(() => _selectedAcademicYearId = yearId);
    await _loadHistory(month: _month);
  }

  @override
  Widget build(BuildContext context) {
    final month = _month ?? _history?.month ?? _currentMonthString();
    final total = _history?.total ?? 0;
    final limit = _history?.limit ?? 20;
    final currentPage = _history?.page ?? _page;
    final totalPages = (total / limit).ceil().clamp(1, 9999).toInt();
    final scopeLabel = _selectedClass == null
        ? 'Riwayat jadwal mengajar saya'
        : 'Riwayat jadwal mengajar saya - ${_selectedClass!.label}';

    return Scaffold(
      appBar: AppBar(
        title: const Text('Absensi Mata Pelajaran'),
        backgroundColor: AttendanceColors.canvas,
        foregroundColor: AttendanceColors.brandPrimaryText(context),
      ),
      backgroundColor: AttendanceColors.canvas,
      body: SafeArea(
        child: AttendancePageScroll(
          pageKey: const Key('dashboard-student-subject-history'),
          children: [
            AttendanceSurfaceCard(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    'Riwayat',
                    style: TextStyle(
                      color: AttendanceColors.brandPrimaryText(context),
                      fontSize: 16,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 3),
                  const Text(
                    'Riwayat pelajaran hanya memuat jadwal yang diajar oleh akun ini.',
                    style: TextStyle(
                      color: AttendanceColors.muted,
                      fontSize: 11.5,
                      height: 1.4,
                    ),
                  ),
                  const SizedBox(height: 10),
                  AttendanceMonthNavigator(
                    month: formatAttendanceMonth(month),
                    subtitle: scopeLabel,
                    onPrevious: () => unawaited(
                      _loadHistory(
                        classId: _selectedClass?.id,
                        month: shiftAttendanceMonth(month, -1),
                      ),
                    ),
                    onNext: () => unawaited(
                      _loadHistory(
                        classId: _selectedClass?.id,
                        month: shiftAttendanceMonth(month, 1),
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    scopeLabel,
                    key: const Key('student-subject-history-scope'),
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: AttendanceColors.muted,
                      fontSize: 11,
                      height: 1.4,
                    ),
                  ),
                  const SizedBox(height: 10),
                  AttendanceFilterField<int>(
                    key: const Key('student-subject-history-year-filter'),
                    label: 'Tahun ajaran',
                    value: _selectedAcademicYearId,
                    items: [
                      const DropdownMenuItem<int>(
                        value: null,
                        child: Text('Semua tahun ajaran'),
                      ),
                      for (final year in _classes?.academicYears ?? const [])
                        DropdownMenuItem<int>(
                          value: year.id,
                          child: Text(
                            year.label,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                    ],
                    onChanged: (value) => unawaited(_selectAcademicYear(value)),
                  ),
                  if (_loadingOptions) ...[
                    const SizedBox(height: 8),
                    const LinearProgressIndicator(minHeight: 2),
                  ] else if (_optionsError != null) ...[
                    const SizedBox(height: 8),
                    const AttendanceInlineNotice(
                      key: Key('student-subject-history-options-error'),
                      icon: Icons.sync_problem_outlined,
                      message:
                          'Opsi kelas dan tahun gagal dimuat. Coba muat ulang '
                          'untuk membuka riwayat jadwal mengajar.',
                    ),
                    TextButton.icon(
                      key: const Key('student-subject-history-options-retry'),
                      onPressed: () => unawaited(_retryOptions()),
                      icon: const Icon(Icons.refresh_rounded),
                      label: const Text('Muat ulang opsi'),
                    ),
                  ] else if (_classes == null || _classes!.items.isEmpty)
                    const AttendanceInlineNotice(
                      key: Key('student-subject-history-empty-options'),
                      icon: Icons.school_outlined,
                      message:
                          'Akun ini belum memiliki kelas dari jadwal mata '
                          'pelajaran untuk membuka riwayat.',
                    )
                  else
                    AttendanceFilterField<int>(
                      key: const Key('student-subject-history-class-filter'),
                      label: 'Kelas',
                      value: _selectedClass?.id,
                      items: [
                        for (final item in _classes!.items)
                          DropdownMenuItem(
                            value: item.id,
                            child: Text(item.label),
                          ),
                      ],
                      onChanged: (value) => unawaited(_selectClass(value)),
                    ),
                  const SizedBox(height: 12),
                  _StudentSummaryGrid(summary: _history?.summary),
                ],
              ),
            ),
            const SizedBox(height: 14),
            if (_loadingHistory)
              const AttendanceLoadingCard(
                key: Key('student-subject-history-loading'),
                message: 'Memuat riwayat mata pelajaran...',
              )
            else if (_historyError != null)
              AttendanceErrorCard(
                key: const Key('student-subject-history-error'),
                error: _historyError!,
                onRetry: () => unawaited(
                  _loadHistory(
                    classId: _selectedClass?.id,
                    month: _month,
                    page: _page,
                  ),
                ),
              )
            else if (_history == null || _history!.items.isEmpty)
              const AttendanceEmptyCard(
                key: Key('student-subject-history-empty'),
                icon: Icons.insights_outlined,
                title: 'Belum ada riwayat',
                message:
                    'Belum ada status siswa yang tersimpan untuk kelas dan '
                    'filter yang dipilih.',
              )
            else
              for (final item in _history!.items) ...[
                _LessonHistoryTile(item: item),
                const SizedBox(height: 10),
              ],
            if (total > limit)
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  IconButton(
                    tooltip: 'Halaman sebelumnya',
                    onPressed: currentPage > 1
                        ? () => unawaited(
                            _loadHistory(
                              classId: _selectedClass?.id,
                              month: month,
                              page: currentPage - 1,
                            ),
                          )
                        : null,
                    icon: const Icon(Icons.chevron_left_rounded),
                  ),
                  Text(
                    'Halaman $currentPage dari $totalPages',
                    style: TextStyle(
                      color: AttendanceColors.muted,
                      fontSize: 12,
                    ),
                  ),
                  IconButton(
                    tooltip: 'Halaman berikutnya',
                    onPressed: currentPage < totalPages
                        ? () => unawaited(
                            _loadHistory(
                              classId: _selectedClass?.id,
                              month: month,
                              page: currentPage + 1,
                            ),
                          )
                        : null,
                    icon: const Icon(Icons.chevron_right_rounded),
                  ),
                ],
              ),
          ],
        ),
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
                            style: TextStyle(
                              color: AttendanceColors.brandPrimaryText(context),
                              fontSize: 18,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          Text(
                            entry.$1,
                            style: TextStyle(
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
                  ? 'Persentase hadir tidak tersedia karena belum ada '
                        'catatan tersimpan.'
                  : '${summary!.presentPercentage!.toStringAsFixed(1)}% '
                        'Hadir dari ${summary!.totalRecords} catatan '
                        'tersimpan',
              textAlign: TextAlign.center,
              style: TextStyle(
                color: AttendanceColors.muted,
                fontSize: 11,
                height: 1.4,
              ),
            ),
            const SizedBox(height: 4),
            const Text(
              'Siswa yang belum tercatat tidak termasuk perhitungan.',
              textAlign: TextAlign.center,
              style: TextStyle(
                color: AttendanceColors.muted,
                fontSize: 10,
                height: 1.35,
              ),
            ),
          ],
        );
      },
    );
  }
}

class _LessonHistoryTile extends StatelessWidget {
  const _LessonHistoryTile({required this.item});

  final StudentHistoryItem item;

  @override
  Widget build(BuildContext context) {
    return _HistoryTile(
      title: item.studentName,
      subtitle: '${formatAttendanceApiDate(item.date)} • ${item.statusLabel}',
      detail: item.schedule.label,
      status: item.status,
      note: [
        'Tahun ajaran: ${item.schedule.academicYear?.label ?? 'Tahun ajaran tidak tersedia'}',
        'Waktu scan: ${item.recordedTime ?? 'Waktu scan tidak tersedia'}',
        'Pencatat: ${item.recordedBy?.label ?? 'Pencatat tidak tersedia'}',
        if (item.studentNis != null) 'NIS ${item.studentNis}',
        if (item.note != null) 'Catatan: ${item.note}',
      ].join(' • '),
    );
  }
}

class _GeneralHistoryTile extends StatelessWidget {
  const _GeneralHistoryTile({required this.item});

  final StudentGeneralHistoryItem item;

  @override
  Widget build(BuildContext context) {
    return _HistoryTile(
      title: item.studentName,
      subtitle:
          '${formatAttendanceApiDate(item.date)} • ${item.statusLabel} '
          '${item.recordedTime}',
      detail: item.label,
      status: item.status,
      note: [
        'Tahun ajaran: ${item.academicYear?.label ?? 'Tahun ajaran tidak tersedia'}',
        'Waktu scan: ${item.recordedTime}',
        'Pencatat: ${item.recordedBy?.label ?? 'Pencatat tidak tersedia'}',
        'Kelas saat scan: ${item.classAtScan.label}',
        if (item.currentClassName != null)
          'Kelas saat ini: ${item.currentClassName}',
        if (item.studentNis != null) 'NIS ${item.studentNis}',
      ].join(' • '),
    );
  }
}

class _HistoryTile extends StatelessWidget {
  const _HistoryTile({
    required this.title,
    required this.subtitle,
    required this.detail,
    required this.status,
    this.note,
  });

  final String title;
  final String subtitle;
  final String detail;
  final String status;
  final String? note;

  @override
  Widget build(BuildContext context) {
    final color = status == 'HADIR'
        ? AttendanceColors.success
        : status == 'ALPHA'
        ? AttendanceColors.danger
        : AttendanceColors.warning;
    return AttendanceSurfaceCard(
      padding: const EdgeInsets.all(14),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: AttendanceColors.input,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(Icons.fact_check_outlined, color: color, size: 20),
          ),
          const SizedBox(width: 11),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: TextStyle(
                    color: AttendanceColors.brandPrimaryText(context),
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                Text(subtitle, style: TextStyle(color: color, fontSize: 11.5)),
                const SizedBox(height: 3),
                Text(
                  detail,
                  style: TextStyle(
                    color: AttendanceColors.muted,
                    fontSize: 11.5,
                    height: 1.4,
                  ),
                ),
                if (note?.isNotEmpty == true) ...[
                  const SizedBox(height: 3),
                  Text(
                    note!,
                    style: TextStyle(
                      color: AttendanceColors.muted,
                      fontSize: 10.5,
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

String _currentMonthString() {
  final now = DateTime.now();
  return '${now.year}-${now.month.toString().padLeft(2, '0')}';
}
