import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/app/app_router.dart';
import 'package:selanga_mobile/core/theme/app_theme.dart';
import 'package:selanga_mobile/core/tenant/tenant_context.dart';
import 'package:selanga_mobile/features/auth/presentation/login_screen.dart';

import 'test_helpers.dart';

Widget loginHarness(
  FakeSessionController controller, {
  TenantContext? tenant,
  String? initialMessage,
  double textScale = 1,
  EdgeInsets viewInsets = EdgeInsets.zero,
  bool disableAnimations = true,
  GlobalKey<NavigatorState>? navigatorKey,
}) {
  final activeTenant = tenant ?? testTenant();
  return MaterialApp(
    navigatorKey: navigatorKey,
    theme: AppTheme.fromTenant(
      activeTenant.primaryColor,
      activeTenant.secondaryColor,
    ),
    builder: (context, child) {
      final mediaQuery = MediaQuery.of(context);
      return MediaQuery(
        data: mediaQuery.copyWith(
          textScaler: TextScaler.linear(textScale),
          viewInsets: viewInsets,
          disableAnimations: disableAnimations,
        ),
        child: child!,
      );
    },
    home: LoginScreen(
      controller: controller,
      tenant: activeTenant,
      initialMessage: initialMessage,
    ),
  );
}

Future<void> showSubmitButton(WidgetTester tester) async {
  await tester.ensureVisible(find.byKey(const Key('login-submit')));
  await tester.pump();
}

void expectSubmitContentCentered(WidgetTester tester, List<Finder> content) {
  expect(content, isNotEmpty);
  var bounds = tester.getRect(content.first);
  for (final finder in content.skip(1)) {
    bounds = bounds.expandToInclude(tester.getRect(finder));
  }
  final button = tester.getRect(find.byKey(const Key('login-submit')));
  expect((bounds.center.dx - button.center.dx).abs(), lessThanOrEqualTo(0.5));
  expect((bounds.center.dy - button.center.dy).abs(), lessThanOrEqualTo(0.5));
}

