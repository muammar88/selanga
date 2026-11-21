import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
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
}
