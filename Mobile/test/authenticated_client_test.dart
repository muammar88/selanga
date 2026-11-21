import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:selanga_mobile/core/config/api_config.dart';
import 'package:selanga_mobile/core/network/api_client.dart';
import 'package:selanga_mobile/core/network/api_exception.dart';
import 'package:selanga_mobile/core/network/authenticated_client.dart';

import 'test_helpers.dart';

void main() {
  test('request unauthorized paralel hanya memicu satu refresh', () async {
    var requestCount = 0;
    var refreshCount = 0;
    final api = ApiClient(
      config: ApiConfig(testConfig()),
      httpClient: MockClient((request) async {
        requestCount++;
        if (request.headers['Authorization'] == 'Bearer access-old') {
          return http.Response('{}', 401);
        }
        return http.Response(jsonEncode({'data': {}}), 200);
      }),
    );
    final client = AuthenticatedClient(
      apiClient: api,
      sessionProvider: () async => testSession(),
      refreshSession: () async {
        refreshCount++;
        await Future<void>.delayed(const Duration(milliseconds: 20));
        return testSession(accessToken: 'access-fresh');
      },
    );

    await Future.wait([
      client.get('protected/one'),
      client.get('protected/two'),
    ]);

    expect(refreshCount, 1);
    expect(requestCount, 4);
  });

  test(
    'request dengan 401 setelah retry tidak melakukan refresh kedua',
    () async {
      var requestCount = 0;
      var refreshCount = 0;
      final api = ApiClient(
        config: ApiConfig(testConfig()),
        httpClient: MockClient((_) async {
          requestCount++;
          return http.Response('{}', 401);
        }),
      );
      final client = AuthenticatedClient(
        apiClient: api,
        sessionProvider: () async => testSession(),
        refreshSession: () async {
          refreshCount++;
          return testSession(accessToken: 'access-fresh');
        },
      );

      await expectLater(client.get('protected'), throwsA(isA<ApiException>()));
      expect(refreshCount, 1);
      expect(requestCount, 2);
    },
  );

  test('PATCH mempertahankan method dan body setelah refresh token', () async {
    final requests = <http.Request>[];
    final api = ApiClient(
      config: ApiConfig(testConfig()),
      httpClient: MockClient((request) async {
        requests.add(request);
        if (request.headers['Authorization'] == 'Bearer access-old') {
          return http.Response('{}', 401);
        }
        return http.Response(
          jsonEncode({
            'data': {'name': 'Nama Baru'},
          }),
          200,
        );
      }),
    );
    final client = AuthenticatedClient(
      apiClient: api,
      sessionProvider: () async => testSession(),
      refreshSession: () async => testSession(accessToken: 'access-fresh'),
    );

    await client.patch('profil', body: {'name': 'Nama Baru'});

    expect(requests, hasLength(2));
    expect(requests.map((request) => request.method), ['PATCH', 'PATCH']);
    expect(requests.map((request) => request.body), [
      jsonEncode({'name': 'Nama Baru'}),
      jsonEncode({'name': 'Nama Baru'}),
    ]);
    expect(requests.last.headers['Authorization'], 'Bearer access-fresh');
  });
}
