export type BrowserLocationFailureCode =
  | 'unsupported'
  | 'insecure_context'
  | 'permission_denied'
  | 'position_unavailable'
  | 'timeout'
  | 'accuracy_insufficient';

export class BrowserLocationError extends Error {
  readonly code: BrowserLocationFailureCode;

  constructor(code: BrowserLocationFailureCode, message: string) {
    super(message);
    this.name = 'BrowserLocationError';
    this.code = code;
  }
}

export interface BrowserAttendanceLocation {
  latitude: number;
  longitude: number;
  accuracy: number;
  captured_at: string;
}

const isLocalHost = (hostname: string) =>
  hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';

export async function getBrowserAttendanceLocation(
  radiusMeters?: number | null,
): Promise<BrowserAttendanceLocation> {
  if (!window.isSecureContext && !isLocalHost(window.location.hostname)) {
    throw new BrowserLocationError(
      'insecure_context',
      'Lokasi browser hanya dapat diminta melalui HTTPS atau localhost.',
    );
  }
  if (!navigator.geolocation) {
    throw new BrowserLocationError(
      'unsupported',
      'Browser ini tidak mendukung pengambilan lokasi.',
    );
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      maximumAge: 0,
      timeout: 20_000,
    });
  }).catch((error: GeolocationPositionError) => {
    if (error.code === error.PERMISSION_DENIED) {
      throw new BrowserLocationError(
        'permission_denied',
        'Izin lokasi ditolak. Izinkan lokasi untuk situs ini lalu coba lagi.',
      );
    }
    if (error.code === error.TIMEOUT) {
      throw new BrowserLocationError(
        'timeout',
        'Pencarian lokasi melewati batas waktu. Coba lagi di area yang lebih terbuka.',
      );
    }
    throw new BrowserLocationError(
      'position_unavailable',
      'Posisi perangkat belum tersedia. Aktifkan layanan lokasi lalu coba lagi.',
    );
  });

  const accuracy = Number(position.coords.accuracy);
  const maximumAccuracy =
    radiusMeters && Number.isFinite(radiusMeters) && radiusMeters > 0
      ? Math.min(100, radiusMeters)
      : 100;
  if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > maximumAccuracy) {
    throw new BrowserLocationError(
      'accuracy_insufficient',
      `Akurasi lokasi belum cukup. Dibutuhkan akurasi maksimal ${Math.round(
        maximumAccuracy,
      )} meter; tunggu sinyal membaik lalu coba lagi.`,
    );
  }

  return {
    latitude: Number(position.coords.latitude),
    longitude: Number(position.coords.longitude),
    accuracy,
    captured_at: new Date(position.timestamp || Date.now()).toISOString(),
  };
}
