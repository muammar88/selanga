import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateAgendaDto } from './dto/create-agenda.dto';
import { UpdateAgendaDto } from './dto/update-agenda.dto';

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
              ],
            }
          : {}),
      };

      const [agendas, total] = await Promise.all([
        this.prisma.agenda.findMany({
          where,
          include: {
            agenda_tags: {
              include: {
                tag: true,
              },
            },
          },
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

      const { tags, ...data } = createAgendaDto;
      return await this.prisma.$transaction(async (tx) => {
        const agenda = await tx.agenda.create({
          data: {
            ...data,
            sekolah_id: sekolah.id,
            start_date: new Date(createAgendaDto.start_date),
            end_date: createAgendaDto.end_date
              ? new Date(createAgendaDto.end_date)
              : null,
          },
        });

        if (tags && tags.length > 0) {
          await this.handleTags(tx, agenda.id, sekolah.id, tags);
        }

        return await tx.agenda.findUnique({
          where: { id: agenda.id },
          include: {
            agenda_tags: {
              include: {
                tag: true,
              },
            },
          },
        });
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      console.error(error);
      throw new InternalServerErrorException('Gagal membuat agenda');
    }
  }

  async update(
    id: number,
    sekolah_id: number,
    updateAgendaDto: UpdateAgendaDto,
  ) {
    try {
      const existing = await this.prisma.agenda.findFirst({
        where: { id, sekolah_id },
      });

      if (!existing) throw new NotFoundException('Agenda tidak ditemukan');

      const { tags, ...data } = updateAgendaDto;
      return await this.prisma.$transaction(async (tx) => {
        const agenda = await tx.agenda.update({
          where: { id },
          data: {
            ...data,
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

        if (tags) {
          // Remove old tags
          await tx.agendaTag.deleteMany({
            where: { agenda_id: id },
          });

          if (tags.length > 0) {
            await this.handleTags(tx, agenda.id, existing.sekolah_id, tags);
          }
        }

        return await tx.agenda.findUnique({
          where: { id: agenda.id },
          include: {
            agenda_tags: {
              include: {
                tag: true,
              },
            },
          },
        });
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      console.error(error);
      throw new InternalServerErrorException('Gagal memperbarui agenda');
    }
  }

  private async handleTags(
    tx: Prisma.TransactionClient,
    agendaId: number,
    sekolahId: number,
    tags: (number | string)[],
  ) {
    for (const tagInput of tags) {
      let tagId: number;

      if (typeof tagInput === 'number') {
        const existingTag = await tx.tag.findFirst({
          where: { id: tagInput, sekolah_id: sekolahId },
          select: { id: true },
        });
        if (!existingTag) {
          throw new NotFoundException('Tag tidak ditemukan pada sekolah ini');
        }
        tagId = tagInput;
      } else {
        // It's a new tag name, upsert it
        const tag = await tx.tag.upsert({
          where: {
            sekolah_id_name: {
              sekolah_id: sekolahId,
              name: tagInput,
            },
          },
          update: {},
          create: {
            name: tagInput,
            slug: this.generateSlug(tagInput),
            sekolah_id: sekolahId,
          },
        });
        tagId = tag.id;
      }

      await tx.agendaTag.create({
        data: {
          agenda_id: agendaId,
          tag_id: tagId,
        },
      });
    }
  }

  private generateSlug(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^\w ]+/g, '')
      .replace(/ +/g, '-');
  }

  async remove(id: number, sekolah_id: number) {
    try {
      const existing = await this.prisma.agenda.findFirst({
        where: { id, sekolah_id },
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

  async disable(id: number, sekolah_id: number) {
    try {
      const existing = await this.prisma.agenda.findFirst({
        where: { id, sekolah_id },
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

  async activate(id: number, sekolah_id: number) {
    try {
      const existing = await this.prisma.agenda.findFirst({
        where: { id, sekolah_id },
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

  async end(id: number, sekolah_id: number) {
    try {
      const existing = await this.prisma.agenda.findFirst({
        where: { id, sekolah_id },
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

  async getTags(uuid: string) {
    try {
      const tags = await this.prisma.tag.findMany({
        where: {
          sekolah: {
            uuid,
          },
        },
        orderBy: { name: 'asc' },
      });

      return { data: tags };
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal mengambil data tag');
    }
  }
}
