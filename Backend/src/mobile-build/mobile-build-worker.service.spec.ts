import { ConfigService } from '@nestjs/config';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { ApkToolchainService } from './apk-toolchain.service';
import {
  assertFileContentHash,
  MobileBuildWorkerService,
  TenantDeletionRequestedError,
} from './mobile-build-worker.service';
import { SourceSnapshotService } from './source-snapshot.service';
import { makeWorkspaceWritable } from './workspace-permissions';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { createHash } from 'node:crypto';

describe('MobileBuildWorkerService shutdown', () => {
  it('waits for the active run loop after asking the toolchain to stop', async () => {
    const toolchain = {
      shutdown: jest.fn().mockResolvedValue(undefined),
    } as unknown as ApkToolchainService;
    const service = new MobileBuildWorkerService(
      {} as PrismaService,
      {} as ConfigService,
      {} as SourceSnapshotService,
      toolchain,
      {} as AuditLogService,
    );
    let resolveRun!: () => void;
    (service as any).runLoopPromise = new Promise<void>((resolve) => {
      resolveRun = resolve;
    });
    let finished = false;
    const shutdown = service.shutdown().finally(() => {
      finished = true;
    });

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(toolchain.shutdown).toHaveBeenCalledTimes(1);
    expect(finished).toBe(false);

    resolveRun();
    await shutdown;
    expect(finished).toBe(true);
    expect((service as any).shuttingDown).toBe(true);
  });
});

describe('MobileBuildWorkerService school deletion cancellation', () => {
  it('stops only the build whose school has a persistent deletion job', async () => {
    const prisma = {
      schoolDeletionJob: {
        findUnique: jest.fn().mockResolvedValue({ id: 'deletion-job-1' }),
      },
    } as unknown as PrismaService;
    const service = new MobileBuildWorkerService(
      prisma,
      {} as ConfigService,
      {} as SourceSnapshotService,
      {} as ApkToolchainService,
      {} as AuditLogService,
    );

    await expect(
      (service as any).buildAbortReason('00000000-0000-4000-8000-000000000001'),
    ).resolves.toBeInstanceOf(TenantDeletionRequestedError);
  });
});

describe('MobileBuildWorkerService snapshot and asset integrity', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('marks the claimed job failed when its log cannot be created', async () => {
    const updateMany = jest.fn().mockResolvedValue({ count: 1 });
    const audit = { write: jest.fn().mockResolvedValue(undefined) };
    const service = new MobileBuildWorkerService(
      { schoolAppBuild: { updateMany } } as unknown as PrismaService,
      {} as ConfigService,
      {} as SourceSnapshotService,
      {} as ApkToolchainService,
      audit as unknown as AuditLogService,
    );
    jest.spyOn(fs.promises, 'rm').mockResolvedValue(undefined);
    jest.spyOn(fs.promises, 'mkdir').mockResolvedValue(undefined);
    jest.spyOn(fs.promises, 'writeFile').mockRejectedValue(
      Object.assign(new Error('permission denied'), { code: 'EACCES' }),
    );
    const append = jest.spyOn(fs.promises, 'appendFile');
    await (service as any).processJob({ id: 'job-permissions', owner: 'worker' }, {});
    expect(append).not.toHaveBeenCalled();
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: 'job-permissions', owner: 'worker', status: 'RUNNING' },
      data: expect.objectContaining({ status: 'FAILED', log_storage_name: null }),
    });
    expect(audit.write).toHaveBeenCalledTimes(1);
  });

  it('rejects a tenant asset whose bytes do not match the snapshot hash', async () => {
    const root = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), 'selanga-074-'),
    );
    try {
      const schoolA = path.join(root, 'school-a.png');
      const schoolB = path.join(root, 'school-b.png');
      await fs.promises.writeFile(schoolA, 'school-a');
      await fs.promises.writeFile(schoolB, 'school-b');
      const schoolAHash = createHash('sha256').update('school-a').digest('hex');

      await expect(
        assertFileContentHash(schoolA, schoolAHash, 'logo tenant'),
      ).resolves.toBeUndefined();
      await expect(
        assertFileContentHash(schoolB, schoolAHash, 'logo tenant'),
      ).rejects.toThrow('Integritas logo tenant berubah');
    } finally {
      await fs.promises.rm(root, { recursive: true, force: true });
    }
  });

  it('generates Linux Android SDK paths before compilation', async () => {
    const root = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), 'selanga-074-'),
    );
    const previous = {
      ANDROID_HOME: process.env.ANDROID_HOME,
      ANDROID_SDK_ROOT: process.env.ANDROID_SDK_ROOT,
      FLUTTER_ROOT: process.env.FLUTTER_ROOT,
    };
    try {
      process.env.ANDROID_HOME = '/opt/android-sdk';
      delete process.env.ANDROID_SDK_ROOT;
      process.env.FLUTTER_ROOT = '/opt/flutter';
      await fs.promises.mkdir(path.join(root, 'android'), { recursive: true });
      const service = new MobileBuildWorkerService(
        {} as PrismaService,
        {} as ConfigService,
        {} as SourceSnapshotService,
        {} as ApkToolchainService,
        {} as AuditLogService,
      );
      await (service as any).prepareAndroidProperties(root);

      expect(
        await fs.promises.readFile(
          path.join(root, 'android', 'local.properties'),
          'utf8',
        ),
      ).toBe('sdk.dir=/opt/android-sdk\nflutter.sdk=/opt/flutter\n');
    } finally {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
      await fs.promises.rm(root, { recursive: true, force: true });
    }
  });

  it('makes read-only copied workspace files writable before asset replacement', async () => {
    const root = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), 'selanga-074-'),
    );
    const sourceRoot = path.join(root, 'source');
    const workspace = path.join(root, 'workspace');
    const nested = path.join(workspace, 'android', 'app', 'src', 'main');
    const source = path.join(sourceRoot, 'icon.png');
    const target = path.join(nested, 'ic_launcher.png');
    try {
      await fs.promises.mkdir(sourceRoot, { recursive: true });
      await fs.promises.mkdir(nested, { recursive: true });
      await fs.promises.writeFile(source, 'original');
      await fs.promises.chmod(source, 0o444);
      await fs.promises.copyFile(source, target);

      await expect(
        fs.promises.writeFile(target, 'blocked'),
      ).rejects.toMatchObject({
        code: expect.stringMatching(/^(EACCES|EPERM)$/),
      });

      await makeWorkspaceWritable(workspace);
      await fs.promises.writeFile(target, 'replacement');

      expect(await fs.promises.readFile(target, 'utf8')).toBe('replacement');
      await expect(
        fs.promises.writeFile(source, 'blocked'),
      ).rejects.toMatchObject({
        code: expect.stringMatching(/^(EACCES|EPERM)$/),
      });
    } finally {
      await fs.promises.chmod(source, 0o644).catch(() => undefined);
      await fs.promises.chmod(target, 0o644).catch(() => undefined);
      await fs.promises.rm(root, { recursive: true, force: true });
    }
  });
});
