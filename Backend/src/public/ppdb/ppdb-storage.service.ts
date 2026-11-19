import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as fs from 'fs/promises';
import type { FileHandle } from 'fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'path';
import {
  canonicalExtension,
  formatFromFilename,
  isSafePpdbFilename,
  mimeTypeForFormat,
  normalizePpdbFileReferences,
  PPDB_MAX_FILES,
  PpdbFileFormat,
  validatePpdbFileBuffer,
} from './ppdb-file.security';

export interface StoredPpdbFile {
  filename: string;
  mimeType: string;
  buffer: Buffer;
}

export function resolvePpdbPrivateRoot() {
  const uploadsRoot = resolve(process.cwd(), 'uploads');
  const privateRoot = resolve(
    process.env.PPDB_PRIVATE_UPLOAD_DIR ||
      join(process.cwd(), 'private-uploads', 'ppdb'),
  );
  const relativeToUploads = relative(uploadsRoot, privateRoot);

  if (
    relativeToUploads === '' ||
    (!relativeToUploads.startsWith(
      `..${process.platform === 'win32' ? '\\' : '/'}`,
    ) &&
      relativeToUploads !== '..' &&
      !isAbsolute(relativeToUploads))
  ) {
    throw new Error(
      'PPDB_PRIVATE_UPLOAD_DIR must be outside the public uploads directory.',
    );
  }

  return privateRoot;
}

@Injectable()
export class PpdbStorageService {
  private readonly logger = new Logger(PpdbStorageService.name);
  private readonly rootDirectory = resolvePpdbPrivateRoot();

  getRootDirectory() {
    return this.rootDirectory;
  }

  async saveValidatedFiles(files: Express.Multer.File[]): Promise<string[]> {
    if (files.length > PPDB_MAX_FILES) {
      throw new InternalServerErrorException(
        'Jumlah berkas melebihi batas yang diproses.',
      );
    }

    // Validate every file before creating the directory or writing any bytes.
    const validated = files.map((file) => ({
      file,
      format: validatePpdbFileBuffer(file),
    }));

    if (validated.length === 0) return [];

    try {
      await fs.mkdir(this.rootDirectory, { recursive: true });
    } catch (error) {
      this.logger.error(
        'Gagal membuat direktori privat PPDB.',
        error instanceof Error ? error.stack : undefined,
      );
      throw new InternalServerErrorException(
        'Gagal menyimpan berkas pendaftaran.',
      );
    }

    const writtenFilenames: string[] = [];

    try {
      for (const { file, format } of validated) {
        const filename = this.createFilename(format);
        const filePath = join(this.rootDirectory, filename);

        // Ownership is recorded immediately after the exclusive open succeeds.
        // A later partial write or close failure therefore still removes only
        // the file created by this request. An EEXIST open never reaches this
        // ownership boundary and cannot remove the pre-existing file.
        const handle = await fs.open(filePath, 'wx');
        writtenFilenames.push(filename);

        try {
          await this.writeFileContents(handle, file.buffer);
        } finally {
          await handle.close();
        }
      }

      return writtenFilenames;
    } catch (error) {
      const failedToClean = await this.removeFiles(writtenFilenames);
      this.logger.error(
        `Gagal menyimpan berkas PPDB. ${failedToClean.length} berkas memerlukan rekonsiliasi operator.`,
        error instanceof Error ? error.stack : undefined,
      );

      throw new InternalServerErrorException(
        failedToClean.length > 0
          ? 'Gagal menyimpan berkas. Beberapa berkas perlu direkonsiliasi oleh operator.'
          : 'Gagal menyimpan berkas pendaftaran.',
      );
    }
  }

  async removeFiles(filenames: string[]): Promise<string[]> {
    const failed: string[] = [];

    await Promise.all(
      filenames.map(async (filename) => {
        try {
          await fs.unlink(join(this.rootDirectory, filename));
        } catch (error: any) {
          if (error?.code !== 'ENOENT') {
            failed.push(filename);
            this.logger.error(
              `Cleanup berkas PPDB gagal untuk ${filename}.`,
              error instanceof Error ? error.stack : undefined,
            );
          }
        }
      }),
    );

    return failed;
  }

  async readRegisteredFile(
    filename: string,
    filesJson: unknown,
  ): Promise<StoredPpdbFile> {
    const references = normalizePpdbFileReferences(filesJson);
    const format = formatFromFilename(filename);

    // Invalid membership, traversal attempts, and malformed names intentionally
    // share the same response so callers cannot probe another tenant's files.
    if (
      !format ||
      !references.includes(filename) ||
      basename(filename) !== filename ||
      !isSafePpdbFilename(filename)
    ) {
      throw new NotFoundException('Berkas pendaftar tidak ditemukan.');
    }

    const filePath = resolve(this.rootDirectory, filename);
    if (dirname(filePath) !== this.rootDirectory) {
      throw new NotFoundException('Berkas pendaftar tidak ditemukan.');
    }

    let buffer: Buffer;
    try {
      buffer = await fs.readFile(filePath);
    } catch (error: any) {
      if (error?.code === 'ENOENT') {
        throw new NotFoundException('Berkas pendaftar tidak ditemukan.');
      }

      this.logger.error(
        `Gagal membaca berkas PPDB ${filename}.`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new InternalServerErrorException(
        'Berkas pendaftar tidak dapat dibaca.',
      );
    }

    const inspectedFile = {
      buffer,
      size: buffer.length,
      originalname: filename,
      mimetype: mimeTypeForFormat(format),
    } as Express.Multer.File;

    try {
      const detected = validatePpdbFileBuffer(inspectedFile);
      return {
        filename,
        mimeType: mimeTypeForFormat(detected),
        buffer,
      };
    } catch {
      // Legacy files were not verified at upload time. Do not serve them until
      // an operator has validated or quarantined them.
      this.logger.warn(
        `Berkas PPDB lama ${filename} ditolak karena format tidak valid.`,
      );
      throw new NotFoundException('Berkas pendaftar tidak ditemukan.');
    }
  }

  formatForFilename(filename: string): PpdbFileFormat | null {
    return formatFromFilename(filename);
  }

  protected createFilename(format: PpdbFileFormat): string {
    return `${randomUUID()}${canonicalExtension(format)}`;
  }

  protected async writeFileContents(handle: FileHandle, buffer: Buffer) {
    await handle.writeFile(buffer);
  }
}
