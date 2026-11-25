import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

import '../../../core/theme/app_colors.dart';

typedef StudentQrScannerBuilder = Widget Function(
  BuildContext context,
  ValueChanged<String> onPayload,
  ValueChanged<String> onError,
);

const studentQrDetectionSpeed = DetectionSpeed.normal;

class StudentQrScannerView extends StatefulWidget {
  const StudentQrScannerView({
    super.key,
    required this.onPayload,
    required this.onError,
  });

  final ValueChanged<String> onPayload;
  final ValueChanged<String> onError;

  @override
  State<StudentQrScannerView> createState() => _StudentQrScannerViewState();
}

class _StudentQrScannerViewState extends State<StudentQrScannerView> {
  late final MobileScannerController _controller;
  bool _reportedError = false;

  @override
  void initState() {
    super.initState();
    _controller = MobileScannerController(
      // Normal detection allows the same QR to be recognized again after a
      // failed request. The attendance controller suppresses duplicates after
      // success and queues distinct students while a request is in flight.
      detectionSpeed: studentQrDetectionSpeed,
      formats: const [BarcodeFormat.qrCode],
      autoStart: true,
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _onDetect(BarcodeCapture capture) {
    for (final barcode in capture.barcodes) {
      final value = barcode.rawValue?.trim();
      if (value != null && value.isNotEmpty) {
        widget.onPayload(value);
        return;
      }
    }
  }

  void _reportError(MobileScannerException error) {
    if (_reportedError) return;
    _reportedError = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      widget.onError(_scannerMessage(error));
    });
  }

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(24),
      child: AspectRatio(
        aspectRatio: 3 / 4,
        child: Stack(
          fit: StackFit.expand,
          children: [
            MobileScanner(
              key: const Key('student-qr-camera'),
              controller: _controller,
              fit: BoxFit.cover,
              onDetect: _onDetect,
              placeholderBuilder: (_) => const ColoredBox(
                color: AppColors.scannerOverlay,
                child: Center(
                  child: CircularProgressIndicator(color: Colors.white),
                ),
              ),
              errorBuilder: (context, error) {
                _reportError(error);
                return ColoredBox(
                  color: AppColors.scannerOverlay,
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Icon(
                          Icons.no_photography_outlined,
                          color: Colors.white,
                          size: 42,
                        ),
                        const SizedBox(height: 12),
                        Text(
                          _scannerMessage(error),
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 13,
                            height: 1.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
            IgnorePointer(
              child: Container(
                decoration: BoxDecoration(
                  border: Border.all(
                    color: Colors.black.withValues(alpha: 0.35),
                    width: 42,
                  ),
                ),
                child: Center(
                  child: Container(
                    width: 220,
                    height: 220,
                    decoration: BoxDecoration(
                      border: Border.all(color: Colors.white, width: 3),
                      borderRadius: BorderRadius.circular(24),
                    ),
                  ),
                ),
              ),
            ),
            Positioned(
              left: 16,
              right: 16,
              bottom: 16,
              child: const DecoratedBox(
                decoration: BoxDecoration(
                  color: AppColors.scannerOverlaySoft,
                  borderRadius: BorderRadius.all(Radius.circular(14)),
                ),
                child: Padding(
                  padding: EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  child: Text(
                    'Posisikan QR siswa di dalam bingkai',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

String _scannerMessage(MobileScannerException error) {
  return switch (error.errorCode) {
    MobileScannerErrorCode.permissionDenied => 'Izin kamera ditolak. Aktifkan izin Kamera untuk Selanga di pengaturan perangkat, lalu buka scanner kembali.',
    MobileScannerErrorCode.unsupported =>
      'Kamera atau pemindai QR tidak tersedia pada perangkat ini.',
    MobileScannerErrorCode.genericError => 'Kamera tidak dapat digunakan. Tutup aplikasi lain yang memakai kamera lalu coba lagi.',
    _ => 'Pemindai kamera belum siap. Coba hentikan dan mulai scan kembali.',
  };
}
