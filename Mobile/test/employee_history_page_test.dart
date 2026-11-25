import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/core/network/api_exception.dart';
import 'package:selanga_mobile/core/theme/app_theme.dart';
import 'package:selanga_mobile/features/attendance/models/attendance_models.dart';
import 'package:selanga_mobile/features/attendance/presentation/employee_attendance_pages.dart';

import 'test_helpers.dart';

typedef _LoadEmployeeHistory = FutureOr<EmployeeHistory> Function(
  String? month,
  int page,
);

class _EmployeeHistoryRepository extends FakeAttendanceRepository {
  _EmployeeHistoryRepository(this.loadHistory);

  final _LoadEmployeeHistory loadHistory;
  final List<({String? month, int page})> requests = [];

  @override
  Future<EmployeeHistory> getEmployeeHistory({
    String? month,
    int page = 1,
    int limit = 20,
  }) async {
    requests.add((month: month, page: page));
    return await loadHistory(month, page);
  }
}

Widget _harness(FakeAttendanceRepository repository, {double textScale = 1}) {
  final tenant = testTenant();
  return MaterialApp(
    theme: AppTheme.fromTenant(tenant.primaryColor, tenant.secondaryColor),
    builder: (context, child) {
      final mediaQuery = MediaQuery.of(context);
      return MediaQuery(
        data: mediaQuery.copyWith(textScaler: TextScaler.linear(textScale)),
        child: child!,
      );
    },
    home: Scaffold(
      body: SafeArea(
        child: EmployeeHistoryPage(
          session: testSession(),
          attendance: repository,
        ),
      ),
    ),
  );
}

EmployeeHistory _history({
  String month = '2026-11',
  int page = 1,
  int total = 1,
  List<EmployeeHistoryItem>? items,
}) {
  return EmployeeHistory(
    serverTime: DateTime.utc(2026, 11, 21, 1),
    timezone: 'Asia/Jakarta',
    month: month,
    items:
        items ??
        [
          EmployeeHistoryItem(
            id: page,
            date: '$month-10',
            evaluation: 'ON_TIME',
            evaluationLabel: 'Tepat waktu',
            evaluationReason: 'Catatan $month halaman $page',
          ),
        ],
    total: total,
    page: page,
    limit: 20,
    summary: _summary,
  );
}

const _summary = EmployeeHistorySummary(
  totalRecords: 12,
  onTime: 10,
  late: 2,
  notEvaluated: 0,
  present: 12,
  lateIncludedInPresent: true,
  checkOutRecorded: 11,
  izinDays: 1,
  sakitDays: 0,
  cutiHamilDays: 0,
  dinasLuarDays: 0,
);

