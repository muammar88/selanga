import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:selanga_mobile/core/config/app_config.dart';

void main() {
  group('AppConfig', () {
    test('fallback primary default memakai biru tema Frontend', () {
      final config = AppConfig.fromEnvironment(releaseMode: false);

      expect(config.primaryColor, const Color(0xFF0D4F82));
      expect(config.secondaryColor, const Color(0xFFF07B1A));
    });

    test('warna build eksplisit menggantikan kedua nilai default', () {
      final config = AppConfig.fromValues(
        appName: 'Apps',
        apiUrl: 'https://api.example.test',
        schoolUuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        primaryColorValue: 0xFF7C3AED,
        secondaryColorValue: 0xFF0F766E,
        isRelease: true,
      );

      expect(config.primaryColor, const Color(0xFF7C3AED));
      expect(config.secondaryColor, const Color(0xFF0F766E));
    });

    test('release tanpa API_URL menghasilkan konfigurasi error', () {
      expect(
        () => AppConfig.fromValues(
          appName: 'Apps',
          apiUrl: '',
          schoolUuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          primaryColorValue: 0xFF000000,
          secondaryColorValue: 0xFFFFFFFF,
          isRelease: true,
        ),
        throwsA(isA<AppConfigurationException>()),
      );
    });

    test('release tanpa SCHOOL_UUID menghasilkan konfigurasi error', () {
      expect(
        () => AppConfig.fromValues(
          appName: 'Apps',
          apiUrl: 'https://api.example.test',
          schoolUuid: '',
          primaryColorValue: 0xFF000000,
          secondaryColorValue: 0xFFFFFFFF,
          isRelease: true,
        ),
        throwsA(isA<AppConfigurationException>()),
      );
    });

    test('URL dan UUID tidak valid ditolak', () {
      expect(
        () => AppConfig.normalizeApiOrigin('ftp://api.example.test'),
        throwsA(isA<AppConfigurationException>()),
      );
      expect(
        () => AppConfig.fromValues(
          appName: 'Apps',
          apiUrl: 'https://api.example.test',
          schoolUuid: 'bukan-uuid',
          primaryColorValue: 0xFF000000,
          secondaryColorValue: 0xFFFFFFFF,
          isRelease: true,
        ),
        throwsA(isA<AppConfigurationException>()),
      );
    });

    test('trailing slash dinormalisasi tanpa slash ganda', () {
      final config = AppConfig.fromValues(
        appName: 'Apps',
        apiUrl: 'https://api.example.test/',
        schoolUuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        primaryColorValue: 0xFF000000,
        secondaryColorValue: 0xFFFFFFFF,
        isRelease: true,
      );

      expect(config.apiUrl, 'https://api.example.test');
      expect(config.primaryColor, const Color(0xFF000000));
    });
  });
}
