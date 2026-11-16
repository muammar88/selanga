class SessionPayloadException implements Exception {
  const SessionPayloadException(this.safeMessage);

  final String safeMessage;

  @override
  String toString() => safeMessage;
}

class AuthUser {
  const AuthUser({
    required this.id,
    required this.uuid,
    required this.username,
    required this.name,
  });

  final int id;
  final String uuid;
  final String username;
  final String name;

  factory AuthUser.fromJson(Map<String, dynamic> json) {
    final id = _asInt(json['id']);
    final uuid = _asString(json['uuid']);
    final username = _asString(json['username']);
    if (id == null || uuid == null || username == null) {
      throw const SessionPayloadException('Data pengguna tidak lengkap.');
    }
    return AuthUser(
      id: id,
      uuid: uuid,
      username: username,
      name: _asString(json['name']) ?? username,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'uuid': uuid,
    'username': username,
    'name': name,
  };
}

class AuthSchool {
  const AuthSchool({
    required this.id,
    required this.uuid,
    required this.name,
    this.logo,
    this.primaryColor,
    this.secondaryColor,
  });

  final int id;
  final String uuid;
  final String name;
  final String? logo;
  final String? primaryColor;
  final String? secondaryColor;

  factory AuthSchool.fromJson(Map<String, dynamic> json) {
    final id = _asInt(json['id']);
    final uuid = _asString(json['uuid']);
    final name = _asString(json['name']);
    if (id == null || uuid == null || name == null) {
      throw const SessionPayloadException('Data sekolah tidak lengkap.');
    }
    return AuthSchool(
      id: id,
      uuid: uuid,
      name: name,
      logo: _asString(json['logo']),
      primaryColor: _asString(json['primary_color']),
      secondaryColor: _asString(json['secondary_color']),
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'uuid': uuid,
    'name': name,
    'logo': logo,
    'primary_color': primaryColor,
    'secondary_color': secondaryColor,
  };
}

class AuthResponse {
  const AuthResponse({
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

  factory AuthResponse.fromApiData(
    Map<String, dynamic> data, {
    required String expectedSchoolUuid,
  }) {
    final userMap = _asMap(data['user']);
    final schoolMap = _asMap(data['school']);
    final accessToken = _asString(data['access_token']);
    final refreshToken = _asString(data['refresh_token']);
    final expiresAt = DateTime.tryParse(
      _asString(data['access_token_expires_at']) ?? '',
    )?.toUtc();

    if (userMap == null ||
        schoolMap == null ||
        accessToken == null ||
        refreshToken == null ||
        expiresAt == null) {
      throw const SessionPayloadException(
        'Data sesi login tidak lengkap. Silakan coba lagi.',
      );
    }

    final school = AuthSchool.fromJson(schoolMap);
    if (school.uuid.toLowerCase() != expectedSchoolUuid.toLowerCase()) {
      throw const SessionPayloadException(
        'Aplikasi ini terikat ke sekolah lain. Hubungi administrator sekolah.',
      );
    }

    return AuthResponse(
      user: AuthUser.fromJson(userMap),
      school: school,
      accessToken: accessToken,
      refreshToken: refreshToken,
      accessTokenExpiresAt: expiresAt,
    );
  }
}

Map<String, dynamic>? _asMap(Object? value) =>
    value is Map ? Map<String, dynamic>.from(value) : null;

String? _asString(Object? value) {
  final text = value?.toString().trim();
  return text == null || text.isEmpty ? null : text;
}

int? _asInt(Object? value) {
  if (value is int) return value;
  if (value is num) return value.toInt();
  return int.tryParse(value?.toString() ?? '');
}
