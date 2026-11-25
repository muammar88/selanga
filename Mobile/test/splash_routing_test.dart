import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/app/app.dart';
import 'package:selanga_mobile/core/theme/app_theme.dart';
import 'package:selanga_mobile/features/splash/presentation/splash_screen.dart';

import 'test_helpers.dart';

void main() {
  testWidgets(
    'splash memakai palet build saat hydrate dan clearRuntime metadata',
    (tester) async {
      final tenant = testTenant(
        primaryColorValue: 0xFF7C3AED,
        secondaryColorValue: 0xFF0F766E,
      );
      const buildPrimary = Color(0xFF7C3AED);
      const buildSecondary = Color(0xFF0F766E);

      await tester.pumpWidget(
        ListenableBuilder(
          listenable: tenant,
          builder: (context, _) => MaterialApp(
            theme: AppTheme.fromTenant(
              tenant.primaryColor,
              tenant.secondaryColor,
            ),
            home: SplashScreen(tenant: tenant),
          ),
        ),
      );

      Scaffold splash() => tester.widget<Scaffold>(find.byType(Scaffold).first);
      Text appName() =>
          tester.widget<Text>(find.byKey(const Key('splash-app-name')));

      expect(splash().backgroundColor, buildPrimary);

      tenant.hydrate(
        schoolName: 'Sekolah dari Backend',
        logo: 'logos/sekolah.png',
      );
      await tester.pump();

      expect(tenant.schoolName, 'Sekolah dari Backend');
      expect(tenant.logoUrl, 'http://localhost:3000/logos/sekolah.png');
      expect(splash().backgroundColor, buildPrimary);
      expect(tenant.secondaryColor, buildSecondary);
      expect(appName().style?.color, AppTheme.foregroundFor(buildPrimary));
      expect(
        _contrastRatio(appName().style!.color!, buildPrimary),
        greaterThanOrEqualTo(AppTheme.minimumTextContrast),
      );
      final progress = tester.widget<CircularProgressIndicator>(
        find.byKey(const Key('splash-progress')),
      );
      expect(progress.color, AppTheme.foregroundFor(buildPrimary));

      tenant.clearRuntime();
      await tester.pump();

      expect(tenant.schoolName, 'Sekolah');
      expect(tenant.logoUrl, isNull);
      expect(splash().backgroundColor, buildPrimary);
      expect(tenant.secondaryColor, buildSecondary);
    },
  );

  testWidgets('splash dengan sesi valid membuka dashboard', (tester) async {
    final config = testConfig();
    final tenant = testTenant();
    final controller = FakeSessionController()..restoredSession = testSession();

    await tester.pumpWidget(
      SelangaApp(config: config, controller: controller, tenant: tenant),
    );
    await tester.pumpAndSettle();

    expect(controller.restoreCalls, 1);
    expect(find.byKey(const Key('dashboard-screen')), findsOneWidget);
  });

  testWidgets(
    'restore sesi lama tidak mengganti palet build pada aplikasi dan dashboard',
    (tester) async {
      final config = testConfig(
        primaryColorValue: 0xFF7C3AED,
        secondaryColorValue: 0xFF0F766E,
      );
      final tenant = testTenant(
        primaryColorValue: 0xFF7C3AED,
        secondaryColorValue: 0xFF0F766E,
      );
      final controller = FakeSessionController()
        ..restoredSession = testSession();

      await tester.pumpWidget(
        SelangaApp(config: config, controller: controller, tenant: tenant),
      );
      await tester.pumpAndSettle();

      final app = tester.widget<MaterialApp>(find.byType(MaterialApp));
      expect(app.theme?.colorScheme.primary, const Color(0xFF7C3AED));
      expect(app.theme?.colorScheme.secondary, const Color(0xFF0F766E));
      expect(find.byKey(const Key('dashboard-screen')), findsOneWidget);
      final header = tester.widget<Container>(
        find.byKey(const Key('dashboard-header')),
      );
      expect(
        (header.decoration! as BoxDecoration).color,
        const Color(0xFF7C3AED),
      );
      expect(controller.session?.school.primaryColor, '#0f2155');
      expect(controller.session?.school.secondaryColor, '#ffffff');
    },
  );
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
