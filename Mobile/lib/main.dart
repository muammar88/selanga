import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

import 'app/app.dart';
import 'core/config/api_config.dart';
import 'core/config/app_config.dart';
import 'core/network/api_client.dart';
import 'core/session/auth_session.dart';
import 'core/session/session_refresher.dart';
import 'core/storage/secure_storage.dart';
import 'core/tenant/tenant_context.dart';
import 'features/auth/data/auth_api.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();

  late final AppConfig config;
  try {
    config = AppConfig.fromEnvironment();
  } on AppConfigurationException catch (error) {
    runApp(ConfigurationFailureApp(message: error.safeMessage));
    return;
  }

  final tenant = TenantContext(config);
  final apiConfig = ApiConfig(config);
  final apiClient = ApiClient(config: apiConfig, httpClient: http.Client());
  final authApi = AuthApi(apiClient: apiClient, config: apiConfig);
  final store = AuthSessionStore(const FlutterSecureSessionStorage());
  final controller = SessionManager(
    store: store,
    authApi: authApi,
    tenant: tenant,
  );

  runApp(SelangaApp(config: config, controller: controller, tenant: tenant));
}
