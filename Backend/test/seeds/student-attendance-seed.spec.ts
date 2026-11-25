import { PrismaClient, StatusPresensiSiswa } from '@prisma/client';
import studentAttendanceSeed, {
  buildSchoolDates,
  DEMO_STUDENT_COUNT,
  demoStudentIdentity,
  generalDemoDecision,
  resolveTargetSchool,
  stableDemoHash,
  subjectDemoDecision,
  TARGET_SCHOOL_UUID,
} from '../../seeds/studentAttendance.seed';

type Row = Record<string, any>;

function comparable(value: unknown): number | string {
  return value instanceof Date ? value.getTime() : String(value);
}

function matches(row: Row, where: Row = {}): boolean {
  return Object.entries(where).every(([key, expected]) => {
    const actual = row[key];
    if (
      expected instanceof Date ||
      typeof expected !== 'object' ||
      expected === null
    ) {
      return comparable(actual) === comparable(expected);
    }
    if (Array.isArray(expected.in)) {
      return expected.in.some(
        (candidate: unknown) => comparable(candidate) === comparable(actual),
      );
    }
    if ('lte' in expected && comparable(actual) > comparable(expected.lte)) {
      return false;
    }
    if ('gte' in expected && comparable(actual) < comparable(expected.gte)) {
      return false;
    }
    return true;
  });
}

class MemoryTable {
  rows: Row[] = [];
  private nextId = 1;

  constructor(
    initial: Row[] = [],
    private readonly uniqueKey?: (row: Row) => string,
  ) {
    for (const row of initial) this.insert(row);
  }

  private insert(row: Row): Row {
    const stored = {
      ...row,
      id: row.id ?? this.nextId++,
      created_at: row.created_at ?? new Date('2026-11-23T00:00:00.000Z'),
      updated_at: row.updated_at ?? new Date('2026-11-23T00:00:00.000Z'),
    };
    this.nextId = Math.max(this.nextId, Number(stored.id) + 1);
    this.rows.push(stored);
    return stored;
  }

  findUnique = async (args: { where: Row }) =>
    this.rows.find((row) => matches(row, args.where)) ?? null;

  findFirst = async (args: { where?: Row } = {}) =>
    this.rows.find((row) => matches(row, args.where)) ?? null;

  findMany = async (args: { where?: Row } = {}) =>
    this.rows.filter((row) => matches(row, args.where));

  create = async (args: { data: Row }) => this.insert(args.data);

  update = async (args: { where: Row; data: Row }) => {
    const row = this.rows.find((candidate) => matches(candidate, args.where));
    if (!row) throw new Error('record not found');
    Object.assign(row, args.data);
    return row;
  };

  createMany = async (args: { data: Row[]; skipDuplicates?: boolean }) => {
    let count = 0;
    const keys = new Set(
      this.uniqueKey ? this.rows.map((row) => this.uniqueKey!(row)) : [],
    );
    for (const row of args.data) {
      const key = this.uniqueKey?.(row);
      if (key && keys.has(key)) continue;
      this.insert(row);
      if (key) keys.add(key);
      count += 1;
    }
    return { count };
  };
}

