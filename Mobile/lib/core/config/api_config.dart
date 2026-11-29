import 'app_config.dart';

class ApiConfig {
  ApiConfig(AppConfig config)
    : originUri = Uri.parse(config.apiUrl),
      mobileBaseUri = Uri.parse('${config.apiUrl}/mobile/${config.schoolUuid}'),
      schoolUuid = config.schoolUuid;

  ApiConfig.fromTenant({required this.originUri, required this.schoolUuid})
    : mobileBaseUri = Uri.parse(
        '${originUri.toString().replaceFirst(RegExp(r'/+$'), '')}/mobile/${schoolUuid.toLowerCase()}',
      );

  final Uri originUri;
  final Uri mobileBaseUri;
  final String schoolUuid;

  Uri endpoint(String path) {
    final normalizedPath = path.replaceFirst(RegExp(r'^/+'), '');
    final directory = mobileBaseUri.replace(path: '${mobileBaseUri.path}/');
    return directory.resolve(normalizedPath).removeFragment();
  }

  String endpointPath(String path) => endpoint(path).toString();
}

String? resolveApiAssetUrl(String? raw, Uri originUri) {
  final value = raw?.trim();
  if (value == null || value.isEmpty || value.startsWith('//')) return null;

  final parsed = Uri.tryParse(value);
  if (parsed == null) return null;
  if (parsed.hasScheme) {
    if (!const {'http', 'https'}.contains(parsed.scheme.toLowerCase()) ||
        parsed.host.toLowerCase() != originUri.host.toLowerCase() ||
        _effectivePort(parsed) != _effectivePort(originUri)) {
      return null;
    }
    return parsed.toString();
  }

  final base = originUri.replace(
    path: '${originUri.path.replaceFirst(RegExp(r'/+$'), '')}/',
  );
  final resolved = base.resolve(value.replaceFirst(RegExp(r'^/+'), ''));
  return resolved.host.toLowerCase() == originUri.host.toLowerCase() &&
          _effectivePort(resolved) == _effectivePort(originUri)
      ? resolved.toString()
      : null;
}

int _effectivePort(Uri uri) {
  if (uri.hasPort) return uri.port;
  return uri.scheme.toLowerCase() == 'https' ? 443 : 80;
}
