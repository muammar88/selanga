import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { PrismaService } from '../src/prisma/prisma.service';
import { PendaftarPpdbLulusService } from '../src/sekolah/pendaftar_ppdb_lulus/pendaftar_ppdb_lulus.service';
import { SekolahService } from '../src/sekolah/sekolah.service';

const integrationDatabaseUrl = process.env.DATABASE_URL_INTEGRATION;
const date = (value: string) => new Date(`${value}T00:00:00.000Z`);

type Fixture = {
  siteIds: number[];
  sekolahIds: number[];
  sekolahAUuid: string;
  sekolahBUuid: string;
  sekolahAId: number;
  tahunAjaranAId: number;
  ppdbAId: number;
  pendaftarIds: number[];
};

const assertIsolatedTestDatabase = (databaseUrl: string) => {
  let parsed: URL;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    throw new Error('DATABASE_URL_INTEGRATION must be a valid PostgreSQL URL.');
  }

  if (!['postgres:', 'postgresql:'].includes(parsed.protocol)) {
    throw new Error(
      'DATABASE_URL_INTEGRATION must point to PostgreSQL, not another database.',
    );
  }

  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  if (!/(test|integration|issue[-_]?014)/i.test(databaseName)) {
    throw new Error(
      'DATABASE_URL_INTEGRATION must name an isolated test/integration database.',
    );
  }
};

const createBarrier = (participants: number) => {
  let arrived = 0;
  let release!: () => void;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });

  return {
    released,
    async arrive() {
      arrived += 1;
      if (arrived === participants) release();
      await released;
    },
  };
};

