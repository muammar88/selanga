import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import moment from 'moment';
import 'moment/locale/id';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateJadwalAbsensiUmumDto } from './dto/create-jadwal-absensi-umum.dto';
import { FindJadwalAbsensiUmumQueryDto } from './dto/find-jadwal-absensi-umum-query.dto';
import { UpdateJadwalAbsensiUmumDto } from './dto/update-jadwal-absensi-umum.dto';
import { JadwalAbsensiUmumEntity } from './entities/jadwal-absensi-umum.entity';
import { assertValidJadwalDays } from './jadwal-absensi-umum.days';
import {
  normalizeJadwalAbsensiUmumName,
  normalizeJadwalAbsensiUmumSearch,
} from './jadwal-absensi-umum.normalization';
import { assertValidJadwalTimeRules } from './jadwal-absensi-umum.time';

moment.locale('id');

const GROUP_SELECT = {
  id: true,
  created_at: true,
  updated_at: true,
  schedules: {
    orderBy: { day_of_week: 'asc' as const },
    select: {
      id: true,
      jenis_absensi_umum_id: true,
      day_of_week: true,
      name: true,
      name_normalized: true,
      start_time: true,
      tolerance_minutes: true,
      end_time: true,
      is_active: true,
      jenisAbsensiUmum: {
        select: {
          id: true,
          name: true,
          is_active: true,
        },
      },
    },
  },
} satisfies Prisma.JadwalAbsensiUmumGroupSelect;

type JadwalAbsensiUmumGroupRecord = Prisma.JadwalAbsensiUmumGroupGetPayload<{
  select: typeof GROUP_SELECT;
}>;

type SharedScheduleData = {
  jenis_absensi_umum_id: number;
  name: string;
  name_normalized: string;
  start_time: string;
  tolerance_minutes: number;
  end_time: string;
  is_active: boolean;
};

