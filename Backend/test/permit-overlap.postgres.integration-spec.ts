import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { PrismaService } from '../src/prisma/prisma.service';
import { PermitService } from '../src/sekolah/permit/permit.service';

const integrationDatabaseUrl = process.env.DATABASE_URL_INTEGRATION;
const date = (value: string) => new Date(`${value}T00:00:00.000Z`);

const createGate = () => {
  let resolve!: () => void;
  const promise = new Promise<void>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
};

type Fixture = {
  siteIds: number[];
  sekolahIds: number[];
  sekolahIdS: number;
  sekolahIdT: number;
  jabatanIds: number[];
  pegawaiIds: number[];
  pegawaiA: number;
  pegawaiB: number;
  pegawaiT: number;
};

describe('Permit overlap PostgreSQL integration', () => {
  let schemaClient: PrismaClient;
  let clientA: PrismaClient;
  let clientB: PrismaClient;
  let serviceA: PermitService;
  let serviceB: PermitService;
  let fixtures: Fixture[] = [];

  beforeAll(async () => {
    if (!integrationDatabaseUrl) {
      throw new Error(
        'DATABASE_URL_INTEGRATION must point to an isolated PostgreSQL test database.',
      );
    }

    const datasources = {
      datasources: { db: { url: integrationDatabaseUrl } },
    };
    schemaClient = new PrismaClient(datasources);
    clientA = new PrismaClient(datasources);
    clientB = new PrismaClient(datasources);

    await Promise.all([
      schemaClient.$connect(),
      clientA.$connect(),
      clientB.$connect(),
    ]);
    try {
      await schemaClient.$queryRaw(Prisma.sql`SELECT 1 FROM "Pegawai" LIMIT 1`);
    } catch {
      throw new Error(
        'DATABASE_URL_INTEGRATION must point to an isolated migrated PostgreSQL database.',
      );
    }

    serviceA = new PermitService(clientA as unknown as PrismaService);
    serviceB = new PermitService(clientB as unknown as PrismaService);
  });

  afterEach(async () => {
    for (const fixture of fixtures.reverse()) {
      await schemaClient.permit.deleteMany({
        where: {
          OR: [
            { sekolah_id: { in: fixture.sekolahIds } },
            { pegawai_id: { in: fixture.pegawaiIds } },
          ],
        },
      });
      await schemaClient.pegawai.deleteMany({
        where: { id: { in: fixture.pegawaiIds } },
      });
      await schemaClient.jabatanSekolah.deleteMany({
        where: { id: { in: fixture.jabatanIds } },
      });
      await schemaClient.sekolah.deleteMany({
        where: { id: { in: fixture.sekolahIds } },
      });
      await schemaClient.site.deleteMany({
        where: { id: { in: fixture.siteIds } },
      });
    }
    fixtures = [];
  });

  afterAll(async () => {
    await Promise.all([
      schemaClient?.$disconnect(),
      clientA?.$disconnect(),
      clientB?.$disconnect(),
    ]);
  });

  async function createFixture(): Promise<Fixture> {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const siteS = await schemaClient.site.create({
      data: { name: `Issue 012 S ${suffix}`, type: 'sekolah' },
    });
    const siteT = await schemaClient.site.create({
      data: { name: `Issue 012 T ${suffix}`, type: 'sekolah' },
    });
    const sekolahS = await schemaClient.sekolah.create({
      data: {
        site_id: siteS.id,
        name: `Sekolah S ${suffix}`,
        username: `issue012-s-${suffix}`,
        password: 'test-only',
      },
    });
    const sekolahT = await schemaClient.sekolah.create({
      data: {
        site_id: siteT.id,
        name: `Sekolah T ${suffix}`,
        username: `issue012-t-${suffix}`,
        password: 'test-only',
      },
    });
    const jabatanS = await schemaClient.jabatanSekolah.create({
      data: { sekolah_id: sekolahS.id, name: 'Guru' },
    });
    const jabatanT = await schemaClient.jabatanSekolah.create({
      data: { sekolah_id: sekolahT.id, name: 'Guru' },
    });
    const pegawaiA = await schemaClient.pegawai.create({
      data: {
        sekolah_id: sekolahS.id,
        name: 'Pegawai A',
        jabatan_id: jabatanS.id,
        gender: 'laki_laki',
        status_pegawai: 'pns',
        status_aktif: 'aktif',
        username: `issue012-a-${suffix}`,
        password: 'test-only',
      },
    });
    const pegawaiB = await schemaClient.pegawai.create({
      data: {
        sekolah_id: sekolahS.id,
        name: 'Pegawai B',
        jabatan_id: jabatanS.id,
        gender: 'perempuan',
        status_pegawai: 'honorer',
        status_aktif: 'aktif',
        username: `issue012-b-${suffix}`,
        password: 'test-only',
      },
    });
    const pegawaiT = await schemaClient.pegawai.create({
      data: {
        sekolah_id: sekolahT.id,
        name: 'Pegawai T',
        jabatan_id: jabatanT.id,
        gender: 'laki_laki',
        status_pegawai: 'kontrak',
        status_aktif: 'aktif',
        username: `issue012-t-pegawai-${suffix}`,
        password: 'test-only',
      },
    });

    const fixture: Fixture = {
      siteIds: [siteS.id, siteT.id],
      sekolahIds: [sekolahS.id, sekolahT.id],
      sekolahIdS: sekolahS.id,
      sekolahIdT: sekolahT.id,
      jabatanIds: [jabatanS.id, jabatanT.id],
      pegawaiIds: [pegawaiA.id, pegawaiB.id, pegawaiT.id],
      pegawaiA: pegawaiA.id,
      pegawaiB: pegawaiB.id,
      pegawaiT: pegawaiT.id,
    };
    fixtures.push(fixture);
    return fixture;
  }

  const permitDto = (
    pegawai_id: number,
    start: string,
    end: string,
    type: 'izin' | 'sakit' | 'dinas_luar' | 'cuti_hamil' = 'izin',
  ) => ({
    pegawai_id,
    start_permit_date: date(start),
    end_permit_date: date(end),
    type,
  });

  async function waitForBlockedEmployeeRequests(expectedCount: number) {
    const deadline = Date.now() + 5_000;
    while (Date.now() < deadline) {
      const [result] = await schemaClient.$queryRaw<Array<{ blocked: number }>>(
        Prisma.sql`
          SELECT COUNT(*)::int AS blocked
          FROM pg_stat_activity
          WHERE datname = current_database()
            AND pid <> pg_backend_pid()
            AND wait_event_type = 'Lock'
            AND query ILIKE '%FROM "Pegawai"%'
            AND query ILIKE '%FOR UPDATE%'
        `,
      );
      if (result.blocked >= expectedCount) return;
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    throw new Error(
      `Timed out waiting for ${expectedCount} blocked employee lock requests.`,
    );
  }

  async function holdEmployeeLock(
    fixture: Fixture,
    pegawaiId: number,
  ): Promise<{
    locked: Promise<void>;
    release: () => void;
    transaction: Promise<void>;
  }> {
    const lockedGate = createGate();
    const releaseGate = createGate();
    const transaction = clientA.$transaction(
      async (tx) => {
        await tx.$queryRaw(
          Prisma.sql`
            SELECT "id"
            FROM "Pegawai"
            WHERE "id" = ${pegawaiId}
              AND "sekolah_id" = ${fixture.sekolahIdS}
            FOR UPDATE
          `,
        );
        lockedGate.resolve();
        await releaseGate.promise;
      },
      { timeout: 15_000 },
    );

    return {
      locked: lockedGate.promise,
      release: releaseGate.resolve,
      transaction,
    };
  }

  it('rejects every overlap shape and allows non-overlapping or different-employee permits', async () => {
    const fixture = await createFixture();

    await expect(
      serviceA.create(
        fixture.sekolahIdS,
        permitDto(fixture.pegawaiA, '2026-11-10', '2026-11-12'),
      ),
    ).resolves.toEqual({ error: null, message: 'Success' });

    const conflicts = [
      ['2026-11-10', '2026-11-12'],
      ['2026-11-11', '2026-11-13'],
      ['2026-11-09', '2026-11-11'],
      ['2026-11-11', '2026-11-11'],
      ['2026-11-09', '2026-11-14'],
      ['2026-11-12', '2026-11-13'],
      ['2026-11-09', '2026-11-10'],
    ];
    for (const [start, end] of conflicts) {
      await expect(
        serviceA.create(
          fixture.sekolahIdS,
          permitDto(fixture.pegawaiA, start, end, 'sakit'),
        ),
      ).rejects.toBeInstanceOf(ConflictException);
    }

    await expect(
      serviceA.create(
        fixture.sekolahIdS,
        permitDto(fixture.pegawaiA, '2026-11-08', '2026-11-09'),
      ),
    ).resolves.toEqual({ error: null, message: 'Success' });
    await expect(
      serviceA.create(
        fixture.sekolahIdS,
        permitDto(fixture.pegawaiA, '2026-11-13', '2026-11-14'),
      ),
    ).resolves.toEqual({ error: null, message: 'Success' });
    await expect(
      serviceA.create(
        fixture.sekolahIdS,
        permitDto(fixture.pegawaiA, '2026-11-15', '2026-11-15'),
      ),
    ).resolves.toEqual({ error: null, message: 'Success' });
    await expect(
      serviceA.create(
        fixture.sekolahIdS,
        permitDto(fixture.pegawaiB, '2026-11-10', '2026-11-12', 'dinas_luar'),
      ),
    ).resolves.toEqual({ error: null, message: 'Success' });

    expect(
      await schemaClient.permit.count({
        where: { sekolah_id: fixture.sekolahIdS, pegawai_id: fixture.pegawaiA },
      }),
    ).toBe(4);
    expect(
      await schemaClient.permit.count({
        where: { sekolah_id: fixture.sekolahIdS, pegawai_id: fixture.pegawaiB },
      }),
    ).toBe(1);
  });

  it('rejects foreign, missing, invalid, and reversed employee requests without inserts', async () => {
    const fixture = await createFixture();
    const beforeCount = await schemaClient.permit.count({
      where: { sekolah_id: fixture.sekolahIdS },
    });

    const foreignRequest = serviceA.create(
      fixture.sekolahIdS,
      permitDto(fixture.pegawaiT, '2026-11-10', '2026-11-12'),
    );
    const missingRequest = serviceA.create(
      fixture.sekolahIdS,
      permitDto(2_000_000_000, '2026-11-10', '2026-11-12'),
    );
    await expect(foreignRequest).rejects.toBeInstanceOf(NotFoundException);
    await expect(missingRequest).rejects.toBeInstanceOf(NotFoundException);
    await expect(foreignRequest).rejects.toMatchObject({
      response: { message: 'Pegawai tidak ditemukan' },
    });
    await expect(missingRequest).rejects.toMatchObject({
      response: { message: 'Pegawai tidak ditemukan' },
    });
    await expect(
      serviceA.create(
        fixture.sekolahIdS,
        permitDto(fixture.pegawaiA, '2026-11-14', '2026-11-13'),
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      serviceA.create(
        fixture.sekolahIdS,
        permitDto(fixture.pegawaiA, 'invalid', '2026-11-13'),
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      serviceA.create(fixture.sekolahIdS, {
        ...permitDto(fixture.pegawaiA, '2026-11-10', '2026-11-12'),
        start_permit_date: undefined as unknown as Date,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(
      await schemaClient.permit.count({
        where: { sekolah_id: fixture.sekolahIdS },
      }),
    ).toBe(beforeCount);
  });

  it('keeps employees available in the selector regardless of existing permits', async () => {
    const fixture = await createFixture();
    await serviceA.create(
      fixture.sekolahIdS,
      permitDto(fixture.pegawaiA, '2026-11-10', '2026-11-12'),
    );

    const result = await serviceA.findDataPegawaiPermit(fixture.sekolahIdS);
    expect(result.data.map((item) => item.id)).toEqual(
      expect.arrayContaining([fixture.pegawaiA, fixture.pegawaiB]),
    );
    expect(result.data.map((item) => item.id)).not.toContain(fixture.pegawaiT);
  });

  it('allows exactly one of two simultaneous overlapping requests', async () => {
    const fixture = await createFixture();
    const employee = await schemaClient.pegawai.create({
      data: {
        sekolah_id: fixture.sekolahIdS,
        name: 'Pegawai Concurrent A',
        jabatan_id: fixture.jabatanIds[0],
        gender: 'laki_laki',
        status_pegawai: 'pns',
        status_aktif: 'aktif',
        username: `issue012-concurrent-a-${Date.now()}`,
        password: 'test-only',
      },
    });
    fixture.pegawaiIds.push(employee.id);

    const blocker = await holdEmployeeLock(fixture, employee.id);
    await blocker.locked;
    const requests = Promise.allSettled([
      serviceA.create(
        fixture.sekolahIdS,
        permitDto(employee.id, '2026-12-10', '2026-12-12'),
      ),
      serviceB.create(
        fixture.sekolahIdS,
        permitDto(employee.id, '2026-12-11', '2026-12-13', 'sakit'),
      ),
    ]);
    await waitForBlockedEmployeeRequests(2);
    blocker.release();
    await blocker.transaction;

    const outcomes = await requests;
    expect(outcomes.filter((item) => item.status === 'fulfilled')).toHaveLength(
      1,
    );
    const rejected = outcomes.find((item) => item.status === 'rejected');
    expect(rejected?.status).toBe('rejected');
    if (rejected?.status === 'rejected') {
      expect(rejected.reason).toBeInstanceOf(ConflictException);
    }
    expect(
      await schemaClient.permit.count({
        where: {
          sekolah_id: fixture.sekolahIdS,
          pegawai_id: employee.id,
        },
      }),
    ).toBe(1);
  });

  it('allows simultaneous non-overlapping requests for the same employee', async () => {
    const fixture = await createFixture();
    const outcomes = await Promise.allSettled([
      serviceA.create(
        fixture.sekolahIdS,
        permitDto(fixture.pegawaiA, '2026-12-01', '2026-12-01'),
      ),
      serviceB.create(
        fixture.sekolahIdS,
        permitDto(fixture.pegawaiA, '2026-12-02', '2026-12-03'),
      ),
    ]);

    expect(outcomes.every((item) => item.status === 'fulfilled')).toBe(true);
    expect(
      await schemaClient.permit.count({
        where: { sekolah_id: fixture.sekolahIdS, pegawai_id: fixture.pegawaiA },
      }),
    ).toBe(2);
  });

  it('allows simultaneous requests for different employees', async () => {
    const fixture = await createFixture();
    const outcomes = await Promise.allSettled([
      serviceA.create(
        fixture.sekolahIdS,
        permitDto(fixture.pegawaiA, '2026-12-05', '2026-12-05'),
      ),
      serviceB.create(
        fixture.sekolahIdS,
        permitDto(fixture.pegawaiB, '2026-12-05', '2026-12-05'),
      ),
    ]);

    expect(outcomes.every((item) => item.status === 'fulfilled')).toBe(true);
    expect(
      await schemaClient.permit.count({
        where: {
          sekolah_id: fixture.sekolahIdS,
          pegawai_id: { in: [fixture.pegawaiA, fixture.pegawaiB] },
        },
      }),
    ).toBe(2);
  });

  it('audit queries find legacy overlap, reversed ranges, and tenant mismatches', async () => {
    const fixture = await createFixture();
    const first = await schemaClient.permit.create({
      data: {
        sekolah_id: fixture.sekolahIdS,
        pegawai_id: fixture.pegawaiA,
        start_permit_date: date('2026-10-10'),
        end_permit_date: date('2026-10-12'),
        type: 'izin',
      },
    });
    const second = await schemaClient.permit.create({
      data: {
        sekolah_id: fixture.sekolahIdS,
        pegawai_id: fixture.pegawaiA,
        start_permit_date: date('2026-10-11'),
        end_permit_date: date('2026-10-13'),
        type: 'sakit',
      },
    });
    const reversed = await schemaClient.permit.create({
      data: {
        sekolah_id: fixture.sekolahIdS,
        pegawai_id: fixture.pegawaiB,
        start_permit_date: date('2026-10-20'),
        end_permit_date: date('2026-10-19'),
        type: 'izin',
      },
    });
    const mismatched = await schemaClient.permit.create({
      data: {
        sekolah_id: fixture.sekolahIdS,
        pegawai_id: fixture.pegawaiT,
        start_permit_date: date('2026-10-25'),
        end_permit_date: date('2026-10-25'),
        type: 'izin',
      },
    });

    const overlaps = await schemaClient.$queryRaw<
      Array<{ permit_a_id: number; permit_b_id: number }>
    >(Prisma.sql`
      SELECT a.id AS permit_a_id, b.id AS permit_b_id
      FROM "Permit" a
      JOIN "Permit" b
        ON a.sekolah_id = b.sekolah_id
       AND a.pegawai_id = b.pegawai_id
       AND a.start_permit_date <= b.end_permit_date
       AND a.end_permit_date >= b.start_permit_date
      WHERE a.id < b.id
    `);
    expect(overlaps).toEqual(
      expect.arrayContaining([
        { permit_a_id: first.id, permit_b_id: second.id },
      ]),
    );

    const reversedRanges = await schemaClient.$queryRaw<Array<{ id: number }>>(
      Prisma.sql`
        SELECT id
        FROM "Permit"
        WHERE start_permit_date > end_permit_date
      `,
    );
    expect(reversedRanges.map((item) => item.id)).toContain(reversed.id);

    const tenantMismatches = await schemaClient.$queryRaw<
      Array<{ id: number }>
    >(
      Prisma.sql`
        SELECT p.id
        FROM "Permit" p
        JOIN "Pegawai" pegawai ON pegawai.id = p.pegawai_id
        WHERE p.sekolah_id <> pegawai.sekolah_id
      `,
    );
    expect(tenantMismatches.map((item) => item.id)).toContain(mismatched.id);
    expect(fixture.sekolahIdT).not.toBe(fixture.sekolahIdS);
  });
});
