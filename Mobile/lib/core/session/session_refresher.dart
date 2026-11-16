import 'dart:async';

import 'package:flutter/foundation.dart';

import '../../features/auth/data/auth_api.dart';
import '../../features/auth/models/auth_models.dart';
import '../network/api_exception.dart';
import '../tenant/tenant_context.dart';
import 'auth_session.dart';

abstract class SessionController extends ChangeNotifier {
  AuthSession? get session;
  Future<void> restore();
  Future<void> login({required String username, required String password});
  Future<AuthSession?> refresh();
  Future<void> logout();
}

class SessionManager extends SessionController {
  SessionManager({
    required this.store,
    required this.authApi,
    required this.tenant,
    DateTime Function()? clock,
  }) : _clock = clock ?? DateTime.now;

  final AuthSessionStore store;
  final AuthApi authApi;
  final TenantContext tenant;
  final DateTime Function() _clock;

  AuthSession? _session;
  Future<void>? _loginInFlight;
  Future<AuthSession?>? _refreshInFlight;

  @override
  AuthSession? get session => _session;

  @override
  Future<void> restore() async {
    AuthSession? stored;
    try {
      stored = await store.read();
    } catch (_) {
      await _clearLocalSession();
      return;
    }

    if (stored == null ||
        stored.school.uuid.toLowerCase() != tenant.schoolUuid.toLowerCase()) {
      await _clearLocalSession();
      return;
    }

    _applySession(stored);
    if (stored.needsRefresh(_clock())) {
      final refreshed = await refresh();
      if (refreshed == null) return;
    }
  }

  @override
  Future<void> login({required String username, required String password}) {
    final running = _loginInFlight;
    if (running != null) return running;

    final operation = _performLogin(username, password);
    _loginInFlight = operation;
    return operation.whenComplete(() {
      if (identical(_loginInFlight, operation)) _loginInFlight = null;
    });
  }

  Future<void> _performLogin(String username, String password) async {
    try {
      final response = await authApi.login(
        username: username,
        password: password,
      );
      final next = AuthSession.fromAuthResponse(response);
      await store.save(next);
      _applySession(next);
    } catch (error) {
      await _clearLocalSession();
      if (error is ApiException || error is SessionPayloadException) rethrow;
      throw const ApiException(
        kind: ApiErrorKind.unknown,
        safeMessage: 'Penyimpanan aman perangkat gagal diperbarui. Coba lagi.',
      );
    }
  }

  @override
  Future<AuthSession?> refresh() {
    final running = _refreshInFlight;
    if (running != null) return running;

    final operation = _performRefresh();
    _refreshInFlight = operation;
    return operation.whenComplete(() {
      if (identical(_refreshInFlight, operation)) _refreshInFlight = null;
    });
  }

  Future<AuthSession?> _performRefresh() async {
    final current = _session ?? await store.read();
    if (current == null) {
      await _clearLocalSession();
      return null;
    }

    try {
      final response = await authApi.refresh(current.refreshToken);
      final next = current.withResponse(response);
      await store.replaceAfterRefresh(
        next,
        schoolUuid: tenant.schoolUuid,
        userUuid: current.user.uuid,
      );
      _applySession(next);
      return next;
    } catch (_) {
      await _clearLocalSession();
      return null;
    }
  }

  @override
  Future<void> logout() async {
    var current = _session ?? await store.read();
    if (current != null && current.needsRefresh(_clock())) {
      current = await refresh();
    }
    try {
      if (current != null) {
        await authApi
            .logout(
              accessToken: current.accessToken,
              refreshToken: current.refreshToken,
            )
            .timeout(const Duration(seconds: 5));
      }
    } catch (_) {
      // Revoke server bersifat best effort; sesi lokal wajib tetap dibersihkan.
    } finally {
      await _clearLocalSession();
    }
  }

  void _applySession(AuthSession next) {
    _session = next;
    tenant.hydrate(
      schoolName: next.school.name,
      logo: next.school.logo,
      primaryColor: next.school.primaryColor,
      secondaryColor: next.school.secondaryColor,
    );
    notifyListeners();
  }

  Future<void> _clearLocalSession() async {
    _session = null;
    tenant.clearRuntime();
    notifyListeners();
    try {
      await store.clear();
    } catch (_) {
      // State runtime tetap kosong walaupun secure storage bermasalah.
    }
  }
}
