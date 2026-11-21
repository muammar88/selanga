import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import '../config/api_config.dart';
import 'api_exception.dart';

class ApiResponse {
  const ApiResponse({required this.data, this.message});

  final Map<String, dynamic> data;
  final String? message;
}

class ApiClient {
  ApiClient({
    required this.config,
    http.Client? httpClient,
    this.timeout = const Duration(seconds: 20),
  }) : _http = httpClient ?? http.Client();

  final ApiConfig config;
  final Duration timeout;
  final http.Client _http;

  Future<ApiResponse> get(String path, {String? bearerToken}) =>
      _send('GET', path, bearerToken: bearerToken);

  Future<ApiResponse> post(String path, {Object? body, String? bearerToken}) =>
      _send('POST', path, body: body, bearerToken: bearerToken);

  Future<ApiResponse> patch(String path, {Object? body, String? bearerToken}) =>
      _send('PATCH', path, body: body, bearerToken: bearerToken);

  Uri buildUri(String path) => config.endpoint(path);

  Future<ApiResponse> _send(
    String method,
    String path, {
    Object? body,
    String? bearerToken,
  }) async {
    final request = http.Request(method, buildUri(path));
    request.headers['Accept'] = 'application/json';
    if (body != null) {
      request.headers['Content-Type'] = 'application/json';
      request.body = jsonEncode(body);
    }
    if (bearerToken != null && bearerToken.isNotEmpty) {
      request.headers['Authorization'] = 'Bearer $bearerToken';
    }

    final logLogin = kDebugMode && method == 'POST' && path == 'auth/login';
    if (logLogin) _logLoginRequest(request);

    late final http.Response response;
    try {
      final streamed = await _http.send(request).timeout(timeout);
      response = await http.Response.fromStream(streamed);
    } on TimeoutException {
      throw const ApiException(
        kind: ApiErrorKind.timeout,
        safeMessage: 'Koneksi melebihi batas waktu. Coba lagi.',
      );
    } on SocketException {
      throw const ApiException(
        kind: ApiErrorKind.offline,
        safeMessage: 'Tidak dapat terhubung ke server. Periksa koneksi Anda.',
      );
    } on http.ClientException {
      throw const ApiException(
        kind: ApiErrorKind.offline,
        safeMessage: 'Tidak dapat terhubung ke server. Periksa koneksi Anda.',
      );
    }

    if (logLogin) _logLoginResponse(request, response);

    final decoded = _decode(response.body);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw _mapError(response.statusCode, decoded);
    }
    if (decoded == null) {
      throw ApiException(
        kind: ApiErrorKind.malformed,
        statusCode: response.statusCode,
        safeMessage: 'Respons server tidak dapat dibaca.',
      );
    }

    final data = decoded['data'];
    return ApiResponse(
      data: data is Map ? Map<String, dynamic>.from(data) : decoded,
      message: decoded['message']?.toString(),
    );
  }

  Map<String, dynamic>? _decode(String body) {
    if (body.trim().isEmpty) return null;
    try {
      final decoded = jsonDecode(body);
      return decoded is Map ? Map<String, dynamic>.from(decoded) : null;
    } catch (_) {
      return null;
    }
  }

  ApiException _mapError(int status, Map<String, dynamic>? decoded) {
    final providerMessage = decoded?['message']?.toString().trim();
    if (status == 401) {
      return ApiException(
        kind: ApiErrorKind.unauthorized,
        statusCode: status,
        safeMessage: providerMessage?.isNotEmpty == true
            ? providerMessage!
            : 'Sesi Anda berakhir. Silakan login kembali.',
      );
    }
    if (status == 403) {
      return ApiException(
        kind: ApiErrorKind.forbidden,
        statusCode: status,
        safeMessage: 'Anda tidak memiliki akses ke data ini.',
      );
    }
    if (status == 404) {
      return ApiException(
        kind: ApiErrorKind.notFound,
        statusCode: status,
        safeMessage: 'Data yang diminta tidak ditemukan.',
      );
    }
    if (status == 409) {
      return ApiException(
        kind: ApiErrorKind.conflict,
        statusCode: status,
        safeMessage: providerMessage?.isNotEmpty == true
            ? providerMessage!
            : 'Data telah berubah. Muat ulang sebelum mencoba lagi.',
      );
    }
    if (status == 400 || status == 422) {
      return ApiException(
        kind: ApiErrorKind.validation,
        statusCode: status,
        safeMessage: providerMessage?.isNotEmpty == true
            ? providerMessage!
            : 'Permintaan tidak valid.',
      );
    }
    if (status >= 500) {
      return ApiException(
        kind: ApiErrorKind.server,
        statusCode: status,
        safeMessage:
            'Server sedang mengalami kendala. Coba lagi beberapa saat lagi.',
      );
    }
    return ApiException(
      kind: ApiErrorKind.unknown,
      statusCode: status,
      safeMessage: 'Permintaan belum dapat diproses. Coba lagi.',
    );
  }

  void _logLoginRequest(http.Request request) {
    _debugLogRed(
      [
        '========== LOGIN REQUEST ==========',
        'BACKEND URL: ${config.originUri}',
        'METHOD: ${request.method}',
        'ENDPOINT: ${request.url}',
        'HEADERS: ${_formatForLog(request.headers)}',
        'BODY: ${_formatForLog(request.body)}',
      ].join('\n'),
    );
  }

  void _logLoginResponse(http.Request request, http.Response response) {
    _debugLogRed(
      [
        '========== LOGIN RESPONSE ==========',
        'BACKEND URL: ${config.originUri}',
        'ENDPOINT: ${request.url}',
        'STATUS: ${response.statusCode}',
        'HEADERS: ${_formatForLog(response.headers)}',
        'BODY: ${_formatForLog(response.body)}',
      ].join('\n'),
    );
  }

  void _debugLogRed(String message) {
    debugPrint('\x1B[31m$message\x1B[0m');
  }

  String _formatForLog(Object? value) {
    if (value is String) {
      if (value.trim().isEmpty) return '<empty>';
      try {
        return const JsonEncoder.withIndent('  ')
            .convert(_redactSensitiveKeys(jsonDecode(value)));
      } catch (_) {
        return value;
      }
    }
    return const JsonEncoder.withIndent('  ')
        .convert(_redactSensitiveKeys(value));
  }

  Object? _redactSensitiveKeys(Object? value) {
    if (value is Map) {
      return value.map((key, item) {
        final normalizedKey = key.toString().toLowerCase();
        if (_sensitiveLogKeys.contains(normalizedKey)) {
          return MapEntry(key, '<redacted>');
        }
        return MapEntry(key, _redactSensitiveKeys(item));
      });
    }
    if (value is List) {
      return value.map(_redactSensitiveKeys).toList(growable: false);
    }
    return value;
  }

  static const _sensitiveLogKeys = {
    'password',
    'access_token',
    'refresh_token',
    'authorization',
    'cookie',
    'set-cookie',
  };
}
