import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { PrismaService } from '../src/prisma/prisma.service';
import { LaporanPresensiService } from '../src/sekolah/laporan_presensi/laporan_presensi.service';
import { PresensiPegawaiService } from '../src/sekolah/presensi_pegawai/presensi_pegawai.service';
import { PresensiService } from '../src/sekolah/presensi/presensi.service';

const integrationDatabaseUrl = process.env.DATABASE_URL_INTEGRATION;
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
  if (!/(test|integration|issue[-_]?015)/i.test(databaseName)) {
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
  jabatanIds: number[];
  pegawaiIds: number[];
  employees: number[];
  workDayIds: number[];
};

describe('Presensi work-hour PostgreSQL integration', () => {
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
        Prisma.sql`SELECT "attendance_evaluation" FROM "Presensi" LIMIT 1`,
      );
    } catch {
      throw new Error(
        'DATABASE_URL_INTEGRATION must point to a migrated isolated PostgreSQL database.',
      );
    }
  });

  afterEach(async () => {
    for (const fixture of fixtures.reverse()) {
      await schemaClient.presensi.deleteMany({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      });
      await schemaClient.workTime.deleteMany({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      });
      await schemaClient.workDay.deleteMany({
        where: { id: { in: fixture.workDayIds } },
      });
      await schemaClient.oneTimeHolliday.deleteMany({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      });
      await schemaClient.annualHolliday.deleteMany({
        where: { sekolah_id: { in: fixture.sekolahIds } },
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
    const siteA = await schemaClient.site.create({
      data: { name: `Issue 015 A ${suffix}`, type: 'sekolah' },
    });
    const siteB = await schemaClient.site.create({
      data: { name: `Issue 015 B ${suffix}`, type: 'sekolah' },
    });
    const sekolahA = await schemaClient.sekolah.create({
      data: {
        site_id: siteA.id,
        name: `Sekolah A ${suffix}`,
        username: `issue015-a-${suffix}`,
        password: 'test-only',
        timezone: 'Asia/Jakarta',
      },
    });
    const sekolahB = await schemaClient.sekolah.create({
      data: {
        site_id: siteB.id,
        name: `Sekolah B ${suffix}`,
        username: `issue015-b-${suffix}`,
        password: 'test-only',
        timezone: 'Asia/Makassar',
      },
    });
    const jabatanA = await schemaClient.jabatanSekolah.create({
      data: { sekolah_id: sekolahA.id, name: 'Guru' },
    });
    const jabatanB = await schemaClient.jabatanSekolah.create({
      data: { sekolah_id: sekolahB.id, name: 'Guru' },
    });

    const dayNames = [
      'Minggu',
      'Senin',
      'Selasa',
      'Rabu',
      'Kamis',
      "Jum'at",
      'Sabtu',
    ];
    const workDays = await Promise.all(
      dayNames.map((name) => schemaClient.workDay.create({ data: { name } })),
    );

    const employees: number[] = [];
    for (let index = 0; index < 8; index++) {
      const pegawai = await schemaClient.pegawai.create({
        data: {
          sekolah_id: sekolahA.id,
          name: `Pegawai ${index + 1}`,
          jabatan_id: jabatanA.id,
          gender: index % 2 === 0 ? 'laki_laki' : 'perempuan',
          status_pegawai: 'pns',
          status_aktif: 'aktif',
          username: `issue015-pegawai-${index}-${suffix}`,
          password: 'test-only',
        },
      });
      employees.push(pegawai.id);
    }
    const foreignEmployee = await schemaClient.pegawai.create({
      data: {
        sekolah_id: sekolahB.id,
        name: 'Pegawai Sekolah B',
        jabatan_id: jabatanB.id,
        gender: 'laki_laki',
        status_pegawai: 'pns',
        status_aktif: 'aktif',
        username: `issue015-foreign-${suffix}`,
        password: 'test-only',
      },
    });

    const fixture: Fixture = {
      siteIds: [siteA.id, siteB.id],
      sekolahIds: [sekolahA.id, sekolahB.id],
      sekolahAId: sekolahA.id,
      sekolahBId: sekolahB.id,
      jabatanIds: [jabatanA.id, jabatanB.id],
      pegawaiIds: [...employees, foreignEmployee.id],
      employees,
      workDayIds: workDays.map((day) => day.id),
    };
    fixtures.push(fixture);
    return fixture;
  }

  const createPresensiService = (client: PrismaClient) =>
    new PresensiService(client as unknown as PrismaService);

  const attendance = (
    pegawaiId: number,
    datePresensi: string,
    checkIn = '08:20',
  ) => ({
    pegawai_id: pegawaiId,
    date_presensi: datePresensi,
    check_in_time: checkIn,
    check_out_time: '16:00',
  });

  it('persists immutable snapshots and keeps historic results after schedule changes', async () => {
    const fixture = await createFixture();
    const monday = fixture.workDayIds[1];
    await schemaClient.workTime.create({
      data: {
        sekolah_id: fixture.sekolahAId,
        work_day_id: monday,
        scheduled_start_time: '08:00',
        late_tolerance_minutes: 15,
      },
    });

    const service = createPresensiService(clientA);
    await service.create(
      fixture.sekolahAId,
      attendance(fixture.employees[0], '2026-11-23', '08:20'),
    );

    await schemaClient.workTime.update({
      where: {
        sekolah_id_work_day_id: {
          sekolah_id: fixture.sekolahAId,
          work_day_id: monday,
        },
      },
      data: {
        late_tolerance_minutes: 30,
      },
    });
    await service.createForPegawai(fixture.sekolahAId, fixture.employees[1], {
      date_presensi: '2026-11-30',
      check_in_time: '08:20',
      check_out_time: '16:00',
    });

    await schemaClient.workTime.update({
      where: {
        sekolah_id_work_day_id: {
          sekolah_id: fixture.sekolahAId,
          work_day_id: monday,
        },
      },
      data: {
        scheduled_start_time: '09:00',
        late_tolerance_minutes: 0,
      },
    });
    await service.create(
      fixture.sekolahAId,
      attendance(fixture.employees[2], '2026-12-07', '08:30'),
    );

    const records = await schemaClient.presensi.findMany({
      where: {
        sekolah_id: fixture.sekolahAId,
        pegawai_id: { in: fixture.employees.slice(0, 3) },
      },
      orderBy: { presensi_date: 'asc' },
    });

    expect(records.map((record) => record.attendance_evaluation)).toEqual([
      'LATE',
      'ON_TIME',
      'ON_TIME',
    ]);
    expect(
      records.map((record) => record.late_tolerance_minutes_snapshot),
    ).toEqual([15, 30, 0]);
    expect(
      records.map((record) => record.scheduled_start_time_snapshot),
    ).toEqual(['08:00', '08:00', '09:00']);
    expect(
      records.every(
        (record) => record.evaluation_timezone_snapshot === 'Asia/Jakarta',
      ),
    ).toBe(true);

    await schemaClient.workTime.delete({
      where: {
        sekolah_id_work_day_id: {
          sekolah_id: fixture.sekolahAId,
          work_day_id: monday,
        },
      },
    });
    const report = await new LaporanPresensiService(
      clientB as unknown as PrismaService,
    ).getReport(fixture.sekolahAId, {
      date_start: '2026-11-01',
      date_end: '2026-12-31',
    });
    expect(report.data.summary.hadir).toBe(3);
    expect(report.data.summary.terlambat).toBe(1);
    expect(report.data.list.map((item) => item.evaluation_label)).toEqual(
      expect.arrayContaining(['Terlambat', 'Tepat waktu']),
    );

    const adminList = await service.findAll(
      fixture.sekolahAId,
      '2026-11-01',
      '2026-12-31',
      1,
      10,
    );
    expect(
      adminList.data.list.map((item) => item.attendance_evaluation),
    ).toEqual(expect.arrayContaining(['LATE', 'ON_TIME']));
  });

  it('stores holiday and missing-schedule reasons without guessing', async () => {
    const fixture = await createFixture();
    await schemaClient.oneTimeHolliday.create({
      data: {
        sekolah_id: fixture.sekolahAId,
        holiday: date('2026-11-24'),
        desc: 'Libur sekolah',
      },
    });
    const service = createPresensiService(clientA);

    await service.create(
      fixture.sekolahAId,
      attendance(fixture.employees[0], '2026-11-24', '10:00'),
    );
    await service.create(
      fixture.sekolahAId,
      attendance(fixture.employees[1], '2026-11-25', '10:00'),
    );

    const records = await schemaClient.presensi.findMany({
      where: { sekolah_id: fixture.sekolahAId },
      orderBy: { presensi_date: 'asc' },
    });
    expect(records[0].attendance_evaluation).toBe('NOT_EVALUATED');
    expect(records[0].evaluation_reason).toBe('Hari libur sekolah');
    expect(records[1].attendance_evaluation).toBe('NOT_EVALUATED');
    expect(records[1].evaluation_reason).toBe(
      'Jadwal kerja untuk hari ini tidak tersedia',
    );
  });

  it('migrates a record that existed before the new migration without changing timestamps', async () => {
    const legacySchool = await schemaClient.sekolah.findUniqueOrThrow({
      where: { username: 'issue015-legacy-pre-migration' },
      include: {
        pegawai: {
          include: {
            presensi: true,
          },
        },
      },
    });
    const legacyEmployee = legacySchool.pegawai[0];
    const legacy = legacyEmployee.presensi[0];
    fixtures.push({
      siteIds: [legacySchool.site_id],
      sekolahIds: [legacySchool.id],
      sekolahAId: legacySchool.id,
      sekolahBId: legacySchool.id,
      jabatanIds: [legacyEmployee.jabatan_id],
      pegawaiIds: [legacyEmployee.id],
      employees: [legacyEmployee.id],
      workDayIds: [],
    });

    expect(legacy.attendance_evaluation).toBe('NOT_EVALUATED');
    expect(legacy.evaluation_reason).toBe('Data historis belum dievaluasi');
    expect(legacy.check_in_time?.toISOString()).toBe(
      '2026-11-18T01:05:00.000Z',
    );
    expect(legacy.check_out_time?.toISOString()).toBe(
      '2026-11-18T09:00:00.000Z',
    );
  });

  it('returns the same stored evaluation through employee history', async () => {
    const fixture = await createFixture();
    await schemaClient.workTime.create({
      data: {
        sekolah_id: fixture.sekolahAId,
        work_day_id: fixture.workDayIds[1],
        scheduled_start_time: '08:00',
        late_tolerance_minutes: 15,
      },
    });
    const presensiService = createPresensiService(clientA);
    await presensiService.create(
      fixture.sekolahAId,
      attendance(fixture.employees[0], '2026-11-23', '08:20'),
    );

    const history = await new PresensiPegawaiService(
      clientB as unknown as PrismaService,
      presensiService,
    ).getPresensiHistory(fixture.employees[0], fixture.sekolahAId);

    expect(history[0]).toEqual(
      expect.objectContaining({
        status: 'Hadir',
        attendance_evaluation: 'LATE',
        evaluation_label: 'Terlambat',
        checkIn: '08:20',
      }),
    );
  });

  it('keeps one employee/date row under concurrent insert attempts', async () => {
    const fixture = await createFixture();
    const payload = attendance(fixture.employees[0], '2026-11-23', '08:20');

    const outcomes = await Promise.allSettled([
      createPresensiService(clientA).create(fixture.sekolahAId, payload),
      createPresensiService(clientB).create(fixture.sekolahAId, payload),
    ]);

    expect(
      outcomes.filter((outcome) => outcome.status === 'fulfilled'),
    ).toHaveLength(1);
    const rejected = outcomes.find((outcome) => outcome.status === 'rejected');
    expect(rejected?.status).toBe('rejected');
    if (rejected?.status === 'rejected') {
      expect(rejected.reason).toBeInstanceOf(ConflictException);
    }
    expect(
      await schemaClient.presensi.count({
        where: { sekolah_id: fixture.sekolahAId },
      }),
    ).toBe(1);
  });

  it('rejects a foreign employee before writing attendance', async () => {
    const fixture = await createFixture();
    const service = createPresensiService(clientA);

    await expect(
      service.create(
        fixture.sekolahAId,
        attendance(fixture.pegawaiIds.at(-1)!, '2026-11-23'),
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(
      await schemaClient.presensi.count({
        where: { sekolah_id: { in: fixture.sekolahIds } },
      }),
    ).toBe(0);
  });
});
