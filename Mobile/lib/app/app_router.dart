import 'package:flutter/material.dart';

import '../core/config/api_config.dart';
import '../core/network/api_client.dart';
import '../core/network/authenticated_client.dart';
import '../core/session/session_refresher.dart';
import '../core/tenant/tenant_context.dart';
import '../features/attendance/data/attendance_api.dart';
import '../features/auth/presentation/login_screen.dart';
import '../features/dashboard/presentation/dashboard_screen.dart';
import '../features/profile/data/profile_api.dart';
import '../features/reports/data/reports_api.dart';
import '../features/splash/presentation/configuration_error_screen.dart';
import '../features/splash/presentation/splash_screen.dart';

abstract final class AppRouter {
  static final navigatorKey = GlobalKey<NavigatorState>();
  static bool _openingLogin = false;

  static Future<void> openDashboard(
    SessionController controller,
    TenantContext tenant,
  ) async {
    final navigator = navigatorKey.currentState;
    if (navigator == null) return;
    final apiConfig = ApiConfig.fromTenant(
      originUri: tenant.apiOrigin,
      schoolUuid: tenant.schoolUuid,
    );
    final apiClient = ApiClient(config: apiConfig);
    final authenticatedClient = AuthenticatedClient(
      apiClient: apiClient,
      sessionProvider: () async => controller.session,
      refreshSession: controller.refresh,
    );
    final attendance = AttendanceApi(client: authenticatedClient);
    final profile = ProfileApi(client: authenticatedClient);
    final reports = ReportsApi(client: authenticatedClient);
    await navigator.pushAndRemoveUntil(
      MaterialPageRoute(
        builder: (_) => DashboardScreen(
          controller: controller,
          tenant: tenant,
          attendance: attendance,
          profile: profile,
          reports: reports,
        ),
      ),
      (_) => false,
    );
  }

  static Future<void> openLogin(
    SessionController controller,
    TenantContext tenant, {
    String? message,
  }) async {
    if (_openingLogin) return;
    final navigator = navigatorKey.currentState;
    if (navigator == null) return;
    _openingLogin = true;
    try {
      await navigator.pushAndRemoveUntil(
        MaterialPageRoute(
          builder: (_) => LoginScreen(
            controller: controller,
            tenant: tenant,
            initialMessage: message,
          ),
        ),
        (_) => false,
      );
    } finally {
      _openingLogin = false;
    }
  }

  static Future<void> openConfigurationError(String message) async {
    final navigator = navigatorKey.currentState;
    if (navigator == null) return;
    await navigator.pushAndRemoveUntil(
      MaterialPageRoute(
        builder: (_) => ConfigurationErrorScreen(message: message),
      ),
      (_) => false,
    );
  }
}

class SplashRouterWidget extends StatefulWidget {
  const SplashRouterWidget({
    super.key,
    required this.controller,
    required this.tenant,
  });

  final SessionController controller;
  final TenantContext tenant;

  @override
  State<SplashRouterWidget> createState() => _SplashRouterWidgetState();
}

class _SplashRouterWidgetState extends State<SplashRouterWidget> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _bootstrap());
  }

  Future<void> _bootstrap() async {
    try {
      await widget.controller.restore();
    } catch (_) {
      await widget.controller.logout();
    }
    if (!mounted) return;
    if (widget.controller.session == null) {
      await AppRouter.openLogin(widget.controller, widget.tenant);
    } else {
      await AppRouter.openDashboard(widget.controller, widget.tenant);
    }
  }

  @override
  Widget build(BuildContext context) {
    return SplashScreen(tenant: widget.tenant);
  }
}