function createMemoryPrisma() {
  const tables = {
    sekolah: new MemoryTable([
      {
        id: 42,
        uuid: TARGET_SCHOOL_UUID,
        name: 'SMAN 9 ABDYA',
        timezone: 'Asia/Jakarta',
      },
      {
        id: 7,
        uuid: '99999999-9999-4999-8999-999999999999',
        name: 'Sekolah Lain',
        timezone: 'Asia/Jakarta',
      },
    ]),
    tahunAjaran: new MemoryTable(),
    jabatanSekolah: new MemoryTable(),
    pegawai: new MemoryTable(),
    submenu: new MemoryTable([
      { id: 1, menu_id: 10, path: 'absensi_siswa' },
      { id: 2, menu_id: 20, path: 'daftar_siswa' },
      { id: 3, menu_id: 20, path: 'akademik' },
    ]),
    tab: new MemoryTable([
      { id: 101, path: 'riwayat_absensi_siswa' },
      { id: 102, path: 'riwayat_absensi_mata_pelajaran' },
      { id: 103, path: 'jenis_absensi_umum' },
      { id: 104, path: 'jadwal_absensi_umum' },
      { id: 105, path: 'daftar_siswa' },
      { id: 106, path: 'daftar_kelas' },
      { id: 107, path: 'jadwal_mata_pelajaran' },
      { id: 108, path: 'tahun_ajaran' },
    ]),
    groupSekolah: new MemoryTable(),
    userSekolah: new MemoryTable(),
    stream: new MemoryTable(),
    kelas: new MemoryTable(),
    parent: new MemoryTable(),
    siswa: new MemoryTable([
      {
        id: 900,
        sekolah_id: 42,
        name: 'Siswa Asli',
        nis: 'ASLI-001',
        status: 'aktif',
      },
      {
        id: 901,
        sekolah_id: 7,
        name: 'Siswa Sekolah Lain',
        nis: 'LAIN-001',
        status: 'aktif',
      },
    ]),
    subject: new MemoryTable(),
    room: new MemoryTable(),
    subjectSchedule: new MemoryTable(),
    jenisAbsensiUmum: new MemoryTable([
      {
        id: 500,
        sekolah_id: 42,
        name: 'Kedatangan Pagi',
        name_normalized: 'kedatangan pagi',
        description: 'Pengaturan asli jangan diubah',
        is_active: false,
      },
      {
        id: 501,
        sekolah_id: 42,
        name: 'Kedatangan Pagi Demo SMAN 9',
        name_normalized: 'kedatangan pagi demo sman 9',
        description: 'Fallback nonaktif jangan diubah',
        is_active: false,
      },
      {
        id: 510,
        sekolah_id: 42,
        name: 'Kegiatan Pagi',
        name_normalized: 'kegiatan pagi',
        description: 'Jenis aktif existing',
        is_active: true,
      },
    ]),
    jadwalAbsensiUmumGroup: new MemoryTable([
      { id: 700, sekolah_id: 42 },
      { id: 701, sekolah_id: 42 },
      { id: 710, sekolah_id: 42 },
      { id: 711, sekolah_id: 42 },
    ]),
    jadwalAbsensiUmum: new MemoryTable([
      {
        id: 600,
        group_id: 700,
        sekolah_id: 42,
        jenis_absensi_umum_id: 500,
        day_of_week: 1,
        name: 'Kedatangan Pagi',
        name_normalized: 'kedatangan pagi',
        start_time: '07:00',
        end_time: '07:30',
        tolerance_minutes: 42,
        is_active: false,
      },
      {
        id: 601,
        group_id: 701,
        sekolah_id: 42,
        jenis_absensi_umum_id: 500,
        day_of_week: 1,
        name: 'Kedatangan Pagi Demo SMAN 9',
        name_normalized: 'kedatangan pagi demo sman 9',
        start_time: '07:00',
        end_time: '07:30',
        tolerance_minutes: 21,
        is_active: false,
      },
      {
        id: 610,
        group_id: 710,
        sekolah_id: 42,
        jenis_absensi_umum_id: 510,
        day_of_week: 1,
        name: 'Kegiatan Pagi',
        name_normalized: 'kegiatan pagi',
        start_time: '07:30',
        end_time: '08:00',
        tolerance_minutes: 20,
        is_active: false,
      },
      {
        id: 611,
        group_id: 711,
        sekolah_id: 42,
        jenis_absensi_umum_id: 510,
        day_of_week: 1,
        name: 'Kegiatan Pagi Demo SMAN 9',
        name_normalized: 'kegiatan pagi demo sman 9',
        start_time: '07:30',
        end_time: '08:00',
        tolerance_minutes: 21,
        is_active: false,
      },
    ]),
    annualHolliday: new MemoryTable(),
    oneTimeHolliday: new MemoryTable(),
    presensiSiswa: new MemoryTable(
      [],
      (row) =>
        `${row.siswa_id}:${row.subject_schedule_id}:${comparable(row.presensi_date)}`,
    ),
    presensiSiswaUmum: new MemoryTable(
      [],
      (row) =>
        `${row.sekolah_id}:${row.tahun_ajaran_id}:${row.jenis_absensi_umum_id}:${comparable(row.presensi_date)}:${row.siswa_id}`,
    ),
  };
  const prisma = {
    ...tables,
    $queryRaw: jest.fn(async () => [{ id: 710 }]),
    $transaction: async <T>(operation: (client: typeof prisma) => Promise<T>) =>
      operation(prisma),
  };
  return { prisma: prisma as unknown as PrismaClient, tables };
}

