import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../../app/app_router.dart';
import '../../../core/session/auth_session.dart';
import '../../../core/session/session_refresher.dart';
import '../../../core/tenant/tenant_context.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/network/api_exception.dart';
import '../../attendance/data/attendance_repository.dart';
import '../../attendance/data/device_location_provider.dart';
import '../../attendance/presentation/employee_attendance_controller.dart';
import '../../attendance/presentation/employee_attendance_pages.dart';
import '../../attendance/presentation/student_attendance_pages.dart';
import '../../attendance/presentation/student_attendance_controller.dart';
import '../../profile/data/profile_repository.dart';
import '../../profile/models/mobile_profile.dart';
import '../../reports/data/reports_repository.dart';
import '../../reports/presentation/reports_controller.dart';
import '../../reports/presentation/reports_page.dart';
import '../../../shared/widgets/mobile_avatar.dart';

enum _ShellDestination { employee, student, reports, account }

enum _AttendanceView { attendance, history }

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({
    super.key,
    required this.controller,
    required this.tenant,
    required this.attendance,
    required this.profile,
    this.reports,
    this.locationProvider,
  });

  final SessionController controller;
  final TenantContext tenant;
  final AttendanceRepository attendance;
  final ProfileRepository profile;
  final ReportsRepository? reports;
  final DeviceLocationProvider? locationProvider;

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen>
    with WidgetsBindingObserver, SingleTickerProviderStateMixin {
  _ShellDestination _destination = _ShellDestination.employee;
  _AttendanceView _employeeView = _AttendanceView.attendance;
  _AttendanceView _studentView = _AttendanceView.attendance;
  DateTime _now = DateTime.now();
  Timer? _clockTimer;
  late final TextEditingController _accountNameController;
  late final AnimationController _accountEntranceController;
  final _accountFormKey = GlobalKey<FormState>();
  MobileProfile? _profile;
  ApiException? _profileError;
  ApiException? _profileSaveError;
  String? _profileSaveMessage;
  String? _accountGenderDraft;
  bool _profileLoading = false;
  bool _profileSaving = false;
  bool _accountEntrancePlayed = false;
  bool _syncingProfileDraft = false;
  bool _instantDestinationSwitch = false;
  int _profileRequestSequence = 0;
  EmployeeAttendanceController? _employeeAttendanceController;
  String? _employeeAttendanceContextKey;
  String? _profileContextKey;
  StudentAttendanceController? _studentAttendanceController;
  ReportsController? _reportsController;
  bool _handlingReportForbidden = false;

  @override
  void initState() {
    super.initState();
    _accountNameController = TextEditingController()
      ..addListener(_handleAccountNameChanged);
    _accountEntranceController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 250),
      value: 1,
    );
    WidgetsBinding.instance.addObserver(this);
    widget.controller.addListener(_handleSessionChanged);
    final session = widget.controller.session;
    if (session != null) {
      _profileContextKey = _sessionContextKey(session);
      _ensureEmployeeAttendanceController(session);
    }
    unawaited(_loadProfile());
    _startClock();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_accountEntrancePlayed &&
        MediaQuery.disableAnimationsOf(context) &&
        !_accountEntranceController.isCompleted) {
      _accountEntranceController.value = 1;
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      setState(() => _now = DateTime.now());
      _startClock();
      unawaited(_loadProfile());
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
    widget.controller.removeListener(_handleSessionChanged);
    _clockTimer?.cancel();
    _employeeAttendanceController?.dispose();
    _studentAttendanceController?.dispose();
    _reportsController?.dispose();
    _accountNameController
      ..removeListener(_handleAccountNameChanged)
      ..dispose();
    _accountEntranceController.dispose();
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
            child: const Text('Batal'),
          ),
          FilledButton(
            key: const Key('logout-confirm'),
            onPressed: () => Navigator.pop(dialogContext, true),
            style: FilledButton.styleFrom(
              backgroundColor: AppColors.danger,
              foregroundColor: AppColors.white,
            ),
            child: const Text('Keluar'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;

    _profileRequestSequence++;
    _profileContextKey = null;
    _employeeAttendanceController?.clearForLogout();
    _studentAttendanceController?.dispose();
    _studentAttendanceController = null;
    _reportsController?.dispose();
    _reportsController = null;
    if (mounted) {
      setState(() {
        _profile = null;
        _profileError = null;
        _profileSaveError = null;
        _profileSaveMessage = null;
        _accountGenderDraft = null;
        _profileLoading = false;
        _profileSaving = false;
        _accountEntrancePlayed = false;
        _syncAccountName('');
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
    if (destination == _ShellDestination.reports &&
        (_profile?.canViewReports != true || widget.reports == null)) {
      return;
    }
    if (destination == _destination) {
      if (destination == _ShellDestination.employee ||
          destination == _ShellDestination.student) {
        setState(() {
          _instantDestinationSwitch = false;
          if (destination == _ShellDestination.employee) {
            _employeeView = _AttendanceView.attendance;
          } else {
            _studentView = _AttendanceView.attendance;
          }
        });
      }
      return;
    }

    var createdStudentController = false;
    var createdReportsController = false;
    if (destination == _ShellDestination.student) {
      if (_studentAttendanceController == null) {
        _studentAttendanceController = StudentAttendanceController(
          widget.attendance,
        );
        createdStudentController = true;
      }
    }
    if (_destination == _ShellDestination.student &&
        destination != _ShellDestination.student) {
      _studentAttendanceController?.stopScan();
    }
    if (destination == _ShellDestination.reports) {
      createdReportsController = _reportsController == null;
      _ensureReportsController();
    }
    final accountTransition =
        _destination == _ShellDestination.account ||
        destination == _ShellDestination.account;
    if (destination == _ShellDestination.account && !_accountEntrancePlayed) {
      _startAccountEntrance();
    }
    setState(() {
      _instantDestinationSwitch = accountTransition;
      _destination = destination;
      if (destination == _ShellDestination.employee) {
        _employeeView = _AttendanceView.attendance;
      } else if (destination == _ShellDestination.student) {
        _studentView = _AttendanceView.attendance;
      }
    });
    if (destination == _ShellDestination.account) {
      unawaited(_loadProfile());
    } else if (destination == _ShellDestination.employee) {
      unawaited(_employeeAttendanceController?.load(showLoading: false));
    } else if (destination == _ShellDestination.student &&
        !createdStudentController) {
      unawaited(
        _studentAttendanceController?.loadOptions(preserveSelection: true),
      );
    } else if (destination == _ShellDestination.reports &&
        !createdReportsController) {
      unawaited(_reportsController?.load(showLoading: false));
    }
  }

  void _ensureReportsController() {
    final repository = widget.reports;
    if (repository == null || _reportsController != null) return;
    final controller = ReportsController(repository)
      ..addListener(_handleReportStateChanged);
    _reportsController = controller;
  }

  void _handleReportStateChanged() {
    final controller = _reportsController;
    if (!mounted ||
        controller == null ||
        !controller.forbidden ||
        _handlingReportForbidden) {
      return;
    }
    _handlingReportForbidden = true;
    controller.removeListener(_handleReportStateChanged);
    _reportsController = null;
    setState(() {
      _destination = _ShellDestination.employee;
      _employeeView = _AttendanceView.attendance;
      _instantDestinationSwitch = false;
      _profile = _profile?.withReportAccess(false);
    });
    _scheduleCloseReportRoutes();
    scheduleMicrotask(controller.dispose);
    unawaited(_loadProfile());
    _handlingReportForbidden = false;
  }

  void _leaveReportsIfForbidden() {
    if (_destination != _ShellDestination.reports ||
        _profile?.canViewReports == true) {
      return;
    }
    final controller = _reportsController;
    _reportsController = null;
    controller
      ?..removeListener(_handleReportStateChanged)
      ..dispose();
    setState(() {
      _destination = _ShellDestination.employee;
      _employeeView = _AttendanceView.attendance;
      _instantDestinationSwitch = false;
    });
    _scheduleCloseReportRoutes();
  }

  void _scheduleCloseReportRoutes() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final navigator = Navigator.of(context, rootNavigator: true);
      navigator.popUntil((route) => route.isFirst);
    });
  }

  void _handleSessionChanged() {
    final session = widget.controller.session;
    if (!mounted) return;
    if (session == null) {
      final controller = _employeeAttendanceController;
      _studentAttendanceController?.dispose();
      _studentAttendanceController = null;
      _reportsController?.dispose();
      _reportsController = null;
      _profileRequestSequence++;
      setState(() {
        _employeeAttendanceController = null;
        _employeeAttendanceContextKey = null;
        _profileContextKey = null;
        _profile = null;
        _profileError = null;
        _profileSaveError = null;
        _profileSaveMessage = null;
        _accountGenderDraft = null;
        _profileLoading = false;
        _profileSaving = false;
        _syncAccountName('');
      });
      controller?.dispose();
      return;
    }
    final contextKey = _sessionContextKey(session);
    final previousController = _employeeAttendanceController;
    final attendanceChanged = _ensureEmployeeAttendanceController(session);
    final profileChanged = _profileContextKey != contextKey;
    if (profileChanged) {
      _studentAttendanceController?.dispose();
      _studentAttendanceController = _destination == _ShellDestination.student
          ? StudentAttendanceController(widget.attendance)
          : null;
      _reportsController?.dispose();
      _reportsController = null;
      _profileContextKey = contextKey;
      _profileRequestSequence++;
      setState(() {
        _profile = null;
        _profileError = null;
        _profileSaveError = null;
        _profileSaveMessage = null;
        _accountGenderDraft = null;
        _profileLoading = false;
        _profileSaving = false;
        _accountEntrancePlayed = false;
        _syncAccountName('');
      });
      _leaveReportsIfForbidden();
      unawaited(_loadProfile());
    } else if (attendanceChanged) {
      setState(() {});
    }
    if (attendanceChanged) previousController?.dispose();
  }

  bool _ensureEmployeeAttendanceController(AuthSession session) {
    final contextKey = _sessionContextKey(session);
    if (_employeeAttendanceController != null &&
        _employeeAttendanceContextKey == contextKey) {
      return false;
    }
    _employeeAttendanceContextKey = contextKey;
    _employeeAttendanceController = EmployeeAttendanceController(
      widget.attendance,
      locationProvider: widget.locationProvider,
    );
    return true;
  }

  Future<void> _loadProfile() async {
    if (_profileLoading || _profileSaving) return;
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
          _profileSaveError = null;
          _profileSaveMessage = null;
          _accountGenderDraft = null;
          _profileLoading = false;
          _profileSaving = false;
          _syncAccountName('');
        });
        _leaveReportsIfForbidden();
        return;
      }
      setState(() {
        final nameWasDirty = _isAccountNameDirty();
        final genderWasDirty = _isAccountGenderDirty();
        _profile = profile;
        _profileError = null;
        _profileLoading = false;
        if (!nameWasDirty) _syncAccountName(profile.name?.trim() ?? '');
        if (!genderWasDirty) {
          _accountGenderDraft = _normalizeGender(profile.gender);
        }
      });
      _leaveReportsIfForbidden();
    } on ApiException catch (error) {
      if (!mounted || requestSequence != _profileRequestSequence) return;
      setState(() {
        _profileError = error;
        _profileLoading = false;
      });
      _leaveReportsIfForbidden();
    } catch (_) {
      if (!mounted || requestSequence != _profileRequestSequence) return;
      setState(() {
        _profileError = const ApiException(
          kind: ApiErrorKind.unknown,
          safeMessage: 'Profil belum dapat dimuat. Coba lagi.',
        );
        _profileLoading = false;
      });
      _leaveReportsIfForbidden();
    }
  }

  void _startAccountEntrance() {
    _accountEntrancePlayed = true;
    if (MediaQuery.disableAnimationsOf(context)) {
      _accountEntranceController.value = 1;
      return;
    }
    _accountEntranceController.value = 0;
    unawaited(_accountEntranceController.forward());
  }

  void _handleAccountNameChanged() {
    if (!mounted || _syncingProfileDraft) return;
    setState(() {
      _profileSaveError = null;
      _profileSaveMessage = null;
    });
  }

  void _changeAccountGender(String? gender) {
    if (gender == _accountGenderDraft) return;
    setState(() {
      _accountGenderDraft = _normalizeGender(gender);
      _profileSaveError = null;
      _profileSaveMessage = null;
    });
  }

  void _syncAccountName(String value) {
    _syncingProfileDraft = true;
    _accountNameController.text = value;
    _syncingProfileDraft = false;
  }

  void _syncAccountDraft(MobileProfile profile) {
    _syncAccountName(profile.name?.trim() ?? '');
    _accountGenderDraft = _normalizeGender(profile.gender);
  }

  bool _isAccountDraftDirty() {
    return _isAccountNameDirty() || _isAccountGenderDirty();
  }

  bool _isAccountNameDirty() {
    final profile = _profile;
    if (profile == null) return false;
    final name = _accountNameController.text.trim();
    final baselineName = profile.name?.trim() ?? '';
    return name != baselineName;
  }

  bool _isAccountGenderDirty() {
    final profile = _profile;
    if (profile == null) return false;
    final baselineGender = _normalizeGender(profile.gender);
    return _accountGenderDraft != baselineGender;
  }

  bool _isAccountDraftValid() {
    final name = _accountNameController.text.trim();
    return name.isNotEmpty && name.length <= 150 && _accountGenderDraft != null;
  }

  Future<void> _saveProfile() async {
    if (_profileSaving || _profile == null) return;
    if (!(_accountFormKey.currentState?.validate() ?? false)) return;
    if (!_isAccountDraftValid() || !_isAccountDraftDirty()) return;

    final session = widget.controller.session;
    if (session == null) return;
    final userUuid = session.user.uuid;
    final schoolUuid = session.school.uuid;
    final name = _accountNameController.text.trim();
    final gender = _accountGenderDraft;
    final update = MobileProfileUpdate(
      name: _isAccountNameDirty() ? name : null,
      gender: _isAccountGenderDirty() ? gender : null,
    );
    final requestSequence = ++_profileRequestSequence;
    setState(() {
      _profileSaving = true;
      _profileLoading = false;
      _profileSaveError = null;
      _profileSaveMessage = null;
    });

    try {
      final profile = await widget.profile.updateProfile(update);
      if (!mounted || requestSequence != _profileRequestSequence) return;
      final currentSession = widget.controller.session;
      if (currentSession?.user.uuid != userUuid ||
          currentSession?.school.uuid != schoolUuid ||
          profile.uuid != userUuid ||
          profile.school.uuid.toLowerCase() != schoolUuid.toLowerCase()) {
        setState(() {
          _profile = null;
          _profileError = null;
          _profileSaveError = null;
          _profileSaveMessage = null;
          _accountGenderDraft = null;
          _profileLoading = false;
          _profileSaving = false;
          _syncAccountName('');
        });
        return;
      }

      setState(() {
        _profile = profile;
        _profileError = null;
        _profileSaveError = null;
        _profileSaveMessage = 'Perubahan berhasil disimpan.';
        _profileLoading = false;
        _profileSaving = false;
        _syncAccountDraft(profile);
      });
      _leaveReportsIfForbidden();
    } on ApiException catch (error) {
      if (!mounted || requestSequence != _profileRequestSequence) return;
      setState(() {
        _profileSaveError = error;
        _profileSaving = false;
      });
    } catch (_) {
      if (!mounted || requestSequence != _profileRequestSequence) return;
      setState(() {
        _profileSaveError = const ApiException(
          kind: ApiErrorKind.unknown,
          safeMessage: 'Perubahan belum dapat disimpan. Coba lagi.',
        );
        _profileSaving = false;
      });
    }
  }

  void _showUnavailable(String title, String message) {
    showDialog<void>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(
          title,
          style: TextStyle(
            color: AppTheme.brandText(dialogContext),
            fontWeight: FontWeight.w800,
          ),
        ),
        content: Text(
          message,
          style: const TextStyle(color: AppColors.muted, height: 1.5),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext),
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
        final instantPageSwitch = reduceMotion || _instantDestinationSwitch;
        final selectedView = _destination == _ShellDestination.employee
            ? _employeeView
            : _studentView;
        final scheme = Theme.of(context).colorScheme;
        final useDarkSystemIcons = scheme.primary.computeLuminance() > 0.5;

        return AnnotatedRegion<SystemUiOverlayStyle>(
          value: SystemUiOverlayStyle.light.copyWith(
            statusBarColor: Colors.transparent,
            statusBarIconBrightness: useDarkSystemIcons
                ? Brightness.dark
                : Brightness.light,
            statusBarBrightness: useDarkSystemIcons
                ? Brightness.light
                : Brightness.dark,
            systemNavigationBarColor: AppColors.white,
            systemNavigationBarDividerColor: Colors.transparent,
            systemNavigationBarIconBrightness: Brightness.dark,
          ),
          child: Scaffold(
            key: const Key('dashboard-screen'),
            backgroundColor: AppColors.background,
            bottomNavigationBar: _BottomNavigation(
              selected: _destination,
              canViewReports:
                  _profile?.canViewReports == true && widget.reports != null,
              onSelected: _selectDestination,
            ),
            body: LayoutBuilder(
              builder: (context, constraints) => Column(
                children: [
                  _DashboardHeader(
                    availableHeight: constraints.maxHeight,
                    destination: _destination,
                    selectedView: selectedView,
                    session: session,
                    tenant: widget.tenant,
                    now: _now,
                    profile: _profile,
                    profileLoading: _profileLoading,
                    profileError: _profileError,
                    employeeAttendance: _employeeAttendanceController,
                    studentAttendance: _studentAttendanceController,
                    onViewChanged: (view) {
                      if (_destination == _ShellDestination.student &&
                          _studentView == _AttendanceView.attendance &&
                          view == _AttendanceView.history) {
                        _studentAttendanceController?.stopScan();
                      }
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
                      duration: instantPageSwitch
                          ? Duration.zero
                          : const Duration(milliseconds: 220),
                      switchInCurve: Curves.easeOutCubic,
                      switchOutCurve: Curves.easeInCubic,
                      transitionBuilder: (child, animation) {
                        if (instantPageSwitch) return child;
                        final offset = Tween<Offset>(
                          begin: const Offset(0, 0.025),
                          end: Offset.zero,
                        ).animate(animation);
                        return FadeTransition(
                          opacity: animation,
                          child: SlideTransition(
                            position: offset,
                            child: child,
                          ),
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
                ],
              ),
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
      _ShellDestination.reports => 'reports',
      _ShellDestination.account => 'account',
    };

    final page = switch (_destination) {
      _ShellDestination.employee =>
        _employeeView == _AttendanceView.attendance
            ? EmployeeAttendancePage(
                key: ValueKey(
                  'employee-attendance-${_sessionContextKey(session)}',
                ),
                attendance: widget.attendance,
                controller: _employeeAttendanceController!,
                session: session,
              )
            : EmployeeHistoryPage(
                key: ValueKey(
                  'employee-history-${_sessionContextKey(session)}',
                ),
                attendance: widget.attendance,
                session: session,
              ),
      _ShellDestination.student =>
        _studentView == _AttendanceView.attendance
            ? StudentAttendancePage(
                key: ValueKey(
                  'student-attendance-${_sessionContextKey(session)}',
                ),
                attendance: widget.attendance,
                controller: _studentAttendanceController!,
              )
            : StudentHistoryPage(
                key: ValueKey('student-history-${_sessionContextKey(session)}'),
                attendance: widget.attendance,
                controller: _studentAttendanceController!,
              ),
      _ShellDestination.reports => ReportsPage(
        key: const ValueKey('reports'),
        controller: _reportsController!,
        repository: widget.reports!,
      ),
      _ShellDestination.account => _AccountPage(
        key: const ValueKey('account'),
        tenant: widget.tenant,
        profile: _profile,
        profileLoading: _profileLoading,
        profileError: _profileError,
        profileSaveError: _profileSaveError,
        profileSaveMessage: _profileSaveMessage,
        profileSaving: _profileSaving,
        formKey: _accountFormKey,
        nameController: _accountNameController,
        gender: _accountGenderDraft,
        canSave:
            !_profileSaving && _isAccountDraftValid() && _isAccountDraftDirty(),
        onGenderChanged: _changeAccountGender,
        onSaveProfile: _saveProfile,
        onRefreshProfile: _loadProfile,
        onLogout: _confirmLogout,
        onPasswordHelp: () => _showUnavailable(
          'Bantuan kata sandi',
          'Perubahan kata sandi belum tersedia di aplikasi mobile. '
              'Hubungi admin sekolah untuk bantuan perubahan kata sandi.',
        ),
      ),
    };

    final animatedPage = _destination == _ShellDestination.account
        ? FadeTransition(
            key: const Key('account-entrance-fade'),
            opacity: _accountEntranceController,
            child: page,
          )
        : page;
    return KeyedSubtree(
      key: ValueKey('dashboard-page-$pageKey'),
      child: animatedPage,
    );
  }
}

class _DashboardHeader extends StatelessWidget {
  const _DashboardHeader({
    required this.availableHeight,
    required this.destination,
    required this.selectedView,
    required this.session,
    required this.tenant,
    required this.now,
    required this.profile,
    required this.profileLoading,
    required this.profileError,
    required this.employeeAttendance,
    required this.studentAttendance,
    required this.onViewChanged,
  });

  final double availableHeight;
  final _ShellDestination destination;
  final _AttendanceView selectedView;
  final AuthSession session;
  final TenantContext tenant;
  final DateTime now;
  final MobileProfile? profile;
  final bool profileLoading;
  final ApiException? profileError;
  final EmployeeAttendanceController? employeeAttendance;
  final StudentAttendanceController? studentAttendance;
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
    final isReports = destination == _ShellDestination.reports;
    final maxHeaderHeight =
        availableHeight *
        (isAccount
            ? 0.48
            : isReports
            ? 0.68
            : 0.62);
    final scheme = Theme.of(context).colorScheme;

    return Container(
      key: const Key('dashboard-header'),
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: scheme.primary,
        borderRadius: const BorderRadius.only(
          bottomLeft: Radius.circular(36),
          bottomRight: Radius.circular(36),
        ),
      ),
      child: Stack(
        children: [
          Positioned.fill(
            child: ExcludeSemantics(
              child: IgnorePointer(
                child: CustomPaint(
                  painter: _DashboardHeaderPainter(
                    midColor: AppTheme.brandMid(context),
                    lightColor: AppTheme.brandLight(context),
                    accentColor: scheme.secondary,
                  ),
                ),
              ),
            ),
          ),
          ConstrainedBox(
            constraints: BoxConstraints(maxHeight: maxHeaderHeight),
            child: Padding(
              padding: EdgeInsets.fromLTRB(
                leftPadding,
                topPadding,
                rightPadding,
                0,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Flexible(
                    fit: FlexFit.loose,
                    child: SingleChildScrollView(
                      key: const Key('dashboard-header-scroll'),
                      primary: false,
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
                                  session: session,
                                  tenant: tenant,
                                  now: now,
                                  profile: profile,
                                  employeeAttendance: employeeAttendance,
                                  studentAttendance: studentAttendance,
                                ),
                        ),
                      ),
                    ),
                  ),
                  if (isAccount)
                    const SizedBox(height: 24)
                  else if (isReports)
                    const SizedBox(height: 18)
                  else
                    Padding(
                      padding: const EdgeInsets.fromLTRB(0, 16, 0, 20),
                      child: Center(
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 520),
                          child: _ShellTabs(
                            selected: selectedView,
                            onChanged: onViewChanged,
                          ),
                        ),
                      ),
                    ),
                ],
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
    required this.session,
    required this.tenant,
    required this.now,
    required this.profile,
    required this.employeeAttendance,
    required this.studentAttendance,
  });

  final _ShellDestination destination;
  final AuthSession session;
  final TenantContext tenant;
  final DateTime now;
  final MobileProfile? profile;
  final EmployeeAttendanceController? employeeAttendance;
  final StudentAttendanceController? studentAttendance;

  @override
  Widget build(BuildContext context) {
    final title = destination == _ShellDestination.employee
        ? 'Absensi Pegawai'
        : destination == _ShellDestination.student
        ? 'Absensi Siswa'
        : 'Laporan';
    final isEmployee = destination == _ShellDestination.employee;
    final isStudent = destination == _ShellDestination.student;
    final isReports = destination == _ShellDestination.reports;
    final profileName = profile?.name?.trim();
    final attendanceController = employeeAttendance;
    final scheme = Theme.of(context).colorScheme;

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Row(
          crossAxisAlignment: isReports
              ? CrossAxisAlignment.center
              : CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    _attendanceGreeting(now, profileName),
                    key: const Key('dashboard-attendance-greeting'),
                    style: TextStyle(
                      color: scheme.onPrimary.withValues(alpha: 0.8),
                      fontSize: 13,
                      height: 1.4,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    title,
                    key: const Key('dashboard-title'),
                    style: TextStyle(
                      color: scheme.onPrimary,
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
              padding: const EdgeInsets.all(2),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.92),
                shape: BoxShape.circle,
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.2),
                    blurRadius: 14,
                    offset: const Offset(0, 6),
                  ),
                ],
              ),
              child: MobileAvatar(
                key: const Key('dashboard-attendance-avatar'),
                name: profileName,
                photoUrl: profile?.photoUrl,
                size: isReports ? 48 : 52,
              ),
            ),
          ],
        ),
        if (isEmployee && attendanceController != null) ...[
          const SizedBox(height: 14),
          _AttendanceTodaySchedule(controller: attendanceController),
        ],
        if (isStudent && studentAttendance != null) ...[
          const SizedBox(height: 14),
          _StudentTodaySchedule(controller: studentAttendance!),
        ],
      ],
    );
  }
}

