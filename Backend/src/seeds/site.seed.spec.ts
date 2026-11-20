import { PrismaClient, TypeSite } from '@prisma/client';
import siteSeed, { siteFixtures } from '../../seeds/site.seed';

interface StoredSite {
  id: number;
  name: string;
  url: string;
  ssl: string;
  type: TypeSite;
  created_at: Date;
  sekolah: Array<{ uuid: string }>;
}

interface UpsertArgs {
  where: { id: number };
  create: Omit<StoredSite, 'created_at'>;
  update: Omit<StoredSite, 'id' | 'created_at'>;
}

function createFakePrisma(
  initial: readonly StoredSite[] = [],
  failAtId?: number,
) {
  const records = new Map(initial.map((record) => [record.id, record]));
  const findMany = jest.fn(async (args: { where: { id: { in: number[] } } }) =>
    [...records.values()]
      .filter((record) => args.where.id.in.includes(record.id))
      .map((record) => ({
        id: record.id,
        name: record.name,
        url: record.url,
        ssl: record.ssl,
        type: record.type,
        sekolah: record.sekolah,
      })),
  );
  const upsert = jest.fn(async (args: UpsertArgs) => {
    if (args.where.id === failAtId) {
      throw new Error(`upsert failed for ${args.where.id}`);
    }
    const current = records.get(args.where.id);
    const next: StoredSite = current
      ? { ...current, ...args.update }
      : {
          ...args.create,
          created_at: new Date('2026-01-01T00:00:00.000Z'),
          sekolah: [],
        };
    records.set(next.id, next);
    return next;
  });
  let prisma: PrismaClient;
  const transaction = jest.fn(
    async <T>(operation: (client: PrismaClient) => Promise<T>) =>
      operation(prisma),
  );
  prisma = {
    site: { findMany, upsert },
    $transaction: transaction,
  } as unknown as PrismaClient;

  return { prisma, records, findMany, upsert, transaction };
}

function fixtureRecords(): StoredSite[] {
  const schoolUuidsBySiteId: Readonly<Record<number, string[]>> = {
    4: ['6ba7b810-9dad-11d1-80b4-00c04fd430c8'],
    5: [
      '550e8400-e29b-41d4-a716-446655440000',
      'd3f1c7aa-5b4e-4d91-8f72-2a9e6c4b7f13',
    ],
    7: ['6ba7b811-9dad-11d1-80b4-00c04fd430c8'],
    8: ['6ba7b812-9dad-11d1-80b4-00c04fd430c8'],
    9: ['6ba7b813-9dad-11d1-80b4-00c04fd430c8'],
  };
  return siteFixtures.map((site) => ({
    ...site,
    created_at: new Date('2025-01-01T00:00:00.000Z'),
    sekolah: (schoolUuidsBySiteId[site.id] ?? []).map((uuid) => ({ uuid })),
  }));
}

