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
} from '@prisma/client';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateBrokerDto,
  FindBrokersDto,
  UpdateBrokerDto,
} from './dto/broker.dto';

type Actor = { id: number; username: string; fullname: string };

@Injectable()
export class BrokersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditLogService,
  ) {}

  async findAll(query: FindBrokersDto) {
    const term = query.search?.trim();
    const where: Prisma.BrokerWhereInput = term
      ? {
          OR: [
            { name: { contains: term, mode: 'insensitive' } },
            { phone: { contains: term, mode: 'insensitive' } },
            { account_holder: { contains: term, mode: 'insensitive' } },
          ],
        }
      : {};
    const [brokers, total] = await this.prisma.$transaction([
      this.prisma.broker.findMany({
        where,
        include: {
          schoolBrokers: {
            include: { sekolah: { select: { id: true, name: true } } },
            orderBy: { sekolah_id: 'asc' },
          },
        },
        orderBy: [{ is_active: 'desc' }, { name: 'asc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.broker.count({ where }),
    ]);
    const balances = await this.balancesByBroker(
      brokers.map((broker) => broker.id),
    );
    return {
      data: {
        list: brokers.map((broker) => ({
          ...this.toDto(broker),
          ...(balances.get(broker.id) ?? {
            totalFee: '0',
            paid: '0',
            outstanding: '0',
          }),
        })),
        total,
        page: query.page,
        limit: query.limit,
      },
    };
  }

  async options(search?: string, includeArchivedWithDebt = false) {
    const term = search?.trim();
    const rows = await this.prisma.broker.findMany({
      where: {
        ...(includeArchivedWithDebt ? {} : { is_active: true }),
        ...(term
          ? { name: { contains: term, mode: 'insensitive' as const } }
          : {}),
      },
      select: { id: true, name: true, is_active: true },
      orderBy: { name: 'asc' },
      ...(includeArchivedWithDebt ? {} : { take: 100 }),
    });
    if (!includeArchivedWithDebt) {
      return {
        data: rows.map((broker) => ({
          id: broker.id,
          name: broker.name,
          isActive: true,
          outstanding: '0',
        })),
      };
    }
    const balances = await this.balancesByBroker(
      rows.map((broker) => broker.id),
    );
    return {
      data: rows
        .filter(
          (broker) =>
            broker.is_active ||
            new Prisma.Decimal(
              balances.get(broker.id)?.outstanding ?? '0',
            ).greaterThan(0),
        )
        .map((broker) => ({
          id: broker.id,
          name: broker.name,
          isActive: broker.is_active,
          outstanding: balances.get(broker.id)?.outstanding ?? '0',
        })),
    };
  }

  async findOne(id: number) {
    const broker = await this.prisma.broker.findUnique({
      where: { id },
      include: {
        schoolBrokers: {
          include: { sekolah: { select: { id: true, name: true } } },
        },
      },
    });
    if (!broker) throw new NotFoundException('Broker tidak ditemukan');
    const balances = await this.balancesByBroker([id]);
    return {
      data: {
        ...this.toDto(broker),
        ...(balances.get(id) ?? {
          totalFee: '0',
          paid: '0',
          outstanding: '0',
        }),
        schools: broker.schoolBrokers.map((relation) => ({
          id: relation.id,
          schoolId: relation.sekolah.id,
          schoolName: relation.sekolah.name,
          feeAmount: relation.fee_amount.toFixed(0),
          isActive: relation.is_active,
          revision: relation.revision,
        })),
      },
    };
  }

  async create(dto: CreateBrokerDto, actor: Actor) {
    const broker = await this.prisma.$transaction(async (tx) => {
      const created = await tx.broker.create({
        data: this.writeData(dto),
        include: { schoolBrokers: { include: { sekolah: true } } },
      });
      await this.audit.write(
        {
          scope: AuditScope.ADMINISTRATOR,
          actorType: AuditActorType.ADMINISTRATOR,
          actorId: actor.id,
          actorName: actor.fullname,
          outcome: AuditOutcome.SUCCESS,
          action: 'BROKER_CREATED',
          module: 'Daftar Broker',
          description: `Membuat broker ${created.name}.`,
          targetType: 'BROKER',
          targetId: String(created.id),
        },
        tx,
      );
      return created;
    });
    return { data: this.toDto(broker) };
  }

  async update(id: number, dto: UpdateBrokerDto, actor: Actor) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.broker.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException('Broker tidak ditemukan');
      const updated = await tx.broker.update({
        where: { id },
        data: this.writeData(dto),
        include: {
          schoolBrokers: {
            include: { sekolah: { select: { id: true, name: true } } },
          },
        },
      });
      await this.audit.write(
        {
          scope: AuditScope.ADMINISTRATOR,
          actorType: AuditActorType.ADMINISTRATOR,
          actorId: actor.id,
          actorName: actor.fullname,
          outcome: AuditOutcome.SUCCESS,
          action: 'BROKER_UPDATED',
          module: 'Daftar Broker',
          description: `Memperbarui broker ${updated.name}.`,
          targetType: 'BROKER',
          targetId: String(id),
        },
        tx,
      );
      return { data: this.toDto(updated) };
    });
  }

  async archive(id: number, actor: Actor) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Broker" WHERE "id" = ${id} FOR UPDATE`;
      const broker = await tx.broker.findUnique({
        where: { id },
        include: {
          _count: {
            select: { schoolBrokers: { where: { is_active: true } } },
          },
        },
      });
      if (!broker) throw new NotFoundException('Broker tidak ditemukan');
      if (!broker.is_active) return { data: this.toDto(broker) };
      if (broker._count.schoolBrokers > 0) {
        throw new ConflictException(
          'Broker masih memiliki hubungan sekolah aktif. Nonaktifkan hubungan tersebut terlebih dahulu.',
        );
      }
      const balance = (await this.balancesByBroker([id], tx)).get(id);
      if (
        new Prisma.Decimal(balance?.outstanding ?? '0').greaterThan(0)
      ) {
        throw new ConflictException(
          'Broker masih memiliki fee belum dibayar dan belum dapat diarsipkan.',
        );
      }
      const archived = await tx.broker.update({
        where: { id },
        data: { is_active: false, archived_at: new Date() },
        include: { schoolBrokers: true },
      });
      await this.audit.write(
        {
          scope: AuditScope.ADMINISTRATOR,
          actorType: AuditActorType.ADMINISTRATOR,
          actorId: actor.id,
          actorName: actor.fullname,
          outcome: AuditOutcome.SUCCESS,
          action: 'BROKER_ARCHIVED',
          module: 'Daftar Broker',
          description: `Mengarsipkan broker ${broker.name}.`,
          targetType: 'BROKER',
          targetId: String(id),
        },
        tx,
      );
      return { data: this.toDto(archived) };
    });
  }

  private writeData(dto: CreateBrokerDto) {
    if (!dto.name?.trim()) throw new BadRequestException('Nama broker wajib diisi');
    return {
      name: dto.name.trim(),
      phone: dto.phone?.trim() || null,
      bank_name: dto.bankName?.trim() || null,
      account_number: dto.accountNumber?.trim() || null,
      account_holder: dto.accountHolder?.trim() || null,
      note: dto.note?.trim() || null,
    };
  }

  private toDto(broker: {
    id: number;
    name: string;
    phone: string | null;
    bank_name: string | null;
    account_number: string | null;
    account_holder: string | null;
    note: string | null;
    is_active: boolean;
    archived_at: Date | null;
    schoolBrokers?: Array<{
      sekolah?: { id: number; name: string | null };
      fee_amount: Prisma.Decimal;
      is_active: boolean;
    }>;
  }) {
    return {
      id: broker.id,
      name: broker.name,
      phone: broker.phone,
      bankName: broker.bank_name,
      accountNumber: broker.account_number,
      accountHolder: broker.account_holder,
      note: broker.note,
      isActive: broker.is_active,
      archivedAt: broker.archived_at?.toISOString() ?? null,
      relatedSchools: (broker.schoolBrokers ?? []).map((relation) => ({
        schoolId: relation.sekolah?.id ?? null,
        schoolName: relation.sekolah?.name ?? null,
        feeAmount: relation.fee_amount.toFixed(0),
        isActive: relation.is_active,
      })),
    };
  }

  private async balancesByBroker(
    brokerIds: number[],
    client: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    const result = new Map<
      number,
      { totalFee: string; paid: string; outstanding: string }
    >();
    if (brokerIds.length === 0) return result;
    const accruals = await client.brokerFeeAccrual.findMany({
      where: { broker_id: { in: brokerIds } },
      select: {
        broker_id: true,
        fee_amount: true,
        allocations: {
          where: { payment: { status: BrokerFeePaymentStatus.POSTED } },
          select: { amount: true },
        },
      },
    });
    const totals = new Map<
      number,
      { fee: Prisma.Decimal; paid: Prisma.Decimal }
    >();
    for (const accrual of accruals) {
      const current = totals.get(accrual.broker_id) ?? {
        fee: new Prisma.Decimal(0),
        paid: new Prisma.Decimal(0),
      };
      current.fee = current.fee.add(accrual.fee_amount);
      current.paid = accrual.allocations.reduce(
        (sum, allocation) => sum.add(allocation.amount),
        current.paid,
      );
      totals.set(accrual.broker_id, current);
    }
    for (const brokerId of brokerIds) {
      const total = totals.get(brokerId) ?? {
        fee: new Prisma.Decimal(0),
        paid: new Prisma.Decimal(0),
      };
      result.set(brokerId, {
        totalFee: total.fee.toFixed(0),
        paid: total.paid.toFixed(0),
        outstanding: total.fee.sub(total.paid).toFixed(0),
      });
    }
    return result;
  }
}
