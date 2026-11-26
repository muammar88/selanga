import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BrowserLocationError,
  getBrowserAttendanceLocation,
} from '@/utils/employeeAttendanceLocation';

describe('getBrowserAttendanceLocation', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('meminta posisi baru dengan akurasi tinggi tanpa cache', async () => {
    const getCurrentPosition = vi.fn((success) => {
      success({
        coords: {
          latitude: 4.695135,
          longitude: 96.759255,
          accuracy: 14,
        },
        timestamp: 1_800_000_000_000,
      });
    });
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    const location = await getBrowserAttendanceLocation(100);

    expect(location).toEqual({
      latitude: 4.695135,
      longitude: 96.759255,
      accuracy: 14,
      captured_at: new Date(1_800_000_000_000).toISOString(),
    });
    expect(getCurrentPosition).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 20_000,
      },
    );
  });

  it('memetakan izin ditolak dan akurasi buruk ke pesan yang dapat ditindaklanjuti', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (_success, failure) =>
          failure({ code: 1, PERMISSION_DENIED: 1 }),
      },
    });

    await expect(getBrowserAttendanceLocation(100)).rejects.toMatchObject({
      code: 'permission_denied',
    } satisfies Partial<BrowserLocationError>);

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (success) =>
          success({
            coords: { latitude: 4.6, longitude: 96.7, accuracy: 101 },
            timestamp: Date.now(),
          }),
      },
    });

    await expect(getBrowserAttendanceLocation(100)).rejects.toMatchObject({
      code: 'accuracy_insufficient',
    });
  });
});
