import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import {
  AuditActorType,
  AuditOutcome,
  AuditScope,
  Prisma,
} from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateSekolahDto } from './dto/create-sekolah.dto';
import { UpdateSekolahDto } from './dto/update-sekolah.dto';
import { Sekolah } from './entities/sekolah.entity';
import { lockWritableSchool } from 'src/common/service/school-tenant-policy';
import { AuditLogService } from 'src/common/audit/audit-log.service';

import * as bcrypt from 'bcrypt';
import crypto from 'crypto';
import * as fs from 'fs';
import moment from 'moment';
import 'moment/locale/id';
import * as path from 'path';

moment.locale('id');

@Injectable()
export class SekolahService {
  constructor(
    private prisma: PrismaService,
    private readonly audit: AuditLogService,
  ) {}

  private getUploadPath(sekolahId: number, type: 'logo' | 'icon'): string {
    const uploadPath = path.join(
      process.cwd(),
      'uploads',
      'sekolah',
      sekolahId.toString(),
      type,
    );
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    return uploadPath;
  }

  private async saveFile(
    sekolahId: number,
    file: Express.Multer.File,
    type: 'logo' | 'icon' = 'logo',
  ): Promise<string> {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    const filename = `${uniqueSuffix}${ext}`;
    const dirPath = this.getUploadPath(sekolahId, type);
    const filePath = path.join(dirPath, filename);

    await fs.promises.writeFile(filePath, file.buffer);
    return `/public/sekolah/${sekolahId}/${type}/${filename}`;
  }

