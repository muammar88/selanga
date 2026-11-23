import {
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PrismaClient, StatusPresensiSiswa } from '@prisma/client';
import { MobileStudentAttendanceService } from '../src/mobile/absensi/mobile-student-attendance.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { TahunAjaranService } from '../src/sekolah/tahun_ajaran/tahun-ajaran.service';

const integrationDatabaseUrl = process.env.DATABASE_URL_INTEGRATION;
const ACTIVE_INDEX = 'TahunAjaran_one_active_per_school';
const ATTENDANCE_PAUSE_KEY = 38038;
const date = (value: string) => new Date(`${value}T00:00:00.000Z`);
const delay = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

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
  if (!/(test|integration|issue[-_]?038)/i.test(databaseName)) {
    throw new Error(
      'DATABASE_URL_INTEGRATION must name an isolated test/integration database.',
    );
  }
};

type Fixture = {
  siteIds: number[];
  sekolahIds: number[];
  tahunAjaranIds: number[];
  sekolahAId: number;
  sekolahBId: number;
  sekolahAUuid: string;
};

describe('Tahun ajaran active/default PostgreSQL integration', () => {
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

    const [column, indexes] = await Promise.all([
      schemaClient.$queryRaw<Array<{ is_nullable: string }>>(
        Prisma.sql`
          SELECT is_nullable
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'TahunAjaran'
            AND column_name = 'active'
        `,
      ),
      schemaClient.$queryRaw<Array<{ indexdef: string }>>(
        Prisma.sql`
          SELECT indexdef
          FROM pg_indexes
          WHERE schemaname = 'public'
            AND tablename = 'TahunAjaran'
            AND indexname = ${ACTIVE_INDEX}
        `,
      ),
    ]);
    if (column.length !== 1 || column[0].is_nullable !== 'NO') {
      throw new Error('active column is missing or nullable');
    }
    if (
      indexes.length !== 1 ||
      !indexes[0].indexdef.includes('WHERE (active = true)')
    ) {
      throw new Error('active partial unique index is missing');
    }

    serviceA = new TahunAjaranService(clientA as unknown as PrismaService);
    serviceB = new TahunAjaranService(clientB as unknown as PrismaService);
  });

  afterEach(async () => {
    for (const fixture of fixtures.reverse()) {
      await schemaClient.presensiSiswa.deleteMany({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      });
      await schemaClient.subjectSchedule.deleteMany({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      });
      await schemaClient.siswa.deleteMany({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      });
      await schemaClient.parent.deleteMany({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      });
      await schemaClient.tahunAjaran.deleteMany({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      });
      await schemaClient.subject.deleteMany({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      });
      await schemaClient.room.deleteMany({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      });
      await schemaClient.kelas.deleteMany({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      });
      await schemaClient.stream.deleteMany({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      });
      await schemaClient.pegawai.deleteMany({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      });
      await schemaClient.jabatanSekolah.deleteMany({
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
      data: { name: `Issue 038 A ${suffix}`, type: 'sekolah' },
    });
    const siteB = await schemaClient.site.create({
      data: { name: `Issue 038 B ${suffix}`, type: 'sekolah' },
    });
    const sekolahA = await schemaClient.sekolah.create({
      data: {
        site_id: siteA.id,
        name: `Sekolah A ${suffix}`,
        username: `issue038-a-${suffix}`,
        password: 'test-only',
      },
    });
    const sekolahB = await schemaClient.sekolah.create({
      data: {
        site_id: siteB.id,
        name: `Sekolah B ${suffix}`,
        username: `issue038-b-${suffix}`,
        password: 'test-only',
      },
    });

    const fixture: Fixture = {
      siteIds: [siteA.id, siteB.id],
      sekolahIds: [sekolahA.id, sekolahB.id],
      tahunAjaranIds: [],
      sekolahAId: sekolahA.id,
      sekolahBId: sekolahB.id,
      sekolahAUuid: sekolahA.uuid,
    };
    fixtures.push(fixture);
    return fixture;
  }

  async function createYear(
    fixture: Fixture,
    sekolahId: number,
    name: string,
    active?: boolean,
  ) {
    const year = await serviceA.create(sekolahId, {
      name,
      start_date: '2099-07-01',
      end_date: '2100-06-30',
      ...(active === undefined ? {} : { active }),
    });
    fixture.tahunAjaranIds.push(year.id);
    return year;
  }

  async function activeYears(sekolahId: number) {
    return schemaClient.tahunAjaran.findMany({
      where: { sekolah_id: sekolahId, active: true },
      orderBy: { id: 'asc' },
    });
  }

  it('enforces one active row through the partial index while allowing many inactive rows', async () => {
    const fixture = await createFixture();
    const active = await schemaClient.tahunAjaran.create({
      data: {
        sekolah_id: fixture.sekolahAId,
        name: 'Active',
        start_date: date('2099-07-01'),
        end_date: date('2100-06-30'),
        active: true,
      },
    });
    fixture.tahunAjaranIds.push(active.id);

    const duplicateError = await schemaClient.tahunAjaran
      .create({
        data: {
          sekolah_id: fixture.sekolahAId,
          name: 'Second active',
          start_date: date('2100-07-01'),
          end_date: date('2101-06-30'),
          active: true,
        },
      })
      .catch((error: unknown) => error);
    expect(duplicateError).toBeInstanceOf(Prisma.PrismaClientKnownRequestError);
    expect((duplicateError as Prisma.PrismaClientKnownRequestError).code).toBe(
      'P2002',
    );

    const inactive = await schemaClient.tahunAjaran.createMany({
      data: [
        {
          sekolah_id: fixture.sekolahAId,
          name: 'Inactive 1',
          start_date: date('2101-07-01'),
          end_date: date('2102-06-30'),
          active: false,
        },
        {
          sekolah_id: fixture.sekolahAId,
          name: 'Inactive 2',
          start_date: date('2102-07-01'),
          end_date: date('2103-06-30'),
          active: false,
        },
      ],
    });
    expect(inactive.count).toBe(2);
    expect(await activeYears(fixture.sekolahAId)).toHaveLength(1);
  });

  it('applies create/update/default semantics and isolates other schools', async () => {
    const fixture = await createFixture();
    const a1 = await createYear(fixture, fixture.sekolahAId, 'A1');
    const b1 = await createYear(fixture, fixture.sekolahBId, 'B1');
    const a2 = await createYear(fixture, fixture.sekolahAId, 'A2', false);

    expect(a1.active).toBe(true);
    expect(a2.active).toBe(false);
    expect(
      (await activeYears(fixture.sekolahAId)).map((row) => row.id),
    ).toEqual([a1.id]);

    const a2Record = await serviceA.findOne(a2.id, fixture.sekolahAId);
    await serviceA.update(a2Record, { active: true }, fixture.sekolahAId);
    expect(
      (await activeYears(fixture.sekolahAId)).map((row) => row.id),
    ).toEqual([a2.id]);
    expect(
      (await activeYears(fixture.sekolahBId)).map((row) => row.id),
    ).toEqual([b1.id]);

    await serviceA.update(a2Record, { name: 'A2 renamed' }, fixture.sekolahAId);
    expect(
      await schemaClient.tahunAjaran.findUniqueOrThrow({
        where: { id: a2.id },
      }),
    ).toMatchObject({ name: 'A2 renamed', active: true });

    await serviceA.update(a2Record, { active: false }, fixture.sekolahAId);
    expect(await activeYears(fixture.sekolahAId)).toHaveLength(0);
    await serviceA.update(a2Record, { active: false }, fixture.sekolahAId);
    expect(await activeYears(fixture.sekolahAId)).toHaveLength(0);
  });

  it('serializes concurrent active creates on the same school', async () => {
    const fixture = await createFixture();

    const results = await Promise.all([
      serviceA.create(fixture.sekolahAId, {
        name: 'Concurrent A',
        start_date: '2099-07-01',
        end_date: '2100-06-30',
        active: true,
      }),
      serviceB.create(fixture.sekolahAId, {
        name: 'Concurrent B',
        start_date: '2100-07-01',
        end_date: '2101-06-30',
        active: true,
      }),
    ]);
    fixture.tahunAjaranIds.push(...results.map((year) => year.id));

    expect(results).toHaveLength(2);
    expect(await activeYears(fixture.sekolahAId)).toHaveLength(1);
  });

  it('serializes concurrent activations and permits one active year per school', async () => {
    const fixture = await createFixture();
    const a1 = await createYear(fixture, fixture.sekolahAId, 'A1');
    const a2 = await createYear(fixture, fixture.sekolahAId, 'A2', false);
    const a3 = await createYear(fixture, fixture.sekolahAId, 'A3', false);

    const [recA2, recA3] = await Promise.all([
      serviceA.findOne(a2.id, fixture.sekolahAId),
      serviceB.findOne(a3.id, fixture.sekolahAId),
    ]);
    await Promise.all([
      serviceA.update(recA2, { active: true }, fixture.sekolahAId),
      serviceB.update(recA3, { active: true }, fixture.sekolahAId),
    ]);

    const active = await activeYears(fixture.sekolahAId);
    expect(active).toHaveLength(1);
    expect([a2.id, a3.id]).toContain(active[0].id);
    expect(active[0].id).not.toBe(a1.id);
  });

  it('allows concurrent activation on different schools', async () => {
    const fixture = await createFixture();
    const a1 = await createYear(fixture, fixture.sekolahAId, 'A1');
    const b1 = await createYear(fixture, fixture.sekolahBId, 'B1');
    const a2 = await createYear(fixture, fixture.sekolahAId, 'A2', false);
    const b2 = await createYear(fixture, fixture.sekolahBId, 'B2', false);
    const [recA, recB] = await Promise.all([
      serviceA.findOne(a2.id, fixture.sekolahAId),
      serviceB.findOne(b2.id, fixture.sekolahBId),
    ]);

    await Promise.all([
      serviceA.update(recA, { active: true }, fixture.sekolahAId),
      serviceB.update(recB, { active: true }, fixture.sekolahBId),
    ]);

    expect(
      (await activeYears(fixture.sekolahAId)).map((row) => row.id),
    ).toEqual([a2.id]);
    expect(
      (await activeYears(fixture.sekolahBId)).map((row) => row.id),
    ).toEqual([b2.id]);
    expect([a1.id, b1.id]).not.toEqual([a2.id, b2.id]);
  });

  it('returns active aliases/counts from options regardless of the current date', async () => {
    const fixture = await createFixture();
    const active = await createYear(fixture, fixture.sekolahAId, 'Far future');
    const inactive = await createYear(
      fixture,
      fixture.sekolahAId,
      'Inactive',
      false,
    );

    const options = await serviceA.findAllOption(fixture.sekolahAUuid);
    expect(options.data.current_count).toBe(1);
    expect(
      options.data.list.find((item) => item.id === active.id),
    ).toMatchObject({ active: true, is_current: true });
    expect(
      options.data.list.find((item) => item.id === inactive.id),
    ).toMatchObject({ active: false, is_current: false });
  });

  it('rejects a target outside the authenticated school and rolls back a failed create', async () => {
    const fixture = await createFixture();
    const active = await createYear(fixture, fixture.sekolahAId, 'A1');
    const foreign = await schemaClient.tahunAjaran.findFirstOrThrow({
      where: { sekolah_id: fixture.sekolahAId },
    });
    const foreignRecord = await serviceA.findOne(
      foreign.id,
      fixture.sekolahAId,
    );

    await expect(
      serviceA.update(foreignRecord, { active: false }, fixture.sekolahBId),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(
      (await activeYears(fixture.sekolahAId)).map((row) => row.id),
    ).toEqual([active.id]);

    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const trigger = `issue038_fail_${suffix.replaceAll('-', '_')}`;
    await schemaClient.$executeRawUnsafe(`
      CREATE FUNCTION "${trigger}"() RETURNS trigger AS $$
      BEGIN
        RAISE EXCEPTION 'issue038 forced insert failure';
      END;
      $$ LANGUAGE plpgsql
    `);
    await schemaClient.$executeRawUnsafe(`
      CREATE TRIGGER "${trigger}"
      BEFORE INSERT ON "TahunAjaran"
      FOR EACH ROW EXECUTE FUNCTION "${trigger}"()
    `);

    try {
      await expect(
        serviceA.create(fixture.sekolahAId, {
          name: 'Must roll back',
          start_date: '2100-07-01',
          end_date: '2101-06-30',
          active: true,
        }),
      ).rejects.toBeInstanceOf(InternalServerErrorException);
    } finally {
      await schemaClient.$executeRawUnsafe(
        `DROP TRIGGER IF EXISTS "${trigger}" ON "TahunAjaran"`,
      );
      await schemaClient.$executeRawUnsafe(
        `DROP FUNCTION IF EXISTS "${trigger}"()`,
      );
    }

    expect(
      (await activeYears(fixture.sekolahAId)).map((row) => row.id),
    ).toEqual([active.id]);
    expect(
      await schemaClient.tahunAjaran.count({
        where: {
          sekolah_id: fixture.sekolahAId,
          name: 'Must roll back',
        },
      }),
    ).toBe(0);
  });

  it('completes a date update while attendance inserts under the same schedule lock', async () => {
    const fixture = await createFixture();
    const year = await serviceA.create(fixture.sekolahAId, {
      name: 'Concurrent attendance year',
      start_date: '2026-07-01',
      end_date: '2027-06-30',
    });
    fixture.tahunAjaranIds.push(year.id);
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const jabatan = await schemaClient.jabatanSekolah.create({
      data: { sekolah_id: fixture.sekolahAId, name: 'Guru' },
    });
    const pegawai = await schemaClient.pegawai.create({
      data: {
        sekolah_id: fixture.sekolahAId,
        jabatan_id: jabatan.id,
        name: 'Guru Concurrency',
        username: `issue038-teacher-${suffix}`,
        password: 'test-only',
        gender: 'perempuan',
        status_pegawai: 'honorer',
        status_aktif: 'aktif',
      },
    });
    const stream = await schemaClient.stream.create({
      data: { sekolah_id: fixture.sekolahAId, name: 'IPA' },
    });
    const kelas = await schemaClient.kelas.create({
      data: {
        sekolah_id: fixture.sekolahAId,
        stream_id: stream.id,
        name: 'XI IPA 1',
        level: 11,
      },
    });
    const subject = await schemaClient.subject.create({
      data: { sekolah_id: fixture.sekolahAId, name: 'Matematika' },
    });
    const room = await schemaClient.room.create({
      data: { sekolah_id: fixture.sekolahAId, name: 'Ruang 4' },
    });
    const schedule = await schemaClient.subjectSchedule.create({
      data: {
        sekolah_id: fixture.sekolahAId,
        tahun_ajaran_id: year.id,
        subject_id: subject.id,
        pegawai_id: pegawai.id,
        kelas_id: kelas.id,
        room_id: room.id,
        day: 'sabtu',
        start_time: '08:00',
        end_time: '09:30',
      },
    });
    const parent = await schemaClient.parent.create({
      data: {
        sekolah_id: fixture.sekolahAId,
        name: 'Orang Tua Concurrency',
        gender: 'perempuan',
      },
    });
    const siswa = await schemaClient.siswa.create({
      data: {
        sekolah_id: fixture.sekolahAId,
        parent_id: parent.id,
        kelas_id: kelas.id,
        name: 'Siswa Concurrency',
        nis: `issue038-${suffix}`,
        gender: 'perempuan',
        level: 11,
        status: 'aktif',
        tahun_ajaran_id: year.id,
      },
    });
    const attendanceService = new MobileStudentAttendanceService(
      clientA as unknown as PrismaService,
    );
    const identity = {
      pegawai_id: pegawai.id,
      sekolah_id: fixture.sekolahAId,
      sekolah_uuid: fixture.sekolahAUuid,
    };
    const trigger = `issue038_pause_${suffix.replaceAll('-', '_')}`;

    await schemaClient.$executeRawUnsafe(`
      CREATE FUNCTION "${trigger}"() RETURNS trigger AS $$
      BEGIN
        PERFORM pg_advisory_xact_lock(${ATTENDANCE_PAUSE_KEY});
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);
    await schemaClient.$executeRawUnsafe(`
      CREATE TRIGGER "${trigger}"
      BEFORE INSERT ON "PresensiSiswa"
      FOR EACH ROW EXECUTE FUNCTION "${trigger}"()
    `);
    let signalLockReady!: () => void;
    const lockReady = new Promise<void>((resolve) => {
      signalLockReady = resolve;
    });
    let releaseLock!: () => void;
    const releaseLockRequested = new Promise<void>((resolve) => {
      releaseLock = resolve;
    });
    const lockHolder = schemaClient.$transaction(async (tx) => {
      await tx.$executeRaw(
        Prisma.sql`SELECT pg_advisory_xact_lock(${ATTENDANCE_PAUSE_KEY})`,
      );
      signalLockReady();
      await releaseLockRequested;
    });
    await lockReady;

    let attendanceSettled = false;
    let updateSettled = false;
    let attendancePromise: Promise<unknown> | undefined;
    let updatePromise: Promise<unknown> | undefined;
    try {
      attendancePromise = attendanceService
        .saveRoster(
          identity,
          {
            subject_schedule_id: schedule.id,
            date: '2026-11-21',
            entries: [
              {
                siswa_id: siswa.id,
                status: StatusPresensiSiswa.HADIR,
              },
            ],
          },
          new Date('2026-11-21T01:05:00.000Z'),
        )
        .finally(() => {
          attendanceSettled = true;
        });
      await delay(300);

      const yearRecord = await serviceA.findOne(year.id, fixture.sekolahAId);
      updatePromise = serviceB
        .update(yearRecord, { end_date: '2027-07-31' }, fixture.sekolahAId)
        .finally(() => {
          updateSettled = true;
        });
      await delay(300);

      expect(attendanceSettled).toBe(false);
      expect(updateSettled).toBe(false);
      releaseLock();

      const [attendanceResult, updateResult] = await Promise.allSettled([
        attendancePromise,
        updatePromise,
      ]);
      expect(attendanceResult.status).toBe('fulfilled');
      expect(updateResult.status).toBe('fulfilled');
    } finally {
      releaseLock();
      await lockHolder;
      await Promise.allSettled(
        [attendancePromise, updatePromise].filter(
          (promise): promise is Promise<unknown> => Boolean(promise),
        ),
      );
      await schemaClient.$executeRawUnsafe(
        `DROP TRIGGER IF EXISTS "${trigger}" ON "PresensiSiswa"`,
      );
      await schemaClient.$executeRawUnsafe(
        `DROP FUNCTION IF EXISTS "${trigger}"()`,
      );
    }

    expect(
      await schemaClient.presensiSiswa.count({
        where: {
          sekolah_id: fixture.sekolahAId,
          subject_schedule_id: schedule.id,
          siswa_id: siswa.id,
        },
      }),
    ).toBe(1);
    expect(
      await schemaClient.tahunAjaran.findUniqueOrThrow({
        where: { id: year.id },
      }),
    ).toMatchObject({ end_date: date('2027-07-31') });
  });
});
