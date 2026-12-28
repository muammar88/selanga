import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AuditActorType,
  AuditOutcome,
  AuditScope,
  Prisma,
  SchoolAppBuildStatus,
} from '@prisma/client';
import { Client } from 'pg';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import sharp from 'sharp';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { acquireSchoolTenantWriteLock } from 'src/common/service/school-tenant-policy';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  ApkToolchainService,
  isWorkerFatalError,
  ProcessTerminationError,
  WorkerLockLostError,
} from './apk-toolchain.service';
import {
  SourceSnapshotIntegrityError,
  SourceSnapshotService,
} from './source-snapshot.service';
import {
  assertSignerSnapshot,
  normalizeFingerprint,
  resolveSigningRuntime,
} from './signing-runtime';
import { makeWorkspaceWritable } from './workspace-permissions';

const PRIVATE_ROOT = path.resolve(
  process.env.PRIVATE_STORAGE_ROOT?.trim() ||
    path.join(process.cwd(), 'private-storage'),
);
const CONFIG_ASSET_ROOT = path.join(PRIVATE_ROOT, 'school-app-config-assets');
const WORKSPACE_ROOT = path.join(PRIVATE_ROOT, 'app-build-workspaces');
const ARTIFACT_ROOT = path.join(PRIVATE_ROOT, 'school-app-build-artifacts');
const LOG_ROOT = path.join(PRIVATE_ROOT, 'school-app-build-logs');
const LOCK_KEY = 'selanga-apk-builder-v1';

export class TenantDeletionRequestedError extends Error {
  constructor() {
    super('Build dihentikan karena sekolah sedang dihapus');
    this.name = 'TenantDeletionRequestedError';
  }
}

export async function assertFileContentHash(
  filePath: string,
  expectedHash: string,
  label: string,
) {
  const content = await fs.promises.readFile(filePath);
  const actual = createHash('sha256').update(content).digest('hex');
  if (
    !/^[a-f0-9]{64}$/i.test(expectedHash) ||
    actual !== expectedHash.toLowerCase()
  ) {
    throw new Error(`Integritas ${label} berubah atau tidak sesuai snapshot`);
  }
}

