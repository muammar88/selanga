import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:selanga_mobile/core/config/api_config.dart';
import 'package:selanga_mobile/core/network/api_client.dart';
import 'package:selanga_mobile/core/network/api_exception.dart';
import 'package:selanga_mobile/core/network/authenticated_client.dart';
import 'package:selanga_mobile/features/profile/data/profile_api.dart';
import 'package:selanga_mobile/features/profile/models/mobile_profile.dart';

import 'test_helpers.dart';

void main() {
  ProfileApi buildApi(MockClient httpClient) {
    return ProfileApi(
      client: AuthenticatedClient(
        apiClient: ApiClient(
          config: ApiConfig(testConfig()),
          httpClient: httpClient,
        ),
        sessionProvider: () async => testSession(),
        refreshSession: () async => testSession(),
      ),
    );
  }

  test(
    'profil memakai endpoint mobile, bearer, dan URL relatif asal API',
    () async {
      late http.Request captured;
      final api = buildApi(
        MockClient((request) async {
          captured = request;
          return http.Response(
            jsonEncode({
              'data': {
                'id': 7,
                'uuid': testUserUuid,
                'name': 'Nama Database',
                'username': 'pegawai_database',
                'nip': null,
                'photo_url': '/public/sekolah/10/pegawai/550e8400-e29b-41d4-a716-446655440000.webp',
                'jabatan': {'id': 3, 'name': 'Guru'},
                'gender': 'perempuan',
                'status_pegawai': 'honorer',
                'status_aktif': 'aktif',
                'email': null,
                'phone': null,
                'school': {'uuid': testSchoolUuid, 'name': 'Sekolah Database'},
                'updated_at': '2026-11-21T00:00:00.000Z',
              },
            }),
            200,
            headers: {'content-type': 'application/json; charset=utf-8'},
          );
        }),
      );

      final profile = await api.getProfile();

      expect(captured.url.path, '/mobile/$testSchoolUuid/profil');
      expect(captured.headers['Authorization'], 'Bearer access-old');
      expect(profile.name, 'Nama Database');
      expect(profile.nip, isNull);
      expect(profile.email, isNull);
      expect(profile.phone, isNull);
      expect(profile.canViewReports, isFalse);
      expect(profile.position?.name, 'Guru');
      expect(profile.school.name, 'Sekolah Database');
      expect(
        profile.photoUrl,
        'http://localhost:3000/public/sekolah/10/pegawai/550e8400-e29b-41d4-a716-446655440000.webp',
      );
    },
  );

  test('foto dari host lain tidak dijadikan sumber gambar', () async {
    final api = buildApi(
      MockClient((_) async {
        return http.Response(
          jsonEncode({
            'data': {
              'id': 7,
              'uuid': testUserUuid,
              'name': null,
              'username': 'pegawai_database',
              'nip': null,
              'photo_url': 'https://example.com/photo.webp',
              'jabatan': null,
              'gender': null,
              'status_pegawai': null,
              'status_aktif': 'aktif',
              'email': null,
              'phone': null,
              'school': {'uuid': testSchoolUuid, 'name': null},
              'updated_at': null,
            },
          }),
          200,
        );
      }),
    );

    final profile = await api.getProfile();

    expect(profile.photoUrl, isNull);
    expect(profile.name, isNull);
  });

  test('capability laporan dari server dibaca tanpa disalin hilang', () async {
    final api = buildApi(
      MockClient(
        (_) async => http.Response(
          jsonEncode({
            'data': {
              'id': 7,
              'uuid': testUserUuid,
              'name': 'Kepala Sekolah',
              'username': 'kepsek',
              'nip': null,
              'photo_url': null,
              'jabatan': {'id': 1, 'name': 'Kepala Sekolah'},
              'gender': 'laki_laki',
              'status_pegawai': 'pns',
              'status_aktif': 'aktif',
              'can_view_reports': true,
              'email': null,
              'phone': null,
              'school': {'uuid': testSchoolUuid, 'name': 'Sekolah Database'},
              'updated_at': '2026-11-22T00:00:00.000Z',
            },
          }),
          200,
        ),
      ),
    );

    final profile = await api.getProfile();

    expect(profile.canViewReports, isTrue);
    expect(profile.withPhotoUrl(null).canViewReports, isTrue);
    expect(profile.withReportAccess(false).canViewReports, isFalse);
    expect(profile.withUpdates(name: 'Nama Baru').canViewReports, isTrue);
  });

  test('payload profil rusak dilaporkan sebagai respons malformed', () async {
    final api = buildApi(
      MockClient(
        (_) async => http.Response(
          jsonEncode({
            'data': {'id': 7, 'username': 'pegawai_database'},
          }),
          200,
        ),
      ),
    );

    await expectLater(
      api.getProfile(),
      throwsA(
        isA<ApiException>().having(
          (error) => error.kind,
          'kind',
          ApiErrorKind.malformed,
        ),
      ),
    );
  });

  test(
    'PATCH hanya mengirim field berubah dan memakai bearer mobile',
    () async {
      late http.Request captured;
      final api = buildApi(
        MockClient((request) async {
          captured = request;
          return http.Response(
            jsonEncode({
              'message': 'Profil berhasil diperbarui',
              'data': {
                'id': 7,
                'uuid': testUserUuid,
                'name': 'Nama Baru',
                'username': 'pegawai_database',
                'nip': '1987',
                'photo_url': null,
                'jabatan': null,
                'gender': 'perempuan',
                'status_pegawai': 'honorer',
                'status_aktif': 'aktif',
                'email': null,
                'phone': null,
                'school': {'uuid': testSchoolUuid, 'name': 'Sekolah Database'},
                'updated_at': '2026-11-21T01:00:00.000Z',
              },
            }),
            200,
          );
        }),
      );

      final profile = await api.updateProfile(
        MobileProfileUpdate(name: '  Nama Baru  '),
      );

      expect(captured.method, 'PATCH');
      expect(captured.url.path, '/mobile/$testSchoolUuid/profil');
      expect(captured.headers['Authorization'], 'Bearer access-old');
      expect(jsonDecode(captured.body), {'name': '  Nama Baru  '});
      expect(profile.name, 'Nama Baru');
      expect(profile.nip, '1987');
    },
  );

  test('update profil meneruskan error validasi server secara aman', () async {
    final api = buildApi(
      MockClient(
        (_) async => http.Response(
          jsonEncode({'message': 'Jenis kelamin tidak valid.'}),
          400,
        ),
      ),
    );

    await expectLater(
      api.updateProfile(MobileProfileUpdate(gender: 'laki_laki')),
      throwsA(
        isA<ApiException>()
            .having((error) => error.kind, 'kind', ApiErrorKind.validation)
            .having(
              (error) => error.safeMessage,
              'message',
              'Jenis kelamin tidak valid.',
            ),
      ),
    );
  });
}
