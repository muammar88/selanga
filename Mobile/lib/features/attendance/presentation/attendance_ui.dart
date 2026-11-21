import 'package:flutter/material.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/session/auth_session.dart';

abstract final class AttendanceColors {
  static const green = Color(0xFF173F36);
  static const gold = Color(0xFFE9B824);
  static const canvas = Color(0xFFF7F4ED);
  static const card = Colors.white;
  static const input = Color(0xFFFAF8F3);
  static const border = Color(0xFFE6E0D2);
  static const iconSurface = Color(0xFFE8EFEC);
  static const muted = Color(0xFF5B6B66);
  static const danger = Color(0xFF9B2C1F);
}

class AttendancePageScroll extends StatelessWidget {
  const AttendancePageScroll({
    super.key,
    required this.pageKey,
    required this.children,
  });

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

class AttendanceSurfaceCard extends StatelessWidget {
  const AttendanceSurfaceCard({
    super.key,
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
        color: AttendanceColors.card,
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: AttendanceColors.green.withValues(alpha: 0.12),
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

class AttendanceLoadingCard extends StatelessWidget {
  const AttendanceLoadingCard({
    super.key,
    this.message = 'Memuat data dari server...',
  });

  final String message;

  @override
  Widget build(BuildContext context) {
    return AttendanceSurfaceCard(
      child: Column(
        children: [
          const SizedBox(
            width: 30,
            height: 30,
            child: CircularProgressIndicator(
              strokeWidth: 3,
              color: AttendanceColors.green,
            ),
          ),
          const SizedBox(height: 14),
          Text(
            message,
            textAlign: TextAlign.center,
            style: const TextStyle(
              color: AttendanceColors.muted,
              fontSize: 13,
              height: 1.45,
            ),
          ),
        ],
      ),
    );
  }
}

class AttendanceErrorCard extends StatelessWidget {
  const AttendanceErrorCard({
    super.key,
    required this.error,
    required this.onRetry,
  });

  final ApiException error;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final title = error.kind == ApiErrorKind.forbidden
        ? 'Akses tidak tersedia'
        : error.kind == ApiErrorKind.offline ||
              error.kind == ApiErrorKind.timeout
        ? 'Koneksi bermasalah'
        : 'Data belum dapat dimuat';
    return AttendanceSurfaceCard(
      child: Column(
        children: [
          const Icon(
            Icons.cloud_off_outlined,
            color: AttendanceColors.danger,
            size: 34,
          ),
          const SizedBox(height: 12),
          Text(
            title,
            textAlign: TextAlign.center,
            style: const TextStyle(
              color: AttendanceColors.green,
              fontSize: 16,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 7),
          Text(
            error.safeMessage,
            textAlign: TextAlign.center,
            style: const TextStyle(
              color: AttendanceColors.muted,
              fontSize: 13,
              height: 1.5,
            ),
          ),
          const SizedBox(height: 14),
          OutlinedButton.icon(
            key: const Key('attendance-retry'),
            onPressed: onRetry,
            icon: const Icon(Icons.refresh_rounded),
            label: const Text('Coba lagi'),
          ),
        ],
      ),
    );
  }
}

class AttendanceEmptyCard extends StatelessWidget {
  const AttendanceEmptyCard({
    super.key,
    required this.icon,
    required this.title,
    required this.message,
  });

  final IconData icon;
  final String title;
  final String message;

  @override
  Widget build(BuildContext context) {
    return AttendanceSurfaceCard(
      child: Column(
        children: [
          Container(
            width: 58,
            height: 58,
            decoration: const BoxDecoration(
              color: AttendanceColors.iconSurface,
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: AttendanceColors.green, size: 28),
          ),
          const SizedBox(height: 14),
          Text(
            title,
            textAlign: TextAlign.center,
            style: const TextStyle(
              color: AttendanceColors.green,
              fontSize: 16,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 7),
          Text(
            message,
            textAlign: TextAlign.center,
            style: const TextStyle(
              color: AttendanceColors.muted,
              fontSize: 13,
              height: 1.5,
            ),
          ),
        ],
      ),
    );
  }
}

class AttendanceInlineNotice extends StatelessWidget {
  const AttendanceInlineNotice({
    super.key,
    required this.icon,
    required this.message,
  });

  final IconData icon;
  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AttendanceColors.input,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AttendanceColors.border),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: AttendanceColors.muted, size: 18),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              message,
              style: const TextStyle(
                color: AttendanceColors.muted,
                fontSize: 12.5,
                height: 1.5,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class AttendancePrimaryButton extends StatelessWidget {
  const AttendancePrimaryButton({
    super.key,
    required this.icon,
    required this.label,
    required this.onPressed,
    this.busy = false,
  });

  final IconData icon;
  final String label;
  final VoidCallback? onPressed;
  final bool busy;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      enabled: onPressed != null && !busy,
      label: label,
      child: ExcludeSemantics(
        child: FilledButton(
          onPressed: onPressed,
          style: FilledButton.styleFrom(
            minimumSize: const Size.fromHeight(56),
            backgroundColor: AttendanceColors.green,
            disabledBackgroundColor: const Color(0xFFE4E1D8),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(18),
            ),
          ),
          child: busy
              ? const SizedBox(
                  width: 22,
                  height: 22,
                  child: CircularProgressIndicator(
                    strokeWidth: 2.5,
                    color: Colors.white,
                  ),
                )
              : Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(icon, size: 19),
                    const SizedBox(width: 8),
                    Flexible(
                      child: Text(
                        label,
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
        ),
      ),
    );
  }
}

class AttendanceFilterField<T> extends StatelessWidget {
  const AttendanceFilterField({
    super.key,
    required this.label,
    required this.value,
    required this.items,
    required this.onChanged,
    this.enabled = true,
  });

  final String label;
  final T? value;
  final List<DropdownMenuItem<T>> items;
  final ValueChanged<T?>? onChanged;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    return DropdownButtonFormField<T>(
      initialValue: value,
      isExpanded: true,
      items: items,
      onChanged: enabled ? onChanged : null,
      decoration: InputDecoration(
        labelText: label,
        filled: true,
        fillColor: AttendanceColors.input,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 12,
          vertical: 10,
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: AttendanceColors.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: AttendanceColors.border),
        ),
      ),
    );
  }
}

class AttendanceStaticFilter extends StatelessWidget {
  const AttendanceStaticFilter({
    super.key,
    required this.label,
    required this.value,
    required this.icon,
  });

