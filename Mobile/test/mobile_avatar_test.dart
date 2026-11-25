import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/core/theme/app_theme.dart';
import 'package:selanga_mobile/shared/widgets/mobile_avatar.dart';

void main() {
  testWidgets('avatar memakai inisial saat foto tidak dapat dimuat', (
    tester,
  ) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: MobileAvatar(
            name: 'Siti Aminah',
            photoUrl: 'http://127.0.0.1:1/missing.webp',
            size: 48,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('SA'), findsOneWidget);
    expect(find.byType(Image), findsNothing);
  });

  testWidgets('avatar nama kosong memakai ikon orang', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: MobileAvatar(name: null, photoUrl: null, size: 48),
        ),
      ),
    );

    expect(find.byIcon(Icons.person_rounded), findsOneWidget);
  });

  testWidgets('avatar fallback mengikuti primary dan foreground tenant', (
    tester,
  ) async {
    const primary = Color(0xFF7C3AED);
    const secondary = Color(0xFF0F766E);
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.fromTenant(primary, secondary),
        home: const Scaffold(
          body: MobileAvatar(name: 'Siti Aminah', photoUrl: null, size: 48),
        ),
      ),
    );

    final coloredBox = tester.widget<ColoredBox>(
      find
          .descendant(
            of: find.byType(MobileAvatar),
            matching: find.byType(ColoredBox),
          )
          .first,
    );
    expect(coloredBox.color, primary);
    expect(
      tester.widget<Text>(find.text('SA')).style?.color,
      AppTheme.foregroundFor(primary),
    );
  });
}
