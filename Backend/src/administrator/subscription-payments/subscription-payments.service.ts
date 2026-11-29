import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
  Optional,
} from '@nestjs/common';
import {
  AuditActorType,
  AuditOutcome,
  AuditScope,
  Prisma,
  SubscriptionPaymentStatus,
  SchoolSubscriptionPurpose,
} from '@prisma/client';
import { createHash, randomUUID } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { DateTime } from 'luxon';
import sharp from 'sharp';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { lockWritableSchool } from 'src/common/service/school-tenant-policy';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  AdjustSubscriptionDto,
  CancelSubscriptionPaymentDto,
  ConfirmSubscriptionPaymentDto,
  CreateSubscriptionPaymentDto,
  FindSubscriptionPaymentsDto,
} from './dto/subscription-payment.dto';
import {
  PLATFORM_TIMEZONE,
  SubscriptionPeriodService,
  subscriptionRevision,
} from './subscription-period.service';
import { BrokerFeesService } from '../brokers/broker-fees.service';

const PROOF_MAX_SIZE = 5 * 1024 * 1024;
const PRIVATE_ROOT = path.resolve(
  process.env.PRIVATE_STORAGE_ROOT?.trim() ||
    path.join(process.cwd(), 'private-storage'),
);
const PAYMENT_PROOF_ROOT = path.join(PRIVATE_ROOT, 'subscription-payment-proofs');

type Actor = { id: number; username: string; fullname: string };

