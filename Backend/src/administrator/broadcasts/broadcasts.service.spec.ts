import {
  SchoolBroadcastAudienceMode,
  SchoolBroadcastSource,
} from '@prisma/client';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { BroadcastsService } from './broadcasts.service';

describe('BroadcastsService', () => {
  it('snapshots selected recipients and sends in one transaction', async () => {
    const targets = [
      { id: 1, uuid: '00000000-0000-4000-8000-000000000001', name: 'A' },
      { id: 2, uuid: '00000000-0000-4000-8000-000000000002', name: 'B' },
    ];
    const tx = {
      $executeRaw: jest.fn(),
      sekolah: {
        findMany: jest
          .fn()
          .mockResolvedValueOnce(targets)
          .mockResolvedValueOnce(targets),
      },
      schoolBroadcast: {
        create: jest.fn().mockResolvedValue({
          id: '00000000-0000-4000-8000-000000000010',
          title: 'Judul',
          body: 'Isi',
          source: SchoolBroadcastSource.MANUAL,
          sender_name_snapshot: 'Admin',
          audience_mode: SchoolBroadcastAudienceMode.SELECTED,
          recipient_count_at_send: 2,
          sent_at: new Date('2026-11-29T00:00:00Z'),
        }),
      },
      schoolBroadcastRecipient: {
        createMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
    };
    const audit = { write: jest.fn() };
    const prisma = {
      $transaction: jest.fn(async (callback: any) => callback(tx)),
    } as unknown as PrismaService;
    const service = new BroadcastsService(
      prisma,
      audit as unknown as AuditLogService,
    );

    const result = await service.createManual(
      {
        title: 'Judul',
        body: 'Isi',
        mode: SchoolBroadcastAudienceMode.SELECTED,
        schoolUuids: targets.map((target) => target.uuid),
        requestKey: 'broadcast-request-0001',
      },
      { id: 7, username: 'admin', fullname: 'Admin' },
    );

    expect(result.data.recipientCount).toBe(2);
    expect(tx.schoolBroadcastRecipient.createMany).toHaveBeenCalledWith({
      data: expect.arrayContaining([
        expect.objectContaining({
          sekolah_id: 1,
          school_name_snapshot: 'A',
        }),
        expect.objectContaining({
          sekolah_id: 2,
          school_name_snapshot: 'B',
        }),
      ]),
    });
    expect(audit.write).toHaveBeenCalled();
  });

  it('rejects ALL_AT_SEND when a hidden target list is supplied', async () => {
    const service = new BroadcastsService(
      {} as PrismaService,
      {} as AuditLogService,
    );

    await expect(
      service.createManual(
        {
          title: 'Judul',
          body: 'Isi',
          mode: SchoolBroadcastAudienceMode.ALL_AT_SEND,
          schoolUuids: ['00000000-0000-4000-8000-000000000001'],
          requestKey: 'broadcast-request-0002',
        },
        { id: 7, username: 'admin', fullname: 'Admin' },
      ),
    ).rejects.toThrow('daftar target terselubung');
  });

  it('paginates and searches school options beyond the first 100 records', async () => {
    const prisma = {
      $transaction: jest.fn(async (operations: Array<Promise<unknown>>) =>
        Promise.all(operations),
      ),
      sekolah: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 101,
            uuid: '00000000-0000-4000-8000-000000000101',
            name: 'Sekolah 101',
            kabupaten_kota: 'Aceh',
          },
        ]),
        count: jest.fn().mockResolvedValue(101),
      },
    } as unknown as PrismaService;
    const service = new BroadcastsService(
      prisma,
      { write: jest.fn() } as unknown as AuditLogService,
    );

    const result = await service.schoolOptions({
      search: '101',
      page: 11,
      limit: 10,
    });

    expect(prisma.sekolah.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 100, take: 10 }),
    );
    expect(result.data).toMatchObject({
      total: 101,
      page: 11,
      limit: 10,
      list: [expect.objectContaining({ id: 101 })],
    });
  });
});
