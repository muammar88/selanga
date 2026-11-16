import 'dart:convert';

import '../storage/secure_storage.dart';
import '../../features/auth/models/auth_models.dart';

class AuthSession {
  const AuthSession({
    required this.user,
    required this.school,
    required this.accessToken,
    required this.refreshToken,
    required this.accessTokenExpiresAt,
  });

  final AuthUser user;
  final AuthSchool school;
  final String accessToken;
  final String refreshToken;
  final DateTime accessTokenExpiresAt;

  factory AuthSession.fromAuthResponse(AuthResponse response) => AuthSession(
    user: response.user,
    school: response.school,
    accessToken: response.accessToken,
    refreshToken: response.refreshToken,
    accessTokenExpiresAt: response.accessTokenExpiresAt,
  );

  bool needsRefresh(
    DateTime now, {
    Duration skew = const Duration(seconds: 30),
  }) {
    return !accessTokenExpiresAt.isAfter(now.toUtc().add(skew));
  }

  AuthSession withResponse(AuthResponse response) => AuthSession(
    user: response.user,
    school: response.school,
    accessToken: response.accessToken,
    refreshToken: response.refreshToken,
    accessTokenExpiresAt: response.accessTokenExpiresAt,
  );

  Map<String, dynamic> toJson() => {
    'user': user.toJson(),
    'school': school.toJson(),
    'access_token': accessToken,
    'refresh_token': refreshToken,
    'access_token_expires_at': accessTokenExpiresAt.toUtc().toIso8601String(),
  };

  factory AuthSession.fromJson(Map<String, dynamic> json) {
    final user = AuthUser.fromJson(
      Map<String, dynamic>.from(json['user'] as Map),
    );
    final school = AuthSchool.fromJson(
      Map<String, dynamic>.from(json['school'] as Map),
    );
    final accessToken = json['access_token']?.toString();
    final refreshToken = json['refresh_token']?.toString();
    final expiry = DateTime.tryParse(
      json['access_token_expires_at']?.toString() ?? '',
    )?.toUtc();
    if (accessToken == null ||
        accessToken.isEmpty ||
        refreshToken == null ||
        refreshToken.isEmpty ||
        expiry == null) {
      throw const SessionPayloadException('Sesi tersimpan tidak lengkap.');
    }
    return AuthSession(
      user: user,
      school: school,
      accessToken: accessToken,
      refreshToken: refreshToken,
      accessTokenExpiresAt: expiry,
    );
  }
}

class AuthSessionStore {
  AuthSessionStore(this._storage);

  final SecureSessionStorage _storage;

  Future<AuthSession?> read() async {
    final raw = await _storage.read();
    if (raw == null || raw.isEmpty) return null;
    try {
      final decoded = jsonDecode(raw);
      if (decoded is! Map) throw const FormatException();
      return AuthSession.fromJson(Map<String, dynamic>.from(decoded));
    } catch (_) {
      await clear();
      return null;
    }
  }

  Future<void> save(AuthSession session) async {
    await _storage.write(jsonEncode(session.toJson()));
  }

  Future<void> replaceAfterRefresh(
    AuthSession session, {
    required String schoolUuid,
    required String userUuid,
  }) async {
    if (session.school.uuid != schoolUuid || session.user.uuid != userUuid) {
      throw const SessionPayloadException(
        'Sesi hasil pembaruan tidak cocok dengan pengguna aktif.',
      );
    }
    await save(session);
  }

  Future<void> clear() => _storage.delete();
}
