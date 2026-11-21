enum ApiErrorKind {
  validation,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  server,
  timeout,
  offline,
  malformed,
  unknown,
}

class ApiException implements Exception {
  const ApiException({
    required this.kind,
    required this.safeMessage,
    this.statusCode,
  });

  final ApiErrorKind kind;
  final String safeMessage;
  final int? statusCode;

  bool get isUnauthorized => kind == ApiErrorKind.unauthorized;

  @override
  String toString() => safeMessage;
}
