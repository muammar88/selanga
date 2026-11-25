import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/core/theme/app_colors.dart';
import 'package:selanga_mobile/core/theme/app_theme.dart';

const _platformBlue = Color(0xFF1A7ABF);

void main() {
  group('AppTheme foreground contrast', () {
    test('tenant primary terang memakai teks gelap yang memenuhi WCAG AA', () {
      const primary = Color(0xFF2B9FD4);
      final theme = AppTheme.fromTenant(primary, AppColors.accent);

      expect(theme.colorScheme.onPrimary, AppColors.text);
      expect(
        _contrastRatio(AppColors.text, primary),
        greaterThanOrEqualTo(AppTheme.minimumTextContrast),
      );
      expect(theme.appBarTheme.foregroundColor, AppColors.text);
      final filledBackground = theme.filledButtonTheme.style?.backgroundColor
          ?.resolve({});
      final filledForeground = theme.filledButtonTheme.style?.foregroundColor
          ?.resolve({});
      expect(filledBackground, isNot(AppColors.white));
      expect(
        _contrastRatio(filledBackground!, AppColors.white),
        greaterThanOrEqualTo(AppTheme.minimumControlContrast),
      );
      expect(
        _contrastRatio(filledForeground!, filledBackground),
        greaterThanOrEqualTo(AppTheme.minimumTextContrast),
      );
      _expectTextContrast(
        theme.outlinedButtonTheme.style?.foregroundColor?.resolve({}),
      );
      _expectTextContrast(
        theme.textButtonTheme.style?.foregroundColor?.resolve({}),
      );
      expect(
        theme.outlinedButtonTheme.style?.foregroundColor?.resolve({}),
        isNot(_platformBlue),
      );
      expect(
        theme.textButtonTheme.style?.foregroundColor?.resolve({}),
        isNot(_platformBlue),
      );
      final focusedBorder =
          theme.inputDecorationTheme.focusedBorder! as OutlineInputBorder;
      expect(
        _contrastRatio(focusedBorder.borderSide.color, AppColors.white),
        greaterThanOrEqualTo(AppTheme.minimumControlContrast),
      );
      expect(
        _contrastRatio(theme.textSelectionTheme.cursorColor!, AppColors.white),
        greaterThanOrEqualTo(AppTheme.minimumControlContrast),
      );
      expect(
        _contrastRatio(
          theme.progressIndicatorTheme.color!,
          AppColors.background,
        ),
        greaterThanOrEqualTo(AppTheme.minimumControlContrast),
      );
    });

    test('tenant primary gelap memakai teks putih yang memenuhi WCAG AA', () {
      final theme = AppTheme.fromTenant(AppColors.primary, AppColors.accent);

      expect(theme.colorScheme.onPrimary, AppColors.white);
      expect(
        _contrastRatio(AppColors.white, AppColors.primary),
        greaterThanOrEqualTo(AppTheme.minimumTextContrast),
      );
      expect(theme.appBarTheme.foregroundColor, AppColors.white);
      expect(
        theme.filledButtonTheme.style?.foregroundColor?.resolve({}),
        AppColors.white,
      );
      expect(
        theme.outlinedButtonTheme.style?.foregroundColor?.resolve({}),
        AppColors.primary,
      );
      expect(
        theme.textButtonTheme.style?.foregroundColor?.resolve({}),
        AppColors.primary,
      );
    });

    test('primary ungu dan secondary teal diterapkan pada kontrol utama', () {
      const primary = Color(0xFF7C3AED);
      const secondary = Color(0xFF0F766E);
      final theme = AppTheme.fromTenant(primary, secondary);

      expect(theme.colorScheme.primary, primary);
      expect(theme.colorScheme.secondary, secondary);
      expect(
        _contrastRatio(theme.colorScheme.onPrimary, primary),
        greaterThanOrEqualTo(AppTheme.minimumTextContrast),
      );
      expect(
        _contrastRatio(theme.colorScheme.onSecondary, secondary),
        greaterThanOrEqualTo(AppTheme.minimumTextContrast),
      );
      expect(theme.appBarTheme.backgroundColor, primary);
      expect(
        theme.filledButtonTheme.style?.backgroundColor?.resolve({}),
        primary,
      );
    });

    test('tenant hampir putih memakai turunan aktif, bukan biru tetap', () {
      const primary = Color(0xFFF2F4F2);
      final theme = AppTheme.fromTenant(primary, AppColors.accent);
      final outlined = theme.outlinedButtonTheme.style?.foregroundColor
          ?.resolve({});
      final textButton = theme.textButtonTheme.style?.foregroundColor?.resolve(
        {},
      );
      final focusedBorder =
          theme.inputDecorationTheme.focusedBorder! as OutlineInputBorder;

      expect(outlined, isNot(_platformBlue));
      expect(textButton, isNot(_platformBlue));
      expect(focusedBorder.borderSide.color, isNot(_platformBlue));
      expect(theme.progressIndicatorTheme.color, isNot(_platformBlue));
      _expectTextContrast(outlined);
      _expectTextContrast(textButton);
      expect(
        _contrastRatio(focusedBorder.borderSide.color, AppColors.white),
        greaterThanOrEqualTo(AppTheme.minimumControlContrast),
      );
    });

    test('foreground gradient teal aman pada seluruh interpolasi', () {
      const teal = Color(0xFF0F766E);
      final rawStart = Color.alphaBlend(
        Colors.white.withValues(alpha: 0.24),
        teal,
      );
      const rawForeground = Colors.white;

      expect(
        _minimumGradientContrast(rawStart, teal, rawForeground),
        lessThan(AppTheme.minimumTextContrast),
      );

      final safe = AppTheme.accessibleGradient(start: rawStart, end: teal);

      expect(safe.start, isNot(rawStart));
      expect(
        _minimumGradientContrast(safe.start, safe.end, safe.foreground),
        greaterThanOrEqualTo(AppTheme.minimumTextContrast),
      );
    });

    test('warna tengah yang tidak kontras dengan token teks memakai hitam', () {
      const background = Color(0xFF808080);
      final foreground = AppTheme.foregroundFor(background);

      expect(foreground, Colors.black);
      expect(
        _contrastRatio(foreground, background),
        greaterThanOrEqualTo(AppTheme.minimumTextContrast),
      );
    });
  });
}

void _expectTextContrast(Color? foreground) {
  expect(foreground, isNotNull);
  expect(
    _contrastRatio(foreground!, AppColors.white),
    greaterThanOrEqualTo(AppTheme.minimumTextContrast),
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

double _minimumGradientContrast(Color start, Color end, Color foreground) {
  var minimum = double.infinity;
  for (var step = 0; step <= 20; step++) {
    final background = Color.lerp(start, end, step / 20)!;
    minimum = _contrastRatio(foreground, background) < minimum
        ? _contrastRatio(foreground, background)
        : minimum;
  }
  return minimum;
}