  final String label;
  final String value;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: const BoxConstraints(minHeight: 56),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: AttendanceColors.input,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AttendanceColors.border, width: 1.5),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: const TextStyle(
                    color: AttendanceColors.muted,
                    fontSize: 11,
                  ),
                ),
                Text(
                  value,
                  style: const TextStyle(
                    color: AttendanceColors.green,
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
          Icon(icon, color: AttendanceColors.muted, size: 18),
        ],
      ),
    );
  }
}

class AttendanceMonthNavigator extends StatelessWidget {
  const AttendanceMonthNavigator({
    super.key,
    required this.month,
    required this.subtitle,
    required this.onPrevious,
    required this.onNext,
  });

  final String month;
  final String subtitle;
  final VoidCallback onPrevious;
  final VoidCallback onNext;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        IconButton(
          key: const Key('attendance-month-previous'),
          tooltip: 'Bulan sebelumnya',
          onPressed: onPrevious,
          icon: const Icon(Icons.chevron_left_rounded),
        ),
        Expanded(
          child: Column(
            children: [
              Text(
                month,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  color: AttendanceColors.green,
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                ),
              ),
              Text(
                subtitle,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  color: AttendanceColors.muted,
                  fontSize: 11.5,
                ),
              ),
            ],
          ),
        ),
        IconButton(
          key: const Key('attendance-month-next'),
          tooltip: 'Bulan berikutnya',
          onPressed: onNext,
          icon: const Icon(Icons.chevron_right_rounded),
        ),
      ],
    );
  }
}

class AttendanceMetricCard extends StatelessWidget {
  const AttendanceMetricCard({
    super.key,
    required this.label,
    required this.value,
    required this.icon,
  });

  final String label;
  final String value;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return AttendanceSurfaceCard(
      padding: const EdgeInsets.all(14),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: AttendanceColors.iconSurface,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, color: AttendanceColors.green, size: 19),
          ),
          const SizedBox(width: 10),
          Flexible(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: const TextStyle(
                    color: AttendanceColors.muted,
                    fontSize: 11.5,
                  ),
                ),
                Text(
                  value,
                  style: const TextStyle(
                    color: AttendanceColors.green,
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class AttendanceIdentityStrip extends StatelessWidget {
  const AttendanceIdentityStrip({super.key, required this.session});

  final AuthSession session;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AttendanceColors.input,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AttendanceColors.border),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.verified_user_outlined,
            color: AttendanceColors.green,
            size: 20,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              '${session.school.name} • ${session.user.name}',
              style: const TextStyle(
                color: AttendanceColors.muted,
                fontSize: 12,
                height: 1.4,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

String formatAttendanceApiDate(String value) {
  final parsed = DateTime.tryParse(value);
  if (parsed == null) return value;
  return '${parsed.day} ${_months[parsed.month - 1]} ${parsed.year}';
}

String formatAttendanceMonth(String value) {
  final parsed = DateTime.tryParse('$value-01');
  if (parsed == null) return value;
  return '${_months[parsed.month - 1]} ${parsed.year}';
}

String shiftAttendanceMonth(String value, int delta) {
  final parsed = DateTime.tryParse('$value-01');
  if (parsed == null) {
    final now = DateTime.now();
    return '${now.year}-${now.month.toString().padLeft(2, '0')}';
  }
  final shifted = DateTime.utc(parsed.year, parsed.month + delta);
  return '${shifted.year}-${shifted.month.toString().padLeft(2, '0')}';
}

const _months = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];
