import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:printing/printing.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../data/reports_repository.dart';
import '../models/employee_attendance_report_models.dart';
import 'employee_attendance_pdf.dart';

typedef PdfShareHandler = Future<void> Function(
  Uint8List bytes,
  String filename,
);

Future<bool?> showEmployeeAttendanceReportDialog({
  required BuildContext context,
  required EmployeeAttendanceReportType type,
  required ReportsRepository repository,
  required String schoolToday,
  PdfShareHandler? sharePdf,
  ValueChanged<ApiException>? onForbidden,
}) {
  return showDialog<bool>(
    context: context,
    barrierDismissible: false,
    builder: (_) => EmployeeAttendanceReportDialog(
      type: type,
      repository: repository,
      schoolToday: schoolToday,
      sharePdf: sharePdf,
      onForbidden: onForbidden,
    ),
  );
}

class EmployeeAttendanceReportDialog extends StatefulWidget {
  const EmployeeAttendanceReportDialog({
    super.key,
    required this.type,
    required this.repository,
    required this.schoolToday,
    this.sharePdf,
    this.onForbidden,
  });

  final EmployeeAttendanceReportType type;
  final ReportsRepository repository;
  final String schoolToday;
  final PdfShareHandler? sharePdf;
  final ValueChanged<ApiException>? onForbidden;

  @override
  State<EmployeeAttendanceReportDialog> createState() =>
      _EmployeeAttendanceReportDialogState();
}

