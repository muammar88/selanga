import { Prisma, PrismaClient } from '@prisma/client';
import tabSeed from '../../seeds/tab.seed';
import tabAdminSeed from '../../seeds/tabAdmin.seed';

describe.each([
  ['school', 'tab', tabSeed],
  ['admin', 'tabAdmin', tabAdminSeed],
] as const)('%s tab seed', (_name, modelName, seed) => {
  function memoryClient(initial: Array<Record<string, any>> = []) {
    const rows = initial.map((row) => ({ ...row }));
    const model = {
      findMany: jest.fn(async ({ where }) =>
        rows.filter((row) => where.path.in.includes(row.path)),
      ),
      createMany: jest.fn(async ({ data }) => {
        for (const item of data) rows.push({ ...item, id: rows.length + 1000 });
        return { count: data.length };
      }),
    };
    const client = {
      [modelName]: model,
      $transaction: jest.fn(async (operation, _options) => operation(client)),
    };
    return { rows, model, client, prisma: client as unknown as PrismaClient };
  }

  it('keeps existing IDs and metadata, creates missing paths only, and is repeatable', async () => {
    const existing = {
      id: 77,
      path: 'ringkasan',
      name: 'Ringkasan existing',
      desc: 'Keep existing configuration',
      created_at: new Date('2026-01-01'),
    };
    const { rows, model, client, prisma } = memoryClient([existing]);
    const firstCreated = await seed(prisma);
    const firstRun = rows.map((row) => ({ ...row }));
    const secondCreated = await seed(prisma);

    expect(rows.length).toBeGreaterThan(1);
    expect(firstCreated.length).toBeGreaterThan(0);
    expect(secondCreated).toEqual([]);
    expect(rows).toEqual(firstRun);
    expect(rows.find((row) => row.path === 'ringkasan')).toEqual(existing);
    expect(new Set(rows.map((row) => row.path)).size).toBe(rows.length);
    if (modelName === 'tab') {
      expect(rows.find((row) => row.path === 'pengaturan_kartu_siswa')).toEqual(
        expect.objectContaining({ name: 'Pengaturan Kartu Siswa' }),
      );
      expect(rows.find((row) => row.path === 'cetak_kartu_siswa')).toEqual(
        expect.objectContaining({ name: 'Cetak Kartu Siswa', icon: 'printer' }),
      );
      expect(firstCreated).toContain('cetak_kartu_siswa');
    }
    expect(model.createMany).toHaveBeenCalledTimes(1);
    expect(client.$transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });
  });

  it('rejects ambiguous existing paths before creating anything', async () => {
    const { rows, model, prisma } = memoryClient([
      { id: 10, path: 'ringkasan' },
      { id: 20, path: 'ringkasan' },
    ]);
    await expect(seed(prisma)).rejects.toThrow('ambigu');
    expect(model.createMany).not.toHaveBeenCalled();
    expect(rows).toHaveLength(2);
  });
});
