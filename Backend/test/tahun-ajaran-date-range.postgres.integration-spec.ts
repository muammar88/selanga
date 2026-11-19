import { BadRequestException } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { PrismaService } from '../src/prisma/prisma.service';
import { TahunAjaranService } from '../src/sekolah/tahun_ajaran/tahun-ajaran.service';

const integrationDatabaseUrl = process.env.DATABASE_URL_INTEGRATION;
const DATE_RANGE_MESSAGE =
  'Tanggal selesai tahun ajaran tidak boleh lebih awal dari tanggal mulai.';
const CONSTRAINT_NAME = 'TahunAjaran_date_range_check';
const MIGRATION_PATH = resolve(
  __dirname,
  '../prisma/migrations/20261119200000_add_tahun_ajaran_date_range_check/migration.sql',
);
const date = (value: string) => new Date(`${value}T00:00:00.000Z`);

const assertIsolatedTestDatabase = (databaseUrl: string) => {
  let parsed: URL;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    throw new Error('DATABASE_URL_INTEGRATION must be a valid PostgreSQL URL.');
  }

  if (!['postgres:', 'postgresql:'].includes(parsed.protocol)) {
    throw new Error('DATABASE_URL_INTEGRATION must point to PostgreSQL.');
  }

  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  if (!/(test|integration|issue[-_]?016)/i.test(databaseName)) {
    throw new Error(
      'DATABASE_URL_INTEGRATION must name an isolated test/integration database.',
    );
  }
};

type Fixture = {
  siteIds: number[];
  sekolahIds: number[];
  sekolahAId: number;
  sekolahBId: number;
  tahunAjaranIds: number[];
};

class RollBackMigrationFixture extends Error {}

