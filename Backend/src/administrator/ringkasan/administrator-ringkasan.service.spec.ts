import { DateTime } from 'luxon';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  AdministratorRingkasanService,
  classifyAttentionStatus,
} from './administrator-ringkasan.service';

describe('classifyAttentionStatus', () => {
  const timezone = 'Asia/Jakarta';

  it('marks an end earlier on the same local day as expired', () => {
    const now = DateTime.fromISO('2026-11-27T15:00:00', { zone: timezone });
    const end = DateTime.fromISO('2026-11-27T10:00:00', { zone: timezone });
    expect(classifyAttentionStatus(end, now)).toBe('expired');
  });

  it('marks a later end on the same local day as due today', () => {
    const now = DateTime.fromISO('2026-11-27T10:00:00', { zone: timezone });
    const end = DateTime.fromISO('2026-11-27T15:00:00', { zone: timezone });
    expect(classifyAttentionStatus(end, now)).toBe('due_today');
  });

  it('marks a future local day as due soon', () => {
    const now = DateTime.fromISO('2026-11-27T15:00:00', { zone: timezone });
    const end = DateTime.fromISO('2026-11-28T00:01:00', { zone: timezone });
    expect(classifyAttentionStatus(end, now)).toBe('due_soon');
  });
});

describe('AdministratorRingkasanService registration month query', () => {
  it('treats the timestamp-without-time-zone column as UTC before converting to platform zone', async () => {
    const queryRaw = jest.fn().mockResolvedValue([]);
    const tx = {
      sekolah: {
        count: jest.fn().mockResolvedValue(0),
        findMany: jest.fn().mockResolvedValue([]),
      },
      $queryRaw: queryRaw,
    };
    const prisma = {
      $transaction: jest.fn(async (operation: any) => operation(tx)),
    } as unknown as PrismaService;
    const service = new AdministratorRingkasanService(prisma);

    await service.get(
      { attention: 'due_this_month', page: 1, limit: 10 },
      new Date('2026-11-27T03:00:00.000Z'),
    );

    const call = queryRaw.mock.calls[0];
    const sql = (call[0] as TemplateStringsArray).join('?');
    expect(sql).toContain("AT TIME ZONE 'UTC'");
    expect(sql).toContain('AT TIME ZONE ?');
    expect(call[1]).toBe('Asia/Jakarta');
  });
});