@Injectable()
export class MobileBuildWorkerService {
  private readonly logger = new Logger(MobileBuildWorkerService.name);
  private shuttingDown = false;
  private runLoopPromise: Promise<void> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly snapshots: SourceSnapshotService,
    private readonly toolchain: ApkToolchainService,
    private readonly audit: AuditLogService,
  ) {}

  async run(lock: Client) {
    if (this.shuttingDown) return;
    await this.recoverInterruptedJobs(lock);
    while (!this.shuttingDown) {
      await this.assertLockHealthy(lock);
      const job = await this.claimNext();
      if (!job) {
        await new Promise((resolve) => setTimeout(resolve, 3_000));
        continue;
      }
      try {
        await this.processJob(job, lock);
      } catch (error) {
        if (isWorkerFatalError(error)) throw error;
        this.logger.error(
          `Loop worker gagal memproses ${job.id}: ${this.safeError(error)}`,
        );
      }
    }
  }

  async shutdown() {
    this.shuttingDown = true;
    await this.toolchain.shutdown();
    if (this.runLoopPromise) {
      try {
        await this.runLoopPromise;
      } catch (error) {
        if (error instanceof ProcessTerminationError) throw error;
      }
    }
  }

  private async recoverInterruptedJobs(lock: Client) {
    const interrupted = await this.prisma.schoolAppBuild.updateMany({
      where: { status: SchoolAppBuildStatus.RUNNING },
      data: {
        status: SchoolAppBuildStatus.INTERRUPTED,
        phase: 'INTERRUPTED',
        error_safe: 'Worker sebelumnya berhenti sebelum build selesai.',
        finished_at: new Date(),
      },
    });
    if (interrupted.count > 0) {
      this.logger.warn(
        `${interrupted.count} build RUNNING ditandai INTERRUPTED setelah lock global diperoleh`,
      );
    }
    if (!(await this.lockHealthy(lock))) {
      throw new Error('Lock global worker tidak tersedia');
    }
  }

  private async claimNext() {
    return this.prisma.$transaction(
      async (tx) => {
        const rows = await tx.$queryRaw<Array<{ id: string }>>`
          SELECT "id" FROM "SchoolAppBuild"
          WHERE "status" = 'QUEUED'::"SchoolAppBuildStatus"
          ORDER BY "queued_at" ASC, "id" ASC
          LIMIT 1
          FOR UPDATE SKIP LOCKED
        `;
        if (!rows[0]) return null;
        const owner = `${os.hostname()}:${process.pid}:${Date.now()}`;
        return tx.schoolAppBuild.update({
          where: { id: rows[0].id },
          data: {
            status: SchoolAppBuildStatus.RUNNING,
            owner,
            phase: 'PREPARING',
            started_at: new Date(),
            heartbeat_at: new Date(),
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  private async processJob(
    job: Awaited<ReturnType<MobileBuildWorkerService['claimNext']>> & {},
    lock: Client,
  ) {
    const workspace = this.contained(WORKSPACE_ROOT, job.id);
    const logName = `${job.id}.log`;
    const logPath = this.contained(LOG_ROOT, logName);
    let logBytes = 0;
    let lastPersist = 0;
    let publishedArtifact: string | null = null;
    let heartbeatTimer: NodeJS.Timeout | null = null;
    const maxLogBytes = 5 * 1024 * 1024;
    let logReady = false;

    const appendLog = async (text: string) => {
      const buffer = Buffer.from(text.endsWith('\n') ? text : `${text}\n`);
      if (logBytes >= maxLogBytes) return;
      const allowed = Buffer.from(
        buffer.subarray(0, Math.max(0, maxLogBytes - logBytes)),
      );
      await fs.promises.appendFile(logPath, allowed);
      logBytes += allowed.byteLength;
      const now = Date.now();
      if (now - lastPersist > 2_000) {
        lastPersist = now;
        await this.prisma.schoolAppBuild.updateMany({
          where: { id: job.id, status: SchoolAppBuildStatus.RUNNING },
          data: {
            heartbeat_at: new Date(),
            log_storage_name: logName,
            log_size: logBytes,
          },
        });
      }
    };

    try {
      await fs.promises.rm(workspace, { recursive: true, force: true });
      await fs.promises.mkdir(WORKSPACE_ROOT, { recursive: true });
      await fs.promises.mkdir(LOG_ROOT, { recursive: true });
      await fs.promises.mkdir(ARTIFACT_ROOT, { recursive: true });
      await fs.promises.writeFile(logPath, '', { flag: 'w' });
      logReady = true;
      const signingRuntime = resolveSigningRuntime(process.env);
      const snapshot = job.snapshot as Record<string, unknown>;
      const snapshotSchoolUuid =
        typeof snapshot.schoolUuid === 'string' ? snapshot.schoolUuid : '';
      if (!snapshotSchoolUuid) {
        throw new SourceSnapshotIntegrityError(
          'Identitas sekolah pada snapshot build tidak tersedia',
        );
      }
      const expectedManifestHash =
        typeof job.source_manifest === 'string' ? job.source_manifest : null;
      if (!expectedManifestHash) {
        throw new SourceSnapshotIntegrityError(
          'Hash manifest source job tidak tersedia',
        );
      }
      await this.assertJobMutable(job, snapshotSchoolUuid, lock);
      await this.snapshots.copyToWorkspace(
        job.id,
        workspace,
        expectedManifestHash,
      );
      await makeWorkspaceWritable(workspace);
      await this.prepareAssets(workspace, snapshot);
      await this.prepareAndroidProperties(workspace);
      // Flutter injects missing Gradle wrapper files and makes them executable.
      // A clean checkout does not contain generated android/gradlew or its JAR.
      await this.updatePhase(job.id, 'COMPILING', logName, logBytes);
      await this.assertJobMutable(job, snapshotSchoolUuid, lock);
      const environment = {
        ...process.env,
        SELANGA_APPLICATION_ID: String(snapshot.appId),
        SELANGA_APP_NAME: String(snapshot.appName),
        SELANGA_VERSION_NAME: String(snapshot.versionName),
        SELANGA_VERSION_CODE: String(snapshot.versionCode),
      };
      const primary = this.argb(String(snapshot.primaryColor));
      const secondary = this.argb(String(snapshot.secondaryColor));
      assertSignerSnapshot(signingRuntime, snapshot);
      heartbeatTimer = setInterval(() => {
        void this.prisma.schoolAppBuild
          .updateMany({
            where: {
              id: job.id,
              status: SchoolAppBuildStatus.RUNNING,
              owner: job.owner,
            },
            data: {
              heartbeat_at: new Date(),
              log_size: logBytes,
            },
          })
          .catch(() => undefined);
      }, 15_000);
      await this.toolchain.runFlutterBuild({
        cwd: workspace,
        args: [
          'build',
          'apk',
          '--release',
          `--build-name=${String(snapshot.versionName)}`,
          `--build-number=${String(snapshot.versionCode)}`,
          `--dart-define=APP_NAME=${String(snapshot.appName)}`,
          `--dart-define=API_URL=${String(snapshot.apiOrigin)}`,
          `--dart-define=SCHOOL_UUID=${String(snapshot.schoolUuid)}`,
          `--dart-define=PRIMARY_COLOR=${primary}`,
          `--dart-define=SECONDARY_COLOR=${secondary}`,
        ],
        env: environment,
        onOutput: (text) => void appendLog(text).catch(() => undefined),
        lockHealthy: () => this.lockHealthy(lock),
        abortCheck: () => this.buildAbortReason(snapshotSchoolUuid),
      });

      await this.updatePhase(job.id, 'VERIFYING', logName, logBytes);
      await this.assertJobMutable(job, snapshotSchoolUuid, lock);
      const apkPath = path.join(
        workspace,
        'build',
        'app',
        'outputs',
        'flutter-apk',
        'app-release.apk',
      );
      const stats = await fs.promises.stat(apkPath);
      if (!stats.isFile() || stats.size < 1024) {
        throw new Error('APK hasil build tidak valid');
      }
      const metadata = await this.toolchain.inspectApk(
        apkPath,
        () => this.lockHealthy(lock),
        () => this.buildAbortReason(snapshotSchoolUuid),
      );
      if (
        metadata.packageName !== snapshot.appId ||
        metadata.versionCode !== snapshot.versionCode ||
        metadata.versionName !== snapshot.versionName ||
        metadata.applicationLabel !== snapshot.appName
      ) {
        throw new Error('Identitas APK tidak sesuai snapshot build');
      }
      const expectedFingerprint = signingRuntime.fingerprint;
      if (
        expectedFingerprint &&
        normalizeFingerprint(metadata.signerFingerprint ?? '') !==
          expectedFingerprint
      ) {
        throw new Error('Signer APK tidak sesuai identitas yang dikunci');
      }

      const content = await fs.promises.readFile(apkPath);
      const checksum = createHash('sha256').update(content).digest('hex');
      await this.assertJobMutable(job, snapshotSchoolUuid, lock);
      const artifactName = `${job.id}.apk`;
      const staging = this.contained(ARTIFACT_ROOT, `${artifactName}.tmp`);
      const final = this.contained(ARTIFACT_ROOT, artifactName);
      await fs.promises.writeFile(staging, content, { flag: 'wx' });
      await fs.promises.rename(staging, final);
      publishedArtifact = final;
      await this.assertLockHealthy(lock);

      const completed = await this.prisma.$transaction(async (tx) => {
        await this.assertLockHealthy(lock);
        await acquireSchoolTenantWriteLock(tx, job.sekolah_id);
        const deletion = await tx.schoolDeletionJob.findUnique({
          where: { school_uuid: snapshotSchoolUuid },
          select: { id: true },
        });
        const school = await tx.sekolah.findUnique({
          where: { id: job.sekolah_id },
          select: { deletion_requested_at: true },
        });
        if (deletion || !school || school.deletion_requested_at) {
          throw new TenantDeletionRequestedError();
        }
        const owned = await tx.schoolAppBuild.findFirst({
          where: {
            id: job.id,
            status: SchoolAppBuildStatus.RUNNING,
            owner: job.owner,
          },
          select: { id: true },
        });
        if (!owned) {
          throw new Error('Kepemilikan build berubah sebelum publikasi');
        }
        const oldArtifacts = await tx.schoolAppBuild.findMany({
          where: {
            sekolah_id: job.sekolah_id,
            status: SchoolAppBuildStatus.COMPLETED,
            id: { not: job.id },
            artifact_storage_name: { not: null },
          },
          select: { id: true, artifact_storage_name: true },
        });
        const updated = await tx.schoolAppBuild.updateMany({
          where: {
            id: job.id,
            status: SchoolAppBuildStatus.RUNNING,
            owner: job.owner,
          },
          data: {
            status: SchoolAppBuildStatus.COMPLETED,
            phase: 'COMPLETED',
            artifact_storage_name: artifactName,
            artifact_size: content.byteLength,
            artifact_sha256: checksum,
            signer_fingerprint: metadata.signerFingerprint,
            log_storage_name: logName,
            log_size: logBytes,
            heartbeat_at: new Date(),
            finished_at: new Date(),
            error_safe: null,
          },
        });
        if (updated.count !== 1) {
          throw new Error('Kepemilikan build berubah sebelum publikasi');
        }
        await tx.schoolAppBuild.updateMany({
          where: {
            sekolah_id: job.sekolah_id,
            status: SchoolAppBuildStatus.COMPLETED,
            id: { not: job.id },
          },
          data: {
            artifact_storage_name: null,
            artifact_size: null,
            artifact_sha256: null,
          },
        });
        for (const oldArtifact of oldArtifacts) {
          if (oldArtifact.artifact_storage_name) {
            await fs.promises
              .unlink(this.contained(ARTIFACT_ROOT, oldArtifact.artifact_storage_name))
              .catch(() => undefined);
          }
        }
        await this.audit.write(
          {
            scope: AuditScope.ADMINISTRATOR,
            actorType: AuditActorType.ADMINISTRATOR,
            actorId: job.requested_by_admin_id,
            actorName: null,
            outcome: AuditOutcome.SUCCESS,
            action: 'APP_BUILD_COMPLETED',
            module: 'Build Aplikasi Sekolah',
            description: `Build aplikasi selesai untuk sekolah #${job.sekolah_id}`,
            sekolahId: job.sekolah_id,
            targetType: 'SCHOOL_APP_BUILD',
            targetId: job.id,
            metadata: {
              versionName: job.version_name,
              versionCode: job.version_code,
              checksum,
              signerFingerprint: metadata.signerFingerprint,
            },
          },
          tx,
        );
        return true;
      });
      if (!completed) throw new Error('Build tidak dapat dipublikasikan');
      void appendLog('Build dan verifikasi APK selesai.');
    } catch (error) {
      const safeMessage = this.safeError(error);
      if (publishedArtifact) {
        await fs.promises.unlink(publishedArtifact).catch(() => undefined);
      }
      if (isWorkerFatalError(error)) throw error;
      if (logReady) {
        await appendLog(`Build gagal: ${safeMessage}`).catch(() =>
          this.logger.error(`Log kegagalan build ${job.id} tidak dapat ditulis`),
        );
      }
      await this.prisma.schoolAppBuild.updateMany({
        where: {
          id: job.id,
          status: SchoolAppBuildStatus.RUNNING,
          owner: job.owner,
        },
        data: {
          status: SchoolAppBuildStatus.FAILED,
          phase: 'FAILED',
          error_safe: safeMessage,
          log_storage_name: logReady ? logName : null,
          log_size: logBytes,
          heartbeat_at: new Date(),
          finished_at: new Date(),
        },
      });
      await this.audit
        .write({
          scope: AuditScope.ADMINISTRATOR,
          actorType: AuditActorType.ADMINISTRATOR,
          actorId: job.requested_by_admin_id,
          actorName: null,
          outcome: AuditOutcome.FAILED,
          action: 'APP_BUILD_FAILED',
          module: 'Build Aplikasi Sekolah',
          description: `Build aplikasi gagal untuk sekolah #${job.sekolah_id}`,
          sekolahId: job.sekolah_id,
          targetType: 'SCHOOL_APP_BUILD',
          targetId: job.id,
          metadata: {
            versionName: job.version_name,
            versionCode: job.version_code,
            reason: safeMessage,
          },
        })
        .catch(() => undefined);
      this.logger.error(`Build ${job.id} gagal: ${safeMessage}`);
    } finally {
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      await fs.promises.rm(workspace, { recursive: true, force: true });
    }
  }

  private async assertJobMutable(
    job: {
      id: string;
      sekolah_id: number;
      owner: string | null;
    },
    schoolUuid: string,
    lock: Client,
  ) {
    await this.assertLockHealthy(lock);
    const deletion = await this.prisma.schoolDeletionJob.findUnique({
      where: { school_uuid: schoolUuid },
      select: { id: true },
    });
    if (deletion) throw new TenantDeletionRequestedError();
    const owned = await this.prisma.schoolAppBuild.findFirst({
      where: {
        id: job.id,
        sekolah_id: job.sekolah_id,
        status: SchoolAppBuildStatus.RUNNING,
        owner: job.owner ?? undefined,
      },
      select: { id: true },
    });
    if (!owned) {
      throw new Error('Kepemilikan job build berubah sebelum publikasi');
    }
  }

  private async buildAbortReason(schoolUuid: string) {
    const deletion = await this.prisma.schoolDeletionJob.findUnique({
      where: { school_uuid: schoolUuid },
      select: { id: true },
    });
    return deletion ? new TenantDeletionRequestedError() : null;
  }

  private async prepareAssets(
    workspace: string,
    snapshot: Record<string, unknown>,
  ) {
    const logoName =
      typeof snapshot.logoStorageName === 'string'
        ? snapshot.logoStorageName
        : null;
    const iconName =
      typeof snapshot.iconStorageName === 'string'
        ? snapshot.iconStorageName
        : null;
    const defaultLogo = path.join(
      workspace,
      'assets',
      'images',
      'selanga_logo.png',
    );
    const tenantLogo = path.join(
      workspace,
      'assets',
      'images',
      'tenant_logo.png',
    );
    const logoSource = logoName
      ? this.contained(CONFIG_ASSET_ROOT, logoName)
      : defaultLogo;
    if (logoName) {
      const expectedLogoHash =
        typeof snapshot.logoContentHash === 'string'
          ? snapshot.logoContentHash
          : '';
      if (!expectedLogoHash) {
        throw new Error('Hash aset logo tenant tidak tersedia pada snapshot');
      }
      await assertFileContentHash(logoSource, expectedLogoHash, 'logo tenant');
    }
    await fs.promises.copyFile(logoSource, tenantLogo);

    const iconSource = iconName
      ? this.contained(CONFIG_ASSET_ROOT, iconName)
      : logoSource;
    if (iconName) {
      const expectedIconHash =
        typeof snapshot.iconContentHash === 'string'
          ? snapshot.iconContentHash
          : '';
      if (!expectedIconHash) {
        throw new Error('Hash aset ikon tenant tidak tersedia pada snapshot');
      }
      await assertFileContentHash(iconSource, expectedIconHash, 'ikon tenant');
    }
    const densities = [
      ['mipmap-mdpi', 48],
      ['mipmap-hdpi', 72],
      ['mipmap-xhdpi', 96],
      ['mipmap-xxhdpi', 144],
      ['mipmap-xxxhdpi', 192],
    ] as const;
    for (const [directory, size] of densities) {
      const output = path.join(
        workspace,
        'android',
        'app',
        'src',
        'main',
        'res',
        directory,
        'ic_launcher.png',
      );
      await fs.promises.mkdir(path.dirname(output), { recursive: true });
      await sharp(iconSource)
        .resize(size, size, { fit: 'cover' })
        .png()
        .toFile(output);
    }

    const res = path.join(workspace, 'android', 'app', 'src', 'main', 'res');
    await fs.promises.mkdir(path.join(res, 'drawable'), { recursive: true });
    await sharp(iconSource)
      .resize(432, 432, { fit: 'contain', background: '#00000000' })
      .png()
      .toFile(path.join(res, 'drawable', 'ic_launcher_foreground.png'));
    await fs.promises.mkdir(path.join(res, 'values'), { recursive: true });
    await fs.promises.writeFile(
      path.join(res, 'values', 'selanga_colors.xml'),
      `<resources><color name="ic_launcher_background">${String(snapshot.secondaryColor)}</color></resources>`,
    );
    await fs.promises.mkdir(path.join(res, 'mipmap-anydpi-v26'), {
      recursive: true,
    });
    await fs.promises.writeFile(
      path.join(res, 'mipmap-anydpi-v26', 'ic_launcher.xml'),
      '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">' +
        '<background android:drawable="@color/ic_launcher_background"/>' +
        '<foreground android:drawable="@drawable/ic_launcher_foreground"/>' +
        '</adaptive-icon>',
    );
  }

  private async prepareAndroidProperties(workspace: string) {
    const androidHome =
      process.env.ANDROID_HOME?.trim() || process.env.ANDROID_SDK_ROOT?.trim();
    const flutterRoot = process.env.FLUTTER_ROOT?.trim();
    if (!androidHome || !flutterRoot) {
      throw new Error(
        'ANDROID_HOME/ANDROID_SDK_ROOT dan FLUTTER_ROOT wajib tersedia pada builder',
      );
    }
    const localProperties = [
      `sdk.dir=${this.escapePropertiesValue(androidHome)}`,
      `flutter.sdk=${this.escapePropertiesValue(flutterRoot)}`,
      '',
    ].join('\n');
    await fs.promises.writeFile(
      path.join(workspace, 'android', 'local.properties'),
      localProperties,
      { mode: 0o600 },
    );
  }

  private async updatePhase(
    id: string,
    phase: string,
    logName: string,
    logBytes: number,
  ) {
    await this.prisma.schoolAppBuild.updateMany({
      where: { id, status: SchoolAppBuildStatus.RUNNING },
      data: {
        phase,
        heartbeat_at: new Date(),
        log_storage_name: logName,
        log_size: logBytes,
      },
    });
  }

  private async lockHealthy(lock: Client) {
    try {
      const result = await lock.query<{ held: boolean }>(
        `SELECT EXISTS (
          SELECT 1 FROM pg_locks
          WHERE pid = pg_backend_pid() AND locktype = 'advisory' AND granted
        ) AS held`,
      );
      return result.rows[0]?.held === true;
    } catch {
      return false;
    }
  }

  private async assertLockHealthy(lock: Client) {
    if (!(await this.lockHealthy(lock))) {
      throw new WorkerLockLostError();
    }
  }

  private async acquireGlobalLock() {
    const client = new Client({
      connectionString: process.env.DATABASE_URL,
    });
    await client.connect();
    await client.query('SET statement_timeout = 5000');
    client.on('error', (error) => {
      this.logger.error(
        `Koneksi lock worker terputus: ${this.safeError(error)}`,
      );
    });
    const result = await client.query<{ acquired: boolean }>(
      'SELECT pg_try_advisory_lock(hashtext($1)) AS acquired',
      [LOCK_KEY],
    );
    if (!result.rows[0]?.acquired) {
      await client.end();
      return null;
    }
    return client;
  }

  async bootstrap() {
    const lock = await this.acquireGlobalLock();
    if (!lock) {
      throw new Error('Worker APK lain sedang aktif; worker ini berhenti');
    }
    try {
      this.runLoopPromise = this.run(lock);
      await this.runLoopPromise;
    } catch (error) {
      if (error instanceof ProcessTerminationError) {
        this.logger.error(
          `${error.message}. Worker menahan lock dan berhenti mengambil job baru sampai operator memastikan process tree berhenti.`,
        );
        await new Promise<never>(() => undefined);
      }
      throw error;
    } finally {
      try {
        await lock.query('SELECT pg_advisory_unlock(hashtext($1))', [LOCK_KEY]);
      } catch {
        // Koneksi yang hilang otomatis melepas advisory lock sisi server.
      } finally {
        await lock.end().catch(() => undefined);
      }
    }
  }

  private argb(hex: string) {
    if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) {
      throw new Error('Warna build tidak valid');
    }
    return Number.parseInt(`FF${hex.slice(1)}`, 16).toString();
  }

  private escapePropertiesValue(value: string) {
    return value.replace(/\\/g, '\\\\').replace(/[\r\n]/g, '');
  }

  private safeError(error: unknown) {
    if (!(error instanceof Error)) return 'Build gagal';
    return error.message
      .replace(/[A-Za-z]:\\[^\s]+/g, '[path]')
      .replace(/(password|secret|token)=[^\s]+/gi, '$1=****')
      .slice(0, 500);
  }

  private contained(root: string, name: string) {
    const resolvedRoot = path.resolve(root);
    const target = path.resolve(resolvedRoot, name);
    if (!target.startsWith(`${resolvedRoot}${path.sep}`)) {
      throw new Error('Path worker tidak valid');
    }
    return target;
  }
}