describe('Tahun ajaran date-range PostgreSQL integration', () => {
  let schemaClient: PrismaClient;
  let clientA: PrismaClient;
  let clientB: PrismaClient;
  let serviceA: TahunAjaranService;
  let serviceB: TahunAjaranService;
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
      const constraints = await schemaClient.$queryRaw<
        Array<{ conname: string }>
      >(Prisma.sql`
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = '"TahunAjaran"'::regclass
          AND conname = ${CONSTRAINT_NAME}
      `);
      if (constraints.length !== 1) {
        throw new Error('constraint missing');
      }
    } catch {
      throw new Error(
        'DATABASE_URL_INTEGRATION must point to an isolated migrated PostgreSQL database.',
      );
    }

    serviceA = new TahunAjaranService(clientA as unknown as PrismaService);
    serviceB = new TahunAjaranService(clientB as unknown as PrismaService);
  });

  afterEach(async () => {
    for (const fixture of fixtures.reverse()) {
      await schemaClient.tahunAjaran.deleteMany({
        where: { id: { in: fixture.tahunAjaranIds } },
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
      data: { name: `Issue 016 A ${suffix}`, type: 'sekolah' },
    });
    const siteB = await schemaClient.site.create({
      data: { name: `Issue 016 B ${suffix}`, type: 'sekolah' },
    });
    const sekolahA = await schemaClient.sekolah.create({
      data: {
        site_id: siteA.id,
        name: `Sekolah A ${suffix}`,
        username: `issue016-a-${suffix}`,
        password: 'test-only',
      },
    });
    const sekolahB = await schemaClient.sekolah.create({
      data: {
        site_id: siteB.id,
        name: `Sekolah B ${suffix}`,
        username: `issue016-b-${suffix}`,
        password: 'test-only',
      },
    });

    const fixture: Fixture = {
      siteIds: [siteA.id, siteB.id],
      sekolahIds: [sekolahA.id, sekolahB.id],
      sekolahAId: sekolahA.id,
      sekolahBId: sekolahB.id,
      tahunAjaranIds: [],
    };
    fixtures.push(fixture);
    return fixture;
  }

  const createValidYear = async (fixture: Fixture) => {
    const created = await serviceA.create(fixture.sekolahAId, {
      name: '2026/2027',
      start_date: '2026-07-01',
      end_date: '2027-06-30',
    });
    fixture.tahunAjaranIds.push(created.id);
    return created;
  };

  it('rejects partial updates that reverse a stored range without changing the row', async () => {
    const fixture = await createFixture();
    const created = await createValidYear(fixture);
    const rec = await serviceA.findOne(created.id, fixture.sekolahAId);

    await expect(
      serviceA.update(rec, {
        name: 'Nama Tidak Boleh Tersimpan',
        end_date: '2026-06-30',
      }),
    ).rejects.toMatchObject({
      status: 400,
      response: { message: DATE_RANGE_MESSAGE },
    });

    const unchanged = await schemaClient.tahunAjaran.findUniqueOrThrow({
      where: { id: created.id },
    });
    expect(unchanged).toMatchObject({
      name: '2026/2027',
      start_date: date('2026-07-01'),
      end_date: date('2027-06-30'),
    });

    await expect(
      serviceA.update(rec, { start_date: '2027-07-01' }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await serviceA.update(rec, {
      start_date: '2026-08-01',
      end_date: '2027-06-30',
    });
    await expect(
      serviceA.update(rec, {
        start_date: '2027-01-01',
        end_date: '2027-01-01',
      }),
    ).resolves.toMatchObject({
      start_date: '2027-01-01',
      end_date: '2027-01-01',
    });
  });

  it('rejects direct reversed inserts and updates with the database constraint', async () => {
    const fixture = await createFixture();

    const insertError = await schemaClient.tahunAjaran
      .create({
        data: {
          sekolah_id: fixture.sekolahAId,
          name: 'Direct reversed',
          start_date: date('2026-07-01'),
          end_date: date('2026-06-30'),
        },
      })
      .catch((error: unknown) => error);
    expect(insertError).toBeInstanceOf(Prisma.PrismaClientUnknownRequestError);
    expect((insertError as Error).message).toContain(CONSTRAINT_NAME);

    const created = await createValidYear(fixture);
    const updateError = await schemaClient.tahunAjaran
      .update({
        where: { id: created.id },
        data: { end_date: date('2026-06-30') },
      })
      .catch((error: unknown) => error);
    expect(updateError).toBeInstanceOf(Prisma.PrismaClientUnknownRequestError);
    expect((updateError as Error).message).toContain(CONSTRAINT_NAME);
  });

  it('keeps the final row valid when two stale partial updates race', async () => {
    const fixture = await createFixture();
    const created = await createValidYear(fixture);
    const [recA, recB] = await Promise.all([
      serviceA.findOne(created.id, fixture.sekolahAId),
      serviceB.findOne(created.id, fixture.sekolahAId),
    ]);

    const outcomes = await Promise.allSettled([
      serviceA.update(recA, { start_date: '2027-01-01' }),
      serviceB.update(recB, { end_date: '2026-12-31' }),
    ]);

    expect(
      outcomes.filter((outcome) => outcome.status === 'fulfilled'),
    ).toHaveLength(1);
    const rejected = outcomes.find((outcome) => outcome.status === 'rejected');
    expect(rejected?.status).toBe('rejected');
    if (rejected?.status === 'rejected') {
      expect(rejected.reason).toBeInstanceOf(BadRequestException);
      expect(rejected.reason).toMatchObject({
        response: { message: DATE_RANGE_MESSAGE },
      });
    }

    const finalRecord = await schemaClient.tahunAjaran.findUniqueOrThrow({
      where: { id: created.id },
    });
    expect(finalRecord.end_date.getTime()).toBeGreaterThanOrEqual(
      finalRecord.start_date.getTime(),
    );
  });

  it('rejects a name-only update for legacy invalid data before accepting a date fix', async () => {
    const fixture = await createFixture();
    await schemaClient.$executeRawUnsafe(
      `ALTER TABLE "TahunAjaran" DROP CONSTRAINT "${CONSTRAINT_NAME}"`,
    );

    try {
      const legacy = await schemaClient.tahunAjaran.create({
        data: {
          sekolah_id: fixture.sekolahAId,
          name: 'Legacy Reversed',
          start_date: date('2027-01-01'),
          end_date: date('2026-12-31'),
        },
      });
      fixture.tahunAjaranIds.push(legacy.id);
      const rec = await serviceA.findOne(legacy.id, fixture.sekolahAId);

      await expect(
        serviceA.update(rec, { name: 'Nama Baru' }),
      ).rejects.toMatchObject({
        status: 400,
        response: { message: DATE_RANGE_MESSAGE },
      });

      await expect(
        serviceA.update(rec, {
          start_date: '2026-07-01',
          end_date: '2027-06-30',
        }),
      ).resolves.toMatchObject({
        start_date: '2026-07-01',
        end_date: '2027-06-30',
      });
    } finally {
      await schemaClient.tahunAjaran.deleteMany({
        where: { id: { in: fixture.tahunAjaranIds } },
      });
      await schemaClient.$executeRawUnsafe(
        `ALTER TABLE "TahunAjaran" ADD CONSTRAINT "${CONSTRAINT_NAME}" CHECK ("end_date" >= "start_date") NOT VALID`,
      );
    }
  });

  it('applies the NOT VALID migration over a legacy reversed row without changing it', async () => {
    const fixture = await createFixture();
    const migrationSql = readFileSync(MIGRATION_PATH, 'utf8').replace(
      /^--.*$/gm,
      '',
    );
    let verification:
      | {
          legacy: {
            id: number;
            sekolah_id: number;
            start_date: Date;
            end_date: Date;
          };
          convalidated: boolean;
          auditIds: number[];
        }
      | undefined;

    await expect(
      schemaClient.$transaction(async (tx) => {
        await tx.$executeRawUnsafe(
          `ALTER TABLE "TahunAjaran" DROP CONSTRAINT "${CONSTRAINT_NAME}"`,
        );
        const legacy = await tx.tahunAjaran.create({
          data: {
            sekolah_id: fixture.sekolahAId,
            name: 'Legacy Before Migration',
            start_date: date('2027-01-01'),
            end_date: date('2026-12-31'),
          },
        });
        await tx.$executeRawUnsafe(migrationSql);

        const [constraint] = await tx.$queryRaw<
          Array<{ convalidated: boolean }>
        >(Prisma.sql`
          SELECT convalidated
          FROM pg_constraint
          WHERE conrelid = '"TahunAjaran"'::regclass
            AND conname = ${CONSTRAINT_NAME}
        `);
        const audit = await tx.$queryRaw<Array<{ id: number }>>(
          Prisma.sql`
            SELECT id
            FROM "TahunAjaran"
            WHERE end_date < start_date
          `,
        );
        const unchanged = await tx.tahunAjaran.findUniqueOrThrow({
          where: { id: legacy.id },
          select: {
            id: true,
            sekolah_id: true,
            start_date: true,
            end_date: true,
          },
        });
        verification = {
          legacy: unchanged,
          convalidated: constraint.convalidated,
          auditIds: audit.map((item) => item.id),
        };
        throw new RollBackMigrationFixture();
      }),
    ).rejects.toBeInstanceOf(RollBackMigrationFixture);

    expect(verification).toBeDefined();
    expect(verification?.convalidated).toBe(false);
    expect(verification?.auditIds).toContain(verification?.legacy.id);
    expect(verification?.legacy).toMatchObject({
      sekolah_id: fixture.sekolahAId,
      start_date: date('2027-01-01'),
      end_date: date('2026-12-31'),
    });
    expect(
      await schemaClient.tahunAjaran.count({
        where: {
          sekolah_id: fixture.sekolahAId,
          start_date: date('2027-01-01'),
          end_date: date('2026-12-31'),
        },
      }),
    ).toBe(0);
  });
});
