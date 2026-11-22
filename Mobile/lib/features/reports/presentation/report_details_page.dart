import 'package:flutter/material.dart';

import '../../../core/network/api_exception.dart';
import '../data/reports_repository.dart';
import '../models/report_models.dart';

const _detailGreen = Color(0xFF173F36);
const _detailGold = Color(0xFFE9B824);
const _detailCanvas = Color(0xFFF7F4ED);
const _detailBorder = Color(0xFFE6E0D2);
const _detailMuted = Color(0xFF5B6B66);
const _detailDanger = Color(0xFF9B2C1F);

class ReportDetailsPage extends StatefulWidget {
  const ReportDetailsPage._({
    required this.repository,
    required this._kind,
    required this.status,
    required this.statusLabel,
    required this.contextTitle,
    required this.onForbidden,
    this.classId,
    this.scheduleId,
  });

  factory ReportDetailsPage.student({
    required ReportsRepository repository,
    required String status,
    required String statusLabel,
    required int classId,
    required int scheduleId,
    required String contextTitle,
    required VoidCallback onForbidden,
  }) {
    return ReportDetailsPage._(
      repository: repository,
      kind: _ReportDetailsKind.student,
      status: status,
      statusLabel: statusLabel,
      contextTitle: contextTitle,
      onForbidden: onForbidden,
      classId: classId,
      scheduleId: scheduleId,
    );
  }

  factory ReportDetailsPage.employee({
    required ReportsRepository repository,
    required String status,
    required String statusLabel,
    required String dateLabel,
    required VoidCallback onForbidden,
  }) {
    return ReportDetailsPage._(
      repository: repository,
      kind: _ReportDetailsKind.employee,
      status: status,
      statusLabel: statusLabel,
      contextTitle: dateLabel,
      onForbidden: onForbidden,
    );
  }

  final ReportsRepository repository;
  final _ReportDetailsKind _kind;
  final String status;
  final String statusLabel;
  final String contextTitle;
  final VoidCallback onForbidden;
  final int? classId;
  final int? scheduleId;

  @override
  State<ReportDetailsPage> createState() => _ReportDetailsPageState();
}

enum _ReportDetailsKind { student, employee }

class _ReportDetailsPageState extends State<ReportDetailsPage> {
  final ScrollController _scrollController = ScrollController();
  final List<ReportStudentDetailItem> _students = [];
  final List<ReportEmployeeDetailItem> _employees = [];
  ApiException? _error;
  bool _loading = true;
  bool _loadingMore = false;
  int _page = 0;
  int _total = 0;
  int _limit = 20;
  int _generation = 0;

