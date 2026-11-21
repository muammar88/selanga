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
import {
  normalizeJadwalAbsensiUmumName,
  normalizeJadwalAbsensiUmumSearch,
} from './jadwal-absensi-umum.normalization';
import { assertValidJadwalTimeRules } from './jadwal-absensi-umum.time';

moment.locale('id');

const ITEM_SELECT = {
  id: true,
  jenis_absensi_umum_id: true,
  day_of_week: true,
  name: true,
  start_time: true,
  tolerance_minutes: true,
  end_time: true,
  is_active: true,
  created_at: true,
  updated_at: true,
  jenisAbsensiUmum: {
    select: {
      id: true,
      name: true,
      is_active: true,
    },
  },
} satisfies Prisma.JadwalAbsensiUmumSelect;

type JadwalAbsensiUmumRecord = Prisma.JadwalAbsensiUmumGetPayload<{
  select: typeof ITEM_SELECT;
}>;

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
    const where: Prisma.JadwalAbsensiUmumWhereInput = {
      sekolah_id,
      ...(query.day_of_week !== undefined
        ? { day_of_week: query.day_of_week }
        : {}),
      ...(query.jenis_absensi_umum_id !== undefined
        ? { jenis_absensi_umum_id: query.jenis_absensi_umum_id }
        : {}),
      ...(query.is_active !== undefined ? { is_active: query.is_active } : {}),
      ...(search.length > 0
        ? {
            OR: [
              { name_normalized: { contains: search } },
              {
                jenisAbsensiUmum: {
                  name_normalized: { contains: search },
                },
              },
            ],
          }
        : {}),
    };

    try {
      const [items, total] = await Promise.all([
        this.prisma.jadwalAbsensiUmum.findMany({
          where,
          orderBy: [
            { day_of_week: 'asc' },
            { start_time: 'asc' },
            { name: 'asc' },
            { id: 'asc' },
          ],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
          select: ITEM_SELECT,
        }),
        this.prisma.jadwalAbsensiUmum.count({ where }),
      ]);

      return {
        message: 'Success',
        data: {
          list: items.map((item) => this.toEntity(item)),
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
      const item = await this.prisma.jadwalAbsensiUmum.findFirst({
        where: { id, sekolah_id },
        select: ITEM_SELECT,
      });

      if (!item) {
        throw new NotFoundException(
          'Jadwal absensi umum tidak ditemukan pada sekolah ini.',
        );
      }

      return this.toEntity(item);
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
    const name = normalizeJadwalAbsensiUmumName(dto.name);
    const toleranceMinutes = dto.tolerance_minutes ?? 0;
    assertValidJadwalTimeRules(dto.start_time, dto.end_time, toleranceMinutes);

    try {
      return await this.prisma.$transaction(async (tx) => {
        await this.assertSelectableJenis(
          tx,
          sekolah_id,
          dto.jenis_absensi_umum_id,
        );

        const item = await tx.jadwalAbsensiUmum.create({
          data: {
            sekolah_id,
            jenis_absensi_umum_id: dto.jenis_absensi_umum_id,
            day_of_week: dto.day_of_week,
            name,
            name_normalized: name.toLowerCase(),
            start_time: dto.start_time,
            tolerance_minutes: toleranceMinutes,
            end_time: dto.end_time,
            is_active: dto.is_active ?? true,
          },
          select: ITEM_SELECT,
        });

        return this.toEntity(item);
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
    const name = normalizeJadwalAbsensiUmumName(dto.name);
    assertValidJadwalTimeRules(
      dto.start_time,
      dto.end_time,
      dto.tolerance_minutes,
    );

    try {
      return await this.prisma.$transaction(async (tx) => {
        const current = await tx.jadwalAbsensiUmum.findFirst({
          where: { id, sekolah_id },
          select: { jenis_absensi_umum_id: true },
        });

        if (!current) {
          throw new NotFoundException(
            'Jadwal absensi umum tidak ditemukan pada sekolah ini.',
          );
        }

        if (current.jenis_absensi_umum_id !== dto.jenis_absensi_umum_id) {
          await this.assertSelectableJenis(
            tx,
            sekolah_id,
            dto.jenis_absensi_umum_id,
          );
        }

        const item = await tx.jadwalAbsensiUmum.update({
          where: { id, sekolah_id },
          data: {
            jenis_absensi_umum_id: dto.jenis_absensi_umum_id,
            day_of_week: dto.day_of_week,
            name,
            name_normalized: name.toLowerCase(),
            start_time: dto.start_time,
            tolerance_minutes: dto.tolerance_minutes,
            end_time: dto.end_time,
            is_active: dto.is_active,
          },
          select: ITEM_SELECT,
        });

        return this.toEntity(item);
      });
    } catch (error) {
      this.throwMappedError(error, 'Gagal memperbarui jadwal absensi umum.');
    }
  }

  async remove(sekolah_id: number, id: number): Promise<{ message: string }> {
    try {
      const result = await this.prisma.jadwalAbsensiUmum.deleteMany({
        where: { id, sekolah_id },
      });

      if (result.count === 0) {
        throw new NotFoundException(
          'Jadwal absensi umum tidak ditemukan pada sekolah ini.',
        );
      }

      return { message: 'Jadwal absensi umum berhasil dihapus.' };
    } catch (error) {
      this.throwMappedError(error, 'Gagal menghapus jadwal absensi umum.');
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

  private toEntity(item: JadwalAbsensiUmumRecord): JadwalAbsensiUmumEntity {
    return {
      id: item.id,
      jenis_absensi_umum_id: item.jenis_absensi_umum_id,
      day_of_week: item.day_of_week,
      name: item.name,
      start_time: item.start_time,
      tolerance_minutes: item.tolerance_minutes,
      end_time: item.end_time,
      is_active: item.is_active,
      jenis_absensi_umum: item.jenisAbsensiUmum,
      created_at: moment(item.created_at).format('DD MMMM YYYY HH:mm'),
      updated_at: moment(item.updated_at).format('DD MMMM YYYY HH:mm'),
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
          'Jenis absensi umum pada jadwal tidak valid atau baru saja dihapus.',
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
