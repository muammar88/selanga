import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:selanga_mobile/core/config/api_config.dart';
import 'package:selanga_mobile/core/network/api_client.dart';
import 'package:selanga_mobile/core/network/api_exception.dart';
import 'package:selanga_mobile/features/auth/data/auth_api.dart';
import 'package:selanga_mobile/features/auth/models/auth_models.dart';

import 'test_helpers.dart';

void main() {
  test('login memakai UUID sekolah build pada URL', () async {
    late Uri requestUri;
    final client = MockClient((request) async {
      requestUri = request.url;
      return http.Response(
        jsonEncode({'data': authPayload()}),
        200,
        headers: {'content-type': 'application/json'},
      );
    });
    final config = ApiConfig(testConfig());
    final api = AuthApi(
      apiClient: ApiClient(config: config, httpClient: client),
      config: config,
    );

    await api.login(username: 'pegawai', password: 'password');

    expect(
      requestUri.toString(),
      'http://localhost:3000/mobile/$testSchoolUuid/auth/login',
    );
    expect(requestUri.toString(), isNot(contains('//auth')));
  });

  test('respons sekolah berbeda ditolak sebelum sesi dibuat', () async {
    final client = MockClient(
      (_) async => http.Response(
        jsonEncode({
          'data': authPayload(
            schoolUuid: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
          ),
        }),
        200,
      ),
    );
    final config = ApiConfig(testConfig());
    final api = AuthApi(
      apiClient: ApiClient(config: config, httpClient: client),
      config: config,
    );

    await expectLater(
      api.login(username: 'pegawai', password: 'password'),
      throwsA(isA<ApiException>()),
    );
  });

  test('parser menolak data auth yang tidak lengkap', () {
    expect(
      () => AuthResponse.fromApiData(const {
        'user': {},
        'school': {},
      }, expectedSchoolUuid: testSchoolUuid),
      throwsA(isA<SessionPayloadException>()),
    );
  });
}
