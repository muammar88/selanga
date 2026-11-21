import { randomUUID } from 'crypto';
import { basename, extname, join, posix, relative, resolve, sep } from 'path';

export const PEGAWAI_PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const PEGAWAI_PHOTO_MAX_PIXELS = 20_000_000;
export const PEGAWAI_PHOTO_MAX_DIMENSION = 512;

const SAFE_PHOTO_FILENAME = /^[A-Za-z0-9][A-Za-z0-9._-]*\.(?:jpe?g|png|webp)$/i;

export function buildPegawaiPhotoUrl(sekolahId: number, filename: string) {
  return `/public/sekolah/${sekolahId}/pegawai/${filename}`;
}

function safeManagedFilename(value: string): string | null {
  const filename = basename(value);
  return filename &&
    filename === value &&
    filename.length <= 200 &&
    SAFE_PHOTO_FILENAME.test(filename) &&
    !filename.includes('..')
    ? filename
    : null;
}

/**
 * Converts a stored photo reference into a same-origin public path. Legacy
 * filename-only values are retained, while arbitrary URLs and traversal paths
 * are never exposed to clients.
 */
export function toPegawaiPhotoUrl(
  sekolahId: number,
  storedPhoto?: string | null,
): string | null {
  if (!Number.isSafeInteger(sekolahId) || sekolahId <= 0) {
    return null;
  }

  const raw = storedPhoto?.trim().replace(/\\/g, '/');
  if (!raw || raw.startsWith('//') || /^[a-z][a-z\d+.-]*:/i.test(raw)) {
    return null;
  }

  const withoutLeadingSlash = raw.replace(/^\/+/, '');
  const managedPublicPrefix = `public/sekolah/${sekolahId}/pegawai/`;
  const managedLocalPrefix = `sekolah/${sekolahId}/pegawai/`;

  let candidate: string | null = null;
  if (withoutLeadingSlash.startsWith(managedPublicPrefix)) {
    candidate = withoutLeadingSlash.slice(managedPublicPrefix.length);
  } else if (withoutLeadingSlash.startsWith(managedLocalPrefix)) {
    candidate = withoutLeadingSlash.slice(managedLocalPrefix.length);
  } else if (!withoutLeadingSlash.includes('/')) {
    candidate = withoutLeadingSlash;
  }

  if (!candidate) return null;
  const filename = safeManagedFilename(posix.normalize(candidate));
  return filename ? buildPegawaiPhotoUrl(sekolahId, filename) : null;
}

export function pegawaiPhotoDirectory(sekolahId: number) {
  return resolve(
    process.cwd(),
    'uploads',
    'sekolah',
    `${sekolahId}`,
    'pegawai',
  );
}

export function managedPegawaiPhotoPath(
  sekolahId: number,
  storedPhoto?: string | null,
): string | null {
  const publicUrl = toPegawaiPhotoUrl(sekolahId, storedPhoto);
  if (!publicUrl) return null;

  const filename = publicUrl.split('/').pop();
  if (!filename) return null;

  const directory = pegawaiPhotoDirectory(sekolahId);
  const target = resolve(directory, filename);
  const relativePath = relative(directory, target);
  if (
    !relativePath ||
    relativePath.startsWith('..') ||
    relativePath.includes(`..${sep}`) ||
    relativePath.includes(sep)
  ) {
    return null;
  }
  return target;
}

export function newPegawaiPhotoFilename() {
  return `${randomUUID()}.webp`;
}

export function isSupportedPegawaiPhotoExtension(filename: string) {
  return ['.jpg', '.jpeg', '.png', '.webp'].includes(
    extname(filename).toLowerCase(),
  );
}

export function pegawaiPhotoDiskPath(sekolahId: number, filename: string) {
  return join(pegawaiPhotoDirectory(sekolahId), filename);
}
