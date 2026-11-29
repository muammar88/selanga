import 'package:flutter/material.dart';

import '../config/app_config.dart';
import '../config/api_config.dart';
import 'tenant_config.dart';

class TenantContext extends ChangeNotifier {
  TenantContext(AppConfig config)
    : _tenant = TenantConfig(
        schoolUuid: config.schoolUuid,
        appName: config.appName,
        apiOrigin: Uri.parse(config.apiUrl),
        primaryColor: config.primaryColor,
        secondaryColor: config.secondaryColor,
      );

  final TenantConfig _tenant;
  String? _schoolName;
  String? _logo;

  String get schoolUuid => _tenant.schoolUuid;
  String get appName => _tenant.appName;
  String get schoolName => _schoolName ?? 'Sekolah';
  Uri get apiOrigin => _tenant.apiOrigin;
  Color get primaryColor => _tenant.primaryColor;
  Color get secondaryColor => _tenant.secondaryColor;
  String? get logoUrl => resolveTenantAssetUrl(_logo, _tenant.apiOrigin);
  bool get hasRuntimeTenant => _schoolName != null;

  void hydrate({required String schoolName, String? logo}) {
    _schoolName = schoolName.trim().isEmpty ? 'Sekolah' : schoolName.trim();
    _logo = logo;
    notifyListeners();
  }

  void clearRuntime() {
    _schoolName = null;
    _logo = null;
    notifyListeners();
  }
}

String? resolveTenantAssetUrl(String? raw, Uri apiOrigin) {
  return resolveApiAssetUrl(raw, apiOrigin);
}