void main() {
  testWidgets('kartu bulan riwayat hanya memuat navigator ringkas', (
    tester,
  ) async {
    final repository = _EmployeeHistoryRepository(
      (_, _) => _history(
        month: '2026-11',
        total: 2,
        items: const [
          EmployeeHistoryItem(
            id: 1,
            date: '2026-11-10',
            evaluation: 'ON_TIME',
            evaluationLabel: 'Tepat waktu',
          ),
          EmployeeHistoryItem(
            id: 2,
            date: '2026-11-11',
            evaluation: 'LATE',
            evaluationLabel: 'Terlambat',
            evaluationReason: 'Melewati batas masuk',
          ),
        ],
      ),
    );

    await tester.pumpWidget(_harness(repository));
    await tester.pumpAndSettle();

    final picker = find.byKey(const Key('employee-history-month-picker'));
    expect(picker, findsOneWidget);
    expect(
      find.descendant(of: picker, matching: find.text('November 2026')),
      findsOneWidget,
    );
    for (final label in ['Hadir', 'Terlambat', 'Izin', 'Sakit']) {
      expect(
        find.descendant(of: picker, matching: find.text(label)),
        findsNothing,
      );
    }
    expect(find.text('Riwayat kehadiran Anda'), findsNothing);
    expect(find.text('Tepat waktu'), findsWidgets);
    expect(find.text('Terlambat'), findsOneWidget);
    expect(tester.getSize(picker).height, lessThanOrEqualTo(64));
    expect(repository.requests, [(month: null, page: 1)]);
  });

  testWidgets('navigator memuat bulan terpilih termasuk Desember ke Januari', (
    tester,
  ) async {
    final repository = _EmployeeHistoryRepository(
      (month, page) => _history(month: month ?? '2026-11', page: page),
    );

    await tester.pumpWidget(_harness(repository));
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const Key('attendance-month-previous')));
    await tester.pumpAndSettle();
    expect(find.text('Oktober 2026'), findsOneWidget);
    expect(find.text('Catatan 2026-10 halaman 1'), findsOneWidget);

    for (final expected in [
      ('November 2026', '2026-11'),
      ('Desember 2026', '2026-12'),
      ('Januari 2027', '2027-01'),
    ]) {
      await tester.tap(find.byKey(const Key('attendance-month-next')));
      await tester.pumpAndSettle();
      expect(find.text(expected.$1), findsOneWidget);
      expect(find.text('Catatan ${expected.$2} halaman 1'), findsOneWidget);
    }

    await tester.tap(find.byKey(const Key('attendance-month-previous')));
    await tester.pumpAndSettle();
    expect(find.text('Desember 2026'), findsOneWidget);
    expect(repository.requests.map((request) => request.month), [
      null,
      '2026-10',
      '2026-11',
      '2026-12',
      '2027-01',
      '2026-12',
    ]);
  });

  testWidgets('empty state akurat dan retry mempertahankan bulan', (
    tester,
  ) async {
    var failNext = false;
    final repository = _EmployeeHistoryRepository((month, page) {
      if (failNext) {
        failNext = false;
        throw const ApiException(
          kind: ApiErrorKind.offline,
          safeMessage: 'Tidak dapat terhubung ke server.',
        );
      }
      return _history(
        month: month ?? '2026-11',
        page: page,
        items: month == null ? const [] : null,
      );
    });

    await tester.pumpWidget(_harness(repository));
    await tester.pumpAndSettle();

    expect(
      find.byKey(const Key('employee-history-month-picker')),
      findsOneWidget,
    );
    expect(
      find.text('Tidak ada absensi pegawai pada bulan yang dipilih.'),
      findsOneWidget,
    );
    expect(find.textContaining('tetap dihitung pada ringkasan'), findsNothing);

    failNext = true;
    await tester.tap(find.byKey(const Key('attendance-month-next')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('employee-history-error')), findsOneWidget);

    await tester.tap(find.byKey(const Key('attendance-retry')));
    await tester.pumpAndSettle();
    expect(find.text('Desember 2026'), findsOneWidget);
    expect(repository.requests.last, (month: '2026-12', page: 1));
  });

  testWidgets('pagination dan retry mempertahankan halaman yang dipilih', (
    tester,
  ) async {
    var failedPageTwo = false;
    final repository = _EmployeeHistoryRepository((month, page) {
      if (page == 2 && !failedPageTwo) {
        failedPageTwo = true;
        throw const ApiException(
          kind: ApiErrorKind.offline,
          safeMessage: 'Tidak dapat terhubung ke server.',
        );
      }
      return _history(month: month ?? '2026-11', page: page, total: 21);
    });

    await tester.pumpWidget(_harness(repository));
    await tester.pumpAndSettle();

    await tester.tap(find.byTooltip('Halaman berikutnya'));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('employee-history-error')), findsOneWidget);

    await tester.tap(find.byKey(const Key('attendance-retry')));
    await tester.pumpAndSettle();

    expect(find.text('Catatan 2026-11 halaman 2'), findsOneWidget);
    expect(find.text('Halaman 2 dari 2'), findsOneWidget);
    expect(repository.requests.last, (month: '2026-11', page: 2));
  });

  testWidgets('respons bulan lama tidak menimpa pilihan terbaru', (
    tester,
  ) async {
    final older = Completer<EmployeeHistory>();
    final latest = Completer<EmployeeHistory>();
    var raceMode = false;
    var raceRequest = 0;
    final repository = _EmployeeHistoryRepository((month, page) {
      if (!raceMode) return _history(month: month ?? '2026-11', page: page);
      raceRequest++;
      return raceRequest == 1 ? older.future : latest.future;
    });

    await tester.pumpWidget(_harness(repository));
    await tester.pumpAndSettle();

    raceMode = true;
    await tester.tap(find.byKey(const Key('attendance-month-previous')));
    await tester.tap(find.byKey(const Key('attendance-month-next')));
    expect(raceRequest, 2);

    older.complete(_history(month: '2026-10'));
    await tester.pump();
    latest.complete(_history(month: '2026-12'));
    await tester.pumpAndSettle();

    expect(find.text('Desember 2026'), findsOneWidget);
    expect(find.text('Catatan 2026-12 halaman 1'), findsOneWidget);
    expect(find.text('Catatan 2026-10 halaman 1'), findsNothing);
  });

  testWidgets('navigator aman pada lebar 320 dan teks 1.5', (tester) async {
    await tester.binding.setSurfaceSize(const Size(320, 640));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    final repository = _EmployeeHistoryRepository(
      (month, page) => _history(month: month ?? '2026-09', page: page),
    );

    await tester.pumpWidget(_harness(repository, textScale: 1.5));
    await tester.pumpAndSettle();

    expect(find.text('September 2026'), findsOneWidget);
    expect(find.byTooltip('Bulan sebelumnya'), findsOneWidget);
    expect(find.byTooltip('Bulan berikutnya'), findsOneWidget);
    for (final key in ['attendance-month-previous', 'attendance-month-next']) {
      final size = tester.getSize(find.byKey(Key(key)));
      expect(size.width, greaterThanOrEqualTo(48));
      expect(size.height, greaterThanOrEqualTo(48));
    }
    expect(tester.takeException(), isNull);
  });
}