  bool get _hasMore => _students.length + _employees.length < _total;

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_handleScroll);
    _loadPage(1);
  }

  @override
  void dispose() {
    _generation++;
    _scrollController
      ..removeListener(_handleScroll)
      ..dispose();
    super.dispose();
  }

  void _handleScroll() {
    if (!_scrollController.hasClients ||
        _scrollController.position.extentAfter > 280 ||
        !_hasMore ||
        _loading ||
        _loadingMore) {
      return;
    }
    _loadPage(_page + 1);
  }

  Future<void> _loadPage(int page) async {
    final generation = ++_generation;
    setState(() {
      if (page == 1) {
        _loading = true;
        _error = null;
        _students.clear();
        _employees.clear();
      } else {
        _loadingMore = true;
      }
    });

    try {
      if (widget._kind == _ReportDetailsKind.student) {
        final result = await widget.repository.getStudentDetails(
          classId: widget.classId!,
          scheduleId: widget.scheduleId!,
          status: widget.status,
          page: page,
          limit: _limit,
        );
        if (!mounted || generation != _generation) return;
        setState(() {
          _students.addAll(result.items);
          _total = result.total;
          _page = result.page;
          _limit = result.limit;
          _loading = false;
          _loadingMore = false;
          _error = null;
        });
      } else {
        final result = await widget.repository.getEmployeeDetails(
          status: widget.status,
          page: page,
          limit: _limit,
        );
        if (!mounted || generation != _generation) return;
        setState(() {
          _employees.addAll(result.items);
          _total = result.total;
          _page = result.page;
          _limit = result.limit;
          _loading = false;
          _loadingMore = false;
          _error = null;
        });
      }
    } on ApiException catch (error) {
      if (!mounted || generation != _generation) return;
      if (error.kind == ApiErrorKind.forbidden) {
        setState(() {
          _students.clear();
          _employees.clear();
          _total = 0;
          _error = null;
          _loading = false;
          _loadingMore = false;
        });
        widget.onForbidden();
        if (mounted) {
          Navigator.of(context).popUntil((route) => route.isFirst);
        }
        return;
      }
      setState(() {
        _error = error;
        _loading = false;
        _loadingMore = false;
      });
    } catch (_) {
      if (!mounted || generation != _generation) return;
      setState(() {
        _error = const ApiException(
          kind: ApiErrorKind.unknown,
          safeMessage: 'Rincian laporan belum dapat dimuat.',
        );
        _loading = false;
        _loadingMore = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final count = _students.length + _employees.length;
    return Scaffold(
      key: const Key('report-details-page'),
      backgroundColor: _detailCanvas,
      appBar: AppBar(
        backgroundColor: _detailGreen,
        foregroundColor: Colors.white,
        title: Text(
          widget.statusLabel,
          style: const TextStyle(fontWeight: FontWeight.w700),
        ),
      ),
      body: RefreshIndicator(
        color: _detailGreen,
        onRefresh: () => _loadPage(1),
        child: CustomScrollView(
          key: const Key('report-details-scroll'),
          controller: _scrollController,
          physics: const AlwaysScrollableScrollPhysics(),
          slivers: [
            SliverPadding(
              padding: EdgeInsets.fromLTRB(
                MediaQuery.sizeOf(context).width < 360 ? 16 : 20,
                20,
                MediaQuery.sizeOf(context).width < 360 ? 16 : 20,
                12,
              ),
              sliver: SliverToBoxAdapter(
                child: _DetailsIntro(
                  statusLabel: widget.statusLabel,
                  contextTitle: widget.contextTitle,
                  count: count,
                  total: _total,
                ),
              ),
            ),
            if (_loading)
              const SliverFillRemaining(
                hasScrollBody: false,
                child: Center(
                  child: CircularProgressIndicator(color: _detailGreen),
                ),
              )
            else if (_error != null && count == 0)
              SliverFillRemaining(
                hasScrollBody: false,
                child: _DetailsError(
                  message: _error!.safeMessage,
                  onRetry: () => _loadPage(1),
                ),
              )
            else if (count == 0)
              const SliverFillRemaining(
                hasScrollBody: false,
                child: _DetailsEmpty(),
              )
            else ...[
              SliverPadding(
                padding: const EdgeInsets.symmetric(horizontal: 20),
                sliver: SliverList.separated(
                  itemCount: count,
                  separatorBuilder: (_, _) => const SizedBox(height: 10),
                  itemBuilder: (context, index) {
                    if (widget._kind == _ReportDetailsKind.student) {
                      return _StudentDetailCard(item: _students[index]);
                    }
                    return _EmployeeDetailCard(item: _employees[index]);
                  },
                ),
              ),
              if (_error != null)
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(20, 14, 20, 0),
                    child: _InlineError(
                      message: _error!.safeMessage,
                      onRetry: () => _loadPage(_page + 1),
                    ),
                  ),
                ),
              if (_loadingMore)
                const SliverToBoxAdapter(
                  child: Padding(
                    padding: EdgeInsets.all(20),
                    child: Center(
                      child: CircularProgressIndicator(color: _detailGreen),
                    ),
                  ),
                )
              else if (!_hasMore)
                const SliverToBoxAdapter(
                  child: Padding(
                    padding: EdgeInsets.all(20),
                    child: Text(
                      'Semua rincian sudah ditampilkan.',
                      textAlign: TextAlign.center,
                      style: TextStyle(color: _detailMuted, fontSize: 12),
                    ),
                  ),
                ),
            ],
          ],
        ),
      ),
    );
  }
}

class _DetailsIntro extends StatelessWidget {
  const _DetailsIntro({
    required this.statusLabel,
    required this.contextTitle,
    required this.count,
    required this.total,
  });

