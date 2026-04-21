import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { CreateTahunAjaranDto } from './dto/create-tahun_ajaran.dto';
import { UpdateTahunAjaranDto } from './dto/update-tahun_ajaran.dto';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { plainToInstance } from 'class-transformer';

import { FindAllOption } from './entities/find_all_option.entity';

//

import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class TahunAjaranService {
  constructor(
    private prisma: PrismaService,
    // @Inject(forwardRef(() => SekolahService))
    // private sekolahService: SekolahService,
  ) {}
  // create(createTahunAjaranDto: CreateTahunAjaranDto) {
  //   return 'This action adds a new tahunAjaran';
  // }

  async findAllOption(uuid: string): Promise<{ data: { list: any[] } }> {
    try {
      const where: Prisma.TahunAjaranWhereInput = {
        sekolah: {
          uuid,
        },
      };

      const tahunAjarans = await this.prisma.tahunAjaran.findMany({
        where,
        include: {
          sekolah: true,
        },
      });

      return {
        data: {
          list: plainToInstance(FindAllOption, tahunAjarans, {
            excludeExtraneousValues: true,
          }),
        },
      };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data ppdb');
    }
  }

  // findAll() {
  //   return `This action returns all tahunAjaran`;
  // }

  // findOne(id: number) {
  //   return `This action returns a #${id} tahunAjaran`;
  // }

  // update(id: number, updateTahunAjaranDto: UpdateTahunAjaranDto) {
  //   return `This action updates a #${id} tahunAjaran`;
  // }

  remove(id: number) {
    return `This action removes a #${id} tahunAjaran`;
  }
}
