import 'package:flutter/material.dart';

import '../../../core/tenant/tenant_context.dart';
import '../../../core/theme/app_theme.dart';
import '../../../shared/widgets/tenant_logo.dart';

class SplashScreen extends StatelessWidget {
  const SplashScreen({super.key, required this.tenant});

  final TenantContext tenant;

  @override
  Widget build(BuildContext context) {
    final foreground = AppTheme.foregroundFor(tenant.primaryColor);
    return Scaffold(
      backgroundColor: tenant.primaryColor,
      body: SafeArea(
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(24),
                ),
                child: TenantLogo(tenant: tenant, size: 88),
              ),
              const SizedBox(height: 24),
              Text(
                tenant.appName,
                key: const Key('splash-app-name'),
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: foreground,
                  fontSize: 24,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 24),
              SizedBox(
                width: 26,
                height: 26,
                child: CircularProgressIndicator(
                  key: const Key('splash-progress'),
                  strokeWidth: 2.5,
                  color: foreground,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
