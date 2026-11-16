import 'dart:async';
import 'dart:convert';
import 'dart:io';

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
}
