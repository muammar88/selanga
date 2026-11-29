import { ConfigService } from '@nestjs/config';
import { ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { MemoryCacheService } from 'src/common/service/memory-cache.service';
import { SchoolDeletionService } from './school-deletion.service';

describe('SchoolDeletionService file containment', () => {
  it('does not execute a durably paused job after its lock-holder disconnects', async () => {
    const paused = { status: 'RETRY', phase: 'DELETING_DATABASE', next_attempt_at: new Date('9999-12-31T00:00:00.000Z') };
    const prisma = { schoolDeletionJob: { findUnique: jest.fn().mockResolvedValue(paused), update: jest.fn() } };
    const guarded = new SchoolDeletionService(prisma as any, {} as any, new MemoryCacheService(), {} as any);
    jest.spyOn(guarded as any, 'withExecutionLock').mockImplementation(async (_id: unknown, callback: unknown) => (callback as () => Promise<unknown>)());
    const deletion = jest.spyOn(guarded as any, 'deleteDatabase');
    expect(await guarded.runJob('paused-job')).toBeNull();
    expect(deletion).not.toHaveBeenCalled();
    expect(prisma.schoolDeletionJob.update).not.toHaveBeenCalled();
  });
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

  it('rejects a new deletion request before markers or build cancellation when a foreign employee references the school positions', async () => {
    const tx = {
      $executeRaw: jest.fn().mockResolvedValue(undefined),
      $queryRaw: jest.fn().mockResolvedValue([{ pegawai_id: 91 }]),
      sekolah: {
        findUnique: jest.fn().mockResolvedValue({
          id: 1,
          uuid: '00000000-0000-4000-8000-000000000001',
          name: 'Sekolah A',
          deletion_requested_at: null,
        }),
        update: jest.fn(),
      },
      schoolDeletionJob: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn(),
      },
      brokerFeeAccrual: { count: jest.fn() },
      schoolAppBuild: { updateMany: jest.fn() },
      logs: { deleteMany: jest.fn() },
    };
    const prisma = {
      $transaction: jest.fn(
        async (operation: (transaction: typeof tx) => unknown) => operation(tx),
      ),
    };
    const deletionService = new SchoolDeletionService(
      prisma as any,
      {} as any,
      new MemoryCacheService(),
      { get: jest.fn(() => undefined) } as unknown as ConfigService,
    );

    let caught: unknown;
    try {
      await deletionService.request(
        {
          id: 1,
          uuid: '00000000-0000-4000-8000-000000000001',
        },
        { id: 7, fullname: 'Admin Uji' },
      );
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ConflictException);
    expect((caught as ConflictException).getResponse()).toEqual({
      message:
        'Penghapusan tertunda karena ada relasi pegawai–jabatan lintas sekolah. Administrator perlu memperbaiki data terkait terlebih dahulu.',
      reason_code: 'SCHOOL_DELETION_CROSS_TENANT_REFERENCE',
    });
    expect(tx.schoolDeletionJob.create).not.toHaveBeenCalled();
    expect(tx.sekolah.update).not.toHaveBeenCalled();
    expect(tx.schoolAppBuild.updateMany).not.toHaveBeenCalled();
    expect(tx.logs.deleteMany).not.toHaveBeenCalled();
  });

  it('rechecks cross-tenant references inside the deletion transaction before destructive work', async () => {
    const tx = {
      $executeRaw: jest.fn().mockResolvedValue(undefined),
      $queryRaw: jest
        .fn()
        .mockResolvedValueOnce([{ id: 1 }])
        .mockResolvedValueOnce([{ pegawai_id: 92 }]),
      schoolDeletionJob: {
        findUnique: jest.fn().mockResolvedValue({
          id: '00000000-0000-4000-8000-000000000099',
          phase: 'DELETING_DATABASE',
        }),
      },
      sekolah: {
        findUnique: jest.fn().mockResolvedValue({
          id: 1,
          uuid: '00000000-0000-4000-8000-000000000001',
          name: 'Sekolah A',
          logo: null,
          icon: null,
          deletion_requested_at: new Date(),
        }),
        delete: jest.fn(),
      },
      schoolAppBuild: { count: jest.fn().mockResolvedValue(0) },
      brokerFeeAccrual: { count: jest.fn() },
      pegawai: { deleteMany: jest.fn() },
      jabatanSekolah: { deleteMany: jest.fn() },
    };
    const prisma = {
      $transaction: jest.fn(
        async (operation: (transaction: typeof tx) => unknown) => operation(tx),
      ),
    };
    const deletionService = new SchoolDeletionService(
      prisma as any,
      {} as any,
      new MemoryCacheService(),
      { get: jest.fn(() => undefined) } as unknown as ConfigService,
    );
    const job = {
      id: '00000000-0000-4000-8000-000000000099',
      school_id: 1,
      school_uuid: '00000000-0000-4000-8000-000000000001',
      school_name_snapshot: 'Sekolah A',
      actor_admin_id: 7,
      actor_name_snapshot: 'Admin Uji',
    };

    await expect((deletionService as any).deleteDatabase(job)).rejects.toThrow(
      'Penghapusan tertunda karena ada relasi pegawai–jabatan lintas sekolah. Administrator perlu memperbaiki data terkait terlebih dahulu.',
    );
    expect(tx.pegawai.deleteMany).not.toHaveBeenCalled();
    expect(tx.jabatanSekolah.deleteMany).not.toHaveBeenCalled();
    expect(tx.sekolah.delete).not.toHaveBeenCalled();
  });

  it('does not expose raw Prisma P2003 text or mislabel it as a cross-tenant reference', () => {
    const error = new Prisma.PrismaClientKnownRequestError(
      'Invalid prisma.pegawai.deleteMany() invocation',
      {
        code: 'P2003',
        clientVersion: '6.19.2',
      },
    );

    const message = (service as any).safeError(error);

    expect(message).toBe(
      'Penghapusan tertunda karena data masih direferensikan. Administrator perlu memeriksa relasi data terkait terlebih dahulu.',
    );
    expect(message).not.toContain('prisma.');
  });
});
