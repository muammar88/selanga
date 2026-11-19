import { NotFoundException, PayloadTooLargeException } from '@nestjs/common';
import * as fs from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import {
  normalizePpdbFileReferences,
  validatePpdbFileBuffer,
} from './ppdb-file.security';
import {
  PpdbStorageService,
  resolvePpdbPrivateRoot,
} from './ppdb-storage.service';

const PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n', 'ascii');
const JPEG = Buffer.from(
  '/9j/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAn/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AKpgA//Z',
  'base64',
);

describe('PpdbStorageService', () => {
  let tempDirectory: string;
  let storage: PpdbStorageService;

  beforeAll(async () => {
    tempDirectory = await fs.mkdtemp(join(tmpdir(), 'selanga-ppdb-storage-'));
    process.env.PPDB_PRIVATE_UPLOAD_DIR = tempDirectory;
    storage = new PpdbStorageService();
  });

  beforeEach(async () => {
    jest.restoreAllMocks();
    for (const filename of await listFiles()) {
      await fs.unlink(join(tempDirectory, filename));
    }
  });

  afterAll(async () => {
    if (
      tempDirectory.startsWith(tmpdir()) &&
      tempDirectory.includes('selanga-ppdb-storage-')
    ) {
      await fs.rm(tempDirectory, { recursive: true, force: true });
    }
  });

  async function listFiles() {
    try {
      return await fs.readdir(tempDirectory);
    } catch (error: any) {
      if (error?.code === 'ENOENT') return [];
      throw error;
    }
  }

  it('normalizes current arrays and legacy string references', () => {
    expect(
      normalizePpdbFileReferences({
        berkas_syarat: 'legacy.pdf',
      }),
    ).toEqual(['legacy.pdf']);
    expect(
      normalizePpdbFileReferences({
        berkas_syarat: ['one.pdf', 'two.jpg', 42],
      }),
    ).toEqual(['one.pdf', 'two.jpg']);
    expect(normalizePpdbFileReferences(['not-an-object.pdf'])).toEqual([]);
  });

  it('writes validated bytes to UUID files and reads them back', async () => {
    const filenames = await storage.saveValidatedFiles([
      {
        buffer: PDF,
        size: PDF.length,
        originalname: 'document.PDF',
        mimetype: 'application/pdf',
      } as Express.Multer.File,
      {
        buffer: JPEG,
        size: JPEG.length,
        originalname: 'photo.JPEG',
        mimetype: 'image/jpeg',
      } as Express.Multer.File,
    ]);

    expect(filenames[0]).toMatch(/^[0-9a-f-]{36}\.pdf$/);
    expect(filenames[1]).toMatch(/^[0-9a-f-]{36}\.jpg$/);
    expect(await fs.readFile(join(tempDirectory, filenames[0]))).toEqual(PDF);

    const stored = await storage.readRegisteredFile(filenames[0], {
      berkas_syarat: filenames,
    });
    expect(stored.buffer).toEqual(PDF);
    expect(stored.mimeType).toBe('application/pdf');
  });

  it('reads a valid legacy string reference', async () => {
    await fs.writeFile(join(tempDirectory, 'legacy.pdf'), PDF);

    const stored = await storage.readRegisteredFile('legacy.pdf', {
      berkas_syarat: 'legacy.pdf',
    });

    expect(stored.buffer).toEqual(PDF);
  });

  it.each([
    '../legacy.pdf',
    'folder/legacy.pdf',
    'folder\\legacy.pdf',
    'legacy%2Fsecret.pdf',
    'legacy.pdf\nX-Test: injected',
  ])('rejects unsafe filename %s even if it is listed', async (filename) => {
    await expect(
      storage.readRegisteredFile(filename, {
        berkas_syarat: filename,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects a known filename that is not referenced by the pendaftar', async () => {
    await fs.writeFile(join(tempDirectory, 'known.pdf'), PDF);

    await expect(
      storage.readRegisteredFile('known.pdf', {
        berkas_syarat: ['another.pdf'],
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects missing and invalid legacy files without serving bytes', async () => {
    await expect(
      storage.readRegisteredFile('missing.pdf', {
        berkas_syarat: 'missing.pdf',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);

    await fs.writeFile(
      join(tempDirectory, 'legacy-invalid.pdf'),
      Buffer.from('<html>active</html>'),
    );
    await expect(
      storage.readRegisteredFile('legacy-invalid.pdf', {
        berkas_syarat: 'legacy-invalid.pdf',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('does not write anything when any file fails binary validation', async () => {
    await expect(
      storage.saveValidatedFiles([
        {
          buffer: PDF,
          size: PDF.length,
          originalname: 'valid.pdf',
          mimetype: 'application/pdf',
        } as Express.Multer.File,
        {
          buffer: Buffer.from('<script>alert(1)</script>'),
          size: 25,
          originalname: 'invalid.pdf',
          mimetype: 'application/pdf',
        } as Express.Multer.File,
      ]),
    ).rejects.toBeInstanceOf(Error);

    expect(await listFiles()).toEqual([]);
  });

  it('removes a partial file when content writing fails after exclusive open', async () => {
    jest
      .spyOn(PpdbStorageService.prototype as any, 'writeFileContents')
      .mockImplementation(async (handle: any, buffer: Buffer) => {
        await handle.write(buffer.subarray(0, 8));
        throw new Error('disk full');
      });

    await expect(
      storage.saveValidatedFiles([
        {
          buffer: PDF,
          size: PDF.length,
          originalname: 'partial.pdf',
          mimetype: 'application/pdf',
        } as Express.Multer.File,
      ]),
    ).rejects.toThrow('Gagal menyimpan berkas pendaftaran');

    expect(await listFiles()).toEqual([]);
  });

  it('reports oversized data through the application validator', async () => {
    const oversized = Buffer.alloc(2 * 1024 * 1024 + 1);
    PDF.copy(oversized);

    await expect(
      storage.saveValidatedFiles([
        {
          buffer: oversized,
          size: oversized.length,
          originalname: 'too-large.pdf',
          mimetype: 'application/pdf',
        } as Express.Multer.File,
      ]),
    ).rejects.toBeInstanceOf(PayloadTooLargeException);
  });

  it('removes only files listed for this request', async () => {
    await fs.writeFile(join(tempDirectory, 'other.pdf'), PDF);
    await fs.writeFile(join(tempDirectory, 'mine.pdf'), PDF);

    expect(await storage.removeFiles(['mine.pdf'])).toEqual([]);
    expect(await listFiles()).toEqual(['other.pdf']);
  });

  it('returns an internal error object for unreadable file data', async () => {
    const invalidFile = {
      buffer: Buffer.from('not a pdf'),
      size: 9,
      originalname: 'wrong.pdf',
      mimetype: 'application/pdf',
    } as Express.Multer.File;

    expect(() => validatePpdbFileBuffer(invalidFile)).toThrow(
      'Isi berkas tidak cocok',
    );
  });

  it('refuses a private storage root inside public uploads', () => {
    const original = process.env.PPDB_PRIVATE_UPLOAD_DIR;
    process.env.PPDB_PRIVATE_UPLOAD_DIR = join(
      process.cwd(),
      'uploads',
      'ppdb-private',
    );
    try {
      expect(() => resolvePpdbPrivateRoot()).toThrow(
        'must be outside the public uploads directory',
      );
    } finally {
      process.env.PPDB_PRIVATE_UPLOAD_DIR = original;
    }
  });
});
