import { ConfigService } from '@nestjs/config';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  ApkToolchainService,
  WorkerShutdownError,
} from './apk-toolchain.service';
import { MobileBuildWorkerService } from './mobile-build-worker.service';
import { SourceSnapshotService } from './source-snapshot.service';

it('hands a clean Linux checkout without generated Gradle wrappers to Flutter', async () => {
  const root = await fs.promises.mkdtemp(
    path.join(os.tmpdir(), 'selanga-clean-'),
  );
  const stop = new WorkerShutdownError();
  const key = path.join(root, 'test-key.jks');
  await fs.promises.writeFile(key, 'test-only-keystore');
  await fs.promises.mkdir(path.join(root, 'school-app-build-logs'));
  const platformDescriptor = Object.getOwnPropertyDescriptor(
    process,
    'platform',
  )!;
  Object.defineProperty(process, 'platform', {
    ...platformDescriptor,
    value: 'linux',
  });
  jest.replaceProperty(process, 'env', {
    ...process.env,
    ANDROID_HOME: '/opt/android-sdk',
    FLUTTER_ROOT: '/opt/flutter',
    SELANGA_ANDROID_KEYSTORE_PATH: key,
    SELANGA_ANDROID_KEYSTORE_PASSWORD: 'test-only',
    SELANGA_ANDROID_KEY_ALIAS: 'test-only',
    SELANGA_ANDROID_KEY_PASSWORD: 'test-only',
    SELANGA_SIGNING_IDENTITY: 'test-only',
    SELANGA_SIGNING_FINGERPRINT: 'A'.repeat(64),
  });
  const snapshots = {
    copyToWorkspace: jest.fn(async (_id: string, workspace: string) => {
      // A Git checkout includes properties, but Flutter generates gradlew/JAR.
      const wrapper = path.join(workspace, 'android', 'gradle', 'wrapper');
      await fs.promises.mkdir(wrapper, { recursive: true });
      await fs.promises.copyFile(
        path.resolve(
          process.cwd(),
          '../Mobile/android/gradle/wrapper/gradle-wrapper.properties',
        ),
        path.join(wrapper, 'gradle-wrapper.properties'),
      );
    }),
  };
  const toolchain = {
    runFlutterBuild: jest.fn(async ({ cwd }: { cwd: string }) => {
      await expect(
        fs.promises.access(path.join(cwd, 'android', 'gradlew')),
      ).rejects.toMatchObject({ code: 'ENOENT' });
      expect(
        await fs.promises.readFile(
          path.join(cwd, 'android', 'local.properties'),
          'utf8',
        ),
      ).toBe('sdk.dir=/opt/android-sdk\nflutter.sdk=/opt/flutter\n');
      // Stop at the toolchain boundary: no real APK or child process is needed.
      throw stop;
    }),
  };
  const prisma = {
    schoolAppBuild: {
      findFirst: jest.fn().mockResolvedValue({ id: 'clean-checkout' }),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    schoolDeletionJob: { findUnique: jest.fn().mockResolvedValue(null) },
  };
  const service = new MobileBuildWorkerService(
    prisma as unknown as PrismaService,
    {} as ConfigService,
    snapshots as unknown as SourceSnapshotService,
    toolchain as unknown as ApkToolchainService,
    {
      write: jest.fn().mockResolvedValue(undefined),
    } as unknown as AuditLogService,
  );
  // Confine all job directories to this test's temporary root.
  jest
    .spyOn(service as any, 'contained')
    .mockImplementation((base: unknown, name: unknown) =>
      path.join(root, path.basename(String(base)), String(name)),
    );
  jest.spyOn(service as any, 'prepareAssets').mockResolvedValue(undefined);
  try {
    await expect(
      (service as any).processJob(
        {
          id: 'clean-checkout',
          sekolah_id: 2,
          owner: 'test',
          source_manifest: 'manifest',
          snapshot: {
            schoolUuid: 'test-school',
            appId: 'com.example.school',
            appName: 'School',
            versionName: '1.0.0',
            versionCode: 1,
            primaryColor: '#075BCB',
            secondaryColor: '#0F2155',
            signingIdentity: 'test-only',
            signingFingerprint: 'A'.repeat(64),
          },
        },
        { query: jest.fn().mockResolvedValue({ rows: [{ held: true }] }) },
      ),
    ).rejects.toBe(stop);
    expect(toolchain.runFlutterBuild).toHaveBeenCalledTimes(1);
    expect(toolchain.runFlutterBuild).toHaveBeenCalledWith(
      expect.objectContaining({
        args: expect.arrayContaining(['build', 'apk', '--release']),
      }),
    );
  } finally {
    Object.defineProperty(process, 'platform', platformDescriptor);
    jest.restoreAllMocks();
    await fs.promises.rm(root, { recursive: true, force: true });
  }
});
