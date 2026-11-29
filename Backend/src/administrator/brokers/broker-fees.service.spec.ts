import {
  BrokerFeePaymentStatus,
  Prisma,
  SchoolSubscriptionPurpose,
  SubscriptionPaymentStatus,
} from '@prisma/client';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { BrokerFeesService } from './broker-fees.service';

describe('BrokerFeesService renewal rules', () => {
  const brokerRelations = [
    {
      id: 21,
      broker_id: 3,
      fee_amount: new Prisma.Decimal('100000'),
      revision: 4,
      broker: { name: 'Budi' },
    },
    {
      id: 22,
      broker_id: 5,
      fee_amount: new Prisma.Decimal('75000'),
      revision: 2,
      broker: { name: 'Ani' },
    },
  ];
  const prisma = {
    schoolBroker: { findMany: jest.fn().mockResolvedValue(brokerRelations) },
  } as unknown as PrismaService;
  const service = new BrokerFeesService(prisma, {
    write: jest.fn(),
  } as unknown as AuditLogService);

  it('previews snapshot fee for an eligible annual renewal', async () => {
    const preview = await service.previewForPayment(prisma, {
      id: '00000000-0000-4000-8000-000000000001',
      sekolah_id: 10,
      duration_months: 12,
      purpose: SchoolSubscriptionPurpose.RENEWAL,
      status: SubscriptionPaymentStatus.PENDING_CONFIRMATION,
    });

    expect(preview.feeEligible).toBe(true);
    expect(preview.brokers.map((broker) => broker.feeAmount)).toEqual([
      '100000',
      '75000',
    ]);
    expect(preview.totalFee).toBe('175000');
    expect(preview.feeRevision).toMatch(/^[a-f0-9]{64}$/);
  });

  it('does not classify an unverified legacy payment as fee-eligible', async () => {
    const preview = await service.previewForPayment(prisma, {
      id: '00000000-0000-4000-8000-000000000002',
      sekolah_id: 10,
      duration_months: 12,
      purpose: SchoolSubscriptionPurpose.UNCLASSIFIED,
      status: SubscriptionPaymentStatus.PENDING_CONFIRMATION,
    });

    expect(preview.feeEligible).toBe(false);
    expect(preview.totalFee).toBe('0');
    expect(preview.brokers).toEqual([]);
  });

  it('writes one accrual per active broker using createMany skipDuplicates', async () => {
    const tx = {
      schoolBroker: { findMany: jest.fn().mockResolvedValue(brokerRelations) },
      brokerFeeAccrual: {
        createMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
    };

    const count = await service.accrueForRenewal(tx as any, {
      id: '00000000-0000-4000-8000-000000000003',
      sekolah_id: 10,
      school_name_snapshot: 'Sekolah Uji',
      transaction_number: 'SEL-TEST',
      duration_months: 12,
      purpose: SchoolSubscriptionPurpose.RENEWAL,
      status: SubscriptionPaymentStatus.CONFIRMED,
      confirmed_at: new Date('2026-11-29T00:00:00Z'),
    });

    expect(count).toBe(2);
    expect(tx.brokerFeeAccrual.createMany).toHaveBeenCalledWith(
      expect.objectContaining({ skipDuplicates: true }),
    );
    expect(
      tx.brokerFeeAccrual.createMany.mock.calls[0][0].data,
    ).toHaveLength(2);
  });
});

describe('BrokerFeesService payment idempotency', () => {
  const request = {
    brokerId: 3,
    amount: '250000',
    paidAt: '2026-11-29T03:00:00.000Z',
    method: 'BANK_TRANSFER' as const,
    reference: 'TRX-1',
    note: null as string | null,
    requestKey: 'broker-fee-retry-0001',
    allocations: [
      {
        accrualId: '00000000-0000-4000-8000-000000000201',
        amount: '250000',
      },
    ],
  };

  it('returns the existing payment before checking an already exhausted balance', async () => {
    const existing = {
      id: '00000000-0000-4000-8000-000000000202',
      payment_number: 'BF-20261129-ABCDEF',
      broker_id: 3,
      broker_name_snapshot: 'Budi',
      bank_name_snapshot: null,
      account_number_snapshot: null,
      account_holder_snapshot: null,
      amount: new Prisma.Decimal('250000'),
      paid_at: new Date(request.paidAt),
      method: request.method,
      reference: request.reference,
      note: null,
      recorded_by_name_snapshot: 'Admin',
      status: BrokerFeePaymentStatus.POSTED,
      request_payload_hash: '',
      void_reason: null,
      voided_at: null,
      created_at: new Date(request.paidAt),
    };
    const brokerFeePayment = {
      findUnique: jest.fn().mockResolvedValue(existing),
    };
    const $transaction = jest.fn();
    const prisma = {
      brokerFeePayment,
      $transaction,
    } as unknown as PrismaService;
    const service = new BrokerFeesService(prisma, {
      write: jest.fn(),
    } as unknown as AuditLogService);
    const payloadHash = (service as unknown as {
      hash(value: unknown): string;
    }).hash({
      brokerId: request.brokerId,
      amount: request.amount,
      paidAt: new Date(request.paidAt).toISOString(),
      method: request.method,
      reference: request.reference,
      note: null,
      allocations: [
        ['00000000-0000-4000-8000-000000000201', '250000'],
      ],
    });
    (existing as { request_payload_hash: string }).request_payload_hash =
      payloadHash;

    const result = await service.createPayment(request, {
      id: 7,
      username: 'admin',
      fullname: 'Admin',
    });

    expect(result.data.id).toBe(existing.id);
    expect(brokerFeePayment.findUnique).toHaveBeenCalledWith({
      where: {
        recorded_by_admin_id_request_key: {
          recorded_by_admin_id: 7,
          request_key: request.requestKey,
        },
      },
    });
    expect($transaction).not.toHaveBeenCalled();
  });

  it('still allows an archived broker to receive payout for existing outstanding fee', async () => {
    const created = {
      id: '00000000-0000-4000-8000-000000000203',
      payment_number: 'BF-20261129-ARCHIVED',
      broker_id: 3,
      broker_name_snapshot: 'Budi',
      bank_name_snapshot: null,
      account_number_snapshot: null,
      account_holder_snapshot: null,
      amount: new Prisma.Decimal('250000'),
      paid_at: new Date(request.paidAt),
      method: request.method,
      reference: request.reference,
      note: null,
      recorded_by_name_snapshot: 'Admin',
      status: BrokerFeePaymentStatus.POSTED,
      request_payload_hash: '',
      void_reason: null,
      voided_at: null,
      created_at: new Date(request.paidAt),
    };
    const tx = {
      $queryRaw: jest.fn(),
      broker: {
        findUnique: jest.fn().mockResolvedValue({
          id: 3,
          name: 'Budi',
          is_active: false,
          bank_name: null,
          account_number: null,
          account_holder: null,
        }),
      },
      brokerFeeAccrual: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: request.allocations[0].accrualId,
            broker_id: 3,
            fee_amount: new Prisma.Decimal('250000'),
            allocations: [],
          },
        ]),
      },
      brokerFeePayment: {
        create: jest.fn().mockResolvedValue(created),
      },
      brokerFeePaymentAllocation: {
        createMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };
    const prisma = {
      $transaction: jest.fn(async (operation: any) => operation(tx)),
      brokerFeePayment: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;
    const service = new BrokerFeesService(prisma, {
      write: jest.fn(),
    } as unknown as AuditLogService);

    const result = await service.createPayment(request, {
      id: 7,
      username: 'admin',
      fullname: 'Admin',
    });

    expect(result.data.id).toBe(created.id);
    expect(tx.brokerFeePayment.create).toHaveBeenCalled();
  });
});
