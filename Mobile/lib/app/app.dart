import 'dart:async';

import 'package:flutter/material.dart';

import '../core/config/app_config.dart';
import '../core/session/session_refresher.dart';
import '../core/tenant/tenant_context.dart';
import '../core/theme/app_colors.dart';
import '../core/theme/app_theme.dart';
import '../features/splash/presentation/configuration_error_screen.dart';
import 'app_router.dart';

class SelangaApp extends StatefulWidget {
  const SelangaApp({
    super.key,
    required this.config,
    required this.controller,
    required this.tenant,
  });

  final AppConfig config;
  final SessionController controller;
  final TenantContext tenant;

  @override
  State<SelangaApp> createState() => _SelangaAppState();
}

class _SelangaAppState extends State<SelangaApp> {
  bool _hadSession = false;

  @override
  void initState() {
    super.initState();
    _hadSession = widget.controller.session != null;
    widget.controller.addListener(_handleSessionChanged);
  }

  @override
  void dispose() {
    widget.controller.removeListener(_handleSessionChanged);
    super.dispose();
  }

  void _handleSessionChanged() {
    final hasSession = widget.controller.session != null;
    if (_hadSession && !hasSession) {
      unawaited(
        AppRouter.openLogin(
          widget.controller,
          widget.tenant,
          message: 'Sesi Anda berakhir. Silakan login kembali.',
        ),
      );
    }
    _hadSession = hasSession;
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: Listenable.merge([widget.controller, widget.tenant]),
      builder: (context, _) => MaterialApp(
        navigatorKey: AppRouter.navigatorKey,
        debugShowCheckedModeBanner: false,
        title: widget.config.appName,
        theme: AppTheme.fromTenant(
          widget.tenant.primaryColor,
          widget.tenant.secondaryColor,
        ),
        home: SplashRouterWidget(
          controller: widget.controller,
          tenant: widget.tenant,
        ),
      ),
    );
  }
}

class ConfigurationFailureApp extends StatelessWidget {
  const ConfigurationFailureApp({super.key, required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'Selanga Mobile',
      theme: AppTheme.fromTenant(AppColors.primary, AppColors.accent),
      home: ConfigurationErrorScreen(message: message),
    );
  }
}
