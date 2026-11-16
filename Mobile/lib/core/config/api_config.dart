import 'app_config.dart';

class ApiConfig {
  ApiConfig(AppConfig config)
    : originUri = Uri.parse(config.apiUrl),
      mobileBaseUri = Uri.parse('${config.apiUrl}/mobile/${config.schoolUuid}'),
      schoolUuid = config.schoolUuid;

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
