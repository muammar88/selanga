import { PengaturanUmumService } from './pengaturan-umum.service';

describe('PengaturanUmumService timezone', () => {
  it('forwards a supported timezone and leaves omitted timezone unchanged', async () => {
    const prisma = {
      sekolah: {
        findUnique: jest.fn().mockResolvedValue({
          id: 1,
          timezone: 'Asia/Jakarta',
        }),
        update: jest.fn().mockResolvedValue({
          id: 1,
          timezone: 'Asia/Jayapura',
        }),
      },
    };
    const transactionalPrisma = {
      ...prisma,
      $transaction: jest.fn(async (operation) =>
        operation({ ...prisma, $queryRaw: jest.fn() }),
      ),
    };
    const service = new (PengaturanUmumService as any)(transactionalPrisma, {
      get: jest.fn(),
    }) as PengaturanUmumService;

    const result = await service.update(1, { timezone: 'Asia/Jayapura' });
    expect(result.timezone).toBe('Asia/Jayapura');
    expect(prisma.sekolah.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { timezone: 'Asia/Jayapura' },
    });

    prisma.sekolah.update.mockClear();
    await service.update(1, { name: 'Sekolah A' });
    expect(prisma.sekolah.update.mock.calls[0][0].data).not.toHaveProperty(
      'timezone',
    );
  });
});