class _EmployeeAttendanceReportDialogState
    extends State<EmployeeAttendanceReportDialog> {
  late DateTime _startDate;
  late DateTime _endDate;
  List<EmployeeAttendanceReportOption> _employees = const [];
  EmployeeAttendanceStatusFilter _status = EmployeeAttendanceStatusFilter.all;
  int _selectedEmployeeId = 0;
  bool _loadingEmployees = true;
  bool _submitting = false;
  bool _forbiddenHandled = false;
  String? _employeeLoadError;
  String? _message;

  @override
  void initState() {
    super.initState();
    final today = _parseDate(widget.schoolToday);
    _startDate = DateTime(today.year, today.month);
    _endDate = today;
    _loadEmployees();
  }

  Future<void> _loadEmployees() async {
    setState(() {
      _loadingEmployees = true;
      _employeeLoadError = null;
    });
    try {
      final options = await widget.repository
          .getEmployeeAttendanceReportOptions();
      if (!mounted) return;
      setState(() {
        _employees = options.employees;
        _loadingEmployees = false;
      });
    } on ApiException catch (error) {
      if (!mounted) return;
      if (_finishForbidden(error)) return;
      setState(() {
        _employeeLoadError = error.safeMessage;
        _loadingEmployees = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _employeeLoadError = 'Pilihan pegawai belum dapat dimuat. Periksa koneksi lalu coba lagi.';
        _loadingEmployees = false;
      });
    }
  }

  Future<void> _pickDate({required bool start}) async {
    final initial = start ? _startDate : _endDate;
    final firstDate = DateTime(2000);
    final lastDate = _parseDate(widget.schoolToday);
    final picked = await showDatePicker(
      context: context,
      initialDate: initial.isAfter(lastDate) ? lastDate : initial,
      firstDate: firstDate,
      lastDate: lastDate,
      helpText: start ? 'Pilih tanggal mulai' : 'Pilih tanggal selesai',
      cancelText: 'Batal',
      confirmText: 'Pilih',
    );
    if (picked == null || !mounted) return;
    setState(() {
      if (start) {
        _startDate = picked;
        if (_endDate.isBefore(picked)) _endDate = picked;
      } else {
        _endDate = picked;
      }
      _message = null;
    });
  }

  Future<void> _submit() async {
    if (_submitting || _loadingEmployees) return;
    final validation = _validate();
    if (validation != null) {
      setState(() => _message = validation);
      return;
    }

    setState(() {
      _submitting = true;
      _message = null;
    });
    try {
      final report = await widget.repository.getEmployeeAttendanceReport(
        type: widget.type,
        startDate: _apiDate(_startDate),
        endDate: _apiDate(_endDate),
        employeeId: _selectedEmployeeId == 0 ? null : _selectedEmployeeId,
        status: _status,
      );
      if (!mounted) return;
      if (!report.hasData) {
        setState(() {
          _message =
              'Tidak ada data absensi untuk filter yang dipilih. '
              'PDF belum dibuat.';
        });
        return;
      }
      final Uint8List bytes;
      try {
        bytes = await const EmployeeAttendancePdfGenerator().build(report);
      } catch (_) {
        if (!mounted) return;
        setState(() {
          _message =
              'PDF belum dapat dibuat. Filter Anda tetap tersimpan, '
              'silakan coba lagi.';
        });
        return;
      }
      final filename = employeeAttendanceReportFilename(report);
      final share = widget.sharePdf ?? _sharePdf;
      try {
        await share(bytes, filename);
      } catch (_) {
        if (!mounted) return;
        setState(() {
          _message =
              'PDF sudah dibuat, tetapi belum dapat dibagikan. '
              'Filter Anda tetap tersimpan, silakan coba lagi.';
        });
        return;
      }
      if (mounted) Navigator.of(context).pop(true);
    } on ApiException catch (error) {
      if (!mounted) return;
      if (_finishForbidden(error)) return;
      setState(() => _message = error.safeMessage);
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _message =
            'Laporan belum dapat dimuat. Filter Anda tetap tersimpan, '
            'silakan coba lagi.';
      });
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  bool _finishForbidden(ApiException error) {
    if (error.kind != ApiErrorKind.forbidden || widget.onForbidden == null) {
      return false;
    }
    if (_forbiddenHandled) return true;
    _forbiddenHandled = true;
    _employees = const [];
    _loadingEmployees = false;
    _submitting = false;
    _message = null;
    widget.onForbidden!(error);
    if (mounted && ModalRoute.of(context)?.isCurrent == true) {
      Navigator.of(context).pop(false);
    }
    return true;
  }

  Future<void> _sharePdf(Uint8List bytes, String filename) async {
    await Printing.sharePdf(bytes: bytes, filename: filename);
  }

  String? _validate() {
    if (_startDate.isAfter(_endDate)) {
      return 'Tanggal mulai tidak boleh melewati tanggal selesai.';
    }
    if (_endDate.isAfter(_parseDate(widget.schoolToday))) {
      return 'Tanggal selesai tidak boleh melewati hari ini.';
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    final title = widget.type == EmployeeAttendanceReportType.recap
        ? 'Cetak Rekap Absensi'
        : 'Cetak Riwayat Absensi';
    return Dialog(
      insetPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 20),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 520, maxHeight: 760),
        child: SafeArea(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 18, 10, 8),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        title,
                        style: TextStyle(
                          color: AppTheme.brandText(context),
                          fontSize: 19,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    IconButton(
                      tooltip: 'Tutup',
                      onPressed: _submitting
                          ? null
                          : () => Navigator.of(context).pop(false),
                      icon: const Icon(Icons.close_rounded),
                    ),
                  ],
                ),
              ),
              const Divider(height: 1, color: AppColors.border),
              Flexible(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(20, 16, 20, 10),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Text(
                        'Pilih periode dan filter. PDF hanya dibuat setelah '
                        'tekan Cetak PDF pada formulir ini.',
                        style: TextStyle(
                          color: AppColors.muted,
                          fontSize: 12,
                          height: 1.45,
                        ),
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(
                            child: _DateField(
                              key: const Key('employee-report-start-date'),
                              label: 'Tanggal mulai',
                              value: _displayDate(_startDate),
                              onTap: _submitting
                                  ? null
                                  : () => _pickDate(start: true),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: _DateField(
                              key: const Key('employee-report-end-date'),
                              label: 'Tanggal selesai',
                              value: _displayDate(_endDate),
                              onTap: _submitting
                                  ? null
                                  : () => _pickDate(start: false),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      if (_loadingEmployees)
                        const Padding(
                          padding: EdgeInsets.symmetric(vertical: 12),
                          child: Row(
                            children: [
                              SizedBox(
                                width: 18,
                                height: 18,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                ),
                              ),
                              SizedBox(width: 10),
                              Text(
                                'Memuat pilihan pegawai...',
                                style: TextStyle(
                                  color: AppColors.muted,
                                  fontSize: 12,
                                ),
                              ),
                            ],
                          ),
                        )
                      else if (_employeeLoadError != null)
                        _RetryBox(
                          message: _employeeLoadError!,
                          onRetry: _loadingEmployees ? null : _loadEmployees,
                        )
                      else
                        DropdownButtonFormField<int>(
                          key: const Key('employee-report-employee-filter'),
                          initialValue: _selectedEmployeeId,
                          isExpanded: true,
                          decoration: _inputDecoration(
                            context,
                            label: 'Pegawai',
                            icon: Icons.groups_2_outlined,
                          ),
                          items: [
                            const DropdownMenuItem(
                              value: 0,
                              child: Text('Semua Pegawai'),
                            ),
                            for (final employee in _employees)
                              DropdownMenuItem(
                                value: employee.id,
                                child: Text(
                                  [
                                    employee.name ?? 'Pegawai',
                                    if (employee.nip?.trim().isNotEmpty == true)
                                      'NIP ${employee.nip}',
                                  ].join(' - '),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                          ],
                          onChanged: _submitting
                              ? null
                              : (value) => setState(
                                  () => _selectedEmployeeId = value ?? 0,
                                ),
                        ),
                      if (widget.type ==
                          EmployeeAttendanceReportType.history) ...[
                        const SizedBox(height: 14),
                        DropdownButtonFormField<EmployeeAttendanceStatusFilter>(
                          key: const Key('employee-report-status-filter'),
                          initialValue: _status,
                          isExpanded: true,
                          decoration: _inputDecoration(
                            context,
                            label: 'Status kehadiran',
                            icon: Icons.filter_alt_outlined,
                          ),
                          items: [
                            for (final status
                                in EmployeeAttendanceStatusFilter.values)
                              DropdownMenuItem(
                                value: status,
                                child: Text(status.label),
                              ),
                          ],
                          onChanged: _submitting
                              ? null
                              : (value) => setState(
                                  () => _status =
                                      value ??
                                      EmployeeAttendanceStatusFilter.all,
                                ),
                        ),
                      ],
                      if (_message != null) ...[
                        const SizedBox(height: 14),
                        Container(
                          key: const Key('employee-report-message'),
                          padding: const EdgeInsets.all(11),
                          decoration: BoxDecoration(
                            color: AppColors.dangerSurface,
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: AppColors.dangerBorder),
                          ),
                          child: Text(
                            _message!,
                            style: const TextStyle(
                              color: AppColors.danger,
                              fontSize: 12,
                              height: 1.45,
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 18),
                child: Row(
                  children: [
                    Expanded(
                      child: TextButton(
                        onPressed: _submitting
                            ? null
                            : () => Navigator.of(context).pop(false),
                        child: const Text('Batal'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      flex: 2,
                      child: FilledButton.icon(
                        key: const Key('employee-report-submit'),
                        onPressed: _submitting || _loadingEmployees
                            ? null
                            : _submit,
                        icon: _submitting
                            ? const SizedBox(
                                width: 16,
                                height: 16,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                ),
                              )
                            : const Icon(Icons.picture_as_pdf_outlined),
                        label: Text(_submitting ? 'Memproses...' : 'Cetak PDF'),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DateField extends StatelessWidget {
  const _DateField({
    super.key,
    required this.label,
    required this.value,
    required this.onTap,
  });

  final String label;
  final String value;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: '$label, $value',
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: InputDecorator(
          decoration: InputDecoration(
            labelText: label,
            prefixIcon: Icon(
              Icons.calendar_month_outlined,
              color: AppTheme.brandText(context),
              size: 19,
            ),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
          ),
          child: Text(value),
        ),
      ),
    );
  }
}

class _RetryBox extends StatelessWidget {
  const _RetryBox({required this.message, required this.onRetry});

  final String message;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.warningSurface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.warningBorder),
      ),
      child: Row(
        children: [
          Expanded(
            child: Text(
              message,
              style: const TextStyle(
                color: AppColors.warning,
                fontSize: 12,
                height: 1.4,
              ),
            ),
          ),
          TextButton(onPressed: onRetry, child: const Text('Coba lagi')),
        ],
      ),
    );
  }
}

InputDecoration _inputDecoration(
  BuildContext context, {
  required String label,
  required IconData icon,
}) {
  return InputDecoration(
    labelText: label,
    prefixIcon: Icon(icon, color: AppTheme.brandText(context), size: 19),
    border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
    enabledBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: const BorderSide(color: AppColors.border),
    ),
  );
}

DateTime _parseDate(String value) {
  final parts = value.split('-');
  if (parts.length != 3) {
    throw FormatException('Tanggal sekolah tidak valid: $value');
  }
  return DateTime(
    int.parse(parts[0]),
    int.parse(parts[1]),
    int.parse(parts[2]),
  );
}

String _apiDate(DateTime value) =>
    '${value.year.toString().padLeft(4, '0')}-'
    '${value.month.toString().padLeft(2, '0')}-'
    '${value.day.toString().padLeft(2, '0')}';

String _displayDate(DateTime value) {
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  return '${value.day} ${months[value.month - 1]} ${value.year}';
}
