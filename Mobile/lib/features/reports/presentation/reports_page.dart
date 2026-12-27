import 'dart:async';

import 'package:flutter/material.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../data/reports_repository.dart';
import '../models/employee_attendance_report_models.dart';
import '../models/report_models.dart';
import 'employee_attendance_report_dialog.dart';
import 'report_details_page.dart';
import 'reports_controller.dart';

enum _ReportTab { summary, students, employees }

class ReportsPage extends StatefulWidget {
  const ReportsPage({
    super.key,
    required this.controller,
    required this.repository,
  });

  final ReportsController controller;
  final ReportsRepository repository;

  @override
  State<ReportsPage> createState() => _ReportsPageState();
}

class _ReportsPageState extends State<ReportsPage> {
  _ReportTab _selectedTab = _ReportTab.summary;
  EmployeeAttendanceReportType? _openingEmployeeReport;

  void _selectTab(_ReportTab tab) {
    if (_selectedTab == tab) return;
    setState(() => _selectedTab = tab);
  }

  void _openStudentContext({required int classId, required int scheduleId}) {
    setState(() => _selectedTab = _ReportTab.students);
    unawaited(
      widget.controller.selectContext(classId: classId, scheduleId: scheduleId),
    );
  }

  Future<void> _openEmployeeReport(EmployeeAttendanceReportType type) async {
    final report = widget.controller.report;
    if (report == null || _openingEmployeeReport != null) return;

    setState(() => _openingEmployeeReport = type);
    try {
      await showEmployeeAttendanceReportDialog(
        context: context,
        type: type,
        repository: widget.repository,
        schoolToday: report.date,
        onForbidden: (_) => widget.controller.markForbidden(),
      );
    } finally {
      if (mounted) {
        setState(() => _openingEmployeeReport = null);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.controller,
      builder: (context, _) {
        final report = widget.controller.report;
        if (widget.controller.loading && report == null) {
          return const _ReportLoading();
        }
        if (report == null) {
          return _ReportInitialError(
            error: widget.controller.error,
            onRetry: () => widget.controller.load(),
          );
        }
        return KeyedSubtree(
          key: const Key('reports-page'),
          child: RefreshIndicator(
            color: AppTheme.brandControl(context),
            onRefresh: widget.controller.refresh,
            child: CustomScrollView(
              key: ValueKey('reports-scroll-${_selectedTab.name}'),
              physics: const AlwaysScrollableScrollPhysics(),
              slivers: [
                if (widget.controller.refreshing)
                  SliverToBoxAdapter(
                    child: LinearProgressIndicator(
                      key: const Key('report-refresh-progress'),
                      minHeight: 3,
                      color: Theme.of(context).colorScheme.secondary,
                      backgroundColor: AppTheme.brandSurface(context),
                    ),
                  ),
                SliverPadding(
                  padding: EdgeInsets.fromLTRB(
                    MediaQuery.sizeOf(context).width < 360 ? 16 : 20,
                    16,
                    MediaQuery.sizeOf(context).width < 360 ? 16 : 20,
                    24,
                  ),
                  sliver: SliverList.list(
                    children: [
                      if (widget.controller.showingPrevious)
                        _StaleReportBanner(
                          updatedAt: report.updatedAtDisplay,
                          onRetry: widget.controller.refresh,
                        ),
                      if (widget.controller.error != null &&
                          widget.controller.error!.kind !=
                              ApiErrorKind.forbidden)
                        _RefreshErrorBanner(
                          message: widget.controller.error!.safeMessage,
                          onRetry: widget.controller.refresh,
                        ),
                      _ReportHeader(report: report),
                      const SizedBox(height: 16),
                      _ReportTabs(
                        selected: _selectedTab,
                        onSelected: _selectTab,
                      ),
                      const SizedBox(height: 16),
                      AnimatedSwitcher(
                        duration: MediaQuery.disableAnimationsOf(context)
                            ? Duration.zero
                            : const Duration(milliseconds: 180),
                        switchInCurve: Curves.easeOutCubic,
                        switchOutCurve: Curves.easeInCubic,
                        child: KeyedSubtree(
                          key: ValueKey(_selectedTab),
                          child: switch (_selectedTab) {
                            _ReportTab.summary => _SummarySection(
                              report: report,
                              repository: widget.repository,
                              onOpenStudentContext: _openStudentContext,
                              onOpenStudents: () =>
                                  _selectTab(_ReportTab.students),
                              onOpenEmployees: () =>
                                  _selectTab(_ReportTab.employees),
                            ),
                            _ReportTab.students => _StudentSection(
                              report: report,
                              controller: widget.controller,
                              repository: widget.repository,
                            ),
                            _ReportTab.employees => _EmployeeSection(
                              report: report,
                              repository: widget.repository,
                              controller: widget.controller,
                              openingReport: _openingEmployeeReport,
                              onOpenReport: (type) =>
                                  unawaited(_openEmployeeReport(type)),
                            ),
                          },
                        ),
                      ),
                      const SizedBox(height: 16),
                      const Text(
                        'Laporan hanya mencakup data sekolah dari sesi yang aktif. '
                        'Angka tidak tersedia tidak dianggap sebagai nol.',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: AppColors.muted,
                          fontSize: 11,
                          height: 1.45,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _ReportHeader extends StatelessWidget {
  const _ReportHeader({required this.report});

  final ReportSummary report;

  @override
  Widget build(BuildContext context) {
    final brandText = AppTheme.brandText(context);
    return Column(
      key: const Key('report-header'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          report.schoolName,
          key: const Key('report-school-name'),
          style: TextStyle(
            color: brandText,
            fontSize: 18,
            fontWeight: FontWeight.w700,
            height: 1.3,
          ),
        ),
        const SizedBox(height: 6),
        Wrap(
          spacing: 8,
          runSpacing: 3,
          children: [
            Text(
              '${report.weekday}, ${report.dateLabel}',
              style: const TextStyle(
                color: AppColors.muted,
                fontSize: 12.5,
                height: 1.4,
              ),
            ),
            if (report.academicYear != null)
              Text(
                'Tahun ajaran ${report.academicYear!.name ?? '${report.academicYear!.startDate}–${report.academicYear!.endDate}'}',
                style: const TextStyle(
                  color: AppColors.muted,
                  fontSize: 12,
                  height: 1.4,
                ),
              ),
          ],
        ),
        const SizedBox(height: 8),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 7,
              height: 7,
              margin: const EdgeInsets.only(top: 5),
              decoration: BoxDecoration(
                color: brandText,
                shape: BoxShape.circle,
              ),
            ),
            const SizedBox(width: 7),
            Expanded(
              child: Text.rich(
                TextSpan(
                  children: [
                    TextSpan(
                      text: 'Diperbarui ',
                      style: TextStyle(
                        color: brandText,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    TextSpan(text: report.updatedAtDisplay),
                  ],
                ),
                key: const Key('report-updated-at'),
                style: const TextStyle(
                  color: AppColors.muted,
                  fontSize: 11,
                  height: 1.4,
                ),
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _ReportTabs extends StatelessWidget {
  const _ReportTabs({required this.selected, required this.onSelected});

  final _ReportTab selected;
  final ValueChanged<_ReportTab> onSelected;

  @override
  Widget build(BuildContext context) {
    return Container(
      key: const Key('report-tabs'),
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: AppTheme.brandSurface(context),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: [
          _ReportTabButton(
            key: const Key('report-tab-summary'),
            label: 'Ringkasan',
            selected: selected == _ReportTab.summary,
            onTap: () => onSelected(_ReportTab.summary),
          ),
          _ReportTabButton(
            key: const Key('report-tab-students'),
            label: 'Siswa',
            selected: selected == _ReportTab.students,
            onTap: () => onSelected(_ReportTab.students),
          ),
          _ReportTabButton(
            key: const Key('report-tab-employees'),
            label: 'Pegawai',
            selected: selected == _ReportTab.employees,
            onTap: () => onSelected(_ReportTab.employees),
          ),
        ],
      ),
    );
  }
}

class _ReportTabButton extends StatelessWidget {
  const _ReportTabButton({
    super.key,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final foreground = selected
        ? scheme.onPrimary
        : AppTheme.brandText(context);
    return Expanded(
      child: Semantics(
        button: true,
        selected: selected,
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            onTap: onTap,
            borderRadius: BorderRadius.circular(12),
            child: AnimatedContainer(
              duration: MediaQuery.disableAnimationsOf(context)
                  ? Duration.zero
                  : const Duration(milliseconds: 160),
              constraints: const BoxConstraints(minHeight: 48),
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 9),
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: selected ? scheme.primary : Colors.transparent,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text(
                label,
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: foreground,
                  fontSize: 13.5,
                  height: 1.25,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _SummarySection extends StatelessWidget {
  const _SummarySection({
    required this.report,
    required this.repository,
    required this.onOpenStudentContext,
    required this.onOpenStudents,
    required this.onOpenEmployees,
  });

  final ReportSummary report;
  final ReportsRepository repository;
  final void Function({required int classId, required int scheduleId})
  onOpenStudentContext;
  final VoidCallback onOpenStudents;
  final VoidCallback onOpenEmployees;

  @override
  Widget build(BuildContext context) {
    return Column(
      key: const Key('report-summary-section'),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _SummaryTotals(report: report),
        const SizedBox(height: 16),
        _AttentionSummary(
          report: report,
          onOpenClass: (item) => onOpenStudentContext(
            classId: item.classInfo.id,
            scheduleId: item.schedule.id,
          ),
        ),
        const SizedBox(height: 16),
        _QuickAccessSection(
          report: report,
          onOpenStudents: onOpenStudents,
          onOpenEmployees: onOpenEmployees,
        ),
      ],
    );
  }
}

class _SummaryTotals extends StatelessWidget {
  const _SummaryTotals({required this.report});

  final ReportSummary report;

  @override
  Widget build(BuildContext context) {
    final totals = report.totals;
    return _ReportSurface(
      child: LayoutBuilder(
        builder: (context, constraints) {
          final scale = MediaQuery.textScalerOf(context).scale(1);
          final useRow = constraints.maxWidth >= 330 * scale.clamp(1.0, 1.35);
          final stats = [
            _SummaryStat(
              key: const Key('report-summary-students'),
              value: '${totals.studentsActive}',
              label: 'Siswa aktif',
            ),
            _SummaryStat(
              key: const Key('report-summary-employees'),
              value: '${totals.employeesActive}',
              label: 'Pegawai aktif',
            ),
            _SummaryStat(
              key: const Key('report-summary-classes'),
              value: '${totals.classes}',
              label: totals.classesLabel,
            ),
          ];
          if (!useRow) {
            return Column(
              children: [
                for (var index = 0; index < stats.length; index++) ...[
                  stats[index],
                  if (index < stats.length - 1)
                    const Divider(height: 20, color: AppColors.border),
                ],
              ],
            );
          }
          return Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              for (var index = 0; index < stats.length; index++) ...[
                Expanded(child: stats[index]),
                if (index < stats.length - 1)
                  const SizedBox(
                    height: 56,
                    child: VerticalDivider(width: 20, color: AppColors.border),
                  ),
              ],
            ],
          );
        },
      ),
    );
  }
}

class _SummaryStat extends StatelessWidget {
  const _SummaryStat({super.key, required this.value, required this.label});

  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          value,
          style: TextStyle(
            color: AppTheme.brandText(context),
            fontSize: 26,
            height: 1.05,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 5),
        Text(
          label,
          style: const TextStyle(
            color: AppColors.muted,
            fontSize: 12,
            height: 1.35,
          ),
        ),
      ],
    );
  }
}

class _AttentionSummary extends StatelessWidget {
  const _AttentionSummary({required this.report, required this.onOpenClass});

  final ReportSummary report;
  final ValueChanged<ReportClassAttention> onOpenClass;

  @override
  Widget build(BuildContext context) {
    final attention = report.attention;
    final employee = report.employeeAttendance;
    final subjects = report.studentAttendance.subjects;
    final studentStatusAvailable =
        subjects.available && subjects.classes.isNotEmpty;
    final allComplete =
        attention.classesTotal == 0 &&
        attention.employeesTotal == 0 &&
        employee.obligationAvailable &&
        studentStatusAvailable;

    return _ReportSurface(
      key: const Key('report-attention-section'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const _SectionHeader(
            title: 'Perlu diperiksa',
            subtitle: 'Data yang belum lengkap ditampilkan netral selama batas pengisian masih berlangsung.',
          ),
          const SizedBox(height: 12),
          if (allComplete)
            const _NeutralMessage(
              message: 'Tidak ada data yang perlu diperiksa hari ini.',
            )
          else ...[
            _AttentionOverviewRow(
              title: 'Absensi kelas',
              detail: !subjects.available
                  ? subjects.message ??
                        'Data jadwal siswa hari ini belum tersedia.'
                  : subjects.classes.isEmpty
                  ? 'Belum ada kelas atau jadwal siswa yang dapat diperiksa hari ini.'
                  : attention.classesTotal == 0
                  ? 'Semua kelas pada konteks hari ini sudah lengkap.'
                  : 'Masih ada data siswa yang belum diisi.',
              countLabel: studentStatusAvailable
                  ? '${attention.classesTotal}'
                  : '—',
            ),
            const SizedBox(height: 8),
            if (!employee.obligationAvailable)
              _UnavailableBox(
                message: _employeeObligationUnavailableMessage(employee),
              )
            else
              _AttentionOverviewRow(
                title: 'Presensi pegawai',
                detail: attention.employeesTotal == 0
                    ? 'Semua pegawai yang wajib hadir sudah memiliki data.'
                    : employee.attentionLabel,
                countLabel: '${attention.employeesTotal}',
              ),
            if (attention.classes.isNotEmpty ||
                attention.employees.isNotEmpty) ...[
              const SizedBox(height: 10),
              _ReportDisclosure(
                key: const Key('report-attention-disclosure'),
                title: 'Lihat yang belum lengkap',
                subtitle: 'Daftar singkat dari data yang tersedia.',
                children: [
                  for (final item in attention.classes)
                    _AttentionRow(
                      key: Key('report-attention-class-${item.classInfo.id}'),
                      title: item.classInfo.label,
                      detail:
                          '${item.notRecorded} siswa belum diabsen · ${item.schedule.label}',
                      onTap: () => onOpenClass(item),
                    ),
                  if (attention.classes.length < attention.classesTotal)
                    _PreviewLimitNote(
                      previewCount: attention.classes.length,
                      total: attention.classesTotal,
                      unit: 'kelas',
                    ),
                  if (attention.classes.isNotEmpty &&
                      attention.employees.isNotEmpty)
                    const Divider(height: 20, color: AppColors.border),
                  for (final employee in attention.employees)
                    _AttentionRow(
                      title: employee.name,
                      detail: employee.position ?? 'Pegawai',
                    ),
                  if (attention.employees.length < attention.employeesTotal)
                    _PreviewLimitNote(
                      previewCount: attention.employees.length,
                      total: attention.employeesTotal,
                      unit: 'pegawai',
                    ),
                ],
              ),
            ],
          ],
        ],
      ),
    );
  }
}

class _AttentionOverviewRow extends StatelessWidget {
  const _AttentionOverviewRow({
    required this.title,
    required this.detail,
    required this.countLabel,
  });

  final String title;
  final String detail;
  final String countLabel;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: TextStyle(
                  color: AppTheme.brandText(context),
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                detail,
                style: const TextStyle(
                  color: AppColors.muted,
                  fontSize: 11.5,
                  height: 1.4,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(width: 10),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
          decoration: BoxDecoration(
            color: AppTheme.brandSurface(context),
            borderRadius: BorderRadius.circular(999),
          ),
          child: Text(
            countLabel,
            style: TextStyle(
              color: AppTheme.brandText(context),
              fontSize: 12,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
      ],
    );
  }
}

class _PreviewLimitNote extends StatelessWidget {
  const _PreviewLimitNote({
    required this.previewCount,
    required this.total,
    required this.unit,
  });

  final int previewCount;
  final int total;
  final String unit;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 8),
      child: Text(
        'Menampilkan $previewCount dari $total $unit. Gunakan tab terkait untuk melihat rincian lengkap.',
        style: const TextStyle(
          color: AppColors.muted,
          fontSize: 10.5,
          height: 1.4,
        ),
      ),
    );
  }
}

class _QuickAccessSection extends StatelessWidget {
  const _QuickAccessSection({
    required this.report,
    required this.onOpenStudents,
    required this.onOpenEmployees,
  });

  final ReportSummary report;
  final VoidCallback onOpenStudents;
  final VoidCallback onOpenEmployees;

  @override
  Widget build(BuildContext context) {
    final employee = report.employeeAttendance;
    return _ReportSurface(
      child: Column(
        children: [
          _QuickAccessRow(
            key: const Key('report-open-students'),
            title: 'Siswa',
            subtitle: 'Lihat berdasarkan kelas dan jadwal',
            onTap: onOpenStudents,
          ),
          const Divider(height: 1, color: AppColors.border),
          _QuickAccessRow(
            key: const Key('report-open-employees'),
            title: 'Pegawai',
            subtitle: employee.availability.available
                ? '${employee.counts.present} dari ${employee.counts.employeeTotal} sudah masuk'
                : 'Detail kehadiran pegawai belum tersedia',
            onTap: onOpenEmployees,
          ),
        ],
      ),
    );
  }
}

class _QuickAccessRow extends StatelessWidget {
  const _QuickAccessRow({
    super.key,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: 'Buka laporan $title',
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(14),
          child: Container(
            constraints: const BoxConstraints(minHeight: 64),
            padding: const EdgeInsets.symmetric(vertical: 10),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        style: TextStyle(
                          color: AppTheme.brandText(context),
                          fontSize: 15,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        subtitle,
                        style: const TextStyle(
                          color: AppColors.muted,
                          fontSize: 11.5,
                          height: 1.4,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 10),
                Text(
                  'Lihat',
                  style: TextStyle(
                    color: AppTheme.brandText(context),
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                Icon(
                  Icons.chevron_right_rounded,
                  color: AppTheme.brandText(context),
                  size: 20,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _ReportSurface extends StatelessWidget {
  const _ReportSurface({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: _cardDecoration(),
      child: child,
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({required this.title, required this.subtitle});

  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: TextStyle(
            color: AppTheme.brandText(context),
            fontSize: 18,
            fontWeight: FontWeight.w700,
            height: 1.3,
          ),
        ),
        const SizedBox(height: 3),
        Text(
          subtitle,
          style: const TextStyle(
            color: AppColors.muted,
            fontSize: 12,
            height: 1.45,
          ),
        ),
      ],
    );
  }
}

class _ReportDisclosure extends StatelessWidget {
  const _ReportDisclosure({
    super.key,
    required this.title,
    required this.subtitle,
    required this.children,
  });

  final String title;
  final String subtitle;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return ExpansionTile(
      tilePadding: EdgeInsets.zero,
      childrenPadding: const EdgeInsets.only(bottom: 4),
      shape: const Border(),
      collapsedShape: const Border(),
      iconColor: AppTheme.brandText(context),
      collapsedIconColor: AppTheme.brandText(context),
      title: Text(
        title,
        style: TextStyle(
          color: AppTheme.brandText(context),
          fontSize: 13.5,
          fontWeight: FontWeight.w700,
        ),
      ),
      subtitle: Text(
        subtitle,
        style: const TextStyle(
          color: AppColors.muted,
          fontSize: 10.5,
          height: 1.4,
        ),
      ),
      children: children,
    );
  }
}

class _NeutralMessage extends StatelessWidget {
  const _NeutralMessage({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppTheme.brandSurface(context),
        borderRadius: BorderRadius.circular(13),
      ),
      child: Text(
        message,
        style: TextStyle(
          color: AppTheme.brandText(context),
          fontSize: 11.5,
          height: 1.45,
        ),
      ),
    );
  }
}

class _StudentSection extends StatelessWidget {
  const _StudentSection({
    required this.report,
    required this.controller,
    required this.repository,
  });

  final ReportSummary report;
  final ReportsController controller;
  final ReportsRepository repository;

  @override
  Widget build(BuildContext context) {
    final subjects = report.studentAttendance.subjects;
    return Column(
      key: const Key('report-student-section'),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const _SectionHeader(
          title: 'Kehadiran siswa',
          subtitle: 'Berdasarkan mata pelajaran hari ini',
        ),
        const SizedBox(height: 12),
        _AvailabilityNotice(
          available: report.studentAttendance.generalDaily.available,
          message:
              report.studentAttendance.generalDaily.message ??
              (report.studentAttendance.generalDaily.available
                  ? 'Kehadiran harian umum tersedia.'
                  : 'Kehadiran harian dari absensi umum belum tersedia.'),
        ),
        const SizedBox(height: 16),
        if (!subjects.available)
          _UnavailableBox(
            message: subjects.message ?? 'Data jadwal belum tersedia.',
          )
        else if (subjects.classes.isEmpty)
          const _UnavailableBox(
            message: 'Belum ada kelas dengan jadwal untuk dihitung hari ini.',
          )
        else
          _ReportSurface(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  'Kehadiran per mata pelajaran',
                  style: TextStyle(
                    color: AppTheme.brandText(context),
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 4),
                const Text(
                  'Satu jadwal dipilih untuk setiap hitungan.',
                  style: TextStyle(
                    color: AppColors.muted,
                    fontSize: 11.5,
                    height: 1.4,
                  ),
                ),
                const SizedBox(height: 12),
                _ContextSelectors(
                  subjects: subjects,
                  disabled: controller.refreshing,
                  onClassChanged: (classId) {
                    final option = subjects.classes.firstWhere(
                      (item) => item.classInfo.id == classId,
                    );
                    final schedule = option.schedules.firstOrNull;
                    if (schedule != null) {
                      unawaited(
                        controller.selectContext(
                          classId: classId,
                          scheduleId: schedule.id,
                        ),
                      );
                    }
                  },
                  onScheduleChanged: (scheduleId) {
                    final selectedClass = subjects.selectedClass;
                    if (selectedClass != null) {
                      unawaited(
                        controller.selectContext(
                          classId: selectedClass.id,
                          scheduleId: scheduleId,
                        ),
                      );
                    }
                  },
                ),
                if (subjects.selectedSchedule != null &&
                    subjects.selectedClass != null &&
                    subjects.selectedCounts != null) ...[
                  const SizedBox(height: 14),
                  _SelectedStudentContext(
                    classInfo: subjects.selectedClass!,
                    schedule: subjects.selectedSchedule!,
                    counts: subjects.selectedCounts!,
                  ),
                  const SizedBox(height: 10),
                  const _NeutralMessage(
                    message: 'Angka berikut hanya untuk kelas dan jadwal yang dipilih, bukan total kehadiran sekolah.',
                  ),
                  const SizedBox(height: 12),
                  _StudentCountGrid(
                    counts: subjects.selectedCounts!,
                    onOpen: (status, label) {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => ReportDetailsPage.student(
                            repository: repository,
                            onForbidden: controller.markForbidden,
                            status: status,
                            statusLabel: label,
                            classId: subjects.selectedClass!.id,
                            scheduleId: subjects.selectedSchedule!.id,
                            contextTitle: subjects.selectedSchedule!.label,
                          ),
                        ),
                      );
                    },
                  ),
                ] else ...[
                  const SizedBox(height: 12),
                  _UnavailableBox(
                    message:
                        subjects.selectedClass != null &&
                            subjects.selectedSchedule != null
                        ? 'Jumlah kehadiran untuk kelas dan jadwal ini belum tersedia.'
                        : 'Kelas ini belum memiliki jadwal mata pelajaran yang dapat dihitung hari ini.',
                  ),
                ],
              ],
            ),
          ),
        const SizedBox(height: 16),
        if (subjects.classSummaries.isEmpty)
          const _UnavailableBox(message: 'Belum ada kelas pada sekolah ini.')
        else
          _ReportSurface(
            child: _ReportDisclosure(
              key: const Key('report-class-recap'),
              title: 'Rekap per kelas',
              subtitle: 'Setiap kelas memakai jadwal paling awal hari ini. Ketuk kelas untuk memilih konteksnya.',
              children: [
                for (final summary in subjects.classSummaries)
                  _ClassSummaryRow(
                    summary: summary,
                    onTap: summary.schedule == null
                        ? null
                        : () => unawaited(
                            controller.selectContext(
                              classId: summary.classInfo.id,
                              scheduleId: summary.schedule!.id,
                            ),
                          ),
                  ),
              ],
            ),
          ),
      ],
    );
  }
}

class _SelectedStudentContext extends StatelessWidget {
  const _SelectedStudentContext({
    required this.classInfo,
    required this.schedule,
    required this.counts,
  });

  final ReportSchoolClass classInfo;
  final ReportSchedule schedule;
  final StudentAttendanceCounts counts;

  @override
  Widget build(BuildContext context) {
    return Container(
      key: const Key('report-selected-context'),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppTheme.brandSurface(context),
        borderRadius: BorderRadius.circular(13),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            classInfo.label,
            style: TextStyle(
              color: AppTheme.brandText(context),
              fontSize: 14,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 3),
          Text(
            schedule.label,
            key: const Key('report-selected-schedule'),
            style: const TextStyle(
              color: AppColors.muted,
              fontSize: 11.5,
              height: 1.4,
            ),
          ),
          const SizedBox(height: 3),
          Text(
            '${counts.studentTotal} siswa dalam kelas ini',
            style: const TextStyle(color: AppColors.muted, fontSize: 11),
          ),
        ],
      ),
    );
  }
}

class _ContextSelectors extends StatelessWidget {
  const _ContextSelectors({
    required this.subjects,
    required this.disabled,
    required this.onClassChanged,
    required this.onScheduleChanged,
  });

  final ReportSubjectAttendance subjects;
  final bool disabled;
  final ValueChanged<int> onClassChanged;
  final ValueChanged<int> onScheduleChanged;

  @override
  Widget build(BuildContext context) {
    final selectedClass = subjects.selectedClass;
    final schedules = subjects.classes
        .where((item) => item.classInfo.id == selectedClass?.id)
        .expand((item) => item.schedules)
        .toList(growable: false);
    return Column(
      children: [
        DropdownButtonFormField<int>(
          key: const Key('report-class-filter'),
          initialValue: selectedClass?.id,
          isExpanded: true,
          decoration: _dropdownDecoration(
            context,
            'Kelas',
            Icons.groups_2_outlined,
          ),
          items: [
            for (final option in subjects.classes)
              DropdownMenuItem(
                value: option.classInfo.id,
                child: Text(
                  option.classInfo.label,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
          ],
          onChanged: disabled
              ? null
              : (value) {
                  if (value != null) onClassChanged(value);
                },
        ),
        const SizedBox(height: 10),
        DropdownButtonFormField<int>(
          key: const Key('report-schedule-filter'),
          initialValue: subjects.selectedSchedule?.id,
          isExpanded: true,
          decoration: _dropdownDecoration(
            context,
            'Jadwal',
            Icons.schedule_outlined,
          ),
          items: [
            for (final schedule in schedules)
              DropdownMenuItem(
                value: schedule.id,
                child: Text(
                  schedule.selectorLabel,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
          ],
          onChanged: disabled || schedules.isEmpty
              ? null
              : (value) {
                  if (value != null) onScheduleChanged(value);
                },
        ),
      ],
    );
  }
}

class _StudentCountGrid extends StatelessWidget {
  const _StudentCountGrid({required this.counts, required this.onOpen});

  final StudentAttendanceCounts counts;
  final void Function(String status, String label) onOpen;

  @override
  Widget build(BuildContext context) {
    final items = [
      ('HADIR', 'Hadir', counts.hadir),
      ('SAKIT', 'Sakit', counts.sakit),
      ('IZIN', 'Izin', counts.izin),
      ('ALPHA', 'Alpa', counts.alpha),
      ('BELUM_DIABSEN', 'Belum diabsen', counts.belumDiabsen),
    ];
    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth < 340
            ? constraints.maxWidth
            : (constraints.maxWidth - 10) / 2;
        return Wrap(
          spacing: 10,
          runSpacing: 10,
          children: [
            for (final item in items)
              _CountButton(
                width: width,
                label: item.$2,
                value: '${item.$3}',
                key: Key('report-student-${item.$1.toLowerCase()}'),
                onTap: () => onOpen(item.$1, item.$2),
              ),
          ],
        );
      },
    );
  }
}

class _ClassSummaryRow extends StatelessWidget {
  const _ClassSummaryRow({required this.summary, this.onTap});

  final ReportClassSummary summary;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final counts = summary.counts;
    return Semantics(
      button: onTap != null,
      label: onTap == null
          ? '${summary.classInfo.label}, ${summary.studentsActive} siswa aktif, jadwal tidak tersedia'
          : '${summary.classInfo.label}, ${summary.studentsActive} siswa aktif, buka konteks',
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          key: Key('report-class-${summary.classInfo.id}'),
          onTap: onTap,
          borderRadius: BorderRadius.circular(15),
          child: Container(
            padding: const EdgeInsets.all(13),
            decoration: BoxDecoration(
              color: AppColors.background,
              borderRadius: BorderRadius.circular(15),
              border: Border.all(color: AppColors.border),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        summary.classInfo.label,
                        style: TextStyle(
                          color: AppTheme.brandText(context),
                          fontSize: 13.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        '${summary.studentsActive} siswa aktif',
                        style: const TextStyle(
                          color: AppColors.muted,
                          fontSize: 11,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        summary.schedule?.label ??
                            summary.availability?.message ??
                            'Jadwal tidak tersedia',
                        style: const TextStyle(
                          color: AppColors.muted,
                          fontSize: 10.5,
                          height: 1.4,
                        ),
                      ),
                      if (counts != null) ...[
                        const SizedBox(height: 7),
                        Text(
                          'H ${counts.hadir} • S ${counts.sakit} • I ${counts.izin} • A ${counts.alpha} • Belum ${counts.belumDiabsen}',
                          style: TextStyle(
                            color: AppTheme.brandText(context),
                            fontSize: 10.5,
                            fontWeight: FontWeight.w600,
                            height: 1.4,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                if (onTap != null)
                  const Icon(
                    Icons.chevron_right_rounded,
                    color: AppColors.muted,
                    size: 20,
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _EmployeeSection extends StatelessWidget {
  const _EmployeeSection({
    required this.report,
    required this.repository,
    required this.controller,
    required this.openingReport,
    required this.onOpenReport,
  });

  final ReportSummary report;
  final ReportsRepository repository;
  final ReportsController controller;
  final EmployeeAttendanceReportType? openingReport;
  final ValueChanged<EmployeeAttendanceReportType> onOpenReport;

  @override
  Widget build(BuildContext context) {
    final attendance = report.employeeAttendance;
    final counts = attendance.counts;
    final items = [
      (
        'SUDAH_MASUK',
        'Sudah masuk',
        '${counts.present}',
        'Termasuk keterlambatan',
        true,
      ),
      (
        'TERLAMBAT',
        'Terlambat',
        '${counts.late}',
        'Bagian dari sudah masuk',
        true,
      ),
      ('SAKIT', 'Sakit', '${counts.sick}', 'Izin valid hari ini', true),
      ('IZIN', 'Izin', '${counts.permit}', 'Termasuk dinas luar', true),
      (
        'BELUM_PRESENSI',
        attendance.attentionLabel,
        attendance.obligationAvailable ? '${counts.notCheckedIn}' : '—',
        attendance.obligationAvailable
            ? 'Sesuai jadwal wajib hadir'
            : 'Kewajiban hadir belum dapat ditentukan',
        attendance.obligationAvailable,
      ),
    ];
    return Column(
      key: const Key('report-employee-section'),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _SectionHeader(
          title: 'Kehadiran pegawai',
          subtitle: '${report.weekday}, ${report.dateLabel}',
        ),
        const SizedBox(height: 12),
        _AvailabilityNotice(
          available: attendance.availability.available,
          message:
              attendance.availability.message ??
              (attendance.availability.available
                  ? 'Data presensi pegawai tersedia.'
                  : 'Jadwal presensi hari ini belum tersedia.'),
        ),
        const SizedBox(height: 14),
        _EmployeeReportActions(
          report: report,
          controller: controller,
          openingReport: openingReport,
          onOpen: onOpenReport,
        ),
        if (attendance.holiday != null) ...[
          const SizedBox(height: 10),
          _NeutralMessage(
            message: attendance.holiday!.description?.isNotEmpty == true
                ? 'Hari libur: ${attendance.holiday!.description}'
                : 'Hari ini hari libur sekolah.',
          ),
        ],
        if (attendance.workSchedule != null) ...[
          const SizedBox(height: 10),
          _EmployeeWorkScheduleNote(schedule: attendance.workSchedule!),
        ],
        if (!attendance.availability.available) ...[
          const SizedBox(height: 12),
          const _UnavailableBox(
            message: 'Angka kehadiran pegawai tidak ditampilkan karena data presensi hari ini belum tersedia.',
          ),
        ] else ...[
          const SizedBox(height: 14),
          _ReportSurface(
            key: const Key('report-employee-summary'),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Sudah masuk',
                  style: TextStyle(color: AppColors.muted, fontSize: 12),
                ),
                const SizedBox(height: 5),
                Text(
                  '${counts.present}',
                  key: const Key('report-employee-present'),
                  style: TextStyle(
                    color: AppTheme.brandText(context),
                    fontSize: 28,
                    height: 1.05,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  'dari ${counts.employeeTotal} pegawai aktif',
                  style: const TextStyle(color: AppColors.muted, fontSize: 12),
                ),
                const SizedBox(height: 10),
                const Divider(height: 1, color: AppColors.border),
                const SizedBox(height: 10),
                Text(
                  '${counts.onTime} tepat waktu · ${counts.late} terlambat',
                  style: TextStyle(
                    color: AppTheme.brandText(context),
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 3),
                const Text(
                  'Terlambat sudah termasuk dalam jumlah sudah masuk.',
                  style: TextStyle(
                    color: AppColors.muted,
                    fontSize: 11,
                    height: 1.4,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          _ReportSurface(
            child: LayoutBuilder(
              builder: (context, constraints) {
                final scale = MediaQuery.textScalerOf(context).scale(1);
                final width = constraints.maxWidth < 340 || scale > 1.3
                    ? constraints.maxWidth
                    : (constraints.maxWidth - 10) / 2;
                return Wrap(
                  spacing: 10,
                  runSpacing: 10,
                  children: [
                    for (final item in items)
                      _CountButton(
                        width: width,
                        label: item.$2,
                        value: item.$3,
                        detail: item.$4,
                        key: Key('report-employee-${item.$1.toLowerCase()}'),
                        onTap: item.$5
                            ? () {
                                Navigator.of(context).push(
                                  MaterialPageRoute(
                                    builder: (_) => ReportDetailsPage.employee(
                                      repository: repository,
                                      onForbidden: controller.markForbidden,
                                      status: item.$1,
                                      statusLabel: item.$2,
                                      dateLabel:
                                          '${report.weekday}, ${report.dateLabel}',
                                    ),
                                  ),
                                );
                              }
                            : null,
                      ),
                  ],
                );
              },
            ),
          ),
          if (counts.notEvaluated > 0) ...[
            const SizedBox(height: 10),
            _NeutralMessage(
              message:
                  '${counts.notEvaluated} pegawai sudah masuk tetapi belum dievaluasi tepat waktu atau terlambat. Data tersebut tidak diklaim sebagai tepat waktu.',
            ),
          ],
          if (!attendance.obligationAvailable) ...[
            const SizedBox(height: 10),
            _UnavailableBox(
              message: _employeeObligationUnavailableMessage(attendance),
            ),
          ] else if (report.attention.employeesTotal > 0) ...[
            const SizedBox(height: 10),
            _ReportSurface(
              child: _ReportDisclosure(
                key: const Key('report-employee-missing'),
                title:
                    '${attendance.attentionLabel} · ${report.attention.employeesTotal} pegawai',
                subtitle:
                    'Daftar singkat pegawai yang belum memiliki data presensi.',
                children: [
                  for (final employee in report.attention.employees)
                    _AttentionRow(
                      title: employee.name,
                      detail: employee.position ?? 'Pegawai',
                    ),
                  if (report.attention.employees.length <
                      report.attention.employeesTotal)
                    _PreviewLimitNote(
                      previewCount: report.attention.employees.length,
                      total: report.attention.employeesTotal,
                      unit: 'pegawai',
                    ),
                ],
              ),
            ),
          ],
        ],
      ],
    );
  }
}

class _EmployeeReportActions extends StatelessWidget {
  const _EmployeeReportActions({
    required this.report,
    required this.controller,
    required this.openingReport,
    required this.onOpen,
  });

  final ReportSummary report;
  final ReportsController controller;
  final EmployeeAttendanceReportType? openingReport;
  final ValueChanged<EmployeeAttendanceReportType> onOpen;

  @override
  Widget build(BuildContext context) {
    final contextReady =
        controller.report != null &&
        !controller.forbidden &&
        report.date.trim().isNotEmpty;
    final busy = openingReport != null;
    return _ReportSurface(
      key: const Key('report-employee-pdf-actions'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const _SectionHeader(
            title: 'Laporan PDF absensi pegawai',
            subtitle:
                'Pilih rekap atau riwayat, lalu atur periode dan filter di '
                'formulir berikutnya.',
          ),
          const SizedBox(height: 12),
          _EmployeeReportActionButton(
            actionKey: const Key('employee-report-recap-button'),
            icon: Icons.summarize_outlined,
            label: 'Rekap Absensi (PDF)',
            detail: 'Rekap seluruh pegawai pada periode yang dipilih.',
            busy: openingReport == EmployeeAttendanceReportType.recap,
            onPressed: contextReady && !busy
                ? () => onOpen(EmployeeAttendanceReportType.recap)
                : null,
          ),
          const SizedBox(height: 10),
          _EmployeeReportActionButton(
            actionKey: const Key('employee-report-history-button'),
            icon: Icons.history_rounded,
            label: 'Riwayat Absensi (PDF)',
            detail: 'Riwayat dengan filter pegawai dan status kehadiran.',
            busy: openingReport == EmployeeAttendanceReportType.history,
            onPressed: contextReady && !busy
                ? () => onOpen(EmployeeAttendanceReportType.history)
                : null,
          ),
        ],
      ),
    );
  }
}

class _EmployeeReportActionButton extends StatelessWidget {
  const _EmployeeReportActionButton({
    required this.actionKey,
    required this.icon,
    required this.label,
    required this.detail,
    required this.busy,
    required this.onPressed,
  });

  final Key actionKey;
  final IconData icon;
  final String label;
  final String detail;
  final bool busy;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    return OutlinedButton(
      key: actionKey,
      onPressed: onPressed,
      style: OutlinedButton.styleFrom(
        minimumSize: const Size.fromHeight(62),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
        alignment: Alignment.centerLeft,
        foregroundColor: AppTheme.brandText(context),
        side: const BorderSide(color: AppColors.border),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(15)),
      ),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: AppTheme.brandSurface(context),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(
              busy ? Icons.hourglass_top_rounded : icon,
              color: AppTheme.brandText(context),
              size: 20,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  label,
                  style: const TextStyle(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  detail,
                  style: const TextStyle(
                    color: AppColors.muted,
                    fontSize: 11,
                    height: 1.4,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 6),
          const Icon(
            Icons.chevron_right_rounded,
            color: AppColors.muted,
            size: 19,
          ),
        ],
      ),
    );
  }
}

class _EmployeeWorkScheduleNote extends StatelessWidget {
  const _EmployeeWorkScheduleNote({required this.schedule});

  final ReportWorkSchedule schedule;

  @override
  Widget build(BuildContext context) {
    final checkIn = [
      schedule.startCheckIn,
      schedule.endCheckIn,
    ].whereType<String>().where((value) => value.trim().isNotEmpty).join('–');
    final checkOut = [
      schedule.startCheckOut,
      schedule.endCheckOut,
    ].whereType<String>().where((value) => value.trim().isNotEmpty).join('–');
    final details = [
      if (schedule.scheduledStartTime?.isNotEmpty == true)
        'Jadwal mulai ${schedule.scheduledStartTime}',
      if (checkIn.isNotEmpty) 'Masuk $checkIn',
      if (checkOut.isNotEmpty) 'Pulang $checkOut',
      'Toleransi ${schedule.lateToleranceMinutes} menit',
    ];

    return Container(
      key: const Key('report-employee-work-schedule'),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.background,
        borderRadius: BorderRadius.circular(13),
        border: Border.all(color: AppColors.border),
      ),
      child: Text(
        details.join(' · '),
        style: const TextStyle(
          color: AppColors.muted,
          fontSize: 11,
          height: 1.45,
        ),
      ),
    );
  }
}

class _AttentionRow extends StatelessWidget {
  const _AttentionRow({
    super.key,
    required this.title,
    required this.detail,
    this.onTap,
  });

  final String title;
  final String detail;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Container(
          constraints: const BoxConstraints(minHeight: 48),
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
          decoration: const BoxDecoration(
            border: Border(bottom: BorderSide(color: AppColors.border)),
          ),
          child: Row(
            children: [
              Container(
                width: 8,
                height: 8,
                decoration: BoxDecoration(
                  color: Theme.of(context).colorScheme.secondary,
                  shape: BoxShape.circle,
                ),
              ),
              const SizedBox(width: 9),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: TextStyle(
                        color: AppTheme.brandText(context),
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    Text(
                      detail,
                      style: const TextStyle(
                        color: AppColors.muted,
                        fontSize: 10.5,
                        height: 1.4,
                      ),
                    ),
                  ],
                ),
              ),
              if (onTap != null)
                const Icon(
                  Icons.chevron_right_rounded,
                  color: AppColors.muted,
                  size: 18,
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _CountButton extends StatelessWidget {
  const _CountButton({
    super.key,
    required this.width,
    required this.label,
    required this.value,
    required this.onTap,
    this.detail,
  });

  final double width;
  final String label;
  final String value;
  final String? detail;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: onTap != null,
      label: detail == null ? '$label, $value' : '$label, $value, $detail',
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(15),
          child: Container(
            width: width,
            constraints: const BoxConstraints(minHeight: 72),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: AppColors.background,
              borderRadius: BorderRadius.circular(15),
              border: Border.all(color: AppColors.border),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        value,
                        style: TextStyle(
                          color: AppTheme.brandText(context),
                          fontSize: 20,
                          height: 1.1,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        label,
                        style: const TextStyle(
                          color: AppColors.muted,
                          fontSize: 12,
                          height: 1.35,
                        ),
                      ),
                      if (detail != null) ...[
                        const SizedBox(height: 2),
                        Text(
                          detail!,
                          style: const TextStyle(
                            color: AppColors.muted,
                            fontSize: 12,
                            height: 1.4,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                if (onTap != null)
                  const Icon(
                    Icons.chevron_right_rounded,
                    color: AppColors.muted,
                    size: 17,
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _AvailabilityNotice extends StatelessWidget {
  const _AvailabilityNotice({required this.available, required this.message});

  final bool available;
  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: available
            ? AppTheme.brandSurface(context)
            : AppColors.warningSurface,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            available
                ? Icons.check_circle_outline_rounded
                : Icons.info_outline_rounded,
            color: available ? AppColors.success : AppColors.warning,
            size: 18,
          ),
          const SizedBox(width: 9),
          Expanded(
            child: Text(
              message,
              style: TextStyle(
                color: available ? AppColors.success : AppColors.warning,
                fontSize: 11.5,
                height: 1.45,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _UnavailableBox extends StatelessWidget {
  const _UnavailableBox({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.background,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.border),
      ),
      child: Text(
        message,
        style: const TextStyle(
          color: AppColors.muted,
          fontSize: 11.5,
          height: 1.45,
        ),
      ),
    );
  }
}

class _StaleReportBanner extends StatelessWidget {
  const _StaleReportBanner({required this.updatedAt, required this.onRetry});

  final String updatedAt;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final retryForeground = AppTheme.colorOnSurface(
      AppColors.warningSurface,
      Theme.of(context).colorScheme.primary,
    );
    return Container(
      key: const Key('report-stale-banner'),
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.warningSurface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.warningBorder),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.history_rounded, color: AppColors.warning, size: 18),
          const SizedBox(width: 9),
          Expanded(
            child: Text(
              'Menampilkan data sebelumnya. Pembaruan terakhir $updatedAt.',
              style: const TextStyle(
                color: AppColors.warning,
                fontSize: 11.5,
                height: 1.45,
              ),
            ),
          ),
          TextButton(
            onPressed: onRetry,
            style: TextButton.styleFrom(foregroundColor: retryForeground),
            child: const Text('Coba lagi'),
          ),
        ],
      ),
    );
  }
}

class _RefreshErrorBanner extends StatelessWidget {
  const _RefreshErrorBanner({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final retryForeground = AppTheme.colorOnSurface(
      AppColors.dangerSurface,
      Theme.of(context).colorScheme.primary,
    );
    return Container(
      key: const Key('report-refresh-error'),
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.dangerSurface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.dangerBorder),
      ),
      child: Row(
        children: [
          const Expanded(
            child: Text(
              'Laporan belum dapat diperbarui.',
              style: TextStyle(color: AppColors.danger, fontSize: 11.5),
            ),
          ),
          TextButton(
            onPressed: onRetry,
            style: TextButton.styleFrom(foregroundColor: retryForeground),
            child: const Text('Coba lagi'),
          ),
        ],
      ),
    );
  }
}

class _ReportLoading extends StatelessWidget {
  const _ReportLoading();

  @override
  Widget build(BuildContext context) {
    return Center(
      key: const Key('report-loading'),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          CircularProgressIndicator(color: AppTheme.brandControl(context)),
          const SizedBox(height: 14),
          const Text(
            'Memuat laporan sekolah...',
            style: TextStyle(color: AppColors.muted),
          ),
        ],
      ),
    );
  }
}

class _ReportInitialError extends StatelessWidget {
  const _ReportInitialError({required this.error, required this.onRetry});

  final ApiException? error;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final isForbidden = error?.kind == ApiErrorKind.forbidden;
    final scheme = Theme.of(context).colorScheme;
    final actionColor = AppTheme.actionFor(
      context,
      preferred: scheme.secondary,
    );
    final actionForeground = AppTheme.onActionFor(
      context,
      preferred: scheme.secondary,
    );
    return Center(
      key: const Key('report-error'),
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.error_outline_rounded, color: AppColors.danger),
            const SizedBox(height: 10),
            Text(
              isForbidden
                  ? 'Akses laporan sudah tidak tersedia.'
                  : error?.safeMessage ?? 'Laporan sekolah belum dapat dimuat.',
              textAlign: TextAlign.center,
              style: const TextStyle(color: AppColors.muted, height: 1.5),
            ),
            if (!isForbidden) ...[
              const SizedBox(height: 14),
              FilledButton(
                onPressed: onRetry,
                style: FilledButton.styleFrom(
                  backgroundColor: actionColor,
                  foregroundColor: actionForeground,
                ),
                child: Text(
                  'Coba lagi',
                  style: TextStyle(color: actionForeground),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

BoxDecoration _cardDecoration() {
  return BoxDecoration(
    color: AppColors.white,
    borderRadius: BorderRadius.circular(22),
    border: Border.all(color: AppColors.border),
  );
}

InputDecoration _dropdownDecoration(
  BuildContext context,
  String label,
  IconData icon,
) {
  OutlineInputBorder border(Color color) => OutlineInputBorder(
    borderRadius: BorderRadius.circular(14),
    borderSide: BorderSide(color: color),
  );
  return InputDecoration(
    labelText: label,
    prefixIcon: Icon(icon, color: AppTheme.brandText(context), size: 19),
    filled: true,
    fillColor: AppColors.white,
    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
    border: border(AppTheme.brandControl(context)),
    enabledBorder: border(AppTheme.brandControl(context)),
    focusedBorder: border(AppTheme.brandControl(context)),
    disabledBorder: border(AppColors.disabledSurface),
  );
}

String _employeeObligationUnavailableMessage(
  ReportEmployeeAttendance attendance,
) {
  const base = 'Kewajiban presensi pegawai belum dapat ditentukan hari ini.';
  final detail = attendance.availability.message?.trim();
  return detail == null || detail.isEmpty ? base : '$base $detail';
}
