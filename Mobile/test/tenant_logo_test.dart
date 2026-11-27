import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/features/splash/presentation/splash_screen.dart';
import 'package:selanga_mobile/shared/widgets/tenant_logo.dart';

import 'test_helpers.dart';

void main() {
  test('logo tenant valid tetap menjadi sumber prioritas', () {
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah dengan Logo', logo: 'logos/sekolah.png');

    expect(tenant.logoUrl, 'http://localhost:3000/logos/sekolah.png');
  });

  testWidgets('fallback tenant kosong memakai brand mark Selanga', (
    tester,
  ) async {
    final tenant = testTenant()
      ..hydrate(schoolName: 'Sekolah Tanpa Logo', logo: null);

    await tester.pumpWidget(
      MaterialApp(
        home: Center(child: TenantLogo(tenant: tenant, size: 72)),
      ),
    );
    await tester.pumpAndSettle();

    final image = tester.widget<Image>(find.byType(Image).first);
    expect(image.image, isA<AssetImage>());
    expect(
      (image.image as AssetImage).assetName,
      anyOf(
        TenantLogo.fallbackAsset,
        'assets/images/selanga_logo.png',
      ),
    );
    expect(find.bySemanticsLabel('Logo aplikasi sekolah'), findsOneWidget);
  });

  testWidgets('screenshot splash fallback brand mark', (tester) async {
    await tester.binding.setSurfaceSize(const Size(390, 844));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    final tenant = testTenant(appName: 'SMKN 1 Karang Baru')
      ..hydrate(schoolName: 'Sekolah Tanpa Logo', logo: null);
    final repaintKey = GlobalKey();
    final systemFont = File('C:/Windows/Fonts/segoeui.ttf');
    if (systemFont.existsSync()) {
      final bytes = await tester.runAsync(systemFont.readAsBytes);
      final byteData = ByteData.sublistView(bytes!);
      final fontLoader = FontLoader('Roboto')..addFont(Future.value(byteData));
      await fontLoader.load();
    }

    await tester.pumpWidget(
      RepaintBoundary(
        key: repaintKey,
        child: MaterialApp(
          debugShowCheckedModeBanner: false,
          theme: ThemeData(fontFamily: 'Roboto'),
          home: SplashScreen(tenant: tenant),
        ),
      ),
    );
    for (var frame = 0; frame < 10; frame++) {
      await tester.pump(const Duration(milliseconds: 50));
    }

    final boundary =
        repaintKey.currentContext!.findRenderObject() as RenderRepaintBoundary;
    await tester.runAsync(() async {
      final image = await boundary.toImage(pixelRatio: 2);
      final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
      final output = File(
        '${Directory.current.parent.path}/Docs/Branding/proof/'
        'mobile-splash-fallback-390x844.png',
      );
      await output.writeAsBytes(bytes!.buffer.asUint8List());
    });
  }, skip: Platform.environment['CAPTURE_BRAND_PROOF'] != '1');
}
