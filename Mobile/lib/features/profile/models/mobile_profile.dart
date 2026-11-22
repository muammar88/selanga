class MobileProfilePosition {
  const MobileProfilePosition({required this.id, this.name});

  final int id;
  final String? name;

  factory MobileProfilePosition.fromJson(Map<String, dynamic> json) {
    final id = _asInt(json['id']);
    if (id == null) {
      throw const FormatException('Data jabatan profil tidak lengkap.');
    }
    return MobileProfilePosition(id: id, name: _asString(json['name']));
  }
}

class MobileProfileSchool {
  const MobileProfileSchool({required this.uuid, this.name});

  final String uuid;
  final String? name;

  factory MobileProfileSchool.fromJson(Map<String, dynamic> json) {
    final uuid = _asString(json['uuid']);
    if (uuid == null) {
      throw const FormatException('Data sekolah profil tidak lengkap.');
    }
    return MobileProfileSchool(uuid: uuid, name: _asString(json['name']));
  }
}

class MobileProfile {
  const MobileProfile({
    required this.id,
    required this.uuid,
    required this.username,
    required this.school,
    this.name,
    this.nip,
    this.photoUrl,
    this.position,
    this.gender,
    this.employeeStatus,
    this.activeStatus,
    this.email,
    this.phone,
    this.updatedAt,
    this.canViewReports = false,
  });

  final int id;
  final String uuid;
  final String username;
  final MobileProfileSchool school;
  final String? name;
  final String? nip;
  final String? photoUrl;
  final MobileProfilePosition? position;
  final String? gender;
  final String? employeeStatus;
  final String? activeStatus;
  final String? email;
  final String? phone;
  final DateTime? updatedAt;
  final bool canViewReports;

  factory MobileProfile.fromJson(Map<String, dynamic> json) {
    final id = _asInt(json['id']);
    final uuid = _asString(json['uuid']);
    final username = _asString(json['username']);
    final schoolMap = _asMap(json['school']);
    if (id == null || uuid == null || username == null || schoolMap == null) {
      throw const FormatException('Data profil pegawai tidak lengkap.');
    }

    final positionMap = _asMap(json['jabatan']);
    return MobileProfile(
      id: id,
      uuid: uuid,
      username: username,
      school: MobileProfileSchool.fromJson(schoolMap),
      name: _asString(json['name']),
      nip: _asString(json['nip']),
      photoUrl: _asString(json['photo_url']),
      position: positionMap == null
          ? null
          : MobileProfilePosition.fromJson(positionMap),
      gender: _asString(json['gender']),
      employeeStatus: _asString(json['status_pegawai']),
      activeStatus: _asString(json['status_aktif']),
      email: _asString(json['email']),
      phone: _asString(json['phone']),
      updatedAt: DateTime.tryParse(_asString(json['updated_at']) ?? '')
          ?.toUtc(),
      canViewReports: json['can_view_reports'] == true,
    );
  }

  MobileProfile withPhotoUrl(String? resolvedPhotoUrl) => MobileProfile(
    id: id,
    uuid: uuid,
    username: username,
    school: school,
    name: name,
    nip: nip,
    photoUrl: resolvedPhotoUrl,
    position: position,
    gender: gender,
    employeeStatus: employeeStatus,
    activeStatus: activeStatus,
    email: email,
    phone: phone,
    updatedAt: updatedAt,
    canViewReports: canViewReports,
  );

  MobileProfile withUpdates({
    String? name,
    String? gender,
    DateTime? updatedAt,
  }) => MobileProfile(
    id: id,
    uuid: uuid,
    username: username,
    school: school,
    name: name ?? this.name,
    nip: nip,
    photoUrl: photoUrl,
    position: position,
    gender: gender ?? this.gender,
    employeeStatus: employeeStatus,
    activeStatus: activeStatus,
    email: email,
    phone: phone,
    updatedAt: updatedAt ?? this.updatedAt,
    canViewReports: canViewReports,
  );

  MobileProfile withReportAccess(bool value) => MobileProfile(
    id: id,
    uuid: uuid,
    username: username,
    school: school,
    name: name,
    nip: nip,
    photoUrl: photoUrl,
    position: position,
    gender: gender,
    employeeStatus: employeeStatus,
    activeStatus: activeStatus,
    email: email,
    phone: phone,
    updatedAt: updatedAt,
    canViewReports: value,
  );
}

class MobileProfileUpdate {
  MobileProfileUpdate({this.name, this.gender}) {
    if (name == null && gender == null) {
      throw ArgumentError(
        'Minimal satu field profil harus diisi untuk diperbarui.',
      );
    }
  }

  final String? name;
  final String? gender;

  Map<String, dynamic> toJson() => {
    if (name != null) 'name': name,
    if (gender != null) 'gender': gender,
  };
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
