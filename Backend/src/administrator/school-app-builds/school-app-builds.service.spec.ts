import { ConfigService } from '@nestjs/config';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { SourceSnapshotService } from 'src/mobile-build/source-snapshot.service';
import * as fs from 'node:fs';
import sharp from 'sharp';
import { SchoolAppBuildsService } from './school-app-builds.service';

describe('SchoolAppBuildsService asset persistence', () => {
  describe('school API hostname', () => {
    const service = (production = true) => new SchoolAppBuildsService(
      {} as PrismaService,
      { get: (key: string) => key === 'NODE_ENV' ? (production ? 'production' : 'test') : 'https://api.platform.test' } as unknown as ConfigService,
      {} as SourceSnapshotService,
      {} as AuditLogService,
    );

    it('uses each school Site, preferring HTTPS over the shared platform URL', () => {
      for (const host of ['school-a.sch.id', 'school-b.example.test']) {
        expect((service() as any).mobileApiOrigin({ ssl: `https://${host}/`, url: `http://${host}` }))
          .toBe(`https://${host}/api`);
      }
    });

    it('accepts HTTPS url when ssl is empty', () => {
      expect((service() as any).mobileApiOrigin({ ssl: null, url: 'https://school.test' }))
        .toBe('https://school.test/api');
    });

    it.each([null, { ssl: '', url: '' },
      { ssl: 'https://user:pass@school.test', url: null },
      { ssl: 'https://school.test/path', url: null },
      { ssl: 'https://school.test?x=1', url: null },
      { ssl: 'https://school.test#fragment', url: null },
      { ssl: 'http://school.test', url: null },
    ])('rejects missing/unsafe production domain %j', (site) => {
      expect(() => (service() as any).mobileApiOrigin(site)).toThrow();
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('does not delete an existing content-addressed asset when the revision is stale', async () => {
    const png = await sharp({
      create: {
        width: 1,
        height: 1,
        channels: 3,
        background: '#ffffff',
      },
    })
      .png()
      .toBuffer();
    const configRow = {
      id: '00000000-0000-4000-8000-000000000002',
      sekolah_id: 7,
      app_name: 'Sekolah Uji',
      app_id: 'id.selanga.school.s7',
      version_name: '1.0.0',
      primary_color: '#075BCB',
      secondary_color: '#0F2155',
      logo_storage_name: null,
      icon_storage_name: null,
      signing_identity: null,
      signing_fingerprint: null,
      identity_locked_at: null,
      next_version_code: 1,
      revision: 4,
    };
    const prisma = {
      sekolah: {
        findUnique: jest.fn().mockResolvedValue({
          id: 7,
          uuid: '00000000-0000-4000-8000-000000000007',
          name: 'Sekolah Uji',
          site: { ssl: 'https://school.example.test', url: 'http://school.example.test' },
          primary_color: '#075BCB',
          secondary_color: '#0F2155',
        }),
      },
      schoolAppConfig: {
        upsert: jest.fn().mockResolvedValue(configRow),
      },
      $transaction: jest.fn(async (operation: any) =>
        operation({
          $executeRaw: jest.fn().mockResolvedValue(1),
          $queryRaw: jest.fn().mockResolvedValue([
            { id: 7, name: 'Sekolah Uji', deletion_requested_at: null },
          ]),
          schoolAppConfig: {
            findUnique: jest.fn().mockResolvedValue(configRow),
            update: jest.fn(),
          },
          logs: { create: jest.fn() },
        }),
      ),
    } as unknown as PrismaService;
    const service = new SchoolAppBuildsService(
      prisma,
      { get: jest.fn(() => undefined) } as unknown as ConfigService,
      {} as SourceSnapshotService,
      { write: jest.fn() } as unknown as AuditLogService,
    );
    jest.spyOn(fs.promises, 'mkdir').mockResolvedValue(undefined as never);
    jest.spyOn(fs.promises, 'writeFile').mockResolvedValue(undefined as never);
    const copyFile = jest
      .spyOn(fs.promises, 'copyFile')
      .mockResolvedValue(undefined as never);
    const unlink = jest
      .spyOn(fs.promises, 'unlink')
      .mockResolvedValue(undefined as never);

    await expect(
      service.uploadAsset(
        7,
        'logo',
        {
          originalname: 'logo.png',
          mimetype: 'image/png',
          buffer: png,
          size: png.byteLength,
        } as Express.Multer.File,
        { id: 1, username: 'admin', fullname: 'Admin' },
        3,
      ),
    ).rejects.toThrow('Konfigurasi berubah');

    const destination = String(copyFile.mock.calls[0]?.[1]);
    expect(destination).toBeTruthy();
    expect(unlink.mock.calls.map(([file]) => String(file))).not.toContain(
      destination,
    );
    expect(
      unlink.mock.calls.every(([file]) => String(file).endsWith('.tmp')),
    ).toBe(true);
  });

  it('enqueues without worker keystore secrets when public signer metadata is ready', async () => {
    const configRow = {
      id: '00000000-0000-4000-8000-000000000003',
      sekolah_id: 7,
      app_name: 'Sekolah Uji',
      app_id: 'id.selanga.school.s7',
      version_name: '1.0.0',
      primary_color: '#075BCB',
      secondary_color: '#0F2155',
      logo_storage_name: null,
      icon_storage_name: null,
      logo_content_hash: null,
      icon_content_hash: null,
      signing_identity: null,
      signing_fingerprint: null,
      identity_locked_at: new Date(),
      next_version_code: 3,
      revision: 1,
    };
    const job = {
      id: '00000000-0000-4000-8000-000000000074',
      sekolah_id: 7,
      status: 'QUEUED',
      version_name: '1.0.0',
      version_code: 3,
      package_name: configRow.app_id,
      phase: 'QUEUED',
      error_safe: null,
      base_revision: 'source-revision',
      source_manifest: 'a'.repeat(64),
      artifact_size: null,
      artifact_sha256: null,
      signer_fingerprint: null,
      queued_at: new Date(),
      started_at: null,
      finished_at: null,
    };
    const tx = {
      $executeRaw: jest.fn().mockResolvedValue(1),
      $queryRaw: jest.fn().mockResolvedValue([
        { id: 7, name: 'Sekolah Uji', deletion_requested_at: null },
      ]),
      schoolAppConfig: {
        findUnique: jest.fn().mockResolvedValue(configRow),
        update: jest.fn().mockResolvedValue({}),
      },
      schoolAppBuild: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue(job),
      },
    };
    const prisma = {
      sekolah: {
        findUnique: jest.fn().mockResolvedValue({
          id: 7,
          uuid: '00000000-0000-4000-8000-000000000007',
          name: 'Sekolah Uji',
          site: { ssl: 'https://school.example.test', url: 'http://school.example.test' },
          primary_color: '#075BCB',
          secondary_color: '#0F2155',
        }),
      },
      schoolAppConfig: {
        upsert: jest.fn().mockResolvedValue(configRow),
      },
      schoolAppBuild: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
      $transaction: jest.fn(async (operation: any) => operation(tx)),
    } as unknown as PrismaService;
    const config = {
      get: jest.fn((key: string) => {
        if (key === 'MOBILE_APP_API_URL') return 'https://api.example.test';
        if (key === 'NODE_ENV') return 'test';
        if (key === 'SELANGA_SIGNING_IDENTITY') return 'selanga-test-signer';
        if (key === 'SELANGA_SIGNING_FINGERPRINT') return 'A'.repeat(64);
        return undefined;
      }),
    } as unknown as ConfigService;
    const service = new SchoolAppBuildsService(
      prisma,
      config,
      {
        create: jest.fn().mockResolvedValue({
          manifestHash: 'a'.repeat(64),
          fileCount: 1,
          baseRevision: 'source-revision',
        }),
        remove: jest.fn(),
      } as unknown as SourceSnapshotService,
      { write: jest.fn() } as unknown as AuditLogService,
    );

    const result = await service.enqueue(
      7,
      {
        expectedRevision: 1,
        requestKey: 'request-key-074-valid',
      },
      { id: 1, username: 'admin', fullname: 'Admin' },
    );

    expect(result.data.status).toBe('QUEUED');
    expect(JSON.stringify(result)).not.toMatch(
      /keystore|password|private.?key/i,
    );
    expect(tx.schoolAppBuild.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          snapshot: expect.objectContaining({
            apiOrigin: 'https://school.example.test/api',
            signingIdentity: 'selanga-test-signer',
            signingFingerprint: 'A'.repeat(64),
          }),
        }),
      }),
    );
    expect(
      (config.get as jest.Mock).mock.calls.some(
        ([key]) =>
          key === 'SELANGA_ANDROID_KEYSTORE_PATH' ||
          key === 'SELANGA_ANDROID_KEYSTORE_PASSWORD',
      ),
    ).toBe(false);
  });

  it('rejects malformed public signer fingerprints before creating a job', () => {
    const service = new SchoolAppBuildsService(
      {} as PrismaService,
      { get: jest.fn(() => undefined) } as unknown as ConfigService,
      {} as SourceSnapshotService,
      { write: jest.fn() } as unknown as AuditLogService,
    );

    expect(() =>
      (service as any).assertSigningMetadataReady({
        signing_identity: 'test-signer',
        signing_fingerprint: 'not-a-sha256',
      }),
    ).toThrow('fingerprint SHA-256');
  });
});
