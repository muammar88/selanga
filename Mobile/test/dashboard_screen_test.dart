import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/features/dashboard/presentation/dashboard_screen.dart';

import 'test_helpers.dart';

void main() {
  testWidgets('dashboard menampilkan identitas pegawai dan sekolah', (
    tester,
  ) async {
    final controller = FakeSessionController(fakeSession: testSession());
    final tenant = testTenant()
      ..hydrate(
        schoolName: 'Sekolah Selanga',
        primaryColor: '#0f2155',
        secondaryColor: '#ffffff',
      );

    await tester.pumpWidget(
      MaterialApp(
        home: DashboardScreen(controller: controller, tenant: tenant),
      ),
    );

    expect(find.text('Pegawai Selanga'), findsOneWidget);
    expect(find.text('Sekolah Selanga'), findsOneWidget);
    expect(find.text('Tenant aplikasi terverifikasi'), findsOneWidget);
  });
}
