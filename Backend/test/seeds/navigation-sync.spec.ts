import { Prisma, PrismaClient } from '@prisma/client';

jest.mock('../../seeds/menu.seed', () => ({
  __esModule: true,
  default: jest.fn(),
}));
jest.mock('../../seeds/menuAdmin.seed', () => ({
  __esModule: true,
  default: jest.fn(),
}));
jest.mock('../../seeds/subMenu.seed', () => ({
  __esModule: true,
  default: jest.fn(),
}));
jest.mock('../../seeds/subMenuAdmin.seed', () => ({
  __esModule: true,
  default: jest.fn(),
}));
jest.mock('../../seeds/tab.seed', () => ({
  __esModule: true,
  seedTabNavigation: jest.fn(),
}));
jest.mock('../../seeds/tabAdmin.seed', () => ({
  __esModule: true,
  seedTabAdminNavigation: jest.fn(),
}));

import menuAdminSeed from '../../seeds/menuAdmin.seed';
import menuSeed from '../../seeds/menu.seed';
import subMenuAdminSeed from '../../seeds/subMenuAdmin.seed';
import subMenuSeed from '../../seeds/subMenu.seed';
import { seedTabAdminNavigation } from '../../seeds/tabAdmin.seed';
import { seedTabNavigation } from '../../seeds/tab.seed';
import {
  assertNavigationRuntimeCompatibility,
  runNavigationCli,
  sanitizeNavigationError,
  synchronizeProductionNavigation,
} from '../../scripts/sync-production-navigation';

const RELEASE_SHA = 'a'.repeat(40);

function delegate(
  findManyImplementation: (
    ...args: any[]
  ) => Promise<unknown[]> = async () => [],
) {
  return {
    findMany: jest.fn(findManyImplementation),
    update: jest.fn(async () => ({})),
    create: jest.fn(async () => ({})),
    createMany: jest.fn(async () => ({ count: 0 })),
  };
}

function createHarness() {
  const tab = delegate(async ({ where }: any = {}) => {
    const paths = where?.path?.in;
    if (!Array.isArray(paths)) return [];
    return [
      { id: 101, path: 'riwayat_absensi_siswa' },
      { id: 102, path: 'riwayat_absensi_mata_pelajaran' },
      { id: 201, path: 'daftar_siswa' },
      { id: 202, path: 'pengaturan_kartu_siswa' },
      { id: 203, path: 'cetak_kartu_siswa' },
    ].filter((row) => paths.includes(row.path));
  });
  const submenu = delegate(async ({ where }: any = {}) => {
    const paths = where?.path?.in;
    if (!Array.isArray(paths)) return [];
    if (paths.includes('daftar_mata_pelajaran')) {
      return [
        {
          id: 77,
          path: 'daftar_mata_pelajaran',
          name: 'Mata Pelajaran',
        },
      ];
    }
    if (paths.includes('absensi_siswa')) {
      return [
        { id: 501, path: 'absensi_siswa' },
        { id: 502, path: 'absensi_mata_pelajaran' },
      ];
    }
    return [];
  });
  const groupSekolah = delegate(async () => [
    {
      id: 801,
      access: {
        submenus: [501, 900],
        tabs: [101, 901],
        retained: true,
      },
    },
    {
      id: 803,
      access: {
        submenus: [601],
        tabs: [201, 901],
        retained: 'student-card',
      },
    },
    {
      id: 804,
      access: {
        tabs: [202, 203],
        retained: 'no-student-list',
      },
    },
  ]);
  const userSekolah = delegate(async () => [
    {
      id: 802,
      access: { submenus: [502], tabs: [102] },
    },
    {
      id: 805,
      access: { submenus: [601], tabs: [201, 202] },
    },
    {
      id: 806,
      access: { tabs: [203] },
    },
  ]);

  const tx = {
    tab,
    tabAdmin: delegate(),
    menu: delegate(),
    menuAdmin: delegate(),
    submenu,
    subMenuAdmin: delegate(),
    groupSekolah,
    userSekolah,
  };
  const transaction = jest.fn(
    async (
      operation: (client: typeof tx) => Promise<unknown>,
      _options: unknown,
    ) => operation(tx),
  );
  const prisma = {
    ...tx,
    $transaction: transaction,
  } as unknown as PrismaClient;

  return {
    prisma,
    tx,
    transaction,
    groupSekolah,
    userSekolah,
  };
}