const withReadBarrier = (
  client: PrismaClient,
  barrier: ReturnType<typeof createBarrier>,
) => ({
  $transaction: async (
    callback: (tx: Prisma.TransactionClient) => Promise<unknown>,
    options?: { isolationLevel?: Prisma.TransactionIsolationLevel },
  ) =>
    client.$transaction(async (tx) => {
      const pendaftarDelegate = new Proxy(tx.pendaftarPpdb, {
        get(target, property) {
          if (property === 'findFirst') {
            return async (...args: unknown[]) => {
              const result = await (
                target.findFirst as (
                  ...innerArgs: unknown[]
                ) => Promise<unknown>
              ).apply(target, args);
              await barrier.arrive();
              return result;
            };
          }

          const value = Reflect.get(target, property, target);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      });
      const transactionClient = new Proxy(tx, {
        get(target, property) {
          if (property === 'pendaftarPpdb') return pendaftarDelegate;
          const value = Reflect.get(target, property, target);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      });

      return callback(transactionClient);
    }, options),
});

const withLinkFailure = (client: PrismaClient) => ({
  $transaction: async (
    callback: (tx: Prisma.TransactionClient) => Promise<unknown>,
    options?: { isolationLevel?: Prisma.TransactionIsolationLevel },
  ) =>
    client.$transaction(async (tx) => {
      const pendaftarDelegate = new Proxy(tx.pendaftarPpdb, {
        get(target, property) {
          if (property === 'updateMany') {
            return async () => {
              throw new Error('injected link failure');
            };
          }

          const value = Reflect.get(target, property, target);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      });
      const transactionClient = new Proxy(tx, {
        get(target, property) {
          if (property === 'pendaftarPpdb') return pendaftarDelegate;
          const value = Reflect.get(target, property, target);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      });

      return callback(transactionClient);
    }, options),
});

describe('PPDB student migration PostgreSQL integration', () => {
  let schemaClient: PrismaClient;
  let clientA: PrismaClient;
  let clientB: PrismaClient;
  let fixtures: Fixture[] = [];

  beforeAll(async () => {
    if (!integrationDatabaseUrl) {
      throw new Error(
        'DATABASE_URL_INTEGRATION must point to an isolated PostgreSQL test database.',
      );
    }
    assertIsolatedTestDatabase(integrationDatabaseUrl);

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
      await schemaClient.$queryRaw(
        Prisma.sql`SELECT 1 FROM "PendaftarPpdb" LIMIT 1`,
      );
    } catch {
      throw new Error(
        'DATABASE_URL_INTEGRATION must point to an isolated migrated PostgreSQL database.',
      );
    }
  });

  afterEach(async () => {
    for (const fixture of fixtures.reverse()) {
      await schemaClient.pendaftarPpdb.deleteMany({
        where: {
          OR: [
            { id: { in: fixture.pendaftarIds } },
            { sekolah_id: { in: fixture.sekolahIds } },
          ],
        },
      });
      await schemaClient.siswa.deleteMany({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      });
      await schemaClient.parent.deleteMany({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      });
      await schemaClient.ppdb.deleteMany({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      });
      await schemaClient.tahunAjaran.deleteMany({
        where: { sekolah_id: { in: fixture.sekolahIds } },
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
    const siteA = await schemaClient.site.create({
      data: { name: `Issue 014 A ${suffix}`, type: 'sekolah' },
    });
    const siteB = await schemaClient.site.create({
      data: { name: `Issue 014 B ${suffix}`, type: 'sekolah' },
    });
    const sekolahA = await schemaClient.sekolah.create({
      data: {
        site_id: siteA.id,
        name: `Sekolah A ${suffix}`,
        username: `issue014-a-${suffix}`,
        password: 'test-only',
      },
    });
    const sekolahB = await schemaClient.sekolah.create({
      data: {
        site_id: siteB.id,
        name: `Sekolah B ${suffix}`,
        username: `issue014-b-${suffix}`,
        password: 'test-only',
      },
    });
    const tahunAjaranA = await schemaClient.tahunAjaran.create({
      data: {
        sekolah_id: sekolahA.id,
        name: `2026/${suffix}`,
        start_date: date('2026-07-01'),
        end_date: date('2027-06-30'),
      },
    });
    const tahunAjaranB = await schemaClient.tahunAjaran.create({
      data: {
        sekolah_id: sekolahB.id,
        name: `2026B/${suffix}`,
        start_date: date('2026-07-01'),
        end_date: date('2027-06-30'),
      },
    });
    const ppdbA = await schemaClient.ppdb.create({
      data: {
        sekolah_id: sekolahA.id,
        tahun_ajaran_id: tahunAjaranA.id,
        name: `PPDB A ${suffix}`,
        start_date: date('2026-01-01'),
        end_date: date('2026-06-30'),
      },
    });
    await schemaClient.ppdb.create({
      data: {
        sekolah_id: sekolahB.id,
        tahun_ajaran_id: tahunAjaranB.id,
        name: `PPDB B ${suffix}`,
        start_date: date('2026-01-01'),
        end_date: date('2026-06-30'),
      },
    });

    const fixture: Fixture = {
      siteIds: [siteA.id, siteB.id],
      sekolahIds: [sekolahA.id, sekolahB.id],
      sekolahAUuid: sekolahA.uuid,
      sekolahBUuid: sekolahB.uuid,
      sekolahAId: sekolahA.id,
      tahunAjaranAId: tahunAjaranA.id,
      ppdbAId: ppdbA.id,
      pendaftarIds: [],
    };
    fixtures.push(fixture);
    return fixture;
  }

  async function createApplicant(
    fixture: Fixture,
    name: string,
    status_lulus: 'lulus' | 'pending' | 'tidak_lulus' = 'lulus',
  ) {
    const pendaftar = await schemaClient.pendaftarPpdb.create({
      data: {
        sekolah_id: fixture.sekolahAId,
        ppdb_id: fixture.ppdbAId,
        name,
        status_lulus,
      },
    });
    fixture.pendaftarIds.push(pendaftar.id);
    return pendaftar;
  }

  const createService = (client: Pick<PrismaClient, '$transaction'>) =>
    new PendaftarPpdbLulusService(
      client as unknown as PrismaService,
      {} as SekolahService,
    );

  it('returns one unchanged student for sequential repeat migrations', async () => {
    const fixture = await createFixture();
    const pendaftar = await createApplicant(fixture, 'Pendaftar Idempoten');
    const serviceA = createService(clientA);
    const serviceB = createService(clientB);

    const first = await serviceA.migrate(fixture.sekolahAUuid, pendaftar.id);
    await schemaClient.siswa.update({
      where: { id: first.data.id },
      data: { name: 'Nama Setelah Edit' },
    });
    const second = await serviceB.migrate(fixture.sekolahAUuid, pendaftar.id);

    expect(second.data.id).toBe(first.data.id);
    expect(second.data.name).toBe('Nama Setelah Edit');
    expect(
      await schemaClient.siswa.count({
        where: { sekolah_id: fixture.sekolahAId },
      }),
    ).toBe(1);
    expect(
      await schemaClient.parent.count({
        where: { sekolah_id: fixture.sekolahAId },
      }),
    ).toBe(1);

    const persisted = await schemaClient.pendaftarPpdb.findUniqueOrThrow({
      where: { id: pendaftar.id },
      include: { siswa: { include: { parent: true } } },
    });
    expect(persisted.siswa_id).toBe(first.data.id);
    expect(persisted.siswa?.sekolah_id).toBe(fixture.sekolahAId);
    expect(persisted.siswa?.parent.sekolah_id).toBe(fixture.sekolahAId);
  });

  it('serializes overlapping migrations for the same applicant into one student', async () => {
    const fixture = await createFixture();
    const pendaftar = await createApplicant(fixture, 'Pendaftar Bersamaan');
    const barrier = createBarrier(2);
    const serviceA = createService(
      withReadBarrier(clientA, barrier) as unknown as Pick<
        PrismaClient,
        '$transaction'
      >,
    );
    const serviceB = createService(
      withReadBarrier(clientB, barrier) as unknown as Pick<
        PrismaClient,
        '$transaction'
      >,
    );

    const firstRequest = serviceA.migrate(fixture.sekolahAUuid, pendaftar.id);
    const secondRequest = serviceB.migrate(fixture.sekolahAUuid, pendaftar.id);
    await barrier.released;
    const [first, second] = await Promise.all([firstRequest, secondRequest]);

    expect(first.data.id).toBe(second.data.id);
    expect(
      await schemaClient.siswa.count({
        where: { sekolah_id: fixture.sekolahAId },
      }),
    ).toBe(1);
    expect(
      await schemaClient.parent.count({
        where: { sekolah_id: fixture.sekolahAId },
      }),
    ).toBe(1);
  });

  it('shares exactly one dummy parent for concurrent applicants', async () => {
    const fixture = await createFixture();
    const firstApplicant = await createApplicant(fixture, 'Pendaftar Pertama');
    const secondApplicant = await createApplicant(fixture, 'Pendaftar Kedua');
    const barrier = createBarrier(2);
    const serviceA = createService(
      withReadBarrier(clientA, barrier) as unknown as Pick<
        PrismaClient,
        '$transaction'
      >,
    );
    const serviceB = createService(
      withReadBarrier(clientB, barrier) as unknown as Pick<
        PrismaClient,
        '$transaction'
      >,
    );

    const firstRequest = serviceA.migrate(
      fixture.sekolahAUuid,
      firstApplicant.id,
    );
    const secondRequest = serviceB.migrate(
      fixture.sekolahAUuid,
      secondApplicant.id,
    );
    await barrier.released;
    const [first, second] = await Promise.all([firstRequest, secondRequest]);

    expect(first.data.id).not.toBe(second.data.id);
    expect(
      await schemaClient.siswa.count({
        where: { sekolah_id: fixture.sekolahAId },
      }),
    ).toBe(2);
    expect(
      await schemaClient.parent.count({
        where: { sekolah_id: fixture.sekolahAId },
      }),
    ).toBe(1);

    const persisted = await schemaClient.pendaftarPpdb.findMany({
      where: { id: { in: [firstApplicant.id, secondApplicant.id] } },
      include: { siswa: { include: { parent: true } } },
    });
    expect(persisted.every((item) => item.siswa_id !== null)).toBe(true);
    expect(new Set(persisted.map((item) => item.siswa?.parent_id)).size).toBe(
      1,
    );
  });

  it('rolls back the parent, student, and link when linking fails', async () => {
    const fixture = await createFixture();
    const pendaftar = await createApplicant(fixture, 'Pendaftar Rollback');
    const service = createService(
      withLinkFailure(clientA) as unknown as Pick<PrismaClient, '$transaction'>,
    );

    await expect(
      service.migrate(fixture.sekolahAUuid, pendaftar.id),
    ).rejects.toMatchObject({
      status: 500,
    });

    expect(
      await schemaClient.siswa.count({
        where: { sekolah_id: fixture.sekolahAId },
      }),
    ).toBe(0);
    expect(
      await schemaClient.parent.count({
        where: { sekolah_id: fixture.sekolahAId },
      }),
    ).toBe(0);
    const persisted = await schemaClient.pendaftarPpdb.findUniqueOrThrow({
      where: { id: pendaftar.id },
    });
    expect(persisted.siswa_id).toBeNull();
  });

  it('rejects a foreign school UUID without migration writes', async () => {
    const fixture = await createFixture();
    const pendaftar = await createApplicant(fixture, 'Pendaftar Tenant');
    const service = createService(clientB);

    await expect(
      service.migrate(fixture.sekolahBUuid, pendaftar.id),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(
      await schemaClient.siswa.count({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      }),
    ).toBe(0);
    expect(
      await schemaClient.parent.count({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      }),
    ).toBe(0);
  });

  it('enforces graduation only for new migrations', async () => {
    const fixture = await createFixture();
    const pending = await createApplicant(
      fixture,
      'Pendaftar Belum Lulus',
      'pending',
    );
    const service = createService(clientA);

    await expect(
      service.migrate(fixture.sekolahAUuid, pending.id),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(
      await schemaClient.siswa.count({
        where: { sekolah_id: fixture.sekolahAId },
      }),
    ).toBe(0);

    const passed = await createApplicant(fixture, 'Pendaftar Lulus');
    const migrated = await service.migrate(fixture.sekolahAUuid, passed.id);
    await schemaClient.pendaftarPpdb.update({
      where: { id: passed.id },
      data: { status_lulus: 'pending' },
    });
    const repeated = await service.migrate(fixture.sekolahAUuid, passed.id);

    expect(repeated.data.id).toBe(migrated.data.id);
  });
});
