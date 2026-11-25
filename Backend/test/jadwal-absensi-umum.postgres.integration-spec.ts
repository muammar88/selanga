import { ConflictException, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Prisma, PrismaClient } from '@prisma/client';
import { PrismaService } from '../src/prisma/prisma.service';
import { MobileStudentAttendanceService } from '../src/mobile/absensi/mobile-student-attendance.service';
import { FindJadwalAbsensiUmumQueryDto } from '../src/sekolah/jadwal_absensi_umum/dto/find-jadwal-absensi-umum-query.dto';
import { JadwalAbsensiUmumService } from '../src/sekolah/jadwal_absensi_umum/jadwal-absensi-umum.service';

const integrationDatabaseUrl = process.env.DATABASE_URL_INTEGRATION?.trim();
const describeIntegration = integrationDatabaseUrl ? describe : describe.skip;

describeIntegration('Jadwal absensi umum PostgreSQL integration', () => {
  const prisma = new PrismaClient({ datasourceUrl: integrationDatabaseUrl });
  const secondPrisma = new PrismaClient({
    datasourceUrl: integrationDatabaseUrl,
  });
  const service = new JadwalAbsensiUmumService(
    prisma as unknown as PrismaService,
  );
  const secondService = new JadwalAbsensiUmumService(
    secondPrisma as unknown as PrismaService,
  );
  const mobileStudentService = new MobileStudentAttendanceService(
    prisma as unknown as PrismaService,
  );

  let schoolAId: number;
  let schoolBId: number;
  let attendanceTypeId: number;
  const createdGroupIds = new Set<number>();

  beforeAll(async () => {
    await Promise.all([prisma.$connect(), secondPrisma.$connect()]);
    const schools = await prisma.sekolah.findMany({
      where: {
        username: { in: ['issue055-school-a', 'issue055-school-b'] },
      },
      select: { id: true, username: true },
    });
    schoolAId =
      schools.find((school) => school.username === 'issue055-school-a')?.id ??
      0;
    schoolBId =
      schools.find((school) => school.username === 'issue055-school-b')?.id ??
      0;
    const attendanceType = await prisma.jenisAbsensiUmum.findFirst({
      where: {
        sekolah_id: schoolAId,
        name_normalized: 'kehadiran sekolah',
      },
      select: { id: true },
    });
    attendanceTypeId = attendanceType?.id ?? 0;

    expect(schoolAId).toBeGreaterThan(0);
    expect(schoolBId).toBeGreaterThan(0);
    expect(attendanceTypeId).toBeGreaterThan(0);
  });

  afterAll(async () => {
    const ids = [...createdGroupIds];
    if (ids.length > 0) {
      await prisma.jadwalAbsensiUmum.deleteMany({
        where: { group_id: { in: ids } },
      });
      await prisma.jadwalAbsensiUmumGroup.deleteMany({
        where: { id: { in: ids } },
      });
    }
    await Promise.all([prisma.$disconnect(), secondPrisma.$disconnect()]);
  });

  const query = (
    overrides: Partial<FindJadwalAbsensiUmumQueryDto> = {},
  ): FindJadwalAbsensiUmumQueryDto =>
    Object.assign(new FindJadwalAbsensiUmumQueryDto(), {
      page: 1,
      limit: 10,
      ...overrides,
    });

  it('filters mobile scan options by active schedule day and tenant', async () => {
    const schoolUuid = '00000000-0000-4000-8000-000000055001';
    const existingType = await prisma.jenisAbsensiUmum.findFirstOrThrow({
      where: {
        sekolah_id: schoolAId,
        name_normalized: 'kehadiran sekolah',
      },
      select: { id: true },
    });
    const suffix = randomUUID();
    const isolatedGroupIds: number[] = [];
    let inactiveTypeId: number | undefined;

    try {
      const duplicateGroup = await prisma.jadwalAbsensiUmumGroup.create({
        data: { sekolah_id: schoolAId },
        select: { id: true },
      });
      isolatedGroupIds.push(duplicateGroup.id);
      await prisma.jadwalAbsensiUmum.create({
        data: {
          sekolah_id: schoolAId,
          group_id: duplicateGroup.id,
          jenis_absensi_umum_id: existingType.id,
          day_of_week: 6,
          name: `Schedule ${suffix}`,
          name_normalized: `schedule ${suffix}`,
          start_time: '10:00',
          end_time: '11:00',
        },
      });

      const inactiveType = await prisma.jenisAbsensiUmum.create({
        data: {
          sekolah_id: schoolAId,
          name: `Inactive ${suffix}`,
          name_normalized: `inactive ${suffix}`,
          is_active: false,
        },
        select: { id: true },
      });
      inactiveTypeId = inactiveType.id;
      const inactiveTypeGroup = await prisma.jadwalAbsensiUmumGroup.create({
        data: { sekolah_id: schoolAId },
        select: { id: true },
      });
      isolatedGroupIds.push(inactiveTypeGroup.id);
      await prisma.jadwalAbsensiUmum.create({
        data: {
          sekolah_id: schoolAId,
          group_id: inactiveTypeGroup.id,
          jenis_absensi_umum_id: inactiveType.id,
          day_of_week: 6,
          name: `Inactive schedule ${suffix}`,
          name_normalized: `inactive schedule ${suffix}`,
          start_time: '12:00',
          end_time: '13:00',
        },
      });

      const identity = {
        pegawai_id: 1,
        sekolah_id: schoolAId,
        sekolah_uuid: schoolUuid,
      };
      const monday = await mobileStudentService.getScanOptions(
        identity,
        new Date('2026-11-16T01:00:00.000Z'),
      );
      const saturday = await mobileStudentService.getScanOptions(
        identity,
        new Date('2026-11-21T01:00:00.000Z'),
      );
      const sunday = await mobileStudentService.getScanOptions(
        identity,
        new Date('2026-11-22T01:00:00.000Z'),
      );

      expect(monday.general_types.map((type) => type.name)).toEqual([
        'Kegiatan',
        'Kehadiran Sekolah',
      ]);
      expect(saturday.general_types.map((type) => type.name)).toEqual([
        'Kehadiran Sekolah',
      ]);
      expect(sunday.general_types).toEqual([]);
    } finally {
      if (isolatedGroupIds.length > 0) {
        await prisma.jadwalAbsensiUmum.deleteMany({
          where: { group_id: { in: isolatedGroupIds } },
        });
        await prisma.jadwalAbsensiUmumGroup.deleteMany({
          where: { id: { in: isolatedGroupIds } },
        });
      }
      if (inactiveTypeId !== undefined) {
        await prisma.jenisAbsensiUmum.delete({
          where: { id: inactiveTypeId },
        });
      }
    }
  });

  it('preserves every legacy row and groups only identical settings', async () => {
    const [snapshotMismatch, groups, emptyGroups, mixedGroups] =
      await Promise.all([
        prisma.$queryRaw<Array<{ count: number }>>(Prisma.sql`
            SELECT COUNT(*)::integer AS "count"
            FROM (
              (
                SELECT
                  "id",
                  "sekolah_id",
                  "jenis_absensi_umum_id",
                  "day_of_week",
                  "name",
                  "name_normalized",
                  "start_time",
                  "tolerance_minutes",
                  "end_time",
                  "is_active",
                  "created_at",
                  "updated_at"
                FROM "_Issue055LegacySnapshot"
                EXCEPT
                SELECT
                  "id",
                  "sekolah_id",
                  "jenis_absensi_umum_id",
                  "day_of_week",
                  "name",
                  "name_normalized",
                  "start_time",
                  "tolerance_minutes",
                  "end_time",
                  "is_active",
                  "created_at",
                  "updated_at"
                FROM "JadwalAbsensiUmum"
              )
              UNION ALL
              (
                SELECT
                  "id",
                  "sekolah_id",
                  "jenis_absensi_umum_id",
                  "day_of_week",
                  "name",
                  "name_normalized",
                  "start_time",
                  "tolerance_minutes",
                  "end_time",
                  "is_active",
                  "created_at",
                  "updated_at"
                FROM "JadwalAbsensiUmum"
                EXCEPT
                SELECT
                  "id",
                  "sekolah_id",
                  "jenis_absensi_umum_id",
                  "day_of_week",
                  "name",
                  "name_normalized",
                  "start_time",
                  "tolerance_minutes",
                  "end_time",
                  "is_active",
                  "created_at",
                  "updated_at"
                FROM "_Issue055LegacySnapshot"
              )
            ) AS mismatch
          `),
        prisma.jadwalAbsensiUmumGroup.count(),
        prisma.$queryRaw<Array<{ count: number }>>(Prisma.sql`
            SELECT COUNT(*)::integer AS "count"
            FROM "JadwalAbsensiUmumGroup" AS schedule_group
            WHERE NOT EXISTS (
              SELECT 1
              FROM "JadwalAbsensiUmum" AS schedule
              WHERE schedule."group_id" = schedule_group."id"
            )
          `),
        prisma.$queryRaw<Array<{ count: number }>>(Prisma.sql`
            SELECT COUNT(*)::integer AS "count"
            FROM (
              SELECT "group_id"
              FROM "JadwalAbsensiUmum"
              GROUP BY "group_id"
              HAVING COUNT(
                DISTINCT ROW(
                  "sekolah_id",
                  "jenis_absensi_umum_id",
                  "name",
                  "name_normalized",
                  "start_time",
                  "tolerance_minutes",
                  "end_time",
                  "is_active"
                )
              ) > 1
            ) AS mixed
          `),
      ]);

    expect(snapshotMismatch[0]?.count).toBe(0);
    expect(groups).toBe(6);
    expect(emptyGroups[0]?.count).toBe(0);
    expect(mixedGroups[0]?.count).toBe(0);
  });

  it('filters by one day but returns the complete logical group', async () => {
    const result = await service.findAll(schoolAId, query({ day_of_week: 1 }));

    expect(result.data.total).toBe(2);
    expect(
      result.data.list.some(
        (item) =>
          item.name === 'Masuk Sekolah' &&
          item.days_of_week.join(',') === '1,2,3,4',
      ),
    ).toBe(true);
  });

  it('keeps retained member IDs and atomically replaces the selected day set', async () => {
    const name = `Jadwal Multi ${randomUUID().slice(0, 8)}`;
    const created = await service.create(schoolAId, {
      jenis_absensi_umum_id: attendanceTypeId,
      days_of_week: [4, 2],
      name,
      start_time: '09:00',
      tolerance_minutes: 0,
      end_time: '09:30',
      is_active: true,
    });
    createdGroupIds.add(created.id);
    const before = await prisma.jadwalAbsensiUmum.findMany({
      where: { group_id: created.id },
      orderBy: { day_of_week: 'asc' },
      select: { id: true, day_of_week: true },
    });

    const updated = await service.update(schoolAId, created.id, {
      jenis_absensi_umum_id: attendanceTypeId,
      days_of_week: [5, 2],
      name: `${name} Baru`,
      start_time: '09:15',
      tolerance_minutes: 5,
      end_time: '09:45',
      is_active: false,
    });
    const after = await prisma.jadwalAbsensiUmum.findMany({
      where: { group_id: created.id },
      orderBy: { day_of_week: 'asc' },
      select: {
        id: true,
        day_of_week: true,
        name: true,
        tolerance_minutes: true,
        is_active: true,
      },
    });

    expect(created.days_of_week).toEqual([2, 4]);
    expect(updated.days_of_week).toEqual([2, 5]);
    expect(after.map((item) => item.day_of_week)).toEqual([2, 5]);
    expect(after.find((item) => item.day_of_week === 2)?.id).toBe(
      before.find((item) => item.day_of_week === 2)?.id,
    );
    expect(after).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: `${name} Baru`,
          tolerance_minutes: 5,
          is_active: false,
        }),
      ]),
    );
  });

  it('rolls back the whole logical schedule when one day conflicts', async () => {
    const before = await prisma.jadwalAbsensiUmumGroup.count({
      where: { sekolah_id: schoolAId },
    });

    await expect(
      service.create(schoolAId, {
        jenis_absensi_umum_id: attendanceTypeId,
        days_of_week: [6, 7],
        name: 'Masuk Sekolah',
        start_time: '07:00',
        tolerance_minutes: 10,
        end_time: '07:30',
        is_active: true,
      }),
    ).rejects.toThrow(ConflictException);

    expect(
      await prisma.jadwalAbsensiUmumGroup.count({
        where: { sekolah_id: schoolAId },
      }),
    ).toBe(before);
  });

  it('lets exactly one concurrent duplicate create succeed', async () => {
    const name = `Race ${randomUUID().slice(0, 8)}`;
    const payload = {
      jenis_absensi_umum_id: attendanceTypeId,
      days_of_week: [3],
      name,
      start_time: '11:00',
      tolerance_minutes: 0,
      end_time: '11:30',
      is_active: true,
    };

    const results = await Promise.allSettled([
      service.create(schoolAId, payload),
      secondService.create(schoolAId, payload),
    ]);
    const fulfilled = results.filter((result) => result.status === 'fulfilled');
    const rejected = results.filter((result) => result.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(ConflictException);
    const groupId = fulfilled[0].value.id;
    createdGroupIds.add(groupId);
    expect(
      await prisma.jadwalAbsensiUmumGroup.count({
        where: {
          sekolah_id: schoolAId,
          schedules: { some: { name } },
        },
      }),
    ).toBe(1);
  });

  it('serializes concurrent update and delete without leaving an empty group', async () => {
    const created = await service.create(schoolAId, {
      jenis_absensi_umum_id: attendanceTypeId,
      days_of_week: [1, 2],
      name: `Concurrent ${randomUUID().slice(0, 8)}`,
      start_time: '12:00',
      tolerance_minutes: 0,
      end_time: '12:30',
      is_active: true,
    });
    createdGroupIds.add(created.id);

    const [updateResult, deleteResult] = await Promise.allSettled([
      service.update(schoolAId, created.id, {
        jenis_absensi_umum_id: attendanceTypeId,
        days_of_week: [2, 3],
        name: `${created.name} Update`,
        start_time: '12:15',
        tolerance_minutes: 5,
        end_time: '12:45',
        is_active: false,
      }),
      secondService.remove(schoolAId, created.id),
    ]);

    expect(deleteResult.status).toBe('fulfilled');
    if (updateResult.status === 'rejected') {
      expect(updateResult.reason).toBeInstanceOf(NotFoundException);
    } else {
      expect(updateResult.value.id).toBe(created.id);
    }

    const group = await prisma.jadwalAbsensiUmumGroup.findFirst({
      where: { id: created.id },
      select: {
        schedules: {
          select: {
            name: true,
            start_time: true,
            tolerance_minutes: true,
            end_time: true,
            is_active: true,
          },
        },
      },
    });
    expect(group).toBeNull();
  });

  it('serializes two concurrent updates as complete last-writer-wins states', async () => {
    const name = `Double Update ${randomUUID().slice(0, 8)}`;
    const created = await service.create(schoolAId, {
      jenis_absensi_umum_id: attendanceTypeId,
      days_of_week: [1, 2],
      name,
      start_time: '14:00',
      tolerance_minutes: 0,
      end_time: '14:30',
      is_active: true,
    });
    createdGroupIds.add(created.id);
    const firstUpdate = {
      jenis_absensi_umum_id: attendanceTypeId,
      days_of_week: [2, 3],
      name: `${name} A`,
      start_time: '14:15',
      tolerance_minutes: 5,
      end_time: '14:45',
      is_active: false,
    };
    const secondUpdate = {
      jenis_absensi_umum_id: attendanceTypeId,
      days_of_week: [4, 5],
      name: `${name} B`,
      start_time: '15:00',
      tolerance_minutes: 10,
      end_time: '15:30',
      is_active: true,
    };

    const results = await Promise.allSettled([
      service.update(schoolAId, created.id, firstUpdate),
      secondService.update(schoolAId, created.id, secondUpdate),
    ]);
    expect(results.every((result) => result.status === 'fulfilled')).toBe(true);

    const group = await prisma.jadwalAbsensiUmumGroup.findFirst({
      where: { id: created.id },
      select: {
        schedules: {
          orderBy: { day_of_week: 'asc' },
          select: {
            day_of_week: true,
            name: true,
            start_time: true,
            tolerance_minutes: true,
            end_time: true,
            is_active: true,
          },
        },
      },
    });
    expect(group).not.toBeNull();
    expect(group?.schedules.length).toBe(2);
    const finalItems = group?.schedules ?? [];
    const sharedSettings = finalItems.map((item) => ({
      name: item.name,
      start_time: item.start_time,
      tolerance_minutes: item.tolerance_minutes,
      end_time: item.end_time,
      is_active: item.is_active,
    }));
    expect(
      new Set(sharedSettings.map((settings) => JSON.stringify(settings))).size,
    ).toBe(1);

    const matchesFirst =
      finalItems.map((item) => item.day_of_week).join(',') === '2,3' &&
      finalItems.every(
        (item) =>
          item.name === firstUpdate.name &&
          item.start_time === firstUpdate.start_time &&
          item.tolerance_minutes === firstUpdate.tolerance_minutes &&
          item.end_time === firstUpdate.end_time &&
          item.is_active === firstUpdate.is_active,
      );
    const matchesSecond =
      finalItems.map((item) => item.day_of_week).join(',') === '4,5' &&
      finalItems.every(
        (item) =>
          item.name === secondUpdate.name &&
          item.start_time === secondUpdate.start_time &&
          item.tolerance_minutes === secondUpdate.tolerance_minutes &&
          item.end_time === secondUpdate.end_time &&
          item.is_active === secondUpdate.is_active,
      );
    expect(matchesFirst || matchesSecond).toBe(true);
  });

  it('does not expose a group through another tenant', async () => {
    const created = await service.create(schoolAId, {
      jenis_absensi_umum_id: attendanceTypeId,
      days_of_week: [7],
      name: `Tenant ${randomUUID().slice(0, 8)}`,
      start_time: '13:00',
      tolerance_minutes: 0,
      end_time: '13:30',
      is_active: true,
    });
    createdGroupIds.add(created.id);

    await expect(service.findOne(schoolBId, created.id)).rejects.toThrow(
      NotFoundException,
    );
  });
});
