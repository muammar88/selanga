import 'package:flutter/material.dart';

import '../config/app_config.dart';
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
  final value = raw?.trim();
  if (value == null || value.isEmpty || value.startsWith('//')) return null;

  final parsed = Uri.tryParse(value);
  if (parsed == null) return null;
  if (parsed.hasScheme) {
    if (!const {'http', 'https'}.contains(parsed.scheme.toLowerCase()) ||
        parsed.host.toLowerCase() != apiOrigin.host.toLowerCase()) {
      return null;
    }
    return parsed.toString();
  }

  final resolved = apiOrigin.resolve(value);
  return resolved.host.toLowerCase() == apiOrigin.host.toLowerCase()
      ? resolved.toString()
      : null;
}
