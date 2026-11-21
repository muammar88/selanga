import '../session/auth_session.dart';
import 'api_client.dart';
import 'api_exception.dart';

typedef SessionProvider = Future<AuthSession?> Function();
typedef SessionRefresh = Future<AuthSession?> Function();

class AuthenticatedClient {
  AuthenticatedClient({
    required this.apiClient,
    required this.sessionProvider,
    required this.refreshSession,
  });

  final ApiClient apiClient;
  final SessionProvider sessionProvider;
  final SessionRefresh refreshSession;
  Future<AuthSession?>? _refreshInFlight;

  Future<ApiResponse> get(String path) => _request('GET', path);

  Future<ApiResponse> post(String path, {Object? body}) =>
      _request('POST', path, body: body);

  Future<ApiResponse> patch(String path, {Object? body}) =>
      _request('PATCH', path, body: body);

  Future<ApiResponse> _request(
    String method,
    String path, {
    Object? body,
  }) async {
    final session = await sessionProvider();
    if (session == null) {
      throw const ApiException(
        kind: ApiErrorKind.unauthorized,
        safeMessage: 'Sesi Anda berakhir. Silakan login kembali.',
      );
    }

    try {
      return await _send(method, path, body, session.accessToken);
    } on ApiException catch (error) {
      if (!error.isUnauthorized) rethrow;
    }

    final refreshed = await _sharedRefresh();
    if (refreshed == null) {
      throw const ApiException(
        kind: ApiErrorKind.unauthorized,
        safeMessage: 'Sesi Anda berakhir. Silakan login kembali.',
      );
    }

    try {
      return await _send(method, path, body, refreshed.accessToken);
    } on ApiException catch (error) {
      if (!error.isUnauthorized) rethrow;
      throw const ApiException(
        kind: ApiErrorKind.unauthorized,
        safeMessage: 'Sesi Anda berakhir. Silakan login kembali.',
      );
    }
  }

  Future<AuthSession?> _sharedRefresh() {
    final running = _refreshInFlight;
    if (running != null) return running;
    final operation = refreshSession();
    _refreshInFlight = operation;
    return operation.whenComplete(() {
      if (identical(_refreshInFlight, operation)) _refreshInFlight = null;
    });
  }

  Future<ApiResponse> _send(
    String method,
    String path,
    Object? body,
    String accessToken,
  ) {
    return switch (method) {
      'GET' => apiClient.get(path, bearerToken: accessToken),
      'POST' => apiClient.post(path, body: body, bearerToken: accessToken),
      'PATCH' => apiClient.patch(path, body: body, bearerToken: accessToken),
      _ => throw ArgumentError.value(method, 'method', 'Metode tidak didukung'),
    };
  }
}
