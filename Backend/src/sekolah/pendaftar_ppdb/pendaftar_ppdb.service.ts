import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  Inject,
  forwardRef,
} from '@nestjs/common';
// import { CreatePendaftarPpdbDto } from './dto/create-pendaftar_ppdb.dto';
// import { UpdatePendaftarPpdbDto } from './dto/update-pendaftar_ppdb.dto';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { plainToInstance } from 'class-transformer';
import { SekolahService } from './../sekolah.service';
import { FindAllPendaftarPPDB } from './entities/find_all_pendaftar_ppdb.entity';

import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class PendaftarPpdbService {
  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => SekolahService))
    private sekolahService: SekolahService,
  ) {}

  async findAll(
    uuid: string,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: any[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.PendaftarPpdbWhereInput = {
        sekolah: {
          uuid,
        },
        ...(search
          ? {
              name: {
                contains: search,
                mode: 'insensitive',
              },
            }
          : {}),
      };

      const [pendaftarPpdbs, total] = await Promise.all([
        this.prisma.pendaftarPpdb.findMany({
          where,
          orderBy: { name: 'asc' },
          skip,
          take: Number(limit),
          include: {
            sekolah: true,
            ppdb: {
              include: {
                tahunAjaran: true,
              },
            },
          },
        }),
        this.prisma.pendaftarPpdb.count({
          where,
        }),
      ]);

      return {
        data: {
          list: plainToInstance(
            FindAllPendaftarPPDB,
            pendaftarPpdbs.map((pendaftarPpdb) => ({
              ...pendaftarPpdb,
              updated_at: pendaftarPpdb.updated_at
                ? moment(pendaftarPpdb.updated_at).format('DD MMMM YYYY HH:mm')
                : null,

              ppdb: pendaftarPpdb.ppdb
                ? {
                    ...pendaftarPpdb.ppdb,
                    start_date: pendaftarPpdb.ppdb.start_date
                      ? moment(pendaftarPpdb.ppdb.start_date).format(
                          'DD MMMM YYYY',
                        )
                      : null,
                    end_date: pendaftarPpdb.ppdb.end_date
                      ? moment(pendaftarPpdb.ppdb.end_date).format(
                          'DD MMMM YYYY',
                        )
                      : null,
                  }
                : null,
            })),
            { excludeExtraneousValues: true },
          ),
          total,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data ppdb');
    }
  }

  // findOne(id: number) {
  //   return `This action returns a #${id} pendaftarPpdb`;
  // }

  // update(id: number, updatePendaftarPpdbDto: UpdatePendaftarPpdbDto) {
  //   return `This action updates a #${id} pendaftarPpdb`;
  // }

  remove(id: number) {
    return `This action removes a #${id} pendaftarPpdb`;
  }
}
