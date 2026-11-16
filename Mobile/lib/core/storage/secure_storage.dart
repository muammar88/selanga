import 'package:flutter_secure_storage/flutter_secure_storage.dart';

abstract interface class SecureSessionStorage {
  Future<String?> read();
  Future<void> write(String value);
  Future<void> delete();
}

class FlutterSecureSessionStorage implements SecureSessionStorage {
  const FlutterSecureSessionStorage({
    this.storage = const FlutterSecureStorage(),
  });

  static const _sessionKey = 'selanga.mobile.auth.session.v1';
  final FlutterSecureStorage storage;

  @override
  Future<String?> read() => storage.read(key: _sessionKey);

  @override
  Future<void> write(String value) =>
      storage.write(key: _sessionKey, value: value);

  @override
  Future<void> delete() => storage.delete(key: _sessionKey);
}

class MemorySecureSessionStorage implements SecureSessionStorage {
  String? value;

  @override
  Future<String?> read() async => value;

  @override
  Future<void> write(String next) async {
    value = next;
  }

  @override
  Future<void> delete() async {
    value = null;
  }
}
