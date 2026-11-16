import 'package:flutter/material.dart';

abstract final class AppColors {
  static const white = Color(0xFFFFFFFF);
  static const background = Color(0xFFF5F7FB);
  static const text = Color(0xFF182035);
  static const muted = Color(0xFF61708C);
  static const danger = Color(0xFFB42318);
}

Color? parseTenantColor(String? raw) {
  final value = raw?.trim();
  if (value == null || value.isEmpty) return null;

  var hex = value.startsWith('#') ? value.substring(1) : value;
  if (hex.length == 3) {
    hex = hex.split('').map((char) => '$char$char').join();
  }
  if (hex.length == 6) hex = 'FF$hex';
  if (!RegExp(r'^[0-9a-fA-F]{8}$').hasMatch(hex)) return null;
  return Color(int.parse(hex, radix: 16));
}
