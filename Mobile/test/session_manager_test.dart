import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:selanga_mobile/core/config/api_config.dart';
import 'package:selanga_mobile/core/network/api_client.dart';
import 'package:selanga_mobile/core/session/auth_session.dart';
import 'package:selanga_mobile/core/session/session_refresher.dart';
import 'package:selanga_mobile/core/storage/secure_storage.dart';
import 'package:selanga_mobile/core/tenant/tenant_context.dart';
import 'package:selanga_mobile/features/auth/data/auth_api.dart';

import 'test_helpers.dart';

SessionManager buildManager(
  MemorySecureSessionStorage storage,
  MockClient client, {
  DateTime Function()? clock,
  TenantContext? tenant,
}) {
  final config = testConfig();
  final apiConfig = ApiConfig(config);
  final activeTenant = tenant ?? testTenant();
  return SessionManager(
    store: AuthSessionStore(storage),
    authApi: AuthApi(
      apiClient: ApiClient(config: apiConfig, httpClient: client),
      config: apiConfig,
    ),
    tenant: activeTenant,
    clock: clock,
  );
}

void main() {
  test(
    'login tidak mengganti palet build dari warna payload backend',
    () async {
      final storage = MemorySecureSessionStorage();
      final tenant = testTenant(
        primaryColorValue: 0xFF7C3AED,
        secondaryColorValue: 0xFF0F766E,
      );
      final manager = buildManager(
        storage,
        MockClient(
          (_) async => http.Response(jsonEncode({'data': authPayload()}), 200),
        ),
        tenant: tenant,
      );

      await manager.login(username: 'pegawai', password: 'password');

      expect(manager.session?.school.primaryColor, '#0f2155');
      expect(manager.session?.school.secondaryColor, '#ffffff');
      expect(tenant.primaryColor, const Color(0xFF7C3AED));
      expect(tenant.secondaryColor, const Color(0xFF0F766E));
      expect(tenant.schoolName, 'Sekolah Selanga');
    },
  );

  test('restore, refresh, dan logout mempertahankan palet build', () async {
    final storage = MemorySecureSessionStorage();
    final store = AuthSessionStore(storage);
    await store.save(
      testSession(
        expiresAt: DateTime.now().toUtc().subtract(const Duration(minutes: 1)),
      ),
    );
    final tenant = testTenant(
      primaryColorValue: 0xFF7C3AED,
      secondaryColorValue: 0xFF0F766E,
    );
    final manager = buildManager(
      storage,
      MockClient((request) async {
        if (request.url.path.endsWith('/auth/refresh')) {
          return http.Response(jsonEncode({'data': authPayload()}), 200);
        }
        return http.Response(
          jsonEncode({
            'data': {'revoked': true},
          }),
          200,
        );
      }),
      tenant: tenant,
    );

    await manager.restore();
    expect(tenant.schoolName, 'Sekolah Selanga');
    expect(tenant.primaryColor, const Color(0xFF7C3AED));
    expect(tenant.secondaryColor, const Color(0xFF0F766E));

    await manager.logout();
    expect(manager.session, isNull);
    expect(tenant.schoolName, 'Sekolah');
    expect(tenant.primaryColor, const Color(0xFF7C3AED));
    expect(tenant.secondaryColor, const Color(0xFF0F766E));
  });

  test('sesi valid dipulihkan dari secure storage', () async {
    final storage = MemorySecureSessionStorage();
    final store = AuthSessionStore(storage);
    await store.save(testSession());
    final manager = buildManager(
      storage,
      MockClient((_) async => http.Response('{}', 500)),
    );

    await manager.restore();

    expect(manager.session?.user.name, 'Pegawai Selanga');
    expect(storage.value, contains('access-old'));
  });

  test(
    'sesi kedaluwarsa melakukan satu refresh dan menyimpan pasangan baru',
    () async {
      final storage = MemorySecureSessionStorage();
      final store = AuthSessionStore(storage);
      await store.save(
        testSession(
          expiresAt: DateTime.now().toUtc().subtract(
            const Duration(minutes: 1),
          ),
        ),
      );
      var refreshCalls = 0;
      final client = MockClient((request) async {
        expect(request.url.path, '/mobile/$testSchoolUuid/auth/refresh');
        expect(jsonDecode(request.body)['refresh_token'], 'refresh-old');
        refreshCalls++;
        return http.Response(jsonEncode({'data': authPayload()}), 200);
      });
      final manager = buildManager(storage, client);

      await manager.restore();

      expect(refreshCalls, 1);
      expect(manager.session?.accessToken, 'access-new');
      expect(manager.session?.refreshToken, 'refresh-new');
      expect(storage.value, isNot(contains('refresh-old')));
    },
  );

  test('refresh gagal membersihkan sesi dan konteks tenant runtime', () async {
    final storage = MemorySecureSessionStorage();
    final store = AuthSessionStore(storage);
    await store.save(
      testSession(
        expiresAt: DateTime.now().toUtc().subtract(const Duration(minutes: 1)),
      ),
    );
    final manager = buildManager(
      storage,
      MockClient(
        (_) async => http.Response(jsonEncode({'message': 'invalid'}), 401),
      ),
    );

    await manager.restore();

    expect(manager.session, isNull);
    expect(storage.value, isNull);
  });

  test(
    'login menyimpan token hanya melalui secure storage abstraction',
    () async {
      final storage = MemorySecureSessionStorage();
      final manager = buildManager(
        storage,
        MockClient(
          (_) async => http.Response(jsonEncode({'data': authPayload()}), 200),
        ),
      );

      await manager.login(username: 'pegawai', password: 'password');

      expect(manager.session?.school.uuid, testSchoolUuid);
      expect(storage.value, contains('access-new'));
      expect(storage.value, contains('refresh-new'));
    },
  );

  test('logout membersihkan sesi walau server tidak dapat dihubungi', () async {
    final storage = MemorySecureSessionStorage();
    final store = AuthSessionStore(storage);
    await store.save(testSession());
    final manager = buildManager(
      storage,
      MockClient((_) async {
        throw http.ClientException('offline');
      }),
    );
    await manager.restore();

    await manager.logout();

    expect(manager.session, isNull);
    expect(storage.value, isNull);
  });

  test(
    'logout memperbarui access token kedaluwarsa sebelum revoke server',
    () async {
      final storage = MemorySecureSessionStorage();
      final store = AuthSessionStore(storage);
      await store.save(
        testSession(
          expiresAt: DateTime.now().toUtc().subtract(
            const Duration(minutes: 1),
          ),
        ),
      );
      final paths = <String>[];
      final authorizationHeaders = <String?>[];
      final client = MockClient((request) async {
        paths.add(request.url.path);
        if (request.url.path.endsWith('/auth/refresh')) {
          return http.Response(jsonEncode({'data': authPayload()}), 200);
        }
        authorizationHeaders.add(request.headers['Authorization']);
        return http.Response(
          jsonEncode({
            'data': {'revoked': true},
          }),
          200,
        );
      });
      final manager = buildManager(storage, client);

      await manager.logout();

      expect(paths, [
        '/mobile/$testSchoolUuid/auth/refresh',
        '/mobile/$testSchoolUuid/auth/logout',
      ]);
      expect(authorizationHeaders, ['Bearer access-new']);
      expect(manager.session, isNull);
      expect(storage.value, isNull);
    },
  );
}