class _AttendanceTodaySchedule extends StatelessWidget {
  const _AttendanceTodaySchedule({required this.controller});

  final EmployeeAttendanceController controller;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final copy = _attendanceScheduleCopy(controller);
        return _ScheduleSurface(copy: copy, keyPrefix: 'dashboard-attendance');
      },
    );
  }
}

class _StudentTodaySchedule extends StatelessWidget {
  const _StudentTodaySchedule({required this.controller});

  final StudentAttendanceController controller;

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: controller,
    builder: (context, _) {
      final _AttendanceScheduleCopy copy;
      final options = controller.options;
      final schedule =
          controller.selectedSchedule ??
          (options?.schedules.isNotEmpty == true
              ? options!.schedules.first
              : null);
      final selectedClass = schedule?.className == null
          ? null
          : (label: schedule!.className!);
      if (controller.loading) {
        copy = const _AttendanceScheduleCopy('Memuat konteks absensi...');
      } else if (controller.error != null) {
        copy = const _AttendanceScheduleCopy(
          'Konteks absensi belum dapat dimuat',
        );
      } else if (options == null) {
        copy = const _AttendanceScheduleCopy('Konteks absensi belum tersedia');
      } else if (options.schedules.isEmpty) {
        copy = const _AttendanceScheduleCopy('Tidak ada jadwal hari ini');
      } else if (schedule == null) {
        copy = _AttendanceScheduleCopy(
          'Pilih konteks absensi',
          '${options.schedules.length} jadwal tersedia hari ini',
        );
      } else {
        final subject = schedule.subjectName?.trim();
        final room = schedule.roomName?.trim();
        copy = _AttendanceScheduleCopy(
          subject == null || subject.isEmpty
              ? 'Jadwal absensi hari ini'
              : 'Jadwal hari ini • $subject',
          [
            if (selectedClass != null) selectedClass.label,
            '${_formatScheduleTime(schedule.startTime)}–${_formatScheduleTime(schedule.endTime)}',
            if (room != null && room.isNotEmpty) room,
          ].join(' • '),
        );
      }
      return _ScheduleSurface(copy: copy, keyPrefix: 'dashboard-student');
    },
  );
}

