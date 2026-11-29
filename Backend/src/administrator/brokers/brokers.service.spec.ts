import { ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { BrokersService } from './brokers.service';

describe('BrokersService archive and payout availability', () => {
  const actor = { id: 1, username: 'admin', fullname: 'Admin' };

  it('rejects archive while a broker still has outstanding fee', async () => {
    const tx = {
      $queryRaw: jest.fn(),
      broker: {
        findUnique: jest.fn().mockResolvedValue({
          id: 3,
          name: 'Budi',
          is_active: true,
          _count: { schoolBrokers: 0 },
        }),
        update: jest.fn(),
      },
      brokerFeeAccrual: {
        findMany: jest.fn().mockResolvedValue([
          {
            broker_id: 3,
            fee_amount: new Prisma.Decimal('100000'),
            allocations: [],
          },
        ]),
      },
    };
    const prisma = {
      $transaction: jest.fn(async (operation: any) => operation(tx)),
    } as unknown as PrismaService;
    const service = new BrokersService(prisma, {
      write: jest.fn(),
    } as unknown as AuditLogService);

    await expect(service.archive(3, actor)).rejects.toThrow(
      ConflictException,
    );
    expect(tx.broker.update).not.toHaveBeenCalled();
  });

  it('includes archived brokers with outstanding debt in payout options', async () => {
    const prisma = {
      broker: {
        findMany: jest.fn().mockResolvedValue([
          { id: 3, name: 'Aktif', is_active: true },
          { id: 4, name: 'Arsip Berutang', is_active: false },
          { id: 5, name: 'Arsip Lunas', is_active: false },
        ]),
      },
      brokerFeeAccrual: {
        findMany: jest.fn().mockResolvedValue([
          {
            broker_id: 4,
            fee_amount: new Prisma.Decimal('75000'),
            allocations: [],
          },
          {
            broker_id: 5,
            fee_amount: new Prisma.Decimal('50000'),
            allocations: [
              {
                amount: new Prisma.Decimal('50000'),
              },
            ],
          },
        ]),
      },
    } as unknown as PrismaService;
    const service = new BrokersService(prisma, {
      write: jest.fn(),
    } as unknown as AuditLogService);

    const result = await service.options(undefined, true);

    expect(result.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 3, isActive: true }),
        expect.objectContaining({
          id: 4,
          isActive: false,
          outstanding: '75000',
        }),
      ]),
    );
    expect(result.data.some((broker) => broker.id === 5)).toBe(false);
  });
});
