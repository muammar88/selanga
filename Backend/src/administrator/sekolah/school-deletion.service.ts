import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AuditActorType,
  AuditOutcome,
  AuditScope,
  Prisma,
  SchoolDeletionStatus,
} from '@prisma/client';
import { Client } from 'pg';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { MemoryCacheService } from 'src/common/service/memory-cache.service';
import {
  acquireSchoolTenantWriteLock,
  lockWritableSchool,
} from 'src/common/service/school-tenant-policy';
import { normalizePpdbFileReferences } from 'src/public/ppdb/ppdb-file.security';
import { PrismaService } from 'src/prisma/prisma.service';

type Actor = {
  id: number;
  fullname: string;
};

type DeletionRoot =
  | 'public-uploads'
  | 'private-uploads'
  | 'ppdb-private'
  | 'private-storage';

export interface DeletionFileEntry {
  root: DeletionRoot;
  relativePath: string;
  recursive?: boolean;
}

const EXECUTION_LOCK_NAMESPACE = 'selanga-school-deletion-v1';
const CROSS_TENANT_REFERENCE_CODE = 'SCHOOL_DELETION_CROSS_TENANT_REFERENCE';
const CROSS_TENANT_REFERENCE_MESSAGE =
  'Penghapusan tertunda karena ada relasi pegawai–jabatan lintas sekolah. Administrator perlu memperbaiki data terkait terlebih dahulu.';
const ACTIVE_STATUSES: SchoolDeletionStatus[] = [
  SchoolDeletionStatus.REQUESTED,
  SchoolDeletionStatus.CANCELLING_BUILDS,
  SchoolDeletionStatus.DELETING_DATABASE,
  SchoolDeletionStatus.CLEANING_FILES,
  SchoolDeletionStatus.RETRY,
];
const ACTIVE_BUILD_STATUSES = ['QUEUED', 'RUNNING'] as const;

class SchoolDeletionCrossTenantReferenceError extends Error {
  constructor() {
    super(CROSS_TENANT_REFERENCE_MESSAGE);
    this.name = 'SchoolDeletionCrossTenantReferenceError';
  }
}

