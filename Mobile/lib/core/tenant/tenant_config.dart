import 'package:flutter/material.dart';

class TenantConfig {
  const TenantConfig({
    required this.schoolUuid,
    required this.appName,
    required this.apiOrigin,
    required this.primaryColor,
    required this.secondaryColor,
  });

  final String schoolUuid;
  final String appName;
  final Uri apiOrigin;
  final Color primaryColor;
  final Color secondaryColor;
}
