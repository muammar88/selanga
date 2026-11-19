import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import { extname } from 'path';

export const PPDB_FILE_FIELD = 'berkas_syarat';
export const PPDB_MAX_FILE_SIZE = 2 * 1024 * 1024;
export const PPDB_MAX_FILES = 10;
export const PPDB_MULTIPART_LIMITS = {
  // Busboy reports LIMIT_FILE_SIZE when the byte count reaches the ceiling.
  // Allow one extra transport byte so an exactly 2 MiB file reaches the
  // application validator, where the real 2 MiB limit is enforced.
  fileSize: PPDB_MAX_FILE_SIZE + 1,
  files: PPDB_MAX_FILES,
  fields: 8,
  fieldSize: 32 * 1024,
  parts: 24,
} as const;

export type PpdbFileFormat = 'jpeg' | 'png' | 'pdf';

const FORMAT_EXTENSIONS: Record<PpdbFileFormat, string> = {
  jpeg: '.jpg',
  png: '.png',
  pdf: '.pdf',
};

const FORMAT_MIME_TYPES: Record<PpdbFileFormat, string> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  pdf: 'application/pdf',
};

export function formatFromFilename(filename: string): PpdbFileFormat | null {
  const extension = extname(filename).toLowerCase();

  if (extension === '.jpg' || extension === '.jpeg') return 'jpeg';
  if (extension === '.png') return 'png';
  if (extension === '.pdf') return 'pdf';
  return null;
}

export function canonicalExtension(format: PpdbFileFormat): string {
  return FORMAT_EXTENSIONS[format];
}

export function mimeTypeForFormat(format: PpdbFileFormat): string {
  return FORMAT_MIME_TYPES[format];
}

export function requestedFileFormatIsAllowed(file: Express.Multer.File) {
  const format = formatFromFilename(file.originalname);
  return Boolean(
    format && file.mimetype.toLowerCase() === mimeTypeForFormat(format),
  );
}

/**
 * Detects only the binary signatures accepted by PPDB. This identifies the
 * container format; it is not a malware or active-content scan.
 */
export function detectPpdbFileFormat(buffer: Buffer): PpdbFileFormat | null {
  if (
    buffer.length >= 5 &&
    buffer.subarray(0, 5).equals(Buffer.from('%PDF-', 'ascii'))
  ) {
    return 'pdf';
  }

  const pngSignature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  if (
    buffer.length >= pngSignature.length &&
    buffer.subarray(0, pngSignature.length).equals(pngSignature)
  ) {
    return 'png';
  }

  const jpegMarker = buffer[3];
  if (
    buffer.length >= 4 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff &&
    jpegMarker >= 0xc0 &&
    jpegMarker !== 0xd8 &&
    jpegMarker !== 0xd9 &&
    jpegMarker !== 0xda
  ) {
    return 'jpeg';
  }

  return null;
}

export function validatePpdbFileBuffer(
  file: Express.Multer.File,
): PpdbFileFormat {
  if (!file.buffer?.length) {
    throw new BadRequestException('Berkas syarat tidak boleh kosong.');
  }

  if (
    file.size > PPDB_MAX_FILE_SIZE ||
    file.buffer.length > PPDB_MAX_FILE_SIZE
  ) {
    throw new PayloadTooLargeException(
      'Setiap berkas syarat maksimal 2 MiB (2.097.152 byte).',
    );
  }

  const extensionFormat = formatFromFilename(file.originalname);
  const detectedFormat = detectPpdbFileFormat(file.buffer);
  const requestMime = file.mimetype.toLowerCase();

  if (
    !extensionFormat ||
    !detectedFormat ||
    extensionFormat !== detectedFormat ||
    requestMime !== mimeTypeForFormat(extensionFormat) ||
    requestMime !== mimeTypeForFormat(detectedFormat)
  ) {
    throw new BadRequestException(
      'Isi berkas tidak cocok dengan ekstensi dan MIME. Gunakan PDF, JPEG, atau PNG yang valid.',
    );
  }

  return detectedFormat;
}

export function normalizePpdbFileReferences(value: unknown): string[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return [];
  }

  const references = new Set<string>();

  for (const fieldValue of Object.values(value as Record<string, unknown>)) {
    const values = typeof fieldValue === 'string' ? [fieldValue] : fieldValue;
    if (!Array.isArray(values)) continue;

    for (const item of values) {
      if (typeof item === 'string' && item.length > 0) {
        references.add(item);
      }
    }
  }

  return [...references];
}

export function isSafePpdbFilename(filename: string): boolean {
  return Boolean(
    filename &&
    filename.length <= 200 &&
    !filename.includes('..') &&
    !filename.includes('/') &&
    !filename.includes('\\') &&
    !/[\u0000-\u001f\u007f]/.test(filename) &&
    /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(filename) &&
    formatFromFilename(filename),
  );
}
