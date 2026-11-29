import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AuditActorType,
  AuditOutcome,
  AuditScope,
  BrokerFeePaymentStatus,
  Prisma,
  SchoolSubscriptionPurpose,
  SubscriptionPaymentStatus,
} from '@prisma/client';
import { createHash, randomUUID } from 'node:crypto';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateBrokerFeePaymentDto,
  FindBrokerFeeAccrualsDto,
  FindBrokerFeePaymentsDto,
  VoidBrokerFeePaymentDto,
} from './dto/broker.dto';

type Actor = { id: number; username: string; fullname: string };

@Injectable()
export class BrokerFeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditLogService,
  ) {}

  async previewForPayment(
    client: Prisma.TransactionClient | PrismaService,
    payment: {
      id: string;
      sekolah_id: number;
      duration_months: number;
      purpose: SchoolSubscriptionPurpose;
      status: SubscriptionPaymentStatus;
    },
  ) {
    const relations = await client.schoolBroker.findMany({
      where: {
        sekolah_id: payment.sekolah_id,
        is_active: true,
        broker: { is_active: true },
      },
      select: {
        id: true,
        broker_id: true,
        fee_amount: true,
        revision: true,
        broker: { select: { name: true } },
      },
      orderBy: { broker_id: 'asc' },
    });
    const canAccrue =
      payment.status === SubscriptionPaymentStatus.PENDING_CONFIRMATION &&
      payment.purpose === SchoolSubscriptionPurpose.RENEWAL &&
      payment.duration_months === 12;
    const eligibleRelations = canAccrue ? relations : [];
    const brokers = eligibleRelations.map((relation) => ({
      schoolBrokerId: relation.id,
      brokerId: relation.broker_id,
      brokerName: relation.broker.name,
      feeAmount: relation.fee_amount.toFixed(0),
      revision: relation.revision,
    }));
    const totalFee = eligibleRelations
      .reduce((sum, relation) => sum.add(relation.fee_amount), new Prisma.Decimal(0))
      .toFixed(0);
    return {
      purpose: payment.purpose,
      feeEligible: canAccrue,
      feeRevision: createHash('sha256')
        .update(
          JSON.stringify({
            purpose: payment.purpose,
            durationMonths: payment.duration_months,
            brokers: brokers.map((broker) => [
              broker.brokerId,
              broker.feeAmount,
              broker.revision,
            ]),
          }),
        )
        .digest('hex'),
      brokers,
      totalFee,
    };
  }

  async accrueForRenewal(
    tx: Prisma.TransactionClient,
    payment: {
      id: string;
      sekolah_id: number;
      school_name_snapshot: string | null;
      transaction_number: string;
      duration_months: number;
      purpose: SchoolSubscriptionPurpose;
      status: SubscriptionPaymentStatus;
      confirmed_at: Date | null;
    },
  ) {
    if (
      payment.status !== SubscriptionPaymentStatus.CONFIRMED ||
      payment.purpose !== SchoolSubscriptionPurpose.RENEWAL ||
      payment.duration_months !== 12
    ) {
      return 0;
    }
    const relations = await tx.schoolBroker.findMany({
      where: {
        sekolah_id: payment.sekolah_id,
        is_active: true,
        broker: { is_active: true },
      },
      include: { broker: { select: { name: true } } },
      orderBy: { broker_id: 'asc' },
    });
    if (relations.length === 0) return 0;
    const result = await tx.brokerFeeAccrual.createMany({
      data: relations.map((relation) => ({
        id: randomUUID(),
        subscription_payment_id: payment.id,
        school_broker_id: relation.id,
        broker_id: relation.broker_id,
        sekolah_id: payment.sekolah_id,
        broker_name_snapshot: relation.broker.name,
        school_name_snapshot: payment.school_name_snapshot,
        transaction_number_snapshot: payment.transaction_number,
        fee_amount: relation.fee_amount,
        source_revision: relation.revision,
        accrued_at: payment.confirmed_at ?? new Date(),
      })),
      skipDuplicates: true,
    });
    return result.count;
  }

  async findAllAccruals(query: FindBrokerFeeAccrualsDto) {
    const where: Prisma.BrokerFeeAccrualWhereInput = {
      ...(query.brokerId ? { broker_id: query.brokerId } : {}),
      ...(query.sekolahId ? { sekolah_id: query.sekolahId } : {}),
      ...(query.transactionNumber
        ? {
            transaction_number_snapshot: {
              contains: query.transactionNumber.trim(),
              mode: 'insensitive',
            },
          }
        : {}),
    };
    const rows = await this.prisma.brokerFeeAccrual.findMany({
      where,
      include: {
        allocations: {
          where: { payment: { status: BrokerFeePaymentStatus.POSTED } },
          select: { amount: true },
        },
      },
      orderBy: [{ accrued_at: 'desc' }, { id: 'desc' }],
    });
    const mapped = rows.map((row) => this.toAccrualDto(row));
    const filtered = query.balanceStatus
      ? mapped.filter((row) => row.balanceStatus === query.balanceStatus)
      : mapped;
    const summary = this.accrualSummary(filtered);
    return {
      data: {
        list: filtered.slice(
          (query.page - 1) * query.limit,
          query.page * query.limit,
        ),
        total: filtered.length,
        page: query.page,
        limit: query.limit,
        summary,
      },
    };
  }

  async findAllPayments(query: FindBrokerFeePaymentsDto) {
    const term = query.search?.trim();
    const where: Prisma.BrokerFeePaymentWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(term
        ? {
            OR: [
              {
                payment_number: {
                  contains: term,
                  mode: 'insensitive',
                },
              },
              {
                broker_name_snapshot: {
                  contains: term,
                  mode: 'insensitive',
                },
              },
              { reference: { contains: term, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [list, total, aggregate] = await this.prisma.$transaction([
      this.prisma.brokerFeePayment.findMany({
        where,
        orderBy: [{ paid_at: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.brokerFeePayment.count({ where }),
      this.prisma.brokerFeePayment.aggregate({
        where,
        _sum: { amount: true },
      }),
    ]);
    return {
      data: {
        list: list.map((payment) => this.toPaymentDto(payment)),
        total,
        page: query.page,
        limit: query.limit,
        summary: {
          totalAmount: (aggregate._sum.amount ?? new Prisma.Decimal(0)).toFixed(0),
        },
      },
    };
  }

  async findOnePayment(id: string) {
    const payment = await this.prisma.brokerFeePayment.findUnique({
      where: { id },
      include: {
        allocations: {
          include: {
            accrual: {
              include: {
                sekolah: { select: { id: true, name: true } },
              },
            },
          },
          orderBy: { created_at: 'asc' },
        },
      },
    });
    if (!payment) throw new NotFoundException('Pembayaran fee tidak ditemukan');
    return {
      data: {
        ...this.toPaymentDto(payment),
        allocations: payment.allocations.map((allocation) => ({
          id: allocation.id,
          accrualId: allocation.accrual_id,
          amount: allocation.amount.toFixed(0),
          schoolId: allocation.accrual.sekolah_id,
          schoolName: allocation.accrual.school_name_snapshot,
          transactionNumber: allocation.accrual.transaction_number_snapshot,
          feeAmount: allocation.accrual.fee_amount.toFixed(0),
        })),
      },
    };
  }

  async createPayment(dto: CreateBrokerFeePaymentDto, actor: Actor) {
    const paidAt = new Date(dto.paidAt);
    if (Number.isNaN(paidAt.getTime()) || paidAt > new Date()) {
      throw new BadRequestException('Tanggal pembayaran fee tidak valid');
    }
    const allocations = this.normalizeAllocations(dto.allocations);
    const requestedTotal = allocations.reduce(
      (sum, allocation) => sum.add(allocation.amount),
      new Prisma.Decimal(0),
    );
    if (!requestedTotal.equals(new Prisma.Decimal(dto.amount))) {
      throw new BadRequestException('Total pembayaran harus sama dengan alokasi');
    }
    const payloadHash = this.hash({
      brokerId: dto.brokerId,
      amount: dto.amount,
      paidAt: paidAt.toISOString(),
      method: dto.method,
      reference: dto.reference ?? null,
      note: dto.note ?? null,
      allocations: allocations.map((allocation) => [
        allocation.accrualId,
        allocation.amount.toFixed(0),
      ]),
    });

    const prior = await this.findIdempotentPayment(
      actor.id,
      dto.requestKey,
    );
    if (prior) {
      if (prior.request_payload_hash === payloadHash) {
        return { data: this.toPaymentDto(prior) };
      }
      throw new ConflictException(
        'Request key sudah digunakan dengan payload berbeda',
      );
    }

    try {
      const payment = await this.prisma.$transaction(
        async (tx) => {
          await this.lockBroker(tx, dto.brokerId);
          const broker = await tx.broker.findUnique({
            where: { id: dto.brokerId },
          });
          if (!broker) {
            throw new BadRequestException('Broker tidak ditemukan');
          }
          await this.lockAccruals(
            tx,
            allocations.map((allocation) => allocation.accrualId),
          );
          const accruals = await tx.brokerFeeAccrual.findMany({
            where: {
              id: { in: allocations.map((allocation) => allocation.accrualId) },
            },
            include: {
              allocations: {
                where: { payment: { status: BrokerFeePaymentStatus.POSTED } },
                select: { amount: true },
              },
            },
          });
          if (accruals.length !== allocations.length) {
            throw new NotFoundException('Salah satu hak fee tidak ditemukan');
          }
          const byId = new Map(accruals.map((accrual) => [accrual.id, accrual]));
          for (const allocation of allocations) {
            const accrual = byId.get(allocation.accrualId)!;
            if (accrual.broker_id !== dto.brokerId) {
              throw new BadRequestException(
                'Alokasi memuat hak fee milik broker lain',
              );
            }
            const paid = accrual.allocations.reduce(
              (sum, row) => sum.add(row.amount),
              new Prisma.Decimal(0),
            );
            const outstanding = accrual.fee_amount.sub(paid);
            if (allocation.amount.greaterThan(outstanding)) {
              throw new ConflictException(
                'Alokasi melebihi sisa hak fee. Muat ulang lalu coba lagi.',
              );
            }
          }
          const created = await tx.brokerFeePayment.create({
            data: {
              payment_number: this.paymentNumber(),
              broker_id: broker.id,
              broker_name_snapshot: broker.name,
              bank_name_snapshot: broker.bank_name,
              account_number_snapshot: broker.account_number,
              account_holder_snapshot: broker.account_holder,
              amount: requestedTotal,
              paid_at: paidAt,
              method: dto.method,
              reference: dto.reference ?? null,
              note: dto.note ?? null,
              recorded_by_admin_id: actor.id,
              recorded_by_name_snapshot: actor.fullname,
              request_key: dto.requestKey,
              request_payload_hash: payloadHash,
            },
          });
          await tx.brokerFeePaymentAllocation.createMany({
            data: allocations.map((allocation) => ({
              payment_id: created.id,
              accrual_id: allocation.accrualId,
              amount: allocation.amount,
            })),
          });
          await this.audit.write(
            {
              scope: AuditScope.ADMINISTRATOR,
              actorType: AuditActorType.ADMINISTRATOR,
              actorId: actor.id,
              actorName: actor.fullname,
              outcome: AuditOutcome.SUCCESS,
              action: 'BROKER_FEE_PAYMENT_POSTED',
              module: 'Pembayaran Fee Broker',
              description: `Mencatat pembayaran fee ${created.payment_number}.`,
              targetType: 'BROKER_FEE_PAYMENT',
              targetId: created.id,
              metadata: {
                brokerId: broker.id,
                amount: requestedTotal.toFixed(0),
                allocationCount: allocations.length,
              },
            },
            tx,
          );
          return created;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
      return { data: this.toPaymentDto(payment) };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing = await this.findIdempotentPayment(
          actor.id,
          dto.requestKey,
        );
        if (existing?.request_payload_hash === payloadHash) {
          return { data: this.toPaymentDto(existing) };
        }
        throw new ConflictException(
          'Request key sudah digunakan dengan payload berbeda',
        );
      }
      throw error;
    }
  }

  async voidPayment(
    id: string,
    dto: VoidBrokerFeePaymentDto,
    actor: Actor,
  ) {
    const reason = dto.reason.trim();
    if (!reason) throw new BadRequestException('Alasan void wajib diisi');
    return this.prisma.$transaction(
      async (tx) => {
        const found = await tx.brokerFeePayment.findUnique({
          where: { id },
          select: { broker_id: true },
        });
        if (!found) throw new NotFoundException('Pembayaran fee tidak ditemukan');
        await this.lockBroker(tx, found.broker_id);
        await tx.$queryRaw`SELECT "id" FROM "BrokerFeePayment" WHERE "id" = ${id}::uuid FOR UPDATE`;
        const payment = await tx.brokerFeePayment.findUnique({
          where: { id },
        });
        if (!payment) throw new NotFoundException('Pembayaran fee tidak ditemukan');
        if (payment.status === BrokerFeePaymentStatus.VOIDED) {
          return { data: this.toPaymentDto(payment) };
        }
        const voided = await tx.brokerFeePayment.update({
          where: { id },
          data: {
            status: BrokerFeePaymentStatus.VOIDED,
            void_reason: reason,
            voided_by_admin_id: actor.id,
            voided_at: new Date(),
          },
        });
        await this.audit.write(
          {
            scope: AuditScope.ADMINISTRATOR,
            actorType: AuditActorType.ADMINISTRATOR,
            actorId: actor.id,
            actorName: actor.fullname,
            outcome: AuditOutcome.SUCCESS,
            action: 'BROKER_FEE_PAYMENT_VOIDED',
            module: 'Pembayaran Fee Broker',
            description: `Membatalkan pembayaran fee ${payment.payment_number}.`,
            targetType: 'BROKER_FEE_PAYMENT',
            targetId: id,
            metadata: { reason },
          },
          tx,
        );
        return { data: this.toPaymentDto(voided) };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  private normalizeAllocations(
    allocations: Array<{ accrualId: string; amount: string }>,
  ) {
    if (allocations.length === 0) {
      throw new BadRequestException('Minimal satu alokasi fee diperlukan');
    }
    const seen = new Set<string>();
    return [...allocations]
      .sort((left, right) => left.accrualId.localeCompare(right.accrualId))
      .map((allocation) => {
        if (seen.has(allocation.accrualId)) {
          throw new BadRequestException('Hak fee duplikat dalam alokasi');
        }
        seen.add(allocation.accrualId);
        const amount = new Prisma.Decimal(allocation.amount);
        if (!amount.greaterThan(0)) {
          throw new BadRequestException('Nominal alokasi harus positif');
        }
        return { accrualId: allocation.accrualId, amount };
      });
  }

  private async findIdempotentPayment(
    adminId: number,
    requestKey: string,
  ) {
    return this.prisma.brokerFeePayment.findUnique({
      where: {
        recorded_by_admin_id_request_key: {
          recorded_by_admin_id: adminId,
          request_key: requestKey,
        },
      },
    });
  }

  private toAccrualDto(row: {
    id: string;
    subscription_payment_id: string;
    broker_id: number;
    sekolah_id: number;
    broker_name_snapshot: string;
    school_name_snapshot: string | null;
    transaction_number_snapshot: string;
    fee_amount: Prisma.Decimal;
    accrued_at: Date;
    allocations: Array<{ amount: Prisma.Decimal }>;
  }) {
    const paid = row.allocations.reduce(
      (sum, allocation) => sum.add(allocation.amount),
      new Prisma.Decimal(0),
    );
    const outstanding = row.fee_amount.sub(paid);
    return {
      id: row.id,
      paymentId: row.subscription_payment_id,
      brokerId: row.broker_id,
      brokerName: row.broker_name_snapshot,
      schoolId: row.sekolah_id,
      schoolName: row.school_name_snapshot,
      transactionNumber: row.transaction_number_snapshot,
      feeAmount: row.fee_amount.toFixed(0),
      paid: paid.toFixed(0),
      outstanding: outstanding.toFixed(0),
      balanceStatus: outstanding.isZero()
        ? ('LUNAS' as const)
        : paid.isZero()
          ? ('BELUM_DIBAYAR' as const)
          : ('SEBAGIAN' as const),
      accruedAt: row.accrued_at.toISOString(),
    };
  }

  private accrualSummary(
    rows: Array<{ feeAmount: string; paid: string; outstanding: string }>,
  ) {
    return rows.reduce(
      (summary, row) => ({
        totalFee: new Prisma.Decimal(summary.totalFee)
          .add(row.feeAmount)
          .toFixed(0),
        paid: new Prisma.Decimal(summary.paid).add(row.paid).toFixed(0),
        outstanding: new Prisma.Decimal(summary.outstanding)
          .add(row.outstanding)
          .toFixed(0),
      }),
      { totalFee: '0', paid: '0', outstanding: '0' },
    );
  }

  private async lockBroker(tx: Prisma.TransactionClient, brokerId: number) {
    await tx.$queryRaw`SELECT "id" FROM "Broker" WHERE "id" = ${brokerId} FOR UPDATE`;
  }

  private async lockAccruals(
    tx: Prisma.TransactionClient,
    ids: string[],
  ) {
    const ordered = [...new Set(ids)].sort();
    await tx.$queryRaw(
      Prisma.sql`SELECT "id" FROM "BrokerFeeAccrual" WHERE "id" IN (${Prisma.join(
        ordered.map((id) => Prisma.sql`${id}::uuid`),
      )}) ORDER BY "id" FOR UPDATE`,
    );
  }

  private toPaymentDto(payment: {
    id: string;
    payment_number: string;
    broker_id: number;
    broker_name_snapshot: string;
    bank_name_snapshot: string | null;
    account_number_snapshot: string | null;
    account_holder_snapshot: string | null;
    amount: Prisma.Decimal;
    paid_at: Date;
    method: string;
    reference: string | null;
    note: string | null;
    recorded_by_name_snapshot: string;
    status: BrokerFeePaymentStatus;
    void_reason: string | null;
    voided_at: Date | null;
    created_at: Date;
  }) {
    return {
      id: payment.id,
      paymentNumber: payment.payment_number,
      brokerId: payment.broker_id,
      brokerName: payment.broker_name_snapshot,
      bankName: payment.bank_name_snapshot,
      accountNumber: payment.account_number_snapshot,
      accountHolder: payment.account_holder_snapshot,
      amount: payment.amount.toFixed(0),
      paidAt: payment.paid_at.toISOString(),
      method: payment.method,
      reference: payment.reference,
      note: payment.note,
      recordedByName: payment.recorded_by_name_snapshot,
      status: payment.status,
      voidReason: payment.void_reason,
      voidedAt: payment.voided_at?.toISOString() ?? null,
      createdAt: payment.created_at.toISOString(),
    };
  }

  private hash(value: unknown) {
    return createHash('sha256').update(this.stableJson(value)).digest('hex');
  }

  private stableJson(value: unknown): string {
    if (!value || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) {
      return `[${value.map((entry) => this.stableJson(entry)).join(',')}]`;
    }
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => `${JSON.stringify(key)}:${this.stableJson(child)}`)
      .join(',')}}`;
  }

  private paymentNumber() {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `BF-${date}-${randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase()}`;
  }
}
