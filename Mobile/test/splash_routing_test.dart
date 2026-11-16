import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/app/app.dart';

import 'test_helpers.dart';

void main() {
  testWidgets('splash dengan sesi valid membuka dashboard', (tester) async {
    final config = testConfig();
    final tenant = testTenant();
    final controller = FakeSessionController()..restoredSession = testSession();

    await tester.pumpWidget(
      SelangaApp(config: config, controller: controller, tenant: tenant),
    );
    await tester.pumpAndSettle();

    expect(controller.restoreCalls, 1);
    expect(find.byKey(const Key('dashboard-user-name')), findsOneWidget);
  });
}
