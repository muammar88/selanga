import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/core/network/api_exception.dart';
import 'package:selanga_mobile/features/reports/models/report_models.dart';
import 'package:selanga_mobile/features/reports/presentation/report_details_page.dart';

import 'test_helpers.dart';

class _ForbiddenSecondPageRepository extends FakeReportsRepository {
  @override
  Future<ReportStudentDetails> getStudentDetails({
    required int classId,
    required int scheduleId,
    required String status,
    int page = 1,
    int limit = 20,
  }) async {
    if (page > 1) {
      throw const ApiException(
        kind: ApiErrorKind.forbidden,
        statusCode: 403,
        safeMessage: 'Akses dicabut.',
      );
    }
    return ReportStudentDetails(
      status: status,
      statusLabel: 'Hadir',
      date: '2026-11-22',
      schedule: testReportSchedule(),
      items: [
        for (var index = 1; index <= 20; index++)
          ReportStudentDetailItem(
            id: index,
            name: 'Siswa $index',
            className: 'XI IPA 1',
            statusLabel: 'Hadir',
          ),
      ],
      total: 40,
      page: 1,
      limit: 20,
    );
  }
}

void main() {
  testWidgets('403 halaman berikutnya langsung mengosongkan daftar rincian', (
    tester,
  ) async {
    var forbidden = false;
    await tester.pumpWidget(
      MaterialApp(
        home: ReportDetailsPage.student(
          repository: _ForbiddenSecondPageRepository(),
          onForbidden: () => forbidden = true,
          status: 'HADIR',
          statusLabel: 'Hadir',
          classId: 3,
          scheduleId: 12,
          contextTitle: 'Matematika • XI IPA 1 • 08:00–09:30',
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Siswa 1'), findsOneWidget);

    await tester.drag(
      find.byKey(const Key('report-details-scroll')),
      const Offset(0, -4000),
    );
    await tester.pumpAndSettle();

    expect(forbidden, isTrue);
    expect(find.text('Siswa 1'), findsNothing);
    expect(find.text('Tidak ada data untuk status ini.'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
