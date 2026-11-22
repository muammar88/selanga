import 'package:flutter/material.dart';

import '../../../core/network/api_exception.dart';
import '../data/reports_repository.dart';
import '../models/report_models.dart';
import 'report_details_page.dart';
import 'reports_controller.dart';

const _reportGreen = Color(0xFF173F36);
const _reportGold = Color(0xFFE9B824);
const _reportCanvas = Color(0xFFF7F4ED);
const _reportBorder = Color(0xFFE6E0D2);
const _reportMuted = Color(0xFF5B6B66);
const _reportSurface = Color(0xFFE8EFEC);
const _reportDanger = Color(0xFF9B2C1F);
const _reportDangerSurface = Color(0xFFFDF5F3);
const _reportWarningSurface = Color(0xFFFFF7DF);

class ReportsPage extends StatelessWidget {
  const ReportsPage({
    super.key,
    required this.controller,
    required this.repository,
  });

  final ReportsController controller;
  final ReportsRepository repository;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final report = controller.report;
        if (controller.loading && report == null) {
          return const _ReportLoading();
        }
        if (report == null) {
          return _ReportInitialError(
            error: controller.error,
            onRetry: () => controller.load(),
          );
        }
        return RefreshIndicator(
          color: _reportGreen,
          onRefresh: controller.refresh,
          child: CustomScrollView(
            key: const Key('reports-page'),
            physics: const AlwaysScrollableScrollPhysics(),
            slivers: [
              if (controller.refreshing)
                const SliverToBoxAdapter(
                  child: LinearProgressIndicator(
                    minHeight: 3,
                    color: _reportGold,
                    backgroundColor: _reportSurface,
                  ),
                ),
              SliverPadding(
                padding: EdgeInsets.fromLTRB(
                  MediaQuery.sizeOf(context).width < 360 ? 16 : 20,
                  20,
                  MediaQuery.sizeOf(context).width < 360 ? 16 : 20,
                  24,
                ),
                sliver: SliverList.list(
                  children: [
                    if (controller.showingPrevious)
                      _StaleReportBanner(
                        updatedAt: report.updatedAtDisplay,
                        onRetry: controller.refresh,
                      ),
                    if (controller.error != null &&
                        controller.error!.kind != ApiErrorKind.forbidden)
                      _RefreshErrorBanner(
                        message: controller.error!.safeMessage,
                        onRetry: controller.refresh,
                      ),
                    _ReportHeader(report: report),
                    const SizedBox(height: 14),
                    _SummarySection(report: report),
                    const SizedBox(height: 14),
                    _StudentSection(
                      report: report,
                      controller: controller,
                      repository: repository,
                    ),
                    const SizedBox(height: 14),
                    _EmployeeSection(
                      report: report,
                      repository: repository,
                      controller: controller,
                    ),
                    const SizedBox(height: 14),
                    _AttentionSection(report: report, controller: controller),
                    const SizedBox(height: 8),
                    const Text(
                      'Laporan hanya mencakup data sekolah dari sesi yang aktif. '
                      'Angka tidak tersedia tidak dianggap sebagai nol.',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        color: _reportMuted,
                        fontSize: 11,
                        height: 1.45,
                      ),
                    ),
                  ],
                ),
              ),
            ],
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
    return Container(
      key: const Key('report-header'),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: _reportGreen,
        borderRadius: BorderRadius.circular(26),
        boxShadow: [
          BoxShadow(
            color: _reportGreen.withValues(alpha: 0.18),
            blurRadius: 24,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: Stack(
        children: [
          Positioned(
            right: -20,
            top: -26,
            child: Container(
              width: 110,
              height: 110,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: _reportGold.withValues(alpha: 0.12),
              ),
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 42,
                    height: 42,
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: const Icon(
                      Icons.assessment_outlined,
                      color: _reportGold,
                    ),
                  ),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Text(
                      'Laporan',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 24,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              Text(
                report.schoolName,
                key: const Key('report-school-name'),
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 16,
                  fontWeight: FontWeight.w600,
                  height: 1.4,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                '${report.weekday}, ${report.dateLabel}',
                style: const TextStyle(
                  color: Color(0xFFD8E4DF),
                  fontSize: 12.5,
                  height: 1.4,
                ),
              ),
              if (report.academicYear != null)
                Text(
                  'Tahun ajaran ${report.academicYear!.name ?? '${report.academicYear!.startDate}–${report.academicYear!.endDate}'}',
                  style: const TextStyle(
                    color: Color(0xFFD8E4DF),
                    fontSize: 11.5,
                    height: 1.45,
                  ),
                ),
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 7,
                ),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.09),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  'Diperbarui ${report.updatedAtDisplay}',
                  key: const Key('report-updated-at'),
                  style: const TextStyle(
                    color: Color(0xFFD8E4DF),
                    fontSize: 10.5,
                    height: 1.4,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _SummarySection extends StatelessWidget {
  const _SummarySection({required this.report});

  final ReportSummary report;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final itemWidth = constraints.maxWidth < 350
            ? constraints.maxWidth
            : (constraints.maxWidth - 12) / 2;
        return Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            _SummaryCard(
              width: itemWidth,
              label: 'Siswa aktif',
              value: '${report.totals.studentsActive}',
              icon: Icons.school_outlined,
            ),
            _SummaryCard(
              width: itemWidth,
              label: 'Pegawai aktif',
              value: '${report.totals.employeesActive}',
              icon: Icons.badge_outlined,
            ),
            _SummaryCard(
              width: itemWidth,
              label: report.totals.classesLabel,
              value: '${report.totals.classes}',
              icon: Icons.meeting_room_outlined,
            ),
          ],
        );
      },
    );
  }
}

class _SummaryCard extends StatelessWidget {
  const _SummaryCard({
    required this.width,
    required this.label,
    required this.value,
    required this.icon,
  });

  final double width;
  final String label;
  final String value;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: width,
      padding: const EdgeInsets.all(16),
      decoration: _cardDecoration(),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: _reportSurface,
              borderRadius: BorderRadius.circular(13),
            ),
            child: Icon(icon, color: _reportGreen, size: 20),
          ),
          const SizedBox(width: 11),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  value,
                  style: const TextStyle(
                    color: _reportGreen,
                    fontSize: 24,
                    height: 1.1,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  label,
                  style: const TextStyle(
                    color: _reportMuted,
                    fontSize: 11.5,
                    height: 1.35,
                  ),
                ),
              ],
            ),
          ),
        ],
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
    return _ReportCard(
      key: const Key('report-student-section'),
      title: 'Kehadiran siswa',
      subtitle:
          'Kehadiran umum ditampilkan terpisah dari data per mata pelajaran.',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _AvailabilityNotice(
            available: report.studentAttendance.generalDaily.available,
            message:
                report.studentAttendance.generalDaily.message ??
                'Kehadiran harian dari absensi umum belum tersedia.',
          ),
          const SizedBox(height: 14),
          const Text(
            'Kehadiran per mata pelajaran',
            style: TextStyle(
              color: _reportGreen,
              fontSize: 14,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 5),
          const Text(
            'Satu jadwal dipilih untuk setiap hitungan. Status antarkelas dapat '
            'berasal dari mata pelajaran berbeda dan tidak dijumlahkan sebagai '
            'total sekolah.',
            style: TextStyle(color: _reportMuted, fontSize: 11.5, height: 1.45),
          ),
          if (!subjects.available) ...[
            const SizedBox(height: 12),
            _UnavailableBox(
              message: subjects.message ?? 'Data jadwal belum tersedia.',
            ),
          ] else ...[
            const SizedBox(height: 14),
            _ContextSelectors(
              subjects: subjects,
              disabled: controller.refreshing,
              onClassChanged: (classId) {
                final option = subjects.classes.firstWhere(
                  (item) => item.classInfo.id == classId,
                );
                final schedule = option.schedules.firstOrNull;
                if (schedule != null) {
                  controller.selectContext(
                    classId: classId,
                    scheduleId: schedule.id,
                  );
                }
              },
              onScheduleChanged: (scheduleId) {
                final selectedClass = subjects.selectedClass;
                if (selectedClass != null) {
                  controller.selectContext(
                    classId: selectedClass.id,
                    scheduleId: scheduleId,
                  );
                }
              },
            ),
            if (subjects.selectedSchedule != null &&
                subjects.selectedClass != null &&
                subjects.selectedCounts != null) ...[
              const SizedBox(height: 12),
              Text(
                subjects.selectedSchedule!.label,
                key: const Key('report-selected-schedule'),
                style: const TextStyle(
                  color: _reportMuted,
                  fontSize: 11.5,
                  height: 1.45,
                ),
              ),
              const SizedBox(height: 10),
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
              const _UnavailableBox(
                message: 'Kelas ini belum memiliki jadwal mata pelajaran yang dapat dihitung hari ini.',
              ),
            ],
          ],
          const SizedBox(height: 16),
          const _SectionDividerTitle(
            title: 'Rekap per kelas',
            subtitle: 'Setiap kelas memakai jadwal paling awal hari ini. Ketuk baris untuk memilih konteksnya.',
          ),
          const SizedBox(height: 10),
          if (subjects.classSummaries.isEmpty)
            const _UnavailableBox(message: 'Belum ada kelas pada sekolah ini.')
          else
            for (final summary in subjects.classSummaries) ...[
              _ClassSummaryRow(
                summary: summary,
                onTap: summary.schedule == null
                    ? null
                    : () => controller.selectContext(
                        classId: summary.classInfo.id,
                        scheduleId: summary.schedule!.id,
                      ),
              ),
              const SizedBox(height: 8),
            ],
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
          decoration: _dropdownDecoration('Kelas', Icons.groups_2_outlined),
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
          decoration: _dropdownDecoration('Jadwal', Icons.schedule_outlined),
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
                value: item.$3,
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
              color: _reportCanvas,
              borderRadius: BorderRadius.circular(15),
              border: Border.all(color: _reportBorder),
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
                        style: const TextStyle(
                          color: _reportGreen,
                          fontSize: 13.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        '${summary.studentsActive} siswa aktif',
                        style: const TextStyle(
                          color: _reportMuted,
                          fontSize: 11,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        summary.schedule?.label ??
                            summary.availability?.message ??
                            'Jadwal tidak tersedia',
                        style: const TextStyle(
                          color: _reportMuted,
                          fontSize: 10.5,
                          height: 1.4,
                        ),
                      ),
                      if (counts != null) ...[
                        const SizedBox(height: 7),
                        Text(
                          'H ${counts.hadir} • S ${counts.sakit} • I ${counts.izin} • A ${counts.alpha} • Belum ${counts.belumDiabsen}',
                          style: const TextStyle(
                            color: _reportGreen,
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
                    color: _reportMuted,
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
  });

  final ReportSummary report;
  final ReportsRepository repository;
  final ReportsController controller;

  @override
  Widget build(BuildContext context) {
    final attendance = report.employeeAttendance;
    final counts = attendance.counts;
    final items = [
      ('SUDAH_MASUK', 'Sudah masuk', counts.present, 'Termasuk keterlambatan'),
      ('TERLAMBAT', 'Terlambat', counts.late, 'Bagian dari sudah masuk'),
      ('SAKIT', 'Sakit', counts.sick, 'Izin valid hari ini'),
      ('IZIN', 'Izin', counts.permit, 'Termasuk dinas luar'),
      (
        'BELUM_PRESENSI',
        attendance.attentionLabel,
        counts.notCheckedIn,
        'Sesuai jadwal wajib hadir',
      ),
    ];
    return _ReportCard(
      key: const Key('report-employee-section'),
      title: 'Kehadiran pegawai',
      subtitle: 'Masuk dihitung dari waktu check-in. Terlambat tidak ditambahkan lagi ke total masuk.',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _AvailabilityNotice(
            available: attendance.availability.available,
            message:
                attendance.availability.message ??
                'Jadwal presensi hari ini belum tersedia.',
          ),
          if (attendance.holiday != null) ...[
            const SizedBox(height: 8),
            Text(
              attendance.holiday!.description?.isNotEmpty == true
                  ? 'Hari libur: ${attendance.holiday!.description}'
                  : 'Hari ini hari libur sekolah.',
              style: const TextStyle(
                color: _reportMuted,
                fontSize: 11.5,
                height: 1.45,
              ),
            ),
          ],
          const SizedBox(height: 12),
          LayoutBuilder(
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
                      value: item.$3,
                      detail: item.$4,
                      key: Key('report-employee-${item.$1.toLowerCase()}'),
                      onTap:
                          item.$1 == 'BELUM_PRESENSI' &&
                              !attendance.obligationAvailable
                          ? null
                          : () {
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
                            },
                    ),
                ],
              );
            },
          ),
          if (counts.notEvaluated > 0) ...[
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.all(11),
              decoration: BoxDecoration(
                color: _reportWarningSurface,
                borderRadius: BorderRadius.circular(13),
              ),
              child: Text(
                '${counts.notEvaluated} pegawai sudah masuk tetapi belum dievaluasi '
                'tepat waktu atau terlambat. Data tersebut tidak diklaim sebagai tepat waktu.',
                style: const TextStyle(
                  color: _reportMuted,
                  fontSize: 11,
                  height: 1.45,
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _AttentionSection extends StatelessWidget {
  const _AttentionSection({required this.report, required this.controller});

  final ReportSummary report;
  final ReportsController controller;

  @override
  Widget build(BuildContext context) {
    final attention = report.attention;
    final empty =
        attention.classesTotal == 0 &&
        attention.employeesTotal == 0 &&
        report.employeeAttendance.obligationAvailable;
    return _ReportCard(
      key: const Key('report-attention-section'),
      title: 'Perlu perhatian',
      subtitle: 'Data belum lengkap ditampilkan netral selama batas pengisian masih berlangsung.',
      child: empty
          ? const _UnavailableBox(
              message:
                  'Tidak ada kelas atau pegawai yang memerlukan perhatian.',
            )
          : Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _AttentionHeading(
                  title: 'Kelas belum diisi',
                  count: attention.classesTotal,
                ),
                if (attention.classes.isEmpty)
                  const Text(
                    'Tidak ada kelas dengan konteks jadwal yang belum lengkap.',
                    style: TextStyle(
                      color: _reportMuted,
                      fontSize: 11.5,
                      height: 1.45,
                    ),
                  )
                else
                  for (final item in attention.classes) ...[
                    _AttentionRow(
                      title: item.classInfo.label,
                      detail:
                          '${item.notRecorded} siswa belum diabsen • ${item.schedule.label}',
                      onTap: () => controller.selectContext(
                        classId: item.classInfo.id,
                        scheduleId: item.schedule.id,
                      ),
                    ),
                  ],
                if (!report.employeeAttendance.obligationAvailable) ...[
                  const SizedBox(height: 12),
                  const _UnavailableBox(
                    message: 'Jadwal presensi pegawai belum dapat menentukan kewajiban hadir hari ini.',
                  ),
                ] else ...[
                  const SizedBox(height: 14),
                  _AttentionHeading(
                    title: report.employeeAttendance.attentionLabel,
                    count: attention.employeesTotal,
                  ),
                  if (attention.employees.isEmpty)
                    const Text(
                      'Semua pegawai wajib hadir sudah memiliki data presensi atau izin.',
                      style: TextStyle(
                        color: _reportMuted,
                        fontSize: 11.5,
                        height: 1.45,
                      ),
                    )
                  else
                    for (final employee in attention.employees)
                      _AttentionRow(
                        title: employee.name,
                        detail: employee.position ?? 'Pegawai',
                      ),
                ],
              ],
            ),
    );
  }
}

class _AttentionHeading extends StatelessWidget {
  const _AttentionHeading({required this.title, required this.count});

  final String title;
  final int count;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 7),
      child: Row(
        children: [
          Expanded(
            child: Text(
              title,
              style: const TextStyle(
                color: _reportGreen,
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: BoxDecoration(
              color: _reportWarningSurface,
              borderRadius: BorderRadius.circular(999),
            ),
            child: Text(
              '$count',
              style: const TextStyle(
                color: _reportDanger,
                fontSize: 10.5,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _AttentionRow extends StatelessWidget {
  const _AttentionRow({required this.title, required this.detail, this.onTap});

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
            border: Border(bottom: BorderSide(color: _reportBorder)),
          ),
          child: Row(
            children: [
              Container(
                width: 8,
                height: 8,
                decoration: const BoxDecoration(
                  color: _reportGold,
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
                      style: const TextStyle(
                        color: _reportGreen,
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    Text(
                      detail,
                      style: const TextStyle(
                        color: _reportMuted,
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
                  color: _reportMuted,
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
  final int value;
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
              color: _reportCanvas,
              borderRadius: BorderRadius.circular(15),
              border: Border.all(color: _reportBorder),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        '$value',
                        style: const TextStyle(
                          color: _reportGreen,
                          fontSize: 20,
                          height: 1.1,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        label,
                        style: const TextStyle(
                          color: _reportMuted,
                          fontSize: 11,
                          height: 1.35,
                        ),
                      ),
                      if (detail != null) ...[
                        const SizedBox(height: 2),
                        Text(
                          detail!,
                          style: const TextStyle(
                            color: _reportMuted,
                            fontSize: 9.5,
                            height: 1.3,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                if (onTap != null)
                  const Icon(
                    Icons.chevron_right_rounded,
                    color: _reportMuted,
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

class _ReportCard extends StatelessWidget {
  const _ReportCard({
    super.key,
    required this.title,
    required this.subtitle,
    required this.child,
  });

  final String title;
  final String subtitle;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: _cardDecoration(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            title,
            style: const TextStyle(
              color: _reportGreen,
              fontSize: 17,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            subtitle,
            style: const TextStyle(
              color: _reportMuted,
              fontSize: 11.5,
              height: 1.45,
            ),
          ),
          const SizedBox(height: 14),
          child,
        ],
      ),
    );
  }
}

class _SectionDividerTitle extends StatelessWidget {
  const _SectionDividerTitle({required this.title, required this.subtitle});

  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: const TextStyle(
            color: _reportGreen,
            fontSize: 14,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 3),
        Text(
          subtitle,
          style: const TextStyle(
            color: _reportMuted,
            fontSize: 10.5,
            height: 1.4,
          ),
        ),
      ],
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
        color: available ? _reportSurface : _reportWarningSurface,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            available
                ? Icons.check_circle_outline_rounded
                : Icons.info_outline_rounded,
            color: available ? _reportGreen : _reportDanger,
            size: 18,
          ),
          const SizedBox(width: 9),
          Expanded(
            child: Text(
              message,
              style: TextStyle(
                color: available ? _reportGreen : _reportMuted,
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
        color: _reportCanvas,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: _reportBorder),
      ),
      child: Text(
        message,
        style: const TextStyle(
          color: _reportMuted,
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
    return Container(
      key: const Key('report-stale-banner'),
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: _reportWarningSurface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFE8D28D)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.history_rounded, color: _reportDanger, size: 18),
          const SizedBox(width: 9),
          Expanded(
            child: Text(
              'Menampilkan data sebelumnya. Pembaruan terakhir $updatedAt.',
              style: const TextStyle(
                color: _reportMuted,
                fontSize: 11.5,
                height: 1.45,
              ),
            ),
          ),
          TextButton(onPressed: onRetry, child: const Text('Coba lagi')),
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
    return Container(
      key: const Key('report-refresh-error'),
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: _reportDangerSurface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFE9C4BD)),
      ),
      child: Row(
        children: [
          const Expanded(
            child: Text(
              'Laporan belum dapat diperbarui.',
              style: TextStyle(color: _reportDanger, fontSize: 11.5),
            ),
          ),
          TextButton(onPressed: onRetry, child: const Text('Coba lagi')),
        ],
      ),
    );
  }
}

class _ReportLoading extends StatelessWidget {
  const _ReportLoading();

  @override
  Widget build(BuildContext context) {
    return const Center(
      key: Key('report-loading'),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          CircularProgressIndicator(color: _reportGreen),
          SizedBox(height: 14),
          Text(
            'Memuat laporan sekolah...',
            style: TextStyle(color: _reportMuted),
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
    return Center(
      key: const Key('report-error'),
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.error_outline_rounded, color: _reportDanger),
            const SizedBox(height: 10),
            Text(
              isForbidden
                  ? 'Akses laporan sudah tidak tersedia.'
                  : error?.safeMessage ?? 'Laporan sekolah belum dapat dimuat.',
              textAlign: TextAlign.center,
              style: const TextStyle(color: _reportMuted, height: 1.5),
            ),
            if (!isForbidden) ...[
              const SizedBox(height: 14),
              FilledButton(
                onPressed: onRetry,
                style: FilledButton.styleFrom(backgroundColor: _reportGreen),
                child: const Text('Coba lagi'),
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
    color: Colors.white,
    borderRadius: BorderRadius.circular(22),
    border: Border.all(color: _reportBorder),
  );
}

InputDecoration _dropdownDecoration(String label, IconData icon) {
  OutlineInputBorder border(Color color) => OutlineInputBorder(
    borderRadius: BorderRadius.circular(14),
    borderSide: BorderSide(color: color),
  );
  return InputDecoration(
    labelText: label,
    prefixIcon: Icon(icon, color: _reportGreen, size: 19),
    filled: true,
    fillColor: _reportCanvas,
    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
    border: border(_reportBorder),
    enabledBorder: border(_reportBorder),
    focusedBorder: border(_reportGreen),
    disabledBorder: border(_reportBorder),
  );
}