@Injectable()
export class SubscriptionPaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly periods: SubscriptionPeriodService,
    private readonly audit: AuditLogService,
    @Optional()
    private readonly brokerFees?: BrokerFeesService,
  ) {}

  async findAll(query: FindSubscriptionPaymentsDto) {
    const from = query.from
      ? this.parseDateBoundary(query.from)
      : null;
    const until = query.until
      ? this.parseDateBoundary(query.until)
      : null;
    if (from && until && from >= until) {
      throw new BadRequestException('Rentang tanggal tidak valid');
    }
    const where: Prisma.SchoolSubscriptionPaymentWhereInput = {
      ...(query.sekolahId ? { sekolah_id: query.sekolahId } : {}),
      ...(query.method ? { method: query.method } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...((from || until) && {
        paid_at: {
          ...(from ? { gte: from } : {}),
          ...(until ? { lt: until } : {}),
        },
      }),
      ...(query.search
        ? {
            OR: [
              { transaction_number: { contains: query.search, mode: 'insensitive' } },
              { school_name_snapshot: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [list, total] = await this.prisma.$transaction([
      this.prisma.schoolSubscriptionPayment.findMany({
        where,
        orderBy: [{ paid_at: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: this.listSelect(),
      }),
      this.prisma.schoolSubscriptionPayment.count({ where }),
    ]);
    return {
      data: {
        list: list.map((payment) => this.toListDto(payment)),
        total,
        page: query.page,
        limit: query.limit,
      },
    };
  }

  async summary(now = new Date()) {
    const local = DateTime.fromJSDate(now).setZone(PLATFORM_TIMEZONE);
    const from = local.startOf('month').toUTC().toJSDate();
    const until = local.plus({ months: 1 }).startOf('month').toUTC().toJSDate();
    const where = {
      status: SubscriptionPaymentStatus.CONFIRMED,
      paid_at: { gte: from, lt: until },
    } satisfies Prisma.SchoolSubscriptionPaymentWhereInput;
    const [aggregate, schoolGroups] = await this.prisma.$transaction([
      this.prisma.schoolSubscriptionPayment.aggregate({
        where,
        _sum: { amount: true },
        _count: { _all: true },
      }),
      this.prisma.schoolSubscriptionPayment.findMany({
        where,
        distinct: ['sekolah_id'],
        select: { sekolah_id: true },
      }),
    ]);
    return {
      data: {
        asOf: now.toISOString(),
        timezone: PLATFORM_TIMEZONE,
        period: { from: from.toISOString(), untilExclusive: until.toISOString() },
        totalAmount: (aggregate._sum.amount ?? new Prisma.Decimal(0)).toFixed(0),
        transactionCount: aggregate._count._all,
        distinctSchools: schoolGroups.length,
      },
    };
  }

  async schoolOptions(search?: string) {
    const term = search?.trim();
    return {
      data: await this.prisma.sekolah.findMany({
        where: term
          ? {
              OR: [
                { name: { contains: term, mode: 'insensitive' } },
                { kabupaten_kota: { contains: term, mode: 'insensitive' } },
              ],
            }
          : undefined,
        select: {
          id: true,
          uuid: true,
          name: true,
          kabupaten_kota: true,
          subscription_start_at: true,
          subscription_end_at: true,
        },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        take: 100,
      }),
    };
  }

  async create(dto: CreateSubscriptionPaymentDto, actor: Actor) {
    if (dto.durationMonths !== 12) {
      throw new BadRequestException(
        'Transaksi baru harus berdurasi 1 tahun (12 bulan)',
      );
    }
    const paidAt = new Date(dto.paidAt);
    if (Number.isNaN(paidAt.getTime()) || paidAt > new Date()) {
      throw new BadRequestException('Tanggal pembayaran tidak valid');
    }
    const payloadHash = this.payloadHash({
      sekolahId: dto.sekolahId,
      amount: dto.amount,
      durationMonths: dto.durationMonths,
      paidAt: paidAt.toISOString(),
      method: dto.method,
      reference: dto.reference ?? null,
      note: dto.note ?? null,
    });

    try {
      return await this.prisma.$transaction(async (tx) => {
        const school = await lockWritableSchool(tx, dto.sekolahId);
        const lifecycle = await tx.sekolah.findUniqueOrThrow({
          where: { id: school.id },
          select: {
            subscription_initialized_at: true,
            subscription_start_at: true,
          },
        });
        const payment = await tx.schoolSubscriptionPayment.create({
          data: {
            transaction_number: this.periods.transactionNumber(),
            sekolah_id: school.id,
            school_name_snapshot: school.name,
            amount: new Prisma.Decimal(dto.amount),
            duration_months: dto.durationMonths,
            purpose: lifecycle.subscription_initialized_at
              ? SchoolSubscriptionPurpose.RENEWAL
              : SchoolSubscriptionPurpose.UNCLASSIFIED,
            paid_at: paidAt,
            method: dto.method,
            reference: dto.reference ?? null,
            note: dto.note ?? null,
            recorded_by_admin_id: actor.id,
            recorded_by_name_snapshot: actor.fullname,
            request_key: dto.requestKey,
            request_payload_hash: payloadHash,
          },
          select: this.listSelect(),
        });
        await this.audit.write(
          {
            scope: AuditScope.ADMINISTRATOR,
            actorType: AuditActorType.ADMINISTRATOR,
            actorId: actor.id,
            actorName: actor.fullname,
            outcome: AuditOutcome.SUCCESS,
            action: 'PAYMENT_RECORDED',
            module: 'Pembayaran Langganan',
            description: `Mencatat pembayaran langganan ${school.name ?? `#${school.id}`}`,
            sekolahId: school.id,
            targetType: 'SCHOOL',
            targetId: String(school.id),
            metadata: {
              paymentId: payment.id,
              transactionNumber: payment.transaction_number,
              amount: dto.amount,
              durationMonths: dto.durationMonths,
              method: dto.method,
            },
          },
          tx,
        );
        return { data: this.toListDto(payment) };
      });
    } catch (error) {
      if (this.isUniqueError(error)) {
        const existing = await this.prisma.schoolSubscriptionPayment.findUnique({
          where: {
            recorded_by_admin_id_request_key: {
              recorded_by_admin_id: actor.id,
              request_key: dto.requestKey,
            },
          },
          select: this.listSelect(),
        });
        if (existing && existing.request_payload_hash === payloadHash) {
          return { data: this.toListDto(existing) };
        }
        throw new ConflictException(
          'Request key sudah digunakan dengan payload berbeda',
        );
      }
      throw error;
    }
  }

  async findOne(id: string) {
    const payment = await this.prisma.schoolSubscriptionPayment.findUnique({
      where: { id },
      select: this.detailSelect(),
    });
    if (!payment) throw new NotFoundException('Pembayaran tidak ditemukan');
    return { data: this.toDetailDto(payment) };
  }

  async preview(id: string) {
    const payment = await this.prisma.schoolSubscriptionPayment.findUnique({
      where: { id },
      select: {
        id: true,
        sekolah_id: true,
        status: true,
        duration_months: true,
        purpose: true,
        sekolah: {
          select: {
            id: true,
            name: true,
            subscription_start_at: true,
            subscription_end_at: true,
            subscription_initialized_at: true,
          },
        },
      },
    });
    if (!payment) throw new NotFoundException('Pembayaran tidak ditemukan');
    this.assertPending(payment.status);
    const feePreview = this.brokerFees
      ? await this.brokerFees.previewForPayment(this.prisma, payment)
      : null;
    return {
      data: {
        paymentId: payment.id,
        school: payment.sekolah,
        ...this.periods.preview(payment.sekolah, payment.duration_months),
        ...(feePreview ?? {}),
      },
    };
  }

  async confirm(
    id: string,
    dto: ConfirmSubscriptionPaymentDto,
    actor: Actor,
  ) {
    return this.prisma.$transaction(
      async (tx) => {
        const found = await tx.schoolSubscriptionPayment.findUnique({
          where: { id },
          select: { sekolah_id: true },
        });
        if (!found) throw new NotFoundException('Pembayaran tidak ditemukan');
        await lockWritableSchool(tx, found.sekolah_id);
        await tx.$queryRaw`SELECT "id" FROM "SchoolSubscriptionPayment" WHERE "id" = ${id}::uuid FOR UPDATE`;

        const payment = await tx.schoolSubscriptionPayment.findUnique({
          where: { id },
          select: {
            ...this.listSelect(),
            sekolah: {
              select: {
                id: true,
                name: true,
                subscription_start_at: true,
                subscription_end_at: true,
                subscription_initialized_at: true,
              },
            },
          },
        });
        if (!payment) throw new NotFoundException('Pembayaran tidak ditemukan');
        if (payment.status === SubscriptionPaymentStatus.CONFIRMED) {
          return { data: this.toDetailDto(await this.detailById(tx, id)) };
        }
        this.assertPending(payment.status);

        const now = new Date();
        const preview = this.periods.preview(
          payment.sekolah,
          payment.duration_months,
          now,
        );
        if (preview.revision !== dto.expectedRevision) {
          throw new ConflictException({
            message:
              'Periode langganan berubah. Tinjau ulang preview sebelum mengonfirmasi.',
            reason_code: 'SUBSCRIPTION_PREVIEW_STALE',
          });
        }
        const feePreview = this.brokerFees
          ? await this.brokerFees.previewForPayment(tx, payment)
          : null;
        if (
          feePreview &&
          (!dto.expectedFeeRevision ||
            feePreview.feeRevision !== dto.expectedFeeRevision)
        ) {
          throw new ConflictException({
            message:
              'Hubungan atau tarif broker berubah. Tinjau ulang preview sebelum mengonfirmasi.',
            reason_code: 'BROKER_FEE_PREVIEW_STALE',
          });
        }

        await tx.schoolSubscriptionChange.create({
          data: {
            sekolah_id: payment.sekolah_id,
            type: 'PAYMENT',
            payment_id: payment.id,
            actor_admin_id: actor.id,
            actor_name_snapshot: actor.fullname,
            effective_from: preview.effectiveFrom,
            previous_start_at: preview.previousStartAt,
            previous_end_at: preview.previousEndAt,
            resulting_start_at: preview.resultingStartAt,
            resulting_end_at: preview.resultingEndAt,
            duration_months: payment.duration_months,
          },
        });
        await tx.sekolah.update({
          where: { id: payment.sekolah_id },
          data: {
            subscription_start_at: preview.resultingStartAt,
            subscription_end_at: preview.resultingEndAt,
          },
        });
        await tx.schoolSubscriptionPayment.update({
          where: { id },
          data: {
            status: SubscriptionPaymentStatus.CONFIRMED,
            confirmed_by_admin_id: actor.id,
            confirmed_by_name_snapshot: actor.fullname,
            confirmed_at: now,
          },
        });
        if (this.brokerFees) {
          await this.brokerFees.accrueForRenewal(tx, {
            ...payment,
            status: SubscriptionPaymentStatus.CONFIRMED,
            confirmed_at: now,
          });
        }
        await this.audit.write(
          {
            scope: AuditScope.ADMINISTRATOR,
            actorType: AuditActorType.ADMINISTRATOR,
            actorId: actor.id,
            actorName: actor.fullname,
            outcome: AuditOutcome.SUCCESS,
            action: 'PAYMENT_CONFIRMED',
            module: 'Pembayaran Langganan',
            description: `Mengonfirmasi pembayaran ${payment.transaction_number}`,
            sekolahId: payment.sekolah_id,
            targetType: 'SUBSCRIPTION_PAYMENT',
            targetId: payment.id,
            metadata: {
              transactionNumber: payment.transaction_number,
              amount: payment.amount.toFixed(0),
              previousEndAt: preview.previousEndAt?.toISOString() ?? null,
              resultingEndAt: preview.resultingEndAt.toISOString(),
            },
          },
          tx,
        );
        return { data: this.toDetailDto(await this.detailById(tx, id)) };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  async cancel(
    id: string,
    dto: CancelSubscriptionPaymentDto,
    actor: Actor,
  ) {
    if (!dto.reason.trim()) {
      throw new BadRequestException('Alasan pembatalan wajib diisi');
    }
    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.schoolSubscriptionPayment.findUnique({
        where: { id },
        select: { sekolah_id: true, status: true, transaction_number: true },
      });
      if (!payment) throw new NotFoundException('Pembayaran tidak ditemukan');
      await lockWritableSchool(tx, payment.sekolah_id);
      await tx.$queryRaw`SELECT "id" FROM "SchoolSubscriptionPayment" WHERE "id" = ${id}::uuid FOR UPDATE`;
      const current = await tx.schoolSubscriptionPayment.findUnique({
        where: { id },
        select: { status: true },
      });
      if (current?.status !== SubscriptionPaymentStatus.PENDING_CONFIRMATION) {
        throw new ConflictException(
          'Hanya pembayaran pending yang dapat dibatalkan',
        );
      }
      await tx.schoolSubscriptionPayment.update({
        where: { id },
        data: {
          status: SubscriptionPaymentStatus.CANCELLED,
          cancelled_by_admin_id: actor.id,
          cancelled_at: new Date(),
          cancel_reason: dto.reason.trim(),
        },
      });
      await this.audit.write(
        {
          scope: AuditScope.ADMINISTRATOR,
          actorType: AuditActorType.ADMINISTRATOR,
          actorId: actor.id,
          actorName: actor.fullname,
          outcome: AuditOutcome.SUCCESS,
          action: 'PAYMENT_CANCELLED',
          module: 'Pembayaran Langganan',
          description: `Membatalkan pembayaran ${payment.transaction_number}`,
          sekolahId: payment.sekolah_id,
          targetType: 'SUBSCRIPTION_PAYMENT',
          targetId: id,
          metadata: { reason: dto.reason.trim() },
        },
        tx,
      );
      return { data: this.toDetailDto(await this.detailById(tx, id)) };
    });
  }

  async adjust(dto: AdjustSubscriptionDto, actor: Actor) {
    return this.prisma.$transaction(
      async (tx) => {
        const policySchool = await lockWritableSchool(tx, dto.sekolahId);
        const school = await tx.sekolah.findUnique({
          where: { id: policySchool.id },
          select: {
            id: true,
            name: true,
            subscription_start_at: true,
            subscription_end_at: true,
          },
        });
        if (!school) throw new NotFoundException('Sekolah tidak ditemukan');
        const revision = subscriptionRevision(school);
        if (dto.expectedRevision && dto.expectedRevision !== revision) {
          throw new ConflictException({
            message: 'Periode langganan berubah. Muat ulang sebelum menyimpan.',
            reason_code: 'SUBSCRIPTION_PREVIEW_STALE',
          });
        }
        const preview = this.periods.preview(
          school,
          dto.durationMonths,
          new Date(),
        );
        const change = await tx.schoolSubscriptionChange.create({
          data: {
            sekolah_id: school.id,
            type: 'ADJUSTMENT',
            actor_admin_id: actor.id,
            actor_name_snapshot: actor.fullname,
            reason: dto.reason.trim(),
            effective_from: preview.effectiveFrom,
            previous_start_at: preview.previousStartAt,
            previous_end_at: preview.previousEndAt,
            resulting_start_at: preview.resultingStartAt,
            resulting_end_at: preview.resultingEndAt,
            duration_months: dto.durationMonths,
          },
        });
        await tx.sekolah.update({
          where: { id: school.id },
          data: {
            subscription_start_at: preview.resultingStartAt,
            subscription_end_at: preview.resultingEndAt,
          },
        });
        await this.audit.write(
          {
            scope: AuditScope.ADMINISTRATOR,
            actorType: AuditActorType.ADMINISTRATOR,
            actorId: actor.id,
            actorName: actor.fullname,
            outcome: AuditOutcome.SUCCESS,
            action: 'SUBSCRIPTION_ADJUSTED',
            module: 'Langganan Sekolah',
            description: `Menyesuaikan langganan ${school.name ?? `#${school.id}`}`,
            sekolahId: school.id,
            targetType: 'SCHOOL',
            targetId: String(school.id),
            metadata: {
              changeId: change.id,
              durationMonths: dto.durationMonths,
              reason: dto.reason.trim(),
            },
          },
          tx,
        );
        return {
          data: {
            ...preview,
            effectiveFrom: preview.effectiveFrom.toISOString(),
            resultingStartAt: preview.resultingStartAt.toISOString(),
            resultingEndAt: preview.resultingEndAt.toISOString(),
            previousStartAt: preview.previousStartAt?.toISOString() ?? null,
            previousEndAt: preview.previousEndAt?.toISOString() ?? null,
          },
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  async uploadProof(
    id: string,
    file: Express.Multer.File | undefined,
    actor: Actor,
    expectedRevision?: number,
  ) {
    if (!file) throw new BadRequestException('Berkas bukti wajib diunggah');
    if (file.size > PROOF_MAX_SIZE) {
      throw new PayloadTooLargeException('Ukuran bukti maksimal 5 MB');
    }
    const validated = await this.validateProof(file);
    await fs.promises.mkdir(PAYMENT_PROOF_ROOT, { recursive: true });
    const storageName = `${randomUUID()}.${validated.extension}`;
    const finalPath = this.containedPath(PAYMENT_PROOF_ROOT, storageName);
    const tempPath = `${finalPath}.tmp`;
    await fs.promises.writeFile(tempPath, file.buffer, { flag: 'wx' });
    let committed = false;

    try {
      const result = await this.prisma.$transaction(
        async (tx) => {
          const payment = await tx.schoolSubscriptionPayment.findUnique({
            where: { id },
            select: {
              sekolah_id: true,
              status: true,
              proof_revision: true,
              proof_storage_name: true,
            },
          });
          if (!payment) throw new NotFoundException('Pembayaran tidak ditemukan');
          await lockWritableSchool(tx, payment.sekolah_id);
          await tx.$queryRaw`SELECT "id" FROM "SchoolSubscriptionPayment" WHERE "id" = ${id}::uuid FOR UPDATE`;
          const current = await tx.schoolSubscriptionPayment.findUnique({
            where: { id },
            select: { status: true, proof_revision: true, proof_storage_name: true },
          });
          if (current?.status !== SubscriptionPaymentStatus.PENDING_CONFIRMATION) {
            throw new ConflictException(
              'Bukti pembayaran hanya dapat diubah saat status pending',
            );
          }
          if (
            expectedRevision !== undefined &&
            expectedRevision !== current.proof_revision
          ) {
            throw new ConflictException({
              message: 'Bukti telah berubah. Muat ulang lalu coba lagi.',
              reason_code: 'PROOF_REVISION_STALE',
            });
          }
          await fs.promises.rename(tempPath, finalPath);
          await tx.schoolSubscriptionPayment.update({
            where: { id },
            data: {
              proof_original_name: validated.originalName,
              proof_storage_name: storageName,
              proof_mime_type: validated.mimeType,
              proof_size: file.size,
              proof_revision: { increment: 1 },
            },
          });
          await this.audit.write(
            {
              scope: AuditScope.ADMINISTRATOR,
              actorType: AuditActorType.ADMINISTRATOR,
              actorId: actor.id,
              actorName: actor.fullname,
              outcome: AuditOutcome.SUCCESS,
              action: 'PAYMENT_PROOF_UPDATED',
              module: 'Pembayaran Langganan',
              description: 'Bukti pembayaran langganan diperbarui.',
              sekolahId: payment.sekolah_id,
              targetType: 'SUBSCRIPTION_PAYMENT',
              targetId: id,
              metadata: { size: file.size, mimeType: validated.mimeType },
            },
            tx,
          );
          return {
            previousStorageName: current.proof_storage_name,
            proofRevision: current.proof_revision + 1,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
      committed = true;
      if (result.previousStorageName) {
        await this.removeProofFile(result.previousStorageName);
      }
      return { data: { proofRevision: result.proofRevision } };
    } catch (error) {
      await fs.promises.unlink(tempPath).catch(() => undefined);
      if (!committed && (await this.exists(finalPath))) {
        await fs.promises.unlink(finalPath).catch(() => undefined);
      }
      throw error;
    }
  }

  async getProof(id: string) {
    const payment = await this.prisma.schoolSubscriptionPayment.findUnique({
      where: { id },
      select: {
        proof_storage_name: true,
        proof_original_name: true,
        proof_mime_type: true,
      },
    });
    if (!payment?.proof_storage_name) {
      throw new NotFoundException('Bukti pembayaran tidak ditemukan');
    }
    const filePath = this.containedPath(
      PAYMENT_PROOF_ROOT,
      payment.proof_storage_name,
    );
    if (!(await this.exists(filePath))) {
      throw new NotFoundException('Bukti pembayaran tidak ditemukan');
    }
    return {
      path: filePath,
      originalName: payment.proof_original_name || 'bukti-pembayaran',
      mimeType: payment.proof_mime_type || 'application/octet-stream',
    };
  }

  private async detailById(tx: Prisma.TransactionClient, id: string) {
    const payment = await tx.schoolSubscriptionPayment.findUnique({
      where: { id },
      select: this.detailSelect(),
    });
    if (!payment) throw new NotFoundException('Pembayaran tidak ditemukan');
    return payment;
  }

  private listSelect() {
    return {
      id: true,
      transaction_number: true,
      sekolah_id: true,
      school_name_snapshot: true,
      amount: true,
      currency: true,
      duration_months: true,
        purpose: true,
      paid_at: true,
      method: true,
      reference: true,
      note: true,
      status: true,
      request_payload_hash: true,
      proof_revision: true,
      proof_storage_name: true,
      recorded_by_name_snapshot: true,
      confirmed_at: true,
      confirmed_by_name_snapshot: true,
      cancelled_at: true,
      cancel_reason: true,
      created_at: true,
    } satisfies Prisma.SchoolSubscriptionPaymentSelect;
  }

  private detailSelect() {
    return {
      ...this.listSelect(),
      school_name_snapshot: true,
      sekolah: {
        select: { id: true, uuid: true, name: true, kabupaten_kota: true },
      },
      subscriptionChange: {
        select: {
          id: true,
          type: true,
          reason: true,
          effective_from: true,
          previous_start_at: true,
          previous_end_at: true,
          resulting_start_at: true,
          resulting_end_at: true,
          duration_months: true,
          created_at: true,
        },
      },
      brokerFeeAccruals: {
        select: {
          id: true,
          broker_id: true,
          broker_name_snapshot: true,
          fee_amount: true,
          accrued_at: true,
          allocations: {
            where: { payment: { status: 'POSTED' } },
            select: { amount: true },
          },
        },
        orderBy: { broker_id: 'asc' },
      },
    } satisfies Prisma.SchoolSubscriptionPaymentSelect;
  }

  private toListDto(payment: any) {
    return {
      id: payment.id,
      transactionNumber: payment.transaction_number,
      schoolId: payment.sekolah_id,
      schoolName: payment.school_name_snapshot,
      amount: payment.amount.toFixed(0),
      currency: payment.currency,
      durationMonths: payment.duration_months,
      purpose: payment.purpose,
      paidAt: payment.paid_at.toISOString(),
      method: payment.method,
      reference: payment.reference,
      note: payment.note,
      status: payment.status,
      proofAvailable: Boolean(payment.proof_storage_name),
      proofRevision: payment.proof_revision,
      recordedByName: payment.recorded_by_name_snapshot,
      confirmedAt: payment.confirmed_at?.toISOString() ?? null,
      confirmedByName: payment.confirmed_by_name_snapshot,
      cancelledAt: payment.cancelled_at?.toISOString() ?? null,
      cancelReason: payment.cancel_reason,
      createdAt: payment.created_at.toISOString(),
    };
  }

  private toDetailDto(payment: any) {
    return {
      ...this.toListDto(payment),
      school: payment.sekolah ?? null,
      subscriptionChange: payment.subscriptionChange
        ? {
            ...payment.subscriptionChange,
            effectiveFrom:
              payment.subscriptionChange.effective_from.toISOString(),
            previousStartAt:
              payment.subscriptionChange.previous_start_at?.toISOString() ??
              null,
            previousEndAt:
              payment.subscriptionChange.previous_end_at?.toISOString() ?? null,
            resultingStartAt:
              payment.subscriptionChange.resulting_start_at.toISOString(),
            resultingEndAt:
              payment.subscriptionChange.resulting_end_at.toISOString(),
            createdAt: payment.subscriptionChange.created_at.toISOString(),
          }
        : null,
      brokerFees:
        payment.brokerFeeAccruals?.map((accrual: any) => {
          const paid = accrual.allocations.reduce(
            (sum: Prisma.Decimal, allocation: { amount: Prisma.Decimal }) =>
              sum.add(allocation.amount),
            new Prisma.Decimal(0),
          );
          return {
            id: accrual.id,
            brokerId: accrual.broker_id,
            brokerName: accrual.broker_name_snapshot,
            feeAmount: accrual.fee_amount.toFixed(0),
            paid: paid.toFixed(0),
            outstanding: accrual.fee_amount.sub(paid).toFixed(0),
            accruedAt: accrual.accrued_at.toISOString(),
          };
        }) ?? [],
    };
  }

  private assertPending(status: SubscriptionPaymentStatus) {
    if (status !== SubscriptionPaymentStatus.PENDING_CONFIRMATION) {
      throw new ConflictException('Pembayaran bukan berstatus pending');
    }
  }

  private payloadHash(payload: unknown) {
    return createHash('sha256').update(this.stableJson(payload)).digest('hex');
  }

  private stableJson(value: unknown): string {
    if (!value || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) {
      return `[${value.map((item) => this.stableJson(item)).join(',')}]`;
    }
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, child]) => `${JSON.stringify(key)}:${this.stableJson(child)}`)
      .join(',')}}`;
  }

  private isUniqueError(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }

  private containedPath(root: string, name: string) {
    const resolvedRoot = path.resolve(root);
    const resolved = path.resolve(resolvedRoot, name);
    if (!resolved.startsWith(`${resolvedRoot}${path.sep}`)) {
      throw new BadRequestException('Path berkas tidak valid');
    }
    return resolved;
  }

  private async validateProof(file: Express.Multer.File) {
    const originalName = path.basename(file.originalname || 'bukti');
    const isPdf =
      file.mimetype === 'application/pdf' &&
      file.buffer.subarray(0, 5).toString('ascii') === '%PDF-';
    if (isPdf) {
      return { extension: 'pdf', mimeType: 'application/pdf', originalName };
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      throw new UnsupportedMediaTypeException(
        'Bukti harus berupa gambar JPEG/PNG/WebP atau PDF',
      );
    }
    try {
      const metadata = await sharp(file.buffer, {
        limitInputPixels: 40_000_000,
      }).metadata();
      if (!metadata.width || !metadata.height) throw new Error('invalid');
      const extension =
        metadata.format === 'jpeg'
          ? 'jpg'
          : metadata.format === 'png'
            ? 'png'
            : 'webp';
      return {
        extension,
        mimeType:
          extension === 'jpg' ? 'image/jpeg' : `image/${extension}`,
        originalName,
      };
    } catch {
      throw new UnsupportedMediaTypeException('Berkas gambar tidak valid');
    }
  }

  private async exists(filePath: string) {
    try {
      await fs.promises.access(filePath, fs.constants.R_OK);
      return true;
    } catch {
      return false;
    }
  }

  private async removeProofFile(storageName: string) {
    try {
      await fs.promises.unlink(
        this.containedPath(PAYMENT_PROOF_ROOT, storageName),
      );
    } catch {
      // Cleanup file lama bersifat best effort setelah transaksi committed.
    }
  }

  private parseDateBoundary(value: string) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const parsed = DateTime.fromISO(value, { zone: PLATFORM_TIMEZONE })
        .startOf('day')
        .toUTC()
        .toJSDate();
      if (Number.isNaN(parsed.getTime())) {
        throw new BadRequestException('Tanggal filter tidak valid');
      }
      return parsed;
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException('Tanggal filter tidak valid');
    }
    return parsed;
  }
}