@Injectable()
export class SchoolDeletionService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(SchoolDeletionService.name);
  private timer: NodeJS.Timeout | null = null;
  private ticking = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditLogService,
    private readonly cache: MemoryCacheService,
    private readonly config: ConfigService,
  ) {}

  onApplicationBootstrap() {
    if (
      process.env.NODE_ENV === 'test' ||
      this.config.get<string>('SCHOOL_DELETION_RUNNER_ENABLED') === 'false'
    ) {
      return;
    }
    this.timer = setInterval(() => {
      void this.runOnce().catch((error) => {
        this.logger.error(
          `Runner penghapusan sekolah gagal: ${this.safeError(error)}`,
        );
      });
    }, 1_000);
    this.timer.unref();
    void this.runOnce().catch(() => undefined);
  }

  onApplicationShutdown() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  async request(sekolah: { id: number; uuid: string }, actor: Actor) {
    const result = await this.prisma.$transaction(
      async (tx) => {
        await acquireSchoolTenantWriteLock(tx, sekolah.id);
        const current = await tx.sekolah.findUnique({
          where: { id: sekolah.id },
          select: {
            id: true,
            uuid: true,
            name: true,
            deletion_requested_at: true,
          },
        });
        if (!current || current.uuid !== sekolah.uuid) {
          throw new NotFoundException('Sekolah tidak ditemukan');
        }

        const existing = await tx.schoolDeletionJob.findUnique({
          where: { school_uuid: current.uuid },
        });
        if (existing) {
          if (existing.status === SchoolDeletionStatus.COMPLETED) {
            throw new ConflictException(
              'Sekolah sudah memiliki tugas penghapusan yang selesai.',
            );
          }
          return { created: false, job: existing, uuid: current.uuid };
        }

        if (current.deletion_requested_at) {
          throw new ConflictException(
            'Sekolah sedang dihapus tetapi tugas pemulihan tidak ditemukan.',
          );
        }

        await this.assertNoCrossTenantJabatanReferences(
          tx,
          current.id,
          'request',
        );

        const feeHistory = await tx.brokerFeeAccrual.count({
          where: { sekolah_id: current.id },
        });
        if (feeHistory > 0) {
          throw new ConflictException(
            'Sekolah memiliki riwayat fee broker. Ledger keuangan harus dipertahankan sehingga sekolah tidak dapat dihapus.',
          );
        }

        const job = await tx.schoolDeletionJob.create({
          data: {
            school_id: current.id,
            school_uuid: current.uuid,
            school_name_snapshot: current.name,
            actor_admin_id: actor.id,
            actor_name_snapshot: actor.fullname,
          },
        });
        await tx.sekolah.update({
          where: { id: current.id },
          data: { deletion_requested_at: new Date() },
        });
        await tx.schoolAppBuild.updateMany({
          where: {
            sekolah_id: current.id,
            status: 'QUEUED',
          },
          data: {
            status: 'INTERRUPTED',
            phase: 'INTERRUPTED',
            error_safe: 'Dibatalkan karena sekolah sedang dihapus.',
            finished_at: new Date(),
          },
        });
        await tx.logs.deleteMany({
          where: {
            sekolah_id: current.id,
            OR: [
              { action: { startsWith: 'SCHOOL_DELETION_' } },
              { action: 'SCHOOL_DELETED' },
            ],
          },
        });
        return { created: true, job, uuid: current.uuid };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    this.cache.delete(`jwt_secret_${result.uuid}`);
    if (result.created && process.env.NODE_ENV !== 'test') {
      void this.runJob(result.job.id).catch(() => undefined);
    }
    return this.toJobDto(result.job);
  }

  async getStatus(jobId: string) {
    const job = await this.prisma.schoolDeletionJob.findUnique({
      where: { id: jobId },
    });
    if (!job) throw new NotFoundException('Tugas penghapusan tidak ditemukan');
    return this.toJobDto(job);
  }

  async findActiveForSchool(sekolahId: number) {
    return this.prisma.schoolDeletionJob.findFirst({
      where: {
        school_id: sekolahId,
        status: { in: ACTIVE_STATUSES },
      },
      orderBy: { created_at: 'desc' },
    });
  }

  async runOnce() {
    if (this.ticking) return null;
    this.ticking = true;
    try {
      const job = await this.prisma.schoolDeletionJob.findFirst({
        where: {
          status: { in: ACTIVE_STATUSES },
          next_attempt_at: { lte: new Date() },
        },
        orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
      });
      if (!job) return null;
      return await this.runJob(job.id);
    } finally {
      this.ticking = false;
    }
  }

  async runJob(jobId: string) {
    return this.withExecutionLock(jobId, async () => {
      let job = await this.prisma.schoolDeletionJob.findUnique({
        where: { id: jobId },
      });
      if (!job || !ACTIVE_STATUSES.includes(job.status)) return null;
      // A remediation keeps this durable marker until the replacement release
      // and composite FK have been verified, even if its lock-holder restarts.
      if (job.next_attempt_at?.getUTCFullYear() === 9999) return null;

      try {
        if (job.phase === 'REQUESTED') {
          await this.beginCancellation(job.id);
          job = await this.reload(job.id);
        }
        if (job.phase === 'CANCELLING_BUILDS') {
          await this.assertBuildsStopped(job);
          await this.prisma.schoolDeletionJob.update({
            where: { id: job.id },
            data: {
              status: SchoolDeletionStatus.DELETING_DATABASE,
              phase: 'DELETING_DATABASE',
              error_safe: null,
              started_at: job.started_at ?? new Date(),
            },
          });
          job = await this.reload(job.id);
        }
        if (job.phase === 'DELETING_DATABASE') {
          await this.deleteDatabase(job);
          job = await this.reload(job.id);
        }
        if (job.phase === 'CLEANING_FILES') {
          await this.cleanupFiles(job.id, job.file_manifest);
          job = await this.reload(job.id);
        }
        return this.toJobDto(job);
      } catch (error) {
        await this.scheduleRetry(job.id, error);
        return this.toJobDto(await this.reload(job.id));
      }
    });
  }

  private async beginCancellation(jobId: string) {
    await this.prisma.$transaction(
      async (tx) => {
        const job = await tx.schoolDeletionJob.findUnique({
          where: { id: jobId },
        });
        if (!job) return;
        await acquireSchoolTenantWriteLock(tx, job.school_id);
        await tx.schoolAppBuild.updateMany({
          where: {
            sekolah_id: job.school_id,
            status: 'QUEUED',
          },
          data: {
            status: 'INTERRUPTED',
            phase: 'INTERRUPTED',
            error_safe: 'Dibatalkan karena sekolah sedang dihapus.',
            finished_at: new Date(),
          },
        });
        await tx.schoolDeletionJob.update({
          where: { id: jobId },
          data: {
            status: SchoolDeletionStatus.CANCELLING_BUILDS,
            phase: 'CANCELLING_BUILDS',
            attempt: { increment: 1 },
            error_safe: null,
            started_at: job.started_at ?? new Date(),
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  private async assertBuildsStopped(job: { school_id: number }) {
    const active = await this.prisma.schoolAppBuild.count({
      where: {
        sekolah_id: job.school_id,
        status: { in: [...ACTIVE_BUILD_STATUSES] },
      },
    });
    if (active > 0) {
      throw new Error(
        `Menunggu ${active} build aktif berhenti dan process tree terkonfirmasi`,
      );
    }
  }

  private async deleteDatabase(job: {
    id: string;
    school_id: number;
    school_uuid: string;
    school_name_snapshot: string | null;
    actor_admin_id: number;
    actor_name_snapshot: string;
  }) {
    await this.prisma.$transaction(
      async (tx) => {
        const lockedJob = await tx.schoolDeletionJob.findUnique({
          where: { id: job.id },
        });
        if (!lockedJob || lockedJob.phase !== 'DELETING_DATABASE') return;
        await acquireSchoolTenantWriteLock(tx, job.school_id);
        const school = await tx.sekolah.findUnique({
          where: { id: job.school_id },
          select: {
            id: true,
            uuid: true,
            name: true,
            logo: true,
            icon: true,
            deletion_requested_at: true,
          },
        });
        if (!school || school.uuid !== job.school_uuid) {
          throw new Error('Sekolah berubah sebelum fase penghapusan database');
        }
        if (!school.deletion_requested_at) {
          throw new Error('Penanda penghapusan sekolah hilang');
        }
        await tx.$queryRaw`
          SELECT "id" FROM "Sekolah" WHERE "id" = ${job.school_id} FOR UPDATE
        `;
        await this.assertBuildsStoppedInTransaction(tx, job.school_id);
        await this.assertNoCrossTenantJabatanReferences(
          tx,
          job.school_id,
          'execution',
        );
        const feeHistory = await tx.brokerFeeAccrual.count({
          where: { sekolah_id: job.school_id },
        });
        if (feeHistory > 0) {
          throw new Error(
            'Riwayat fee broker muncul sebelum penghapusan database',
          );
        }

        const manifest = await this.collectFileManifest(
          tx,
          school,
          job.school_uuid,
        );
        const counts = await this.deleteTenantRows(tx, job.school_id);
        await tx.sekolah.delete({ where: { id: job.school_id } });

        await this.audit.write(
          {
            scope: AuditScope.ADMINISTRATOR,
            actorType: AuditActorType.ADMINISTRATOR,
            actorId: job.actor_admin_id,
            actorName: job.actor_name_snapshot,
            outcome: AuditOutcome.SUCCESS,
            action: 'SCHOOL_DELETED',
            module: 'Manajemen Sekolah',
            description: `Sekolah ${school.name ?? job.school_uuid} dihapus permanen.`,
            sekolahId: null,
            targetType: 'SCHOOL_DELETION_JOB',
            targetId: job.id,
            metadata: {
              schoolIdSnapshot: school.id,
              schoolUuidSnapshot: school.uuid,
              schoolNameSnapshot: school.name,
              deletionJobId: job.id,
              deletedRowCounts: counts,
            },
          },
          tx,
        );
        await tx.schoolDeletionJob.update({
          where: { id: job.id },
          data: {
            status: SchoolDeletionStatus.CLEANING_FILES,
            phase: 'CLEANING_FILES',
            file_manifest: manifest as unknown as Prisma.InputJsonValue,
            data_counts: counts as Prisma.InputJsonValue,
            error_safe: null,
          },
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 10_000,
        timeout: 120_000,
      },
    );
  }

  private async assertBuildsStoppedInTransaction(
    tx: Prisma.TransactionClient,
    sekolahId: number,
  ) {
    const active = await tx.schoolAppBuild.count({
      where: {
        sekolah_id: sekolahId,
        status: { in: [...ACTIVE_BUILD_STATUSES] },
      },
    });
    if (active > 0) {
      throw new Error(
        `Build aktif muncul kembali sebelum transaksi database (${active})`,
      );
    }
  }

  private async assertNoCrossTenantJabatanReferences(
    tx: Prisma.TransactionClient,
    sekolahId: number,
    mode: 'request' | 'execution',
  ) {
    const references = await tx.$queryRaw<Array<{ pegawai_id: number }>>(
      Prisma.sql`
        SELECT p."id" AS "pegawai_id"
        FROM "Pegawai" p
        JOIN "JabatanSekolah" j ON j."id" = p."jabatan_id"
        WHERE j."sekolah_id" = ${sekolahId}
          AND p."sekolah_id" <> j."sekolah_id"
        ORDER BY p."id"
        FOR UPDATE OF p, j
      `,
    );
    if (references.length === 0) return;

    if (mode === 'request') {
      throw new ConflictException({
        message: CROSS_TENANT_REFERENCE_MESSAGE,
        reason_code: CROSS_TENANT_REFERENCE_CODE,
      });
    }
    throw new SchoolDeletionCrossTenantReferenceError();
  }

  private async deleteTenantRows(
    tx: Prisma.TransactionClient,
    sekolahId: number,
  ) {
    const counts: Record<string, number> = {};
    const remove = async (
      key: string,
      action: () => Promise<{ count: number }>,
    ) => {
      counts[key] = (await action()).count;
    };

    await remove('presensiSiswaUmum', () =>
      tx.presensiSiswaUmum.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('presensiSiswa', () =>
      tx.presensiSiswa.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('sppPayment', () =>
      tx.sppPayment.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('sppSiswa', () =>
      tx.sppSiswa.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('sppIntallmentInfo', () =>
      tx.sppIntallmentInfo.deleteMany({
        where: { sekolah_id: sekolahId },
      }),
    );
    await remove('pendaftarPpdb', () =>
      tx.pendaftarPpdb.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('siswa', () =>
      tx.siswa.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('parent', () =>
      tx.parent.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('userSekolah', () =>
      tx.userSekolah.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('mobileSession', () =>
      tx.mobileSession.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('permit', () =>
      tx.permit.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('presensi', () =>
      tx.presensi.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('strukturOrganisasi', () =>
      tx.strukturOrganisasi.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('subjectSchedule', () =>
      tx.subjectSchedule.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('pegawai', () =>
      tx.pegawai.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('jabatanSekolah', () =>
      tx.jabatanSekolah.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('groupSekolah', () =>
      tx.groupSekolah.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('jadwalAbsensiUmum', () =>
      tx.jadwalAbsensiUmum.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('jadwalAbsensiUmumGroup', () =>
      tx.jadwalAbsensiUmumGroup.deleteMany({
        where: { sekolah_id: sekolahId },
      }),
    );
    await remove('jenisAbsensiUmum', () =>
      tx.jenisAbsensiUmum.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('ppdbJadwal', () =>
      tx.ppdbJadwal.deleteMany({
        where: { ppdb: { sekolah_id: sekolahId } },
      }),
    );
    await remove('ppdbSyarat', () =>
      tx.ppdbSyarat.deleteMany({
        where: {
          OR: [
            { ppdb: { sekolah_id: sekolahId } },
            { jalur: { ppdb: { sekolah_id: sekolahId } } },
          ],
        },
      }),
    );
    await remove('ppdbSyaratUmum', () =>
      tx.ppdbSyaratUmum.deleteMany({
        where: { ppdb: { sekolah_id: sekolahId } },
      }),
    );
    await remove('ppdbAlur', () =>
      tx.ppdbAlur.deleteMany({
        where: { ppdb: { sekolah_id: sekolahId } },
      }),
    );
    await remove('ppdbJalur', () =>
      tx.ppdbJalur.deleteMany({
        where: { ppdb: { sekolah_id: sekolahId } },
      }),
    );
    await remove('ppdb', () =>
      tx.ppdb.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('ppdbFaq', () =>
      tx.ppdbFaq.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('beritaTag', () =>
      tx.beritaTag.deleteMany({
        where: { berita: { sekolah_id: sekolahId } },
      }),
    );
    await remove('agendaTag', () =>
      tx.agendaTag.deleteMany({
        where: { agenda: { sekolah_id: sekolahId } },
      }),
    );
    await remove('imagePhoto', () =>
      tx.imagePhoto.deleteMany({
        where: { gallery: { sekolah_id: sekolahId } },
      }),
    );
    await remove('gallery', () =>
      tx.gallery.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('berita', () =>
      tx.berita.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('agenda', () =>
      tx.agenda.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('tag', () =>
      tx.tag.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('pengumuman', () =>
      tx.pengumuman.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('ekstrakurikuler', () =>
      tx.ekstrakurikuler.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('annualHolliday', () =>
      tx.annualHolliday.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('oneTimeHolliday', () =>
      tx.oneTimeHolliday.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('workTime', () =>
      tx.workTime.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('pengaturanKartuSiswa', () =>
      tx.pengaturanKartuSiswa.deleteMany({
        where: { sekolah_id: sekolahId },
      }),
    );
    await remove('spp', () =>
      tx.spp.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('kelas', () =>
      tx.kelas.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('stream', () =>
      tx.stream.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('subject', () =>
      tx.subject.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('room', () =>
      tx.room.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('tahunAjaran', () =>
      tx.tahunAjaran.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('schoolSubscriptionChange', () =>
      tx.schoolSubscriptionChange.deleteMany({
        where: { sekolah_id: sekolahId },
      }),
    );
    await remove('schoolSubscriptionPayment', () =>
      tx.schoolSubscriptionPayment.deleteMany({
        where: { sekolah_id: sekolahId },
      }),
    );
    await remove('schoolBroker', () =>
      tx.schoolBroker.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('schoolAppBuild', () =>
      tx.schoolAppBuild.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('schoolAppConfig', () =>
      tx.schoolAppConfig.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    await remove('logs', () =>
      tx.logs.deleteMany({ where: { sekolah_id: sekolahId } }),
    );
    return counts;
  }

  private async collectFileManifest(
    tx: Prisma.TransactionClient,
    school: {
      id: number;
      logo: string | null;
      icon: string | null;
    },
    schoolUuid: string,
  ): Promise<DeletionFileEntry[]> {
    const entries: DeletionFileEntry[] = [
      {
        root: 'public-uploads',
        relativePath: path.posix.join('sekolah', String(school.id)),
        recursive: true,
      },
      {
        root: 'private-uploads',
        relativePath: path.posix.join(
          'pengaturan-kartu-siswa',
          String(school.id),
        ),
        recursive: true,
      },
      {
        root: 'private-storage',
        relativePath: path.posix.join(
          'school-app-config-assets',
          String(school.id),
        ),
        recursive: true,
      },
    ];

    const [builds, payments, config, registrations, legacyReferences] =
      await Promise.all([
        tx.schoolAppBuild.findMany({
          where: { sekolah_id: school.id },
          select: {
            id: true,
            log_storage_name: true,
            artifact_storage_name: true,
          },
        }),
        tx.schoolSubscriptionPayment.findMany({
          where: {
            sekolah_id: school.id,
            proof_storage_name: { not: null },
          },
          select: { proof_storage_name: true },
        }),
        tx.schoolAppConfig.findUnique({
          where: { sekolah_id: school.id },
          select: {
            logo_storage_name: true,
            icon_storage_name: true,
          },
        }),
        tx.pendaftarPpdb.findMany({
          where: { sekolah_id: school.id },
          select: { files: true },
        }),
        this.sharedSchoolAssetReferences(tx, school, schoolUuid),
      ]);

    for (const build of builds) {
      entries.push({
        root: 'private-storage',
        relativePath: path.posix.join('app-build-sources', build.id),
        recursive: true,
      });
      entries.push({
        root: 'private-storage',
        relativePath: path.posix.join('app-build-workspaces', build.id),
        recursive: true,
      });
      entries.push({
        root: 'private-storage',
        relativePath: path.posix.join(
          'school-app-build-logs',
          build.log_storage_name ?? `${build.id}.log`,
        ),
      });
      entries.push({
        root: 'private-storage',
        relativePath: path.posix.join(
          'school-app-build-artifacts',
          build.artifact_storage_name ?? `${build.id}.apk`,
        ),
      });
    }
    if (config?.logo_storage_name) {
      entries.push({
        root: 'private-storage',
        relativePath: path.posix.join(
          'school-app-config-assets',
          config.logo_storage_name,
        ),
      });
    }
    if (config?.icon_storage_name) {
      entries.push({
        root: 'private-storage',
        relativePath: path.posix.join(
          'school-app-config-assets',
          config.icon_storage_name,
        ),
      });
    }
    for (const payment of payments) {
      if (payment.proof_storage_name) {
        entries.push({
          root: 'private-storage',
          relativePath: path.posix.join(
            'subscription-payment-proofs',
            payment.proof_storage_name,
          ),
        });
      }
    }
    for (const registration of registrations) {
      for (const filename of normalizePpdbFileReferences(registration.files)) {
        entries.push({
          root: 'ppdb-private',
          relativePath: filename,
        });
      }
    }
    entries.push(...legacyReferences);
    return deduplicateManifest(entries);
  }

  private async sharedSchoolAssetReferences(
    tx: Prisma.TransactionClient,
    school: { id: number; logo: string | null; icon: string | null },
    _schoolUuid: string,
  ): Promise<DeletionFileEntry[]> {
    const entries: DeletionFileEntry[] = [];
    const assets = [
      { value: school.logo, kind: 'logo' as const },
      { value: school.icon, kind: 'icon' as const },
    ];
    for (const { value, kind } of assets) {
      const relative = localUploadRelativePath(value, kind);
      if (!relative || relative === '') continue;
      if (
        relative === `sekolah/${school.id}` ||
        relative.startsWith(`sekolah/${school.id}/`) ||
        isSharedSeedAsset(relative)
      ) {
        continue;
      }
      const shared = await this.hasSharedLocalAssetReference(
        tx,
        school.id,
        relative,
      );
      if (!shared) {
        entries.push({ root: 'public-uploads', relativePath: relative });
      }
    }
    return entries;
  }

  private async hasSharedLocalAssetReference(
    tx: Prisma.TransactionClient,
    sekolahId: number,
    relativePath: string,
  ) {
    const schools = await tx.sekolah.findMany({
      where: {
        id: { not: sekolahId },
        OR: [{ logo: { not: null } }, { icon: { not: null } }],
      },
      select: { logo: true, icon: true },
    });
    const comparison = comparableAssetPath(relativePath);
    return schools.some(
      (school) =>
        comparableAssetPath(localUploadRelativePath(school.logo, 'logo')) ===
          comparison ||
        comparableAssetPath(localUploadRelativePath(school.icon, 'icon')) ===
          comparison,
    );
  }

  private async cleanupFiles(
    jobId: string,
    manifestValue: Prisma.JsonValue | null,
  ) {
    if (!Array.isArray(manifestValue)) {
      throw new Error('Manifest file penghapusan tidak tersedia');
    }
    const manifest = manifestValue as unknown as DeletionFileEntry[];
    for (const entry of manifest) {
      await this.removeManifestEntry(entry);
    }
    await this.prisma.schoolDeletionJob.update({
      where: { id: jobId },
      data: {
        status: SchoolDeletionStatus.COMPLETED,
        phase: 'COMPLETED',
        completed_at: new Date(),
        file_manifest: Prisma.DbNull,
        error_safe: null,
        next_attempt_at: new Date(),
      },
    });
  }

  private async removeManifestEntry(entry: DeletionFileEntry) {
    const root = this.rootFor(entry.root);
    const relative = normalizeRelativePath(entry.relativePath);
    const target = path.resolve(root, relative);
    assertContained(root, target);
    let targetStats: fs.Stats;
    try {
      targetStats = await fs.promises.lstat(target);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
      throw error;
    }
    if (targetStats.isSymbolicLink()) {
      await this.removeLinkEntry(target);
      return;
    }
    await this.assertNoSymlinkAncestors(root, target);

    let realRoot: string;
    let realTarget: string;
    try {
      realRoot = await fs.promises.realpath(root);
      realTarget = await fs.promises.realpath(target);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
      throw error;
    }
    if (!isContained(realRoot, realTarget)) {
      throw new Error(
        'Manifest file keluar dari root penyimpanan yang diizinkan',
      );
    }
    if (entry.recursive) {
      await fs.promises.rm(target, { recursive: true, force: false });
    } else {
      await fs.promises.unlink(target);
    }
  }

  private async assertNoSymlinkAncestors(root: string, target: string) {
    const relative = path.relative(root, target);
    const segments = relative.split(path.sep);
    let current = root;
    for (const segment of segments.slice(0, -1)) {
      current = path.join(current, segment);
      let stats: fs.Stats;
      try {
        stats = await fs.promises.lstat(current);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
        throw error;
      }
      if (stats.isSymbolicLink()) {
        throw new Error(
          'Manifest file melalui symlink/junction yang tidak diizinkan',
        );
      }
    }
  }

  private async removeLinkEntry(linkPath: string) {
    if (process.platform !== 'win32') {
      await fs.promises.unlink(linkPath);
      return;
    }
    try {
      await fs.promises.rm(linkPath, { recursive: false, force: false });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EPERM') throw error;
      await fs.promises.rmdir(linkPath);
    }
  }

  private rootFor(kind: DeletionRoot) {
    const publicUploads = path.resolve(process.cwd(), 'uploads');
    const privateUploads = path.resolve(process.cwd(), 'private-uploads');
    const privateStorage = path.resolve(
      this.config.get<string>('PRIVATE_STORAGE_ROOT')?.trim() ||
        process.env.PRIVATE_STORAGE_ROOT?.trim() ||
        path.join(process.cwd(), 'private-storage'),
    );
    const ppdbPrivate = path.resolve(
      process.env.PPDB_PRIVATE_UPLOAD_DIR?.trim() ||
        path.join(privateUploads, 'ppdb'),
    );
    const roots: Record<DeletionRoot, string> = {
      'public-uploads': publicUploads,
      'private-uploads': privateUploads,
      'ppdb-private': ppdbPrivate,
      'private-storage': privateStorage,
    };
    return roots[kind];
  }

  private async scheduleRetry(jobId: string, error: unknown) {
    const current = await this.prisma.schoolDeletionJob.findUnique({
      where: { id: jobId },
      select: { attempt: true },
    });
    const attempt = (current?.attempt ?? 0) + 1;
    const delayMs = Math.min(60_000, 1_000 * 2 ** Math.min(attempt, 6));
    await this.prisma.schoolDeletionJob.update({
      where: { id: jobId },
      data: {
        status: SchoolDeletionStatus.RETRY,
        attempt,
        error_safe: this.safeError(error),
        next_attempt_at: new Date(Date.now() + delayMs),
      },
    });
  }

  private async withExecutionLock<T>(
    jobId: string,
    operation: () => Promise<T>,
  ): Promise<T | null> {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL tidak tersedia untuk runner penghapusan');
    }
    const client = new Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      const result = await client.query<{ acquired: boolean }>(
        `SELECT pg_try_advisory_lock(
          hashtext($1),
          hashtext($2)
        ) AS acquired`,
        [EXECUTION_LOCK_NAMESPACE, jobId],
      );
      if (!result.rows[0]?.acquired) return null;
      try {
        return await operation();
      } finally {
        await client
          .query(`SELECT pg_advisory_unlock(hashtext($1), hashtext($2))`, [
            EXECUTION_LOCK_NAMESPACE,
            jobId,
          ])
          .catch(() => undefined);
      }
    } finally {
      await client.end().catch(() => undefined);
    }
  }

  private async reload(jobId: string) {
    const job = await this.prisma.schoolDeletionJob.findUnique({
      where: { id: jobId },
    });
    if (!job) throw new NotFoundException('Tugas penghapusan tidak ditemukan');
    return job;
  }

  private toJobDto(job: {
    id: string;
    school_id: number;
    school_uuid: string;
    school_name_snapshot: string | null;
    status: SchoolDeletionStatus;
    phase: string;
    attempt: number;
    data_counts: Prisma.JsonValue | null;
    error_safe: string | null;
    created_at: Date;
    completed_at: Date | null;
  }) {
    return {
      id: job.id,
      schoolId: job.school_id,
      schoolUuid: job.school_uuid,
      schoolName: job.school_name_snapshot,
      status: job.status,
      phase: job.phase,
      attempt: job.attempt,
      counts: job.data_counts,
      error: job.error_safe,
      errorCode:
        job.error_safe === CROSS_TENANT_REFERENCE_MESSAGE
          ? CROSS_TENANT_REFERENCE_CODE
          : null,
      createdAt: job.created_at.toISOString(),
      completedAt: job.completed_at?.toISOString() ?? null,
    };
  }

  private safeError(error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2003') {
        return 'Penghapusan tertunda karena data masih direferensikan. Administrator perlu memeriksa relasi data terkait terlebih dahulu.';
      }
      return 'Penghapusan gagal karena permintaan database tidak dapat diproses.';
    }
    if (!(error instanceof Error)) return 'Penghapusan gagal diproses';
    return error.message
      .replace(/[A-Za-z]:\\[^\s]+/g, '[path]')
      .replace(
        /(password|secret|token|authorization|cookie)=[^\s]+/gi,
        '$1=****',
      )
      .slice(0, 500);
  }
}

function deduplicateManifest(entries: DeletionFileEntry[]) {
  const seen = new Set<string>();
  return entries.filter((entry) => {
    const key = `${entry.root}:${entry.relativePath}:${Boolean(entry.recursive)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function normalizeRelativePath(value: string) {
  if (
    !value ||
    value.includes('\0') ||
    path.isAbsolute(value) ||
    path.win32.isAbsolute(value)
  ) {
    throw new Error('Path manifest tidak valid');
  }
  const normalized = path.posix.normalize(value.replace(/\\/g, '/'));
  if (
    normalized === '.' ||
    normalized === '..' ||
    normalized.startsWith('../') ||
    normalized.includes('/../')
  ) {
    throw new Error('Path manifest tidak valid');
  }
  return normalized;
}

function assertContained(root: string, target: string) {
  if (!isContained(root, target)) {
    throw new Error('Path manifest keluar dari root penyimpanan');
  }
}

function isContained(root: string, target: string) {
  const relative = path.relative(path.resolve(root), path.resolve(target));
  return (
    relative !== '' &&
    relative !== '..' &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}

function localUploadRelativePath(value: string | null, kind: 'logo' | 'icon') {
  if (!value || /^(?:https?:|data:|blob:)/i.test(value)) {
    return null;
  }
  const normalized = value.replace(/\\/g, '/');
  const marker = '/public/';
  const index = normalized.indexOf(marker);
  if (index >= 0) return normalized.slice(index + marker.length);
  if (normalized.startsWith('/')) return null;
  if (normalized.startsWith('sekolah/')) return normalized;
  if (
    path.posix.basename(normalized) === normalized &&
    /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(normalized) &&
    /\.(?:webp|png|jpe?g|gif|svg)$/i.test(normalized)
  ) {
    return `sekolah/${kind}/${normalized}`;
  }
  return null;
}

function comparableAssetPath(relative: string | null) {
  if (!relative) return null;
  const normalized = path.posix.normalize(relative);
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}

function isSharedSeedAsset(relative: string) {
  return (
    /(^|\/)(?:default|selanga)(?:\.[a-z0-9]+)?$/i.test(relative) ||
    /(^|\/)favicon\.ico$/i.test(relative)
  );
}