  private async deleteFile(fileUrl: string) {
    if (!fileUrl || fileUrl.startsWith('http')) return;
    try {
      const filePath = path.join(
        process.cwd(),
        'uploads',
        fileUrl.replace('/public/', ''),
      );
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
      }
    } catch (error) {
      console.error('Gagal menghapus file:', error);
    }
  }

  async findAll(
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: any[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where = search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' as const } },
              { username: { contains: search, mode: 'insensitive' as const } },
              { alamat: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {};

      const [sekolahs, total] = await Promise.all([
        this.prisma.sekolah.findMany({
          where,
          include: {
            site: {
              select: {
                id: true,
                name: true,
                url: true,
                ssl: true,
              },
            },
          },
          orderBy: {
            created_at: 'desc',
          },
          skip,
          take: Number(limit),
        }),
        this.prisma.sekolah.count({ where }),
      ]);
      const deletionJobs = sekolahs.length
        ? await this.prisma.schoolDeletionJob.findMany({
            where: {
              school_id: { in: sekolahs.map((school) => school.id) },
              status: {
                in: [
                  'REQUESTED',
                  'CANCELLING_BUILDS',
                  'DELETING_DATABASE',
                  'CLEANING_FILES',
                  'RETRY',
                ],
              },
            },
            select: {
              id: true,
              school_id: true,
              status: true,
              phase: true,
            },
          })
        : [];
      const deletionBySchool = new Map(
        deletionJobs.map((job) => [job.school_id, job]),
      );

      return {
        data: {
          list: sekolahs.map((sekolah) => ({
            id: sekolah.id,
            uuid: sekolah.uuid,
            name: sekolah.name,
            logo: sekolah.logo,
            theme_path: sekolah.theme_path,
            alamat: sekolah.alamat,
            username: sekolah.username,
            site: sekolah.site
              ? {
                  id: sekolah.site.id,
                  name: sekolah.site.name,
                  url: sekolah.site.url,
                  ssl: sekolah.site.ssl,
                }
              : null,
            deletionPending: Boolean(
              sekolah.deletion_requested_at ??
                deletionBySchool.has(sekolah.id),
            ),
            deletion: deletionBySchool.get(sekolah.id)
              ? {
                  jobId: deletionBySchool.get(sekolah.id)!.id,
                  status: deletionBySchool.get(sekolah.id)!.status,
                  phase: deletionBySchool.get(sekolah.id)!.phase,
                }
              : null,
            subscription: {
              subscription_start_at:
                sekolah.subscription_start_at instanceof Date
                  ? moment(sekolah.subscription_start_at).format(
                      'YYYY-MM-DD HH:mm:ss',
                    )
                  : null,
              subscription_end_at:
                sekolah.subscription_end_at instanceof Date
                  ? moment(sekolah.subscription_end_at).format(
                      'YYYY-MM-DD HH:mm:ss',
                    )
                  : null,
            },
          })),
          total,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data sekolah');
    }
  }

  async findOne(id: number): Promise<Sekolah> {
    try {
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { id },
      });

      if (!sekolah) {
        throw new NotFoundException(`Sekolah dengan ID ${id} tidak ditemukan`);
      }

      const brokerRelations = await this.prisma.schoolBroker.findMany({
        where: { sekolah_id: id },
        include: { broker: { select: { name: true } } },
        orderBy: { broker_id: 'asc' },
      });
      return Object.assign(plainToInstance(Sekolah, sekolah), {
        brokerAssignments: brokerRelations.map((relation) => ({
          schoolBrokerId: relation.id,
          brokerId: relation.broker_id,
          brokerName: relation.broker.name,
          feeAmount: relation.fee_amount.toFixed(0),
          isActive: relation.is_active,
          revision: relation.revision,
        })),
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mengambil detail sekolah');
    }
  }

  async create(
    createSekolahDto: CreateSekolahDto,
    file?: Express.Multer.File,
    actor?: { id: number; fullname: string },
  ): Promise<Sekolah> {
    try {
      const generateToken = () => crypto.randomBytes(32).toString('hex');

      const existing = await this.prisma.sekolah.findFirst({
        where: { username: createSekolahDto.username },
      });

      if (existing) {
        throw new ConflictException('Username sudah digunakan');
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(createSekolahDto.password, salt);

      let filename = createSekolahDto.logo;
      const startDate = moment();
      const endDate = startDate
        .clone()
        .add(createSekolahDto.waktu_berlangganan, 'months');

      const sekolah = await this.prisma.$transaction(async (tx) => {
        const created = await tx.sekolah.create({
          data: {
            site_id: createSekolahDto.site_id,
            name: createSekolahDto.name,
            alamat: createSekolahDto.alamat,
            logo: filename,
            username: createSekolahDto.username,
            theme_path: 'default',
            jwt_secret_sekolah: generateToken(),
            jwt_secret_expires_sekolah: '1d',
            jwt_refresh_secret_sekolah: generateToken(),
            jwt_refresh_secret_expires_sekolah: '7d',
            subscription_start_at: startDate.toDate(),
            subscription_end_at: endDate.toDate(),
            subscription_initialized_at: startDate.toDate(),
            password: hashedPassword,
          },
        });
        if (actor) {
          await tx.schoolSubscriptionChange.create({
            data: {
              sekolah_id: created.id,
              type: 'ADJUSTMENT',
              actor_admin_id: actor.id,
              actor_name_snapshot: actor.fullname,
              reason: 'Masa awal sekolah saat pendaftaran',
              effective_from: startDate.toDate(),
              previous_start_at: null,
              previous_end_at: null,
              resulting_start_at: startDate.toDate(),
              resulting_end_at: endDate.toDate(),
              duration_months: createSekolahDto.waktu_berlangganan,
            },
          });
          if (createSekolahDto.brokers !== undefined) {
            await this.syncBrokerAssignments(
              tx,
              created.id,
              createSekolahDto.brokers,
              actor,
            );
          }
        }
        if (!file) return created;
        filename = await this.saveFile(created.id, file);
        return tx.sekolah.update({
          where: { id: created.id },
          data: { logo: filename },
        });
      });

      return plainToInstance(Sekolah, sekolah);
    } catch (error) {
      if (
        error instanceof ConflictException ||
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Gagal membuat data sekolah');
    }
  }

  async update(
    sekolah: Sekolah,
    updateSekolahDto: UpdateSekolahDto,
    file?: Express.Multer.File,
    actor?: { id: number; fullname: string },
  ): Promise<Sekolah> {
    try {
      const {
        waktu_berlangganan,
        brokers,
        ...rest
      } = updateSekolahDto;

      const data: Prisma.SekolahUpdateInput = { ...rest };

      if (
        updateSekolahDto.username &&
        updateSekolahDto.username !== sekolah.username
      ) {
        const existing = await this.prisma.sekolah.findFirst({
          where: {
            username: updateSekolahDto.username,
            id: { not: sekolah.id },
          },
        });

        if (existing) {
          throw new ConflictException(
            `Username '${updateSekolahDto.username}' sudah digunakan oleh sekolah lain`,
          );
        }
      }

      // hash password jika diubah
      if (updateSekolahDto.password) {
        const salt = await bcrypt.genSalt(10);
        data.password = await bcrypt.hash(updateSekolahDto.password, salt);
      }

      // upload logo baru
      const oldLogo =
        file && sekolah.logo && !sekolah.logo.includes('default.webp')
          ? sekolah.logo
          : null;
      let newLogo: string | null = null;

      // Perubahan periode berbayar wajib melalui endpoint adjustment/payment.
      void waktu_berlangganan;

      let updated: Awaited<ReturnType<PrismaService['sekolah']['update']>>;
      try {
        updated = await this.prisma.$transaction(async (tx) => {
          await lockWritableSchool(tx, sekolah.id);
          if (file) {
            newLogo = await this.saveFile(sekolah.id, file);
            data.logo = newLogo;
          }
          const updated = await tx.sekolah.update({
            where: { id: sekolah.id },
            data,
          });
          if (brokers !== undefined && actor) {
            await this.syncBrokerAssignments(
              tx,
              sekolah.id,
              brokers,
              actor,
            );
          }
          return updated;
        });
      } catch (error) {
        if (newLogo) await this.deleteFile(newLogo);
        throw error;
      }
      if (oldLogo) await this.deleteFile(oldLogo);

      return plainToInstance(Sekolah, updated);
    } catch (error) {
      if (
        error instanceof ConflictException ||
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Gagal memperbarui data sekolah');
    }
  }

  async updateMeta(
    sekolah: Sekolah,
    meta: Record<string, any>,
  ): Promise<Sekolah> {
    try {
      // Sync description if hero.subheadline is present
      const description = meta.hero?.subheadline;

      // REMOVE subheadline from JSON meta to keep it clean (unified with description column)
      if (meta.hero) {
        delete meta.hero.subheadline;
      }

      const updated = await this.prisma.$transaction(async (tx) => {
        await lockWritableSchool(tx, sekolah.id);
        return tx.sekolah.update({
          where: { id: sekolah.id },
          data: {
            meta,
            ...(description !== undefined && { description }),
          },
        });
      });
      return plainToInstance(Sekolah, updated);
    } catch (error) {
      throw new InternalServerErrorException('Gagal memperbarui meta sekolah');
    }
  }

  private async syncBrokerAssignments(
    tx: Prisma.TransactionClient,
    sekolahId: number,
    assignments: Array<{ brokerId: number; feeAmount: string }>,
    actor: { id: number; fullname: string },
  ) {
    const seen = new Set<number>();
    for (const assignment of assignments) {
      if (seen.has(assignment.brokerId)) {
        throw new ConflictException('Broker duplikat pada hubungan sekolah');
      }
      seen.add(assignment.brokerId);
    }
    for (const brokerId of [...seen].sort((left, right) => left - right)) {
      await tx.$queryRaw`
        SELECT "id" FROM "Broker" WHERE "id" = ${brokerId} FOR UPDATE
      `;
    }
    const brokers = await tx.broker.findMany({
      where: { id: { in: [...seen] }, is_active: true },
      select: { id: true },
    });
    if (brokers.length !== seen.size) {
      throw new BadRequestException(
        'Salah satu broker tidak ditemukan atau sudah diarsipkan',
      );
    }
    const existing = await tx.schoolBroker.findMany({
      where: { sekolah_id: sekolahId },
    });
    const byBroker = new Map(existing.map((row) => [row.broker_id, row]));
    for (const assignment of assignments) {
      const current = byBroker.get(assignment.brokerId);
      if (!current) {
        await tx.schoolBroker.create({
          data: {
            sekolah_id: sekolahId,
            broker_id: assignment.brokerId,
            fee_amount: new Prisma.Decimal(assignment.feeAmount),
            is_active: true,
            revision: 1,
          },
        });
        continue;
      }
      const oldFee = current.fee_amount.toFixed(0);
      if (oldFee !== assignment.feeAmount || !current.is_active) {
        await tx.schoolBroker.update({
          where: { id: current.id },
          data: {
            fee_amount: new Prisma.Decimal(assignment.feeAmount),
            is_active: true,
            revision: { increment: 1 },
          },
        });
      }
    }
    const inactiveIds = existing
      .filter((row) => row.is_active && !seen.has(row.broker_id))
      .map((row) => row.id);
    if (inactiveIds.length > 0) {
      await tx.schoolBroker.updateMany({
        where: { id: { in: inactiveIds } },
        data: { is_active: false, revision: { increment: 1 } },
      });
    }
    await this.audit.write(
      {
        scope: AuditScope.ADMINISTRATOR,
        actorType: AuditActorType.ADMINISTRATOR,
        actorId: actor.id,
        actorName: actor.fullname,
        outcome: AuditOutcome.SUCCESS,
        action: 'SCHOOL_BROKERS_UPDATED',
        module: 'Daftar Broker',
        description: 'Hubungan broker dan tarif sekolah diperbarui.',
        sekolahId,
        targetType: 'SCHOOL',
        targetId: String(sekolahId),
        metadata: {
          activeBrokerIds: [...seen],
          deactivatedRelationCount: inactiveIds.length,
        },
      },
      tx,
    );
  }

}
