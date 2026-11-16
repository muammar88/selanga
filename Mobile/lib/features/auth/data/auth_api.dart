import '../../../core/config/api_config.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/api_exception.dart';
import '../models/auth_models.dart';

class AuthApi {
  AuthApi({required this.apiClient, required this.config});

  final ApiClient apiClient;
  final ApiConfig config;

  Future<AuthResponse> login({
    required String username,
    required String password,
  }) async {
    final response = await apiClient.post(
      'auth/login',
      body: {'username': username, 'password': password},
    );
    return _parseSession(response.data);
  }

  Future<AuthResponse> refresh(String refreshToken) async {
    final response = await apiClient.post(
      'auth/refresh',
      body: {'refresh_token': refreshToken},
    );
    return _parseSession(response.data);
  }

  Future<void> logout({
    required String accessToken,
    required String refreshToken,
  }) async {
    await apiClient.post(
      'auth/logout',
      body: {'refresh_token': refreshToken},
      bearerToken: accessToken,
    );
  }

  AuthResponse _parseSession(Map<String, dynamic> data) {
    try {
      return AuthResponse.fromApiData(
        data,
        expectedSchoolUuid: config.schoolUuid,
      );
    } on SessionPayloadException catch (error) {
      throw ApiException(
        kind: ApiErrorKind.malformed,
        safeMessage: error.safeMessage,
      );
    }
  }
}
