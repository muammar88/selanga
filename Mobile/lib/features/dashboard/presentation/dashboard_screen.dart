import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../../app/app_router.dart';
import '../../../core/session/auth_session.dart';
import '../../../core/session/session_refresher.dart';
import '../../../core/tenant/tenant_context.dart';
import '../../../core/network/api_exception.dart';
import '../../attendance/data/attendance_repository.dart';
import '../../attendance/presentation/employee_attendance_pages.dart';
import '../../attendance/presentation/student_attendance_pages.dart';
import '../../profile/data/profile_repository.dart';
import '../../profile/models/mobile_profile.dart';
import '../../../shared/widgets/mobile_avatar.dart';
import '../../../shared/widgets/tenant_logo.dart';

const _shellGreen = Color(0xFF173F36);
const _shellGold = Color(0xFFE9B824);
const _shellCanvas = Color(0xFFF7F4ED);
const _shellCard = Color(0xFFFFFFFF);
const _shellBorder = Color(0xFFE6E0D2);
const _shellIconSurface = Color(0xFFE8EFEC);
const _shellMuted = Color(0xFF5B6B66);
const _shellDanger = Color(0xFF9B2C1F);
const _shellDangerSurface = Color(0xFFFDF5F3);

enum _ShellDestination { employee, student, account }

