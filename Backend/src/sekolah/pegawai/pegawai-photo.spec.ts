import {
  managedPegawaiPhotoPath,
  pegawaiPhotoDirectory,
  toPegawaiPhotoUrl,
} from './pegawai-photo';
import { resolve } from 'path';

describe('pegawai photo references', () => {
  it('keeps bare legacy filenames inside the owning school directory', () => {
    expect(toPegawaiPhotoUrl(10, 'legacy-photo.webp')).toBe(
      '/public/sekolah/10/pegawai/legacy-photo.webp',
    );
    expect(toPegawaiPhotoUrl(10, '/public/sekolah/10/pegawai/new.png')).toBe(
      '/public/sekolah/10/pegawai/new.png',
    );
  });

  it.each([
    'https://example.com/photo.webp',
    '/public/sekolah/11/pegawai/other.webp',
    '/public/sekolah/10/pegawai/../other.webp',
    '../other.webp',
    'javascript:alert(1)',
  ])('rejects an unsafe or cross-tenant reference: %s', (photo) => {
    expect(toPegawaiPhotoUrl(10, photo)).toBeNull();
  });

  it('rejects a missing or invalid tenant id instead of emitting undefined', () => {
    expect(
      toPegawaiPhotoUrl(undefined as unknown as number, 'photo.webp'),
    ).toBeNull();
    expect(toPegawaiPhotoUrl(0, 'photo.webp')).toBeNull();
    expect(toPegawaiPhotoUrl(-1, 'photo.webp')).toBeNull();
  });

  it('resolves cleanup only inside the managed pegawai directory', () => {
    const expected = resolve(pegawaiPhotoDirectory(10), 'owned-photo.webp');
    expect(
      managedPegawaiPhotoPath(
        10,
        '/public/sekolah/10/pegawai/owned-photo.webp',
      ),
    ).toBe(expected);
    expect(
      managedPegawaiPhotoPath(
        10,
        '/public/sekolah/10/pegawai/../../other/photo.webp',
      ),
    ).toBeNull();
  });
});
