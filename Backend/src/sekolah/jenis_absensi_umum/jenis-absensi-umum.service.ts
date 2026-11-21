import {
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
import { CreateJenisAbsensiUmumDto } from './dto/create-jenis-absensi-umum.dto';
import { FindJenisAbsensiUmumQueryDto } from './dto/find-jenis-absensi-umum-query.dto';
import { UpdateJenisAbsensiUmumDto } from './dto/update-jenis-absensi-umum.dto';
import { JenisAbsensiUmumEntity } from './entities/jenis-absensi-umum.entity';
import {
  normalizeJenisAbsensiUmumDescription,
  normalizeJenisAbsensiUmumName,
  normalizeJenisAbsensiUmumSearch,
} from './jenis-absensi-umum.normalization';

moment.locale('id');

const ITEM_SELECT = {
  id: true,
  name: true,
  description: true,
  is_active: true,
  created_at: true,
  updated_at: true,
} satisfies Prisma.JenisAbsensiUmumSelect;

type JenisAbsensiUmumRecord = Prisma.JenisAbsensiUmumGetPayload<{
  select: typeof ITEM_SELECT;
}>;

@Injectable()
export class JenisAbsensiUmumService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    query: FindJenisAbsensiUmumQueryDto,
  ): Promise<{
    message: string;
    data: { list: JenisAbsensiUmumEntity[]; total: number };
  }> {
    const search = normalizeJenisAbsensiUmumSearch(query.search);
    const where: Prisma.JenisAbsensiUmumWhereInput = {
      sekolah_id,
      ...(query.is_active !== undefined ? { is_active: query.is_active } : {}),
      ...(search.length > 0
        ? {
            name_normalized: {
              contains: search,
            },
          }
        : {}),
    };

    try {
      const [items, total] = await Promise.all([
        this.prisma.jenisAbsensiUmum.findMany({
          where,
          orderBy: [{ name: 'asc' }, { id: 'asc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
          select: ITEM_SELECT,
        }),
        this.prisma.jenisAbsensiUmum.count({ where }),
      ]);

      return {
        message: 'Success',
        data: {
          list: items.map((item) => this.toEntity(item)),
          total,
        },
      };
    } catch (error) {
      this.throwMappedError(error, 'Gagal mengambil data jenis absensi umum.');
    }
  }

  async findOne(
    sekolah_id: number,
    id: number,
  ): Promise<JenisAbsensiUmumEntity> {
    try {
      const item = await this.prisma.jenisAbsensiUmum.findFirst({
        where: { id, sekolah_id },
        select: ITEM_SELECT,
      });

      if (!item) {
        throw new NotFoundException(
          'Jenis absensi umum tidak ditemukan pada sekolah ini.',
        );
      }

      return this.toEntity(item);
    } catch (error) {
      this.throwMappedError(
        error,
        'Gagal mengambil detail jenis absensi umum.',
      );
    }
  }

  async create(
    sekolah_id: number,
    dto: CreateJenisAbsensiUmumDto,
  ): Promise<JenisAbsensiUmumEntity> {
    const name = normalizeJenisAbsensiUmumName(dto.name);

    try {
      const item = await this.prisma.jenisAbsensiUmum.create({
        data: {
          sekolah_id,
          name,
          name_normalized: name.toLowerCase(),
          description: normalizeJenisAbsensiUmumDescription(dto.description) as
            | string
            | null,
          is_active: dto.is_active ?? true,
        },
        select: ITEM_SELECT,
      });

      return this.toEntity(item);
    } catch (error) {
      this.throwMappedError(error, 'Gagal menambahkan jenis absensi umum.');
    }
  }

  async update(
    sekolah_id: number,
    id: number,
    dto: UpdateJenisAbsensiUmumDto,
  ): Promise<JenisAbsensiUmumEntity> {
    const name = normalizeJenisAbsensiUmumName(dto.name);

    try {
      const item = await this.prisma.jenisAbsensiUmum.update({
        where: { id, sekolah_id },
        data: {
          name,
          name_normalized: name.toLowerCase(),
          description: normalizeJenisAbsensiUmumDescription(dto.description) as
            | string
            | null,
          is_active: dto.is_active,
        },
        select: ITEM_SELECT,
      });

      return this.toEntity(item);
    } catch (error) {
      this.throwMappedError(error, 'Gagal memperbarui jenis absensi umum.');
    }
  }

  async remove(sekolah_id: number, id: number): Promise<{ message: string }> {
    try {
      const result = await this.prisma.jenisAbsensiUmum.deleteMany({
        where: { id, sekolah_id },
      });

      if (result.count === 0) {
        throw new NotFoundException(
          'Jenis absensi umum tidak ditemukan pada sekolah ini.',
        );
      }

      return { message: 'Jenis absensi umum berhasil dihapus.' };
    } catch (error) {
      this.throwMappedError(error, 'Gagal menghapus jenis absensi umum.');
    }
  }

  private toEntity(item: JenisAbsensiUmumRecord): JenisAbsensiUmumEntity {
    return {
      id: item.id,
      name: item.name,
      description: item.description,
      is_active: item.is_active,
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
          'Nama jenis absensi umum sudah digunakan di sekolah ini.',
        );
      }

      if (error.code === 'P2003') {
        throw new ConflictException(
          'Jenis absensi umum sudah digunakan oleh jadwal dan tidak dapat dihapus. Nonaktifkan jenis ini sebagai gantinya.',
        );
      }

      if (error.code === 'P2025') {
        throw new NotFoundException(
          'Jenis absensi umum tidak ditemukan pada sekolah ini.',
        );
      }
    }

    throw new InternalServerErrorException(fallback);
  }
}
