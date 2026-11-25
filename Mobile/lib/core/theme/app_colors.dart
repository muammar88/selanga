import 'package:flutter/material.dart';

abstract final class AppColors {
  static const primaryValue = 0xFF0D4F82;
  static const secondaryValue = 0xFFF07B1A;
  static const primaryMidValue = 0xFF146DA9;
  static const primaryLightValue = 0xFF2B9FD4;

  static const primary = Color(primaryValue);
  static const primaryMid = Color(primaryMidValue);
  static const primaryLight = Color(primaryLightValue);
  static const primarySoft = Color(0xFFE8F2FA);
  static const accent = Color(secondaryValue);
  static const accentSoft = Color(0xFFF5A94A);
  static const background = Color(0xFFF2F6FB);
  static const white = Color(0xFFFFFFFF);
  static const border = Color(0xFFDDEAF5);
  static const text = Color(0xFF111E2B);
  static const muted = Color(0xFF4A6078);
  static const disabledSurface = Color(0xFFE4EAF0);
  static const disabledText = Color(0xFF697B8C);
  static const success = Color(0xFF16734A);
  static const successSurface = Color(0xFFEAF5EF);
  static const successBorder = Color(0xFFB9DCC8);
  static const warning = Color(0xFF8A5A12);
  static const warningSurface = Color(0xFFFFF7E8);
  static const warningBorder = Color(0xFFF0D39B);
  static const danger = Color(0xFFB42318);
  static const dangerSurface = Color(0xFFFFF2F0);
  static const dangerBorder = Color(0xFFE9C4BD);
  static const scannerOverlay = Color(0xFF17212B);
  static const scannerOverlaySoft = Color(0xCC17212B);
}
