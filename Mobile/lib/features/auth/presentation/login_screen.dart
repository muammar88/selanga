import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../../app/app_router.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/session/session_refresher.dart';
import '../../../core/tenant/tenant_context.dart';
import '../../../shared/widgets/tenant_logo.dart';

const _loginGreen = Color(0xFF173F36);
const _loginGreenLight = Color(0xFF235A4C);
const _loginGold = Color(0xFFE9B824);
const _loginCanvas = Color(0xFFF7F4ED);
const _loginSurface = Color(0xFFFFFFFF);
const _loginInput = Color(0xFFFAF8F3);
const _loginBorder = Color(0xFFE6E0D2);
const _loginIconSurface = Color(0xFFE8EFEC);
const _loginMuted = Color(0xFF5B6B66);
const _loginHeaderOutline = Color(0xFF6B8F87);
const _loginHeaderBlob = Color(0xFF59623D);
const _loginDanger = Color(0xFF9F2D2D);
const _loginDangerSoft = Color(0xFFFFF2F0);

class LoginScreen extends StatefulWidget {
  const LoginScreen({
    super.key,
    required this.controller,
    required this.tenant,
    this.initialMessage,
  });

  final SessionController controller;
  final TenantContext tenant;
  final String? initialMessage;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen>
    with WidgetsBindingObserver, TickerProviderStateMixin {
  static const _entranceDuration = Duration(milliseconds: 1130);
  static const _riseDuration = Duration(milliseconds: 650);

  final _formKey = GlobalKey<FormState>();
  final _usernameController = TextEditingController();
  final _passwordController = TextEditingController();
  final _usernameFocus = FocusNode();
  final _passwordFocus = FocusNode();
  late final AnimationController _entranceController;
  late final AnimationController _floatController;
  late final AnimationController _floatReverseController;
  late final AnimationController _pulseController;
  late final AnimationController _shineController;
  bool _animationsConfigured = false;
  bool _reduceMotion = false;
  bool _appActive = true;
  bool _obscurePassword = true;
  bool _submitting = false;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _errorMessage = widget.initialMessage;
    _entranceController = AnimationController(
      vsync: this,
      duration: _entranceDuration,
    );
    _floatController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 8),
    );
    _floatReverseController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 11),
    );
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2800),
    );
    _shineController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 3600),
    );
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    if (!_animationsConfigured) {
      _animationsConfigured = true;
      _reduceMotion = reduceMotion;
      if (_reduceMotion) {
        _entranceController.value = 1;
      } else {
        _entranceController.forward();
        _startDecorativeAnimations();
      }
      return;
    }
    if (_reduceMotion == reduceMotion) return;
    _reduceMotion = reduceMotion;
    if (_reduceMotion) {
      _entranceController.value = 1;
      _stopDecorativeAnimations();
    } else {
      _startDecorativeAnimations();
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    final appActive = state == AppLifecycleState.resumed;
    if (_appActive == appActive) return;
    _appActive = appActive;
    if (_appActive && !_reduceMotion) {
      _startDecorativeAnimations();
    } else {
      _stopDecorativeAnimations();
    }
  }

  void _startDecorativeAnimations() {
    if (_reduceMotion || !_appActive) return;
    if (!_floatController.isAnimating) _floatController.repeat();
    if (!_floatReverseController.isAnimating) _floatReverseController.repeat();
    if (!_pulseController.isAnimating) _pulseController.repeat();
    if (!_shineController.isAnimating) _shineController.repeat();
  }

  void _stopDecorativeAnimations() {
    _floatController.stop();
    _floatReverseController.stop();
    _pulseController.stop();
    _shineController.stop();
  }

  Animation<double> _riseAnimation(int delayMs) {
    final total = _entranceDuration.inMilliseconds.toDouble();
    final start = (delayMs / total).clamp(0.0, 1.0);
    final end = ((delayMs + _riseDuration.inMilliseconds) / total).clamp(
      0.0,
      1.0,
    );
    return CurvedAnimation(
      parent: _entranceController,
      curve: Interval(start, end, curve: const Cubic(0.2, 0.7, 0.2, 1)),
    );
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _passwordController.clear();
    _usernameController.dispose();
    _passwordController.dispose();
    _usernameFocus.dispose();
    _passwordFocus.dispose();
    _entranceController.dispose();
    _floatController.dispose();
    _floatReverseController.dispose();
    _pulseController.dispose();
    _shineController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_submitting || !_formKey.currentState!.validate()) return;
    setState(() {
      _submitting = true;
      _errorMessage = null;
    });
    FocusScope.of(context).unfocus();

    try {
      await widget.controller.login(
        username: _usernameController.text.trim(),
        password: _passwordController.text,
      );
      _passwordController.clear();
      TextInput.finishAutofillContext();
      if (!mounted || widget.controller.session == null) return;
      await AppRouter.openDashboard(widget.controller, widget.tenant);
    } on ApiException catch (error) {
      _passwordController.clear();
      TextInput.finishAutofillContext(shouldSave: false);
      if (mounted) setState(() => _errorMessage = error.safeMessage);
    } catch (_) {
      _passwordController.clear();
      TextInput.finishAutofillContext(shouldSave: false);
      if (mounted) {
        setState(
          () => _errorMessage =
              'Tidak dapat masuk. Periksa koneksi dan coba lagi.',
        );
      }
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  Future<void> _showPasswordHelp() async {
    if (_submitting) return;
    _stopDecorativeAnimations();
    await showDialog<void>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text(
          'Lupa kata sandi?',
          style: TextStyle(color: _loginGreen, fontWeight: FontWeight.w800),
        ),
        content: const Text(
          'Untuk mengatur ulang kata sandi, hubungi admin sekolah Anda.',
          style: TextStyle(color: _loginMuted, height: 1.45),
        ),
        actions: [
          TextButton(
            key: const Key('login-password-help-close'),
            style: TextButton.styleFrom(foregroundColor: _loginGreen),
            onPressed: () => Navigator.of(dialogContext).pop(),
            child: const Text('Mengerti'),
          ),
        ],
      ),
    );
    if (mounted) _startDecorativeAnimations();
  }

  @override
  Widget build(BuildContext context) {
    final mediaQuery = MediaQuery.of(context);
    final textScale = MediaQuery.textScalerOf(context).scale(1);
    final availableHeight =
        mediaQuery.size.height - mediaQuery.viewInsets.bottom;
    final compact =
        availableHeight < 760 || textScale > 1.3 || mediaQuery.size.width < 350;
    final horizontalPadding = mediaQuery.size.width < 360 ? 16.0 : 20.0;
    final leftPadding = mediaQuery.padding.left > horizontalPadding
        ? mediaQuery.padding.left
        : horizontalPadding;
    final rightPadding = mediaQuery.padding.right > horizontalPadding
        ? mediaQuery.padding.right
        : horizontalPadding;
    final cardPadding = mediaQuery.size.width < 360 ? 16.0 : 20.0;
    final panelOverlap = compact ? 36.0 : 96.0;
    final riseLogo = _riseAnimation(0);
    final riseTitle = _riseAnimation(80);
    final riseBadge = _riseAnimation(160);
    final riseWelcome = _riseAnimation(160);
    final riseUsername = _riseAnimation(240);
    final risePassword = _riseAnimation(320);
    final riseOptions = _riseAnimation(400);
    final riseActions = _riseAnimation(480);
    final reduceMotion = _reduceMotion;

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light.copyWith(
        statusBarColor: Colors.transparent,
        statusBarIconBrightness: Brightness.light,
        statusBarBrightness: Brightness.dark,
        systemNavigationBarColor: _loginCanvas,
        systemNavigationBarDividerColor: Colors.transparent,
        systemNavigationBarIconBrightness: Brightness.dark,
      ),
      child: Scaffold(
        backgroundColor: _loginCanvas,
        body: SingleChildScrollView(
          key: const Key('login-scroll-view'),
          keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
          padding: EdgeInsets.only(bottom: mediaQuery.padding.bottom + 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _LoginBrandHeader(
                tenant: widget.tenant,
                compact: compact,
                leftPadding: leftPadding,
                rightPadding: rightPadding,
                floatProgress: _floatController,
                floatReverseProgress: _floatReverseController,
                pulseProgress: _pulseController,
                riseLogo: riseLogo,
                riseTitle: riseTitle,
                riseBadge: riseBadge,
                reduceMotion: reduceMotion,
              ),
              Transform.translate(
                offset: Offset(0, -panelOverlap),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Padding(
                      padding: EdgeInsets.only(
                        left: leftPadding,
                        right: rightPadding,
                      ),
                      child: Center(
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 520),
                          child: Container(
                            key: const Key('login-form-card'),
                            padding: EdgeInsets.fromLTRB(
                              cardPadding,
                              cardPadding,
                              cardPadding,
                              cardPadding - 1,
                            ),
                            decoration: BoxDecoration(
                              color: _loginSurface,
                              borderRadius: BorderRadius.circular(30),
                              boxShadow: [
                                BoxShadow(
                                  color: _loginGreen.withValues(alpha: 0.12),
                                  blurRadius: 34,
                                  spreadRadius: -8,
                                  offset: const Offset(0, 18),
                                ),
                              ],
                            ),
                            child: Form(
                              key: _formKey,
                              child: AutofillGroup(
                                child: Column(
                                  crossAxisAlignment:
                                      CrossAxisAlignment.stretch,
                                  children: [
                                    _LoginRise(
                                      key: const Key('login-rise-welcome'),
                                      animation: riseWelcome,
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.stretch,
                                        children: [
                                          Text(
                                            'Selamat Datang',
                                            key: const Key('login-title'),
                                            textAlign: TextAlign.left,
                                            style: Theme.of(context)
                                                .textTheme
                                                .headlineSmall
                                                ?.copyWith(
                                                  color: _loginGreen,
                                                  fontSize: 24,
                                                  fontWeight: FontWeight.w800,
                                                  letterSpacing: -0.5,
                                                  height: 1.2,
                                                ),
                                          ),
                                          const SizedBox(height: 5),
                                          Text(
                                            'Masuk dengan akun pegawai sekolah '
                                            'Anda untuk melanjutkan.',
                                            key: const Key('login-subtitle'),
                                            textAlign: TextAlign.left,
                                            style: const TextStyle(
                                              color: _loginMuted,
                                              fontSize: 14,
                                              fontWeight: FontWeight.w400,
                                              height: 1.45,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    if (_errorMessage != null) ...[
                                      const SizedBox(height: 14),
                                      Semantics(
                                        container: true,
                                        liveRegion: true,
                                        label: _errorMessage,
                                        child: ExcludeSemantics(
                                          child: Container(
                                            key: const Key('login-error'),
                                            padding: const EdgeInsets.all(12),
                                            decoration: BoxDecoration(
                                              color: _loginDangerSoft,
                                              borderRadius:
                                                  BorderRadius.circular(12),
                                              border: Border.all(
                                                color: _loginDanger.withValues(
                                                  alpha: 0.24,
                                                ),
                                              ),
                                            ),
                                            child: Row(
                                              crossAxisAlignment:
                                                  CrossAxisAlignment.start,
                                              children: [
                                                const Icon(
                                                  Icons.error_outline,
                                                  color: _loginDanger,
                                                  size: 20,
                                                ),
                                                const SizedBox(width: 10),
                                                Expanded(
                                                  child: Text(
                                                    _errorMessage!,
                                                    style: const TextStyle(
                                                      color: _loginDanger,
                                                      height: 1.4,
                                                    ),
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ),
                                        ),
                                      ),
                                    ],
                                    const SizedBox(height: 16),
                                    _LoginRise(
                                      key: const Key('login-rise-username'),
                                      animation: riseUsername,
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.stretch,
                                        children: [
                                          const _FieldLabel('Username'),
                                          const SizedBox(height: 6),
                                          _LoginFocusFrame(
                                            focusNode: _usernameFocus,
                                            child: TextFormField(
                                              key: const Key('login-username'),
                                              controller: _usernameController,
                                              focusNode: _usernameFocus,
                                              enabled: !_submitting,
                                              autofillHints: const [
                                                AutofillHints.username,
                                              ],
                                              textInputAction:
                                                  TextInputAction.next,
                                              cursorColor: _loginGreen,
                                              style: const TextStyle(
                                                color: _loginGreen,
                                                fontSize: 15,
                                                fontWeight: FontWeight.w500,
                                              ),
                                              decoration: _loginInputDecoration(
                                                hintText: 'Masukkan username',
                                                prefixIcon: const _InputIconBox(
                                                  key: Key(
                                                    'login-username-icon',
                                                  ),
                                                  icon: Icons
                                                      .person_outline_rounded,
                                                ),
                                              ),
                                              validator: (value) =>
                                                  value == null ||
                                                      value.trim().isEmpty
                                                  ? 'Username wajib diisi.'
                                                  : null,
                                              onFieldSubmitted: (_) =>
                                                  _passwordFocus.requestFocus(),
                                              onTapOutside: (_) =>
                                                  FocusScope.of(context)
                                                      .unfocus(),
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    const SizedBox(height: 12),
                                    _LoginRise(
                                      key: const Key('login-rise-password'),
                                      animation: risePassword,
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.stretch,
                                        children: [
                                          const _FieldLabel('Kata sandi'),
                                          const SizedBox(height: 6),
                                          _LoginFocusFrame(
                                            focusNode: _passwordFocus,
                                            child: TextFormField(
                                              key: const Key('login-password'),
                                              controller: _passwordController,
                                              focusNode: _passwordFocus,
                                              enabled: !_submitting,
                                              obscureText: _obscurePassword,
                                              enableSuggestions: false,
                                              autocorrect: false,
                                              autofillHints: const [
                                                AutofillHints.password,
                                              ],
                                              textInputAction:
                                                  TextInputAction.done,
                                              cursorColor: _loginGreen,
                                              style: const TextStyle(
                                                color: _loginGreen,
                                                fontSize: 15,
                                                fontWeight: FontWeight.w500,
                                              ),
                                              decoration: _loginInputDecoration(
                                                hintText: 'Masukkan kata sandi',
                                                prefixIcon: const _InputIconBox(
                                                  key: Key(
                                                    'login-password-icon',
                                                  ),
                                                  icon: Icons
                                                      .lock_outline_rounded,
                                                ),
                                                suffixIcon: IconButton(
                                                  key: const Key(
                                                    'login-password-toggle',
                                                  ),
                                                  tooltip: _obscurePassword
                                                      ? 'Tampilkan kata sandi'
                                                      : 'Sembunyikan kata sandi',
                                                  color: _loginGreen,
                                                  onPressed: _submitting
                                                      ? null
                                                      : () {
                                                          setState(
                                                            () => _obscurePassword =
                                                                !_obscurePassword,
                                                          );
                                                        },
                                                  icon: Icon(
                                                    _obscurePassword
                                                        ? Icons
                                                              .visibility_off_outlined
                                                        : Icons
                                                              .visibility_outlined,
                                                  ),
                                                ),
                                              ),
                                              validator: (value) =>
                                                  value == null || value.isEmpty
                                                  ? 'Kata sandi wajib diisi.'
                                                  : null,
                                              onFieldSubmitted: (_) {
                                                if (!_submitting) _submit();
                                              },
                                              onTapOutside: (_) =>
                                                  FocusScope.of(context)
                                                      .unfocus(),
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    const SizedBox(height: 12),
                                    _LoginRise(
                                      key: const Key('login-rise-options'),
                                      animation: riseOptions,
                                      child: LayoutBuilder(
                                        builder: (context, constraints) {
                                          final stackOptions =
                                              textScale > 1.3 ||
                                              constraints.maxWidth < 290;
                                          final forgotPassword =
                                              _GoldUnderlineAction(
                                                actionKey: const Key(
                                                  'login-forgot-password',
                                                ),
                                                label: 'Lupa kata sandi?',
                                                onPressed: _submitting
                                                    ? null
                                                    : _showPasswordHelp,
                                              );
                                          if (stackOptions) {
                                            return Column(
                                              crossAxisAlignment:
                                                  CrossAxisAlignment.stretch,
                                              children: [
                                                const _RememberSessionIndicator(),
                                                Align(
                                                  alignment:
                                                      Alignment.centerRight,
                                                  child: forgotPassword,
                                                ),
                                              ],
                                            );
                                          }
                                          return Row(
                                            crossAxisAlignment:
                                                CrossAxisAlignment.start,
                                            children: [
                                              const Expanded(
                                                child:
                                                    _RememberSessionIndicator(),
                                              ),
                                              const SizedBox(width: 12),
                                              forgotPassword,
                                            ],
                                          );
                                        },
                                      ),
                                    ),
                                    const SizedBox(height: 12),
                                    _LoginRise(
                                      key: const Key('login-rise-actions'),
                                      animation: riseActions,
                                      child: _LoginSubmitButton(
                                        submitting: _submitting,
                                        shine: _shineController,
                                        animateShine: !reduceMotion,
                                        onPressed: _submitting ? null : _submit,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 18),
                    Padding(
                      padding: EdgeInsets.only(
                        left: leftPadding + 8,
                        right: rightPadding + 8,
                      ),
                      child: const Text(
                        'Butuh bantuan? Hubungi admin sekolah Anda.',
                        key: Key('login-footer'),
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: _loginMuted,
                          fontSize: 13.5,
                          height: 1.4,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _LoginRise extends StatelessWidget {
  const _LoginRise({super.key, required this.animation, required this.child});

  final Animation<double> animation;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return FadeTransition(
      opacity: animation,
      child: AnimatedBuilder(
        animation: animation,
        child: child,
        builder: (context, child) => Transform.translate(
          offset: Offset(0, 18 * (1 - animation.value)),
          child: child,
        ),
      ),
    );
  }
}

class _LoginFocusFrame extends StatelessWidget {
  const _LoginFocusFrame({required this.focusNode, required this.child});

  final FocusNode focusNode;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: focusNode,
      child: child,
      builder: (context, child) => AnimatedContainer(
        duration: MediaQuery.disableAnimationsOf(context)
            ? Duration.zero
            : const Duration(milliseconds: 200),
        curve: Curves.easeOutCubic,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(16),
          boxShadow: focusNode.hasFocus
              ? [
                  BoxShadow(
                    color: _loginGreen.withValues(alpha: 0.12),
                    blurRadius: 0,
                    spreadRadius: 4,
                  ),
                ]
              : const [],
        ),
        child: child,
      ),
    );
  }
}

class _LoginBrandHeader extends StatelessWidget {
  const _LoginBrandHeader({
    required this.tenant,
    required this.compact,
    required this.leftPadding,
    required this.rightPadding,
    required this.floatProgress,
    required this.floatReverseProgress,
    required this.pulseProgress,
    required this.riseLogo,
    required this.riseTitle,
    required this.riseBadge,
    required this.reduceMotion,
  });

  final TenantContext tenant;
  final bool compact;
  final double leftPadding;
  final double rightPadding;
  final Animation<double> floatProgress;
  final Animation<double> floatReverseProgress;
  final Animation<double> pulseProgress;
  final Animation<double> riseLogo;
  final Animation<double> riseTitle;
  final Animation<double> riseBadge;
  final bool reduceMotion;

  @override
  Widget build(BuildContext context) {
    final mediaQuery = MediaQuery.of(context);
    final logoSize = compact ? 64.0 : 76.0;
    final logoPadding = compact ? 6.0 : 8.0;
    final minimumTop = compact ? 26.0 : 52.0;
    final contentTop = mediaQuery.padding.top > minimumTop
        ? mediaQuery.padding.top
        : minimumTop;
    final badgeLabel = tenant.hasRuntimeTenant
        ? tenant.schoolName
        : 'Portal Pegawai Sekolah';

    return Container(
      key: const Key('login-brand-header'),
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: _loginGreen,
        borderRadius: BorderRadius.only(
          bottomLeft: Radius.circular(compact ? 30 : 44),
          bottomRight: Radius.circular(compact ? 30 : 44),
        ),
      ),
      child: Stack(
        children: [
          Positioned.fill(
            child: ExcludeSemantics(
              child: IgnorePointer(
                child: AnimatedBuilder(
                  animation: Listenable.merge([
                    floatProgress,
                    floatReverseProgress,
                  ]),
                  builder: (context, _) => CustomPaint(
                    key: const Key('login-header-decoration'),
                    painter: _LoginHeaderPainter(
                      floatProgress: floatProgress.value,
                      floatReverseProgress: floatReverseProgress.value,
                    ),
                  ),
                ),
              ),
            ),
          ),
          Padding(
            padding: EdgeInsets.fromLTRB(
              leftPadding,
              contentTop,
              rightPadding,
              compact ? 25 : 131,
            ),
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 520),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    SizedBox(
                      width: logoSize,
                      height: logoSize,
                      child: Stack(
                        alignment: Alignment.center,
                        clipBehavior: Clip.none,
                        children: [
                          if (!reduceMotion)
                            ExcludeSemantics(
                              child: IgnorePointer(
                                child: AnimatedBuilder(
                                  animation: pulseProgress,
                                  builder: (context, _) {
                                    final progress = Curves.easeOut.transform(
                                      pulseProgress.value,
                                    );
                                    return Transform.scale(
                                      scale: 1 + (progress * 0.75),
                                      child: Opacity(
                                        opacity: 0.55 * (1 - progress),
                                        child: Container(
                                          width: logoSize,
                                          height: logoSize,
                                          decoration: BoxDecoration(
                                            shape: BoxShape.circle,
                                            border: Border.all(
                                              color: _loginGold,
                                              width: 1.4,
                                            ),
                                          ),
                                        ),
                                      ),
                                    );
                                  },
                                ),
                              ),
                            ),
                          _LoginRise(
                            key: const Key('login-rise-logo'),
                            animation: riseLogo,
                            child: Container(
                              key: const Key('login-brand-logo'),
                              width: logoSize,
                              height: logoSize,
                              padding: EdgeInsets.all(logoPadding),
                              decoration: BoxDecoration(
                                color: _loginSurface,
                                shape: BoxShape.circle,
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.black.withValues(alpha: 0.13),
                                    blurRadius: 18,
                                    offset: const Offset(0, 7),
                                  ),
                                ],
                              ),
                              child: TenantLogo(
                                tenant: tenant,
                                size: logoSize - (logoPadding * 2),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    SizedBox(height: compact ? 10 : 16),
                    _LoginRise(
                      key: const Key('login-rise-title'),
                      animation: riseTitle,
                      child: Text(
                        tenant.appName,
                        key: const Key('login-app-name'),
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: _loginSurface,
                          fontSize: compact ? 26 : 30,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.8,
                          height: 1.08,
                        ),
                      ),
                    ),
                    SizedBox(height: compact ? 10 : 16),
                    _LoginRise(
                      key: const Key('login-rise-badge'),
                      animation: riseBadge,
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 310),
                        child: Container(
                          key: const Key('login-role-badge'),
                          padding: EdgeInsets.symmetric(
                            horizontal: compact ? 18 : 24,
                            vertical: compact ? 7 : 8,
                          ),
                          decoration: BoxDecoration(
                            color: _loginGold.withValues(alpha: 0.035),
                            borderRadius: BorderRadius.circular(24),
                            border: Border.all(color: _loginGold, width: 1.3),
                          ),
                          child: Text(
                            badgeLabel,
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              color: _loginGold,
                              fontSize: compact ? 14 : 15,
                              fontWeight: FontWeight.w700,
                              height: 1.25,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _LoginHeaderPainter extends CustomPainter {
  const _LoginHeaderPainter({
    required this.floatProgress,
    required this.floatReverseProgress,
  });

  final double floatProgress;
  final double floatReverseProgress;

  @override
  void paint(Canvas canvas, Size size) {
    final outlinePaint = Paint()
      ..color = _loginHeaderOutline.withValues(alpha: 0.34)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.4;
    final dotPaint = Paint()
      ..color = _loginHeaderOutline.withValues(alpha: 0.52);
    final blobPaint = Paint()..color = _loginHeaderBlob.withValues(alpha: 0.92);
    final goldPaint = Paint()..color = _loginGold.withValues(alpha: 0.84);
    final floatValue = 0.5 - (0.5 * _cosCycle(floatProgress));
    final reverseValue = 0.5 - (0.5 * _cosCycle(1 - floatReverseProgress));

    canvas.save();
    canvas.translate(0, -16 * reverseValue);
    canvas.translate(size.width + 42, -34);
    canvas.scale(1 + (0.04 * reverseValue));
    canvas.drawCircle(Offset.zero, size.width * 0.42, outlinePaint);
    canvas.restore();

    canvas.save();
    canvas.translate(0, -16 * floatValue);
    canvas.translate(size.width + 94, 112);
    canvas.scale(1 + (0.04 * floatValue));
    canvas.drawCircle(Offset.zero, size.width * 0.62, outlinePaint);
    canvas.restore();

    canvas.drawOval(
      Rect.fromCenter(
        center: Offset(-34, size.height * 0.68),
        width: 300,
        height: size.height * 0.74,
      ),
      blobPaint,
    );

    for (var row = 0; row < 7; row++) {
      for (var column = 0; column < 10; column++) {
        final offset = Offset(
          14 + (column * 21) + ((row.isOdd) ? 6 : 0),
          15 + (row * 21),
        );
        if (offset.dx < size.width * 0.48 && offset.dy < size.height * 0.5) {
          canvas.drawCircle(offset, 2.6, dotPaint);
        }
      }
    }

    canvas.drawCircle(
      Offset(size.width - 46, size.height * 0.62),
      18,
      goldPaint,
    );
  }

  @override
  bool shouldRepaint(covariant _LoginHeaderPainter oldDelegate) =>
      oldDelegate.floatProgress != floatProgress ||
      oldDelegate.floatReverseProgress != floatReverseProgress;

  double _cosCycle(double progress) => math.cos(progress * 2 * math.pi);
}

class _FieldLabel extends StatelessWidget {
  const _FieldLabel(this.text);

  final String text;

  @override
  Widget build(BuildContext context) {
    return Text(
      text,
      style: const TextStyle(
        color: _loginGreen,
        fontSize: 14,
        fontWeight: FontWeight.w800,
        height: 1.25,
      ),
    );
  }
}

class _InputIconBox extends StatelessWidget {
  const _InputIconBox({super.key, required this.icon});

  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 38,
      height: 38,
      decoration: BoxDecoration(
        color: _loginIconSurface,
        borderRadius: BorderRadius.circular(11),
      ),
      child: Icon(icon, color: _loginGreen, size: 21),
    );
  }
}

class _RememberSessionIndicator extends StatelessWidget {
  const _RememberSessionIndicator();

  @override
  Widget build(BuildContext context) {
    return Semantics(
      key: const Key('login-remember-me'),
      container: true,
      checked: true,
      enabled: false,
      label: 'Ingat saya. Sesi tersimpan otomatis di perangkat ini.',
      child: ExcludeSemantics(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            CheckboxTheme(
              data: CheckboxThemeData(
                fillColor: const WidgetStatePropertyAll(_loginGreen),
                checkColor: const WidgetStatePropertyAll(_loginSurface),
                side: const BorderSide(color: _loginGreen, width: 1.4),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(5),
                ),
              ),
              child: const Checkbox(
                key: Key('login-remember-checkbox'),
                value: true,
                onChanged: null,
              ),
            ),
            const SizedBox(width: 2),
            const Expanded(
              child: Padding(
                padding: EdgeInsets.only(top: 2),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Ingat saya',
                      style: TextStyle(
                        color: _loginMuted,
                        fontSize: 14,
                        fontWeight: FontWeight.w500,
                        height: 1.25,
                      ),
                    ),
                    // SizedBox(height: 2),
                    // Text(
                    //   'Sesi tersimpan otomatis di perangkat ini.',
                    //   style: TextStyle(
                    //     color: _loginMuted,
                    //     fontSize: 11,
                    //     height: 1.25,
                    //   ),
                    // ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _GoldUnderlineAction extends StatelessWidget {
  const _GoldUnderlineAction({
    required this.actionKey,
    required this.label,
    required this.onPressed,
  });

  final Key actionKey;
  final String label;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      enabled: onPressed != null,
      label: label,
      onTap: onPressed,
      child: ExcludeSemantics(
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            key: actionKey,
            borderRadius: BorderRadius.circular(8),
            onTap: onPressed,
            child: SizedBox(
              height: 48,
              child: Center(
                child: Container(
                  padding: const EdgeInsets.only(bottom: 3),
                  decoration: const BoxDecoration(
                    border: Border(
                      bottom: BorderSide(color: _loginGold, width: 2),
                    ),
                  ),
                  child: Text(
                    label,
                    style: TextStyle(
                      color: onPressed == null ? _loginMuted : _loginGreen,
                      fontSize: 14,
                      fontWeight: FontWeight.w800,
                      height: 1.2,
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _LoginSubmitButton extends StatefulWidget {
  const _LoginSubmitButton({
    required this.submitting,
    required this.shine,
    required this.animateShine,
    required this.onPressed,
  });

  final bool submitting;
  final Animation<double> shine;
  final bool animateShine;
  final VoidCallback? onPressed;

  @override
  State<_LoginSubmitButton> createState() => _LoginSubmitButtonState();
}

class _LoginSubmitButtonState extends State<_LoginSubmitButton> {
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    final gradient = widget.submitting
        ? const LinearGradient(
            colors: [Color(0xFF5B776F), Color(0xFF47645C)],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          )
        : const LinearGradient(
            colors: [_loginGreenLight, _loginGreen],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          );

    return Semantics(
      button: true,
      enabled: !widget.submitting,
      label: widget.submitting ? 'Memverifikasi' : 'Masuk',
      onTap: widget.onPressed,
      child: ExcludeSemantics(
        child: AnimatedScale(
          scale: _pressed ? 0.98 : 1,
          duration: MediaQuery.disableAnimationsOf(context)
              ? Duration.zero
              : const Duration(milliseconds: 150),
          curve: Curves.easeOutCubic,
          child: Container(
            key: const Key('login-submit-decoration'),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(18),
              boxShadow: [
                BoxShadow(
                  color: _loginGreen.withValues(alpha: 0.2),
                  blurRadius: 20,
                  spreadRadius: -3,
                  offset: const Offset(0, 9),
                ),
              ],
            ),
            child: Material(
              color: Colors.transparent,
              borderRadius: BorderRadius.circular(18),
              clipBehavior: Clip.antiAlias,
              child: Ink(
                decoration: BoxDecoration(
                  gradient: gradient,
                  borderRadius: BorderRadius.circular(18),
                ),
                child: Stack(
                  children: [
                    if (widget.animateShine && !widget.submitting)
                      Positioned.fill(
                        child: IgnorePointer(
                          child: AnimatedBuilder(
                            animation: widget.shine,
                            builder: (context, _) => CustomPaint(
                              key: const Key('login-submit-shine'),
                              painter: _LoginShinePainter(widget.shine.value),
                            ),
                          ),
                        ),
                      ),
                    InkWell(
                      key: const Key('login-submit'),
                      borderRadius: BorderRadius.circular(18),
                      focusColor: _loginGold.withValues(alpha: 0.24),
                      onTap: widget.onPressed == null
                          ? null
                          : () {
                              setState(() => _pressed = false);
                              widget.onPressed!();
                            },
                      onTapDown: widget.onPressed == null
                          ? null
                          : (_) => setState(() => _pressed = true),
                      onTapCancel: widget.onPressed == null
                          ? null
                          : () => setState(() => _pressed = false),
                      child: SizedBox(
                        width: double.infinity,
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(minHeight: 56),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 18,
                              vertical: 8,
                            ),
                            child: Center(
                              child: Row(
                                key: const Key('login-submit-content'),
                                mainAxisAlignment: MainAxisAlignment.center,
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  if (widget.submitting) ...[
                                    _LoginSpinner(animate: widget.animateShine),
                                    const SizedBox(width: 10),
                                    const Flexible(
                                      child: Text(
                                        'Memverifikasi...',
                                        key: Key('login-submit-loading-label'),
                                        textAlign: TextAlign.center,
                                        style: TextStyle(
                                          color: _loginSurface,
                                          fontSize: 16,
                                          fontWeight: FontWeight.w800,
                                        ),
                                      ),
                                    ),
                                  ] else ...[
                                    const Flexible(
                                      child: Text(
                                        'Masuk',
                                        key: Key('login-submit-label'),
                                        textAlign: TextAlign.center,
                                        style: TextStyle(
                                          color: _loginSurface,
                                          fontSize: 17,
                                          fontWeight: FontWeight.w800,
                                          letterSpacing: 0.1,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 10),
                                    Container(
                                      key: const Key('login-submit-arrow'),
                                      width: 34,
                                      height: 34,
                                      decoration: const BoxDecoration(
                                        color: _loginGold,
                                        shape: BoxShape.circle,
                                      ),
                                      child: const Icon(
                                        Icons.arrow_forward_rounded,
                                        color: _loginGreen,
                                        size: 23,
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _LoginShinePainter extends CustomPainter {
  const _LoginShinePainter(this.progress);

  final double progress;

  @override
  void paint(Canvas canvas, Size size) {
    if (progress <= 0.6) return;
    final travel = Curves.easeInOut.transform((progress - 0.6) / 0.4);
    final left = (-0.6 + (1.9 * travel)) * size.width;
    final bandWidth = size.width * 0.4;
    final paint = Paint()
      ..shader = const LinearGradient(
        colors: [Colors.transparent, Color(0x33FFFFFF), Colors.transparent],
      ).createShader(Rect.fromLTWH(left, 0, bandWidth, size.height));
    final path = Path()
      ..moveTo(left + 20, 0)
      ..lineTo(left + bandWidth, 0)
      ..lineTo(left + bandWidth - 24, size.height)
      ..lineTo(left, size.height)
      ..close();
    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(covariant _LoginShinePainter oldDelegate) =>
      oldDelegate.progress != progress;
}

class _LoginSpinner extends StatefulWidget {
  const _LoginSpinner({required this.animate});

  final bool animate;

  @override
  State<_LoginSpinner> createState() => _LoginSpinnerState();
}

class _LoginSpinnerState extends State<_LoginSpinner>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 800),
    );
    if (widget.animate) _controller.repeat();
  }

  @override
  void didUpdateWidget(covariant _LoginSpinner oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.animate == oldWidget.animate) return;
    if (widget.animate) {
      _controller.repeat();
    } else {
      _controller.stop();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: 'Memverifikasi',
      child: ExcludeSemantics(
        child: SizedBox(
          key: const Key('login-loading-spinner'),
          width: 20,
          height: 20,
          child: AnimatedBuilder(
            animation: _controller,
            builder: (context, _) => Transform.rotate(
              angle: widget.animate ? _controller.value * math.pi * 2 : 0,
              child: const CustomPaint(painter: _LoginSpinnerPainter()),
            ),
          ),
        ),
      ),
    );
  }
}

class _LoginSpinnerPainter extends CustomPainter {
  const _LoginSpinnerPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Offset.zero & size;
    final paint = Paint()
      ..color = _loginSurface.withValues(alpha: 0.35)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.4
      ..strokeCap = StrokeCap.round;
    canvas.drawArc(rect.deflate(1.2), 0, math.pi * 2, false, paint);
    paint.color = _loginSurface;
    canvas.drawArc(
      rect.deflate(1.2),
      -math.pi / 2,
      math.pi * 1.35,
      false,
      paint,
    );
  }

  @override
  bool shouldRepaint(covariant _LoginSpinnerPainter oldDelegate) => false;
}

InputDecoration _loginInputDecoration({
  required String hintText,
  required Widget prefixIcon,
  Widget? suffixIcon,
}) {
  return InputDecoration(
    filled: true,
    fillColor: _loginInput,
    hintText: hintText,
    hintStyle: const TextStyle(
      color: _loginMuted,
      fontSize: 15,
      fontWeight: FontWeight.w400,
    ),
    prefixIcon: Padding(
      padding: const EdgeInsets.fromLTRB(9, 8, 7, 8),
      child: prefixIcon,
    ),
    prefixIconConstraints: const BoxConstraints(minWidth: 54, minHeight: 54),
    suffixIcon: suffixIcon,
    suffixIconConstraints: const BoxConstraints(minWidth: 50, minHeight: 54),
    isDense: true,
    contentPadding: EdgeInsets.fromLTRB(0, 16, suffixIcon == null ? 14 : 4, 16),
    enabledBorder: _loginInputBorder(_loginBorder),
    disabledBorder: _loginInputBorder(_loginBorder),
    focusedBorder: _loginInputBorder(_loginGreen, width: 1.7),
    errorBorder: _loginInputBorder(_loginDanger),
    focusedErrorBorder: _loginInputBorder(_loginDanger, width: 1.7),
  );
}

OutlineInputBorder _loginInputBorder(Color color, {double width = 1}) {
  return OutlineInputBorder(
    borderRadius: BorderRadius.circular(16),
    borderSide: BorderSide(color: color, width: width),
  );
}
