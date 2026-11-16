import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/features/auth/presentation/login_screen.dart';

import 'test_helpers.dart';

Widget loginHarness(FakeSessionController controller) {
  final tenant = testTenant();
  return MaterialApp(
    theme: ThemeData(useMaterial3: true),
    home: LoginScreen(controller: controller, tenant: tenant),
  );
}

void main() {
  testWidgets('login mencegah submit ganda saat request masih berjalan', (
    tester,
  ) async {
    final controller = FakeSessionController()..loginGate = Completer<void>();
    await tester.pumpWidget(loginHarness(controller));
    await tester.enterText(find.byKey(const Key('login-username')), 'pegawai');
    await tester.enterText(find.byKey(const Key('login-password')), 'password');

    await tester.tap(find.byKey(const Key('login-submit')));
    await tester.pump();
    await tester.tap(find.byKey(const Key('login-submit')));
    await tester.pump();

    expect(controller.loginCalls, 1);
    controller.loginGate!.complete();
    await tester.pumpAndSettle();
  });

  testWidgets('password dikosongkan setelah login gagal', (tester) async {
    final controller = FakeSessionController()
      ..loginGate = Completer<void>()
      ..loginError = unauthorizedApiException;
    await tester.pumpWidget(loginHarness(controller));
    await tester.enterText(find.byKey(const Key('login-username')), 'pegawai');
    await tester.enterText(
      find.byKey(const Key('login-password')),
      'password-salah',
    );
    await tester.tap(find.byKey(const Key('login-submit')));
    await tester.pump();
    controller.loginGate!.complete();
    await tester.pumpAndSettle();

    final passwordField = tester.widget<TextFormField>(
      find.byKey(const Key('login-password')),
    );
    expect(passwordField.controller?.text, isEmpty);
    expect(find.text('Username atau password salah'), findsOneWidget);
  });
}
