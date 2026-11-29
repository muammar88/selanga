import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:selanga_mobile/core/config/app_config.dart';
import 'package:selanga_mobile/core/config/api_config.dart';
import 'package:selanga_mobile/core/network/api_client.dart';
import 'package:selanga_mobile/core/tenant/tenant_context.dart';

import 'test_helpers.dart';

void main() {
  test('normalizes /api/ and preserves it for both API constructors', () {
    final app = AppConfig.fromValues(
      appName: 'School',
      apiUrl: 'https://school.sch.id/api/',
      schoolUuid: testSchoolUuid,
      primaryColorValue: 0xFF000000,
      secondaryColorValue: 0xFFFFFFFF,
      isRelease: true,
    );
    expect(app.apiUrl, 'https://school.sch.id/api');
    for (final config in [
      ApiConfig(app),
      ApiConfig.fromTenant(
        originUri: Uri.parse(app.apiUrl),
        schoolUuid: testSchoolUuid,
      ),
    ]) {
      expect(
        config.endpointPath('auth/refresh'),
        'https://school.sch.id/api/mobile/$testSchoolUuid/auth/refresh',
      );
    }
    final tenant = TenantContext(app)
      ..hydrate(schoolName: 'School', logo: '/public/logo.png');
    expect(tenant.logoUrl, 'https://school.sch.id/api/public/logo.png');
  });

  test('login and refresh transport retain /api and school UUID', () async {
    final urls = <String>[];
    final config = ApiConfig.fromTenant(
      originUri: Uri.parse('https://school.sch.id/api'),
      schoolUuid: testSchoolUuid,
    );
    final client = ApiClient(
      config: config,
      httpClient: MockClient((request) async {
        urls.add(request.url.toString());
        return http.Response(jsonEncode({'data': {}}), 200);
      }),
    );
    await client.post('auth/login', body: {'username': 'fixture'});
    await client.post('auth/refresh', body: {'refresh_token': 'fixture'});
    expect(urls, [
      'https://school.sch.id/api/mobile/$testSchoolUuid/auth/login',
      'https://school.sch.id/api/mobile/$testSchoolUuid/auth/refresh',
    ]);
  });

  test('asset paths retain prefix and reject foreign hosts and ports', () {
    final base = Uri.parse('https://school.sch.id/api');
    expect(
      resolveApiAssetUrl('/public/photo.png', base),
      'https://school.sch.id/api/public/photo.png',
    );
    expect(
      resolveApiAssetUrl('public/photo.png', base),
      'https://school.sch.id/api/public/photo.png',
    );
    expect(resolveApiAssetUrl('https://other.test/photo.png', base), isNull);
    expect(
      resolveApiAssetUrl('https://school.sch.id:444/photo.png', base),
      isNull,
    );
  });

  test('rejects arbitrary API paths, credentials and query', () {
    for (final value in [
      'https://school.test/other',
      'https://user:pass@school.test/api',
      'https://school.test/api?key=1',
    ]) {
      expect(
        () => AppConfig.normalizeApiOrigin(value),
        throwsA(isA<AppConfigurationException>()),
      );
    }
  });
}