describe('studentAttendanceSeed', () => {
  it('selects SMAN 9 by stable UUID even when its numeric ID is not 1', async () => {
    const findUnique = jest.fn().mockResolvedValue({
      id: 42,
      name: 'SMAN 9 ABDYA',
      timezone: 'Asia/Jakarta',
    });
    const tx = {
      sekolah: { findUnique },
    } as unknown as PrismaClient;

    const school = await resolveTargetSchool(
      tx as unknown as Parameters<typeof resolveTargetSchool>[0],
    );

    expect(school.id).toBe(42);
    expect(findUnique).toHaveBeenCalledWith({
      where: { uuid: TARGET_SCHOOL_UUID },
      select: {
        id: true,
        name: true,
        timezone: true,
      },
    });
  });

  it('fails clearly when the target tenant is missing', async () => {
    const tx = {
      sekolah: { findUnique: jest.fn().mockResolvedValue(null) },
    } as unknown as PrismaClient;

    await expect(
      resolveTargetSchool(
        tx as unknown as Parameters<typeof resolveTargetSchool>[0],
      ),
    ).rejects.toThrow(TARGET_SCHOOL_UUID);
  });

  it('builds deterministic weekday dates only inside the academic-year window', () => {
    const dates = buildSchoolDates({
      now: new Date('2026-11-23T01:00:00.000Z'),
      timezone: 'Asia/Jakarta',
      academicYear: {
        start_date: new Date('2026-11-10T00:00:00.000Z'),
        end_date: new Date('2027-06-30T00:00:00.000Z'),
      },
    });

    expect(dates.at(0)?.date).toBe('2026-11-10');
    expect(dates.at(-1)?.date).toBe('2026-11-23');
    expect(dates.map((date) => date.date)).not.toContain('2026-11-09');
    expect(dates.every((date) => date.weekday !== 'sabtu')).toBe(true);
    expect(dates.every((date) => date.weekday !== 'minggu')).toBe(true);
  });

  it('creates 30 stable, unique demo identities with valid QR UUIDs', () => {
    const identities = Array.from({ length: DEMO_STUDENT_COUNT }, (_, index) =>
      demoStudentIdentity(index),
    );
    const repeated = identities.map((_, index) => demoStudentIdentity(index));

    expect(identities).toHaveLength(30);
    expect(repeated).toEqual(identities);
    expect(new Set(identities.map((item) => item.nis)).size).toBe(30);
    expect(new Set(identities.map((item) => item.qrToken)).size).toBe(30);
    for (const identity of identities) {
      expect(identity.qrToken).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/,
      );
    }
  });

  it('runs the full seed idempotently without changing existing attendance settings', async () => {
    const now = new Date('2026-11-23T10:00:00.000Z');
    const { prisma, tables } = createMemoryPrisma();
    const existingType = {
      ...tables.jenisAbsensiUmum.rows.find((row) => row.id === 500),
    };
    const existingSchedule = {
      ...tables.jadwalAbsensiUmum.rows.find((row) => row.id === 600),
    };
    const existingFallbackType = {
      ...tables.jenisAbsensiUmum.rows.find((row) => row.id === 501),
    };
    const existingInactiveSchedules = tables.jadwalAbsensiUmum.rows
      .filter((row) => [600, 601, 610, 611].includes(row.id))
      .map((row) => ({ ...row }));
    const existingStudent = {
      ...tables.siswa.rows.find((row) => row.id === 900),
    };

    const first = await studentAttendanceSeed(prisma, { now });
    const firstCounts = {
      subject: tables.presensiSiswa.rows.length,
      general: tables.presensiSiswaUmum.rows.length,
      students: tables.siswa.rows.length,
      classes: tables.kelas.rows.length,
      subjects: tables.subject.rows.length,
      subjectSchedules: tables.subjectSchedule.rows.length,
      generalSchedules: tables.jadwalAbsensiUmum.rows.length,
      generalScheduleGroups: tables.jadwalAbsensiUmumGroup.rows.length,
    };
    const second = await studentAttendanceSeed(prisma, { now });

    expect(first.studentCount).toBe(30);
    expect(first.classCount).toBe(2);
    expect(first.subjectScheduleCount).toBe(10);
    expect(first.generalTypeCount).toBe(2);
    expect(first.generalScheduleCount).toBe(2);
    expect(first.generalScheduleDayCount).toBe(10);
    expect(second.generalScheduleCount).toBe(2);
    expect(first.subjectAttendanceCount).toBeGreaterThan(0);
    expect(first.generalAttendanceCount).toBeGreaterThan(0);
    expect(second.studentCount).toBe(30);
    expect(second.subjectAttendanceCount).toBe(0);
    expect(second.generalAttendanceCount).toBe(0);
    expect({
      subject: tables.presensiSiswa.rows.length,
      general: tables.presensiSiswaUmum.rows.length,
      students: tables.siswa.rows.length,
      classes: tables.kelas.rows.length,
      subjects: tables.subject.rows.length,
      subjectSchedules: tables.subjectSchedule.rows.length,
      generalSchedules: tables.jadwalAbsensiUmum.rows.length,
      generalScheduleGroups: tables.jadwalAbsensiUmumGroup.rows.length,
    }).toEqual(firstCounts);

    expect(
      tables.jenisAbsensiUmum.rows.find((row) => row.id === 500),
    ).toMatchObject(existingType);
    expect(
      tables.jadwalAbsensiUmum.rows.find((row) => row.id === 600),
    ).toMatchObject(existingSchedule);
    expect(
      tables.jenisAbsensiUmum.rows.find((row) => row.id === 501),
    ).toMatchObject(existingFallbackType);
    for (const previous of existingInactiveSchedules) {
      expect(
        tables.jadwalAbsensiUmum.rows.find((row) => row.id === previous.id),
      ).toMatchObject(previous);
    }
    expect(tables.siswa.rows.find((row) => row.id === 900)).toMatchObject(
      existingStudent,
    );
    expect(tables.tahunAjaran.rows.filter((row) => row.active)).toHaveLength(1);

    const demoStudents = tables.siswa.rows.filter((row) =>
      row.nis?.startsWith('DEMO-SMAN9-'),
    );
    expect(demoStudents).toHaveLength(30);
    expect(demoStudents.filter((row) => row.sekolah_id === 7)).toHaveLength(0);
    for (const classId of new Set(demoStudents.map((row) => row.kelas_id))) {
      expect(
        demoStudents.filter((row) => row.kelas_id === classId),
      ).toHaveLength(15);
    }

    expect(new Set(tables.presensiSiswa.rows.map((row) => row.status))).toEqual(
      new Set([
        StatusPresensiSiswa.HADIR,
        StatusPresensiSiswa.IZIN,
        StatusPresensiSiswa.SAKIT,
        StatusPresensiSiswa.ALPHA,
      ]),
    );
    expect(
      tables.presensiSiswaUmum.rows.every(
        (row) =>
          row.status === StatusPresensiSiswa.HADIR &&
          row.class_snapshot_available === true &&
          typeof row.class_name_at_scan === 'string',
      ),
    ).toBe(true);

    const usedGeneralTypeIds = new Set(
      tables.presensiSiswaUmum.rows.map((row) => row.jenis_absensi_umum_id),
    );
    expect(usedGeneralTypeIds.size).toBe(2);
    expect(
      tables.jenisAbsensiUmum.rows
        .filter((row) => usedGeneralTypeIds.has(row.id))
        .every((row) => row.is_active === true),
    ).toBe(true);
    expect(
      tables.jadwalAbsensiUmum.rows.filter(
        (row) =>
          usedGeneralTypeIds.has(row.jenis_absensi_umum_id) &&
          row.is_active === true,
      ),
    ).toHaveLength(10);
    const activeSchedules = tables.jadwalAbsensiUmum.rows.filter(
      (row) =>
        usedGeneralTypeIds.has(row.jenis_absensi_umum_id) && row.is_active,
    );
    const groupIds = new Set(activeSchedules.map((row) => row.group_id));
    expect(groupIds.size).toBe(2);
    for (const groupId of groupIds) {
      const members = activeSchedules.filter((row) => row.group_id === groupId);
      expect(members.map((row) => row.day_of_week).sort()).toEqual([
        1, 2, 3, 4, 5,
      ]);
      expect(
        new Set(
          members.map(({ id, day_of_week, ...shared }) =>
            JSON.stringify(shared),
          ),
        ).size,
      ).toBe(1);
      expect(
        tables.jadwalAbsensiUmumGroup.rows.find((row) => row.id === groupId)
          ?.sekolah_id,
      ).toBe(42);
    }
  }, 20_000);

  it('completes a partial matching week in the same group without changing the existing day', async () => {
    const { prisma, tables } = createMemoryPrisma();
    tables.jadwalAbsensiUmum.rows = [
      {
        id: 610,
        sekolah_id: 42,
        group_id: 710,
        jenis_absensi_umum_id: 510,
        day_of_week: 2,
        name: 'Kegiatan Pagi',
        name_normalized: 'kegiatan pagi',
        start_time: '07:30',
        end_time: '08:00',
        tolerance_minutes: 5,
        is_active: true,
      },
    ];
    const original = { ...tables.jadwalAbsensiUmum.rows[0] };
    const now = new Date('2026-11-23T10:00:00.000Z');
    await studentAttendanceSeed(prisma, { now });
    const members = tables.jadwalAbsensiUmum.rows.filter(
      (row) => row.group_id === 710,
    );
    expect(members.map((row) => row.day_of_week).sort()).toEqual([
      1, 2, 3, 4, 5,
    ]);
    expect(tables.jadwalAbsensiUmum.rows.find((row) => row.id === 610)).toEqual(
      original,
    );
    const groupCount = tables.jadwalAbsensiUmumGroup.rows.length;
    await studentAttendanceSeed(prisma, { now });
    expect(tables.jadwalAbsensiUmumGroup.rows).toHaveLength(groupCount);
    expect(
      tables.jadwalAbsensiUmum.rows.filter((row) => row.group_id === 710),
    ).toHaveLength(5);
  }, 20_000);

  it('keeps a different existing tolerance in its own group', async () => {
    const { prisma, tables } = createMemoryPrisma();
    tables.jadwalAbsensiUmum.rows = [
      {
        id: 610,
        sekolah_id: 42,
        group_id: 710,
        jenis_absensi_umum_id: 510,
        day_of_week: 2,
        name: 'Kegiatan Pagi',
        name_normalized: 'kegiatan pagi',
        start_time: '07:30',
        end_time: '08:00',
        tolerance_minutes: 20,
        is_active: true,
      },
    ];
    const original = { ...tables.jadwalAbsensiUmum.rows[0] };
    const now = new Date('2026-11-23T10:00:00.000Z');
    await studentAttendanceSeed(prisma, { now });
    expect(tables.jadwalAbsensiUmum.rows.find((row) => row.id === 610)).toEqual(
      original,
    );
    const created = tables.jadwalAbsensiUmum.rows.filter(
      (row) => row.jenis_absensi_umum_id === 510 && row.id !== 610,
    );
    expect(created.map((row) => row.day_of_week).sort()).toEqual([1, 3, 4, 5]);
    expect(new Set(created.map((row) => row.group_id)).size).toBe(1);
    expect(
      created.every(
        (row) => row.group_id !== 710 && row.tolerance_minutes === 5,
      ),
    ).toBe(true);
    const groupCount = tables.jadwalAbsensiUmumGroup.rows.length;
    await studentAttendanceSeed(prisma, { now });
    expect(tables.jadwalAbsensiUmumGroup.rows).toHaveLength(groupCount);
  }, 20_000);

  it('keeps the same per-date pattern when the seed window shifts', async () => {
    const firstMemory = createMemoryPrisma();
    const secondMemory = createMemoryPrisma();
    await studentAttendanceSeed(firstMemory.prisma, {
      now: new Date('2026-11-23T10:00:00.000Z'),
    });
    await studentAttendanceSeed(secondMemory.prisma, {
      now: new Date('2026-11-30T10:00:00.000Z'),
    });
    const commonDate = new Date('2026-11-02T00:00:00.000Z');
    const signature = (row: Row) =>
      `${row.siswa_id}:${row.subject_schedule_id ?? row.jenis_absensi_umum_id}:${row.status}`;
    const dateMatches = (row: Row) =>
      comparable(row.presensi_date) === comparable(commonDate);

    expect(
      firstMemory.tables.presensiSiswa.rows
        .filter(dateMatches)
        .map(signature)
        .sort(),
    ).toEqual(
      secondMemory.tables.presensiSiswa.rows
        .filter(dateMatches)
        .map(signature)
        .sort(),
    );
    expect(
      firstMemory.tables.presensiSiswaUmum.rows
        .filter(dateMatches)
        .map(signature)
        .sort(),
    ).toEqual(
      secondMemory.tables.presensiSiswaUmum.rows
        .filter(dateMatches)
        .map(signature)
        .sort(),
    );
  }, 20_000);

  it('uses stable date decisions rather than a rolling occurrence index', () => {
    expect(stableDemoHash('2026-11-02', 'kelas|mapel', 'DEMO-001')).toBe(
      stableDemoHash('2026-11-02', 'kelas|mapel', 'DEMO-001'),
    );
    expect(
      subjectDemoDecision({
        date: '2026-11-02',
        scheduleKey: 'XI MIPA DEMO 1|Matematika|senin|08:00',
        studentNis: 'DEMO-SMAN9-001',
      }),
    ).toEqual(
      subjectDemoDecision({
        date: '2026-11-02',
        scheduleKey: 'XI MIPA DEMO 1|Matematika|senin|08:00',
        studentNis: 'DEMO-SMAN9-001',
      }),
    );
    expect(
      generalDemoDecision({
        date: '2026-11-02',
        generalType: 'Kedatangan Pagi',
        studentNis: 'DEMO-SMAN9-001',
      }),
    ).toEqual(
      generalDemoDecision({
        date: '2026-11-02',
        generalType: 'Kedatangan Pagi',
        studentNis: 'DEMO-SMAN9-001',
      }),
    );
  });
});
