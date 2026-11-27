import { PrismaClient } from '@prisma/client';
import tabAdminSeed from '../../seeds/tabAdmin.seed';
import tabSeed from '../../seeds/tab.seed';

const integrationDatabaseUrl = process.env.DATABASE_URL_INTEGRATION?.trim();
const describeIntegration = integrationDatabaseUrl ? describe : describe.skip;

const assertIsolatedTestDatabase = (databaseUrl: string) => {
  const parsed = new URL(databaseUrl);
  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ''));

  if (
    !['postgres:', 'postgresql:'].includes(parsed.protocol) ||
    !/(test|integration|issue[-_]?056)/i.test(databaseName)
  ) {
    throw new Error(
      'DATABASE_URL_INTEGRATION harus menunjuk database PostgreSQL uji terisolasi.',
    );
  }
};

describeIntegration('Tab seed PostgreSQL concurrency', () => {
  const prisma = new PrismaClient({ datasourceUrl: integrationDatabaseUrl });
  const secondPrisma = new PrismaClient({
    datasourceUrl: integrationDatabaseUrl,
  });

  beforeAll(async () => {
    if (!integrationDatabaseUrl) {
      throw new Error('DATABASE_URL_INTEGRATION wajib diisi untuk suite ini.');
    }
    assertIsolatedTestDatabase(integrationDatabaseUrl);
    await Promise.all([prisma.$connect(), secondPrisma.$connect()]);
  });

  beforeEach(async () => {
    await Promise.all([
      prisma.subMenuAdmin.deleteMany(),
      prisma.submenu.deleteMany(),
    ]);
    await Promise.all([
      prisma.menuAdmin.deleteMany(),
      prisma.menu.deleteMany(),
    ]);
    await Promise.all([prisma.tabAdmin.deleteMany(), prisma.tab.deleteMany()]);
  });

  afterAll(async () => {
    await Promise.all([prisma.$disconnect(), secondPrisma.$disconnect()]);
  });

  it('preserves existing metadata, fills missing paths, and stays stable on repeat', async () => {
    await Promise.all([tabSeed(prisma), tabAdminSeed(prisma)]);
    expect(await prisma.tab.count()).toBe(51);
    expect(await prisma.tabAdmin.count()).toBe(10);

    const existing = await prisma.tab.findFirstOrThrow({
      where: { path: 'ringkasan' },
    });
    const customCreatedAt = new Date('2025-01-02T03:04:05.000Z');
    await prisma.tab.update({
      where: { id: existing.id },
      data: {
        name: 'Ringkasan pengguna',
        icon: 'custom-icon',
        desc: 'Metadata existing harus dipertahankan',
        created_at: customCreatedAt,
      },
    });
    const custom = await prisma.tab.findUniqueOrThrow({
      where: { id: existing.id },
    });
    await prisma.tab.deleteMany({
      where: { path: 'riwayat_absensi_mata_pelajaran' },
    });

    await tabSeed(prisma);
    await tabSeed(prisma);

    expect(await prisma.tab.count()).toBe(51);
    expect(
      await prisma.tab.count({
        where: { path: 'riwayat_absensi_mata_pelajaran' },
      }),
    ).toBe(1);
    expect(await prisma.tab.findUnique({ where: { id: existing.id } })).toEqual(
      custom,
    );

    const paths = (await prisma.tab.findMany({ select: { path: true } }))
      .map((tab) => tab.path)
      .filter((path): path is string => Boolean(path));
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('stops before writing when an existing required path is ambiguous', async () => {
    await prisma.tab.createMany({
      data: [
        { path: 'ringkasan', name: 'Ringkasan satu' },
        { path: 'ringkasan', name: 'Ringkasan dua' },
      ],
    });

    await expect(tabSeed(prisma)).rejects.toThrow(
      'tab.seed.ts: path tab "ringkasan" ambigu',
    );
    expect(await prisma.tab.count()).toBe(2);
  });

  it('keeps paths unique when two seeds run concurrently', async () => {
    const results = await Promise.allSettled([
      tabSeed(prisma),
      tabAdminSeed(prisma),
      tabSeed(secondPrisma),
      tabAdminSeed(secondPrisma),
    ]);
    const schoolResults = [results[0], results[2]];
    const adminResults = [results[1], results[3]];

    expect(schoolResults.some((result) => result.status === 'fulfilled')).toBe(
      true,
    );
    expect(adminResults.some((result) => result.status === 'fulfilled')).toBe(
      true,
    );
    expect(await prisma.tab.count()).toBe(51);
    expect(await prisma.tabAdmin.count()).toBe(10);

    const [schoolPaths, adminPaths] = await Promise.all([
      prisma.tab.findMany({ select: { path: true } }),
      prisma.tabAdmin.findMany({ select: { path: true } }),
    ]);
    const schoolPathValues = schoolPaths
      .map((tab) => tab.path)
      .filter((path): path is string => Boolean(path));
    const adminPathValues = adminPaths
      .map((tab) => tab.path)
      .filter((path): path is string => Boolean(path));
    expect(new Set(schoolPathValues).size).toBe(schoolPathValues.length);
    expect(new Set(adminPathValues).size).toBe(adminPathValues.length);

    const rejected = [...schoolResults, ...adminResults].filter(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );
    for (const result of rejected) {
      expect(String(result.reason)).toMatch(
        /serializ|concurrent|transaction|P2034/i,
      );
    }
  });
});
