import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AuditActorType,
  AuditOutcome,
  AuditScope,
  Prisma,
  SchoolAppBuildStatus,
} from '@prisma/client';
import { createHash, randomUUID } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import sharp from 'sharp';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { lockWritableSchool } from 'src/common/service/school-tenant-policy';
import { PrismaService } from 'src/prisma/prisma.service';
import { SourceSnapshotService } from 'src/mobile-build/source-snapshot.service';
import {
  EnqueueSchoolAppBuildDto,
  FindSchoolAppBuildsDto,
  UpdateSchoolAppConfigDto,
} from './dto/school-app-build.dto';

type Actor = { id: number; username: string; fullname: string };
type AssetType = 'logo' | 'icon';

const PRIVATE_ROOT = path.resolve(
  process.env.PRIVATE_STORAGE_ROOT?.trim() ||
    path.join(process.cwd(), 'private-storage'),
);
const CONFIG_ASSET_ROOT = path.join(PRIVATE_ROOT, 'school-app-config-assets');
const BUILD_ARTIFACT_ROOT = path.join(PRIVATE_ROOT, 'school-app-build-artifacts');
const BUILD_LOG_ROOT = path.join(PRIVATE_ROOT, 'school-app-build-logs');

@Injectable()
export class SchoolAppBuildsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly snapshots: SourceSnapshotService,
    private readonly audit: AuditLogService,
  ) {}

  async getConfig(sekolahId: number) {
    const school = await this.requireSchool(sekolahId);
    const config = await this.ensureConfig(school);
    return { data: this.toConfigDto(config) };
  }

  async updateConfig(
    sekolahId: number,
    dto: UpdateSchoolAppConfigDto,
    actor: Actor,
  ) {
    const school = await this.requireSchool(sekolahId);
    await this.ensureConfig(school);
    return this.prisma.$transaction(async (tx) => {
      await lockWritableSchool(tx, sekolahId);
      const current = await tx.schoolAppConfig.findUnique({
        where: { sekolah_id: sekolahId },
      });
      if (!current) throw new NotFoundException('Konfigurasi tidak ditemukan');
      if (current.revision !== dto.revision) {
        throw new ConflictException({
          message:
            'Konfigurasi berubah di tab lain. Muat ulang sebelum menyimpan.',
          reason_code: 'APP_CONFIG_REVISION_STALE',
        });
      }
      const updated = await tx.schoolAppConfig.update({
        where: { sekolah_id: sekolahId },
        data: {
          app_name: dto.appName,
          version_name: dto.versionName,
          primary_color: dto.primaryColor.toUpperCase(),
          secondary_color: dto.secondaryColor.toUpperCase(),
          revision: { increment: 1 },
        },
      });
      await this.audit.write(
        {
          scope: AuditScope.ADMINISTRATOR,
          actorType: AuditActorType.ADMINISTRATOR,
          actorId: actor.id,
          actorName: actor.fullname,
          outcome: AuditOutcome.SUCCESS,
          action: 'APP_CONFIG_UPDATED',
          module: 'Build Aplikasi Sekolah',
          description: `Memperbarui konfigurasi aplikasi ${school.name ?? `#${school.id}`}`,
          sekolahId: school.id,
          targetType: 'SCHOOL_APP_CONFIG',
          targetId: updated.id,
          metadata: {
            revision: updated.revision,
            appName: updated.app_name,
            versionName: updated.version_name,
          },
        },
        tx,
      );
      return { data: this.toConfigDto(updated) };
    });
  }

  async uploadAsset(
    sekolahId: number,
    type: AssetType,
    file: Express.Multer.File | undefined,
    actor: Actor,
    expectedRevision?: number,
  ) {
    if (!file) throw new BadRequestException('Berkas wajib diunggah');
    if (file.size > 2 * 1024 * 1024) {
      throw new BadRequestException('Ukuran berkas maksimal 2 MB');
    }
    const school = await this.requireSchool(sekolahId);
    await this.ensureConfig(school);

    let normalized: Buffer;
    try {
      normalized = await sharp(file.buffer, {
        limitInputPixels: 16_777_216,
      })
        .resize(512, 512, { fit: 'contain', withoutEnlargement: false })
        .png()
        .toBuffer();
    } catch {
      throw new BadRequestException('Aset gambar tidak valid');
    }
    const directory = this.contained(CONFIG_ASSET_ROOT, String(sekolahId));
    const contentHash = createHash('sha256').update(normalized).digest('hex');
    const storageName = path.join(String(sekolahId), `${type}-${contentHash}.png`);
    const destination = this.contained(CONFIG_ASSET_ROOT, storageName);
    const temp = `${destination}.${randomUUID()}.tmp`;

    let updated: Awaited<
      ReturnType<PrismaService['schoolAppConfig']['update']>
    >;
    updated = await this.prisma.$transaction(async (tx) => {
      await lockWritableSchool(tx, sekolahId);
      const config = await tx.schoolAppConfig.findUnique({
        where: { sekolah_id: sekolahId },
      });
      if (!config) throw new NotFoundException('Konfigurasi tidak ditemukan');
      if (
        expectedRevision !== undefined &&
        expectedRevision !== config.revision
      ) {
        throw new ConflictException({
          message: 'Konfigurasi berubah. Muat ulang lalu coba lagi.',
          reason_code: 'APP_CONFIG_REVISION_STALE',
        });
      }
      await fs.promises.mkdir(directory, { recursive: true });
      try {
        await fs.promises.writeFile(temp, normalized, { flag: 'wx' });
        try {
          await fs.promises.copyFile(
            temp,
            destination,
            fs.constants.COPYFILE_EXCL,
          );
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
        }
      } finally {
        await fs.promises.unlink(temp).catch(() => undefined);
      }
      const result = await tx.schoolAppConfig.update({
        where: { sekolah_id: sekolahId },
        data: {
          ...(type === 'logo'
            ? {
                logo_storage_name: storageName.split(path.sep).join('/'),
                logo_content_hash: contentHash,
              }
            : {
                icon_storage_name: storageName.split(path.sep).join('/'),
                icon_content_hash: contentHash,
              }),
          revision: { increment: 1 },
        },
      });
      await this.audit.write(
        {
          scope: AuditScope.ADMINISTRATOR,
          actorType: AuditActorType.ADMINISTRATOR,
          actorId: actor.id,
          actorName: actor.fullname,
          outcome: AuditOutcome.SUCCESS,
          action: 'APP_CONFIG_ASSET_UPDATED',
          module: 'Build Aplikasi Sekolah',
          description: `Memperbarui ${type} aplikasi ${school.name ?? `#${school.id}`}`,
          sekolahId: school.id,
          targetType: 'SCHOOL_APP_CONFIG',
          targetId: result.id,
          metadata: { type, contentHash, revision: result.revision },
        },
        tx,
      );
      return result;
    });
    return { data: this.toConfigDto(updated) };
  }

  async getAsset(sekolahId: number, type: AssetType) {
    const config = await this.prisma.schoolAppConfig.findUnique({
      where: { sekolah_id: sekolahId },
    });
    const storageName =
      type === 'logo' ? config?.logo_storage_name : config?.icon_storage_name;
    if (!storageName) throw new NotFoundException('Aset belum diunggah');
    const filePath = this.contained(CONFIG_ASSET_ROOT, storageName);
    await fs.promises.access(filePath, fs.constants.R_OK);
    return { path: filePath, mimeType: 'image/png' };
  }

  async enqueue(
    sekolahId: number,
    dto: EnqueueSchoolAppBuildDto,
    actor: Actor,
  ) {
    const school = await this.requireSchool(sekolahId);
    const config = await this.ensureConfig(school);
    const apiOrigin = this.mobileApiOrigin(school.site);
    const payloadHash = createHash('sha256')
      .update(
        JSON.stringify({
          sekolahId,
          expectedRevision: dto.expectedRevision,
          requestKey: dto.requestKey,
        }),
      )
      .digest('hex');

    const replay = await this.prisma.schoolAppBuild.findUnique({
      where: {
        sekolah_id_request_key: {
          sekolah_id: sekolahId,
          request_key: dto.requestKey,
        },
      },
    });
    if (replay) {
      if (replay.request_payload_hash !== payloadHash) {
        throw new ConflictException(
          'Request key sudah digunakan dengan payload berbeda',
        );
      }
      return { data: this.toBuildDto(replay) };
    }
    if (config.revision !== dto.expectedRevision) {
      throw new ConflictException({
        message:
          'Konfigurasi berubah. Muat ulang sebelum memulai build.',
        reason_code: 'APP_CONFIG_REVISION_STALE',
      });
    }
    this.assertSigningMetadataReady(config);
    await this.assertBuildAssetsReady(config);

    const jobId = randomUUID();
    const source = await this.snapshots.create(jobId);
    try {
      const job = await this.prisma.$transaction(
        async (tx) => {
          await lockWritableSchool(tx, sekolahId);
          const current = await tx.schoolAppConfig.findUnique({
            where: { sekolah_id: sekolahId },
          });
          if (!current || current.revision !== dto.expectedRevision) {
            throw new ConflictException({
              message:
                'Konfigurasi berubah. Muat ulang sebelum memulai build.',
              reason_code: 'APP_CONFIG_REVISION_STALE',
            });
          }
          this.assertSigningMetadataReady(current);
          await this.assertBuildAssetsReady(current);
          const active = await tx.schoolAppBuild.findFirst({
            where: {
              sekolah_id: sekolahId,
              status: { in: ['QUEUED', 'RUNNING'] },
            },
            select: { id: true },
          });
          if (active) {
            throw new ConflictException({
              message: 'Sekolah ini masih memiliki build aktif atau antre.',
              reason_code: 'APP_BUILD_ACTIVE',
              activeJobId: active.id,
            });
          }

          const versionCode = current.next_version_code;
          const snapshot = {
            schoolId: school.id,
            schoolUuid: school.uuid,
            schoolName: school.name,
            appName: current.app_name,
            appId: current.app_id,
            versionName: current.version_name,
            versionCode,
            primaryColor: current.primary_color,
            secondaryColor: current.secondary_color,
            apiOrigin,
            logoStorageName: current.logo_storage_name,
            iconStorageName: current.icon_storage_name,
            logoContentHash: current.logo_content_hash,
            iconContentHash: current.icon_content_hash,
            signingIdentity: this.signingMetadata(current)!.identity,
            signingFingerprint: this.signingMetadata(current)!.fingerprint,
            sourceManifestHash: source.manifestHash,
            sourceFileCount: source.fileCount,
            baseRevision: source.baseRevision,
          };
          await tx.schoolAppConfig.update({
            where: { sekolah_id: sekolahId },
            data: { next_version_code: { increment: 1 } },
          });
          const created = await tx.schoolAppBuild.create({
            data: {
              id: jobId,
              sekolah_id: sekolahId,
              requested_by_admin_id: actor.id,
              request_key: dto.requestKey,
              request_payload_hash: payloadHash,
              snapshot,
              base_revision: source.baseRevision,
              source_manifest: source.manifestHash,
              version_name: current.version_name,
              version_code: versionCode,
              package_name: current.app_id,
            },
          });
          await this.audit.write(
            {
              scope: AuditScope.ADMINISTRATOR,
              actorType: AuditActorType.ADMINISTRATOR,
              actorId: actor.id,
              actorName: actor.fullname,
              outcome: AuditOutcome.SUCCESS,
              action: 'APP_BUILD_QUEUED',
              module: 'Build Aplikasi Sekolah',
              description: `Mengantrekan build aplikasi ${school.name ?? `#${school.id}`}`,
              sekolahId: school.id,
              targetType: 'SCHOOL_APP_BUILD',
              targetId: jobId,
              metadata: {
                versionName: current.version_name,
                versionCode,
                sourceManifestHash: source.manifestHash,
              },
            },
            tx,
          );
          return created;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
      return { data: this.toBuildDto(job) };
    } catch (error) {
      await this.snapshots.remove(jobId);
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing = await this.prisma.schoolAppBuild.findUnique({
          where: {
            sekolah_id_request_key: {
              sekolah_id: sekolahId,
              request_key: dto.requestKey,
            },
          },
        });
        if (existing && existing.request_payload_hash === payloadHash) {
          return { data: this.toBuildDto(existing) };
        }
        const active = await this.prisma.schoolAppBuild.findFirst({
          where: {
            sekolah_id: sekolahId,
            status: { in: ['QUEUED', 'RUNNING'] },
          },
        });
        if (active) {
          throw new ConflictException({
            message: 'Sekolah ini masih memiliki build aktif atau antre.',
            reason_code: 'APP_BUILD_ACTIVE',
            activeJobId: active.id,
          });
        }
      }
      throw error;
    }
  }

  async list(sekolahId: number, query: FindSchoolAppBuildsDto) {
    await this.requireSchool(sekolahId);
    const where = { sekolah_id: sekolahId };
    const [list, total, active, lastSuccessful] = await this.prisma.$transaction([
      this.prisma.schoolAppBuild.findMany({
        where,
        orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.schoolAppBuild.count({ where }),
      this.prisma.schoolAppBuild.findFirst({
        where: {
          sekolah_id: sekolahId,
          status: { in: ['QUEUED', 'RUNNING'] },
        },
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.schoolAppBuild.findFirst({
        where: {
          sekolah_id: sekolahId,
          status: SchoolAppBuildStatus.COMPLETED,
        },
        orderBy: { finished_at: 'desc' },
      }),
    ]);
    return {
      data: {
        list: list.map((job) => this.toBuildDto(job)),
        total,
        page: query.page,
        limit: query.limit,
        active: active ? this.toBuildDto(active) : null,
        lastSuccessful: lastSuccessful
          ? this.toBuildDto(lastSuccessful)
          : null,
      },
    };
  }

  async findOne(sekolahId: number, jobId: string) {
    const job = await this.prisma.schoolAppBuild.findFirst({
      where: { id: jobId, sekolah_id: sekolahId },
    });
    if (!job) throw new NotFoundException('Build tidak ditemukan');
    return { data: this.toBuildDto(job) };
  }

  async logs(sekolahId: number, jobId: string, cursor = 0, limit = 50) {
    const job = await this.prisma.schoolAppBuild.findFirst({
      where: { id: jobId, sekolah_id: sekolahId },
      select: { log_storage_name: true },
    });
    if (!job) throw new NotFoundException('Build tidak ditemukan');
    if (!job.log_storage_name) {
      return { data: { lines: [], nextCursor: cursor, terminal: false } };
    }
    const filePath = this.contained(BUILD_LOG_ROOT, job.log_storage_name);
    let content = '';
    try {
      content = await fs.promises.readFile(filePath, 'utf8');
    } catch {
      return { data: { lines: [], nextCursor: cursor, terminal: false } };
    }
    const lines = content.split(/\r?\n/);
    const selected = lines.slice(cursor, cursor + limit);
    return {
      data: {
        lines: selected,
        nextCursor: cursor + selected.length,
        terminal: ['COMPLETED', 'FAILED', 'INTERRUPTED'].includes(
          (await this.prisma.schoolAppBuild.findUnique({
            where: { id: jobId },
            select: { status: true },
          }))?.status ?? '',
        ),
      },
    };
  }

  async getApk(sekolahId: number, jobId: string) {
    const job = await this.prisma.schoolAppBuild.findFirst({
      where: {
        id: jobId,
        sekolah_id: sekolahId,
        status: SchoolAppBuildStatus.COMPLETED,
      },
      select: {
        artifact_storage_name: true,
        package_name: true,
        version_name: true,
        version_code: true,
      },
    });
    if (!job?.artifact_storage_name) {
      throw new NotFoundException('APK sukses tidak tersedia');
    }
    const filePath = this.contained(
      BUILD_ARTIFACT_ROOT,
      job.artifact_storage_name,
    );
    await fs.promises.access(filePath, fs.constants.R_OK);
    return {
      path: filePath,
      filename: `${job.package_name ?? 'selanga'}-${job.version_name}-${job.version_code}.apk`,
    };
  }

  private async ensureConfig(school: {
    id: number;
    uuid: string;
    name: string | null;
    primary_color: string | null;
    secondary_color: string | null;
  }) {
    return this.prisma.schoolAppConfig.upsert({
      where: { sekolah_id: school.id },
      create: {
        sekolah_id: school.id,
        app_name: school.name?.trim() || 'Selanga Mobile',
        app_id: `id.selanga.school.s${school.uuid.replace(/-/g, '')}`,
        version_name: '1.0.0',
        primary_color: this.normalizeColor(school.primary_color, '#075BCB'),
        secondary_color: this.normalizeColor(
          school.secondary_color,
          '#0F2155',
        ),
        signing_identity: this.config.get<string>('SELANGA_SIGNING_IDENTITY'),
        signing_fingerprint: this.config.get<string>(
          'SELANGA_SIGNING_FINGERPRINT',
        ),
        identity_locked_at: new Date(),
      },
      update: {},
    });
  }

  private async requireSchool(sekolahId: number) {
    const school = await this.prisma.sekolah.findUnique({
      where: { id: sekolahId },
      select: {
        id: true,
        uuid: true,
        name: true,
        primary_color: true,
        secondary_color: true,
        deletion_requested_at: true,
        site: { select: { ssl: true, url: true } },
      },
    });
    if (!school) throw new NotFoundException('Sekolah tidak ditemukan');
    if (school.deletion_requested_at) {
      throw new ConflictException({
        message: 'Sekolah sedang dihapus.',
        reason_code: 'SCHOOL_DELETION_IN_PROGRESS',
      });
    }
    return school;
  }

  private mobileApiOrigin(site: { ssl: string | null; url: string | null } | null) {
    const raw = (site?.ssl?.trim() || site?.url?.trim());
    if (!raw) {
      throw new ConflictException(
        'Domain sekolah belum dikonfigurasi untuk build aplikasi',
      );
    }
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      throw new ConflictException('Domain sekolah tidak valid');
    }
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      (url.pathname !== '/' && url.pathname !== '')
    ) {
      throw new ConflictException('Domain sekolah harus berupa origin tanpa path');
    }
    if (
      this.config.get<string>('NODE_ENV') === 'production' &&
      url.protocol !== 'https:'
    ) {
      throw new ConflictException(
        'Domain sekolah wajib HTTPS pada produksi',
      );
    }
    return `${url.origin}/api`;
  }

  private assertSigningMetadataReady(config: {
    signing_identity: string | null;
    signing_fingerprint: string | null;
  }) {
    if (!this.signingMetadata(config)) {
      throw new ConflictException({
        message:
          'Identitas signer publik belum siap. Lengkapi identity dan fingerprint SHA-256.',
        reason_code: 'APP_SIGNING_METADATA_NOT_READY',
      });
    }
  }

  private async assertBuildAssetsReady(config: {
    logo_storage_name: string | null;
    logo_content_hash: string | null;
    icon_storage_name: string | null;
    icon_content_hash: string | null;
  }) {
    const assets = [
      ['logo', config.logo_storage_name, config.logo_content_hash],
      ['ikon', config.icon_storage_name, config.icon_content_hash],
    ] as const;
    for (const [label, storageName, contentHash] of assets) {
      if (!storageName) continue;
      if (!contentHash || !/^[a-f0-9]{64}$/i.test(contentHash)) {
        throw new ConflictException({
          message: `Hash aset ${label} belum tersedia untuk build.`,
          reason_code: 'APP_ASSET_HASH_NOT_READY',
        });
      }
      try {
        await fs.promises.access(
          this.contained(this.assetRoot(), storageName),
          fs.constants.R_OK,
        );
      } catch {
        throw new ConflictException({
          message: `Aset ${label} tidak tersedia pada private storage bersama.`,
          reason_code: 'APP_ASSET_STORAGE_NOT_READY',
        });
      }
    }
  }

  private assetRoot() {
    return path.join(
      process.env.PRIVATE_STORAGE_ROOT?.trim() ||
        path.join(process.cwd(), 'private-storage'),
      'school-app-config-assets',
    );
  }

  private toConfigDto(config: {
    id: string;
    sekolah_id: number;
    app_name: string;
    app_id: string;
    version_name: string;
    primary_color: string;
    secondary_color: string;
    logo_storage_name: string | null;
    icon_storage_name: string | null;
    signing_identity: string | null;
    signing_fingerprint: string | null;
    identity_locked_at: Date | null;
    next_version_code: number;
    revision: number;
  }) {
    const signing = this.signingMetadata(config);
    return {
      id: config.id,
      schoolId: config.sekolah_id,
      appName: config.app_name,
      appId: config.app_id,
      versionName: config.version_name,
      primaryColor: config.primary_color,
      secondaryColor: config.secondary_color,
      logoAvailable: Boolean(config.logo_storage_name),
      iconAvailable: Boolean(config.icon_storage_name),
      signingIdentity:
        signing?.identity ?? config.signing_identity,
      signingFingerprint:
        signing?.fingerprint ?? config.signing_fingerprint,
      signingReady: Boolean(signing),
      signingMetadataReady: Boolean(signing),
      builderReadiness: 'UNKNOWN',
      identityLockedAt: config.identity_locked_at?.toISOString() ?? null,
      nextVersionCode: config.next_version_code,
      revision: config.revision,
    };
  }

  private signingMetadata(config: {
    signing_identity: string | null;
    signing_fingerprint: string | null;
  }) {
    const identity = (
      config.signing_identity ??
      this.config.get<string>('SELANGA_SIGNING_IDENTITY') ??
      ''
    ).trim();
    const rawFingerprint = (
      config.signing_fingerprint ??
      this.config.get<string>('SELANGA_SIGNING_FINGERPRINT') ??
      ''
    ).trim();
    const fingerprint = rawFingerprint
      .replace(/[^A-Fa-f0-9]/g, '')
      .toUpperCase();
    if (
      !identity ||
      /[\u0000-\u001F\u007F]/.test(identity) ||
      fingerprint.length !== 64
    ) {
      return null;
    }
    return { identity, fingerprint };
  }

  private toBuildDto(job: {
    id: string;
    sekolah_id: number;
    status: string;
    version_name: string;
    version_code: number;
    package_name: string | null;
    phase: string;
    error_safe: string | null;
    base_revision: string | null;
    source_manifest: Prisma.JsonValue | null;
    artifact_size: number | null;
    artifact_sha256: string | null;
    signer_fingerprint: string | null;
    queued_at: Date;
    started_at: Date | null;
    finished_at: Date | null;
  }) {
    return {
      id: job.id,
      schoolId: job.sekolah_id,
      status: job.status,
      phase: job.phase,
      versionName: job.version_name,
      versionCode: job.version_code,
      packageName: job.package_name,
      error: job.error_safe,
      baseRevision: job.base_revision,
      sourceManifestHash: job.source_manifest,
      artifactAvailable:
        job.status === SchoolAppBuildStatus.COMPLETED &&
        Boolean(job.artifact_size && job.artifact_sha256),
      artifactSize: job.artifact_size,
      artifactSha256: job.artifact_sha256,
      signerFingerprint: job.signer_fingerprint,
      queuedAt: job.queued_at.toISOString(),
      startedAt: job.started_at?.toISOString() ?? null,
      finishedAt: job.finished_at?.toISOString() ?? null,
    };
  }

  private normalizeColor(value: string | null, fallback: string) {
    return value && /^#[0-9A-Fa-f]{6}$/.test(value)
      ? value.toUpperCase()
      : fallback;
  }

  private contained(root: string, name: string) {
    const resolvedRoot = path.resolve(root);
    const target = path.resolve(resolvedRoot, name);
    if (!target.startsWith(`${resolvedRoot}${path.sep}`)) {
      throw new BadRequestException('Path berkas tidak valid');
    }
    return target;
  }
}
