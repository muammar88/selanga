import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

import '../theme/app_colors.dart';

class AppConfigurationException implements Exception {
  const AppConfigurationException(this.safeMessage);

  final String safeMessage;

  @override
  String toString() => safeMessage;
}

class AppConfig {
  const AppConfig({
    required this.appName,
    required this.apiUrl,
    required this.schoolUuid,
    required this.primaryColor,
    required this.secondaryColor,
  });

  final String appName;
  final String apiUrl;
  final String schoolUuid;
  final Color primaryColor;
  final Color secondaryColor;

  static const _debugApiUrl = 'http://192.168.1.11:3000';
  static const _debugSchoolUuid = '550e8400-e29b-41d4-a716-446655440000';

  factory AppConfig.fromEnvironment({bool? releaseMode}) {
    const appName = String.fromEnvironment(
      'APP_NAME',
      defaultValue: 'Selanga Mobile',
    );
    const apiUrl = String.fromEnvironment('API_URL');
    const schoolUuid = String.fromEnvironment('SCHOOL_UUID');
    const primaryColor = int.fromEnvironment(
      'PRIMARY_COLOR',
      defaultValue: AppColors.primaryValue,
    );
    const secondaryColor = int.fromEnvironment(
      'SECONDARY_COLOR',
      defaultValue: AppColors.secondaryValue,
    );

    return AppConfig.fromValues(
      appName: appName,
      apiUrl: apiUrl,
      schoolUuid: schoolUuid,
      primaryColorValue: primaryColor,
      secondaryColorValue: secondaryColor,
      isRelease: releaseMode ?? kReleaseMode,
    );
  }

  factory AppConfig.fromValues({
    required String appName,
    required String apiUrl,
    required String schoolUuid,
    required int primaryColorValue,
    required int secondaryColorValue,
    required bool isRelease,
  }) {
    final resolvedApiUrl = apiUrl.trim().isEmpty
        ? (isRelease ? '' : _debugApiUrl)
        : apiUrl.trim();
    final resolvedSchoolUuid = schoolUuid.trim().isEmpty
        ? (isRelease ? '' : _debugSchoolUuid)
        : schoolUuid.trim();

    if (resolvedApiUrl.isEmpty || resolvedSchoolUuid.isEmpty) {
      throw const AppConfigurationException(
        'Aplikasi belum dikonfigurasi untuk sekolah tertentu. '
        'Hubungi administrator sekolah.',
      );
    }

    final normalizedApiUrl = normalizeApiOrigin(resolvedApiUrl);
    _validateUuid(resolvedSchoolUuid);

    return AppConfig(
      appName: appName.trim().isEmpty ? 'Selanga Mobile' : appName.trim(),
      apiUrl: normalizedApiUrl,
      schoolUuid: resolvedSchoolUuid.toLowerCase(),
      primaryColor: Color(primaryColorValue),
      secondaryColor: Color(secondaryColorValue),
    );
  }

  static String normalizeApiOrigin(String raw) {
    final uri = Uri.tryParse(raw);
    if (uri == null ||
        !const {'http', 'https'}.contains(uri.scheme.toLowerCase()) ||
        uri.host.isEmpty ||
        uri.userInfo.isNotEmpty ||
        uri.hasQuery ||
        uri.hasFragment ||
        !const {'', '/', '/api', '/api/'}.contains(uri.path)) {
      throw const AppConfigurationException(
        'Alamat server aplikasi tidak valid. Hubungi administrator sekolah.',
      );
    }

    return Uri(
      scheme: uri.scheme.toLowerCase(),
      host: uri.host.toLowerCase(),
      port: uri.hasPort ? uri.port : null,
      path: uri.path.startsWith('/api') ? '/api' : null,
    ).toString();
  }

  static void _validateUuid(String value) {
    final canonicalUuid = RegExp(
      r'^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-'
      r'[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$',
    );
    if (!canonicalUuid.hasMatch(value)) {
      throw const AppConfigurationException(
        'Identitas sekolah pada aplikasi tidak valid. '
        'Hubungi administrator sekolah.',
      );
    }
  }
}
