import bcrypt from 'bcrypt';
import {
  loadSeedJabatanRoleIds,
  seedJabatanKey,
} from '../../seeds/jabatanSekolah.seed';
import pegawaiSeed from '../../seeds/pegawai.seed';
import {
  SEED_JABATAN_ROLES,
  SEED_SCHOOLS,
} from '../../seeds/sekolahSeedFixtures';

jest.mock('bcrypt', () => ({
  __esModule: true,
  default: {
    hash: jest.fn(),
  },
}));

const adminUuid = SEED_SCHOOLS[0].uuid;
const secondaryUuid = SEED_SCHOOLS[1].uuid;

function mockPrisma(roleRows = shiftedRoles()) {
  return {
    sekolah: {
      findMany: jest.fn().mockResolvedValue([
        { id: 101, uuid: adminUuid },
        { id: 202, uuid: secondaryUuid },
      ]),
    },
    jabatanSekolah: {
      findMany: jest.fn().mockResolvedValue(roleRows),
      create: jest.fn(),
    },
    pegawai: {
      createMany: jest.fn().mockResolvedValue({ count: 17 }),
    },
  };
}

function shiftedRoles() {
  return [
    { id: 900, sekolah_id: 101, name: 'Kepala Sekolah' },
    { id: 901, sekolah_id: 101, name: 'Guru' },
    { id: 902, sekolah_id: 101, name: 'Teknisi' },
    { id: 300, sekolah_id: 202, name: 'Kepala Sekolah' },
    { id: 301, sekolah_id: 202, name: 'Guru' },
    { id: 302, sekolah_id: 202, name: 'Teknisi' },
  ];
}

describe('pegawai tenant seed relations', () => {
  beforeEach(() => {
    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed');
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('uses live tenant-role IDs when primary-key values are shifted', async () => {
    const prisma = mockPrisma();

    const references = await loadSeedJabatanRoleIds(
      prisma as any,
      ['admin', 'sman9abdya'],
      SEED_JABATAN_ROLES,
    );

    expect(references.get(seedJabatanKey('admin', 'Kepala Sekolah'))).toEqual({
      schoolId: 101,
      jabatanId: 900,
    });
    expect(
      references.get(seedJabatanKey('sman9abdya', 'Kepala Sekolah')),
    ).toEqual({ schoolId: 202, jabatanId: 300 });
  });

  it('writes each seeded employee with the position of that employee school', async () => {
    const prisma = mockPrisma();

    await pegawaiSeed(prisma as any);

    const rows = prisma.pegawai.createMany.mock.calls[0][0].data;
    expect(rows[0]).toMatchObject({ sekolah_id: 101, jabatan_id: 900 });
    expect(rows[1]).toMatchObject({ sekolah_id: 202, jabatan_id: 300 });
    expect(
      rows.every(
        (row: { sekolah_id: number; jabatan_id: number }) =>
          (row.sekolah_id === 101 && row.jabatan_id >= 900) ||
          (row.sekolah_id === 202 && row.jabatan_id >= 300),
      ),
    ).toBe(true);
  });

  it('fails safely when a required position reference is missing', async () => {
    const prisma = mockPrisma(
      shiftedRoles().filter((row) => row.name !== 'Teknisi'),
    );

    await expect(
      loadSeedJabatanRoleIds(
        prisma as any,
        ['admin', 'sman9abdya'],
        SEED_JABATAN_ROLES,
      ),
    ).rejects.toThrow('tidak ditemukan');
    expect(prisma.jabatanSekolah.create).not.toHaveBeenCalled();
  });

  it('fails safely instead of choosing one of duplicate role names', async () => {
    const prisma = mockPrisma([
      ...shiftedRoles(),
      { id: 999, sekolah_id: 101, name: 'Guru' },
    ]);

    await expect(
      loadSeedJabatanRoleIds(
        prisma as any,
        ['admin', 'sman9abdya'],
        SEED_JABATAN_ROLES,
      ),
    ).rejects.toThrow('ambigu');
  });
});