describe('production navigation orchestration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(menuSeed).mockResolvedValue(undefined);
    jest.mocked(menuAdminSeed).mockResolvedValue(undefined);
    jest.mocked(subMenuSeed).mockResolvedValue(undefined);
    jest.mocked(subMenuAdminSeed).mockResolvedValue(undefined);
    jest.mocked(seedTabNavigation).mockResolvedValue([]);
    jest.mocked(seedTabAdminNavigation).mockResolvedValue([]);
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('runs all six navigation seeds and access migration in one serializable transaction', async () => {
    const harness = createHarness();
    const order: string[] = [];
    jest
      .mocked(seedTabNavigation)
      .mockImplementation(async () => {
        order.push('tab');
        return ['cetak_kartu_siswa'];
      });
    jest
      .mocked(seedTabAdminNavigation)
      .mockImplementation(async () => {
        order.push('tabAdmin');
        return [];
      });
    jest
      .mocked(menuSeed)
      .mockImplementation(async () => void order.push('menu'));
    jest
      .mocked(menuAdminSeed)
      .mockImplementation(async () => void order.push('menuAdmin'));
    jest
      .mocked(subMenuSeed)
      .mockImplementation(async () => void order.push('submenu'));
    jest
      .mocked(subMenuAdminSeed)
      .mockImplementation(async () => void order.push('subMenuAdmin'));

    await synchronizeProductionNavigation(harness.prisma, RELEASE_SHA);

    expect(order).toEqual([
      'tab',
      'tabAdmin',
      'menu',
      'menuAdmin',
      'submenu',
      'subMenuAdmin',
    ]);
    expect(harness.transaction).toHaveBeenCalledTimes(1);
    expect(harness.transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 10_000,
      timeout: 60_000,
    });
    for (const seed of [
      seedTabNavigation,
      seedTabAdminNavigation,
      menuSeed,
      menuAdminSeed,
      subMenuSeed,
      subMenuAdminSeed,
    ]) {
      expect(seed).toHaveBeenCalledWith(harness.tx);
    }

    expect(harness.tx.submenu.update).toHaveBeenCalledWith({
      where: { id: 77 },
      data: { name: 'Akademik', path: 'akademik', icon: 'books' },
    });
    expect(harness.groupSekolah.update).toHaveBeenCalledWith({
      where: { id: 801 },
      data: {
        access: {
          submenus: [501, 900, 502],
          tabs: [101, 901, 102],
          retained: true,
        },
      },
    });
    expect(harness.groupSekolah.update).toHaveBeenCalledWith({
      where: { id: 803 },
      data: {
        access: {
          submenus: [601],
          tabs: [201, 901, 202, 203],
          retained: 'student-card',
        },
      },
    });
    expect(harness.userSekolah.update).toHaveBeenCalledWith({
      where: { id: 805 },
      data: {
        access: {
          submenus: [601],
          tabs: [201, 202, 203],
        },
      },
    });
    expect(harness.groupSekolah.update).not.toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 804 } }),
    );
    expect(harness.userSekolah.update).not.toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 806 } }),
    );
  });

  it('grants separated student-card tabs once without widening unrelated access', async () => {
    const harness = createHarness();
    const groups = [
      { id: 803, access: { tabs: [201, 901], retained: 'student-card' } },
      { id: 804, access: { tabs: [202, 203], retained: 'no-student-list' } },
    ];
    const users = [
      { id: 805, access: { tabs: [201] } },
      { id: 806, access: { tabs: [203] } },
    ];
    harness.groupSekolah.findMany.mockResolvedValue(groups);
    harness.userSekolah.findMany.mockResolvedValue(users);
    harness.groupSekolah.update.mockImplementation(async (...args: unknown[]) => {
      const { where, data } = args[0] as any;
      const row = groups.find((item) => item.id === where.id);
      if (row) row.access = data.access;
      return row ?? {};
    });
    harness.userSekolah.update.mockImplementation(async (...args: unknown[]) => {
      const { where, data } = args[0] as any;
      const row = users.find((item) => item.id === where.id);
      if (row) row.access = data.access;
      return row ?? {};
    });
    jest
      .mocked(seedTabNavigation)
      .mockResolvedValueOnce(['cetak_kartu_siswa'])
      .mockResolvedValueOnce([]);

    await synchronizeProductionNavigation(harness.prisma, RELEASE_SHA);
    await synchronizeProductionNavigation(harness.prisma, RELEASE_SHA);

    expect(groups).toEqual([
      {
        id: 803,
        access: { tabs: [201, 901, 202, 203], retained: 'student-card' },
      },
      {
        id: 804,
        access: { tabs: [202, 203], retained: 'no-student-list' },
      },
    ]);
    expect(users).toEqual([
      { id: 805, access: { tabs: [201, 202, 203] } },
      { id: 806, access: { tabs: [203] } },
    ]);
    expect(harness.groupSekolah.update).toHaveBeenCalledTimes(1);
    expect(harness.userSekolah.update).toHaveBeenCalledTimes(1);
  });

  it('does not restore revoked student-card access on later synchronization', async () => {
    const harness = createHarness();
    const groups = [
      {
        id: 803,
        access: { submenus: [601], tabs: [201], retained: 'revoked-card-tabs' },
      },
    ];
    const users = [
      {
        id: 805,
        access: { submenus: [601], tabs: [201], retained: 'revoked-card-tabs' },
      },
    ];
    harness.groupSekolah.findMany.mockResolvedValue(groups);
    harness.userSekolah.findMany.mockResolvedValue(users);
    jest.mocked(seedTabNavigation).mockResolvedValue([]);

    await synchronizeProductionNavigation(harness.prisma, RELEASE_SHA);

    expect(groups[0]?.access.tabs).toEqual([201]);
    expect(users[0]?.access.tabs).toEqual([201]);
    expect(harness.groupSekolah.update).not.toHaveBeenCalled();
    expect(harness.userSekolah.update).not.toHaveBeenCalled();
  });

  it('stops later navigation work when a seed fails inside the outer transaction', async () => {
    const harness = createHarness();
    jest
      .mocked(subMenuSeed)
      .mockRejectedValueOnce(new Error('forced navigation failure'));

    await expect(
      synchronizeProductionNavigation(harness.prisma, RELEASE_SHA),
    ).rejects.toThrow('forced navigation failure');

    expect(subMenuAdminSeed).not.toHaveBeenCalled();
    expect(harness.groupSekolah.update).not.toHaveBeenCalled();
    expect(harness.userSekolah.update).not.toHaveBeenCalled();
    expect(harness.transaction).toHaveBeenCalledTimes(1);
  });

  it('rejects an invalid release identity before opening a transaction', async () => {
    const harness = createHarness();

    await expect(
      synchronizeProductionNavigation(harness.prisma, 'main'),
    ).rejects.toThrow('commit SHA 40 karakter');
    expect(harness.transaction).not.toHaveBeenCalled();
  });

  it('returns a nonzero CLI status and disconnects when validation fails', async () => {
    const harness = createHarness();
    const disconnect = jest.fn(async () => undefined);
    const logger = { error: jest.fn() };
    const prisma = {
      ...harness.prisma,
      $disconnect: disconnect,
    } as unknown as PrismaClient;

    await expect(runNavigationCli(prisma, 'main', logger)).resolves.toBe(1);

    expect(harness.transaction).not.toHaveBeenCalled();
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(logger.error).toHaveBeenCalledWith(
      'Navigation synchronization failed release=[invalid]; no navigation changes were committed.',
    );
  });

  it('rejects an older Prisma runtime before opening a transaction', async () => {
    const harness = createHarness();
    const incompatibleModels = Prisma.dmmf.datamodel.models.filter(
      (model) => model.name !== 'SubMenuAdmin',
    );

    expect(() =>
      assertNavigationRuntimeCompatibility(harness.prisma, incompatibleModels),
    ).toThrow('SubMenuAdmin');
    expect(harness.transaction).not.toHaveBeenCalled();
  });

  it('redacts database URLs from reported synchronization errors', () => {
    expect(
      sanitizeNavigationError(
        new Error(
          'connect failed postgresql://user:secret-password@db:5432/selanga',
        ),
      ),
    ).toBe('connect failed postgresql://[REDACTED]');
  });
});
