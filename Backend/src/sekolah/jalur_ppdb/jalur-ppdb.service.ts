import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateJalurPpdbDto } from './dto/create-jalur-ppdb.dto';
import { UpdateJalurPpdbDto } from './dto/update-jalur-ppdb.dto';

@Injectable()
export class JalurPpdbService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get all jalur for the active PPDB of a given sekolah
   */
  async findAll(
    uuid: string,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ) {
    try {
      const skip = (page - 1) * limit;

      // First, get the active PPDB for this sekolah
      const activePpdb = await this.prisma.ppdb.findFirst({
        where: {
          active: true,
          sekolah: { uuid },
        },
      });

      if (!activePpdb) {
        return { data: { list: [], total: 0, ppdb: null } };
      }

      const where = {
        ppdb_id: activePpdb.id,
        ...(search
          ? { name: { contains: search, mode: 'insensitive' as const } }
          : {}),
      };

      const [items, total] = await Promise.all([
        this.prisma.ppdbJalur.findMany({
          where,
          include: { 
            syarat: { orderBy: { id: 'asc' } },
            jadwal: { orderBy: { id: 'asc' } },
          },
          orderBy: [{ featured: 'desc' }, { name: 'asc' }],
          skip,
          take: Number(limit),
        }),
        this.prisma.ppdbJalur.count({ where }),
      ]);

      return {
        data: {
          list: items,
          total,
          ppdb: activePpdb,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data jalur PPDB');
    }
  }

  /**
   * Create a new jalur for the active PPDB
   */
  async create(uuid: string, dto: CreateJalurPpdbDto) {
    const activePpdb = await this.prisma.ppdb.findFirst({
      where: {
        active: true,
        sekolah: { uuid },
      },
    });

    if (!activePpdb) {
      throw new NotFoundException(
        'Tidak ada PPDB aktif untuk sekolah ini. Aktifkan PPDB terlebih dahulu.',
      );
    }

    try {
      const item = await this.prisma.ppdbJalur.create({
        data: {
          ppdb_id: activePpdb.id,
          name: dto.name,
          tag: dto.tag ?? null,
          tag_type: dto.tag_type ?? null,
          icon: dto.icon ?? null,
          description: dto.description ?? null,
          kuota: dto.kuota ?? null,
          persen: dto.persen ?? null,
          featured: dto.featured ?? false,
        },
      });

      return { data: item, message: 'Jalur PPDB berhasil ditambahkan' };
    } catch (error) {
      throw new InternalServerErrorException('Gagal membuat jalur PPDB');
    }
  }

  /**
   * Update an existing jalur (id validated via pipe)
   */
  async update(item: any, dto: UpdateJalurPpdbDto) {
    try {
      const updated = await this.prisma.ppdbJalur.update({
        where: { id: item.id },
        data: {
          name: dto.name ?? item.name,
          tag: dto.tag !== undefined ? dto.tag : item.tag,
          tag_type: dto.tag_type !== undefined ? dto.tag_type : item.tag_type,
          icon: dto.icon !== undefined ? dto.icon : item.icon,
          description:
            dto.description !== undefined ? dto.description : item.description,
          kuota: dto.kuota !== undefined ? dto.kuota : item.kuota,
          persen: dto.persen !== undefined ? dto.persen : item.persen,
          featured: dto.featured !== undefined ? dto.featured : item.featured,
        },
      });

      return { data: updated, message: 'Jalur PPDB berhasil diperbarui' };
    } catch (error) {
      throw new InternalServerErrorException('Gagal memperbarui jalur PPDB');
    }
  }

  /**
   * Delete a jalur (id validated via pipe)
   */
  async remove(item: any) {
    try {
      await this.prisma.ppdbJalur.delete({ where: { id: item.id } });
      return { message: 'Jalur PPDB berhasil dihapus' };
    } catch (error) {
      throw new InternalServerErrorException('Gagal menghapus jalur PPDB');
    }
  }

  /**
   * Update syarat (requirements) for a jalur
   */
  async updateSyarat(item: any, dto: { descriptions: string[] }) {
    try {
      await this.prisma.$transaction(async (prisma) => {
        // Delete existing syarat for this jalur
        await prisma.ppdbSyarat.deleteMany({
          where: { jalur_id: item.id },
        });

        // Insert new ones
        if (dto.descriptions && dto.descriptions.length > 0) {
          await prisma.ppdbSyarat.createMany({
            data: dto.descriptions.map((desc) => ({
              jalur_id: item.id,
              ppdb_id: item.ppdb_id,
              description: desc,
            })),
          });
        }
      });

      return { message: 'Syarat jalur PPDB berhasil diperbarui' };
    } catch (error) {
      throw new InternalServerErrorException('Gagal memperbarui syarat jalur PPDB');
    }
  }
  /**
   * Update jadwal (schedule) for a jalur
   */
  async updateJadwal(item: any, dto: import('./dto/update-jalur-ppdb-jadwal.dto').UpdateJalurPpdbJadwalDto) {
    try {
      await this.prisma.$transaction(async (prisma) => {
        // Delete existing jadwal for this jalur
        await prisma.ppdbJadwal.deleteMany({
          where: { jalur_id: item.id },
        });

        // Insert new ones
        if (dto.jadwal && dto.jadwal.length > 0) {
          await prisma.ppdbJadwal.createMany({
            data: dto.jadwal.map((j) => ({
              jalur_id: item.id,
              ppdb_id: item.ppdb_id,
              kegiatan: j.kegiatan,
              tgl: j.tgl,
              type: j.type ?? null,
            })),
          });
        }
      });

      return { message: 'Jadwal jalur PPDB berhasil diperbarui' };
    } catch (error) {
      throw new InternalServerErrorException('Gagal memperbarui jadwal jalur PPDB');
    }
  }
}
