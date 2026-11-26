import { PrismaClient } from '@prisma/client';
import { synchronizeProductionNavigation } from '../../scripts/sync-production-navigation';

const integrationDatabaseUrl =
  process.env.DATABASE_URL_INTEGRATION?.trim() ?? '';
const describeIntegration = integrationDatabaseUrl ? describe : describe.skip;
const releaseSha = 'b'.repeat(40);

function assertIsolatedTestDatabase(databaseUrl: string) {
  const parsed = new URL(databaseUrl);
  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ''));

  if (
    !['postgres:', 'postgresql:'].includes(parsed.protocol) ||
    !/(test|integration|issue[-_]?059)/i.test(databaseName)
  ) {
    throw new Error(
      'DATABASE_URL_INTEGRATION harus menunjuk database PostgreSQL uji terisolasi.',
    );
  }
}

describeIntegration('production navigation PostgreSQL transaction', () => {
  const prisma = new PrismaClient({
    datasourceUrl: integrationDatabaseUrl || undefined,
  });

  async function cleanNavigation() {
    await Promise.all([
      prisma.subMenuAdmin.deleteMany(),
      prisma.submenu.deleteMany(),
    ]);
    await Promise.all([
      prisma.menuAdmin.deleteMany(),
      prisma.menu.deleteMany(),
    ]);
    await Promise.all([prisma.tabAdmin.deleteMany(), prisma.tab.deleteMany()]);
  }

  beforeAll(async () => {
    if (!integrationDatabaseUrl) {
      throw new Error('DATABASE_URL_INTEGRATION wajib diisi untuk suite ini.');
    }
    assertIsolatedTestDatabase(integrationDatabaseUrl);
    await prisma.$connect();
  });

  beforeEach(cleanNavigation);
  afterEach(cleanNavigation);

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('rolls back earlier navigation writes when a later seed detects ambiguity', async () => {
    await prisma.tabAdmin.createMany({
      data: [
        { path: 'ringkasan', name: 'Ringkasan satu' },
        { path: 'ringkasan', name: 'Ringkasan dua' },
      ],
    });

    await expect(
      synchronizeProductionNavigation(prisma, releaseSha),
    ).rejects.toThrow('tabAdmin.seed.ts: path tab admin "ringkasan" ambigu');

    expect(await prisma.tab.count()).toBe(0);
    expect(await prisma.tabAdmin.count()).toBe(2);
    expect(await prisma.menu.count()).toBe(0);
    expect(await prisma.submenu.count()).toBe(0);
  }, 30_000);

  it('creates complete school/admin navigation, preserves identities, and keeps extra rows', async () => {
    await synchronizeProductionNavigation(prisma, releaseSha);

    expect(await prisma.tab.count()).toBe(51);
    expect(await prisma.tabAdmin.count()).toBe(8);
    expect(await prisma.menu.count()).toBe(7);
    expect(await prisma.menuAdmin.count()).toBe(4);
    expect(await prisma.submenu.count()).toBe(16);
    expect(await prisma.subMenuAdmin.count()).toBe(4);

    const schoolMenu = await prisma.menu.findFirstOrThrow({
      where: { name: 'Dashboard' },
    });
    const schoolSubmenu = await prisma.submenu.findFirstOrThrow({
      where: { name: 'Absensi Pegawai' },
    });
    const adminSubmenu = await prisma.subMenuAdmin.findFirstOrThrow({
      where: { name: 'Pembayaran' },
    });
    await Promise.all([
      prisma.menu.update({
        where: { id: schoolMenu.id },
        data: { icon: 'stale', tab: '[]' },
      }),
      prisma.submenu.update({
        where: { id: schoolSubmenu.id },
        data: { icon: 'stale', tab: '[]' },
      }),
      prisma.subMenuAdmin.update({
        where: { id: adminSubmenu.id },
        data: { icon: 'stale', tab: '[]' },
      }),
    ]);
    await prisma.menu.create({
      data: { name: 'Menu tambahan di luar seed', path: 'extra' },
    });
    await prisma.submenu.create({
      data: {
        menu_id: schoolMenu.id,
        name: 'Submenu tambahan di luar seed',
        path: 'extra',
      },
    });

    await synchronizeProductionNavigation(prisma, releaseSha);

    const refreshedMenu = await prisma.menu.findUniqueOrThrow({
      where: { id: schoolMenu.id },
    });
    const refreshedSubmenu = await prisma.submenu.findUniqueOrThrow({
      where: { id: schoolSubmenu.id },
    });
    const refreshedAdminSubmenu = await prisma.subMenuAdmin.findUniqueOrThrow({
      where: { id: adminSubmenu.id },
    });
    expect(refreshedMenu).toMatchObject({
      id: schoolMenu.id,
      created_at: schoolMenu.created_at,
      icon: 'chart-pie',
    });
    expect(JSON.parse(refreshedMenu.tab ?? '[]')).toHaveLength(2);
    expect(refreshedSubmenu).toMatchObject({
      id: schoolSubmenu.id,
      created_at: schoolSubmenu.created_at,
      icon: 'user-check',
    });
    expect(JSON.parse(refreshedSubmenu.tab ?? '[]')).toHaveLength(5);
    expect(refreshedAdminSubmenu).toMatchObject({
      id: adminSubmenu.id,
      created_at: adminSubmenu.created_at,
      icon: 'money-bill',
    });
    expect(JSON.parse(refreshedAdminSubmenu.tab ?? '[]')).toHaveLength(2);

    expect(await prisma.menu.count()).toBe(8);
    expect(await prisma.submenu.count()).toBe(17);
  }, 30_000);
});
