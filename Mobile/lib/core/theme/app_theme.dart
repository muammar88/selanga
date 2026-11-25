import 'package:flutter/material.dart';

import 'app_colors.dart';

abstract final class AppTheme {
  static const minimumTextContrast = 4.5;
  static const minimumControlContrast = 3.0;

  static Color brandPrimary(BuildContext context) =>
      Theme.of(context).colorScheme.primary;

  static Color brandSecondary(BuildContext context) =>
      Theme.of(context).colorScheme.secondary;

  static Color brandText(BuildContext context) => colorOnSurface(
    Theme.of(context).colorScheme.surface,
    brandPrimary(context),
  );

  static Color brandControl(BuildContext context) => colorOnSurface(
    Theme.of(context).colorScheme.surface,
    brandPrimary(context),
    minimumContrast: minimumControlContrast,
  );

  static Color brandSurface(BuildContext context) =>
      Theme.of(context).colorScheme.primaryContainer;

  static Color brandMid(BuildContext context) => Color.alphaBlend(
    Colors.white.withValues(alpha: 0.18),
    brandPrimary(context),
  );

  static Color brandLight(BuildContext context) => Color.alphaBlend(
    Colors.white.withValues(alpha: 0.42),
    brandPrimary(context),
  );

  static Color accentSoft(BuildContext context) => Color.alphaBlend(
    Colors.white.withValues(alpha: 0.24),
    brandSecondary(context),
  );

  static Color actionFor(BuildContext context, {Color? preferred}) {
    final surface = Theme.of(context).colorScheme.surface;
    final candidate = preferred ?? brandPrimary(context);
    return colorOnSurface(
      surface,
      candidate,
      minimumContrast: minimumControlContrast,
    );
  }

  static Color onActionFor(BuildContext context, {Color? preferred}) =>
      foregroundFor(actionFor(context, preferred: preferred));

  static Color softActionFor(BuildContext context, {Color? preferred}) =>
      Color.alphaBlend(
        Colors.white.withValues(alpha: 0.24),
        actionFor(context, preferred: preferred),
      );

  static ({Color start, Color end, Color foreground}) accessibleGradient({
    required Color start,
    required Color end,
  }) {
    final preferredForeground = foregroundFor(end);
    final candidates = {
      preferredForeground,
      AppColors.text,
      Colors.white,
      Colors.black,
    };

    for (final foreground in candidates) {
      if (_gradientHasContrast(start, end, foreground)) {
        return (start: start, end: end, foreground: foreground);
      }
    }

    for (var step = 1; step <= 20; step++) {
      final adjustedStart = Color.lerp(start, end, step * 0.05)!;
      if (_gradientHasContrast(adjustedStart, end, preferredForeground)) {
        return (
          start: adjustedStart,
          end: end,
          foreground: preferredForeground,
        );
      }
    }

    return (start: end, end: end, foreground: preferredForeground);
  }

  static ThemeData fromTenant(Color primary, Color secondary) {
    final surfaceForeground = colorOnSurface(AppColors.white, primary);
    final surfaceControl = colorOnSurface(
      AppColors.white,
      primary,
      minimumContrast: minimumControlContrast,
    );
    final actionBackground = colorOnSurface(
      AppColors.background,
      primary,
      minimumContrast: minimumControlContrast,
    );
    final generated = ColorScheme.fromSeed(
      seedColor: primary,
      primary: primary,
      secondary: secondary,
      error: AppColors.danger,
    );
    final scheme = generated.copyWith(
      onPrimary: foregroundFor(primary),
      onSecondary: foregroundFor(secondary),
      surface: AppColors.white,
      onSurface: AppColors.text,
      surfaceContainerLowest: AppColors.white,
      surfaceContainerLow: AppColors.background,
      surfaceContainer: generated.primaryContainer,
      surfaceContainerHigh: generated.primaryContainer,
      surfaceContainerHighest: AppColors.border,
      onSurfaceVariant: AppColors.muted,
      outline: surfaceControl,
      outlineVariant: AppColors.border,
      error: AppColors.danger,
      onError: foregroundFor(AppColors.danger),
      errorContainer: AppColors.dangerSurface,
      onErrorContainer: AppColors.danger,
    );
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: AppColors.background,
      canvasColor: AppColors.background,
      dividerTheme: const DividerThemeData(
        color: AppColors.border,
        thickness: 1,
      ),
      progressIndicatorTheme: ProgressIndicatorThemeData(
        color: colorOnSurface(
          AppColors.background,
          primary,
          minimumContrast: minimumControlContrast,
        ),
        linearTrackColor: generated.primaryContainer,
        circularTrackColor: generated.primaryContainer,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppColors.white,
        labelStyle: const TextStyle(color: AppColors.muted),
        floatingLabelStyle: TextStyle(color: surfaceForeground),
        hintStyle: const TextStyle(color: AppColors.muted),
        prefixIconColor: surfaceControl,
        suffixIconColor: surfaceControl,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: surfaceControl),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: surfaceControl),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: surfaceControl, width: 1.5),
        ),
        disabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: AppColors.disabledSurface),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: AppColors.danger),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: AppColors.danger, width: 1.5),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size.fromHeight(52),
          backgroundColor: actionBackground,
          foregroundColor: foregroundFor(actionBackground),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: surfaceForeground,
          side: BorderSide(color: surfaceControl),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(foregroundColor: surfaceForeground),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: primary,
        foregroundColor: foregroundFor(primary),
        surfaceTintColor: Colors.transparent,
      ),
      dialogTheme: const DialogThemeData(
        backgroundColor: AppColors.white,
        surfaceTintColor: Colors.transparent,
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: AppColors.white,
        surfaceTintColor: Colors.transparent,
      ),
      snackBarTheme: const SnackBarThemeData(
        backgroundColor: AppColors.text,
        contentTextStyle: TextStyle(color: AppColors.white),
      ),
      textSelectionTheme: TextSelectionThemeData(
        cursorColor: surfaceControl,
        selectionColor: primary.withValues(alpha: 0.24),
        selectionHandleColor: surfaceControl,
      ),
    );
  }

  static Color foregroundFor(Color background) {
    if (_contrastRatio(AppColors.text, background) >= minimumTextContrast) {
      return AppColors.text;
    }

    final whiteContrast = _contrastRatio(AppColors.white, background);
    final blackContrast = _contrastRatio(Colors.black, background);
    return blackContrast >= whiteContrast ? Colors.black : AppColors.white;
  }

  static Color colorOnSurface(
    Color surface,
    Color preferred, {
    double minimumContrast = minimumTextContrast,
  }) {
    if (_contrastRatio(preferred, surface) >= minimumContrast) {
      return preferred;
    }

    final adjustmentTarget = surface.computeLuminance() > 0.5
        ? Colors.black
        : Colors.white;
    for (var step = 1; step <= 20; step++) {
      final adjusted = Color.lerp(preferred, adjustmentTarget, step * 0.05)!;
      if (_contrastRatio(adjusted, surface) >= minimumContrast) {
        return adjusted;
      }
    }
    return foregroundFor(surface);
  }

  static double _contrastRatio(Color first, Color second) {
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

  static bool _gradientHasContrast(Color start, Color end, Color foreground) {
    for (var step = 0; step <= 20; step++) {
      final background = Color.lerp(start, end, step / 20)!;
      if (_contrastRatio(foreground, background) < minimumTextContrast) {
        return false;
      }
    }
    return true;
  }
}
