import 'dart:async';

import 'package:selanga_mobile/core/config/app_config.dart';
import 'package:selanga_mobile/core/network/api_exception.dart';
import 'package:selanga_mobile/core/session/auth_session.dart';
import 'package:selanga_mobile/core/session/session_refresher.dart';
import 'package:selanga_mobile/core/tenant/tenant_context.dart';
import 'package:selanga_mobile/features/auth/models/auth_models.dart';

const testSchoolUuid = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const testUserUuid = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

AppConfig testConfig({String appName = 'Selanga Test'}) => AppConfig.fromValues(
  appName: appName,
  apiUrl: 'http://localhost:3000',
  schoolUuid: testSchoolUuid,
  primaryColorValue: 0xFF0F2155,
  secondaryColorValue: 0xFFFFFFFF,
  isRelease: true,
);

TenantContext testTenant({String appName = 'Selanga Test'}) =>
    TenantContext(testConfig(appName: appName));

AuthSession testSession({
  String accessToken = 'access-old',
  String refreshToken = 'refresh-old',
  DateTime? expiresAt,
}) => AuthSession(
  user: const AuthUser(
    id: 7,
    uuid: testUserUuid,
    username: 'pegawai',
    name: 'Pegawai Selanga',
  ),
  school: const AuthSchool(
    id: 10,
    uuid: testSchoolUuid,
    name: 'Sekolah Selanga',
    primaryColor: '#0f2155',
    secondaryColor: '#ffffff',
  ),
  accessToken: accessToken,
  refreshToken: refreshToken,
  accessTokenExpiresAt:
      expiresAt ?? DateTime.now().toUtc().add(const Duration(hours: 1)),
);

Map<String, dynamic> authPayload({
  String accessToken = 'access-new',
  String refreshToken = 'refresh-new',
  String schoolUuid = testSchoolUuid,
}) => {
  'user': {
    'id': 7,
    'uuid': testUserUuid,
    'username': 'pegawai',
    'name': 'Pegawai Selanga',
  },
  'school': {
    'id': 10,
    'uuid': schoolUuid,
    'name': 'Sekolah Selanga',
    'logo': null,
    'primary_color': '#0f2155',
    'secondary_color': '#ffffff',
  },
  'access_token': accessToken,
  'refresh_token': refreshToken,
  'access_token_expires_at': DateTime.now()
      .toUtc()
      .add(const Duration(hours: 1))
      .toIso8601String(),
};

class FakeSessionController extends SessionController {
  FakeSessionController({this.fakeSession});

  AuthSession? fakeSession;
  int loginCalls = 0;
  int restoreCalls = 0;
  int logoutCalls = 0;
  AuthSession? restoredSession;
  Completer<void>? loginGate;
  Object? loginError;

  @override
  AuthSession? get session => fakeSession;

  @override
  Future<void> restore() async {
    restoreCalls++;
    fakeSession = restoredSession;
    notifyListeners();
  }

  @override
  Future<void> login({
    required String username,
    required String password,
  }) async {
    loginCalls++;
    await loginGate?.future;
    if (loginError != null) throw loginError!;
  }

  @override
  Future<AuthSession?> refresh() async => fakeSession;

  @override
  Future<void> logout() async {
    logoutCalls++;
    fakeSession = null;
    notifyListeners();
  }
}

const unauthorizedApiException = ApiException(
  kind: ApiErrorKind.unauthorized,
  safeMessage: 'Username atau password salah',
);
