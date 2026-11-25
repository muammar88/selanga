import 'package:flutter/material.dart';

import '../../core/tenant/tenant_context.dart';

class TenantLogo extends StatelessWidget {
  const TenantLogo({
    super.key,
    required this.tenant,
    this.size = 72,
    this.showFallback = true,
  });

  final TenantContext tenant;
  final double size;
  final bool showFallback;
  static const fallbackAsset = 'assets/images/selanga_logo.png';

  @override
  Widget build(BuildContext context) {
    final url = tenant.logoUrl;
    if (url == null) {
      return showFallback ? _fallback(context) : const SizedBox.shrink();
    }
    return ClipRRect(
      borderRadius: BorderRadius.circular(size * 0.22),
      child: Image.network(
        url,
        width: size,
        height: size,
        fit: BoxFit.contain,
        semanticLabel: 'Logo ${tenant.schoolName}',
        errorBuilder: (_, _, _) =>
            showFallback ? _fallback(context) : const SizedBox.shrink(),
      ),
    );
  }

  Widget _fallback(BuildContext context) {
    return Semantics(
      label: 'Logo Selanga',
      image: true,
      child: Container(
        width: size,
        height: size,
        padding: EdgeInsets.all(size * 0.12),
        decoration: BoxDecoration(
          color: Theme.of(context).colorScheme.primaryContainer,
          borderRadius: BorderRadius.circular(size * 0.22),
        ),
        child: Image.asset(
          fallbackAsset,
          fit: BoxFit.contain,
          excludeFromSemantics: true,
        ),
      ),
    );
  }
}
