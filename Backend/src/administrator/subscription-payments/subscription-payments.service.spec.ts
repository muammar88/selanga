import { AuditLogService } from 'src/common/audit/audit-log.service';
import { PrismaService } from 'src/prisma/prisma.service';
import * as fs from 'node:fs';
import sharp from 'sharp';
import { SubscriptionPaymentsService } from './subscription-payments.service';
import { SubscriptionPeriodService } from './subscription-period.service';

describe('SubscriptionPaymentsService proof persistence', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns the committed revision without a post-commit read that could delete a referenced proof', async () => {
    const png = await sharp({
      create: {
        width: 1,
        height: 1,
        channels: 3,
        background: '#ffffff',
      },
    })
      .png()
      .toBuffer();
    const tx = {
      $executeRaw: jest.fn().mockResolvedValue(1),
      $queryRaw: jest.fn().mockResolvedValue([
        { id: 7, name: 'Sekolah Uji', deletion_requested_at: null },
      ]),
      schoolSubscriptionPayment: {
        findUnique: jest
          .fn()
          .mockResolvedValueOnce({
            sekolah_id: 7,
            status: 'PENDING_CONFIRMATION',
            proof_revision: 2,
            proof_storage_name: null,
          })
          .mockResolvedValueOnce({
            status: 'PENDING_CONFIRMATION',
            proof_revision: 2,
            proof_storage_name: null,
          }),
        update: jest.fn().mockResolvedValue({}),
      },
    };
    const postCommitRead = jest.fn(() => {
      throw new Error('post-commit read must not be used');
    });
    const prisma = {
      $transaction: jest.fn(async (operation: any) => operation(tx)),
      schoolSubscriptionPayment: { findUnique: postCommitRead },
    } as unknown as PrismaService;
    const audit = { write: jest.fn() } as unknown as AuditLogService;
    const service = new SubscriptionPaymentsService(
      prisma,
      new SubscriptionPeriodService(),
      audit,
    );
    jest.spyOn(fs.promises, 'mkdir').mockResolvedValue(undefined as never);
    jest.spyOn(fs.promises, 'writeFile').mockResolvedValue(undefined as never);
    jest.spyOn(fs.promises, 'rename').mockResolvedValue(undefined as never);
    const unlink = jest
      .spyOn(fs.promises, 'unlink')
      .mockResolvedValue(undefined as never);

    const result = await service.uploadProof(
      '00000000-0000-4000-8000-000000000001',
      {
        originalname: 'proof.png',
        mimetype: 'image/png',
        buffer: png,
        size: png.byteLength,
      } as Express.Multer.File,
      { id: 1, username: 'admin', fullname: 'Admin' },
      2,
    );

    expect(result).toEqual({ data: { proofRevision: 3 } });
    expect(postCommitRead).not.toHaveBeenCalled();
    expect(
      unlink.mock.calls.some(([file]) => !String(file).endsWith('.tmp')),
    ).toBe(false);
  });
});
