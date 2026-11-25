import 'package:flutter/material.dart';

class MobileAvatar extends StatefulWidget {
  const MobileAvatar({
    super.key,
    required this.name,
    required this.photoUrl,
    this.size = 48,
    this.decorative = false,
  });

  final String? name;
  final String? photoUrl;
  final double size;
  final bool decorative;

  @override
  State<MobileAvatar> createState() => _MobileAvatarState();
}

class _MobileAvatarState extends State<MobileAvatar> {
  bool _failed = false;

  @override
  void didUpdateWidget(covariant MobileAvatar oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.photoUrl != widget.photoUrl) {
      _failed = false;
    }
  }

  @override
  Widget build(BuildContext context) {
    final photoUrl = widget.photoUrl?.trim();
    final initials = _initials(widget.name);
    final backgroundColor = Theme.of(context).colorScheme.primary;
    final foregroundColor = Theme.of(context).colorScheme.onPrimary;
    final fallback = initials.isNotEmpty
        ? Text(
            initials,
            style: TextStyle(
              color: foregroundColor,
              fontSize: widget.size * 0.32,
              fontWeight: FontWeight.w800,
              height: 1,
            ),
          )
        : Icon(
            Icons.person_rounded,
            color: foregroundColor,
            size: widget.size * 0.52,
          );

    return Semantics(
      image: !widget.decorative,
      label: widget.decorative
          ? null
          : widget.name?.trim().isNotEmpty == true
          ? 'Foto ${widget.name!.trim()}'
          : 'Avatar pegawai',
      child: ExcludeSemantics(
        child: ClipOval(
          child: SizedBox.square(
            dimension: widget.size,
            child: ColoredBox(
              color: backgroundColor,
              child: photoUrl == null || photoUrl.isEmpty || _failed
                  ? Center(child: fallback)
                  : Image.network(
                      photoUrl,
                      key: ValueKey(photoUrl),
                      fit: BoxFit.cover,
                      width: widget.size,
                      height: widget.size,
                      errorBuilder: (_, _, _) {
                        WidgetsBinding.instance.addPostFrameCallback((_) {
                          if (mounted && !_failed) {
                            setState(() => _failed = true);
                          }
                        });
                        return Center(child: fallback);
                      },
                    ),
            ),
          ),
        ),
      ),
    );
  }

  static String _initials(String? name) {
    final parts = (name ?? '')
        .trim()
        .split(RegExp(r'\s+'))
        .where((part) => part.isNotEmpty)
        .take(2)
        .toList(growable: false);
    return parts.map((part) => part[0].toUpperCase()).join();
  }
}