enum _AttendanceView { attendance, history }

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({
    super.key,
    required this.controller,
    required this.tenant,
    required this.attendance,
    required this.profile,
  });

  final SessionController controller;
  final TenantContext tenant;
  final AttendanceRepository attendance;
  final ProfileRepository profile;

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen>
    with WidgetsBindingObserver {
  _ShellDestination _destination = _ShellDestination.employee;
  _AttendanceView _employeeView = _AttendanceView.attendance;
  _AttendanceView _studentView = _AttendanceView.attendance;
  DateTime _now = DateTime.now();
  Timer? _clockTimer;
  MobileProfile? _profile;
  ApiException? _profileError;
  bool _profileLoading = false;
  int _profileRequestSequence = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _startClock();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      setState(() => _now = DateTime.now());
      _startClock();
      if (_destination == _ShellDestination.account) {
        unawaited(_loadProfile());
      }
    } else {
      _clockTimer?.cancel();
    }
  }

  void _startClock() {
    _clockTimer?.cancel();
    _clockTimer = Timer.periodic(const Duration(seconds: 30), (_) {
      if (mounted) setState(() => _now = DateTime.now());
    });
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _clockTimer?.cancel();
    super.dispose();
  }

  Future<void> _confirmLogout() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Keluar dari aplikasi?'),
        content: const Text(
          'Sesi akan dicabut dari server dan data login di perangkat '
          'akan dibersihkan.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            style: TextButton.styleFrom(foregroundColor: _shellGreen),
            child: const Text('Batal'),
          ),
          FilledButton(
            key: const Key('logout-confirm'),
            onPressed: () => Navigator.pop(dialogContext, true),
            style: FilledButton.styleFrom(
              backgroundColor: _shellDanger,
              foregroundColor: Colors.white,
            ),
            child: const Text('Keluar'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;

    _profileRequestSequence++;
    if (mounted) {
      setState(() {
        _profile = null;
        _profileError = null;
        _profileLoading = false;
      });
    }
    await widget.controller.logout();
    await AppRouter.openLogin(
      widget.controller,
      widget.tenant,
      message: 'Anda telah keluar dari aplikasi.',
    );
  }

  void _selectDestination(_ShellDestination destination) {
    setState(() {
      _destination = destination;
      if (destination == _ShellDestination.employee) {
        _employeeView = _AttendanceView.attendance;
      } else if (destination == _ShellDestination.student) {
        _studentView = _AttendanceView.attendance;
      }
    });
    if (destination == _ShellDestination.account) {
      unawaited(_loadProfile());
    }
  }

  Future<void> _loadProfile() async {
    if (_profileLoading) return;
    final session = widget.controller.session;
    if (session == null) return;

    final requestSequence = ++_profileRequestSequence;
    final userUuid = session.user.uuid;
    final schoolUuid = session.school.uuid;
    setState(() {
      _profileLoading = true;
      _profileError = null;
    });

    try {
      final profile = await widget.profile.getProfile();
      if (!mounted || requestSequence != _profileRequestSequence) {
        return;
      }
      final currentSession = widget.controller.session;
      if (currentSession?.user.uuid != userUuid ||
          currentSession?.school.uuid != schoolUuid ||
          profile.uuid != userUuid ||
          profile.school.uuid.toLowerCase() != schoolUuid.toLowerCase()) {
        setState(() {
          _profile = null;
          _profileError = null;
          _profileLoading = false;
        });
        return;
      }
      setState(() {
        _profile = profile;
        _profileError = null;
        _profileLoading = false;
      });
    } on ApiException catch (error) {
      if (!mounted || requestSequence != _profileRequestSequence) return;
      setState(() {
        _profileError = error;
        _profileLoading = false;
      });
    } catch (_) {
      if (!mounted || requestSequence != _profileRequestSequence) return;
      setState(() {
        _profileError = const ApiException(
          kind: ApiErrorKind.unknown,
          safeMessage: 'Profil belum dapat dimuat. Coba lagi.',
        );
        _profileLoading = false;
      });
    }
  }

  void _showUnavailable(String title, String message) {
    showDialog<void>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(
          title,
          style: const TextStyle(
            color: _shellGreen,
            fontWeight: FontWeight.w800,
          ),
        ),
        content: Text(
          message,
          style: const TextStyle(color: _shellMuted, height: 1.5),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext),
            style: TextButton.styleFrom(foregroundColor: _shellGreen),
            child: const Text('Mengerti'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: Listenable.merge([widget.controller, widget.tenant]),
      builder: (context, _) {
        final session = widget.controller.session;
        if (session == null) return const SizedBox.shrink();
        final mediaQuery = MediaQuery.of(context);
        final reduceMotion = mediaQuery.disableAnimations;
        final selectedView = _destination == _ShellDestination.employee
            ? _employeeView
            : _studentView;

        return AnnotatedRegion<SystemUiOverlayStyle>(
          value: SystemUiOverlayStyle.light.copyWith(
            statusBarColor: Colors.transparent,
            statusBarIconBrightness: Brightness.light,
            statusBarBrightness: Brightness.dark,
            systemNavigationBarColor: _shellCard,
            systemNavigationBarDividerColor: Colors.transparent,
            systemNavigationBarIconBrightness: Brightness.dark,
          ),
          child: Scaffold(
            key: const Key('dashboard-screen'),
            backgroundColor: _shellCanvas,
            body: Column(
              children: [
                _DashboardHeader(
                  destination: _destination,
                  selectedView: selectedView,
                  session: session,
                  tenant: widget.tenant,
                  now: _now,
                  profile: _profile,
                  profileLoading: _profileLoading,
                  profileError: _profileError,
                  onViewChanged: (view) {
                    setState(() {
                      if (_destination == _ShellDestination.employee) {
                        _employeeView = view;
                      } else {
                        _studentView = view;
                      }
                    });
                  },
                ),
                Expanded(
                  child: AnimatedSwitcher(
                    duration: reduceMotion
                        ? Duration.zero
                        : const Duration(milliseconds: 220),
                    switchInCurve: Curves.easeOutCubic,
                    switchOutCurve: Curves.easeInCubic,
                    transitionBuilder: (child, animation) {
                      if (reduceMotion) return child;
                      final offset = Tween<Offset>(
                        begin: const Offset(0, 0.025),
                        end: Offset.zero,
                      ).animate(animation);
                      return FadeTransition(
                        opacity: animation,
                        child: SlideTransition(position: offset, child: child),
                      );
                    },
                    layoutBuilder: (currentChild, previousChildren) {
                      return Stack(
                        fit: StackFit.expand,
                        alignment: Alignment.topCenter,
                        children: [...previousChildren, ?currentChild],
                      );
                    },
                    child: _buildPage(session, reduceMotion),
                  ),
                ),
                _BottomNavigation(
                  selected: _destination,
                  onSelected: _selectDestination,
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildPage(AuthSession session, bool reduceMotion) {
    final pageKey = switch (_destination) {
      _ShellDestination.employee =>
        'employee-${_employeeView == _AttendanceView.attendance ? 'attendance' : 'history'}',
      _ShellDestination.student =>
        'student-${_studentView == _AttendanceView.attendance ? 'attendance' : 'history'}',
      _ShellDestination.account => 'account',
    };

    final page = switch (_destination) {
      _ShellDestination.employee =>
        _employeeView == _AttendanceView.attendance
            ? EmployeeAttendancePage(
                key: ValueKey(pageKey),
                attendance: widget.attendance,
                session: session,
              )
            : EmployeeHistoryPage(
                key: ValueKey(pageKey),
                attendance: widget.attendance,
                session: session,
              ),
      _ShellDestination.student =>
        _studentView == _AttendanceView.attendance
            ? StudentAttendancePage(
                key: const ValueKey('student-attendance'),
                attendance: widget.attendance,
              )
            : StudentHistoryPage(
                key: const ValueKey('student-history'),
                attendance: widget.attendance,
              ),
      _ShellDestination.account => _AccountPage(
        key: const ValueKey('account'),
        tenant: widget.tenant,
        profile: _profile,
        profileLoading: _profileLoading,
        profileError: _profileError,
        onRefreshProfile: _loadProfile,
        onLogout: _confirmLogout,
        onProfileHelp: () => _showUnavailable(
          'Ubah profil belum tersedia',
          'Perubahan nama, NIP, jabatan, email, dan nomor telepon belum '
              'tersedia di aplikasi mobile. Gunakan portal web sekolah.',
        ),
        onPasswordHelp: () => _showUnavailable(
          'Ubah kata sandi belum tersedia',
          'Perubahan kata sandi belum tersedia di aplikasi mobile. '
              'Hubungi admin sekolah untuk bantuan.',
        ),
      ),
    };

    return KeyedSubtree(key: ValueKey('dashboard-page-$pageKey'), child: page);
  }
}

class _DashboardHeader extends StatelessWidget {
  const _DashboardHeader({
    required this.destination,
    required this.selectedView,
    required this.session,
    required this.tenant,
    required this.now,
    required this.profile,
    required this.profileLoading,
    required this.profileError,
    required this.onViewChanged,
  });

  final _ShellDestination destination;
  final _AttendanceView selectedView;
  final AuthSession session;
  final TenantContext tenant;
  final DateTime now;
  final MobileProfile? profile;
  final bool profileLoading;
  final ApiException? profileError;
  final ValueChanged<_AttendanceView> onViewChanged;

  @override
  Widget build(BuildContext context) {
    final mediaQuery = MediaQuery.of(context);
    final horizontalPadding = mediaQuery.size.width < 360 ? 16.0 : 20.0;
    final leftPadding = mediaQuery.padding.left > horizontalPadding
        ? mediaQuery.padding.left
        : horizontalPadding;
    final rightPadding = mediaQuery.padding.right > horizontalPadding
        ? mediaQuery.padding.right
        : horizontalPadding;
    final topPadding = mediaQuery.padding.top > 20
        ? mediaQuery.padding.top + 8
        : 28.0;
    final isAccount = destination == _ShellDestination.account;

    return Container(
      key: const Key('dashboard-header'),
      clipBehavior: Clip.antiAlias,
      decoration: const BoxDecoration(
        color: _shellGreen,
        borderRadius: BorderRadius.only(
          bottomLeft: Radius.circular(36),
          bottomRight: Radius.circular(36),
        ),
      ),
      child: Stack(
        children: [
          const Positioned.fill(
            child: ExcludeSemantics(
              child: IgnorePointer(
                child: CustomPaint(painter: _DashboardHeaderPainter()),
              ),
            ),
          ),
          Padding(
            padding: EdgeInsets.fromLTRB(
              leftPadding,
              topPadding,
              rightPadding,
              isAccount ? 24 : 42,
            ),
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 520),
                child: isAccount
                    ? _AccountHeaderIdentity(
                        profile: profile,
                        loading: profileLoading,
                        error: profileError,
                      )
                    : _AttendanceHeaderIdentity(
                        destination: destination,
                        selectedView: selectedView,
                        session: session,
                        tenant: tenant,
                        now: now,
                        onViewChanged: onViewChanged,
                      ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _AttendanceHeaderIdentity extends StatelessWidget {
  const _AttendanceHeaderIdentity({
    required this.destination,
    required this.selectedView,
    required this.session,
    required this.tenant,
    required this.now,
    required this.onViewChanged,
  });

  final _ShellDestination destination;
  final _AttendanceView selectedView;
  final AuthSession session;
  final TenantContext tenant;
  final DateTime now;
  final ValueChanged<_AttendanceView> onViewChanged;

  @override
  Widget build(BuildContext context) {
    final title = destination == _ShellDestination.employee
        ? 'Absensi Pegawai'
        : 'Absensi Siswa';

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    _greeting(now),
                    style: TextStyle(
                      color: Colors.white.withValues(alpha: 0.8),
                      fontSize: 13,
                      height: 1.4,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    title,
                    key: const Key('dashboard-title'),
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 22,
                      fontWeight: FontWeight.w700,
                      height: 1.3,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 12),
            Container(
              width: 50,
              height: 50,
              padding: const EdgeInsets.all(6),
              decoration: BoxDecoration(
                color: Colors.white,
                shape: BoxShape.circle,
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.2),
                    blurRadius: 14,
                    offset: const Offset(0, 6),
                  ),
                ],
              ),
              child: TenantLogo(tenant: tenant, size: 38),
            ),
          ],
        ),
        const SizedBox(height: 18),
        _ShellTabs(selected: selectedView, onChanged: onViewChanged),
      ],
    );
  }
}

class _AccountHeaderIdentity extends StatelessWidget {
  const _AccountHeaderIdentity({
    required this.profile,
    required this.loading,
    required this.error,
  });

  final MobileProfile? profile;
  final bool loading;
  final ApiException? error;

  @override
  Widget build(BuildContext context) {
    final name = profile?.name?.trim();
    final username = profile?.username.trim();
    final statusLabel = profile != null
        ? username == null || username.isEmpty
              ? 'Nama belum diisi'
              : '@$username'
        : loading
        ? 'Memuat profil...'
        : error != null
        ? 'Profil belum dimuat'
        : 'Akun pegawai';

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 88,
          height: 88,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: _shellCanvas,
            shape: BoxShape.circle,
            border: Border.all(color: _shellGold, width: 3),
            boxShadow: [
              BoxShadow(
                color: _shellGold.withValues(alpha: 0.25),
                blurRadius: 0,
                spreadRadius: 8,
              ),
            ],
          ),
          child: MobileAvatar(
            key: const Key('account-profile-avatar'),
            name: name,
            photoUrl: profile?.photoUrl,
            size: 82,
            decorative: true,
          ),
        ),
        const SizedBox(height: 18),
        Text(
          profile == null
              ? loading
                    ? 'Memuat profil'
                    : 'Profil belum dimuat'
              : name == null || name.isEmpty
              ? 'Nama belum diisi'
              : name,
          key: const Key('dashboard-user-name'),
          textAlign: TextAlign.center,
          style: const TextStyle(
            color: Colors.white,
            fontSize: 20,
            fontWeight: FontWeight.w700,
            height: 1.4,
          ),
        ),
        const SizedBox(height: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
          decoration: BoxDecoration(
            color: _shellGold.withValues(alpha: 0.16),
            borderRadius: BorderRadius.circular(999),
            border: Border.all(color: _shellGold.withValues(alpha: 0.35)),
          ),
          child: Text(
            statusLabel,
            style: const TextStyle(
              color: _shellGold,
              fontSize: 12,
              fontWeight: FontWeight.w600,
              letterSpacing: 0.4,
            ),
          ),
        ),
      ],
    );
  }
}

class _ShellTabs extends StatelessWidget {
  const _ShellTabs({required this.selected, required this.onChanged});

  final _AttendanceView selected;
  final ValueChanged<_AttendanceView> onChanged;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      container: true,
      label: 'Pilihan tampilan',
      child: Container(
        padding: const EdgeInsets.all(4),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: Colors.white.withValues(alpha: 0.14)),
        ),
        child: Row(
          children: [
            Expanded(
              child: _ShellTabButton(
                key: const Key('dashboard-tab-attendance'),
                label: 'Absensi',
                selected: selected == _AttendanceView.attendance,
                onTap: () => onChanged(_AttendanceView.attendance),
              ),
            ),
            const SizedBox(width: 4),
            Expanded(
              child: _ShellTabButton(
                key: const Key('dashboard-tab-history'),
                label: 'Riwayat',
                selected: selected == _AttendanceView.history,
                onTap: () => onChanged(_AttendanceView.history),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ShellTabButton extends StatelessWidget {
  const _ShellTabButton({
    super.key,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      selected: selected,
      label: label,
      onTap: onTap,
      child: ExcludeSemantics(
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            borderRadius: BorderRadius.circular(14),
            onTap: onTap,
            child: AnimatedContainer(
              duration: MediaQuery.disableAnimationsOf(context)
                  ? Duration.zero
                  : const Duration(milliseconds: 200),
              curve: Curves.easeOutCubic,
              constraints: const BoxConstraints(minHeight: 42),
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: selected ? _shellCanvas : Colors.transparent,
                borderRadius: BorderRadius.circular(14),
                boxShadow: selected
                    ? [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.18),
                          blurRadius: 10,
                          offset: const Offset(0, 4),
                        ),
                      ]
                    : null,
              ),
              child: Text(
                label,
                style: TextStyle(
                  color: selected
                      ? _shellGreen
                      : Colors.white.withValues(alpha: 0.88),
                  fontSize: 13.5,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _DashboardHeaderPainter extends CustomPainter {
  const _DashboardHeaderPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final dotPaint = Paint()..color = const Color(0xFF3A5D56);
    for (var y = 10.0; y < 145; y += 16) {
      for (var x = 10.0; x < 220; x += 16) {
        if (x + y < size.width * 0.58) {
          canvas.drawCircle(Offset(x, y), 1.6, dotPaint);
        }
      }
    }
    final outline = Paint()
      ..color = const Color(0xFF3A5D56)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5;
    canvas.drawCircle(Offset(size.width + 64, -82), 150, outline);
    canvas.drawCircle(Offset(size.width + 62, -24), 96, outline);
    canvas.drawCircle(
      Offset(-52, size.height + 10),
      118,
      Paint()..color = _shellGold.withValues(alpha: 0.16),
    );
  }

  @override
  bool shouldRepaint(covariant _DashboardHeaderPainter oldDelegate) => false;
}

class _BottomNavigation extends StatelessWidget {
  const _BottomNavigation({required this.selected, required this.onSelected});

  static const _inactiveItemWidth = 48.0;

  final _ShellDestination selected;
  final ValueChanged<_ShellDestination> onSelected;

  @override
  Widget build(BuildContext context) {
    return Container(
      key: const Key('dashboard-bottom-navigation'),
      decoration: BoxDecoration(
        color: _shellCard,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 20,
            offset: const Offset(0, -5),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 560),
              child: LayoutBuilder(
                builder: (context, constraints) {
                  final activeItemWidth =
                      constraints.maxWidth - (_inactiveItemWidth * 2);
                  return Row(
                    key: const Key('dashboard-bottom-navigation-items'),
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      _BottomNavigationItem(
                        key: const Key('dashboard-nav-employee'),
                        width: selected == _ShellDestination.employee
                            ? activeItemWidth
                            : _inactiveItemWidth,
                        icon: Icons.badge_outlined,
                        label: 'Absensi Pegawai',
                        selected: selected == _ShellDestination.employee,
                        onTap: () => onSelected(_ShellDestination.employee),
                      ),
                      _BottomNavigationItem(
                        key: const Key('dashboard-nav-student'),
                        width: selected == _ShellDestination.student
                            ? activeItemWidth
                            : _inactiveItemWidth,
                        icon: Icons.groups_2_outlined,
                        label: 'Absensi Siswa',
                        selected: selected == _ShellDestination.student,
                        onTap: () => onSelected(_ShellDestination.student),
                      ),
                      _BottomNavigationItem(
                        key: const Key('dashboard-nav-account'),
                        width: selected == _ShellDestination.account
                            ? activeItemWidth
                            : _inactiveItemWidth,
                        icon: Icons.account_circle_outlined,
                        label: 'Akun',
                        selected: selected == _ShellDestination.account,
                        onTap: () => onSelected(_ShellDestination.account),
                      ),
                    ],
                  );
                },
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _BottomNavigationItem extends StatelessWidget {
  const _BottomNavigationItem({
    super.key,
    required this.width,
    required this.icon,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final double width;
  final IconData icon;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final duration = MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : const Duration(milliseconds: 300);
    final labelContent = selected
        ? Padding(
            padding: const EdgeInsets.only(left: 8),
            child: Text(
              label,
              style: const TextStyle(
                color: _shellGreen,
                fontSize: 14,
                height: 1.35,
                fontWeight: FontWeight.w600,
              ),
            ),
          )
        : const SizedBox.shrink();

    return Semantics(
      container: true,
      button: true,
      selected: selected,
      label: label,
      onTap: onTap,
      child: ExcludeSemantics(
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            borderRadius: BorderRadius.circular(24),
            onTap: onTap,
            child: AnimatedContainer(
              duration: duration,
              curve: Curves.easeOutQuint,
              width: width,
              constraints: const BoxConstraints(minHeight: 48),
              padding: selected
                  ? const EdgeInsets.symmetric(horizontal: 16, vertical: 12)
                  : const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: selected
                    ? _shellGreen.withValues(alpha: 0.10)
                    : Colors.transparent,
                borderRadius: BorderRadius.circular(24),
              ),
              child: Row(
                mainAxisAlignment: selected
                    ? MainAxisAlignment.start
                    : MainAxisAlignment.center,
                children: [
                  Icon(
                    icon,
                    size: 24,
                    color: selected ? _shellGreen : Colors.grey.shade400,
                  ),
                  Flexible(
                    child: duration == Duration.zero
                        ? labelContent
                        : AnimatedSize(
                            duration: duration,
                            curve: Curves.easeOutQuint,
                            alignment: Alignment.centerLeft,
                            child: labelContent,
                          ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _AccountPage extends StatelessWidget {
  const _AccountPage({
    super.key,
    required this.tenant,
    required this.profile,
    required this.profileLoading,
    required this.profileError,
    required this.onRefreshProfile,
    required this.onLogout,
    required this.onProfileHelp,
    required this.onPasswordHelp,
  });

  final TenantContext tenant;
  final MobileProfile? profile;
  final bool profileLoading;
  final ApiException? profileError;
  final Future<void> Function() onRefreshProfile;
  final VoidCallback onLogout;
  final VoidCallback onProfileHelp;
  final VoidCallback onPasswordHelp;

  @override
  Widget build(BuildContext context) {
    final profileData = profile;
    final positionName = profileData?.position?.name?.trim();
    final schoolName = profileData?.school.name?.trim();

    return _ScrollPage(
      pageKey: const Key('dashboard-account-page'),
      children: [
        if (profileData == null && profileLoading)
          const _SurfaceCard(
            child: Row(
              key: Key('account-profile-loading'),
              children: [
                SizedBox(
                  width: 24,
                  height: 24,
                  child: CircularProgressIndicator(
                    strokeWidth: 2.5,
                    color: _shellGreen,
                  ),
                ),
                SizedBox(width: 14),
                Expanded(
                  child: Text(
                    'Memuat profil terbaru dari database...',
                    style: TextStyle(color: _shellMuted, height: 1.45),
                  ),
                ),
              ],
            ),
          )
        else if (profileData == null)
          _SurfaceCard(
            child: Column(
              key: const Key('account-profile-error'),
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Icon(
                  Icons.cloud_off_outlined,
                  color: _shellDanger,
                  size: 30,
                ),
                const SizedBox(height: 10),
                const Text(
                  'Profil belum dapat dimuat',
                  style: TextStyle(
                    color: _shellGreen,
                    fontSize: 16,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 5),
                Text(
                  profileError?.safeMessage ??
                      'Profil belum dapat dimuat. Coba lagi.',
                  style: const TextStyle(color: _shellMuted, height: 1.45),
                ),
                const SizedBox(height: 14),
                FilledButton.icon(
                  key: const Key('account-profile-retry'),
                  onPressed: profileLoading ? null : onRefreshProfile,
                  style: FilledButton.styleFrom(
                    backgroundColor: _shellGreen,
                    foregroundColor: Colors.white,
                    minimumSize: const Size.fromHeight(48),
                  ),
                  icon: const Icon(Icons.refresh_rounded),
                  label: const Text('Coba lagi'),
                ),
              ],
            ),
          )
        else ...[
          if (profileError != null)
            Container(
              key: const Key('account-profile-refresh-warning'),
              margin: const EdgeInsets.only(bottom: 14),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: const Color(0xFFFFF7E8),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFFF0D39B)),
              ),
              child: Row(
                children: [
                  const Icon(
                    Icons.warning_amber_rounded,
                    color: Color(0xFF8A5A12),
                  ),
                  const SizedBox(width: 10),
                  const Expanded(
                    child: Text(
                      'Pembaruan profil gagal. Data terakhir tetap ditampilkan.',
                      style: TextStyle(
                        color: Color(0xFF6F4A13),
                        fontSize: 12.5,
                        height: 1.4,
                      ),
                    ),
                  ),
                  IconButton(
                    tooltip: 'Coba perbarui profil',
                    onPressed: profileLoading ? null : onRefreshProfile,
                    icon: const Icon(Icons.refresh_rounded),
                    color: _shellGreen,
                  ),
                ],
              ),
            ),
          _SurfaceCard(
            padding: const EdgeInsets.fromLTRB(18, 10, 18, 8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    const Expanded(
                      child: Text(
                        'Data Akun',
                        style: TextStyle(
                          color: _shellGreen,
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    IconButton(
                      key: const Key('account-profile-refresh'),
                      tooltip: 'Muat ulang profil',
                      onPressed: profileLoading ? null : onRefreshProfile,
                      color: _shellGreen,
                      icon: profileLoading
                          ? const SizedBox(
                              width: 19,
                              height: 19,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: _shellGreen,
                              ),
                            )
                          : const Icon(Icons.refresh_rounded),
                    ),
                    IconButton(
                      key: const Key('account-edit-help'),
                      tooltip: 'Bantuan profil',
                      onPressed: onProfileHelp,
                      color: _shellGreen,
                      icon: const Icon(Icons.help_outline_rounded),
                    ),
                  ],
                ),
                _AccountField(
                  label: 'Nama lengkap',
                  value: _profileValue(profileData.name),
                  valueKey: const Key('account-profile-name'),
                ),
                _AccountField(
                  label: 'Username',
                  value: '@${profileData.username}',
                  valueKey: const Key('account-username'),
                ),
                _AccountField(
                  label: 'NIP',
                  value: _profileValue(profileData.nip),
                  valueKey: const Key('account-nip'),
                ),
                _AccountField(
                  label: 'Jabatan',
                  value: _profileValue(positionName),
                  valueKey: const Key('account-position'),
                ),
                _AccountField(
                  label: 'Status kepegawaian',
                  value: _profileValue(profileData.employeeStatus),
                  valueKey: const Key('account-employee-status'),
                ),
                _AccountField(
                  label: 'Email',
                  value: _profileValue(profileData.email),
                  valueKey: const Key('account-email'),
                ),
                _AccountField(
                  label: 'No. HP',
                  value: _profileValue(profileData.phone),
                  showDivider: false,
                  valueKey: const Key('account-phone'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          _SurfaceCard(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
            child: Column(
              children: [
                _AccountAction(
                  icon: Icons.school_outlined,
                  label: 'Sekolah',
                  detail: _profileValue(schoolName),
                ),
                const Divider(height: 1, color: _shellBorder),
                _AccountAction(
                  icon: Icons.verified_user_outlined,
                  label: 'Status akun',
                  detail: _profileValue(profileData.activeStatus),
                ),
                const Divider(height: 1, color: _shellBorder),
                _AccountAction(
                  icon: Icons.lock_outline_rounded,
                  label: 'Ubah kata sandi',
                  detail: 'Belum tersedia di aplikasi mobile',
                  onTap: onPasswordHelp,
                ),
              ],
            ),
          ),
        ],
        const SizedBox(height: 14),
        Semantics(
          button: true,
          label: 'Keluar dari akun',
          onTap: onLogout,
          child: ExcludeSemantics(
            child: Material(
              color: _shellDangerSurface,
              borderRadius: BorderRadius.circular(18),
              child: InkWell(
                key: const Key('logout-button'),
                borderRadius: BorderRadius.circular(18),
                onTap: onLogout,
                child: Container(
                  constraints: const BoxConstraints(minHeight: 54),
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  decoration: BoxDecoration(
                    border: Border.all(
                      color: const Color(0xFFE9C4BD),
                      width: 1.5,
                    ),
                    borderRadius: BorderRadius.circular(18),
                  ),
                  child: const Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.logout_rounded, color: _shellDanger, size: 19),
                      SizedBox(width: 8),
                      Flexible(
                        child: Text(
                          'Keluar dari akun',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            color: _shellDanger,
                            fontSize: 15,
                            fontWeight: FontWeight.w700,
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
        const SizedBox(height: 10),
        Text(
          'Logo dan identitas sekolah berasal dari tenant aktif: ${tenant.appName}.',
          textAlign: TextAlign.center,
          style: const TextStyle(color: _shellMuted, fontSize: 11, height: 1.4),
        ),
      ],
    );
  }
}

class _ScrollPage extends StatelessWidget {
  const _ScrollPage({required this.pageKey, required this.children});

  final Key pageKey;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final horizontalPadding = MediaQuery.sizeOf(context).width < 360
        ? 16.0
        : 20.0;
    return SingleChildScrollView(
      key: pageKey,
      padding: EdgeInsets.fromLTRB(
        horizontalPadding,
        22,
        horizontalPadding,
        22,
      ),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 520),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: children,
          ),
        ),
      ),
    );
  }
}

class _SurfaceCard extends StatelessWidget {
  const _SurfaceCard({
    required this.child,
    this.padding = const EdgeInsets.all(18),
  });

  final Widget child;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: padding,
      decoration: BoxDecoration(
        color: _shellCard,
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: _shellGreen.withValues(alpha: 0.12),
            blurRadius: 24,
            spreadRadius: -16,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: child,
    );
  }
}

class _AccountField extends StatelessWidget {
  const _AccountField({
    required this.label,
    required this.value,
    this.valueKey,
    this.showDivider = true,
  });

  final String label;
  final String value;
  final Key? valueKey;
  final bool showDivider;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 12),
      decoration: BoxDecoration(
        border: showDivider
            ? const Border(bottom: BorderSide(color: _shellBorder))
            : null,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: const TextStyle(color: _shellMuted, fontSize: 11.5),
          ),
          const SizedBox(height: 2),
          Text(
            value,
            key: valueKey,
            style: const TextStyle(
              color: _shellGreen,
              fontSize: 14.5,
              fontWeight: FontWeight.w500,
              height: 1.45,
            ),
          ),
        ],
      ),
    );
  }
}

class _AccountAction extends StatelessWidget {
  const _AccountAction({
    required this.icon,
    required this.label,
    required this.detail,
    this.onTap,
  });

  final IconData icon;
  final String label;
  final String detail;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: onTap != null,
      label: '$label, $detail',
      onTap: onTap,
      child: ExcludeSemantics(
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: onTap,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 56),
            child: Row(
              children: [
                Container(
                  width: 38,
                  height: 38,
                  decoration: BoxDecoration(
                    color: _shellIconSurface,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(icon, color: _shellGreen, size: 19),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        label,
                        style: const TextStyle(
                          color: _shellGreen,
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      Text(
                        detail,
                        style: const TextStyle(
                          color: _shellMuted,
                          fontSize: 11.5,
                          height: 1.35,
                        ),
                      ),
                    ],
                  ),
                ),
                if (onTap != null)
                  const Icon(
                    Icons.chevron_right_rounded,
                    color: _shellMuted,
                    size: 20,
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

String _greeting(DateTime now) {
  if (now.hour < 11) return 'Selamat pagi';
  if (now.hour < 15) return 'Selamat siang';
  if (now.hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

String _profileValue(String? value) {
  final normalized = value?.trim();
  return normalized == null || normalized.isEmpty ? 'Belum diisi' : normalized;
}