  final String statusLabel;
  final String contextTitle;
  final int count;
  final int total;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: _detailGreen,
        borderRadius: BorderRadius.circular(22),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            statusLabel,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 21,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 5),
          Text(
            contextTitle,
            style: const TextStyle(
              color: Color(0xFFD9E5E0),
              fontSize: 12,
              height: 1.45,
            ),
          ),
          const SizedBox(height: 12),
          Text(
            '$count dari $total orang',
            style: const TextStyle(
              color: _detailGold,
              fontSize: 13,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}

class _StudentDetailCard extends StatelessWidget {
  const _StudentDetailCard({required this.item});

  final ReportStudentDetailItem item;

  @override
  Widget build(BuildContext context) {
    return _DetailCard(
      title: item.name,
      subtitle: [
        if (item.nis?.isNotEmpty == true) 'NIS ${item.nis}',
        if (item.className?.isNotEmpty == true) item.className!,
      ].join(' • '),
      status: item.statusLabel,
      note: item.note,
      time: item.updatedAtDisplay == null
          ? null
          : 'Diperbarui ${item.updatedAtDisplay}',
    );
  }
}

class _EmployeeDetailCard extends StatelessWidget {
  const _EmployeeDetailCard({required this.item});

  final ReportEmployeeDetailItem item;

  @override
  Widget build(BuildContext context) {
    final needsAttention =
        item.statusLabel == 'Belum presensi' || item.statusLabel == 'Terlambat';
    return _DetailCard(
      title: item.name,
      subtitle: [
        if (item.nip?.isNotEmpty == true) 'NIP ${item.nip}',
        if (item.position?.isNotEmpty == true) item.position!,
      ].join(' • '),
      status: item.statusLabel,
      note: [
        if (item.checkInTimeDisplay != null) 'Masuk ${item.checkInTimeDisplay}',
        if (item.evaluation == 'NOT_EVALUATED') 'Belum dievaluasi',
        if (item.permitLabel != null)
          'Izin: ${_permitLabel(item.permitLabel!)}',
      ].join(' • '),
      needsAttention: needsAttention,
    );
  }
}

class _DetailCard extends StatelessWidget {
  const _DetailCard({
    required this.title,
    required this.status,
    this.subtitle = '',
    this.note,
    this.time,
    this.needsAttention = false,
  });

  final String title;
  final String subtitle;
  final String status;
  final String? note;
  final String? time;
  final bool needsAttention;

  @override
  Widget build(BuildContext context) {
    final accent = needsAttention ? _detailDanger : _detailGreen;
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: _detailBorder),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 4,
            height: 52,
            decoration: BoxDecoration(
              color: accent,
              borderRadius: BorderRadius.circular(4),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    color: _detailGreen,
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                if (subtitle.isNotEmpty) ...[
                  const SizedBox(height: 3),
                  Text(
                    subtitle,
                    style: const TextStyle(
                      color: _detailMuted,
                      fontSize: 12,
                      height: 1.4,
                    ),
                  ),
                ],
                if (note?.trim().isNotEmpty == true) ...[
                  const SizedBox(height: 8),
                  Text(
                    note!,
                    style: const TextStyle(
                      color: _detailMuted,
                      fontSize: 12,
                      height: 1.45,
                    ),
                  ),
                ],
                if (time != null) ...[
                  const SizedBox(height: 5),
                  Text(
                    time!,
                    style: const TextStyle(color: _detailMuted, fontSize: 10.5),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
            decoration: BoxDecoration(
              color: needsAttention
                  ? const Color(0xFFFDF5F3)
                  : const Color(0xFFE8EFEC),
              borderRadius: BorderRadius.circular(999),
            ),
            child: Text(
              status,
              style: TextStyle(
                color: accent,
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

class _DetailsError extends StatelessWidget {
  const _DetailsError({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.error_outline_rounded, color: _detailDanger),
            const SizedBox(height: 10),
            Text(
              message,
              textAlign: TextAlign.center,
              style: const TextStyle(color: _detailMuted, height: 1.5),
            ),
            const SizedBox(height: 14),
            FilledButton(
              onPressed: onRetry,
              style: FilledButton.styleFrom(backgroundColor: _detailGreen),
              child: const Text('Coba lagi'),
            ),
          ],
        ),
      ),
    );
  }
}

class _InlineError extends StatelessWidget {
  const _InlineError({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFFFDF5F3),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFE9C4BD)),
      ),
      child: Row(
        children: [
          const Expanded(
            child: Text(
              'Rincian berikutnya belum dapat dimuat.',
              style: TextStyle(color: _detailDanger, fontSize: 12),
            ),
          ),
          TextButton(onPressed: onRetry, child: const Text('Coba lagi')),
        ],
      ),
    );
  }
}

class _DetailsEmpty extends StatelessWidget {
  const _DetailsEmpty();

  @override
  Widget build(BuildContext context) {
    return const Center(
      child: Padding(
        padding: EdgeInsets.all(24),
        child: Text(
          'Tidak ada data untuk status ini.',
          textAlign: TextAlign.center,
          style: TextStyle(color: _detailMuted),
        ),
      ),
    );
  }
}

String _permitLabel(String value) {
  return switch (value) {
    'sakit' => 'Sakit',
    'izin' => 'Izin',
    'dinas_luar' => 'Dinas luar',
    'cuti_hamil' => 'Cuti hamil',
    _ => value,
  };
}
