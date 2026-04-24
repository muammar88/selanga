import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateAgendaDto } from './dto/create-agenda.dto';
import { UpdateAgendaDto } from './dto/update-agenda.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class AgendaSekolahService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    uuid: string,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ) {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.AgendaWhereInput = {
        sekolah: {
          uuid,
        },
        ...(search
          ? {
              OR: [
                {
                  title: {
                    contains: search,
                    mode: 'insensitive',
                  },
                },
                {
                  description: {
                    contains: search,
                    mode: 'insensitive',
                  },
                },
                // {
                //   location: {
                //     contains: search,
                //     mode: 'insensitive',
                //   },
                // },
              ],
            }
          : {}),
      };

      const [agendas, total] = await Promise.all([
        this.prisma.agenda.findMany({
          where,
          orderBy: { start_date: 'desc' },
          skip,
          take: Number(limit),
        }),
        this.prisma.agenda.count({
          where,
        }),
      ]);

      return {
        data: {
          list: agendas,
          total,
        },
      };
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal mengambil data agenda');
    }
  }

  async create(uuid: string, createAgendaDto: CreateAgendaDto) {
    try {
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { uuid },
      });

      if (!sekolah) throw new NotFoundException('Sekolah tidak ditemukan');

      return await this.prisma.agenda.create({
        data: {
          ...createAgendaDto,
          sekolah_id: sekolah.id,
          start_date: new Date(createAgendaDto.start_date),
          end_date: createAgendaDto.end_date
            ? new Date(createAgendaDto.end_date)
            : null,
        },
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      console.error(error);
      throw new InternalServerErrorException('Gagal membuat agenda');
    }
  }

  async update(id: number, updateAgendaDto: UpdateAgendaDto) {
    try {
      const existing = await this.prisma.agenda.findUnique({
        where: { id },
      });

      if (!existing) throw new NotFoundException('Agenda tidak ditemukan');

      return await this.prisma.agenda.update({
        where: { id },
        data: {
          ...updateAgendaDto,
          start_date: updateAgendaDto.start_date
            ? new Date(updateAgendaDto.start_date)
            : existing.start_date,
          end_date: updateAgendaDto.end_date
            ? new Date(updateAgendaDto.end_date)
            : updateAgendaDto.end_date === null
              ? null
              : existing.end_date,
        },
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      console.error(error);
      throw new InternalServerErrorException('Gagal memperbarui agenda');
    }
  }

  async remove(id: number) {
    try {
      const existing = await this.prisma.agenda.findUnique({
        where: { id },
      });

      if (!existing) throw new NotFoundException('Agenda tidak ditemukan');

      return await this.prisma.agenda.delete({
        where: { id },
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      console.error(error);
      throw new InternalServerErrorException('Gagal menghapus agenda');
    }
  }

  async disable(id: number) {
    try {
      const existing = await this.prisma.agenda.findUnique({
        where: { id },
      });

      if (!existing) throw new NotFoundException('Agenda tidak ditemukan');

      return await this.prisma.agenda.update({
        where: { id },
        data: {
          is_active: false,
        },
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      console.error(error);
      throw new InternalServerErrorException('Gagal menonaktifkan agenda');
    }
  }

  async activate(id: number) {
    try {
      const existing = await this.prisma.agenda.findUnique({
        where: { id },
      });

      if (!existing) throw new NotFoundException('Agenda tidak ditemukan');

      return await this.prisma.agenda.update({
        where: { id },
        data: {
          is_active: true,
        },
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      console.error(error);
      throw new InternalServerErrorException('Gagal mengaktifkan agenda');
    }
  }

  async end(id: number) {
    try {
      const existing = await this.prisma.agenda.findUnique({
        where: { id },
      });

      if (!existing) throw new NotFoundException('Agenda tidak ditemukan');

      return await this.prisma.agenda.update({
        where: { id },
        data: {
          end_date: new Date(),
        },
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      console.error(error);
      throw new InternalServerErrorException('Gagal mengakhiri agenda');
    }
  }
}