void main() {
  testWidgets('login mencegah submit ganda saat request masih berjalan', (
    tester,
  ) async {
    final controller = FakeSessionController()..loginGate = Completer<void>();
    await tester.pumpWidget(loginHarness(controller));
    await tester.enterText(find.byKey(const Key('login-username')), 'pegawai');
    await tester.enterText(find.byKey(const Key('login-password')), 'password');

    await showSubmitButton(tester);
    await tester.tap(find.byKey(const Key('login-submit')));
    await tester.pump();
    expect(
      tester
          .widget<TextFormField>(find.byKey(const Key('login-username')))
          .enabled,
      isFalse,
    );
    expect(
      tester
          .widget<TextFormField>(find.byKey(const Key('login-password')))
          .enabled,
      isFalse,
    );
    expect(
      tester
          .widget<IconButton>(find.byKey(const Key('login-password-toggle')))
          .onPressed,
      isNull,
    );
    expect(find.text('Memverifikasi...'), findsOneWidget);
    expect(find.byKey(const Key('login-loading-spinner')), findsOneWidget);
    await tester.tap(find.byKey(const Key('login-submit')));
    await tester.pump();

    expect(controller.loginCalls, 1);
    expect(controller.lastUsername, 'pegawai');
    expect(controller.lastPassword, 'password');
    controller.loginGate!.complete();
    await tester.pumpAndSettle();
    expect(
      tester
          .widget<TextFormField>(find.byKey(const Key('login-username')))
          .enabled,
      isTrue,
    );
  });

  testWidgets('spinner dan gradasi loading terlihat pada primary putih', (
    tester,
  ) async {
    final controller = FakeSessionController()..loginGate = Completer<void>();
    final tenant = testTenant(
      primaryColorValue: 0xFFFFFFFF,
      secondaryColorValue: 0xFFFFFFFF,
    )..hydrate(schoolName: 'Sekolah Putih');
    await tester.pumpWidget(loginHarness(controller, tenant: tenant));
    await tester.enterText(find.byKey(const Key('login-username')), 'pegawai');
    await tester.enterText(find.byKey(const Key('login-password')), 'password');
    await showSubmitButton(tester);
    await tester.tap(find.byKey(const Key('login-submit')));
    await tester.pump();

    final spinnerPaint = tester.widget<CustomPaint>(
      find.descendant(
        of: find.byKey(const Key('login-loading-spinner')),
        matching: find.byType(CustomPaint),
      ),
    );
    final spinnerColor = (spinnerPaint.key! as ValueKey<Color>).value;
    final buttonInk = tester.widget<Ink>(
      find.descendant(
        of: find.byKey(const Key('login-submit-decoration')),
        matching: find.byType(Ink),
      ),
    );
    final loadingGradient =
        (buttonInk.decoration! as BoxDecoration).gradient! as LinearGradient;
    final loadingColor = loadingGradient.colors.last;

    expect(spinnerColor, isNot(Colors.white));
    expect(loadingColor, isNot(Colors.white));
    expect(
      _contrastRatio(loadingColor, Colors.white),
      greaterThanOrEqualTo(AppTheme.minimumControlContrast),
    );
    expect(
      _minimumGradientContrast(loadingGradient, spinnerColor),
      greaterThanOrEqualTo(AppTheme.minimumTextContrast),
    );

    controller.loginGate!.complete();
    await tester.pumpAndSettle();
  });

  testWidgets('teks tombol login aman di seluruh gradasi teal', (tester) async {
    final tenant = testTenant(
      primaryColorValue: 0xFF0F766E,
      secondaryColorValue: 0xFF0F766E,
    )..hydrate(schoolName: 'Sekolah Teal');
    await tester.pumpWidget(
      loginHarness(FakeSessionController(), tenant: tenant),
    );
    await showSubmitButton(tester);

    final buttonInk = tester.widget<Ink>(
      find.descendant(
        of: find.byKey(const Key('login-submit-decoration')),
        matching: find.byType(Ink),
      ),
    );
    final gradient =
        (buttonInk.decoration! as BoxDecoration).gradient! as LinearGradient;
    final foreground = tester
        .widget<Text>(find.byKey(const Key('login-submit-label')))
        .style!
        .color!;

    expect(
      _minimumGradientContrast(gradient, foreground),
      greaterThanOrEqualTo(AppTheme.minimumTextContrast),
    );
  });

  testWidgets('tombol Masuk dapat dijalankan melalui aksi aksesibilitas', (
    tester,
  ) async {
    final controller = FakeSessionController();
    await tester.pumpWidget(loginHarness(controller));
    await tester.enterText(find.byKey(const Key('login-username')), 'pegawai');
    await tester.enterText(find.byKey(const Key('login-password')), 'password');
    final semantics = tester.ensureSemantics();

    final node = tester.getSemantics(find.byKey(const Key('login-submit')));
    expect(node.getSemanticsData().hasAction(SemanticsAction.tap), isTrue);
    tester.semantics.tap(find.semantics.byLabel('Masuk'));
    await tester.pump();

    expect(controller.loginCalls, 1);
    expect(controller.lastUsername, 'pegawai');
    expect(controller.lastPassword, 'password');
    semantics.dispose();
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
    await showSubmitButton(tester);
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

  testWidgets('username di-trim dan password asli dikirim', (tester) async {
    final controller = FakeSessionController();
    await tester.pumpWidget(loginHarness(controller));
    await tester.enterText(
      find.byKey(const Key('login-username')),
      '  pegawai  ',
    );
    await tester.enterText(
      find.byKey(const Key('login-password')),
      ' password awal ',
    );

    await showSubmitButton(tester);
    await tester.tap(find.byKey(const Key('login-submit')));
    await tester.pumpAndSettle();

    expect(controller.lastUsername, 'pegawai');
    expect(controller.lastPassword, ' password awal ');
  });

  testWidgets('login sukses membuka dashboard melalui navigator aplikasi', (
    tester,
  ) async {
    final controller = FakeSessionController()..loginSession = testSession();
    await tester.pumpWidget(
      loginHarness(controller, navigatorKey: AppRouter.navigatorKey),
    );
    await tester.enterText(find.byKey(const Key('login-username')), 'pegawai');
    await tester.enterText(find.byKey(const Key('login-password')), 'password');

    await showSubmitButton(tester);
    await tester.tap(find.byKey(const Key('login-submit')));
    await tester.pumpAndSettle();

    expect(controller.loginCalls, 1);
    expect(find.byKey(const Key('dashboard-screen')), findsOneWidget);
    expect(find.text('Absensi Pegawai'), findsWidgets);
    expect(find.byKey(const Key('login-submit')), findsNothing);
  });

  testWidgets('validasi kosong tidak mengirim request', (tester) async {
    final controller = FakeSessionController();
    await tester.pumpWidget(loginHarness(controller));

    await showSubmitButton(tester);
    await tester.tap(find.byKey(const Key('login-submit')));
    await tester.pump();

    expect(controller.loginCalls, 0);
    expect(find.text('Username wajib diisi.'), findsOneWidget);
    expect(find.text('Kata sandi wajib diisi.'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('tombol visibilitas mengubah dan memberi label kata sandi', (
    tester,
  ) async {
    final controller = FakeSessionController();
    await tester.pumpWidget(loginHarness(controller));
    await tester.enterText(find.byKey(const Key('login-password')), 'rahasia');

    final passwordEditable = find.descendant(
      of: find.byKey(const Key('login-password')),
      matching: find.byType(EditableText),
    );
    expect(tester.widget<EditableText>(passwordEditable).obscureText, isTrue);
    expect(
      tester
          .widget<IconButton>(find.byKey(const Key('login-password-toggle')))
          .tooltip,
      'Tampilkan kata sandi',
    );
    expect(
      (tester
                  .widget<IconButton>(
                    find.byKey(const Key('login-password-toggle')),
                  )
                  .icon
              as Icon)
          .icon,
      Icons.visibility_off_outlined,
    );

    await tester.ensureVisible(find.byKey(const Key('login-password-toggle')));
    await tester.tap(find.byKey(const Key('login-password-toggle')));
    await tester.pump();

    expect(tester.widget<EditableText>(passwordEditable).obscureText, isFalse);
    expect(
      tester
          .widget<IconButton>(find.byKey(const Key('login-password-toggle')))
          .tooltip,
      'Sembunyikan kata sandi',
    );
    expect(
      (tester
                  .widget<IconButton>(
                    find.byKey(const Key('login-password-toggle')),
                  )
                  .icon
              as Icon)
          .icon,
      Icons.visibility_outlined,
    );
  });

  testWidgets('pesan sesi berakhir tetap terlihat dengan live region', (
    tester,
  ) async {
    final controller = FakeSessionController();
    await tester.pumpWidget(
      loginHarness(
        controller,
        initialMessage: 'Sesi Anda berakhir. Silakan login kembali.',
      ),
    );
    final semantics = tester.ensureSemantics();

    expect(
      find.text('Sesi Anda berakhir. Silakan login kembali.'),
      findsOneWidget,
    );
    expect(
      find.bySemanticsLabel('Sesi Anda berakhir. Silakan login kembali.'),
      findsOneWidget,
    );
    semantics.dispose();
  });

  testWidgets('animasi masuk bertahap dan tidak diulang saat input berubah', (
    tester,
  ) async {
    final controller = FakeSessionController();
    await tester.pumpWidget(loginHarness(controller, disableAnimations: false));

    FadeTransition welcomeFade() => tester.widget<FadeTransition>(
      find.descendant(
        of: find.byKey(const Key('login-rise-welcome')),
        matching: find.byType(FadeTransition),
      ),
    );

    expect(welcomeFade().opacity.value, lessThan(1));
    await tester.pump(const Duration(milliseconds: 300));
    expect(welcomeFade().opacity.value, inExclusiveRange(0, 1));
    await tester.pump(const Duration(milliseconds: 850));
    expect(welcomeFade().opacity.value, 1);

    await tester.enterText(find.byKey(const Key('login-username')), 'pegawai');
    await tester.pump(const Duration(milliseconds: 250));
    expect(welcomeFade().opacity.value, 1);
    expect(find.text('pegawai'), findsOneWidget);
  });

  testWidgets('reduce motion menampilkan konten langsung tanpa animasi masuk', (
    tester,
  ) async {
    final controller = FakeSessionController();
    await tester.pumpWidget(loginHarness(controller, disableAnimations: true));

    final welcomeFade = tester.widget<FadeTransition>(
      find.descendant(
        of: find.byKey(const Key('login-rise-welcome')),
        matching: find.byType(FadeTransition),
      ),
    );
    expect(welcomeFade.opacity.value, 1);
    expect(find.byKey(const Key('login-rise-actions')), findsOneWidget);
  });

  testWidgets('palet login mengikuti warna tenant merah dan oranye', (
    tester,
  ) async {
    final tenant = testTenant(
      appName: 'Selanga Mobile',
      primaryColorValue: 0xFFB42318,
    )..hydrate(schoolName: 'Sekolah Warna Merah', logo: null);
    final controller = FakeSessionController();

    await tester.pumpWidget(loginHarness(controller, tenant: tenant));

    final header = tester.widget<Container>(
      find.byKey(const Key('login-brand-header')),
    );
    expect(
      (header.decoration! as BoxDecoration).color,
      const Color(0xFFB42318),
    );

    final appName = tester.widget<Text>(
      find.byKey(const Key('login-app-name')),
    );
    expect(appName.style?.color, Colors.white);
    expect(
      tester.widget<Text>(find.byKey(const Key('login-title'))).textAlign,
      TextAlign.left,
    );

    final usernameDecorator = tester.widget<InputDecorator>(
      find.descendant(
        of: find.byKey(const Key('login-username')),
        matching: find.byType(InputDecorator),
      ),
    );
    expect(usernameDecorator.decoration.fillColor, Colors.white);

    final buttonInk = tester.widget<Ink>(
      find.descendant(
        of: find.byKey(const Key('login-submit-decoration')),
        matching: find.byType(Ink),
      ),
    );
    final buttonDecoration = buttonInk.decoration! as BoxDecoration;
    final gradient = buttonDecoration.gradient! as LinearGradient;
    final actionColor = gradient.colors.last;
    final actionForeground = tester
        .widget<Text>(find.byKey(const Key('login-submit-label')))
        .style!
        .color!;
    expect(actionColor.r, greaterThan(actionColor.b));
    expect(
      _contrastRatio(actionColor, Colors.white),
      greaterThanOrEqualTo(AppTheme.minimumControlContrast),
    );
    expect(
      _contrastRatio(actionForeground, actionColor),
      greaterThanOrEqualTo(AppTheme.minimumTextContrast),
    );

    final arrow = tester.widget<Container>(
      find.byKey(const Key('login-submit-arrow')),
    );
    expect((arrow.decoration! as BoxDecoration).color, const Color(0xFFB42318));
    expect(find.text('Portal Pegawai Sekolah'), findsNothing);
    expect(find.text('Sekolah Warna Merah'), findsOneWidget);
  });

  testWidgets('dialog lupa kata sandi explains fallback tanpa menghapus form', (
    tester,
  ) async {
    final controller = FakeSessionController();
    await tester.pumpWidget(loginHarness(controller));
    await tester.enterText(find.byKey(const Key('login-username')), 'pegawai');
    await tester.enterText(find.byKey(const Key('login-password')), 'rahasia');

    await tester.ensureVisible(find.byKey(const Key('login-forgot-password')));
    await tester.tap(find.byKey(const Key('login-forgot-password')));
    await tester.pumpAndSettle();

    expect(
      find.text('Untuk mengatur ulang kata sandi, hubungi admin sekolah Anda.'),
      findsOneWidget,
    );
    expect(controller.loginCalls, 0);

    await tester.tap(find.byKey(const Key('login-password-help-close')));
    await tester.pumpAndSettle();

    expect(
      tester
          .widget<TextFormField>(find.byKey(const Key('login-username')))
          .controller
          ?.text,
      'pegawai',
    );
    expect(
      tester
          .widget<TextFormField>(find.byKey(const Key('login-password')))
          .controller
          ?.text,
      'rahasia',
    );
  });

  testWidgets('divider dan biometrik tidak lagi tersedia', (tester) async {
    final controller = FakeSessionController();
    await tester.pumpWidget(loginHarness(controller));

    expect(find.text('atau'), findsNothing);
    expect(find.byKey(const Key('login-biometric')), findsNothing);
    expect(find.byIcon(Icons.fingerprint_rounded), findsNothing);
    expect(find.bySemanticsLabel('Masuk dengan sidik jari'), findsNothing);
  });

  testWidgets(
    'grup Masuk dan panah berada di pusat tombol pada berbagai lebar',
    (tester) async {
      tester.view.devicePixelRatio = 1;
      addTearDown(() {
        tester.view.resetDevicePixelRatio();
        tester.view.resetPhysicalSize();
      });

      for (final size in const [
        Size(320, 640),
        Size(390, 844),
        Size(800, 800),
      ]) {
        tester.view.physicalSize = size;
        await tester.pumpWidget(loginHarness(FakeSessionController()));
        await tester.pumpAndSettle();
        await showSubmitButton(tester);

        expectSubmitContentCentered(tester, [
          find.byKey(const Key('login-submit-label')),
          find.byKey(const Key('login-submit-arrow')),
        ]);
        final card = tester.getRect(find.byKey(const Key('login-form-card')));
        final button = tester.getRect(find.byKey(const Key('login-submit')));
        final horizontalInset = card.left + (size.width < 360 ? 16 : 20);
        expect(button.left, closeTo(horizontalInset, 0.5));
        expect(
          button.right,
          closeTo(card.right - (size.width < 360 ? 16 : 20), 0.5),
        );
        expect(tester.takeException(), isNull);
      }
    },
  );

  testWidgets('grup loading juga berada di pusat tombol', (tester) async {
    await tester.binding.setSurfaceSize(const Size(320, 640));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    final controller = FakeSessionController()..loginGate = Completer<void>();
    await tester.pumpWidget(loginHarness(controller));
    await tester.enterText(find.byKey(const Key('login-username')), 'pegawai');
    await tester.enterText(find.byKey(const Key('login-password')), 'password');
    await showSubmitButton(tester);
    await tester.tap(find.byKey(const Key('login-submit')));
    await tester.pump();

    expectSubmitContentCentered(tester, [
      find.byKey(const Key('login-loading-spinner')),
      find.byKey(const Key('login-submit-loading-label')),
    ]);
    expect(tester.takeException(), isNull);
    controller.loginGate!.complete();
    await tester.pumpAndSettle();
  });

  testWidgets('ingat saya adalah indikator sesi otomatis nonaktif', (
    tester,
  ) async {
    final controller = FakeSessionController();
    await tester.pumpWidget(loginHarness(controller));
    final semantics = tester.ensureSemantics();

    final checkbox = tester.widget<Checkbox>(
      find.byKey(const Key('login-remember-checkbox')),
    );
    expect(checkbox.value, isTrue);
    expect(checkbox.onChanged, isNull);
    expect(find.text('Ingat saya'), findsOneWidget);
    expect(
      find.bySemanticsLabel(
        'Ingat saya. Sesi tersimpan otomatis di perangkat ini.',
      ),
      findsOneWidget,
    );
    semantics.dispose();
  });

  testWidgets(
    'layout 320 px, keyboard terbuka, dan teks 1.5 tetap dapat dipakai',
    (tester) async {
      await tester.binding.setSurfaceSize(const Size(320, 568));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      final controller = FakeSessionController();

      await tester.pumpWidget(
        loginHarness(
          controller,
          tenant: testTenant(appName: 'Selanga Mobile Sekolah Negeri'),
          textScale: 1.5,
          viewInsets: const EdgeInsets.only(bottom: 300),
        ),
      );
      await showSubmitButton(tester);

      expect(tester.takeException(), isNull);
      expect(
        tester.getRect(find.byKey(const Key('login-submit'))).bottom,
        lessThanOrEqualTo(568),
      );
      await tester.tap(find.byKey(const Key('login-submit')));
      await tester.pump();
      expect(controller.loginCalls, 0);
      expect(tester.takeException(), isNull);

      await tester.ensureVisible(find.byKey(const Key('login-footer')));
      await tester.pump();
      expect(
        tester.getRect(find.byKey(const Key('login-footer'))).bottom,
        lessThanOrEqualTo(568),
      );
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('layout 360 px, layar pendek, dan teks 2.0 tetap dapat dipakai', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(360, 600));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    final tenant =
        testTenant(
          appName: 'Selanga Mobile Sekolah Menengah Atas Negeri',
          primaryColorValue: 0xFFE6ECE7,
          secondaryColorValue: 0xFFFFFFFF,
        )..hydrate(
          schoolName: 'Sekolah Menengah Atas Negeri Satu Wilayah Pesisir Timur',
          logo: null,
        );
    final controller = FakeSessionController();

    await tester.pumpWidget(
      loginHarness(
        controller,
        tenant: tenant,
        textScale: 2,
        viewInsets: const EdgeInsets.only(bottom: 220),
      ),
    );
    await showSubmitButton(tester);

    expect(tester.takeException(), isNull);
    expect(
      tester.getRect(find.byKey(const Key('login-submit'))).bottom,
      lessThanOrEqualTo(600),
    );
    expect(
      tester.widget<Text>(find.byKey(const Key('login-app-name'))).style?.color,
      AppTheme.foregroundFor(const Color(0xFFE6ECE7)),
    );
    expect(
      _contrastRatio(
        tester
            .widget<Text>(find.byKey(const Key('login-app-name')))
            .style!
            .color!,
        const Color(0xFFE6ECE7),
      ),
      greaterThanOrEqualTo(AppTheme.minimumTextContrast),
    );
    final header = tester.widget<Container>(
      find.byKey(const Key('login-brand-header')),
    );
    expect(
      (header.decoration! as BoxDecoration).color,
      const Color(0xFFE6ECE7),
    );
    final logo = tester.widget<Container>(
      find.byKey(const Key('login-brand-logo')),
    );
    expect((logo.decoration! as BoxDecoration).shape, BoxShape.circle);
    expect((logo.decoration! as BoxDecoration).color, Colors.white);
  });

  testWidgets('layout landscape tetap dapat digulir dan kartu dibatasi', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(844, 390));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    final controller = FakeSessionController();

    await tester.pumpWidget(loginHarness(controller));
    await tester.ensureVisible(find.byKey(const Key('login-footer')));
    await tester.pump();

    expect(tester.takeException(), isNull);
    expect(
      tester.getSize(find.byKey(const Key('login-form-card'))).width,
      lessThanOrEqualTo(520),
    );
    expect(
      tester.getRect(find.byKey(const Key('login-footer'))).bottom,
      lessThanOrEqualTo(390),
    );
  });
}

double _contrastRatio(Color first, Color second) {
  final firstLuminance = first.computeLuminance();
  final secondLuminance = second.computeLuminance();
  final lighter = firstLuminance > secondLuminance
      ? firstLuminance
      : secondLuminance;
  final darker = firstLuminance > secondLuminance
      ? secondLuminance
      : firstLuminance;
  return (lighter + 0.05) / (darker + 0.05);
}

double _minimumGradientContrast(LinearGradient gradient, Color foreground) {
  var minimum = double.infinity;
  for (var step = 0; step <= 20; step++) {
    final background = Color.lerp(
      gradient.colors.first,
      gradient.colors.last,
      step / 20,
    )!;
    final contrast = _contrastRatio(foreground, background);
    minimum = contrast < minimum ? contrast : minimum;
  }
  return minimum;
}