describe('siteSeed', () => {
  let logSpy: jest.SpyInstance;

  beforeEach(() => {
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  it('mempertahankan sembilan fixture dan aman dijalankan berulang', async () => {
    const { prisma, records, upsert, transaction } =
      createFakePrisma(fixtureRecords());

    await siteSeed(prisma);
    await siteSeed(prisma);

    expect(siteFixtures).toHaveLength(9);
    expect(records.size).toBe(9);
    expect(upsert).toHaveBeenCalledTimes(18);
    expect(transaction).toHaveBeenCalledTimes(2);
    expect(
      [...records.values()].map(({ id, name, url, ssl, type }) => ({
        id,
        name,
        url,
        ssl,
        type,
      })),
    ).toEqual(siteFixtures);

    for (const [args] of upsert.mock.calls) {
      expect(Object.keys(args.create).sort()).toEqual([
        'id',
        'name',
        'ssl',
        'type',
        'url',
      ]);
      expect(Object.keys(args.update).sort()).toEqual([
        'name',
        'ssl',
        'type',
        'url',
      ]);
    }
    expect(logSpy).toHaveBeenCalledTimes(18);
  });

  it('memperbaiki drift tanpa mengubah created_at, relasi, atau record lain', async () => {
    const outsideRecord: StoredSite = {
      id: 99,
      name: 'Tenant Lain',
      url: 'http://tenant-lain.test',
      ssl: 'https://tenant-lain.test',
      type: TypeSite.sekolah,
      created_at: new Date('2024-02-02T00:00:00.000Z'),
      sekolah: [{ uuid: 'ffffffff-ffff-4fff-8fff-ffffffffffff' }],
    };
    const drifted = fixtureRecords().map((record) =>
      record.id === 5
        ? {
            ...record,
            name: 'Nama Drift',
            url: 'http://salah.test',
            ssl: 'http://salah.test',
            type: TypeSite.selanga,
            created_at: new Date('2023-03-03T00:00:00.000Z'),
          }
        : record,
    );
    const { prisma, records } = createFakePrisma([...drifted, outsideRecord]);

    await siteSeed(prisma);

    const fixtureFive = records.get(5);
    expect(fixtureFive).toMatchObject(
      siteFixtures.find((site) => site.id === 5)!,
    );
    expect(fixtureFive?.created_at).toEqual(
      new Date('2023-03-03T00:00:00.000Z'),
    );
    expect(records.get(99)).toEqual(outsideRecord);
    expect(records.size).toBe(10);
  });

  it('meneruskan kegagalan query dan tidak mencatat sukses palsu', async () => {
    const { prisma } = createFakePrisma(fixtureRecords(), 3);

    await expect(siteSeed(prisma)).rejects.toThrow('upsert failed for 3');
    expect(logSpy).not.toHaveBeenCalled();
  });

  it('menolak benturan tenant sebelum menulis data apa pun', async () => {
    const tenantUuid = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    const collided = fixtureRecords().map((record) =>
      record.id === 5
        ? {
            ...record,
            name: 'Sekolah Tenant Lain',
            url: 'http://tenant-lain.test',
            ssl: 'https://tenant-lain.test',
            type: TypeSite.sekolah,
            sekolah: [{ uuid: tenantUuid }],
          }
        : record,
    );
    const { prisma, records, upsert, findMany } = createFakePrisma(collided);
    const before = JSON.stringify([...records.entries()]);

    await expect(siteSeed(prisma)).rejects.toThrow(
      'Benturan kepemilikan pada Site ID 5',
    );

    expect(findMany).toHaveBeenCalledTimes(1);
    expect(upsert).not.toHaveBeenCalled();
    expect(JSON.stringify([...records.entries()])).toBe(before);
    expect(logSpy).not.toHaveBeenCalled();
  });

  it('menolak Site tanpa relasi jika nama dan domain bukan milik fixture', async () => {
    const collided = fixtureRecords().map((record) =>
      record.id === 5
        ? {
            ...record,
            name: 'Sekolah Tenant Tanpa Relasi',
            url: 'http://tenant-tanpa-relasi.test',
            ssl: 'https://tenant-tanpa-relasi.test',
            type: TypeSite.sekolah,
            sekolah: [],
          }
        : record,
    );
    const { prisma, records, upsert, findMany } = createFakePrisma(collided);
    const before = JSON.stringify([...records.entries()]);

    await expect(siteSeed(prisma)).rejects.toThrow(
      'Benturan kepemilikan pada Site ID 5',
    );

    expect(findMany).toHaveBeenCalledTimes(1);
    expect(upsert).not.toHaveBeenCalled();
    expect(JSON.stringify([...records.entries()])).toBe(before);
    expect(logSpy).not.toHaveBeenCalled();
  });

  it('memperbaiki drift tanpa relasi jika origin fixture masih dapat dibuktikan', async () => {
    const drifted = fixtureRecords().map((record) =>
      record.id === 5
        ? {
            ...record,
            name: 'Nama Sekolah Drift',
            url: 'http://sman9abdya.local:5173/path-tambahan',
            ssl: 'https://domain-drift.test',
            type: TypeSite.selanga,
            sekolah: [],
          }
        : record,
    );
    const { prisma, records } = createFakePrisma(drifted);

    await siteSeed(prisma);

    expect(records.get(5)).toMatchObject(
      siteFixtures.find((site) => site.id === 5)!,
    );
  });

  it('hanya memakai field dan enum Site milik Selanga', () => {
    expect(new Set(siteFixtures.map((site) => site.type))).toEqual(
      new Set([TypeSite.selanga, TypeSite.sekolah]),
    );
    for (const site of siteFixtures) {
      expect(Object.keys(site).sort()).toEqual([
        'id',
        'name',
        'ssl',
        'type',
        'url',
      ]);
      expect(site.url).toMatch(/^http:\/\//);
      expect(site.ssl).toMatch(/^https:\/\//);
      expect(site.url).not.toContain('?');
      expect(site.url).not.toContain('#');
      expect(site.ssl).not.toContain('?');
      expect(site.ssl).not.toContain('#');
    }
  });
});