@Injectable()
export class JadwalAbsensiUmumService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    query: FindJadwalAbsensiUmumQueryDto,
  ): Promise<{
    message: string;
    data: { list: JadwalAbsensiUmumEntity[]; total: number };
  }> {
    const search = normalizeJadwalAbsensiUmumSearch(query.search);
    const scheduleConditions: Prisma.Sql[] = [];

    if (query.day_of_week !== undefined) {
      scheduleConditions.push(
        Prisma.sql`schedule."day_of_week" = ${query.day_of_week}`,
      );
    }
    if (query.jenis_absensi_umum_id !== undefined) {
      scheduleConditions.push(
        Prisma.sql`schedule."jenis_absensi_umum_id" = ${query.jenis_absensi_umum_id}`,
      );
    }
    if (query.is_active !== undefined) {
      scheduleConditions.push(
        Prisma.sql`schedule."is_active" = ${query.is_active}`,
      );
    }
    if (search.length > 0) {
      scheduleConditions.push(
        Prisma.sql`(
          schedule."name_normalized" ILIKE ${`%${search}%`}
          OR attendance_type."name_normalized" ILIKE ${`%${search}%`}
        )`,
      );
    }

    const scheduleFilter =
      scheduleConditions.length > 0
        ? Prisma.sql`AND ${Prisma.join(scheduleConditions, ' AND ')}`
        : Prisma.empty;
    const groupWhere = Prisma.sql`
      schedule_group."sekolah_id" = ${sekolah_id}
      AND EXISTS (
        SELECT 1
        FROM "JadwalAbsensiUmum" AS schedule
        INNER JOIN "JenisAbsensiUmum" AS attendance_type
          ON attendance_type."sekolah_id" = schedule."sekolah_id"
          AND attendance_type."id" = schedule."jenis_absensi_umum_id"
        WHERE
          schedule."sekolah_id" = schedule_group."sekolah_id"
          AND schedule."group_id" = schedule_group."id"
          ${scheduleFilter}
      )
    `;

    try {
      const snapshot = await this.prisma.$transaction(
        async (tx) => {
          const orderedIds = await tx.$queryRaw<Array<{ id: number }>>(
            Prisma.sql`
          SELECT schedule_group."id"
          FROM "JadwalAbsensiUmumGroup" AS schedule_group
          WHERE ${groupWhere}
          ORDER BY
            (
              SELECT MIN(schedule."day_of_week")
              FROM "JadwalAbsensiUmum" AS schedule
              WHERE
                schedule."sekolah_id" = schedule_group."sekolah_id"
                AND schedule."group_id" = schedule_group."id"
            ) ASC,
            (
              SELECT MIN(schedule."start_time")
              FROM "JadwalAbsensiUmum" AS schedule
              WHERE
                schedule."sekolah_id" = schedule_group."sekolah_id"
                AND schedule."group_id" = schedule_group."id"
            ) ASC,
            (
              SELECT MIN(schedule."name")
              FROM "JadwalAbsensiUmum" AS schedule
              WHERE
                schedule."sekolah_id" = schedule_group."sekolah_id"
                AND schedule."group_id" = schedule_group."id"
            ) ASC,
            schedule_group."id" ASC
          LIMIT ${query.limit}
          OFFSET ${(query.page - 1) * query.limit}
        `,
          );
          const totalRows = await tx.$queryRaw<Array<{ total: number }>>(
            Prisma.sql`
          SELECT COUNT(*)::integer AS "total"
          FROM "JadwalAbsensiUmumGroup" AS schedule_group
          WHERE ${groupWhere}
        `,
          );
          const ids = orderedIds.map((item) => item.id);
          const groups =
            ids.length === 0
              ? []
              : await tx.jadwalAbsensiUmumGroup.findMany({
                  where: {
                    sekolah_id,
                    id: { in: ids },
                  },
                  select: GROUP_SELECT,
                });

          return { ids, groups, total: totalRows[0]?.total ?? 0 };
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
          maxWait: 5_000,
          timeout: 10_000,
        },
      );
      const { ids, groups, total } = snapshot;
      const groupById = new Map(groups.map((group) => [group.id, group]));

      return {
        message: 'Success',
        data: {
          list: ids.map((id) => {
            const group = groupById.get(id);
            if (!group) {
              throw new InternalServerErrorException(
                'Data jadwal absensi umum tidak konsisten.',
              );
            }
            return this.toEntity(group);
          }),
          total,
        },
      };
    } catch (error) {
      this.throwMappedError(error, 'Gagal mengambil jadwal absensi umum.');
    }
  }

  async findOne(
    sekolah_id: number,
    id: number,
  ): Promise<JadwalAbsensiUmumEntity> {
    try {
      const group = await this.prisma.jadwalAbsensiUmumGroup.findFirst({
        where: { id, sekolah_id },
        select: GROUP_SELECT,
      });

      if (!group) {
        throw new NotFoundException(
          'Jadwal absensi umum tidak ditemukan pada sekolah ini.',
        );
      }

      return this.toEntity(group);
    } catch (error) {
      this.throwMappedError(
        error,
        'Gagal mengambil detail jadwal absensi umum.',
      );
    }
  }

  async create(
    sekolah_id: number,
    dto: CreateJadwalAbsensiUmumDto,
  ): Promise<JadwalAbsensiUmumEntity> {
    const days = assertValidJadwalDays(dto.days_of_week);
    const shared = this.buildSharedScheduleData(dto);
    assertValidJadwalTimeRules(
      shared.start_time,
      shared.end_time,
      shared.tolerance_minutes,
    );

    try {
      return await this.prisma.$transaction(async (tx) => {
        await this.assertSelectableJenis(
          tx,
          sekolah_id,
          shared.jenis_absensi_umum_id,
        );

        const created = await tx.jadwalAbsensiUmumGroup.create({
          data: { sekolah_id },
          select: { id: true },
        });
        await tx.jadwalAbsensiUmum.createMany({
          data: days.map((day) => ({
            sekolah_id,
            group_id: created.id,
            day_of_week: day,
            ...shared,
          })),
        });

        const group = await tx.jadwalAbsensiUmumGroup.findFirst({
          where: { id: created.id, sekolah_id },
          select: GROUP_SELECT,
        });
        if (!group) {
          throw new InternalServerErrorException(
            'Jadwal absensi umum gagal dibaca setelah disimpan.',
          );
        }

        return this.toEntity(group);
      });
    } catch (error) {
      this.throwMappedError(error, 'Gagal menambahkan jadwal absensi umum.');
    }
  }

  async update(
    sekolah_id: number,
    id: number,
    dto: UpdateJadwalAbsensiUmumDto,
  ): Promise<JadwalAbsensiUmumEntity> {
    const days = assertValidJadwalDays(dto.days_of_week);
    const shared = this.buildSharedScheduleData(dto);
    assertValidJadwalTimeRules(
      shared.start_time,
      shared.end_time,
      shared.tolerance_minutes,
    );

    try {
      return await this.prisma.$transaction(async (tx) => {
        await this.lockGroup(tx, sekolah_id, id);
        const current = await tx.jadwalAbsensiUmumGroup.findFirst({
          where: { id, sekolah_id },
          select: GROUP_SELECT,
        });

        if (!current) {
          throw new NotFoundException(
            'Jadwal absensi umum tidak ditemukan pada sekolah ini.',
          );
        }
        const currentEntity = this.toEntity(current);

        if (
          currentEntity.jenis_absensi_umum_id !== shared.jenis_absensi_umum_id
        ) {
          await this.assertSelectableJenis(
            tx,
            sekolah_id,
            shared.jenis_absensi_umum_id,
          );
        }

        await tx.jadwalAbsensiUmum.updateMany({
          where: {
            sekolah_id,
            group_id: id,
            day_of_week: { in: days },
          },
          data: shared,
        });
        await tx.jadwalAbsensiUmum.deleteMany({
          where: {
            sekolah_id,
            group_id: id,
            day_of_week: { notIn: days },
          },
        });

        const existingDays = new Set(currentEntity.days_of_week);
        const addedDays = days.filter((day) => !existingDays.has(day));
        if (addedDays.length > 0) {
          await tx.jadwalAbsensiUmum.createMany({
            data: addedDays.map((day) => ({
              sekolah_id,
              group_id: id,
              day_of_week: day,
              ...shared,
            })),
          });
        }

        await tx.jadwalAbsensiUmumGroup.update({
          where: { sekolah_id, id },
          data: { updated_at: new Date() },
          select: { id: true },
        });

        const group = await tx.jadwalAbsensiUmumGroup.findFirst({
          where: { id, sekolah_id },
          select: GROUP_SELECT,
        });
        if (!group) {
          throw new InternalServerErrorException(
            'Jadwal absensi umum gagal dibaca setelah diperbarui.',
          );
        }

        return this.toEntity(group);
      });
    } catch (error) {
      this.throwMappedError(error, 'Gagal memperbarui jadwal absensi umum.');
    }
  }

  async remove(sekolah_id: number, id: number): Promise<{ message: string }> {
    try {
      await this.prisma.$transaction(async (tx) => {
        await this.lockGroup(tx, sekolah_id, id);
        await tx.jadwalAbsensiUmum.deleteMany({
          where: { sekolah_id, group_id: id },
        });
        await tx.jadwalAbsensiUmumGroup.delete({
          where: { sekolah_id, id },
        });
      });

      return { message: 'Jadwal absensi umum berhasil dihapus.' };
    } catch (error) {
      this.throwMappedError(error, 'Gagal menghapus jadwal absensi umum.');
    }
  }

  private buildSharedScheduleData(dto: {
    jenis_absensi_umum_id: number;
    name: string;
    start_time: string;
    tolerance_minutes?: number;
    end_time: string;
    is_active?: boolean;
  }): SharedScheduleData {
    const name = normalizeJadwalAbsensiUmumName(dto.name);
    return {
      jenis_absensi_umum_id: dto.jenis_absensi_umum_id,
      name,
      name_normalized: name.toLowerCase(),
      start_time: dto.start_time,
      tolerance_minutes: dto.tolerance_minutes ?? 0,
      end_time: dto.end_time,
      is_active: dto.is_active ?? true,
    };
  }

  private async lockGroup(
    tx: Prisma.TransactionClient,
    sekolah_id: number,
    id: number,
  ): Promise<void> {
    const locked = await tx.$queryRaw<Array<{ id: number }>>(Prisma.sql`
      SELECT "id"
      FROM "JadwalAbsensiUmumGroup"
      WHERE "sekolah_id" = ${sekolah_id} AND "id" = ${id}
      FOR UPDATE
    `);

    if (locked.length === 0) {
      throw new NotFoundException(
        'Jadwal absensi umum tidak ditemukan pada sekolah ini.',
      );
    }
  }

  private async assertSelectableJenis(
    tx: Prisma.TransactionClient,
    sekolah_id: number,
    jenis_absensi_umum_id: number,
  ): Promise<void> {
    const jenis = await tx.jenisAbsensiUmum.findFirst({
      where: { id: jenis_absensi_umum_id, sekolah_id },
      select: { is_active: true },
    });

    if (!jenis) {
      throw new NotFoundException(
        'Jenis absensi umum tidak ditemukan pada sekolah ini.',
      );
    }

    if (!jenis.is_active) {
      throw new BadRequestException(
        'Jenis absensi umum nonaktif tidak dapat dipilih untuk jadwal.',
      );
    }
  }

  private toEntity(
    group: JadwalAbsensiUmumGroupRecord,
  ): JadwalAbsensiUmumEntity {
    const schedules = [...group.schedules].sort(
      (left, right) => left.day_of_week - right.day_of_week,
    );
    const first = schedules[0];

    if (!first) {
      throw new InternalServerErrorException(
        'Jadwal absensi umum tidak memiliki anggota hari.',
      );
    }

    const hasMixedSettings = schedules.some(
      (schedule) =>
        schedule.jenis_absensi_umum_id !== first.jenis_absensi_umum_id ||
        schedule.name !== first.name ||
        schedule.name_normalized !== first.name_normalized ||
        schedule.start_time !== first.start_time ||
        schedule.tolerance_minutes !== first.tolerance_minutes ||
        schedule.end_time !== first.end_time ||
        schedule.is_active !== first.is_active ||
        schedule.jenisAbsensiUmum.id !== first.jenisAbsensiUmum.id ||
        schedule.jenisAbsensiUmum.name !== first.jenisAbsensiUmum.name ||
        schedule.jenisAbsensiUmum.is_active !==
          first.jenisAbsensiUmum.is_active,
    );
    if (hasMixedSettings) {
      throw new InternalServerErrorException(
        'Pengaturan anggota jadwal absensi umum tidak konsisten.',
      );
    }

    return {
      id: group.id,
      jenis_absensi_umum_id: first.jenis_absensi_umum_id,
      days_of_week: schedules.map((schedule) => schedule.day_of_week),
      name: first.name,
      start_time: first.start_time,
      tolerance_minutes: first.tolerance_minutes,
      end_time: first.end_time,
      is_active: first.is_active,
      jenis_absensi_umum: first.jenisAbsensiUmum,
      created_at: moment(group.created_at).format('DD MMMM YYYY HH:mm'),
      updated_at: moment(group.updated_at).format('DD MMMM YYYY HH:mm'),
    };
  }

  private throwMappedError(error: unknown, fallback: string): never {
    if (error instanceof HttpException) {
      throw error;
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new ConflictException(
          'Jadwal dengan jenis, hari, nama, dan jam yang sama sudah ada di sekolah ini.',
        );
      }

      if (error.code === 'P2003') {
        throw new ConflictException(
          'Jadwal absensi umum masih terhubung dengan data lain dan tidak dapat diubah atau dihapus.',
        );
      }

      if (error.code === 'P2025') {
        throw new NotFoundException(
          'Jadwal absensi umum tidak ditemukan pada sekolah ini.',
        );
      }
    }

    throw new InternalServerErrorException(fallback);
  }
}
