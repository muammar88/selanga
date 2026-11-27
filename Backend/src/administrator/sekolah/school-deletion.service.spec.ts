import { ConfigService } from '@nestjs/config';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { MemoryCacheService } from 'src/common/service/memory-cache.service';
import { SchoolDeletionService } from './school-deletion.service';

describe('SchoolDeletionService file containment', () => {
  let root: string;
  let service: SchoolDeletionService;
  let cwdSpy: jest.SpyInstance;

  beforeEach(async () => {
    root = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), 'selanga-issue075-paths-'),
    );
    cwdSpy = jest.spyOn(process, 'cwd').mockReturnValue(root);
    await fs.promises.mkdir(path.join(root, 'uploads'), { recursive: true });
    service = new SchoolDeletionService(
      {} as any,
      {} as any,
      new MemoryCacheService(),
      { get: jest.fn(() => undefined) } as unknown as ConfigService,
    );
  });

  afterEach(async () => {
    cwdSpy.mockRestore();
    jest.restoreAllMocks();
    if (root.startsWith(os.tmpdir())) {
      await fs.promises.rm(root, { recursive: true, force: true });
    }
  });

  it('rejects traversal and absolute manifest paths', async () => {
    await expect(
      (service as any).removeManifestEntry({
        root: 'public-uploads',
        relativePath: '../outside.txt',
      }),
    ).rejects.toThrow('Path manifest tidak valid');
    await expect(
      (service as any).removeManifestEntry({
        root: 'public-uploads',
        relativePath: 'C:\\outside.txt',
      }),
    ).rejects.toThrow('Path manifest tidak valid');
  });

  it('removes only the symlink entry and preserves its target outside the root', async () => {
    const outside = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), 'selanga-issue075-outside-'),
    );
    const link = path.join(root, 'uploads', 'sekolah-link');
    const outsideFile = path.join(outside, 'keep.txt');
    try {
      await fs.promises.writeFile(outsideFile, 'keep');
      await fs.promises.symlink(
        outside,
        link,
        process.platform === 'win32' ? 'junction' : 'dir',
      );
      await (service as any).removeManifestEntry({
        root: 'public-uploads',
        relativePath: 'sekolah-link',
        recursive: true,
      });
      await expect(fs.promises.stat(link)).rejects.toMatchObject({
        code: 'ENOENT',
      });
      await expect(fs.promises.readFile(outsideFile, 'utf8')).resolves.toBe(
        'keep',
      );
    } finally {
      await fs.promises.rm(link, { recursive: true, force: true });
      await fs.promises.rm(outside, { recursive: true, force: true });
    }
  });

  it('does not delete school B when school A is a junction to school B', async () => {
    const schoolA = path.join(root, 'uploads', 'sekolah', '1');
    const schoolB = path.join(root, 'uploads', 'sekolah', '2');
    const schoolBFile = path.join(schoolB, 'keep.webp');
    await fs.promises.mkdir(schoolB, { recursive: true });
    await fs.promises.writeFile(schoolBFile, 'school-b');
    await fs.promises.symlink(
      schoolB,
      schoolA,
      process.platform === 'win32' ? 'junction' : 'dir',
    );

    await (service as any).removeManifestEntry({
      root: 'public-uploads',
      relativePath: 'sekolah/1',
      recursive: true,
    });

    await expect(fs.promises.stat(schoolA)).rejects.toMatchObject({
      code: 'ENOENT',
    });
    await expect(fs.promises.readFile(schoolBFile, 'utf8')).resolves.toBe(
      'school-b',
    );
  });

  it('maps legacy bare logo filenames to the shared school logo directory', async () => {
    const entries = await (service as any).sharedSchoolAssetReferences(
      {
        sekolah: {
          findMany: jest.fn().mockResolvedValue([]),
        },
      },
      {
        id: 7,
        logo: 'exclusive.webp',
        icon: null,
      },
      '00000000-0000-4000-8000-000000000007',
    );

    expect(entries).toEqual([
      {
        root: 'public-uploads',
        relativePath: 'sekolah/logo/exclusive.webp',
      },
    ]);
  });

  it('treats bare and public-path logo forms as the same shared file', async () => {
    const findMany = jest.fn().mockResolvedValue([
      {
        logo: '/public/sekolah/logo/shared.webp',
        icon: null,
      },
    ]);
    const entries = await (service as any).sharedSchoolAssetReferences(
      { sekolah: { findMany } },
      {
        id: 7,
        logo: 'shared.webp',
        icon: null,
      },
      '00000000-0000-4000-8000-000000000007',
    );

    expect(entries).toEqual([]);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: { not: 7 },
        }),
      }),
    );
  });

  it('maps bare icon names to sekolah/icon and leaves same-named logo intact', async () => {
    const logoFile = path.join(
      root,
      'uploads',
      'sekolah',
      'logo',
      'brand.webp',
    );
    const iconFile = path.join(
      root,
      'uploads',
      'sekolah',
      'icon',
      'brand.webp',
    );
    await fs.promises.mkdir(path.dirname(logoFile), { recursive: true });
    await fs.promises.mkdir(path.dirname(iconFile), { recursive: true });
    await fs.promises.writeFile(logoFile, 'logo');
    await fs.promises.writeFile(iconFile, 'icon');

    const entries = await (service as any).sharedSchoolAssetReferences(
      {
        sekolah: {
          findMany: jest.fn().mockResolvedValue([]),
        },
      },
      {
        id: 7,
        logo: null,
        icon: 'brand.webp',
      },
      '00000000-0000-4000-8000-000000000007',
    );

    expect(entries).toEqual([
      {
        root: 'public-uploads',
        relativePath: 'sekolah/icon/brand.webp',
      },
    ]);
    await (service as any).removeManifestEntry(entries[0]);
    await expect(fs.promises.stat(iconFile)).rejects.toMatchObject({
      code: 'ENOENT',
    });
    await expect(fs.promises.readFile(logoFile, 'utf8')).resolves.toBe('logo');
  });
});