class _ScheduleSurface extends StatelessWidget {
  const _ScheduleSurface({required this.copy, required this.keyPrefix});

  final _AttendanceScheduleCopy copy;
  final String keyPrefix;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      key: Key('$keyPrefix-schedule'),
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 11),
      decoration: BoxDecoration(
        color: scheme.onPrimary.withValues(alpha: 0.09),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: scheme.onPrimary.withValues(alpha: 0.13)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            copy.title,
            key: Key('$keyPrefix-schedule-title'),
            style: TextStyle(
              color: scheme.onPrimary,
              fontSize: 12.5,
              fontWeight: FontWeight.w600,
              height: 1.45,
            ),
          ),
          if (copy.detail != null) ...[
            const SizedBox(height: 2),
            Text(
              copy.detail!,
              key: Key('$keyPrefix-schedule-detail'),
              style: TextStyle(
                color: scheme.onPrimary.withValues(alpha: 0.74),
                fontSize: 11.5,
                height: 1.5,
              ),
            ),
          ],
        ],
      ),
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
    final scheme = Theme.of(context).colorScheme;

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 88,
          height: 88,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: AppColors.background,
            shape: BoxShape.circle,
            border: Border.all(color: scheme.secondary, width: 3),
            boxShadow: [
              BoxShadow(
                color: scheme.secondary.withValues(alpha: 0.25),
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
          style: TextStyle(
            color: scheme.onPrimary,
            fontSize: 20,
            fontWeight: FontWeight.w700,
            height: 1.4,
          ),
        ),
        const SizedBox(height: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
          decoration: BoxDecoration(
            color: scheme.secondary.withValues(alpha: 0.16),
            borderRadius: BorderRadius.circular(999),
            border: Border.all(color: scheme.secondary.withValues(alpha: 0.35)),
          ),
          child: Text(
            statusLabel,
            style: TextStyle(
              color: scheme.onPrimary,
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
    final scheme = Theme.of(context).colorScheme;
    return Semantics(
      container: true,
      label: 'Pilihan tampilan',
      child: Container(
        padding: const EdgeInsets.all(4),
        decoration: BoxDecoration(
          color: scheme.onPrimary.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: scheme.onPrimary.withValues(alpha: 0.14)),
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
    final scheme = Theme.of(context).colorScheme;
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
                color: selected ? AppColors.background : Colors.transparent,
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
                      ? AppTheme.brandText(context)
                      : scheme.onPrimary.withValues(alpha: 0.88),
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
  const _DashboardHeaderPainter({
    required this.midColor,
    required this.lightColor,
    required this.accentColor,
  });

  final Color midColor;
  final Color lightColor;
  final Color accentColor;

  @override
  void paint(Canvas canvas, Size size) {
    final dotPaint = Paint()..color = lightColor.withValues(alpha: 0.34);
    for (var y = 10.0; y < 145; y += 16) {
      for (var x = 10.0; x < 220; x += 16) {
        if (x + y < size.width * 0.58) {
          canvas.drawCircle(Offset(x, y), 1.6, dotPaint);
        }
      }
    }
    final outline = Paint()
      ..color = lightColor.withValues(alpha: 0.42)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5;
    canvas.drawCircle(Offset(size.width + 64, -82), 150, outline);
    canvas.drawCircle(Offset(size.width + 62, -24), 96, outline);
    canvas.drawCircle(
      Offset(-52, size.height + 10),
      118,
      Paint()..color = accentColor.withValues(alpha: 0.16),
    );
  }

  @override
  bool shouldRepaint(covariant _DashboardHeaderPainter oldDelegate) =>
      oldDelegate.midColor != midColor ||
      oldDelegate.lightColor != lightColor ||
      oldDelegate.accentColor != accentColor;
}

class _BottomNavigation extends StatelessWidget {
  const _BottomNavigation({
    required this.selected,
    required this.canViewReports,
    required this.onSelected,
  });

  static const _inactiveItemWidth = 48.0;

  final _ShellDestination selected;
  final bool canViewReports;
  final ValueChanged<_ShellDestination> onSelected;

  @override
  Widget build(BuildContext context) {
    return Container(
      key: const Key('dashboard-bottom-navigation'),
      decoration: BoxDecoration(
        color: AppColors.white,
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
            heightFactor: 1,
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 560),
              child: LayoutBuilder(
                builder: (context, constraints) {
                  final itemCount = canViewReports ? 4 : 3;
                  final activeItemWidth =
                      constraints.maxWidth -
                      (_inactiveItemWidth * (itemCount - 1));
                  return KeyedSubtree(
                    key: ValueKey(
                      'dashboard-bottom-navigation-item-count-$itemCount',
                    ),
                    child: Row(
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
                        if (canViewReports)
                          _BottomNavigationItem(
                            key: const Key('dashboard-nav-reports'),
                            width: selected == _ShellDestination.reports
                                ? activeItemWidth
                                : _inactiveItemWidth,
                            icon: Icons.assessment_outlined,
                            label: 'Laporan',
                            selected: selected == _ShellDestination.reports,
                            onTap: () => onSelected(_ShellDestination.reports),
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
                    ),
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
    final scheme = Theme.of(context).colorScheme;
    final labelContent = selected
        ? Padding(
            padding: const EdgeInsets.only(left: 8),
            child: Text(
              label,
              style: TextStyle(
                color: AppTheme.brandText(context),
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
                    ? scheme.primary.withValues(alpha: 0.10)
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
                    color: selected
                        ? AppTheme.brandText(context)
                        : AppColors.muted,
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
    required this.profileSaveError,
    required this.profileSaveMessage,
    required this.profileSaving,
    required this.formKey,
    required this.nameController,
    required this.gender,
    required this.canSave,
    required this.onGenderChanged,
    required this.onSaveProfile,
    required this.onRefreshProfile,
    required this.onLogout,
    required this.onPasswordHelp,
  });

  final TenantContext tenant;
  final MobileProfile? profile;
  final bool profileLoading;
  final ApiException? profileError;
  final ApiException? profileSaveError;
  final String? profileSaveMessage;
  final bool profileSaving;
  final GlobalKey<FormState> formKey;
  final TextEditingController nameController;
  final String? gender;
  final bool canSave;
  final ValueChanged<String?> onGenderChanged;
  final Future<void> Function() onSaveProfile;
  final Future<void> Function() onRefreshProfile;
  final VoidCallback onLogout;
  final VoidCallback onPasswordHelp;

  @override
  Widget build(BuildContext context) {
    final profileData = profile;
    final positionName = profileData?.position?.name?.trim();
    final schoolName = profileData?.school.name?.trim();
    final refreshDisabled = profileLoading || profileSaving;
    final scheme = Theme.of(context).colorScheme;
    final brandText = AppTheme.brandText(context);
    final actionColor = AppTheme.actionFor(
      context,
      preferred: scheme.secondary,
    );
    final actionForeground = AppTheme.onActionFor(
      context,
      preferred: scheme.secondary,
    );

    return _ScrollPage(
      pageKey: const Key('dashboard-account-page'),
      children: [
        if (profileData == null && profileLoading)
          _SurfaceCard(
            child: Row(
              key: const Key('account-profile-loading'),
              children: [
                SizedBox(
                  width: 24,
                  height: 24,
                  child: CircularProgressIndicator(
                    strokeWidth: 2.5,
                    color: brandText,
                  ),
                ),
                const SizedBox(width: 14),
                const Expanded(
                  child: Text(
                    'Memuat profil terbaru dari database...',
                    style: TextStyle(color: AppColors.muted, height: 1.45),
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
                  color: AppColors.danger,
                  size: 30,
                ),
                const SizedBox(height: 10),
                Text(
                  'Profil belum dapat dimuat',
                  style: TextStyle(
                    color: brandText,
                    fontSize: 16,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 5),
                Text(
                  profileError?.safeMessage ??
                      'Profil belum dapat dimuat. Coba lagi.',
                  style: const TextStyle(color: AppColors.muted, height: 1.45),
                ),
                const SizedBox(height: 14),
                FilledButton.icon(
                  key: const Key('account-profile-retry'),
                  onPressed: profileLoading ? null : onRefreshProfile,
                  style: FilledButton.styleFrom(
                    backgroundColor: actionColor,
                    foregroundColor: actionForeground,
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
                color: AppColors.warningSurface,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppColors.warningBorder),
              ),
              child: Row(
                children: [
                  const Icon(
                    Icons.warning_amber_rounded,
                    color: AppColors.warning,
                  ),
                  const SizedBox(width: 10),
                  const Expanded(
                    child: Text(
                      'Pembaruan profil gagal. Data terakhir tetap ditampilkan.',
                      style: TextStyle(
                        color: AppColors.warning,
                        fontSize: 12.5,
                        height: 1.4,
                      ),
                    ),
                  ),
                  IconButton(
                    tooltip: 'Coba perbarui profil',
                    onPressed: profileLoading ? null : onRefreshProfile,
                    icon: const Icon(Icons.refresh_rounded),
                    color: brandText,
                  ),
                ],
              ),
            ),
          Form(
            key: formKey,
            child: _SurfaceCard(
              padding: const EdgeInsets.fromLTRB(18, 16, 18, 18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _AccountCardHeading(
                    icon: Icons.person_outline_rounded,
                    title: 'Informasi pribadi',
                    subtitle:
                        'Nama dan jenis kelamin dapat diperbarui sendiri.',
                    trailing: IconButton(
                      key: const Key('account-profile-refresh'),
                      tooltip: 'Muat ulang profil',
                      onPressed: refreshDisabled ? null : onRefreshProfile,
                      color: brandText,
                      icon: profileLoading
                          ? SizedBox(
                              width: 19,
                              height: 19,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: brandText,
                              ),
                            )
                          : const Icon(Icons.refresh_rounded),
                    ),
                  ),
                  const SizedBox(height: 16),
                  const _AccountInputLabel('Nama lengkap'),
                  const SizedBox(height: 6),
                  TextFormField(
                    key: const Key('account-profile-name-input'),
                    controller: nameController,
                    enabled: !profileSaving,
                    autovalidateMode: AutovalidateMode.always,
                    textCapitalization: TextCapitalization.words,
                    textInputAction: TextInputAction.next,
                    autofillHints: const [AutofillHints.name],
                    inputFormatters: [LengthLimitingTextInputFormatter(150)],
                    style: const TextStyle(
                      color: AppColors.text,
                      fontSize: 15,
                      fontWeight: FontWeight.w500,
                    ),
                    decoration: _accountInputDecoration(
                      context,
                      hintText: 'Masukkan nama lengkap',
                      prefixIcon: Icons.badge_outlined,
                    ),
                    validator: (value) {
                      final name = value?.trim() ?? '';
                      if (name.isEmpty) return 'Nama lengkap wajib diisi.';
                      if (name.length > 150) {
                        return 'Nama lengkap maksimal 150 karakter.';
                      }
                      return null;
                    },
                    onTapOutside: (_) => FocusScope.of(context).unfocus(),
                  ),
                  const SizedBox(height: 14),
                  const _AccountInputLabel('Jenis kelamin'),
                  const SizedBox(height: 6),
                  KeyedSubtree(
                    key: const Key('account-gender-input'),
                    child: DropdownButtonFormField<String>(
                      key: ValueKey('account-gender-${gender ?? 'empty'}'),
                      initialValue: gender,
                      isExpanded: true,
                      autovalidateMode: AutovalidateMode.always,
                      hint: const Text('Pilih jenis kelamin'),
                      items: const [
                        DropdownMenuItem(
                          value: 'laki_laki',
                          child: Text('Laki-laki'),
                        ),
                        DropdownMenuItem(
                          value: 'perempuan',
                          child: Text('Perempuan'),
                        ),
                      ],
                      onChanged: profileSaving ? null : onGenderChanged,
                      style: const TextStyle(
                        color: AppColors.text,
                        fontSize: 15,
                        fontWeight: FontWeight.w500,
                      ),
                      decoration: _accountInputDecoration(
                        context,
                        hintText: 'Pilih jenis kelamin',
                        prefixIcon: Icons.wc_outlined,
                      ).copyWith(errorMaxLines: 2),
                      validator: (value) =>
                          value == null ? 'Jenis kelamin wajib dipilih.' : null,
                    ),
                  ),
                  const SizedBox(height: 14),
                  const _AccountInfoNote(
                    icon: Icons.info_outline_rounded,
                    text:
                        'Pembaruan email dan nomor HP belum tersedia di '
                        'aplikasi mobile.',
                  ),
                  if (profileSaveError != null) ...[
                    const SizedBox(height: 14),
                    _AccountSaveError(error: profileSaveError!),
                  ],
                  if (profileSaveMessage != null) ...[
                    const SizedBox(height: 14),
                    _AccountSaveSuccess(message: profileSaveMessage!),
                  ],
                  const SizedBox(height: 16),
                  FilledButton.icon(
                    key: const Key('account-save-profile'),
                    onPressed: canSave
                        ? () => unawaited(onSaveProfile())
                        : null,
                    style: FilledButton.styleFrom(
                      backgroundColor: actionColor,
                      foregroundColor: actionForeground,
                      disabledBackgroundColor: AppColors.disabledSurface,
                      disabledForegroundColor: AppColors.disabledText,
                      minimumSize: const Size.fromHeight(50),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                    icon: profileSaving
                        ? SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: actionForeground,
                            ),
                          )
                        : const Icon(Icons.save_outlined),
                    label: Text(
                      profileSaving
                          ? 'Menyimpan perubahan...'
                          : 'Simpan perubahan',
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),
          _SurfaceCard(
            padding: const EdgeInsets.fromLTRB(18, 16, 18, 8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const _AccountCardHeading(
                  icon: Icons.badge_outlined,
                  title: 'Informasi kepegawaian',
                  subtitle:
                      'Data berikut dikelola administrator sekolah dan hanya '
                      'dapat dibaca.',
                ),
                const SizedBox(height: 8),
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
                  label: 'Status aktif',
                  value: _profileValue(profileData.activeStatus),
                  valueKey: const Key('account-active-status'),
                ),
                _AccountField(
                  label: 'Sekolah',
                  value: _profileValue(schoolName),
                  showDivider: false,
                  valueKey: const Key('account-school'),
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
                  icon: Icons.lock_outline_rounded,
                  label: 'Bantuan kata sandi',
                  detail:
                      'Perubahan belum tersedia di aplikasi mobile; '
                      'hubungi admin sekolah',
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
              color: AppColors.dangerSurface,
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
                      color: AppColors.dangerBorder,
                      width: 1.5,
                    ),
                    borderRadius: BorderRadius.circular(18),
                  ),
                  child: const Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        Icons.logout_rounded,
                        color: AppColors.danger,
                        size: 19,
                      ),
                      SizedBox(width: 8),
                      Flexible(
                        child: Text(
                          'Keluar dari akun',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            color: AppColors.danger,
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
          style: const TextStyle(
            color: AppColors.muted,
            fontSize: 11,
            height: 1.4,
          ),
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
      keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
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
        color: AppColors.white,
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: Theme.of(context).colorScheme.primary
                .withValues(alpha: 0.12),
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

class _AccountCardHeading extends StatelessWidget {
  const _AccountCardHeading({
    required this.icon,
    required this.title,
    required this.subtitle,
    this.trailing,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 42,
          height: 42,
          decoration: BoxDecoration(
            color: AppTheme.brandSurface(context),
            borderRadius: BorderRadius.circular(14),
          ),
          child: Icon(icon, color: AppTheme.brandText(context), size: 21),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: TextStyle(
                  color: AppTheme.brandText(context),
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                  height: 1.35,
                ),
              ),
              const SizedBox(height: 3),
              Text(
                subtitle,
                style: const TextStyle(
                  color: AppColors.muted,
                  fontSize: 12,
                  height: 1.45,
                ),
              ),
            ],
          ),
        ),
        if (trailing != null) ...[const SizedBox(width: 6), trailing!],
      ],
    );
  }
}

class _AccountInputLabel extends StatelessWidget {
  const _AccountInputLabel(this.label);

  final String label;

  @override
  Widget build(BuildContext context) {
    return Text(
      label,
      style: TextStyle(
        color: AppTheme.brandText(context),
        fontSize: 12.5,
        fontWeight: FontWeight.w700,
      ),
    );
  }
}

class _AccountInfoNote extends StatelessWidget {
  const _AccountInfoNote({required this.icon, required this.text});

  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppTheme.brandSurface(context),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: AppTheme.brandText(context), size: 18),
          const SizedBox(width: 9),
          Expanded(
            child: Text(
              text,
              style: const TextStyle(
                color: AppColors.muted,
                fontSize: 12,
                height: 1.45,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _AccountSaveError extends StatelessWidget {
  const _AccountSaveError({required this.error});

  final ApiException error;

  @override
  Widget build(BuildContext context) {
    return Container(
      key: const Key('account-profile-save-error'),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.dangerSurface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.dangerBorder),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(
            Icons.error_outline_rounded,
            color: AppColors.danger,
            size: 19,
          ),
          const SizedBox(width: 9),
          Expanded(
            child: Text(
              '${error.safeMessage} Isian Anda tetap tersimpan.',
              style: const TextStyle(
                color: AppColors.danger,
                fontSize: 12.5,
                height: 1.45,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _AccountSaveSuccess extends StatelessWidget {
  const _AccountSaveSuccess({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      key: const Key('account-profile-save-success'),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.successSurface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.successBorder),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.check_circle_outline_rounded,
            color: AppColors.success,
            size: 19,
          ),
          const SizedBox(width: 9),
          Expanded(
            child: Text(
              message,
              style: const TextStyle(
                color: AppColors.success,
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                height: 1.45,
              ),
            ),
          ),
        ],
      ),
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
            ? const Border(bottom: BorderSide(color: AppColors.border))
            : null,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: const TextStyle(color: AppColors.muted, fontSize: 11.5),
          ),
          const SizedBox(height: 2),
          Text(
            value,
            key: valueKey,
            style: TextStyle(
              color: AppTheme.brandText(context),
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
                    color: AppTheme.brandSurface(context),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(
                    icon,
                    color: AppTheme.brandText(context),
                    size: 19,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        label,
                        style: TextStyle(
                          color: AppTheme.brandText(context),
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      Text(
                        detail,
                        style: const TextStyle(
                          color: AppColors.muted,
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
                    color: AppColors.muted,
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

class _AttendanceScheduleCopy {
  const _AttendanceScheduleCopy(this.title, [this.detail]);

  final String title;
  final String? detail;
}

_AttendanceScheduleCopy _attendanceScheduleCopy(
  EmployeeAttendanceController controller,
) {
  final today = controller.today;
  if (today == null) {
    if (controller.loading) {
      return const _AttendanceScheduleCopy('Memuat jadwal hari ini...');
    }
    if (controller.error != null) {
      return const _AttendanceScheduleCopy('Jadwal belum dapat dimuat');
    }
    return const _AttendanceScheduleCopy('Belum ada jadwal hari ini');
  }

  final holiday = today.holiday;
  if (holiday != null) {
    final description = holiday.description?.trim();
    return _AttendanceScheduleCopy(
      'Hari libur',
      description == null || description.isEmpty ? null : description,
    );
  }

  final schedule = today.workSchedule;
  if (schedule == null) {
    return const _AttendanceScheduleCopy('Belum ada jadwal hari ini');
  }

  final scheduledStart = _formatScheduleTime(schedule.scheduledStartTime);
  final checkIn = _scheduleRange(
    schedule.startCheckIn,
    schedule.endCheckIn,
    label: 'Absen masuk',
  );
  final checkOut = _scheduleRange(
    schedule.startCheckOut,
    schedule.endCheckOut,
    label: 'Pulang',
  );
  final details = [checkIn, checkOut].whereType<String>().toList();

  if (scheduledStart == null && details.isEmpty) {
    return const _AttendanceScheduleCopy('Jam kerja belum lengkap');
  }

  return _AttendanceScheduleCopy(
    scheduledStart == null
        ? 'Jadwal hari ini'
        : 'Jadwal hari ini • Mulai kerja $scheduledStart',
    details.isEmpty ? null : details.join(' • '),
  );
}

String? _scheduleRange(
  String? rawStart,
  String? rawEnd, {
  required String label,
}) {
  final start = _formatScheduleTime(rawStart);
  final end = _formatScheduleTime(rawEnd);
  if (start != null && end != null) return '$label $start–$end';
  if (start != null) return '$label mulai $start';
  if (end != null) return '$label sampai $end';
  return null;
}

String? _formatScheduleTime(String? value) {
  final raw = value?.trim();
  if (raw == null || raw.isEmpty) return null;
  final parts = raw.split(':');
  final hour = parts.length >= 2 ? int.tryParse(parts[0]) : null;
  final minute = parts.length >= 2 ? int.tryParse(parts[1]) : null;
  if (hour == null ||
      minute == null ||
      hour < 0 ||
      hour > 23 ||
      minute < 0 ||
      minute > 59) {
    return raw;
  }
  return '${hour.toString().padLeft(2, '0')}.'
      '${minute.toString().padLeft(2, '0')}';
}

String _attendanceGreeting(DateTime now, String? name) {
  final normalizedName = (name ?? '')
      .trim()
      .split(RegExp(r'\s+'))
      .where((part) => part.isNotEmpty)
      .firstOrNull;
  final greeting = _greeting(now);
  return normalizedName == null ? greeting : '$greeting, $normalizedName';
}

String _greeting(DateTime now) {
  if (now.hour < 11) return 'Selamat pagi';
  if (now.hour < 15) return 'Selamat siang';
  if (now.hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

String _sessionContextKey(AuthSession session) =>
    '${session.user.uuid.toLowerCase()}|'
    '${session.school.uuid.toLowerCase()}';

String _profileValue(String? value) {
  final normalized = value?.trim();
  return normalized == null || normalized.isEmpty ? 'Belum diisi' : normalized;
}

String? _normalizeGender(String? value) {
  return value == 'laki_laki' || value == 'perempuan' ? value : null;
}

InputDecoration _accountInputDecoration(
  BuildContext context, {
  required String hintText,
  required IconData prefixIcon,
}) {
  OutlineInputBorder border(Color color) => OutlineInputBorder(
    borderRadius: BorderRadius.circular(16),
    borderSide: BorderSide(color: color),
  );

  return InputDecoration(
    hintText: hintText,
    hintStyle: const TextStyle(color: AppColors.muted, fontSize: 14),
    prefixIcon: Icon(prefixIcon, color: AppTheme.brandText(context), size: 20),
    filled: true,
    fillColor: AppColors.white,
    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 15),
    border: border(AppTheme.brandControl(context)),
    enabledBorder: border(AppTheme.brandControl(context)),
    focusedBorder: border(AppTheme.brandControl(context)),
    disabledBorder: border(AppColors.disabledSurface),
    errorBorder: border(AppColors.danger),
    focusedErrorBorder: border(AppColors.danger),
    errorStyle: const TextStyle(color: AppColors.danger, fontSize: 11.5),
  );
}
